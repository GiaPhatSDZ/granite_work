// Control reinspection: keep the original 13 regression cases unchanged.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HV02InteractiveGuide } from '../../src/components/guide/HV02InteractiveGuide';
import { calcHV02Star8 } from '../../src/engine/math/hv02Star8';
import { generateHV02PrintPages } from '../../src/engine/math/hv02PrintTiling';
import { calc3DStarPatternAndJig } from '../../src/engine/math/fieldModules';

describe('Control HV02 reinspection round 2', () => {
  it.each([
    { initialR: 0, initialRInner: 12 },
    { initialR: 30, initialRInner: 28 },
  ])('renders an invalid measurement without crashing: %j', (props) => {
    expect(() => renderToStaticMarkup(<HV02InteractiveGuide {...props} />)).not.toThrow();
  });

  it('prints valid R=60/r=50 geometry at one mm per SVG unit', () => {
    const model = calcHV02Star8({ outerRadiusCm: 60, innerRadiusCm: 50 });
    expect(model.isValid).toBe(true);
    const printed = generateHV02PrintPages(model);
    expect(printed.pages.length).toBeGreaterThan(0);
    for (const page of printed.pages) {
      const svg = page.svgContent.match(/<svg width="([\d.]+)mm" height="([\d.]+)mm" viewBox="([^"]+)"/)!;
      const [, , width, height] = svg[3].trim().split(/\s+/).map(Number);
      // Default SVG preserveAspectRatio is xMidYMid meet, i.e. min(sx, sy).
      const actualMmPerUnit = Math.min(Number(svg[1]) / width, Number(svg[2]) / height);
      expect(actualMmPerUnit).toBeCloseTo(1, 10);
    }
  });

  it('legacy star_8 stock is wide enough for its own specified waist at R=30.3', () => {
    const old = calc3DStarPatternAndJig({ starType: 'star_8', outerRadiusCm: 30.3 });
    const requiredWidth = old.innerRadiusCm * Math.sin(Math.PI / 8);
    expect(old.cutPieces.length).toBeGreaterThan(0);
    for (const piece of old.cutPieces) {
      expect(piece.blankWidthCm + 1e-12).toBeGreaterThanOrEqual(requiredWidth);
    }
  });
});
