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

export interface HV02WorkItemData {
  schemaVersion: 1;
  type: 'hv02_star_8';
  outerR: number;
  innerR: number;
  rotationDeg: number;
  jointGapMm: number;
  stoneThicknessMm: number;
  lightMaterial: string;
  darkMaterial: string;
  method: 'ruler_square' | 'compass_protractor';
  currentStepIdx: number;
  activeTab: 'site' | 'jig' | 'cut' | 'assemble';
  isConfirmed: boolean;
  confirmationSignature?: string;
  updatedAt: number;
}

import { calcHV02Star8 } from '../../engine/math/hv02Star8';

function computeSha256Hex(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const words: number[] = [];
  const utf8: number[] = [];
  for (let bi = 0; bi < ascii.length; bi++) {
    let charcode = ascii.charCodeAt(bi);
    if (charcode < 0x80) {
      utf8.push(charcode);
    } else if (charcode < 0x800) {
      utf8.push(0xc0 | (charcode >> 6), 0x80 | (charcode & 0x3f));
    } else if (charcode < 0xd800 || charcode >= 0xe000) {
      utf8.push(0xe0 | (charcode >> 12), 0x80 | ((charcode >> 6) & 0x3f), 0x80 | (charcode & 0x3f));
    } else {
      bi++;
      charcode = 0x10000 + (((charcode & 0x3ff) << 10) | (ascii.charCodeAt(bi) & 0x3ff));
      utf8.push(
        0xf0 | (charcode >> 18),
        0x80 | ((charcode >> 12) & 0x3f),
        0x80 | ((charcode >> 6) & 0x3f),
        0x80 | (charcode & 0x3f)
      );
    }
  }

  for (let i = 0; i < utf8.length; i++) {
    words[i >> 2] |= (utf8[i] & 0xff) << ((3 - (i % 4)) * 8);
  }
  const bitLength = utf8.length * 8;
  words[bitLength >> 5] |= 0x80 << (24 - (bitLength % 32));
  words[(((bitLength + 64) >> 9) << 4) + 15] = bitLength;

  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  let hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  for (let i = 0; i < words.length; i += 16) {
    const w: number[] = [];
    for (let j = 0; j < 16; j++) w[j] = words[i + j] || 0;
    for (let j = 16; j < 64; j++) {
      const s0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }

    let a = hash[0], b = hash[1], c = hash[2], d = hash[3];
    let e = hash[4], f = hash[5], g = hash[6], h = hash[7];

    for (let j = 0; j < 64; j++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + k[j] + w[j]) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    hash[0] = (hash[0] + a) | 0;
    hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0;
    hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0;
    hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0;
    hash[7] = (hash[7] + h) | 0;
  }

  let result = '';
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j >= 0; j--) {
      const b = (hash[i] >> (8 * j)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function createHV02ConfirmationFingerprint(data: {
  outerR: number;
  innerR: number;
  rotationDeg?: number;
  jointGapMm?: number;
  stoneThicknessMm?: number;
  lightMaterial?: string;
  darkMaterial?: string;
}): string {
  const R = Number(data.outerR);
  const r = Number(data.innerR);
  const rot = Number(data.rotationDeg || 0);
  const gap = Number(data.jointGapMm || 0);
  const thk = Number(data.stoneThicknessMm);
  const light = String(data.lightMaterial || '').trim();
  const dark = String(data.darkMaterial || '').trim();
  return `HV02-CONFIRMED-R${R}-r${r}-ROT${rot}-GAP${gap}-THK${thk}-MAT:${JSON.stringify([light, dark])}`;
}

export function generateHV02ConfirmationSignature(data: {
  outerR: number;
  innerR: number;
  rotationDeg?: number;
  jointGapMm?: number;
  stoneThicknessMm?: number;
  lightMaterial?: string;
  darkMaterial?: string;
  timestamp?: number;
}): string {
  const raw = createHV02ConfirmationFingerprint(data);
  const hash = computeSha256Hex(raw);
  const R = Number(data.outerR);
  const r = Number(data.innerR);
  return `HV02-CONFIRMED-R${R}-r${r}-SHA256:${hash}`;
}

/**
 * Thẩm định tính hợp lệ tuyệt đối của trạng thái xác nhận và dấu vân tay dữ liệu (I03, I03-R1, H01)
 */
export function verifyHV02Confirmation(data: HV02WorkItemData): boolean {
  if (!data || typeof data !== 'object') {
    return false;
  }
  // Bắt buộc kiểm tra phiên bản schema và loại bài được hỗ trợ (I03-R1)
  if (data.schemaVersion !== 1 || data.type !== 'hv02_star_8') {
    return false;
  }
  if (!data.isConfirmed || typeof data.confirmationSignature !== 'string' || !data.confirmationSignature) {
    return false;
  }
  // Bắt buộc mọi số đo danh nghĩa phải hữu hạn và hợp lệ
  if (!Number.isFinite(data.outerR) || data.outerR <= 0) return false;
  if (!Number.isFinite(data.innerR) || data.innerR <= 0) return false;
  if (data.innerR >= data.outerR) return false;
  if (!Number.isFinite(data.stoneThicknessMm) || data.stoneThicknessMm <= 0) return false;
  if (!Number.isFinite(data.jointGapMm) || data.jointGapMm !== 0) return false;

  // Đối chiếu dữ liệu chuẩn hóa với chữ ký SHA-256 (H01: chỉ chấp nhận SHA-256, loại legacy fingerprint)
  const expectedSig = generateHV02ConfirmationSignature(data);

  // Chỉ chấp nhận chữ ký SHA-256 mới. Legacy fingerprint (HV02-CONFIRMED-R…-MAT:…) không còn được chấp nhận.
  let isValidSig = data.confirmationSignature === expectedSig;

  if (!isValidSig) {
    return false;
  }

  // Tái thẩm định qua math engine với toàn bộ tham số chuẩn
  const geom = calcHV02Star8({
    outerRadiusCm: data.outerR,
    innerRadiusCm: data.innerR,
    rotationDeg: data.rotationDeg,
    lightColorMaterial: data.lightMaterial,
    darkColorMaterial: data.darkMaterial,
    stoneThicknessMm: data.stoneThicknessMm,
    jointGapMm: data.jointGapMm,
    isConfirmed: true,
  });

  return Boolean(geom.isValid && geom.canExportConfirmedCutSheet);
}

/**
 * Lưu hoặc cập nhật hồ sơ Bài HV02 vào bảng db.workItems theo công trình (C11, I02, I03, I03-R1)
 */
export async function saveHV02ToWorkItem(
  projectId: number,
  data: HV02WorkItemData,
  existingWorkItemId?: number,
  _ignoredCutPieces: import('../../types/stone').StoneCutPiece[] = []
): Promise<number> {
  const now = Date.now();

  // Đánh giá độc lập mô hình hình học và điều kiện xuất lệnh cắt từ engine chính thống (I03)
  const geom = calcHV02Star8({
    outerRadiusCm: data.outerR,
    innerRadiusCm: data.innerR,
    rotationDeg: data.rotationDeg,
    lightColorMaterial: data.lightMaterial,
    darkColorMaterial: data.darkMaterial,
    stoneThicknessMm: data.stoneThicknessMm,
    jointGapMm: data.jointGapMm,
    isConfirmed: Boolean(data.isConfirmed),
  });

  const canFabricate = Boolean(data.isConfirmed && geom.isValid && geom.canExportConfirmedCutSheet);

  // Chỉ lấy phôi chính thức khi đủ điều kiện nghiệm thu, không tin mảng phôi bên ngoài truyền vào
  const pieces = canFabricate ? geom.pieces : [];
  const normalizedData: HV02WorkItemData = {
    ...data,
    schemaVersion: 1,
    type: 'hv02_star_8',
    isConfirmed: canFabricate,
    confirmationSignature: canFabricate
      ? generateHV02ConfirmationSignature(data)
      : undefined,
    updatedAt: now,
  };
  if (!canFabricate) {
    delete (normalizedData as any).confirmationSignature;
  }

  const record: WorkItemRecord = {
    ...(existingWorkItemId ? { id: existingWorkItemId } : {}),
    projectId,
    name: `Hoa văn sao 8 cánh HV02 (R = ${data.outerR} cm)`,
    category: 'hoa_van_3d',
    inputMeasurements: {
      schemaVersion: 1,
      hv02Draft: normalizedData,
    },
    generatedCutList: pieces,
    notes: `Sao 8 cánh ghép phẳng 16 viên (R=${data.outerR}cm, r=${data.innerR}cm). Phương pháp: ${
      data.method === 'ruler_square' ? 'Thước mét + Ke' : 'Compa + Góc'
    }. Trạng thái: ${canFabricate ? 'Đã xác nhận' : 'Bản nháp'}.`,
    createdAt: now,
    updatedAt: now,
  };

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
        updatedAt: now,
      });
      return existingWorkItemId;
    }
  }

  const id = await db.workItems.add(record as any);
  return id as number;
}

