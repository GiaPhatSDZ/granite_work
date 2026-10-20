// @vitest-environment jsdom
// Independent acceptance probes for the workshop P2 closure claim at aa14c3b.
// Intentionally preserve failing cases until production behavior is corrected.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { calcFacadeLayout, calcSquareColumnAndBase } from '../../src/engine/math/columnAndFacade';
import { calcArcFromChordAndCamber } from '../../src/engine/math/curvedStoneGeometry';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';

afterEach(cleanup);

const arcInput = {
  moduleType: 'curved_stone_arc', subTab: 'arc', chordC: 210, camberH: 30,
  stoneWidthW: 30, stoneThickMm: 18, cutMargin: 2,
};

describe('Control P2 workshop acceptance at aa14c3b', () => {
  it('provides four shoulder stock strips with independent width/depth on a rectangular two-tier base', () => {
    const result = calcSquareColumnAndBase({
      rawWidthCm: 30, rawDepthCm: 80, clearanceCm: 2, stoneThickMm: 18,
      heightCm: 300, hasBase: true, baseTierCount: 2, hasBaseCap: true,
      baseTier1FlareCm: 5, baseTier2FlareCm: 2.5,
    });
    const strips = result.cutPieces.filter(p => p.id.startsWith('base_tier1_shoulder'));
    expect(strips.reduce((sum, p) => sum + p.quantity, 0)).toBe(4);
    expect(strips.map(p => p.blankLengthCm).sort((a, b) => a - b)).toEqual([49.6, 99.6]);
    expect(strips.every(p => p.blankWidthCm >= 2.5)).toBe(true);
  });

  it('does not instruct a door-center joint when the generated two-panel joint is 30cm away', () => {
    const result = calcFacadeLayout({
      clearSpanWidthCm: 260, leftColumnWidthCm: 20, rightColumnWidthCm: 80,
      columnHeightCm: 300, lintelHeightCm: 60, soffitDepthCm: 25,
      columnReturnDepthCm: 20, maxSlabLengthCm: 220, stoneThickMm: 18,
    });
    expect(result.lintelJointLayout.pieceCount).toBe(2);
    const firstPanel = result.cutPieces.find(p => p.id === 'facade_lintel_halves');
    expect(firstPanel).toBeDefined();
    const jointFromLeft = firstPanel!.blankLengthCm;
    const doorCenterFromLeft = result.leftColumnWidthCm + 260 / 2;
    // Either the panel layout must place this joint at the door center, or the
    // actual installation instruction must stop telling the worker it does.
    if (Math.abs(jointFromLeft - doorCenterFromLeft) > 0.1) {
      expect(result.installationSteps[4]).not.toMatch(/nối tim cửa|giáp tim cửa|ron tim cửa/i);
    }
  });

  it('shows the new major-arc perimeter/inner-edge instruction to the worker, not only in engine data', () => {
    render(<CurvedStoneWorkbench initialValues={{ ...arcInput, chordC: 100, camberH: 80, stoneWidthW: 25 }} />);
    // The API already contains these instructions. This checks the production UI.
    expect(screen.queryByText(/Uốn nẹp theo thứ tự chu vi đường cong/i)).not.toBeNull();
    expect(screen.queryByText(/vạch mép trong|đường cắt mép trong/i)).not.toBeNull();
  });

  it('retains the selected riser and its custom dimensions after save payload -> reopen -> save', () => {
    const firstSave = vi.fn();
    const first = render(<CurvedStoneWorkbench initialValues={{
      ...arcInput, hasRiser: true, riserHeightCm: 16.5, riserMarginCm: 6,
    }} onAddCutPieces={firstSave} />);
    fireEvent.click(screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }));
    expect(firstSave).toHaveBeenCalledTimes(1);
    const [originalPieces, , savedMeasurements] = firstSave.mock.calls[0];
    expect(originalPieces.some((p: { id: string }) => p.id === 'curved_riser_strip')).toBe(true);
    first.unmount();

    const secondSave = vi.fn();
    render(<CurvedStoneWorkbench initialValues={savedMeasurements} onAddCutPieces={secondSave} />);
    fireEvent.click(screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }));
    expect(secondSave).toHaveBeenCalledTimes(1);
    expect(secondSave.mock.calls[0][0]).toEqual(originalPieces);
  });

  it('blocks export when a selected riser has zero height instead of silently omitting that piece', () => {
    const save = vi.fn();
    render(<CurvedStoneWorkbench initialValues={{
      ...arcInput, hasRiser: true, riserHeightCm: 0, riserMarginCm: 4,
    }} onAddCutPieces={save} />);
    const button = screen.queryByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i });
    if (button) fireEvent.click(button);
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects an allowance that would emit a nonpositive riser stock length', () => {
    expect(() => calcArcFromChordAndCamber({
      chordLengthCm: 210, camberCm: 30, stoneWidthCm: 30,
      hasRiser: true, riserHeightCm: 15, riserMarginCm: -500,
    })).toThrow();
  });

  it('allows an explicit zero riser allowance without replacing it by the 4cm suggestion', () => {
    const result = calcArcFromChordAndCamber({
      chordLengthCm: 210, camberCm: 30, stoneWidthCm: 30,
      hasRiser: true, riserHeightCm: 16.5, riserMarginCm: 0,
    });
    const riser = result.cutPieces.find(p => p.id === 'curved_riser_strip');
    expect(riser?.blankWidthCm).toBe(16.5);
    expect(riser?.blankLengthCm).toBeCloseTo(result.arcLengthCm, 1);
    expect(result.riserMarginCm).toBe(0);
  });
});
