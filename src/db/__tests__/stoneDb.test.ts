// src/db/__tests__/stoneDb.test.ts
import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../stoneDb', async () => {
  const actual = await vi.importActual<typeof import('../stoneDb')>('../stoneDb');
  return {
    ...actual,
  };
});

import { db, updateWorkItem } from '../stoneDb';

describe('stoneDb: Transaction & Ownership Integrity (X02-R2-01)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects update when workItem does not exist', async () => {
    vi.spyOn(db.workItems, 'get').mockResolvedValue(undefined);
    await expect(updateWorkItem(999, { name: 'Test' }, 1)).rejects.toThrow(
      'Không tìm thấy hạng mục công việc #999'
    );
  });

  it('rejects cross-project update when item belongs to Project A but update requested from Project B', async () => {
    vi.spyOn(db.workItems, 'get').mockResolvedValue({
      id: 1,
      projectId: 101, // Belongs to Project A (101)
      name: 'Cung tròn Project A',
      category: 'cot_mat_tien',
      inputMeasurements: { chordC: 210, camberH: 30 },
      generatedCutList: [],
      createdAt: 1000,
      updatedAt: 1000,
    });

    // Attempt to update from Project B (102)
    await expect(
      updateWorkItem(1, { name: 'Cung tròn Project B' }, 102)
    ).rejects.toThrow(
      'Lỗi quyền sở hữu: Hạng mục #1 thuộc công trình #101, không thể cập nhật từ công trình #102'
    );
  });

  it('succeeds update when expectedProjectId matches item.projectId', async () => {
    vi.spyOn(db.workItems, 'get').mockResolvedValue({
      id: 1,
      projectId: 101,
      name: 'Cung tròn Project A',
      category: 'cot_mat_tien',
      inputMeasurements: { chordC: 210, camberH: 30 },
      generatedCutList: [],
      createdAt: 1000,
      updatedAt: 1000,
    });
    const updateSpy = vi.spyOn(db.workItems, 'update').mockResolvedValue(1);

    const updatedId = await updateWorkItem(
      1,
      { inputMeasurements: { chordC: 215, camberH: 35 } },
      101
    );
    expect(updatedId).toBe(1);
    expect(updateSpy).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        inputMeasurements: { chordC: 215, camberH: 35 },
      })
    );
  });
});