/**
 * Đồng bộ việc hạ trạng thái xác nhận về nháp trên cùng bản ghi trong DB và loại bỏ phôi cũ (I03-R1)
 */
export async function downgradeHV02Item(
  item: WorkItemRecord,
  invalidData: HV02WorkItemData
): Promise<HV02WorkItemData> {
  const downgradedData: HV02WorkItemData = {
    ...invalidData,
    isConfirmed: false,
    updatedAt: Date.now(),
  };
  delete (downgradedData as any).confirmationSignature;

  const updatedRecord: WorkItemRecord = {
    ...item,
    generatedCutList: [],
    inputMeasurements: {
      ...item.inputMeasurements,
      hv02Draft: downgradedData,
    },
    notes: (item.notes || '').replace('Trạng thái: Đã xác nhận', 'Trạng thái: Bản nháp (Đã hủy xác nhận)'),
    updatedAt: Date.now(),
  };

  try {
    if (typeof db.workItems?.put === 'function') {
      await db.workItems.put(updatedRecord as any);
    }
  } catch (err) {
    console.error('Lỗi khi hạ nháp hạng mục HV02 vào DB:', err);
    throw err;
  }

  // Cập nhật đối tượng item trong bộ nhớ
  item.generatedCutList = [];
  item.inputMeasurements.hv02Draft = downgradedData;

  return downgradedData;
}

