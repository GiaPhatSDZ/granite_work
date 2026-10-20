// @vitest-environment jsdom
// Acceptance follow-up for the new W05 parameters and workshop copy output.
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ColumnAndFacadeWorkbench } from '../../src/components/cad/ColumnAndFacadeWorkbench';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';
import { calcSquareColumnAndBase } from '../../src/engine/math/columnAndFacade';

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
  else Reflect.deleteProperty(navigator, 'clipboard');
});

const engineBase = {
  rawWidthCm: 30, rawDepthCm: 80, clearanceCm: 2, stoneThickMm: 18,
  heightCm: 300, hasBase: true, baseTierCount: 2 as const,
  baseTier1FlareCm: 5, baseTier2FlareCm: 2.5,
};

describe('Control follow-up at 293c08a', () => {
  it('keeps lower shoulder stock when only the top cap is disabled and preserves zero allowance', () => {
    const result = calcSquareColumnAndBase({
      ...engineBase, hasBaseCap: false, hasTier1Shoulder: true, baseCapMarginCm: 0,
    });
    expect(result.cutPieces.some(p => p.id.startsWith('base_cap'))).toBe(false);
    const shoulder = result.cutPieces.filter(p => p.id.startsWith('base_tier1_shoulder'));
    expect(shoulder.reduce((n, p) => n + p.quantity, 0)).toBe(4);
    expect(shoulder.map(p => p.blankLengthCm).sort((a, b) => a - b)).toEqual([47.6, 97.6]);
    expect(shoulder.every(p => p.blankWidthCm === 2.5)).toBe(true);
  });

  it('preserves the chosen shoulder omission and custom cap allowance after save -> reopen -> save', () => {
    const firstSave = vi.fn();
    const first = render(<ColumnAndFacadeWorkbench initialValues={{
      moduleType: 'column_facade_column', subTab: 'column',
      rawWidth: 30, rawDepth: 80, clearance: 2, stoneThickMm: 18, height: 300,
      hasBase: true, baseTierCount: 2, t1Flare: 5, t2Flare: 2.5,
      hasBaseCap: true, hasTier1Shoulder: false, baseCapMarginCm: 0,
    }} onAddCutPieces={firstSave} />);
    fireEvent.click(screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }));
    expect(firstSave).toHaveBeenCalledTimes(1);
    const [beforePieces, , savedMeasurements] = firstSave.mock.calls[0];
    expect(beforePieces.some((p: { id: string }) => p.id.startsWith('base_tier1_shoulder'))).toBe(false);
    first.unmount();
    const secondSave = vi.fn();
    render(<ColumnAndFacadeWorkbench initialValues={savedMeasurements} onAddCutPieces={secondSave} />);
    fireEvent.click(screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }));
    expect(secondSave).toHaveBeenCalledTimes(1);
    expect(secondSave.mock.calls[0][0]).toEqual(beforePieces);
  });

  it('rejects a cap/shoulder allowance that would emit negative stock dimensions', () => {
    expect(() => calcSquareColumnAndBase({
      ...engineBase, hasBaseCap: true, hasTier1Shoulder: true, baseCapMarginCm: -100,
    })).toThrow();
  });

  it('includes inner-edge guidance in major-arc workshop copy or explicitly labels it as outer-edge-only', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<CurvedStoneWorkbench initialValues={{
      subTab: 'arc', chordC: 100, camberH: 80, stoneWidthW: 25,
    }} />);
    fireEvent.click(screen.getByRole('button', { name: /Sao Chép Bảng/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    // Copying only the outer coordinate table can be supported, but its scope
    // must be explicit so it is not mistaken for the complete cutting guide.
    expect(writeText.mock.calls[0][0]).toMatch(/R_trong|mép trong|chỉ[^\n]*mép ngoài|không[^\n]*đủ[^\n]*cắt/i);
  });
});
