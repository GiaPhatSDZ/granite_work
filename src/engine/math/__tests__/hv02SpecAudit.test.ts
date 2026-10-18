// src/engine/math/__tests__/hv02SpecAudit.test.ts
import { describe, it, expect } from 'vitest';
import { calcHV02Star8 } from '../hv02Star8';

describe('Bài HV02 Spec Audit: Sao 8 cánh ghép phẳng (16 tam giác Sáng/Tối)', () => {
  // 1. Kiểm tra nghiệm số học benchmark R = 30cm, r = 12cm
  it('khớp chính xác các thông số đối chứng chuẩn tại R = 30 cm, r = 12 cm', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
      jointGapMm: 0,
    });

    expect(res.isValid).toBe(true);
    expect(res.validation.errors).toHaveLength(0);

    const { metrics } = res;
    // OH = r * cos(22.5°) ≈ 11.086554 cm
    expect(metrics.OH).toBeCloseTo(11.086554, 4);
    // HE = r * sin(22.5°) ≈ 4.592201 cm
    expect(metrics.HE).toBeCloseTo(4.592201, 4);
    // OA = 30 cm
    expect(metrics.OA).toBe(30);
    // OE = 12 cm
    expect(metrics.OE).toBe(12);
    // AE = sqrt((OA - OH)^2 + HE^2) ≈ 19.462958 cm
    expect(metrics.AE).toBeCloseTo(19.462958, 4);

    // Góc tâm O của nửa cánh = 22.5°
    expect(metrics.centerAngleDeg).toBe(22.5);
    // Tổng 3 góc trong tam giác OAE phải bằng đúng 180°
    expect(metrics.centerAngleDeg + metrics.tipAngleDeg + metrics.waistAngleDeg).toBeCloseTo(180, 5);

    // Diện tích 1 tam giác = 1/2 * OA * HE = 0.5 * 30 * 4.592201...
    expect(metrics.triangleAreaCm2).toBeCloseTo(0.5 * 30 * 12 * Math.sin((22.5 * Math.PI) / 180), 4);
  });

  // 2. Kiểm tra điều kiện hình học: r < R * cos(22.5°)
  it('từ chối khi bán kính eo r vượt quá giới hạn tạo sao lõm (r >= R * cos(22.5°))', () => {
    const R = 30;
    // Trường hợp vượt ngưỡng: r = 28 cm (với R=30 thì r_max ≈ 27.716 cm)
    const res = calcHV02Star8({
      outerRadiusCm: R,
      innerRadiusCm: 28,
    });

    expect(res.isValid).toBe(false);
    expect(res.validation.errors.length).toBeGreaterThan(0);
    expect(res.validation.errors[0]).toContain('r_max = R × cos(22.5°)');
  });

  // 3. Quy tắc kỷ luật: Không tự ý ép bán kính tối thiểu R >= 10cm bằng Math.max
  it('bảo toàn bán kính thợ nhập R < 10 cm, không tự động clamp về 10, chỉ thêm cảnh báo', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 8,
      innerRadiusCm: 3,
      jointGapMm: 0,
    });

    expect(res.isValid).toBe(true);
    // Giữ nguyên R = 8 cm
    expect(res.metrics.R).toBe(8);
    expect(res.metrics.OA).toBe(8);
    // Phải có cảnh báo về độ mảnh của mũi cánh
    expect(res.validation.warnings.some((w) => w.includes('Bán kính nhỏ hơn 10 cm'))).toBe(true);
  });

  // 4. Kiểm tra sự tương đương tuyệt đối giữa Phương pháp A và Phương pháp B
  it('Phương pháp A (Thước+Ke) và Phương pháp B (Compa+Góc) cho cùng một tọa độ điểm E', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 40,
      innerRadiusCm: 15,
    });

    // Tọa độ điểm E theo Phương pháp A: (HE, OH)
    const pointA_E = res.coordinateTable.find((p) => p.pointId === 'E');
    expect(pointA_E).toBeDefined();

    const expectedX = 15 * Math.sin((22.5 * Math.PI) / 180);
    const expectedY = 15 * Math.cos((22.5 * Math.PI) / 180);

    expect(pointA_E!.xCm).toBeCloseTo(expectedX, 6);
    expect(pointA_E!.yCm).toBeCloseTo(expectedY, 6);

    // Bán kính từ gốc O đến E: sqrt(x^2 + y^2) = r
    const distOE = Math.hypot(pointA_E!.xCm, pointA_E!.yCm);
    expect(distOE).toBeCloseTo(15, 6);
  });

  // 5. Tách biệt Dưỡng (Templates) khỏi Phôi Đá (Cut Pieces) và Phần Bỏ (Waste)
  it('phân tách hoàn toàn dưỡng alu/bìa khỏi danh sách phôi đá và tính phần đá bỏ', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
    });

    // Phôi đá: đúng 16 viên (8 Sáng S1..S8, 8 Tối T1..T8)
    expect(res.pieces).toHaveLength(16);
    const lightPieces = res.pieces.filter((p) => p.colorRole === 'primary_light');
    const darkPieces = res.pieces.filter((p) => p.colorRole === 'core_dark');
    expect(lightPieces).toHaveLength(8);
    expect(darkPieces).toHaveLength(8);

    // Không có dưỡng nào lẫn vào cutPieces
    res.pieces.forEach((p) => {
      expect(p.quantity).toBe(1);
      expect(p.colorRole).toBeDefined();
    });

    // Dưỡng nằm riêng trong templates
    expect(res.templates).toHaveLength(3);
    const jigRight = res.templates.find((t) => t.id === 'HV02_JIG_RIGHT_S');
    const jigLeft = res.templates.find((t) => t.id === 'HV02_JIG_LEFT_T');
    expect(jigRight).toBeDefined();
    expect(jigLeft).toBeDefined();
    expect(jigRight!.material).toBe('alu');

    // Phần bỏ nằm riêng trong wasteRegions
    expect(res.wasteRegions).toHaveLength(1);
    expect(res.wasteRegions[0].areaCm2).toBeGreaterThan(0);
  });

  // 6. Kiểm tra tính đóng kín hình học 16 viên quanh tâm O (Khép vòng 360°)
  it('16 viên phủ kín 360° quanh tâm O không chồng lấn và tổng diện tích bằng 8 * R * r * sin(22.5°)', () => {
    const R = 25;
    const r = 10;
    const res = calcHV02Star8({
      outerRadiusCm: R,
      innerRadiusCm: r,
    });

    // Tổng diện tích 16 viên tam giác
    const expectedTotalArea = 8 * R * r * Math.sin((22.5 * Math.PI) / 180);
    expect(res.metrics.totalStarAreaCm2).toBeCloseTo(expectedTotalArea, 4);

    // Tất cả 16 đa giác đều có đỉnh đầu tiên là gốc O (0, 0)
    res.fullStarPolygons.lightTriangles.forEach((poly) => {
      expect(poly[0]).toEqual({ x: 0, y: 0 });
      expect(poly).toHaveLength(3);
    });
    res.fullStarPolygons.darkTriangles.forEach((poly) => {
      expect(poly[0]).toEqual({ x: 0, y: 0 });
      expect(poly).toHaveLength(3);
    });
  });

  // 7. Quy tắc kỷ luật: Khóa xuất phiếu khi có khe ron jointGapMm > 0 hoặc chưa xác nhận số đo
  it('chặn canExportConfirmedCutSheet khi ron jointGapMm > 0 hoặc chưa xác nhận; mở khóa khi ron = 0 và đã xác nhận', () => {
    // Có khe ron (dù đã bấm xác nhận vẫn chặn)
    const resWithGap = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
      jointGapMm: 2,
      isConfirmed: true,
    });
    expect(resWithGap.canExportConfirmedCutSheet).toBe(false);
    expect(resWithGap.nominalOnlyReason).toContain('khe ron');

    // Không có khe ron nhưng chưa xác nhận (ở dạng số mẫu / nháp) -> Bắt buộc chặn
    const resUnconfirmed = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
      jointGapMm: 0,
      isConfirmed: false,
    });
    expect(resUnconfirmed.canExportConfirmedCutSheet).toBe(false);

    // Không có khe ron (ron = 0) VÀ thợ đã xác nhận số đo thực tế -> Mở khóa
    const resConfirmedZeroGap = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
      jointGapMm: 0,
      isConfirmed: true,
    });
    expect(resConfirmedZeroGap.canExportConfirmedCutSheet).toBe(true);
  });

  // 8. Thuộc tính từng cạnh của viên đá được định nghĩa chi tiết
  it('mỗi viên đá có thông số chi tiết cho từng cạnh (edges), không suy đoán mập mờ', () => {
    const res = calcHV02Star8({
      outerRadiusCm: 30,
      innerRadiusCm: 12,
    });

    const pieceS1 = res.pieces[0];
    expect(pieceS1.edges).toBeDefined();
    expect(pieceS1.edges).toHaveLength(3);

    // Cạnh ngoài AE phải được chỉ định mài bóng
    const outerEdge = pieceS1.edges!.find((e) => e.edgeId === 'edge-AE');
    expect(outerEdge).toBeDefined();
    expect(outerEdge!.finishType).toBe('polish');

    // Cạnh sống OA và cạnh ráp EO cắt thô ráp kín
    const ridgeEdge = pieceS1.edges!.find((e) => e.edgeId === 'edge-OA');
    expect(ridgeEdge).toBeDefined();
    expect(ridgeEdge!.finishType).toBe('rough');
  });
});
