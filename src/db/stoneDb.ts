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
