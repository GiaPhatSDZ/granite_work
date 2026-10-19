// Independent Control checks for b2dbd4f. These assert field geometry, not source strings.
import { describe, expect, it } from 'vitest';
import { calcRawBrickStepDivision, calcBrickOffsetComparison, calcFixedTreadStepDivision } from '../../src/engine/math/stepDivision';
import { calcSquareColumnAndBase, calcFacadeLayout } from '../../src/engine/math/columnAndFacade';
import { calcArcFromChordAndCamber, calcCircularColumnStaves } from '../../src/engine/math/curvedStoneGeometry';

function calculateOrReject<T>(fn: () => T): T | null {
  try { return fn(); } catch (error) {
    // A clear domain rejection is acceptable; an unrelated runtime crash is not.
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/không hợp lệ|chưa hỗ trợ|không đủ|phải|vượt|lớn hơn|nhỏ hơn|invalid|unsupported|insufficient/i);
    return null;
  }
}

// Accept an explicit unsupported/invalid result instead of demanding unsafe fabrication.
function blocked(result: unknown): boolean {
  if (!result) return true;
  const r = result as Record<string, any>;
  return r.isValid === false || r.validation?.isValid === false || r.canExportCutList === false || r.canFabricate === false;
}

const facadeInput = {
  clearSpanWidthCm: 260, leftColumnWidthCm: 40, rightColumnWidthCm: 40,
  columnHeightCm: 320, lintelHeightCm: 60, soffitDepthCm: 25,
  columnReturnDepthCm: 20, maxSlabLengthCm: 220,
};

describe('Control F01-F03: reference examples', () => {
  it.each([
    ['include_nosing_and_overlap', 29, 31, 32],
    ['exposed_nosing_only', 30, 32, 33],
  ] as const)('keeps S01 reference convention %s', (convention, gap, exposed, blank) => {
    const r = calcFixedTreadStepDivision({ fixedTreadCm: 32, nosingCm: 2, overlapCm: 1, convention });
    expect(r.active.riserToRiserCm).toBe(gap);
    expect(r.active.exposedWidthCm).toBe(exposed);
    expect(r.active.cutWidthCm).toBe(blank);
  });

  it.each([[8, 22.5], [12, 15], [16, 11.25]])('keeps the polygon saw angle for %i staves', (facetCount, expected) => {
    const r = calcCircularColumnStaves({ rawDiameterCm: 36, heightCm: 300, facetCount });
    expect(r.bladeTiltAngleDeg).toBe(expected);
  });

  it('matches the minor-arc radius and length for C=200/h=20', () => {
    const r = calcArcFromChordAndCamber({ chordLengthCm: 200, camberCm: 20 });
    expect(r.radiusCm).toBe(260);
    expect(r.arcLengthCm).toBeCloseTo(260 * 4 * Math.atan(0.2), 0);
  });
});

describe('Control F01: close the measured endpoints and keep the declared first-riser move', () => {
  it('ends the tape marks exactly at the finished measured end, without accumulating rounded step widths', () => {
    const r = calcRawBrickStepDivision({ stepCount: 5, totalBrickLengthCm: 142.7, firstRiserOffsetCm: 2.5, lastRiserOffsetCm: 3 });
    expect(r.totalFinishLengthCm).toBeCloseTo(142.2, 8);
    expect(r.tapeMarksFromRiser1Cm.at(-1)).toBeCloseTo(r.totalFinishLengthCm, 8);
  });

  it('makes the first-riser row agree with the advertised 7.5cm move for five 1.5cm gaps', () => {
    const r = calcBrickOffsetComparison({ fixedTreadCm: 32, rawBrickRunCm: 28.5, stepCount: 5, firstRiserOffsetCm: 2.5 });
    expect(r.totalPushOutCm).toBe(7.5);
    expect(r.stepDetails[0].mortarOffsetFromBrickCm).toBeCloseTo(2.5 + r.totalPushOutCm, 8);
  });
});

