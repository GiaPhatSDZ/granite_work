// src/features/cotMatTien/session.ts
// Pure helpers cho phiên sửa cot_mat_tien (X02-R3-01/X02-R3-02).
// Tách khỏi App.tsx để test workflow trực tiếp mà không cần render React.

export type CotMatTienModuleType =
  | 'curved_stone_arc'
  | 'curved_stone_column'
  | 'column_facade_column'
  | 'column_facade_facade'
  | 'legacy_col_square'
  | 'legacy_col_round';

export interface CotMatTienSaveContext {
  tab3Mode?: string;
  colType?: 'square' | 'round';
}

export interface CotMatTienSession {
  projectId: number;
  workItemId: number;
  category: string;
  moduleType?: string;
}

export function resolveIncomingModuleType(
  inputMeasurements: Record<string, any> | undefined | null,
  category: string,
  context: CotMatTienSaveContext = {}
): string {
  const inp = inputMeasurements || {};
  if (typeof inp.moduleType === 'string' && inp.moduleType.length > 0) return inp.moduleType;
  if (category === 'cot_mat_tien') {
    if (context.tab3Mode === 'curved_stone') {
      return inp.subTab === 'column' ? 'curved_stone_column' : 'curved_stone_arc';
    }
    if (context.tab3Mode === 'column_facade') {
      return inp.subTab === 'facade' ? 'column_facade_facade' : 'column_facade_column';
    }
    if (inp.colType === 'round') return 'legacy_col_round';
    if (inp.colType === 'square') return 'legacy_col_square';
    return context.colType === 'round' ? 'legacy_col_round' : 'legacy_col_square';
  }
  if (category === 'bep_lavabo') {
    if (inp.tab === 'lavabo') return 'lavabo';
    if (inp.tab === 'cutout') return 'cutout';
    return 'bep_goc_l';
  }
  return category;
}

export function resolveStoredModuleType(
  inputMeasurements: Record<string, any> | undefined | null,
  category: string
): string {
  const inp = inputMeasurements || {};
  if (typeof inp.moduleType === 'string' && inp.moduleType.length > 0) return inp.moduleType;
  if (category === 'cot_mat_tien') {
    const hasArcFields =
      inp.subTab === 'arc' ||
      inp.arcR !== undefined ||
      inp.chordC !== undefined ||
      inp.tcRoundRun !== undefined ||
      inp.tcRadiusRaw !== undefined ||
      inp.tcArchBellyH !== undefined ||
      inp.tcRoundSegments !== undefined ||
      inp.tcRoundMethod !== undefined ||
      inp.tcSubMode !== undefined;
    const hasCurvedColumnFields =
      inp.rawDiameter !== undefined || inp.facetCount !== undefined || inp.colClearance !== undefined;
    const hasFacadeFields =
      inp.subTab === 'facade' || inp.clearSpan !== undefined || inp.facadeWidthCm !== undefined;
    const hasFacadeColumnFields =
      inp.rawWidth !== undefined || inp.colWidthCm !== undefined || inp.clearance !== undefined;
    if (hasArcFields) return 'curved_stone_arc';
    if (hasCurvedColumnFields) return 'curved_stone_column';
    if (hasFacadeFields) return 'column_facade_facade';
    if (hasFacadeColumnFields) return 'column_facade_column';
    if (inp.tab3Mode === 'curved_stone') {
      return inp.subTab === 'column' ? 'curved_stone_column' : 'curved_stone_arc';
    }
    if (inp.tab3Mode === 'column_facade') {
      return inp.subTab === 'facade' ? 'column_facade_facade' : 'column_facade_column';
    }
    if (inp.colType === 'round' || inp.colRoundDiameter !== undefined) return 'legacy_col_round';
    return 'legacy_col_square';
  }
  if (category === 'bep_lavabo') {
    if (inp.tab === 'lavabo' || inp.lavOuterL !== undefined) return 'lavabo';
    if (inp.tab === 'cutout' || inp.cutHoleL !== undefined) return 'cutout';
    return 'bep_goc_l';
  }
  return category;
}

export function isMatchingEditSession(
  activeEditSession: CotMatTienSession | null,
  selectedProjectId: number | null,
  activeEditingWorkItemId: number | null,
  category: string,
  incomingModuleType: string
): boolean {
  return (
    activeEditSession !== null &&
    selectedProjectId !== null &&
    activeEditSession.projectId === selectedProjectId &&
    activeEditSession.workItemId === activeEditingWorkItemId &&
    activeEditSession.category === category &&
    Boolean(activeEditSession.moduleType) &&
    Boolean(incomingModuleType) &&
    activeEditSession.moduleType === incomingModuleType
  );
}
