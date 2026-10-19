/**
 * HARNESS² PROBE: INVARIANT & DOMAIN VERIFICATION TEST SUITE
 * Dual Recursion Probe for Thợ Đá CAD Pro
 * Tests Invariant-seeking (INV) and Domain Constraints (DOM)
 */
import { describe, expect, it } from 'vitest';
import {
  calcRawBrickStepDivision,
  calcBrickOffsetComparison,
  calcFixedTreadStepDivision,
} from '../src/engine/math/stepDivision';
import {
  calcSquareColumnAndBase,
  calcFacadeLayout,
} from '../src/engine/math/columnAndFacade';
import {
  calcArcFromChordAndCamber,
  calcCircularColumnStaves,
} from '../src/engine/math/curvedStoneGeometry';
import {
  generateHV02ConfirmationSignature,
  verifyHV02Confirmation,
  type HV02WorkItemData,
} from '../src/features/contextLibrary/contextStorage';

describe('Harness² Invariant Verification (INV)', () => {
  it('INV-01: Mốc cuối kéo thước khép đúng 100% chiều dài hoàn thiện', () => {
    const r = calcRawBrickStepDivision({
      totalBrickLengthCm: 142.7,
      stepCount: 5,
      firstRiserOffsetCm: 2.5,
      lastRiserOffsetCm: 3.0,
      nosingCm: 2.0,
      overlapCm: 1.0,
    });
    expect(r.totalFinishLengthCm).toBe(142.2);
    expect(r.riserToRiserCm).toBeCloseTo(28.44, 5);
    expect(r.exposedWidthCm).toBeCloseTo(30.44, 5);
    expect(r.cutWidthCm).toBeCloseTo(31.44, 5);
    const lastMark = r.tapeMarksFromRiser1Cm[r.tapeMarksFromRiser1Cm.length - 1];
    expect(lastMark).toBe(142.2);
  });

  it('INV-02: Mọi phôi đà và đáy đà mặt tiền đều <= maxSlabLength', () => {
    const r = calcFacadeLayout({
      clearSpanWidthCm: 800,
      leftColumnWidthCm: 40,
      rightColumnWidthCm: 40,
      columnHeightCm: 320,
      lintelHeightCm: 60,
      soffitDepthCm: 25,
      columnReturnDepthCm: 20,
      maxSlabLengthCm: 220,
    });
    const lintelPieces = r.cutPieces.filter(
      (p) => p.id.startsWith('facade_lintel') || p.id.startsWith('facade_soffit')
    );
    for (const p of lintelPieces) {
      expect(p.blankLengthCm).toBeLessThanOrEqual(220);
    }
  });

  it('INV-03: Nắp đậy chân cột chữ nhật có đủ 2 phương W và D', () => {
    const r = calcSquareColumnAndBase({
      rawWidthCm: 30,
      rawDepthCm: 80,
      clearanceCm: 2.0,
      stoneThickMm: 18,
      heightCm: 300,
      hasBase: true,
      baseTierCount: 1,
      baseTier1FlareCm: 5.0,
      hasBaseCap: true,
    });
    const frontBack = r.cutPieces.find((p) => p.id === 'base_cap_front_back');
    const sides = r.cutPieces.find((p) => p.id === 'base_cap_sides');
    expect(frontBack).toBeDefined();
    expect(sides).toBeDefined();
    expect(sides!.blankLengthCm).toBeGreaterThanOrEqual(97.6);
    expect(sides!.blankLengthCm).toBeGreaterThan(frontBack!.blankLengthCm);
  });

  it('INV-04: Cung lớn tính đúng góc >180° và nửa vòng tròn tính chính xác 180°', () => {
    const major = calcArcFromChordAndCamber({ chordLengthCm: 100, camberCm: 80, stoneWidthCm: 20 });
    const expectedTheta = (4 * Math.atan((2 * 80) / 100) * 180) / Math.PI;
    expect(major.centralAngleDeg).toBeCloseTo(expectedTheta, 1);
    expect(major.centralAngleDeg).toBeGreaterThan(180);

    const semi = calcArcFromChordAndCamber({ chordLengthCm: 100.1, camberCm: 50.05, stoneWidthCm: 20 });
    expect(semi.centralAngleDeg).toBeCloseTo(180.0, 2);
  });

  it('INV-05: Từ chối cưa xẻ khi độ dày đá không đủ thịt mài tròn cột đa giác', () => {
    expect(() =>
      calcCircularColumnStaves({
        rawDiameterCm: 100,
        clearanceCm: 2,
        stoneThickMm: 18,
        heightCm: 300,
        facetCount: 8,
      })
    ).toThrow(/không đủ thịt mài tròn/i);
  });

  it('INV-06: Chữ ký số xác nhận chứa mã băm mật mã chuẩn SHA-256 (64 hex characters)', () => {
    const sig = generateHV02ConfirmationSignature({
      outerR: 30,
      innerR: 12,
      rotationDeg: 0,
      jointGapMm: 0,
      stoneThicknessMm: 18,
      lightMaterial: 'Trắng Ý',
      darkMaterial: 'Đen Campuchia',
    });
    expect(sig).toContain('-SHA256:');
    expect(sig).toMatch(/[0-9a-f]{64}$/);

    const validData: HV02WorkItemData = {
      schemaVersion: 1,
      type: 'hv02_star_8',
      outerR: 30,
      innerR: 12,
      rotationDeg: 0,
      jointGapMm: 0,
      stoneThicknessMm: 18,
      lightMaterial: 'Trắng Ý',
      darkMaterial: 'Đen Campuchia',
      method: 'ruler_square',
      currentStepIdx: 3,
      activeTab: 'cut',
      isConfirmed: true,
      confirmationSignature: sig,
      updatedAt: Date.now(),
    };
    expect(verifyHV02Confirmation(validData)).toBe(true);
  });
});

describe('Harness² Domain Verification (DOM)', () => {
  it('DOM-01: Từ chối C=0 thay vì tự ý fallback về C=100cm', () => {
    expect(() =>
      calcArcFromChordAndCamber({ chordLengthCm: 0, camberCm: 20, stoneWidthCm: 30 })
    ).toThrow();
  });

  it('DOM-02: Cổ bậc 1 đẩy thêm 7.5cm + 2.5cm cốt đầu = 10.0cm', () => {
    const cmp = calcBrickOffsetComparison({
      stepCount: 5,
      fixedTreadCm: 32,
      nosingCm: 2,
      overlapCm: 1,
      firstRiserOffsetCm: 2.5,
      rawBrickRunCm: 28.5,
    });
    expect(cmp.stepDetails[0].mortarOffsetFromBrickCm).toBe(10.0);
  });

  it('DOM-03: Không tự ý sinh phôi cổ bậc cong 15cm khi hasRiser !== true', () => {
    const r = calcArcFromChordAndCamber({ chordLengthCm: 200, camberCm: 20, stoneWidthCm: 30 });
    const hasRiser = r.cutPieces.some((p) => p.id === 'curved_riser_strip');
    expect(hasRiser).toBe(false);
  });
});
