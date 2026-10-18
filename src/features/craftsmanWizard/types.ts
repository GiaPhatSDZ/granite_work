import type { ContextDraft, ContextDrawingView, StoneCutPiece, FieldSource } from '../contextLibrary/types';
import type { GeometryValidation } from '../../types/stone';

export type { FieldSource };

export type WizardStep = 1 | 2 | 3;

export type CraftsmanCategory =
  | 'all'
  | 'stair_landing'
  | 'tam_cap'
  | 'kitchen'
  | 'column_trim';

export type EdgeAttribute =
  | 'wall_rough'      // Áp tường - cắt thô thẳng
  | 'exposed_nosing'  // Cạnh lộ ngoài hoàn thiện
  | 'overlap_riser'   // Cạnh giáp cổ bậc
  | 'miter_45'        // Líp mòi vát 45°
  | 'unconfirmed';    // Chưa xác định trạng thái

export interface DimensionPillSpec {
  key: string;
  label: string;
  shortLabel: string;
  unit: 'cm' | 'bậc';
  defaultSample: number;
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center' | 'custom';
  posXPercent?: number; // Vị trí % ngang trên khung vẽ
  posYPercent?: number; // Vị trí % dọc trên khung vẽ
  step?: number;
  min?: number;
  max?: number;
  isInteger?: boolean;
  isBorder?: boolean;
  guideTip: string;
}

export interface CraftsmanCoreTemplate {
  id: string;
  contextTemplateId: string;
  name: string;
  category: CraftsmanCategory;
  categoryLabel: string;
  pieceCountHint: string;
  badge?: string;
  tagline: string;
  measurementGuideSummary: string;
  pills: DimensionPillSpec[];
}

export interface WizardState {
  currentStep: WizardStep;
  selectedTemplateId: string;
  draft: ContextDraft;
  existingWorkItemId?: number;
  activeEditingKey?: string;
  isMeasuringModalOpen: boolean;
  edgeAttributes: Record<string, EdgeAttribute>;
}

export interface WizardEvaluation {
  supported: boolean;
  validation: GeometryValidation;
  views: ContextDrawingView[];
  metrics: Record<string, number>;
  pieces: StoneCutPiece[];
  fabricationReady: boolean;
  scopeNote: string;
}
