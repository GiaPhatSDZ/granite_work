// Control Review S01: Ấn định mặt bậc hoàn thiện -> Tính khoảng chia Mặt bóng cổ n đến Mặt bóng cổ n+1
import { describe, expect, it } from 'vitest';
import { calcFixedTreadStepDivision } from '../../src/engine/math/stepDivision';

describe('Control S01: Bài toán mặt bậc ấn định 32 cm, lợi 2 cm, gối cổ 1 cm', () => {
  it('Mốc 1: 32 cm gồm cả Lợi (2cm) và Gối cổ (1cm) -> Khoảng chia = 29 cm, Lộ = 31 cm, Cắt = 32 cm', () => {
    const result = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'include_nosing_and_overlap',
    });

    // Khoảng chia từ mặt bóng cổ bậc n đến mặt bóng cổ bậc n+1:
    expect(result.active.riserToRiserCm).toBe(29);
    // Mặt bước chân lộ ra (từ mặt bóng cổ ra đầu lợi):
    expect(result.active.exposedWidthCm).toBe(31);
    // Khổ phôi đá cắt mặt bậc:
    expect(result.active.cutWidthCm).toBe(32);
    // 3 đoạn phân rã cấu thành phôi: [Gối cổ 1cm] + [Khoảng chia cổ 29cm] + [Mũi lợi 2cm] = 32cm
    expect(result.active.overlapCm + result.active.riserToRiserCm + result.active.nosingCm).toBe(32);
  });

  it('Mốc 2: 32 cm đo từ Mặt bóng cổ ra tới đầu Lợi -> Khoảng chia = 30 cm, Khổ cắt = 33 cm, Lộ = 32 cm', () => {
    const result = calcFixedTreadStepDivision({
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      convention: 'exposed_nosing_only',
    });

    // Khoảng chia từ mặt bóng cổ bậc n đến mặt bóng cổ bậc n+1:
    expect(result.active.riserToRiserCm).toBe(30);
    // Mặt bước chân lộ ra (từ mặt bóng cổ ra đầu lợi):
    expect(result.active.exposedWidthCm).toBe(32);
    // Khổ phôi đá cắt mặt bậc (cộng thêm 1 cm gối cổ):
    expect(result.active.cutWidthCm).toBe(33);
    // 3 đoạn phân rã cấu thành phôi: [Gối cổ 1cm] + [Khoảng chia cổ 30cm] + [Mũi lợi 2cm] = 33cm
    expect(result.active.overlapCm + result.active.riserToRiserCm + result.active.nosingCm).toBe(33);
  });
});
