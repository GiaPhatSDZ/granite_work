// Control: adding HV02 validation must not silently discard other saved star workflows.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/db/stoneDb', () => ({ db: { workItems: {} } }));

import {
  getAuthoritativeCutPiecesForWorkItem,
  generateHV02ConfirmationSignature,
} from '../../src/features/contextLibrary/contextStorage';
import { calc3DStarPatternAndJig } from '../../src/engine/math/fieldModules';
import { optimizeSlabLayout, STANDARD_SLAB_PRESETS } from '../../src/engine/math/slabNesting';
import type { WorkItemRecord } from '../../src/types/stone';

describe('Control: compatibility of non-HV02 saved star items', () => {
  it('keeps the legacy star_4 cutting route separate from HV02-only confirmation checks', () => {
    const geometry = calc3DStarPatternAndJig({ starType: 'star_4', outerRadiusCm: 40, stoneThicknessMm: 20 });
    expect(geometry.cutPieces.length).toBeGreaterThan(0);
    const item: WorkItemRecord = {
      id: 102, projectId: 7, name: 'QA legacy star_4', category: 'hoa_van_3d',
      inputMeasurements: { starType: 'star_4', starRadius: 40, starThickness: 20 },
      generatedCutList: geometry.cutPieces, createdAt: 1, updatedAt: 1,
    };
    expect(getAuthoritativeCutPiecesForWorkItem(item)).toEqual(geometry.cutPieces);
  });

  it('G01: ensures empty, draft-only, or downgraded projects yield 0 pieces for nesting without dummy fallback', () => {
    // 1. Công trình hoàn toàn trống:
    const emptyItems: WorkItemRecord[] = [];
    const emptyProjPieces = emptyItems.flatMap(getAuthoritativeCutPiecesForWorkItem);
    expect(emptyProjPieces).toHaveLength(0);
    const emptyNesting = optimizeSlabLayout(emptyProjPieces, STANDARD_SLAB_PRESETS[0]);
    expect(emptyNesting.slabs).toHaveLength(0);
    expect(emptyNesting.isFeasible).toBe(false);

    // 2. Công trình chỉ có HV02 bản nháp (chưa xác nhận):
    const draftHV02Item: WorkItemRecord = {
      id: 103, projectId: 7, name: 'HV02 nháp', category: 'hoa_van_3d',
      inputMeasurements: {
        schemaVersion: 1,
        hv02Draft: {
          schemaVersion: 1, type: 'hv02_star_8', outerR: 30, innerR: 12,
          rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
          isConfirmed: false,
        },
      },
      generatedCutList: [], createdAt: 1, updatedAt: 1,
    };
    const draftPieces = [draftHV02Item].flatMap(getAuthoritativeCutPiecesForWorkItem);
    expect(draftPieces).toHaveLength(0);
    const draftNesting = optimizeSlabLayout(draftPieces, STANDARD_SLAB_PRESETS[0]);
    expect(draftNesting.slabs).toHaveLength(0);

    // 3. Công trình có HV02 bị hạ xác nhận (số đo bị lệch):
    const downgradedHV02Item: WorkItemRecord = {
      id: 104, projectId: 7, name: 'HV02 lệch snapshot', category: 'hoa_van_3d',
      inputMeasurements: {
        schemaVersion: 1,
        hv02Draft: {
          schemaVersion: 1, type: 'hv02_star_8', outerR: 45, innerR: 12,
          rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
          isConfirmed: true,
          confirmationSignature: 'HV02-CONFIRMED-R30-r12-ROT0-GAP0-THK18-MAT:QA light::QA dark',
        },
      },
      generatedCutList: [{ id: 'old_piece', partName: 'Phôi cũ', blankLengthCm: 30, blankWidthCm: 10, quantity: 16, colorRole: 'primary_light', edgeFinishing: '' }],
      createdAt: 1, updatedAt: 1,
    };
    const downgradedPieces = [downgradedHV02Item].flatMap(getAuthoritativeCutPiecesForWorkItem);
    expect(downgradedPieces).toHaveLength(0);
    const downgradedNesting = optimizeSlabLayout(downgradedPieces, STANDARD_SLAB_PRESETS[0]);
    expect(downgradedNesting.slabs).toHaveLength(0);
  });

  it('G02: verifies a mixed portfolio (HV02 confirmed, HV02 draft, legacy star_4, non-flower) without contamination', () => {
    // A. 1 HV02 xác nhận hợp lệ:
    const hv02Data = {
      schemaVersion: 1, type: 'hv02_star_8' as const, outerR: 30, innerR: 12,
      rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
      lightMaterial: 'Trắng', darkMaterial: 'Đen',
      isConfirmed: true,
    };
    const hv02Item: WorkItemRecord = {
      id: 201, projectId: 7, name: 'HV02 chuẩn', category: 'hoa_van_3d',
      inputMeasurements: {
        schemaVersion: 1,
        hv02Draft: {
          ...hv02Data,
          confirmationSignature: generateHV02ConfirmationSignature(hv02Data),
        },
      },
      generatedCutList: [], createdAt: 1, updatedAt: 1,
    };

    // B. 1 HV02 bản nháp chưa xác nhận:
    const hv02DraftItem: WorkItemRecord = {
      id: 202, projectId: 7, name: 'HV02 nháp', category: 'hoa_van_3d',
      inputMeasurements: {
        schemaVersion: 1,
        hv02Draft: {
          schemaVersion: 1, type: 'hv02_star_8', outerR: 40, innerR: 16,
          rotationDeg: 0, jointGapMm: 0, stoneThicknessMm: 18,
          isConfirmed: false,
        },
      },
      generatedCutList: [], createdAt: 1, updatedAt: 1,
    };

    // C. 1 sao 4 cánh legacy (2 phôi dải):
    const star4Geom = calc3DStarPatternAndJig({ starType: 'star_4', outerRadiusCm: 40, stoneThicknessMm: 20 });
    const legacyStarItem: WorkItemRecord = {
      id: 203, projectId: 7, name: 'Sao 4 cánh la bàn', category: 'hoa_van_3d',
      inputMeasurements: { starType: 'star_4', starRadius: 40, starThickness: 20 },
      generatedCutList: star4Geom.cutPieces, createdAt: 1, updatedAt: 1,
    };

    // D. 1 hạng mục khác (Tam cấp 3 bậc, 3 phôi):
    const tamCapItem: WorkItemRecord = {
      id: 204, projectId: 7, name: 'Tam cấp sảnh', category: 'tam_cap_thang_goc',
      inputMeasurements: { rawRun: 90, rawRise: 45 },
      generatedCutList: [
        { id: 'tc1', partName: 'Bậc 1', blankLengthCm: 150, blankWidthCm: 30, quantity: 1, colorRole: 'primary_light', edgeFinishing: '' },
        { id: 'tc2', partName: 'Bậc 2', blankLengthCm: 150, blankWidthCm: 30, quantity: 1, colorRole: 'primary_light', edgeFinishing: '' },
        { id: 'tc3', partName: 'Bậc 3', blankLengthCm: 150, blankWidthCm: 30, quantity: 1, colorRole: 'primary_light', edgeFinishing: '' },
      ],
      createdAt: 1, updatedAt: 1,
    };

    const allItems = [hv02Item, hv02DraftItem, legacyStarItem, tamCapItem];
    const combinedPieces = allItems.flatMap(getAuthoritativeCutPiecesForWorkItem);

    // HV02 chuẩn: 16 phôi
    // HV02 nháp: 0 phôi
    // Sao 4 cánh legacy: 2 phôi
    // Tam cấp: 3 phôi
    // Tổng cộng: 16 + 0 + 2 + 3 = 21 phôi
    expect(combinedPieces).toHaveLength(21);

    // Kiểm tra số lượng phôi từng nguồn độc lập:
    expect(getAuthoritativeCutPiecesForWorkItem(hv02Item)).toHaveLength(16);
    expect(getAuthoritativeCutPiecesForWorkItem(hv02DraftItem)).toHaveLength(0);
    expect(getAuthoritativeCutPiecesForWorkItem(legacyStarItem)).toHaveLength(2);
    expect(getAuthoritativeCutPiecesForWorkItem(tamCapItem)).toHaveLength(3);

    // Xếp phôi slab thành công với toàn bộ 21 phôi hợp lệ:
    const nesting = optimizeSlabLayout(combinedPieces, STANDARD_SLAB_PRESETS[2]);
    expect(nesting.slabs.length).toBeGreaterThan(0);
  });
});
