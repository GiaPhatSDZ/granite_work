// src/features/craftsmanWizard/__tests__/wizardCore.test.ts
import { describe, it, expect } from 'vitest';
import {
  CRAFTSMAN_CORE_TEMPLATES,
  coreTemplates,
  createCraftsmanDraft,
  evaluateCraftsmanDraft,
} from '../coreTemplates';
import { contextTemplates } from '../../contextLibrary/catalog';
import { createContextDraft } from '../../contextLibrary/draft';
import { evaluateContextDraft } from '../../contextLibrary/models';
import * as wizardExports from '../index';

describe('Craftsman Wizard - Core Templates Integrity', () => {
  it('defines exactly 12 core templates for craftsmen', () => {
    expect(CRAFTSMAN_CORE_TEMPLATES).toHaveLength(12);
    expect(coreTemplates).toHaveLength(12);
  });

  it('maps every craftsman template to a valid, supported backend contextTemplate', () => {
    for (const t of CRAFTSMAN_CORE_TEMPLATES) {
      const backendTemplate = contextTemplates.find((ct) => ct.id === t.contextTemplateId);
      expect(backendTemplate, `Backend template ${t.contextTemplateId} must exist`).toBeDefined();
      expect(backendTemplate!.supported, `Template ${t.contextTemplateId} must be supported`).toBe(true);
    }
  });

  it('provides non-empty dimension pills and guidance for each template', () => {
    for (const t of CRAFTSMAN_CORE_TEMPLATES) {
      expect(t.pills.length, `Template ${t.id} must have pills`).toBeGreaterThan(0);
      for (const p of t.pills) {
        expect(p.key).toBeTruthy();
        expect(p.label).toBeTruthy();
        expect(p.unit).toBeTruthy();
        expect(p.defaultSample).toBeGreaterThan(0);
      }
    }
  });

  it('creates and evaluates a valid draft from a core template (CN02 Chiếu nghỉ)', () => {
    const tmpl = CRAFTSMAN_CORE_TEMPLATES.find((t) => t.id === 'chieu_nghi_nhan_vien')!;
    const draft = createContextDraft(tmpl.contextTemplateId);
    expect(draft.templateId).toBe('CN02');

    // Nạp số đo mẫu của các pills
    for (const pill of tmpl.pills) {
      draft.numbers[pill.key] = pill.defaultSample;
    }
    draft.numbers.backBorder = draft.numbers.frontBorder;
    draft.numbers.leftBorder = draft.numbers.frontBorder;
    draft.numbers.rightBorder = draft.numbers.frontBorder;

    const evalRes = evaluateContextDraft(draft);
    expect(evalRes.supported).toBe(true);
    expect(evalRes.validation.isValid).toBe(true);
    expect(evalRes.preliminaryPieces).toHaveLength(5);
  });

  it('creates drafts with correct defaults for all 12 templates via createCraftsmanDraft', () => {
    for (const t of CRAFTSMAN_CORE_TEMPLATES) {
      const draft = createCraftsmanDraft(t.id);
      expect(draft).toBeDefined();
      expect(draft.templateId).toBe(t.contextTemplateId);

      // Verify each pill sample is preloaded
      for (const p of t.pills) {
        expect(draft.numbers[p.key]).toBe(p.defaultSample);
      }

      // Evaluate the draft
      const result = evaluateCraftsmanDraft(t.id, draft);
      expect(result.supported, `Template ${t.id} should be supported`).toBe(true);
      expect(result.validation.isValid, `Template ${t.id} default sample should be valid: ${result.validation.errors.join(', ')}`).toBe(true);
      expect(result.views.length, `Template ${t.id} should produce CAD views`).toBeGreaterThan(0);

      if (result.fabricationReady) {
        expect(result.preliminaryPieces.length, `Template ${t.id} should produce pieces when fabricationReady`).toBeGreaterThan(0);

        // Verify pieces have positive bounding box and marking instructions
        for (const piece of result.preliminaryPieces) {
          expect(piece.blankLengthCm).toBeGreaterThan(0);
          expect(piece.blankWidthCm).toBeGreaterThan(0);
          expect(piece.markingInstructions.length).toBeGreaterThan(0);
          expect(piece.edgeFinishing).toBeTruthy();
        }
      }
    }
  });

  it('exports all necessary wizard components from index.ts', () => {
    expect(wizardExports.CraftsmanWizard).toBeDefined();
    expect(wizardExports.VisualTemplateGallery).toBeDefined();
    expect(wizardExports.TouchSketchpad).toBeDefined();
    expect(wizardExports.QuickEditPopover).toBeDefined();
    expect(wizardExports.FieldMeasuringModal).toBeDefined();
    expect(wizardExports.VisualPieceCard).toBeDefined();
    expect(wizardExports.WorkshopCutCardsView).toBeDefined();
    expect(wizardExports.coreTemplates).toHaveLength(12);
  });
});
