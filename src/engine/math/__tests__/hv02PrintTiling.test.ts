// src/engine/math/__tests__/hv02PrintTiling.test.ts
import { describe, it, expect } from 'vitest';
import { calcHV02Star8 } from '../hv02Star8';
import { generateHV02PrintPages } from '../hv02PrintTiling';

describe('C05 — A4 1:1 Print Tiling Engine for HV02', () => {
  it('cho R = 8 cm: Vừa vặn trên 1 trang cho mỗi tay (tổng 2 trang)', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 8,
      innerRadiusCm: 3.2,
      isConfirmed: true,
    });
    expect(res.isValid).toBe(true);

    const printResult = generateHV02PrintPages(res);
    expect(printResult.totalPages).toBe(2);
    expect(printResult.pages).toHaveLength(2);

    const [pageS, pageT] = printResult.pages;
    expect(pageS.hand).toBe('S');
    expect(pageS.hasCutLineLeft).toBe(false);
    expect(pageS.hasCutLineRight).toBe(false);

    expect(pageT.hand).toBe('T');
    expect(pageT.hasCutLineLeft).toBe(false);
    expect(pageT.hasCutLineRight).toBe(false);

    // Kiểm tra thước kiểm chuẩn hai trục vuông góc X và Y (I05, I05-R1)
    expect(printResult.fullHtml).toContain('THƯỚC KIỂM X: 100 MM (10.0 CM) CHUẨN');
    expect(printResult.fullHtml).toContain('THƯỚC DỌC Y');
    expect(printResult.fullHtml).toContain('Thước dọc Y:<br/>100mm chuẩn');
  });

  it('cho R = 30 cm: Tự động chia 2 trang mỗi tay (tổng 4 trang) có dấu nối và vùng chồng', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
      isConfirmed: false,
    });
    expect(res.isValid).toBe(true);

    const printResult = generateHV02PrintPages(res);
    expect(printResult.totalPages).toBe(4);
    expect(printResult.pages).toHaveLength(4);

    // Nhóm S (Trang 1 và 2)
    const [s1, s2, t1, t2] = printResult.pages;
    expect(s1.hand).toBe('S');
    expect(s1.hasCutLineRight).toBe(true);
    expect(s2.hand).toBe('S');
    expect(s2.hasCutLineLeft).toBe(true);

    // Nhóm T (Trang 3 và 4)
    expect(t1.hand).toBe('T');
    expect(t1.hasCutLineRight).toBe(true);
    expect(t2.hand).toBe('T');
    expect(t2.hasCutLineLeft).toBe(true);

    // Kiểm tra ký hiệu dấu nối kéo cắt
    expect(printResult.fullHtml).toContain('✂️ VẠCH GHÉP TRANG');
    // Chưa xác nhận phải hiển thị nhãn Bản Nháp
    expect(printResult.fullHtml).toContain('⚠️ BẢN NHÁP — CHƯA XÁC NHẬN');
  });

  it('cho R = 60 cm: Tự động chia 3 trang mỗi tay (tổng 6 trang) phủ trọn vẹn 600 mm', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 60,
      innerRadiusCm: 24,
      isConfirmed: true,
      jointGapMm: 0,
    });
    expect(res.isValid).toBe(true);

    const printResult = generateHV02PrintPages(res);
    expect(printResult.totalPages).toBe(6);
    expect(printResult.pages).toHaveLength(6);

    // Trang cuối của nhóm S phải bao phủ đến đỉnh A (600 mm)
    const sLast = printResult.pages[2];
    expect(sLast.hand).toBe('S');
    expect(sLast.xEndMm).toBeGreaterThanOrEqual(600);

    // Đã xác nhận và ron = 0: Hiển thị nhãn Lệnh cắt đã xác nhận
    expect(printResult.fullHtml).toContain('LỆNH CẮT ĐÃ XÁC NHẬN');
  });

  it('từ chối sinh trang in khi dữ liệu hình học không hợp lệ', () => {
    const res = calcHV02Star8({
      outerRadiusCm: -5,
      innerRadiusCm: 12,
    });
    expect(res.isValid).toBe(false);

    const printResult = generateHV02PrintPages(res);
    expect(printResult.totalPages).toBe(0);
    expect(printResult.pages).toHaveLength(0);
    expect(printResult.fullHtml).toBe('');
  });
});
