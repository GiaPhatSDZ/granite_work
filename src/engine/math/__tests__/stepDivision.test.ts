import { describe, expect, it } from 'vitest';
import {
  calcFixedTreadStepDivision,
  calcRawBrickStepDivision,
  calcBrickOffsetComparison,
} from '../stepDivision';

describe('S01 & F01: Bài toán chia bậc thực chiến và đối chiếu cốt xây gạch', () => {
  it('tính chính xác bài toán Control: mặt bậc 32cm, lợi 2cm, gối cổ 1cm cho cả Mốc 1 và Mốc 2', () => {
    // 1. Mốc 1: 32 cm đã bao gồm cả Lợi (2cm) và Gối cổ (1cm)
    const resMoc1 = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'include_nosing_and_overlap',
    });

    expect(resMoc1.active.riserToRiserCm).toBe(29);
    expect(resMoc1.active.exposedWidthCm).toBe(31);
    expect(resMoc1.active.cutWidthCm).toBe(32);

    // 2. Mốc 2: 32 cm là mặt hoàn thiện đo đúng từ Mặt bóng cổ ra tới đầu Lợi
    const resMoc2 = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'exposed_nosing_only',
    });

    expect(resMoc2.active.riserToRiserCm).toBe(30);
    expect(resMoc2.active.exposedWidthCm).toBe(32);
    expect(resMoc2.active.cutWidthCm).toBe(33);

    // 3. Kết quả luôn trả về song song cả 2 mốc để thợ đối chiếu
    expect(resMoc1.moc1.riserToRiserCm).toBe(29);
    expect(resMoc1.moc2.riserToRiserCm).toBe(30);
    expect(resMoc1.moc1.cutWidthCm).toBe(32);
    expect(resMoc1.moc2.cutWidthCm).toBe(33);
  });

  it('F01 - Chế độ A: Tính từ cốt xây gạch hiện trạng ra hoàn thiện và phôi đá', () => {
    // Vế thang 5 bậc, cốt gạch 28.5cm mỗi bậc (tổng gạch = 142.5cm)
    // Cổ 1 bù hồ + đá 2.5cm, Cổ cuối trừ 3.0cm
    // Tổng hoàn thiện = 142.5 + 2.5 - 3.0 = 142.0 cm
    // d_cổ = 142.0 / 5 = 28.4 cm
    // Mặt lộ = 28.4 + 2 = 30.4 cm
    // Phôi cắt = 28.4 + 2 + 1 = 31.4 cm
    const res = calcRawBrickStepDivision({
      stepCount: 5,
      rawBrickRunCm: 28.5,
      firstRiserOffsetCm: 2.5,
      lastRiserOffsetCm: 3.0,
      nosingCm: 2.0,
      overlapCm: 1.0,
    });

    expect(res.stepCount).toBe(5);
    expect(res.rawBrickRunCm).toBe(28.5);
    expect(res.totalBrickLengthCm).toBe(142.5);
    expect(res.totalFinishLengthCm).toBe(142.0);
    expect(res.riserToRiserCm).toBe(28.4);
    expect(res.exposedWidthCm).toBe(30.4);
    expect(res.cutWidthCm).toBe(31.4);
    expect(res.tapeMarksFromRiser1Cm).toEqual([0, 28.4, 56.8, 85.2, 113.6, 142.0]);
  });

  it('F01 - Chế độ B: Ấn định mặt bậc 32cm, đối chiếu cốt gạch 28.5cm phát hiện hụt cốt và tính khoảng đẩy', () => {
    // Mặt hoàn thiện ấn định 32cm (Mốc 2: d_cổ = 30cm)
    // Cốt gạch 28.5cm -> Hụt mỗi bậc = 30 - 28.5 = +1.5cm
    // 5 bậc: tổng cần đẩy cổ 1 ra ngoài = 5 * 1.5 = 7.5cm
    const res = calcBrickOffsetComparison({
      fixedTreadCm: 32,
      convention: 'exposed_nosing_only',
      rawBrickRunCm: 28.5,
      stepCount: 5,
      nosingCm: 2,
      overlapCm: 1,
      firstRiserOffsetCm: 2.5,
    });

    expect(res.requiredRiserToRiserCm).toBe(30);
    expect(res.cutWidthCm).toBe(33);
    expect(res.perStepDeltaCm).toBe(1.5);
    expect(res.totalPushOutCm).toBe(7.5);
    expect(res.status).toBe('hụt_cốt');
    expect(res.craftsmanAdvice).toContain('CỐT GẠCH BỊ HỤT');
    expect(res.craftsmanAdvice).toContain('7.5cm');
    expect(res.stepDetails).toHaveLength(5);
  });

  it('F01 - Chế độ B: Cốt gạch dư (gạch 31cm, hoàn thiện 28cm) cảnh báo đục gạch', () => {
    // Hoàn thiện 28cm (Mốc 2: d_cổ = 26cm)
    // Cốt gạch 31cm -> Dư mỗi bậc = 26 - 31 = -5cm
    const res = calcBrickOffsetComparison({
      fixedTreadCm: 28,
      convention: 'exposed_nosing_only',
      rawBrickRunCm: 31,
      stepCount: 4,
      nosingCm: 2,
      overlapCm: 1,
    });

    expect(res.requiredRiserToRiserCm).toBe(26);
    expect(res.perStepDeltaCm).toBe(-5);
    expect(res.status).toBe('dư_cốt');
    expect(res.craftsmanAdvice).toContain('CỐT GẠCH BỊ DƯ');
  });
});