/**
 * Tải hồ sơ Bài HV02 từ bảng db.workItems theo công trình (C11, I02, I03, I03-R1)
 */
export async function loadHV02WorkItem(
  projectId: number,
  workItemId?: number
): Promise<{ workItemId: number; data: HV02WorkItemData } | null> {
  if (workItemId != null) {
    const item = await db.workItems.get(workItemId);
    if (item && item.projectId === projectId && item.inputMeasurements?.hv02Draft) {
      let data = item.inputMeasurements.hv02Draft as HV02WorkItemData;
      // Tái xác minh tính hợp lệ của trạng thái xác nhận và dấu vân tay dữ liệu (I03, I03-R1)
      if (!verifyHV02Confirmation(data)) {
        const needsDowngrade = Boolean(
          data.isConfirmed ||
          data.confirmationSignature ||
          (item.generatedCutList && item.generatedCutList.length > 0)
        );
        if (needsDowngrade) {
          data = await downgradeHV02Item(item, data);
        } else {
          data.isConfirmed = false;
          delete (data as any).confirmationSignature;
        }
      }
      return { workItemId: item.id!, data };
    }
    return null; // Khi yêu cầu đích danh workItemId, không thay thế bằng hạng mục khác
  }
  const items = await db.workItems
    .where('projectId')
    .equals(projectId)
    .filter((item) => item.category === 'hoa_van_3d' && Boolean(item.inputMeasurements?.hv02Draft))
    .toArray();
  if (items.length > 0) {
    items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const latest = items[0];
    let data = latest.inputMeasurements.hv02Draft as HV02WorkItemData;
    if (!verifyHV02Confirmation(data)) {
      const needsDowngrade = Boolean(
        data.isConfirmed ||
        data.confirmationSignature ||
        (latest.generatedCutList && latest.generatedCutList.length > 0)
      );
      if (needsDowngrade) {
        data = await downgradeHV02Item(latest, data);
      } else {
        data.isConfirmed = false;
        delete (data as any).confirmationSignature;
      }
    }
    return { workItemId: latest.id!, data };
  }
  return null;
}

/**
 * Trích xuất danh sách phôi cắt chính thức đã qua thẩm định từ một bản ghi hạng mục công trình (I03-R1)
 * Tuyệt đối không xuất phôi nháp hoặc phôi từ hồ sơ chưa đủ điều kiện nghiệm thu.
 */
