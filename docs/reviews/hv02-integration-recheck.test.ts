// Control: persistence must validate the saved confirmation against the loaded inputs.
// These tests exercise the real load/save functions with an in-memory table boundary.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/db/stoneDb', () => ({ db: { workItems: {
  get: vi.fn(), add: vi.fn(), put: vi.fn(), where: vi.fn(),
} } }));

import { db } from '../../src/db/stoneDb';
import { loadHV02WorkItem, saveHV02ToWorkItem, type HV02WorkItemData } from '../../src/features/contextLibrary/contextStorage';

const measured: HV02WorkItemData = {
  schemaVersion: 1, type: 'hv02_star_8', outerR: 30, innerR: 12,
  rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
  lightMaterial: 'QA light', darkMaterial: 'QA dark', method: 'ruler_square',
  currentStepIdx: 0, activeTab: 'site', isConfirmed: true, updatedAt: 0,
};

beforeEach(() => { vi.resetAllMocks(); vi.mocked(db.workItems.add).mockResolvedValue(101); });

async function confirmedRecord() {
  await saveHV02ToWorkItem(7, { ...measured });
  const record = structuredClone(vi.mocked(db.workItems.add).mock.calls[0][0]);
  return { ...record, id: 101 };
}

describe('Control integration recheck: confirmation validity on load', () => {
  it('preserves a confirmation when the saved inputs are unchanged', async () => {
    const record = await confirmedRecord();
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(true);
  });

  it('downgrades an old confirmation after a valid radius changes without reconfirmation', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.outerR = 45;
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('downgrades an old confirmation after the selected material changes', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.lightMaterial = 'Different stone';
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('rejects confirmed status for an invalid actual thickness on load', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.stoneThicknessMm = 0;
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('downgrades confirmation after rotation angle changes without reconfirmation', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.rotationDeg = 22.5;
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('downgrades confirmation after joint gap changes to > 0 without reconfirmation', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.jointGapMm = 2;
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('downgrades confirmation when signature is tampered or corrupt', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.confirmationSignature = 'INVALID_FAKE_SIGNATURE';
    vi.mocked(db.workItems.get).mockResolvedValue(record);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });

  it('validates confirmation and downgrades on latest-item load path when inputs altered', async () => {
    const record = await confirmedRecord();
    record.inputMeasurements.hv02Draft.outerR = 50; // Modified R
    vi.mocked(db.workItems.where).mockReturnValue({
      equals: vi.fn().mockReturnValue({
        filter: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([record]),
        }),
      }),
    } as any);

    const loaded = await loadHV02WorkItem(7); // No explicit ID -> calls latest path
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(loaded?.data.confirmationSignature).toBeUndefined();
  });
});
