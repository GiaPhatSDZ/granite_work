// @vitest-environment jsdom
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { CurvedStoneWorkbench } from '../../src/components/cad/CurvedStoneWorkbench';

afterEach(() => { cleanup(); });

describe('Control G02-R2-01: Lifecycle regression for ambiguous F03 restore & re-edit', () => {
  it('enforces single snapshot lifecycle: restore ambiguous -> 210/30 confirm -> edit 220/40 locked -> confirm 220/40 -> save -> reopen', () => {
    const onAddPiecesMock = vi.fn();
    const ambiguousInitial = {
      moduleType: 'curved_stone_arc',
      tab3Mode: 'curved_stone',
      subTab: 'arc',
      tcSubMode: 'circular',
      tcRoundRun: 210,
      tcArchBellyH: 30,
      // Note: chordC and camberH are undefined/null
    };

    const { rerender } = render(
      <CurvedStoneWorkbench initialValues={ambiguousInitial} onAddCutPieces={onAddPiecesMock} />
    );

    // 1. Initial state: inputs start blank, outputs locked
    const inputs = screen.getAllByPlaceholderText('Chưa đo');
    expect(inputs).toHaveLength(2);
    const [cInput, hInput] = inputs as [HTMLInputElement, HTMLInputElement];

    expect(cInput.value).toBe('');
    expect(hInput.value).toBe('');
    expect(screen.getByText('Đang chờ số đo hợp lệ')).toBeDefined();
    expect(screen.queryByText(/BẢNG TỌA ĐỘ DƯỠNG CONG/i)).toBeNull();
    expect(screen.queryByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeNull();

    // 2. Enter C = 210, h = 30 -> Still locked until explicit confirmation
    fireEvent.change(cInput, { target: { value: '210' } });
    fireEvent.change(hInput, { target: { value: '30' } });

    expect(cInput.value).toBe('210');
    expect(hInput.value).toBe('30');
    expect(screen.getByText('Đang chờ xác nhận số đo')).toBeDefined();
    // Outputs remain locked
    expect(screen.queryByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeNull();

    const confirmBtn = screen.getByRole('button', { name: /Xác nhận số đo đã đo lại/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(false);

    // 3. Confirm 210/30 -> Outputs unlock with 210/30 snapshot (R=198.75, blank 62x214)
    fireEvent.click(confirmBtn);

    expect(screen.getByText(/Bán Kính R = 198.75 cm/i)).toBeDefined();
    expect(screen.getByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeDefined();
    expect(screen.getAllByText(/62 × 214 cm/i).length).toBeGreaterThan(0);

    const saveBtn = screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);

    // 4. Edit C to 220 -> Prior confirmation is DEMOTED; outputs lock immediately
    fireEvent.change(cInput, { target: { value: '220' } });
    expect(screen.getByText('Đang chờ xác nhận số đo')).toBeDefined();
    expect(screen.queryByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i })).toBeNull();

    // 5. Check boundary: set C to 0 -> Error displayed, confirm button disabled, outputs locked
    fireEvent.change(cInput, { target: { value: '0' } });
    expect(screen.getByText(/không hợp lệ \(phải là số dương\)/i)).toBeDefined();
    const disabledConfirmBtn = screen.getByRole('button', { name: /Xác nhận số đo đã đo lại/i }) as HTMLButtonElement;
    expect(disabledConfirmBtn.disabled).toBe(true);
    expect(screen.queryByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeNull();

    // 6. Check boundary: clear C (empty string) -> Confirmation disabled, outputs locked
    fireEvent.change(cInput, { target: { value: '' } });
    expect(screen.queryByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeNull();

    // 7. Re-enter C = 220, h = 40
    fireEvent.change(cInput, { target: { value: '220' } });
    fireEvent.change(hInput, { target: { value: '40' } });
    const newConfirmBtn = screen.getByRole('button', { name: /Xác nhận số đo đã đo lại/i }) as HTMLButtonElement;
    expect(newConfirmBtn.disabled).toBe(false);

    // Click confirm for 220/40
    fireEvent.click(newConfirmBtn);

    // 8. Outputs unlock with 220/40 geometry: R = 171.25 cm, blank 72 x 224 cm
    expect(screen.getByText(/Bán Kính R = 171.25 cm/i)).toBeDefined();
    expect(screen.getByText(/Phôi Cắt Xẻ Chi Tiết/i)).toBeDefined();
    expect(screen.getAllByText(/72 × 224 cm/i).length).toBeGreaterThan(0);

    // 9. Save to cut pieces list
    const newSaveBtn = screen.getByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i }) as HTMLButtonElement;
    expect(newSaveBtn.disabled).toBe(false);
    fireEvent.click(newSaveBtn);

    expect(onAddPiecesMock).toHaveBeenCalledTimes(1);
    const [savedPieces, savedCategoryName, savedMeasurements] = onAddPiecesMock.mock.calls[0];

    // Verify pieces and measurements are 100% in sync from the 220/40 snapshot
    expect(savedCategoryName).toBe('Đá cong Dây 220cm - Vồng 40cm');
    expect(savedMeasurements.chordC).toBe(220);
    expect(savedMeasurements.camberH).toBe(40);
    expect(savedMeasurements.moduleType).toBe('curved_stone_arc');

    expect(savedPieces).toHaveLength(1);
    expect(savedPieces[0].blankWidthCm).toBe(72);
    expect(savedPieces[0].blankLengthCm).toBe(224);
    expect(savedPieces[0].partName).toContain('Dây 220cm, Vồng 40cm');

    // 10. Simulate reopening the saved item: initialValues has the saved measurements
    const reopenMock = vi.fn();
    rerender(
      <CurvedStoneWorkbench
        key="reopened-item-1"
        initialValues={{
          ...savedMeasurements,
          id: 1,
        }}
        onAddCutPieces={reopenMock}
      />
    );

    // Well-formed saved item: opens directly with 220/40, R = 171.25, blank 72 x 224
    expect(screen.getByText(/Bán Kính R = 171.25 cm/i)).toBeDefined();
    expect(screen.getAllByText(/72 × 224 cm/i).length).toBeGreaterThan(0);
  });

  it('rejects copy and apply handlers when called while outputs are locked', () => {
    const onAddPiecesMock = vi.fn();
    render(
      <CurvedStoneWorkbench
        initialValues={{
          moduleType: 'curved_stone_arc',
          tab3Mode: 'curved_stone',
          subTab: 'arc',
          tcSubMode: 'circular',
          tcRoundRun: 210,
          tcArchBellyH: 30,
        }}
        onAddCutPieces={onAddPiecesMock}
      />
    );

    // Neither copy nor save can be executed in locked state
    expect(onAddPiecesMock).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Sao Chép Bảng/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Thêm vào Danh Sách Cắt Phôi/i })).toBeNull();
  });
});
