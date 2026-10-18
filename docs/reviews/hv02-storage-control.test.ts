// Control contracts for the newly introduced HV02 persistence boundary.
import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/db/stoneDb', () => ({ db: { workItems: {
  get: vi.fn(), add: vi.fn(), put: vi.fn(), where: vi.fn(),
} } }));
import { db } from '../../src/db/stoneDb';
import { loadHV02WorkItem, saveHV02ToWorkItem, type HV02WorkItemData } from '../../src/features/contextLibrary/contextStorage';
import { calcHV02Star8 } from '../../src/engine/math/hv02Star8';

const draft: HV02WorkItemData = {
  schemaVersion: 1, type: 'hv02_star_8', outerR: 30, innerR: 12,
  rotationDeg: 0, jointGapMm: 2, stoneThicknessMm: 18,
  lightMaterial: 'QA light', darkMaterial: 'QA dark', method: 'ruler_square',
  currentStepIdx: 0, activeTab: 'site', isConfirmed: true, updatedAt: 0,
};

beforeEach(() => { vi.resetAllMocks(); vi.mocked(db.workItems.add).mockResolvedValue(1); });

describe('Control HV02 persistence contracts', () => {
  it('does not persist an authoritative cut list for an unsupported positive joint', async () => {
    const geometry = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, jointGapMm: 2, isConfirmed: true });
    expect(geometry.canExportConfirmedCutSheet).toBe(false);
    await saveHV02ToWorkItem(7, draft, undefined, geometry.pieces);
    const saved = vi.mocked(db.workItems.add).mock.calls[0][0];
    expect(saved.generatedCutList).toHaveLength(0);
  });

  it('does not substitute another item when an explicitly requested ID cannot be loaded', async () => {
    vi.mocked(db.workItems.get).mockResolvedValue(undefined);
    const latest = { id: 22, projectId: 7, category: 'hoa_van_3d', updatedAt: 1,
      inputMeasurements: { hv02Draft: { ...draft, outerR: 60, innerR: 50 } } };
    vi.mocked(db.workItems.where).mockReturnValue({ equals: () => ({ filter: () => ({ toArray: async () => [latest] }) }) } as never);
    expect(await loadHV02WorkItem(7, 999)).toBeNull();
  });
});
