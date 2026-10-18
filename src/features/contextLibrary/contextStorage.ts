// src/features/contextLibrary/contextStorage.ts
import { db } from '../../db/stoneDb';
import type { WorkItemRecord } from '../../types/stone';
import { contextTemplates } from './catalog';
import { getContextFields } from './fields';
import { evaluateContextDraft } from './models';
import { createContextDraft } from './draft';
import type { ContextDraft, ContextEdge, ContextLayer, ContextOpening } from './types';

/**
 * Sanitize an arbitrary object into a valid, safe ContextDraft, or null if invalid / unknown.
 */
export function sanitizeContextDraft(raw: any): ContextDraft | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.templateId !== 'string') return null;

  const template = contextTemplates.find(t => t.id === raw.templateId);
  if (!template) return null;

  const defaultDraft = createContextDraft(template.id);
  const fields = getContextFields(template.id);

  // Sanitize numbers
  const numbers: Record<string, number | null> = {};
  if (raw.numbers && typeof raw.numbers === 'object') {
    for (const f of fields) {
      const val = raw.numbers[f.key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        numbers[f.key] = f.integer ? Math.trunc(val) : val;
      } else {
        numbers[f.key] = null;
      }
    }
  } else {
    for (const f of fields) {
      numbers[f.key] = null;
    }
  }

  // Sanitize location & notes
  const location = typeof raw.location === 'string' ? raw.location : '';
  const notes = typeof raw.notes === 'string' ? raw.notes : '';
  const materialLabel = typeof raw.materialLabel === 'string' ? raw.materialLabel : '';
  const thicknessMm = typeof raw.thicknessMm === 'number' && Number.isFinite(raw.thicknessMm) ? raw.thicknessMm : null;

  // Sanitize edges
  const validEdgeValues: ContextEdge[] = ['unknown', 'wall', 'exposed', 'joined'];
  const edges: Record<string, ContextEdge> = { ...defaultDraft.edges };
  if (raw.edges && typeof raw.edges === 'object') {
    for (const edgeKey of Object.keys(edges)) {
      if (validEdgeValues.includes(raw.edges[edgeKey])) {
        edges[edgeKey] = raw.edges[edgeKey];
      }
    }
  }

  // Sanitize layers
  let layers: ContextLayer[] = defaultDraft.layers;
  if (Array.isArray(raw.layers)) {
    layers = raw.layers.map((l: any, idx: number): ContextLayer => {
      const id = typeof l?.id === 'string' && l.id ? l.id : `layer-${idx + 1}`;
      const name = typeof l?.name === 'string' && l.name ? l.name : `Tầng ${idx + 1}`;
      const toNum = (v: any) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      const profile: 'flat' | 'chamfer' = l?.profile === 'chamfer' ? 'chamfer' : 'flat';
      return {
        id,
        name,
        height: toNum(l?.height),
        left: toNum(l?.left),
        right: toNum(l?.right),
        front: toNum(l?.front),
        back: toNum(l?.back),
        profile,
        chamfer: toNum(l?.chamfer),
      };
    });
  }

  // Sanitize openings
  let openings: ContextOpening[] = [];
  if (Array.isArray(raw.openings)) {
    openings = raw.openings.map((o: any, idx: number): ContextOpening => {
      const id = typeof o?.id === 'string' && o.id ? o.id : `opening-${idx + 1}`;
      const name = typeof o?.name === 'string' && o.name ? o.name : `Khoét ${idx + 1}`;
      const wing: 'primary' | 'return' = o?.wing === 'return' ? 'return' : 'primary';
      const toNum = (v: any) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      return {
        id,
        name,
        wing,
        x: toNum(o?.x),
        y: toNum(o?.y),
        width: toNum(o?.width),
        height: toNum(o?.height),
      };
    });
  }

  // Sanitize choices
  const choices = {
    turn: raw.choices?.turn === 'left' ? ('left' as const) : ('right' as const),
    orientation: raw.choices?.orientation === 'left' ? ('left' as const) : ('right' as const),
    profile: raw.choices?.profile === 'chamfer' ? ('chamfer' as const) : ('flat' as const),
    construction: raw.choices?.construction === 'mitered-outer-faces' ? ('mitered-outer-faces' as const) : ('unspecified' as const),
    threshold: Boolean(raw.choices?.threshold),
  };

  const measurementSource: 'measured' | 'sample' = raw.measurementSource === 'sample' ? 'sample' : 'measured';
  const confirmed = Boolean(raw.confirmed);

  // Sanitize fieldSources
  let fieldSources: Record<string, import('./types').FieldSource> | undefined;
  if (raw.fieldSources && typeof raw.fieldSources === 'object') {
    fieldSources = {};
    const validSources: import('./types').FieldSource[] = ['template_default', 'measured', 'computed', 'confirmed'];
    for (const [k, v] of Object.entries(raw.fieldSources)) {
      if (validSources.includes(v as import('./types').FieldSource)) {
        fieldSources[k] = v as import('./types').FieldSource;
      }
    }
  }

  return {
    schemaVersion: 1,
    templateId: template.id,
    location,
    notes,
    numbers,
    materialLabel,
    thicknessMm,
    edges,
    layers,
    openings,
    choices,
    confirmed,
    confirmationSignature: typeof raw.confirmationSignature === 'string' ? raw.confirmationSignature : undefined,
    measurementSource,
    borderUndo: raw.borderUndo && typeof raw.borderUndo === 'object' ? raw.borderUndo : undefined,
    fieldSources,
  };
}

