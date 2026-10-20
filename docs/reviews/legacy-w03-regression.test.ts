// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import fixture from './evidence-f01-f03/1020-r12-legacy-facade-fixture.json';
import { getAuthoritativeCutPiecesForWorkItem } from '../../src/features/contextLibrary/contextStorage';
import { importProjectData, db } from '../../src/db/stoneDb';

describe('Legacy W03 Facade Lintel Rough Stock Persistence', () => {
  it('enriches legacy imported facade lintel cut piece with rough stock label and instructions in memory', () => {
    const legacyItem = fixture.items[0] as any;
    const pieces = getAuthoritativeCutPiecesForWorkItem(legacyItem);
    const lintel = pieces.find(p => p.id === 'facade_lintel_halves');
    expect(lintel).toBeDefined();
    expect(lintel!.partName).toContain('[PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]');
    expect(lintel!.markingInstructions.some(i => i.includes('phôi thô danh định'))).toBe(true);
  });

  it('enriches legacy cut pieces upon importing project data into IndexedDB', async () => {
    const projId = await importProjectData(JSON.stringify(fixture));
    const items = await db.workItems.where('projectId').equals(projId).toArray();
    expect(items.length).toBe(1);
    const lintel = items[0].generatedCutList.find(p => p.id === 'facade_lintel_halves');
    expect(lintel).toBeDefined();
    expect(lintel!.partName).toContain('[PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]');
    expect(lintel!.markingInstructions.some(i => i.includes('phôi thô danh định'))).toBe(true);
  });
});
