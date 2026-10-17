// src/features/contextLibrary/__tests__/e2eIntegration.test.ts
import { describe, it, expect } from 'vitest';
import {
  createContextDraft,
  updateContextDraft,
  confirmContextDraft,
  evaluateContextDraft,
  applyBorderSuggestion,
  undoBorderSuggestion,
  findTemplates,
  contextGroups,
} from '../index';
import {
  draftToWorkItemRecord,
  recordToContextDraft,
} from '../contextStorage';
import type { WorkItemRecord } from '../../../types/stone';

describe('Context Library - E2E Lifecycle & Project Integration', () => {
  it('searches across all 8 groups and returns valid templates for every group', () => {
    for (const group of contextGroups) {
      const templates = findTemplates('', group.id);
      expect(templates.length).toBeGreaterThan(0);
      expect(templates.every((t) => t.group === group.id)).toBe(true);
    }
    const all = findTemplates('');
    expect(all).toHaveLength(120);
  });

  it('performs complete CN02 lifecycle: ratio apply, undo, confirm, serialize and restore', () => {
    let draft = updateContextDraft(createContextDraft('CN02'), {
      location: 'Sảnh chính biệt thự',
      materialLabel: 'Granite Trắng Suối Lau 18mm',
      thicknessMm: 18,
      numbers: {
        length: 120,
        width: 90,
        frontBorder: 15,
        backBorder: 15,
        leftBorder: 15,
        rightBorder: 15,
        gap: 0,
      },
    });

    // 1. Áp dụng gợi ý tỷ lệ vàng (golden_short_side)
    const evalBefore = evaluateContextDraft(draft);
    expect(evalBefore.borderSuggestions.length).toBe(3);
    const goldenSuggestion = evalBefore.borderSuggestions.find((s) => s.id === 'golden_short_side');
    expect(goldenSuggestion).toBeDefined();

    draft = applyBorderSuggestion(draft, 'golden_short_side');
    expect(draft.numbers.frontBorder).toBe(goldenSuggestion!.borderCm);
    expect(draft.borderUndo).toBeDefined();

    // 2. Hoàn tác gợi ý (Undo)
    draft = undoBorderSuggestion(draft);
    expect(draft.numbers.frontBorder).toBe(15);
    expect(draft.borderUndo).toBeUndefined();

    // 3. Đặt số đo chính xác 17.25cm
    draft = updateContextDraft(draft, {
      numbers: {
        frontBorder: 17.25,
        backBorder: 17.25,
        leftBorder: 17.25,
        rightBorder: 17.25,
      },
    });

    // 4. Xác nhận phôi
    draft = confirmContextDraft(draft);
    expect(draft.confirmed).toBe(true);

    // 5. Chuyển đổi sang bản ghi dự án WorkItemRecord
    const savedRecord = draftToWorkItemRecord(1, draft, 101);
    expect(savedRecord.id).toBe(101);
    expect(savedRecord.category).toBe('boi_canh_mau');
    expect(savedRecord.generatedCutList).toHaveLength(5);
    expect(savedRecord.name).toContain('Sảnh chính biệt thự');

    // 6. Khôi phục từ bản ghi db
    const restored = recordToContextDraft(savedRecord);
    expect(restored).not.toBeNull();
    expect(restored!.numbers.frontBorder).toBe(17.25);
    expect(restored!.numbers.length).toBe(120);
    expect(restored!.numbers.width).toBe(90);
    expect(restored!.location).toBe('Sảnh chính biệt thự');
  });

  it('verifies CO03 has exactly three exposed faces (no rear face piece)', () => {
    let draft = updateContextDraft(createContextDraft('CO03'), {
      location: 'Cột sảnh áp tường',
      numbers: {
        width: 40,
        depth: 50,
        height: 280,
      },
      choices: {
        construction: 'mitered-outer-faces',
      },
      materialLabel: 'Granite Đen Kim Sa',
      thicknessMm: 18,
    });

    draft = confirmContextDraft(draft);
    expect(draft.confirmed).toBe(true);

    const evalRes = evaluateContextDraft(draft);
    expect(evalRes.fabricationReady).toBe(true);
    // CO03 chỉ có 3 mặt ngoài: 1 mặt trước 40x280 và 2 mặt hông 50x280, KHÔNG CÓ mặt sau
    expect(evalRes.pieces).toHaveLength(3);
    const partNames = evalRes.pieces.map((p) => p.partName.toLowerCase());
    expect(partNames.some((n) => n.includes('trước'))).toBe(true);
    expect(partNames.some((n) => n.includes('hồi trái'))).toBe(true);
    expect(partNames.some((n) => n.includes('hồi phải'))).toBe(true);
    expect(partNames.some((n) => n.includes('sau'))).toBe(false);
  });

  it('verifies CC02/CC03 layer modifications without changing shaft dimensions', () => {
    let draft = updateContextDraft(createContextDraft('CC02'), {
      numbers: {
        shaftWidth: 40,
        shaftDepth: 50,
      },
    });

    // Layer 1 có nhô 6cm trái/phải, 4cm trước/sau
    draft = updateContextDraft(draft, {
      layers: [
        {
          id: 'layer-1',
          name: 'Tầng 1',
          height: 3,
          left: 6,
          right: 6,
          front: 4,
          back: 4,
          profile: 'flat',
          chamfer: null,
        },
      ],
    });

    const eval1 = evaluateContextDraft(draft);
    expect(eval1.views[0].polygons.length).toBeGreaterThan(0);

    // Thay đổi shaft sang 45x55, giữ nguyên layer offsets
    draft = updateContextDraft(draft, {
      numbers: {
        shaftWidth: 45,
        shaftDepth: 55,
      },
    });
    expect(draft.layers[0].left).toBe(6);
    expect(draft.layers[0].front).toBe(4);
  });

  it('verifies BE02 L-worktop area and cutout collision checks', () => {
    let draft = updateContextDraft(createContextDraft('BE02'), {
      numbers: {
        length: 240,
        depth: 60,
        returnLength: 180,
        returnDepth: 60,
      },
      openings: [
        {
          id: 'op-1',
          name: 'Bếp từ âm',
          wing: 'primary',
          x: 30,
          y: 10,
          width: 70,
          height: 40,
        },
      ],
      materialLabel: 'Đá Nung Kết 12mm',
      thicknessMm: 12,
    });

    const evalRes = evaluateContextDraft(draft);
    expect(evalRes.metrics.grossAreaCm2).toBe(21600);
    expect(evalRes.metrics.netAreaCm2).toBe(18800);
    expect(evalRes.validation.isValid).toBe(true);

    // Thêm lỗ khoét trùng lấn (collision)
    draft = updateContextDraft(draft, {
      openings: [
        {
          id: 'op-1',
          name: 'Bếp từ âm',
          wing: 'primary',
          x: 30,
          y: 10,
          width: 70,
          height: 40,
        },
        {
          id: 'op-2',
          name: 'Chậu rửa đè bếp',
          wing: 'primary',
          x: 50, // Trùng lấn với X=[30, 100]
          y: 15,
          width: 60,
          height: 40,
        },
      ],
    });

    const evalCollision = evaluateContextDraft(draft);
    expect(evalCollision.validation.isValid).toBe(false);
    expect(evalCollision.validation.errors.some((e) => e.includes('bị đè lên nhau'))).toBe(true);
  });

  it('isolates projects so items from one project never contaminate another', () => {
    const store: WorkItemRecord[] = [];

    const draft1 = updateContextDraft(createContextDraft('TC01'), {
      location: 'Tam cấp chính',
      numbers: { count: 3, width: 180, treadDepth: 30, totalRise: 45 },
    });
    const recordProj1 = draftToWorkItemRecord(1, draft1, 1);
    store.push(recordProj1);

    const draft2 = updateContextDraft(createContextDraft('CN02'), {
      location: 'Chiếu nghỉ nhà khác',
      numbers: { length: 120, width: 90, frontBorder: 15, backBorder: 15, leftBorder: 15, rightBorder: 15, gap: 0 },
    });
    const recordProj2 = draftToWorkItemRecord(2, draft2, 2);
    store.push(recordProj2);

    const proj1Items = store.filter((it) => it.projectId === 1);
    const proj2Items = store.filter((it) => it.projectId === 2);

    expect(proj1Items).toHaveLength(1);
    expect(proj1Items[0].name).toContain('Tam cấp chính');

    expect(proj2Items).toHaveLength(1);
    expect(proj2Items[0].name).toContain('Chiếu nghỉ nhà khác');
  });
});
