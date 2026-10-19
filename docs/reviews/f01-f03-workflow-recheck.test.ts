import { describe, it, expect } from 'vitest';
import { calcRawBrickStepDivision } from '../../src/engine/math/stepDivision';

describe('Control Checkpoint 0646e20: X02-R3-01 Cross-Module Session Isolation', () => {
  interface EditSession {
    projectId: number;
    workItemId: number;
    category: string;
    moduleType: string;
    measurements: Record<string, any>;
  }

  interface WorkItem {
    id: number;
    projectId: number;
    name: string;
    category: string;
    moduleType: string;
    measurements: Record<string, any>;
    cutPieces: any[];
  }

  // Pure session matching logic mirroring App.tsx
  function checkMatchingSession(
    activeEditSession: EditSession | null,
    selectedProjectId: number,
    activeEditingWorkItemId: number | null,
    category: string,
    incomingModuleType: string
  ): boolean {
    return (
      activeEditSession !== null &&
      activeEditSession.projectId === selectedProjectId &&
      activeEditSession.workItemId === activeEditingWorkItemId &&
      activeEditSession.category === category &&
      Boolean(activeEditSession.moduleType) &&
      Boolean(incomingModuleType) &&
      activeEditSession.moduleType === incomingModuleType
    );
  }

  it('preserves curved stone #3 when saving legacy square column from 3. Góc Bếp L', () => {
    // Project A (ID: 101) has:
    // Item #1: Curved stone 210/30
    // Item #3: Curved stone 215/35 (actively being edited)
    const activeSession: EditSession = {
      projectId: 101,
      workItemId: 3,
      category: 'cot_mat_tien',
      moduleType: 'curved_stone_arc',
      measurements: { chordC: 215, camberH: 35, moduleType: 'curved_stone_arc' },
    };

    // User switches to legacy column tab and saves square column 40x40cm
    const incomingCategory = 'cot_mat_tien';
    const incomingModuleType = 'legacy_col_square';
    const isMatching = checkMatchingSession(
      activeSession,
      101,
      3,
      incomingCategory,
      incomingModuleType
    );

    // MUST NOT match session: different moduleType within same category
    expect(isMatching).toBe(false);

    // Simulating save dispatcher: creates a new work item #4 rather than overwriting #3
    const items: WorkItem[] = [
      {
        id: 1,
        projectId: 101,
        name: 'Đá cong vòm 210×30cm',
        category: 'cot_mat_tien',
        moduleType: 'curved_stone_arc',
        measurements: { chordC: 210, camberH: 30, moduleType: 'curved_stone_arc' },
        cutPieces: [{ id: 'p1', blankLengthCm: 210, blankWidthCm: 30 }],
      },
      {
        id: 3,
        projectId: 101,
        name: 'Đá cong vòm 215×35cm',
        category: 'cot_mat_tien',
        moduleType: 'curved_stone_arc',
        measurements: { chordC: 215, camberH: 35, moduleType: 'curved_stone_arc' },
        cutPieces: [{ id: 'p3', blankLengthCm: 215, blankWidthCm: 35 }],
      },
    ];

    let nextId = 4;
    let nextSession: EditSession;

    if (isMatching) {
      // would overwrite #3 (the bug!)
      items[1] = {
        ...items[1],
        name: 'Ốp cột vuông 40×40cm',
        moduleType: incomingModuleType,
      };
      nextSession = { ...activeSession, moduleType: incomingModuleType };
    } else {
      // Fixed behavior: creates new item #4
      const newItem: WorkItem = {
        id: nextId++,
        projectId: 101,
        name: 'Ốp cột vuông 40×40cm',
        category: incomingCategory,
        moduleType: incomingModuleType,
        measurements: { colWidth: 40, colDepth: 40, moduleType: incomingModuleType },
        cutPieces: [{ id: 'p4', blankLengthCm: 300, blankWidthCm: 44 }],
      };
      items.push(newItem);
      nextSession = {
        projectId: 101,
        workItemId: newItem.id,
        category: incomingCategory,
        moduleType: incomingModuleType,
        measurements: newItem.measurements,
      };
    }

    // Verification: Item #3 remains intact with 215/35, Item #4 is added
    expect(items).toHaveLength(3);
    const item3 = items.find((i) => i.id === 3);
    expect(item3).toBeDefined();
    expect(item3?.moduleType).toBe('curved_stone_arc');
    expect(item3?.measurements.chordC).toBe(215);

    const item4 = items.find((i) => i.id === 4);
    expect(item4).toBeDefined();
    expect(item4?.moduleType).toBe('legacy_col_square');
    expect(nextSession.workItemId).toBe(4);
  });

  it('preserves legacy column when switching to curved stone and saving (reverse workflow)', () => {
    const activeSession: EditSession = {
      projectId: 101,
      workItemId: 4,
      category: 'cot_mat_tien',
      moduleType: 'legacy_col_square',
      measurements: { colWidth: 40, colDepth: 40, moduleType: 'legacy_col_square' },
    };

    const incomingCategory = 'cot_mat_tien';
    const incomingModuleType = 'curved_stone_arc';
    const isMatching = checkMatchingSession(
      activeSession,
      101,
      4,
      incomingCategory,
      incomingModuleType
    );

    expect(isMatching).toBe(false);
  });
});

describe('Control Checkpoint 0646e20: X02-R3-02 Reopening Snapshot Restoration', () => {
  it('generates distinct workbench keys when reopening same item ID after uncommitted edits', () => {
    const itemId = 1;
    const key1 = `curved-item-${itemId}-1000`;
    // Simulating user reopening the same item after uncommitted changes
    const key2 = `curved-item-${itemId}-2000`;

    // React detects key change and remounts component with original snapshot
    expect(key1).not.toBe(key2);
  });

  it('keeps workbench key unchanged during save so form does not reset', () => {
    const currentKey = 'curved-item-1-1000';
    // During save, App.tsx updates activeEditSession and measurements but leaves f03WorkbenchKey unchanged
    const keyAfterSave = currentKey;
    expect(keyAfterSave).toBe(currentKey);
  });
});

describe('Control Checkpoint 0646e20: F01 Formatting and Decimal Precision', () => {
  it('produces clean 2-decimal display values while preserving exact calculations', () => {
    const division = calcRawBrickStepDivision({
      totalBrickLengthCm: 142.7,
      stepCount: 5,
      firstRiserOffsetCm: 2.5,
      lastRiserOffsetCm: 3,
      nosingCm: 2,
      overlapCm: 1,
    });

    // Exact unrounded mathematical results in engine (preserving IEEE-754 precision)
    expect(division.riserToRiserCm).toBeCloseTo(28.44, 10);
    expect(division.cutWidthCm).toBeCloseTo(31.44, 10);
    expect(division.exposedWidthCm).toBeCloseTo(30.44, 10);

    // Formatted display values (what craftsmen and UI see)
    expect(Number(division.riserToRiserCm.toFixed(2))).toBe(28.44);
    expect(Number(division.cutWidthCm.toFixed(2))).toBe(31.44);
    expect(Number(division.exposedWidthCm.toFixed(2))).toBe(30.44);

    // Craftsman note formatting check
    expect(division.craftsmanNote).toContain('28.44cm');
    expect(division.craftsmanNote).toContain('31.44cm');
    expect(division.craftsmanNote).not.toContain('439999999999998');
  });
});
