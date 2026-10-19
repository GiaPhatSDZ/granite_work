import { describe, expect, it } from 'vitest';
import { calcFixedTreadStepDivision } from '../stepDivision';

describe('S01: Bài toán ấn định mặt bậc hoàn thiện -> Tính khoảng chia mặt bóng cổ n đến n+1', () => {
  it('tính chính xác bài toán Control: mặt bậc 32cm, lợi 2cm, gối cổ 1cm cho cả Mốc 1 và Mốc 2', () => {
    // 1. Mốc 1: 32 cm đã bao gồm cả Lợi (2cm) và Gối cổ (1cm)
    const resMoc1 = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'include_nosing_and_overlap',
    });

    // Khoảng chia từ Mặt bóng cổ bậc n đến Mặt bóng cổ bậc n+1: 32 - 2 - 1 = 29 cm
    expect(resMoc1.active.riserToRiserCm).toBe(29);
    // Mặt lộ từ mặt bóng cổ ra đầu lợi: 31 cm (hoặc 29 + 2 = 31 cm)
    expect(resMoc1.active.exposedWidthCm).toBe(31);
    // Khổ phôi đá cắt: 32 cm
    expect(resMoc1.active.cutWidthCm).toBe(32);

    // 2. Mốc 2: 32 cm là mặt hoàn thiện đo đúng từ Mặt bóng cổ ra tới đầu Lợi
    const resMoc2 = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'exposed_nosing_only',
    });

    // Khoảng chia từ Mặt bóng cổ bậc n đến Mặt bóng cổ bậc n+1: 32 - 2 = 30 cm
    expect(resMoc2.active.riserToRiserCm).toBe(30);
    // Mặt bước chân lộ ra: 32 cm
    expect(resMoc2.active.exposedWidthCm).toBe(32);
    // Khổ phôi đá cắt mặt bậc (cộng thêm 1cm gối dưới cổ): 32 + 1 = 33 cm
    expect(resMoc2.active.cutWidthCm).toBe(33);

    // 3. Kết quả luôn trả về song song cả 2 mốc để thợ đối chiếu
    expect(resMoc1.moc1.riserToRiserCm).toBe(29);
    expect(resMoc1.moc2.riserToRiserCm).toBe(30);
    expect(resMoc1.moc1.cutWidthCm).toBe(32);
    expect(resMoc1.moc2.cutWidthCm).toBe(33);
  });

  it('xử lý các kích thước thực tế khác tại xưởng đá (mặt bậc 30cm, 28cm, 35cm)', () => {
    // Bậc 30cm, lợi 2.5cm, gối cổ 1.5cm (Mốc 2)
    const res30 = calcFixedTreadStepDivision({
      fixedTreadCm: 30,
      nosingCm: 2.5,
      overlapCm: 1.5,
      convention: 'exposed_nosing_only',
    });
    expect(res30.active.riserToRiserCm).toBe(27.5);
    expect(res30.active.cutWidthCm).toBe(31.5);

    // Bậc 28cm, lợi 2.0cm, gối cổ 1.0cm (Mốc 1)
    const res28 = calcFixedTreadStepDivision({
      fixedTreadCm: 28,
      nosingCm: 2.0,
      overlapCm: 1.0,
      convention: 'include_nosing_and_overlap',
    });
    expect(res28.active.riserToRiserCm).toBe(25);
    expect(res28.active.cutWidthCm).toBe(28);
    expect(res28.active.exposedWidthCm).toBe(27);
  });

  it('chống giá trị âm hoặc rỗng an toàn', () => {
    const resZero = calcFixedTreadStepDivision({
      fixedTreadCm: 0,
      nosingCm: 2,
      overlapCm: 1,
    });
    expect(resZero.active.riserToRiserCm).toBe(0);
    expect(resZero.active.cutWidthCm).toBe(1); // 0 + 1 gối cổ
  });
});