export function getAuthoritativeCutPiecesForWorkItem(
  item: WorkItemRecord
): import('../../types/stone').StoneCutPiece[] {
  if (item.category === 'boi_canh_mau') {
    const draft = item.inputMeasurements?.contextDraft;
    return draft && draft.confirmed ? item.generatedCutList || [] : [];
  }
  // 2. Phân hệ Bài HV02: Hoa văn sao 8 cánh ghép phẳng (Cẩm nang hình học thực hành)
  if (Boolean(item.inputMeasurements?.hv02Draft) || item.inputMeasurements?.type === 'hv02_star_8') {
    const draft = item.inputMeasurements?.hv02Draft as HV02WorkItemData | undefined;
    if (draft && verifyHV02Confirmation(draft)) {
      const geom = calcHV02Star8({
        outerRadiusCm: draft.outerR,
        innerRadiusCm: draft.innerR,
        rotationDeg: draft.rotationDeg,
        lightColorMaterial: draft.lightMaterial,
        darkColorMaterial: draft.darkMaterial,
        stoneThicknessMm: draft.stoneThicknessMm,
        jointGapMm: draft.jointGapMm,
        isConfirmed: true,
      });
      if (geom.isValid && geom.canExportConfirmedCutSheet) {
        return geom.pieces;
      }
    }
    return [];
  }
  const rawList = item.generatedCutList || [];
  return rawList.map((p) => {
    if (p.id && p.id.startsWith('facade_lintel')) {
      let partName = p.partName || '';
      if (!partName.includes('PHÔI THÔ DANH ĐỊNH')) {
        if (partName.includes('Đà ngang mặt tiền')) {
          partName = partName.replace(
            'Đà ngang mặt tiền',
            'Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]'
          );
        } else if (partName.includes('Đà ngang:')) {
          partName = partName.replace(
            'Đà ngang:',
            'Đà ngang [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]:'
          );
        } else {
          partName = `${partName} [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]`;
        }
      }
      const instructions = Array.isArray(p.markingInstructions) ? [...p.markingInstructions] : [];
      const roughNotice =
        'LƯU Ý XƯỞNG: Kích thước trên là phôi thô danh định theo tổng phủ bì, CHƯA trừ khe ron kỹ thuật (1.5 - 2.0mm) và CHƯA tính phần bù chừa mép sửa đá thành phẩm (chưa phải kích thước cắt hoàn thiện).';
      if (!instructions.some((inst) => inst.includes('phôi thô danh định'))) {
        instructions.push(roughNotice);
      }
      return {
        ...p,
        partName,
        markingInstructions: instructions,
      };
    }
    return p;
  });
}

/**
 * Tải danh sách hạng mục công trình từ DB, đồng thời thẩm định độc lập và làm sạch phôi cũ
 * đối với các hồ sơ bị sai lệch dữ liệu mà không cần chờ người thợ mở từng bài (I03-R1).
 */
export async function loadAuthoritativeProjectWorkItems(projectId: number): Promise<WorkItemRecord[]> {
  const items = await db.workItems.where('projectId').equals(projectId).toArray();
  const sanitized: WorkItemRecord[] = [];
  for (const item of items) {
    if (Boolean(item.inputMeasurements?.hv02Draft) || item.inputMeasurements?.type === 'hv02_star_8') {
      const draft = item.inputMeasurements?.hv02Draft as HV02WorkItemData | undefined;
      if (draft) {
        if (!verifyHV02Confirmation(draft)) {
          if (draft.isConfirmed || draft.confirmationSignature || (item.generatedCutList && item.generatedCutList.length > 0)) {
            await downgradeHV02Item(item, draft);
            item.generatedCutList = [];
            draft.isConfirmed = false;
            delete (draft as any).confirmationSignature;
          }
        } else {
          item.generatedCutList = getAuthoritativeCutPiecesForWorkItem(item);
        }
      }
    }
    if (item.category === 'cot_mat_tien' && item.generatedCutList) {
      item.generatedCutList = getAuthoritativeCutPiecesForWorkItem(item);
    }
    sanitized.push(item);
  }
  return sanitized;
}


