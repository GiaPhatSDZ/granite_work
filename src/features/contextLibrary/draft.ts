import { contextTemplates } from './catalog';
import { getContextFields } from './fields';
import type { ContextDraft, ContextDraftPatch, ContextLayer } from './types';
import { signature } from './modelHelpers';
import { evaluateContextDraft } from './models';
export function createContextLayer(id:string, name='Tầng mới'): ContextLayer {return {id,name,height:null,left:null,right:null,front:null,back:null,profile:'flat',chamfer:null};}
export function createContextDraft(templateId:string):ContextDraft {
  if (!contextTemplates.some(t=>t.id===templateId)) throw new Error(`Mã mẫu không tồn tại: ${templateId}`);
  const layerCount=templateId==='CC02'?1:templateId==='CC03'?2:0;
  const edgeNames=templateId==='CO03'?['front','left','right','rearWall']:['front','back','left','right'];
  return {schemaVersion:1,templateId,location:'',notes:'',numbers:Object.fromEntries(getContextFields(templateId).map(f=>[f.key,null])),materialLabel:'',thicknessMm:null,edges:Object.fromEntries(edgeNames.map(n=>[n,n==='rearWall'?'wall':'unknown'])),layers:Array.from({length:layerCount},(_,i)=>createContextLayer(`layer-${i+1}`,`Tầng ${i+1} (từ dưới lên)`)),openings:[],choices:{turn:'right',orientation:'right',profile:templateId==='CH05'?'chamfer':'flat',construction:'unspecified',threshold:false},confirmed:false,measurementSource:'measured'};
}
export function updateContextDraft(d:ContextDraft,patch:ContextDraftPatch):ContextDraft {
  return {...d,...patch,numbers:{...d.numbers,...patch.numbers},edges:{...d.edges,...patch.edges},choices:{...d.choices,...patch.choices},layers:(patch.layers??d.layers).map(l=>({...l})),openings:(patch.openings??d.openings).map(o=>({...o})),confirmed:false,confirmationSignature:undefined};
}
export function confirmContextDraft(d:ContextDraft):ContextDraft {
  const e=evaluateContextDraft(d);
  return e.fabricationReady && e.validation.isValid && d.measurementSource==='measured'?{...d,confirmed:true,confirmationSignature:signature(d)}:{...d,confirmed:false,confirmationSignature:undefined};
}
export function loadContextSamples(d:ContextDraft):ContextDraft {
  return updateContextDraft(d,{numbers:Object.fromEntries(getContextFields(d.templateId).map(f=>[f.key,f.sample])),thicknessMm:18,materialLabel:'VÍ DỤ — chưa đo',measurementSource:'sample',layers:d.layers.map(l=>({...l,height:3,left:6,right:6,front:4,back:4,chamfer:0}))});
}
export function applyBorderSuggestion(d:ContextDraft,id:string):ContextDraft {
  const s=evaluateContextDraft(d).borderSuggestions.find(s=>s.id===id);
  if(!s) return d;
  return updateContextDraft(d,{borderUndo:{...d.numbers},numbers:{frontBorder:s.borderCm,backBorder:s.borderCm,leftBorder:s.borderCm,rightBorder:s.borderCm}});
}
export function undoBorderSuggestion(d:ContextDraft):ContextDraft {
  return d.borderUndo?updateContextDraft(d,{numbers:d.borderUndo,borderUndo:undefined}):d;
}