describe('Control F02: real dimensions and stock coverage', () => {
  it('does not silently turn an 8cm core, zero clearance and 8mm stone into larger values', () => {
    const r = calculateOrReject(() => calcSquareColumnAndBase({ rawWidthCm: 8, rawDepthCm: 8, clearanceCm: 0, stoneThickMm: 8, heightCm: 100, hasBase: false }));
    if (blocked(r)) return;
    expect(r!.finishWidthCm).toBeCloseTo(8 + 2 * 0.8, 8);
  });

  it('provides two cap blanks long enough for the deeper side of a rectangular base', () => {
    const r = calcSquareColumnAndBase({ rawWidthCm: 30, rawDepthCm: 80, heightCm: 200, hasBase: true, baseTierCount: 1, baseTier1FlareCm: 5, hasBaseCap: true });
    const requiredLongSide = r.baseConfig!.capDepthCm;
    const caps = r.cutPieces.filter(p => p.id.startsWith('base_cap'));
    const longEnoughCount = caps.reduce((sum, p) => sum + (p.blankLengthCm >= requiredLongSide ? p.quantity : 0), 0);
    expect(longEnoughCount).toBeGreaterThanOrEqual(2);
  });

  it('never emits a lintel blank longer than the stated available slab length', () => {
    const r = calcFacadeLayout({ ...facadeInput, clearSpanWidthCm: 800 });
    const lintel = r.cutPieces.filter(p => p.id.startsWith('facade_lintel'));
    expect(lintel.length).toBeGreaterThan(0);
    expect(Math.max(...lintel.map(p => p.blankLengthCm))).toBeLessThanOrEqual(220);
  });

  it('also splits the 260cm soffit when available slab length is 220cm', () => {
    const r = calcFacadeLayout(facadeInput);
    const soffit = r.cutPieces.filter(p => p.id.startsWith('facade_soffit'));
    expect(soffit.length).toBeGreaterThan(0);
    expect(Math.max(...soffit.map(p => p.blankLengthCm))).toBeLessThanOrEqual(220);
  });

  it('does not claim door-centered symmetry around the facade midpoint when side columns differ', () => {
    const left = 20, right = 80, opening = 260;
    const r = calcFacadeLayout({ ...facadeInput, leftColumnWidthCm: left, rightColumnWidthCm: right, clearSpanWidthCm: opening });
    if (!r.lintelJointLayout.isSymmetrical) return;
    const centerOfMiddlePiece = r.lintelJointLayout.sidePieceWidthCm! + r.lintelJointLayout.centerPieceWidthCm! / 2;
    expect(centerOfMiddlePiece).toBeCloseTo(left + opening / 2, 8);
  });
});

describe('Control F03: unsupported geometry must not become a cutting instruction', () => {
  it('keeps an exact semicircle exact instead of rounding its radius before calculating the angle', () => {
    const r = calcArcFromChordAndCamber({ chordLengthCm: 100.1, camberCm: 50.05, stoneWidthCm: 10 });
    expect(r.centralAngleDeg).toBeCloseTo(180, 1);
    expect(r.arcLengthCm).toBeCloseTo(Math.PI * 50.05, 0);
  });

  it('rejects a zero chord rather than replacing it with a 100cm example', () => {
    const r = calculateOrReject(() => calcArcFromChordAndCamber({ chordLengthCm: 0, camberCm: 20 }));
    if (blocked(r)) return;
    expect(r!.cutPieces).toHaveLength(0);
  });

  it('uses the major arc for h>C/2 or explicitly blocks that unsupported case', () => {
    const r = calculateOrReject(() => calcArcFromChordAndCamber({ chordLengthCm: 100, camberCm: 80, stoneWidthCm: 10 }));
    if (blocked(r)) return;
    const expectedAngle = 4 * Math.atan(2 * 80 / 100) * 180 / Math.PI;
    expect(r!.centralAngleDeg).toBeCloseTo(expectedAngle, 0);
  });

  it('does not fabricate an annular tread whose requested width exceeds its outer radius', () => {
    const r = calculateOrReject(() => calcArcFromChordAndCamber({ chordLengthCm: 40, camberCm: 20, stoneWidthCm: 30 }));
    if (blocked(r)) return;
    expect(r!.innerRadiusCm).toBeCloseTo(r!.radiusCm - r!.stoneWidthCm, 8);
    expect(r!.innerRadiusCm).toBeGreaterThan(0);
  });

  it('does not promise a continuous ground circular wall when the inner polygon already protrudes beyond the target circle', () => {
    const r = calculateOrReject(() => calcCircularColumnStaves({ rawDiameterCm: 100, clearanceCm: 2, stoneThickMm: 18, heightCm: 300, facetCount: 8 }));
    if (blocked(r)) return;
    const innerVertexRadius = (r!.finishRadiusCm - r!.stoneThickCm) / Math.cos(Math.PI / r!.facetCount);
    expect(r!.finishRadiusCm - innerVertexRadius).toBeGreaterThan(0);
  });

  it('does not add an unmeasured 15cm riser to a generic curved-stone calculation', () => {
    const r = calcArcFromChordAndCamber({ chordLengthCm: 200, camberCm: 20, stoneWidthCm: 30 });
    expect(r.cutPieces.find(p => p.id === 'curved_riser_strip')).toBeUndefined();
  });
});
