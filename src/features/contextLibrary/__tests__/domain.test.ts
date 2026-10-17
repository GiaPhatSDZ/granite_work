import { describe, expect, it } from 'vitest';
import { contextTemplates, contextGroups, findTemplates, createContextDraft, updateContextDraft, evaluateContextDraft, confirmContextDraft, getContextFields, applyBorderSuggestion, undoBorderSuggestion } from '../index';
import type { ContextDraft } from '../index';
const measured = (id: string, numbers: Record<string, number | null>): ContextDraft => updateContextDraft(createContextDraft(id), { numbers, thicknessMm: 18, materialLabel: 'Đá đo thực tế' });
const result = (id: string, numbers: Record<string, number | null>) => evaluateContextDraft(measured(id, numbers));
describe('context catalogue and safe state', () => {
  it('retains 120 searchable entries across eight groups', () => {
    expect(contextTemplates).toHaveLength(120);
    expect(new Set(contextTemplates.map(t => t.id)).size).toBe(120);
    expect(contextGroups.map(g => g.id)).toEqual(['TH','CN','TC','CO','CC','CH','BE','MT']);
    expect(findTemplates('chieu nghi', 'TH').map(t => t.id)).toContain('TH03');
    expect(findTemplates('viền bốn phía').map(t => t.id)).toContain('CN02');
  });
  it('keeps samples distinct from blank measurements and handles unknown/unsupported IDs', () => {
    const d = createContextDraft('CN02');
    expect(d.schemaVersion).toBe(1); expect(d.numbers.length).toBeNull(); expect(d.confirmed).toBe(false);
    expect(getContextFields('CN02').find(f => f.key === 'length')?.sample).toBe(120);
    expect(evaluateContextDraft(d).validation.isValid).toBe(false);
    expect(() => createContextDraft('BAD')).toThrow();
    for (const templateId of ['BAD','CO07']) {
      const e = evaluateContextDraft({ ...d, templateId, confirmed: true });
      expect(e.supported).toBe(false); expect(e.fabricationReady).toBe(false); expect(e.pieces).toEqual([]); expect(e.preliminaryPieces).toEqual([]);
    }
  });
  it('invalidates confirmation on every edit and exports only confirmed pieces', () => {
    const d = confirmContextDraft(updateContextDraft(measured('CH01', { length: 100, height: 8, depth: 5 }),{thicknessMm:50}));
    expect(d.confirmed).toBe(true); expect(evaluateContextDraft(d).pieces).toHaveLength(1);
    for (const patch of [{ thicknessMm: 20 }, { notes: 'Sửa' }, { materialLabel: 'Khác' }, { edges: { front: 'wall' as const } }, { numbers: { length: 101 } }]) expect(updateContextDraft(d, patch).confirmed).toBe(false);
  });
});
describe('literal fabrication fixtures', () => {
  it('partitions CN02 precisely and applies reversible suggestions only explicitly', () => {
    const d = measured('CN02', { length: 120, width: 90, frontBorder: 17.25, backBorder: 17.25, leftBorder: 17.25, rightBorder: 17.25, gap: 0 });
    const e = evaluateContextDraft(d);
    expect(e.metrics.coreLength).toBe(85.5); expect(e.metrics.coreWidth).toBe(55.5);
    expect(e.preliminaryPieces.map(p => [p.blankLengthCm,p.blankWidthCm])).toEqual([[120,17.25],[120,17.25],[17.25,55.5],[17.25,55.5],[85.5,55.5]]);
    expect(e.pieces).toEqual([]); expect(evaluateContextDraft(confirmContextDraft(d)).pieces).toHaveLength(5);
    const next = applyBorderSuggestion(d, 'slender'); expect(next.numbers.frontBorder).toBe(14.4);
    expect(d.numbers.frontBorder).toBe(17.25); expect(undoBorderSuggestion(next).numbers).toEqual(d.numbers);
    expect(e.borderSuggestions.map(s => s.borderCm)).toEqual([14.4, 90*((1-1/((1+Math.sqrt(5))/2))/2), 20.7]);
  });
  it.each([['CO02',[[40,280],[40,280],[50,280],[50,280]]],['CO03',[[40,280],[50,280],[50,280]]]] as const)('uses measured mitered outer faces for %s', (id,want) => {
    let d = updateContextDraft(measured(id,{ width:40,depth:50,height:280 }),{ choices:{ construction:'mitered-outer-faces' } });
    const e = evaluateContextDraft(d); expect(e.preliminaryPieces.map(p => [p.blankLengthCm,p.blankWidthCm])).toEqual(want); expect(e.fabricationReady).toBe(true);
    d = updateContextDraft(d,{ edges:{ front:'wall' } }); expect(evaluateContextDraft(d).fabricationReady).toBe(false); expect(confirmContextDraft(d).confirmed).toBe(false);
  });
  it('uses a rectangular trim stock blank and actual chamfer section', () => {
    const e = evaluateContextDraft(updateContextDraft(measured('CH05',{ length:100,height:8,depth:5,chamfer:2 }),{thicknessMm:50}));
    expect(e.fabricationReady).toBe(true); expect(e.preliminaryPieces[0].blankLengthCm).toBe(100); expect(e.preliminaryPieces[0].blankWidthCm).toBe(8); expect(e.preliminaryPieces[0].thicknessMm).toBe(50);
    expect(e.views.find(v => v.kind==='section')?.polygons[0].points).toHaveLength(5);
    expect(result('CH05',{ length:100,height:8,depth:5,chamfer:6 }).validation.isValid).toBe(false);
  });
  it('does not invent strip seams for an absent border or fabricate thicker stock',()=>{
    const e=result('CN02',{length:120,width:90,frontBorder:0,backBorder:0,leftBorder:0,rightBorder:0,gap:1});
    expect(e.metrics.coreLength).toBe(120);expect(e.metrics.coreWidth).toBe(90);expect(e.preliminaryPieces).toHaveLength(1);
    const trim=result('CH05',{length:100,height:8,depth:5,chamfer:2});expect(trim.fabricationReady).toBe(false);expect(trim.preliminaryPieces).toEqual([]);expect(trim.views).toHaveLength(2);
  });
  it('removes grid joints from tile area and partitions a flush door frame', () => {
    const e = result('MT02',{ width:200,height:100,columns:2,rows:2,gap:1 });
    expect(e.preliminaryPieces).toHaveLength(4); expect(e.preliminaryPieces.every(p => p.blankLengthCm===99.5 && p.blankWidthCm===49.5)).toBe(true);
    expect(result('MT05',{ width:90,height:210,leftJamb:10,rightJamb:15,head:12,threshold:0 }).preliminaryPieces.map(p => [p.blankLengthCm,p.blankWidthCm])).toEqual([[115,12],[10,210],[15,210]]);
  });
});
describe('adaptive drawings and fixed details', () => {
  it('computes independent stair counts and honest gated geometry', () => {
    const e = result('TH01',{ rise:165,run:270,riserCount:10,treadCount:10,width:90 });
    expect(e.metrics.h).toBe(16.5); expect(e.metrics.d).toBe(27); expect(e.metrics.blondel).toBe(60); expect(e.metrics.slopeDegrees).toBeCloseTo(31.4295656);
    expect(e.views.map(v=>v.kind)).toEqual(['plan','elevation']); expect(e.fabricationReady).toBe(false); expect(e.preliminaryPieces).toEqual([]);
  });
  it('keeps independent L flights and validates landing fit', () => {
    const d = measured('TH03',{ rise:165,run:270,riserCount:10,treadCount:10,width:90,rise2:160,run2:250,riserCount2:8,treadCount2:9,width2:100,landingLength:100,landingWidth:90 });
    const e = evaluateContextDraft(d); expect(e.validation.isValid).toBe(true); expect(e.metrics.h2).toBe(20);
    expect(evaluateContextDraft(updateContextDraft(d,{ choices:{turn:'left'} })).views[0].polygons).not.toEqual(e.views[0].polygons);
    expect(evaluateContextDraft(updateContextDraft(d,{ numbers:{ landingLength:80 } })).validation.isValid).toBe(false);
  });
  it('draws independent U returns as nonoverlapping U bands and a separate platform', () => {
    const e = result('TC04',{ count:3,width:200,depth:30,rise:45,leftReturn:100,rightReturn:140,platformDepth:60 });
    expect(e.validation.isValid).toBe(true); expect(e.views[0].polygons.filter(p=>p.role==='tread').every(p=>p.points.length===8)).toBe(true); expect(e.views[0].polygons.some(p=>p.role==='platform')).toBe(true); expect(e.fabricationReady).toBe(false);
  });
  it('adapts layer envelopes while preserving independent dimensions and IDs', () => {
    let d = measured('CC03',{ shaftWidth:40,shaftDepth:50 });
    expect(createContextDraft('CC02').layers).toHaveLength(1); expect(d.layers).toHaveLength(2);
    d = updateContextDraft(d,{ layers:d.layers.map((l,i)=>({...l,height:3+i,left:6,right:6,front:4,back:4,chamfer:1,profile:'chamfer'})) });
    expect(evaluateContextDraft(d).metrics.layer1Width).toBe(52); expect(evaluateContextDraft(d).metrics.layer1Depth).toBe(58);
    const next = updateContextDraft(d,{ numbers:{shaftWidth:45,shaftDepth:55},layers:[...d.layers].reverse() });
    expect(next.layers[0].id).toBe(d.layers[1].id); expect(next.layers[0].height).toBe(4);
    const e = evaluateContextDraft(next); expect(e.metrics.layer1Width).toBe(57); expect(e.metrics.layer1Depth).toBe(63); expect(e.views.map(v=>v.kind)).toEqual(['plan','section']); expect(e.fabricationReady).toBe(false);
  });
  it('avoids the L corner overlap and preserves measured cutouts and marking instructions', () => {
    let d = measured('BE02',{ length:240,depth:60,returnLength:180,returnDepth:60 });
    d = updateContextDraft(d,{ openings:[{id:'sink',name:'Chậu',wing:'primary',x:20,y:10,width:50,height:35}] });
    const e = evaluateContextDraft(d); expect(e.metrics.grossAreaCm2).toBe(21600); expect(e.metrics.netAreaCm2).toBe(19850); expect(e.views[0].polygons.some(p=>p.role==='opening')).toBe(true); expect(e.preliminaryPieces[0].markingInstructions.join(' ')).toContain('20');
    d=updateContextDraft(confirmContextDraft(d),{numbers:{length:260},choices:{orientation:'left'}}); expect(d.confirmed).toBe(false); expect(d.openings[0].x).toBe(20);
    expect(evaluateContextDraft(updateContextDraft(d,{openings:[...d.openings,{...d.openings[0],id:'hob'}]})).validation.isValid).toBe(false);
    expect(evaluateContextDraft(updateContextDraft(d,{openings:[{...d.openings[0],x:0}]})).validation.isValid).toBe(false);
  });
  it.each([NaN,Infinity,-1,null])('rejects invalid measured length %s', width => {
    const e=result('MT02',{width,height:100,columns:2,rows:2,gap:0}); expect(e.validation.isValid).toBe(false); expect(e.pieces).toEqual([]); expect(e.views).toEqual([]);
  });
  it.each([0,-1,2.5,Infinity,100000])('rejects invalid or computationally unsafe counts %s',columns => expect(result('MT02',{width:200,height:100,columns,rows:2,gap:0}).validation.isValid).toBe(false));
});
