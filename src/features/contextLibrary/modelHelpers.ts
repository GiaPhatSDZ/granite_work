import type { ContextDraft, ContextDrawingPolygon, ContextDrawingView, EvaluatedContextResult, Point2D, StoneCutPiece } from './types';
export const rect = (x:number,y:number,w:number,h:number): Point2D[] => [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
export function polygon(id:string,label:string,points:Point2D[],role:ContextDrawingPolygon['role']='surface'): ContextDrawingPolygon { return {id,label,points,role}; }
export function view(id:string,label:string,kind:ContextDrawingView['kind'],polygons:ContextDrawingPolygon[],notes:string[]=[]): ContextDrawingView {
  return {id,label,kind,polygons,dimensions:[],notes};
}
export function dimension(v:ContextDrawingView,x:number,y:number,w:number,h:number,label:string) {
  v.dimensions.push({from:{x,y},to:{x:x+w,y:y+h},valueCm:Math.hypot(w,h),label});
}
export function piece(d:ContextDraft,id:string,name:string,w:number,h:number,instructions:string[]=[],edge='Cạnh thẳng theo số đo hoàn thiện'): StoneCutPiece {
  return {id:`${d.templateId}-${id}`,partName:name,colorRole:'primary_light',materialLabel:d.materialLabel,thicknessMm:d.thicknessMm ?? undefined,quantity:1,blankLengthCm:w,blankWidthCm:h,polygon2D:rect(0,0,w,h),markingInstructions:[`Phôi ${w} × ${h} cm; gốc (0,0) tại góc trái trên phôi.`,...instructions],edgeFinishing:edge};
}
export function emptyResult(supported:boolean,scopeNote:string): EvaluatedContextResult {
  return {supported,validation:{isValid:true,errors:[],warnings:[]},views:[],metrics:{},pieces:[],preliminaryPieces:[],fabricationReady:false,scopeNote,borderSuggestions:[]};
}
export function fail(r:EvaluatedContextResult,message:string) {r.validation.errors.push(message);r.validation.isValid=false;}
export function positive(value:unknown,zero=false): value is number {return typeof value==='number' && Number.isFinite(value) && (zero?value>=0:value>0);}
export const MAX_GENERATED_PARTS = 2000;
export function signature(d:ContextDraft): string {
  const {confirmed: _confirmed, confirmationSignature: _signature, borderUndo: _undo, ...data}=d;
  return JSON.stringify(data);
}
