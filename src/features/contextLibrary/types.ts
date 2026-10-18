import type { Point2D, StoneCutPiece, GeometryValidation } from '../../types/stone';
export type { Point2D, StoneCutPiece } from '../../types/stone';
export type ContextGroupId = 'TH' | 'CN' | 'TC' | 'CO' | 'CC' | 'CH' | 'BE' | 'MT';
export interface ContextTemplate { id: string; group: ContextGroupId; name: string; measurementGuidance: string; adaptation: string; supported: boolean }
export interface ContextGroup { id: ContextGroupId; name: string }
export interface ContextNumberField { key: string; label: string; unit: 'cm' | 'count'; allowZero: boolean; integer: boolean; sample: number; datum: string }
export type ContextEdge = 'unknown' | 'wall' | 'exposed' | 'joined';
export interface ContextLayer { id: string; name: string; height: number | null; left: number | null; right: number | null; front: number | null; back: number | null; profile: 'flat' | 'chamfer'; chamfer: number | null }
export interface ContextOpening { id: string; name: string; wing: 'primary' | 'return'; x: number | null; y: number | null; width: number | null; height: number | null }
export interface ContextChoices { turn: 'left' | 'right'; orientation: 'left' | 'right'; profile: 'flat' | 'chamfer'; construction: 'unspecified' | 'mitered-outer-faces'; threshold: boolean }
export type FieldSource = 'template_default' | 'measured' | 'computed' | 'confirmed';
export interface ContextDraft {
  schemaVersion: 1; templateId: string; location: string; notes: string;
  numbers: Record<string, number | null>; materialLabel: string; thicknessMm: number | null;
  edges: Record<string, ContextEdge>; layers: ContextLayer[]; openings: ContextOpening[];
  choices: ContextChoices; confirmed: boolean; confirmationSignature?: string;
  measurementSource: 'measured' | 'sample'; borderUndo?: Record<string, number | null>;
  fieldSources?: Record<string, FieldSource>;
}
export type ContextDraftPatch = Partial<Omit<ContextDraft, 'numbers' | 'edges' | 'choices' | 'confirmed' | 'confirmationSignature' | 'schemaVersion' | 'templateId'>> & { numbers?: Record<string, number | null>; edges?: Record<string, ContextEdge>; choices?: Partial<ContextChoices>; fieldSources?: Record<string, FieldSource> };
export interface ContextDrawingPolygon { id: string; label: string; points: Point2D[]; role: 'surface' | 'tread' | 'platform' | 'opening' | 'section' | 'layer'; }
export interface ContextDimension { from: Point2D; to: Point2D; label: string; valueCm: number }
export interface ContextDrawingView { id: string; label: string; kind: 'plan' | 'elevation' | 'section'; polygons: ContextDrawingPolygon[]; dimensions: ContextDimension[]; notes: string[] }
export interface BorderSuggestion { id: 'slender' | 'golden_short_side' | 'wide_border'; label: string; borderCm: number }
export interface EvaluatedContextResult {
  supported: boolean; validation: GeometryValidation; views: ContextDrawingView[]; metrics: Record<string, number>;
  preliminaryPieces: StoneCutPiece[]; pieces: StoneCutPiece[]; fabricationReady: boolean; scopeNote: string; borderSuggestions: BorderSuggestion[];
}