/**
 * Safely parse a WorkItemRecord into a ContextDraft.
 */
export function recordToContextDraft(record: any): ContextDraft | null {
  if (!record || record.category !== 'boi_canh_mau') return null;
  const draftData = record.inputMeasurements?.contextDraft;
  if (!draftData) return null;
  return sanitizeContextDraft(draftData);
}

/**
 * Convert a ContextDraft into a persistent WorkItemRecord.
 * Only confirmed, fabricationReady drafts supply cut pieces.
 */
export function draftToWorkItemRecord(
  projectId: number,
  draft: ContextDraft,
  existingRecordId?: number
): WorkItemRecord {
  const template = contextTemplates.find(t => t.id === draft.templateId);
  const now = Date.now();
  const evalRes = evaluateContextDraft(draft);

  const canFabricate =
    draft.confirmed &&
    evalRes.supported &&
    evalRes.fabricationReady &&
    evalRes.validation.isValid &&
    draft.measurementSource === 'measured';

  const pieces = canFabricate ? evalRes.pieces : [];

  const displayName = draft.location?.trim()
    ? `${draft.location.trim()} (${template?.name || draft.templateId})`
    : (template?.name || `Mẫu ${draft.templateId}`);

  return {
    ...(existingRecordId ? { id: existingRecordId } : {}),
    projectId,
    name: displayName,
    category: 'boi_canh_mau',
    inputMeasurements: {
      schemaVersion: 1,
      contextDraft: draft,
    },
    generatedCutList: pieces,
    notes: draft.notes || '',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Persist or update a ContextDraft in IndexedDB.
 */
export async function saveContextDraftToWorkItem(
  projectId: number,
  draft: ContextDraft,
  existingWorkItemId?: number
): Promise<number> {
  const record = draftToWorkItemRecord(projectId, draft, existingWorkItemId);
  if (existingWorkItemId) {
    const existing = await db.workItems.get(existingWorkItemId);
    if (existing) {
      if (existing.projectId !== projectId) {
        throw new Error(
          `Hạng mục #${existingWorkItemId} thuộc về Dự án #${existing.projectId}, không thể lưu đè vào Dự án #${projectId}`
        );
      }
      await db.workItems.put({
        ...record,
        id: existingWorkItemId,
        createdAt: existing.createdAt || record.createdAt,
        updatedAt: Date.now(),
      });
      return existingWorkItemId;
    }
  }
  const id = await db.workItems.add(record as any);
  return id as number;
}
