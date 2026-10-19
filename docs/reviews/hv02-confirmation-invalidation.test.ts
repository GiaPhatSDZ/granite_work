// Control follow-up: a downgraded HV02 item must not leave old authoritative pieces in DB.
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/db/stoneDb', () => ({ db: { workItems: {
  get: vi.fn(), add: vi.fn(), put: vi.fn(), update: vi.fn(), where: vi.fn(),
} } }));

import { db } from '../../src/db/stoneDb';
import {
  loadHV02WorkItem,
  saveHV02ToWorkItem,
  getAuthoritativeCutPiecesForWorkItem,
  loadAuthoritativeProjectWorkItems,
  type HV02WorkItemData,
} from '../../src/features/contextLibrary/contextStorage';

const input: HV02WorkItemData = {
  schemaVersion: 1, type: 'hv02_star_8', outerR: 30, innerR: 12,
  rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
  lightMaterial: 'QA light', darkMaterial: 'QA dark', method: 'ruler_square',
  currentStepIdx: 0, activeTab: 'site', isConfirmed: true, updatedAt: 0,
};

beforeEach(() => vi.resetAllMocks());

async function setupPersistedItem() {
  await saveHV02ToWorkItem(7, { ...input });
  let record = { ...structuredClone(vi.mocked(db.workItems.add).mock.calls[0][0]), id: 101 };
  // Dexie returns detached objects. Mutating a returned object does not write back to IndexedDB.
  vi.mocked(db.workItems.get).mockImplementation((async () => structuredClone(record)) as never);
  vi.mocked(db.workItems.put).mockImplementation((async (value: typeof record) => {
    record = structuredClone(value);
    return record.id;
  }) as never);
  vi.mocked(db.workItems.update).mockImplementation((async (_key: number, patch: Partial<typeof record>) => {
    // Support both whole properties and Dexie's dotted update paths.
    for (const [path, value] of Object.entries(patch)) {
      const parts = path.split('.');
      let target: Record<string, any> = record;
      for (const part of parts.slice(0, -1)) target = target[part] ??= {};
      target[parts.at(-1)!] = structuredClone(value);
    }
    return 1;
  }) as never);
  return { read: () => structuredClone(record), change: (data: Partial<HV02WorkItemData>) => {
    record.inputMeasurements.hv02Draft = { ...record.inputMeasurements.hv02Draft, ...data };
  } };
}

describe('Control HV02: invalidate persisted confirmation and old pieces together', () => {
  it('clears persisted authoritative pieces when a snapshot no longer matches', async () => {
    const store = await setupPersistedItem();
    expect(store.read().generatedCutList).toHaveLength(16);
    store.change({ outerR: 45 });
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    const persisted = store.read();
    expect(persisted.generatedCutList).toHaveLength(0);
    expect(persisted.inputMeasurements.hv02Draft.isConfirmed).toBe(false);
    expect(persisted.inputMeasurements.hv02Draft.confirmationSignature).toBeUndefined();
  });

  it('removes old cuts when a pre-fingerprint confirmation is downgraded', async () => {
    const store = await setupPersistedItem();
    store.change({ confirmationSignature: 'HV02-CONFIRMED-R30-r12-OLD-CHECKPOINT' });
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);
    expect(store.read().generatedCutList).toHaveLength(0);
  });

  it('does not treat an unsupported schema as confirmed even if its old numeric fingerprint matches', async () => {
    const store = await setupPersistedItem();
    store.change({ schemaVersion: 999 } as unknown as Partial<HV02WorkItemData>);
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed ?? false).toBe(false);
  });

  it('excludes downgraded pieces from combined cut sheet and nesting, but yields 16 pieces when valid', async () => {
    const store = await setupPersistedItem();
    // 1. Hồ sơ xác nhận hợp lệ: xuất đủ 16 phôi cho phiếu gộp / nesting
    const confirmedRecord = store.read();
    const confirmedPieces = getAuthoritativeCutPiecesForWorkItem(confirmedRecord);
    expect(confirmedPieces).toHaveLength(16);

    // 2. Khi snapshot bị lệch: phiếu gộp / nesting không nhận phôi nào (0 phôi)
    store.change({ outerR: 45 });
    const loaded = await loadHV02WorkItem(7, 101);
    expect(loaded?.data.isConfirmed).toBe(false);

    const downgradedRecord = store.read();
    expect(downgradedRecord.generatedCutList).toHaveLength(0);
    const downgradedPieces = getAuthoritativeCutPiecesForWorkItem(downgradedRecord);
    expect(downgradedPieces).toHaveLength(0);
  });

  it('sanitizes work items on project load without needing to open each item individually', async () => {
    const store = await setupPersistedItem();
    store.change({ outerR: 45 });
    vi.mocked(db.workItems.where).mockReturnValue({
      equals: () => ({
        toArray: async () => [store.read()],
      }),
    } as any);

    const items = await loadAuthoritativeProjectWorkItems(7);
    expect(items).toHaveLength(1);
    expect(items[0].generatedCutList).toHaveLength(0);
    expect(getAuthoritativeCutPiecesForWorkItem(items[0])).toHaveLength(0);
    expect(store.read().generatedCutList).toHaveLength(0);
  });
});
