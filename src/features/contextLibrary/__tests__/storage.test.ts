// src/features/contextLibrary/__tests__/storage.test.ts
import { describe, it, expect } from 'vitest';
import {
  createContextDraft,
  updateContextDraft,
  confirmContextDraft,
  evaluateContextDraft,
} from '../index';
import {
  draftToWorkItemRecord,
  recordToContextDraft,
  sanitizeContextDraft,
} from '../contextStorage';
import { optimizeSlabLayout, STANDARD_SLAB_PRESETS } from '../../../engine/math/slabNesting';
import type { StoneCutPiece } from '../../../types/stone';

describe('Context Library - Storage & Persistence Integrity', () => {
  it('confirms CN02 to produce 5 cut pieces, and editing border clears confirmation and cut list', () => {
    let draft = updateContextDraft(createContextDraft('CN02'), {
      location: 'Sảnh chính',
      materialLabel: 'Đá Granite Trắng Suối Lau',
      thicknessMm: 18,
      numbers: {
        length: 120,
        width: 90,
        frontBorder: 17.25,
        backBorder: 17.25,
        leftBorder: 17.25,
        rightBorder: 17.25,
        gap: 0,
      },
    });

    draft = confirmContextDraft(draft);
    expect(draft.confirmed).toBe(true);

    const confirmedRecord = draftToWorkItemRecord(1, draft);
    expect(confirmedRecord.category).toBe('boi_canh_mau');
    expect(confirmedRecord.generatedCutList).toHaveLength(5);

    // Người thợ sửa số đo viền -> mất xác nhận, danh sách phôi xưởng phải trống
    const editedDraft = updateContextDraft(draft, { numbers: { frontBorder: 18 } });
    expect(editedDraft.confirmed).toBe(false);

    const unconfirmedRecord = draftToWorkItemRecord(1, editedDraft);
    expect(unconfirmedRecord.generatedCutList).toHaveLength(0);
  });

  it('reopening a draft preserves exact numbers (17.25cm remains 17.25cm)', () => {
    const original = updateContextDraft(createContextDraft('CN02'), {
      location: 'Chiếu nghỉ lầu 1',
      numbers: {
        length: 120,
        width: 90,
        frontBorder: 17.25,
        backBorder: 17.25,
        leftBorder: 17.25,
        rightBorder: 17.25,
        gap: 0,
      },
    });

    const record = draftToWorkItemRecord(1, original);
    const restored = recordToContextDraft(record);

    expect(restored).not.toBeNull();
    expect(restored!.numbers.frontBorder).toBe(17.25);
    expect(restored!.numbers.length).toBe(120);
    expect(restored!.location).toBe('Chiếu nghỉ lầu 1');
  });

  it('unsupported TC15 stays saved as draft but yields zero cut pieces', () => {
    const draft = updateContextDraft(createContextDraft('TC15'), {
      location: 'Tam cấp phụ',
      notes: 'Bậc ôm chân cột phức tạp - chờ đo dưỡng thực tế',
    });

    const evalRes = evaluateContextDraft(draft);
    expect(evalRes.supported).toBe(false);
    expect(evalRes.fabricationReady).toBe(false);

    const record = draftToWorkItemRecord(2, draft);
    expect(record.generatedCutList).toEqual([]);

    const restored = recordToContextDraft(record);
    expect(restored?.templateId).toBe('TC15');
    expect(restored?.notes).toContain('chờ đo dưỡng');
  });

  it('safely handles tampered schema or unknown template without crashing', () => {
    const malformedRecord = {
      projectId: 1,
      name: 'Hồ sơ hỏng',
      category: 'boi_canh_mau' as const,
      inputMeasurements: {
        contextDraft: {
          templateId: 'UNKNOWN_999',
          numbers: { width: 'invalid' },
        },
      },
      generatedCutList: [],
    };

    const restored = recordToContextDraft(malformedRecord);
    expect(restored).toBeNull();

    const sanitized = sanitizeContextDraft({ templateId: 'NON_EXISTENT' });
    expect(sanitized).toBeNull();
  });

  it('separates slabs for different material labels even at the same colorRole and thickness', () => {
    const piece1: StoneCutPiece = {
      id: 'p1',
      partName: 'Mặt bàn chính',
      colorRole: 'primary_light',
      materialLabel: 'Đá Trắng Hy Lạp',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm: 50,
      blankLengthCm: 120,
      markingInstructions: [],
      edgeFinishing: '',
    };

    const piece2: StoneCutPiece = {
      id: 'p2',
      partName: 'Mặt bàn quầy bar',
      colorRole: 'primary_light',
      materialLabel: 'Đá Vàng Hoàng Gia',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm: 50,
      blankLengthCm: 120,
      markingInstructions: [],
      edgeFinishing: '',
    };

    const slabSpec = STANDARD_SLAB_PRESETS[0];
    const nesting = optimizeSlabLayout([piece1, piece2], slabSpec);

    expect(nesting.slabs).toHaveLength(2);
    expect(nesting.slabs[0].materialGroupLabel).toBe('Đá Trắng Hy Lạp');
    expect(nesting.slabs[1].materialGroupLabel).toBe('Đá Vàng Hoàng Gia');
  });
});
