// src/db/stoneDb.ts
import Dexie, { type Table } from 'dexie';
import type { ProjectRecord, WorkItemRecord } from '../types/stone';

export class StoneCadDatabase extends Dexie {
  projects!: Table<ProjectRecord, number>;
  workItems!: Table<WorkItemRecord, number>;

  constructor() {
    super('StoneCadProDB');
    this.version(1).stores({
      projects: '++id, name, measuringDate, createdAt, updatedAt',
      workItems: '++id, projectId, category, name, createdAt, updatedAt',
    });
  }
}

export const db = new StoneCadDatabase();

/**
 * Các hàm tiện ích thao tác với CSDL Offline (Dexie.js)
 */
export async function getProjectWithItems(projectId: number) {
  const project = await db.projects.get(projectId);
  if (!project) return null;
  const items = await db.workItems.where('projectId').equals(projectId).toArray();
  return { project, items };
}

export async function createNewProject(
  name: string,
  measuringDate: string,
  address = '',
  notes = '',
  customParams?: Partial<ProjectRecord['defaultParams']>
): Promise<number> {
  const now = Date.now();
  const defaultParams: ProjectRecord['defaultParams'] = {
    stoneMaterial: 'granite_18mm',
    stoneThicknessMm: 18,
    mortarOffsetCm: 3.0,
    nosingCm: 2.0,
    overlapTamCapCm: 0.5,
    overlapCauThangCm: 2.0,
    bladeKerfMm: 2.0,
    ...customParams,
  };

  const id = await db.projects.add({
    name,
    address,
    measuringDate,
    notes,
    defaultParams,
    createdAt: now,
    updatedAt: now,
  });

  return id as number;
}

export async function addWorkItem(item: Omit<WorkItemRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
  const now = Date.now();
  const id = await db.workItems.add({
    ...item,
    createdAt: now,
    updatedAt: now,
  });
  return id as number;
}

export async function updateWorkItem(
  id: number,
  changes: Partial<Omit<WorkItemRecord, 'id' | 'createdAt'>>,
  expectedProjectId?: number
): Promise<number> {
  const runner = async () => {
    const existing = await db.workItems.get(id);
    if (!existing) {
      throw new Error(`Không tìm thấy hạng mục công việc #${id}`);
    }
    if (expectedProjectId !== undefined && existing.projectId !== expectedProjectId) {
      throw new Error(
        `Lỗi quyền sở hữu: Hạng mục #${id} thuộc công trình #${existing.projectId}, không thể cập nhật từ công trình #${expectedProjectId}`
      );
    }
    const now = Date.now();
    const updatedCount = await db.workItems.update(id, {
      ...changes,
      updatedAt: now,
    });
    if (updatedCount === 0) {
      throw new Error(`Không thể cập nhật hạng mục công việc #${id}`);
    }
    return id;
  };

  if (typeof db.transaction === 'function' && typeof indexedDB !== 'undefined') {
    return await db.transaction('rw', db.workItems, runner);
  }
  return await runner();
}

export async function deleteWorkItem(id: number): Promise<void> {
  await db.workItems.delete(id);
}

export async function deleteProject(projectId: number): Promise<void> {
  await db.workItems.where('projectId').equals(projectId).delete();
  await db.projects.delete(projectId);
}

export async function exportProjectData(projectId: number): Promise<string> {
  const bundle = await getProjectWithItems(projectId);
  if (!bundle) throw new Error('Không tìm thấy dự án!');
  return JSON.stringify(bundle, null, 2);
}

export async function importProjectData(jsonStr: string): Promise<number> {
  const parsed = JSON.parse(jsonStr);
  if (!parsed.project || !parsed.project.name) {
    throw new Error('Dữ liệu JSON không đúng định dạng hồ sơ Thợ Đá CAD Pro');
  }
  const now = Date.now();
  const { id: _oldId, ...projData } = parsed.project;
  const newProjId = (await db.projects.add({
    ...projData,
    name: `${projData.name} (Khôi phục)`,
    createdAt: now,
    updatedAt: now,
  })) as number;

  if (Array.isArray(parsed.items)) {
    for (const item of parsed.items) {
      const { id: _oldItemId, projectId: _oldPId, ...itemData } = item;
      if (itemData.category === 'boi_canh_mau') {
        if (itemData.inputMeasurements?.contextDraft) {
          itemData.inputMeasurements = {
            ...itemData.inputMeasurements,
            contextDraft: {
              ...itemData.inputMeasurements.contextDraft,
              confirmed: false,
              confirmationSignature: undefined,
            },
          };
        }
        itemData.generatedCutList = [];
      } else if (itemData.category === 'hoa_van_3d' && itemData.inputMeasurements?.hv02Draft) {
        itemData.inputMeasurements = {
          ...itemData.inputMeasurements,
          hv02Draft: {
            ...itemData.inputMeasurements.hv02Draft,
            isConfirmed: false,
            confirmationSignature: undefined,
          },
        };
        itemData.generatedCutList = [];
      }
      if (Array.isArray(itemData.generatedCutList)) {
        itemData.generatedCutList = itemData.generatedCutList.map((p: any) => {
          if (p.id && String(p.id).startsWith('facade_lintel')) {
            let partName = String(p.partName || '');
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
            if (!instructions.some((inst) => String(inst).includes('phôi thô danh định'))) {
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
      await db.workItems.add({
        ...itemData,
        projectId: newProjId,
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  return newProjId;
}
