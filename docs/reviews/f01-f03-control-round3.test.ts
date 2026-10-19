// Additional acceptance checks for 159bd08; prior Control suites remain unchanged.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { calcRawBrickStepDivision } from '../../src/engine/math/stepDivision';
import { calcTamCapSteps } from '../../src/engine/math/stoneGeometry';
import { calcCircularColumnStaves } from '../../src/engine/math/curvedStoneGeometry';
import { calcSquareColumnAndBase } from '../../src/engine/math/columnAndFacade';
import { verifyHV02Confirmation, type HV02WorkItemData } from '../../src/features/contextLibrary/contextStorage';

function calculateOrReject<T>(calculate: () => T): T | null {
  try { return calculate(); } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/không hợp lệ|chưa hỗ trợ|không đủ|phải|vượt|lớn hơn|nhỏ hơn|invalid|unsupported|insufficient/i);
    return null;
  }
}

describe('Control 159bd08: follow the measurements all the way to fabrication', () => {
  it('keeps the same decimal cut width and closing mark through the actual Tam-cap engine', () => {
    const division = calcRawBrickStepDivision({
      totalBrickLengthCm: 142.7, stepCount: 5, firstRiserOffsetCm: 2.5,
      lastRiserOffsetCm: 3, nosingCm: 2, overlapCm: 1,
    });
    const pieces = calcTamCapSteps({
      rawRunCm: division.totalFinishLengthCm, stepCount: division.stepCount,
      nosingCm: division.nosingCm, overlapCm: division.overlapCm,
      lengthL3Cm: 200, miterCorners: 0,
    });
    expect(pieces.cutWidthCm).toBeCloseTo(division.cutWidthCm, 10);
    expect(pieces.stringMarksCm.at(-1)).toBeCloseTo(division.totalFinishLengthCm, 10);
  });

  it('keeps the circular-column dimensions 8cm / zero clearance / 8mm, or explicitly rejects them', () => {
    const result = calculateOrReject(() => calcCircularColumnStaves({
      rawDiameterCm: 8, clearanceCm: 0, stoneThickMm: 8, heightCm: 100, facetCount: 16,
    }));
    if (!result || result.canFabricate === false) return;
    expect(result.rawDiameterCm).toBe(8);
    expect(result.stoneThickCm).toBeCloseTo(0.8, 10);
    expect(result.finishDiameterCm).toBeCloseTo(9.6, 10);
  });

  it('does not turn a cleared column height into a 300cm stone order', () => {
    const result = calculateOrReject(() => calcSquareColumnAndBase({
      rawWidthCm: 30, rawDepthCm: 30, heightCm: 0, hasBase: false,
    }));
    if (!result) return;
    expect(result.cutPieces).toHaveLength(0);
  });
});

describe('Control 159bd08: legacy confirmation must not preserve an ambiguous snapshot', () => {
  it('downgrades a colliding legacy material signature rather than treating the changed pair as confirmed', () => {
    // Original pair was light="A::B", dark="C". The pre-JSON format loses that boundary.
    const legacyRaw = 'HV02-CONFIRMED-R30-r12-ROT0-GAP0-THK18-MAT:A::B::C';
    const digest = createHash('sha256').update(legacyRaw, 'utf8').digest('hex');
    const changed: HV02WorkItemData = {
      schemaVersion: 1, type: 'hv02_star_8', outerR: 30, innerR: 12,
      rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
      lightMaterial: 'A', darkMaterial: 'B::C', method: 'ruler_square',
      currentStepIdx: 0, activeTab: 'cut', isConfirmed: true,
      confirmationSignature: `HV02-CONFIRMED-R30-r12-SHA256:${digest}`, updatedAt: 0,
    };
    expect(verifyHV02Confirmation(changed)).toBe(false);
  });
});
