// Independent Control acceptance checks; no application behavior is changed.
import { describe, expect, it } from 'vitest';
import { calcHV02Star8 } from '../../src/engine/math/hv02Star8';
import { calc3DStarPatternAndJig } from '../../src/engine/math/fieldModules';
import { createCraftsmanDraft, evaluateCraftsmanDraft } from '../../src/features/craftsmanWizard/coreTemplates';
import { confirmContextDraft } from '../../src/features/contextLibrary/draft';
import { signature } from '../../src/features/contextLibrary/modelHelpers';
import type { Point2D } from '../../src/types/stone';

function area(poly: Point2D[]): number {
  return Math.abs(poly.reduce((sum, p, i) => {
    const q = poly[(i + 1) % poly.length];
    return sum + p.x * q.y - q.x * p.y;
  }, 0)) / 2;
}

function waistSide(poly: Point2D[]): number {
  const o = poly[0];
  const [a, e] = poly.slice(1).sort((p, q) =>
    Math.hypot(q.x - o.x, q.y - o.y) - Math.hypot(p.x - o.x, p.y - o.y));
  return (a.x - o.x) * (e.y - o.y) - (a.y - o.y) * (e.x - o.x);
}

describe('Control HV02 acceptance — independent regressions', () => {
  it('S and T jigs are opposite hands relative to the same O-to-A datum', () => {
    const r = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12 });
    const s = r.templates.find(t => t.id === 'HV02_JIG_RIGHT_S')!.polygon2D!;
    const t = r.templates.find(t => t.id === 'HV02_JIG_LEFT_T')!.polygon2D!;
    expect(waistSide(s) * waistSide(t)).toBeLessThan(0);
  });

  it('zero-allowance blank contains every vertex at r = 12.1 cm', () => {
    const r = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12.1, sawKerfMm: 0, grindMarginMm: 0 });
    for (const p of r.pieces) {
      const ys = p.polygon2D!.map(v => v.y);
      expect(p.blankWidthCm + 1e-12).toBeGreaterThanOrEqual(Math.max(...ys) - Math.min(...ys));
    }
  });

  it('assembled polygon area matches the stated unrounded geometry', () => {
    const r = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, rotationDeg: 13 });
    const drawn = [...r.fullStarPolygons.lightTriangles, ...r.fullStarPolygons.darkTriangles]
      .reduce((sum, polygon) => sum + area(polygon), 0);
    expect(drawn).toBeCloseTo(r.metrics.totalStarAreaCm2, 8);
  });

  it('unconfirmed nominal HV02 input does not authorize a confirmed workshop order', () => {
    expect(calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, jointGapMm: 0 })
      .canExportConfirmedCutSheet).toBe(false);
  });

  it.each([
    ['negative joint', { jointGapMm: -1 }],
    ['NaN joint', { jointGapMm: Number.NaN }],
    ['negative thickness', { stoneThicknessMm: -18 }],
    ['infinite rotation', { rotationDeg: Number.POSITIVE_INFINITY }],
    ['negative kerf', { sawKerfMm: -100 }],
  ])('rejects %s instead of returning exportable geometry', (_name, invalid) => {
    const r = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, ...invalid });
    expect(r.isValid).toBe(false);
    expect(r.canExportConfirmedCutSheet).toBe(false);
  });

  it('invalid radius does not generate a replacement 30 cm template', () => {
    const r = calcHV02Star8({ outerRadiusCm: 0, innerRadiusCm: 12 });
    expect(r.isValid).toBe(false);
    expect(r.templates).toHaveLength(0);
    expect(r.pieces).toHaveLength(0);
  });

  it('the legacy star_8 waist agrees with its template radius', () => {
    const r = calc3DStarPatternAndJig({ starType: 'star_8', outerRadiusCm: 30 });
    expect(r.templates?.[0].markingInstructions.join(' ')).toContain('12 cm');
    expect(r.innerRadiusCm).toBe(12);
  });

  it('confirmation signature describes the returned confirmed draft', () => {
    const d = createCraftsmanDraft('chieu_nghi_nhan_vien');
    d.fieldSources = Object.fromEntries(Object.keys(d.numbers).map(k => [k, 'measured']));
    d.materialLabel = 'Granite fixture';
    d.thicknessMm = 18;
    const c = confirmContextDraft(d);
    expect(c.confirmed).toBe(true);
    expect(c.confirmationSignature).toBe(signature(c));
  });

  it('missing independent borders remain missing during evaluation', () => {
    const d = createCraftsmanDraft('chieu_nghi_nhan_vien');
    d.numbers.backBorder = null;
    d.numbers.leftBorder = null;
    d.numbers.rightBorder = null;
    const r = evaluateCraftsmanDraft('chieu_nghi_nhan_vien', d);
    expect(r.validation.isValid).toBe(false);
    expect(r.preliminaryPieces).toHaveLength(0);
  });
});
