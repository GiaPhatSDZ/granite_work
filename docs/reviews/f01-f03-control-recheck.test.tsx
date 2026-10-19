// Independent acceptance checks for checkpoint 8668782. Application code is unchanged.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';
import { ColumnAndFacadeWorkbench } from '../../src/components/cad/ColumnAndFacadeWorkbench';
import { calcRawBrickStepDivision } from '../../src/engine/math/stepDivision';
import { calcFacadeLayout } from '../../src/engine/math/columnAndFacade';
import { calcArcFromChordAndCamber } from '../../src/engine/math/curvedStoneGeometry';
import {
  createHV02ConfirmationFingerprint, generateHV02ConfirmationSignature,
  verifyHV02Confirmation, type HV02WorkItemData,
} from '../../src/features/contextLibrary/contextStorage';

const facade = {
  clearSpanWidthCm: 800.1, leftColumnWidthCm: 40, rightColumnWidthCm: 40,
  columnHeightCm: 320, lintelHeightCm: 60, soffitDepthCm: 25,
  columnReturnDepthCm: 20, maxSlabLengthCm: 220,
};
const snapshot = {
  outerR: 30, innerR: 12, rotationDeg: 0, jointGapMm: 0,
  stoneThicknessMm: 18, lightMaterial: 'Trắng Ý', darkMaterial: 'Đen Campuchia',
};

function acceptedOrBlocked<T>(calculate: () => T): T | null {
  try { return calculate(); } catch (error) {
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/không hợp lệ|chưa hỗ trợ|không đủ|phải|vượt|lớn hơn|nhỏ hơn|invalid|unsupported|insufficient/i);
    return null;
  }
}

describe('Control R1: invalid measurements must leave editable UI', () => {
  it.each([
    { chordC: 0 },
    { chordC: 40, camberH: 20, stoneWidthW: 30 },
    { subTab: 'column', rawDiameter: 100, facetCount: 8, colStoneThickMm: 18 },
  ])('keeps curved-workbench inputs available for %j', (initialValues) => {
    let markup = '';
    expect(() => { markup = renderToStaticMarkup(<CurvedStoneWorkbench initialValues={initialValues} />); }).not.toThrow();
    expect(markup).toContain('<input');
  });

  it('keeps square-column inputs available when the width is cleared to zero', () => {
    let markup = '';
    expect(() => { markup = renderToStaticMarkup(<ColumnAndFacadeWorkbench initialValues={{ rawWidth: 0 }} />); }).not.toThrow();
    expect(markup).toContain('<input');
  });
});

describe('Control R1: dimensions must close in both marks and actual cut widths', () => {
  it('keeps 28.44cm between the 142.2cm / 5 marks and derives the same cut width', () => {
    const r = calcRawBrickStepDivision({ totalBrickLengthCm: 142.7, stepCount: 5, firstRiserOffsetCm: 2.5, lastRiserOffsetCm: 3, nosingCm: 2, overlapCm: 1 });
    expect(r.riserToRiserCm).toBeCloseTo(r.totalFinishLengthCm / r.stepCount, 10);
    expect(r.cutWidthCm).toBeCloseTo(r.totalFinishLengthCm / r.stepCount + 3, 10);
  });

  it('does not lose material coverage when dividing decimal-length lintel and soffit', () => {
    const r = calcFacadeLayout(facade);
    const coverage = (prefix: string) => r.cutPieces.filter(p => p.id.startsWith(prefix))
      .reduce((s, p) => s + p.quantity * p.blankLengthCm, 0);
    expect(coverage('facade_lintel') + 1e-9).toBeGreaterThanOrEqual(r.totalWidthCm);
    expect(coverage('facade_soffit') + 1e-9).toBeGreaterThanOrEqual(facade.clearSpanWidthCm);
  });

  it('respects an explicitly available 80cm slab or rejects that layout', () => {
    const r = acceptedOrBlocked(() => calcFacadeLayout({ ...facade, clearSpanWidthCm: 170, leftColumnWidthCm: 10, rightColumnWidthCm: 20, maxSlabLengthCm: 80 }));
    if (!r) return;
    const pieces = r.cutPieces.filter(p => /^facade_(lintel|soffit)/.test(p.id));
    expect(pieces.length).toBeGreaterThan(0);
    for (const piece of pieces) expect(piece.blankLengthCm).toBeLessThanOrEqual(80);
  });
});

describe('Control R1: a correct major-arc angle must also yield a complete template', () => {
  it('includes both overhanging extrema for C=100/h=80, or explicitly blocks the template', () => {
    const r = acceptedOrBlocked(() => calcArcFromChordAndCamber({ chordLengthCm: 100, camberCm: 80, stoneWidthCm: 10 }));
    if (!r) return;
    // Centre = (C/2, h-R). Both leftmost and rightmost points belong to this major arc.
    const xs = r.templatePoints.map(p => p.xCm);
    expect(Math.min(...xs)).toBeLessThanOrEqual(50 - r.radiusCm + 1e-8);
    expect(Math.max(...xs)).toBeGreaterThanOrEqual(50 + r.radiusCm - 1e-8);
  });

  it.each([
    { stoneWidthCm: 0 }, { stoneWidthCm: -10 },
    { stoneThickMm: 0 }, { cutMarginCm: -20 },
  ])('does not emit a fabrication blank for invalid parameters %j', (invalid) => {
    const r = acceptedOrBlocked(() => calcArcFromChordAndCamber({ chordLengthCm: 200, camberCm: 20, ...invalid }));
    if (!r) return;
    expect(r.cutPieces).toHaveLength(0);
  });
});

describe('Control R1: independently verify SHA-256 and snapshot identity', () => {
  it.each(['Trắng Ý', 'Đá sáng 🪨'])('matches node:crypto SHA-256 for Unicode material %s', (lightMaterial) => {
    const data = { ...snapshot, lightMaterial };
    const expectedHash = createHash('sha256').update(createHV02ConfirmationFingerprint(data), 'utf8').digest('hex');
    expect(generateHV02ConfirmationSignature(data).split('-SHA256:')[1]).toBe(expectedHash);
  });

  it('distinguishes different material pairs even if their names contain separators', () => {
    const first = { ...snapshot, lightMaterial: 'A::B', darkMaterial: 'C' };
    const second = { ...snapshot, lightMaterial: 'A', darkMaterial: 'B::C' };
    expect(generateHV02ConfirmationSignature(first)).not.toBe(generateHV02ConfirmationSignature(second));
  });

  it('does not accept an arbitrary signature format merely because the digest suffix matches', () => {
    const digest = generateHV02ConfirmationSignature(snapshot).split('-SHA256:')[1];
    const data: HV02WorkItemData = {
      ...snapshot, schemaVersion: 1, type: 'hv02_star_8', method: 'ruler_square',
      currentStepIdx: 0, activeTab: 'cut', isConfirmed: true,
      confirmationSignature: `UNSUPPORTED-VERSION:${digest}`, updatedAt: 0,
    };
    expect(verifyHV02Confirmation(data)).toBe(false);
  });
});
