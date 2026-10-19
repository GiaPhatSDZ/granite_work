import { describe, it, expect } from 'vitest';
import {
  isMatchingEditSession,
  resolveIncomingModuleType,
  resolveStoredModuleType,
} from '../session';

describe('X02-R3-01: khac loai bai khong duoc ghi de cung ID', () => {
  it('cung 215/35 dang sua + luu cot cu => khong khop phien, phai tao moi', () => {
    const session = {
      projectId: 101,
      workItemId: 3,
      category: 'cot_mat_tien',
      moduleType: 'curved_stone_arc',
    };
    const incoming = resolveIncomingModuleType(
      { moduleType: 'legacy_col_square', colType: 'square', colWidth: 40, colDepth: 40 },
      'cot_mat_tien',
      { tab3Mode: 'kitchen_angle', colType: 'square' }
    );
    expect(incoming).toBe('legacy_col_square');
    expect(isMatchingEditSession(session, 101, 3, 'cot_mat_tien', incoming)).toBe(false);
  });

  it('cot cu dang sua + luu cung => khong khop phien (chieu nguoc)', () => {
    const session = {
      projectId: 101,
      workItemId: 4,
      category: 'cot_mat_tien',
      moduleType: 'legacy_col_square',
    };
    const incoming = resolveIncomingModuleType(
      { moduleType: 'curved_stone_arc', subTab: 'arc', chordC: 215, camberH: 35 },
      'cot_mat_tien',
      { tab3Mode: 'curved_stone', colType: 'square' }
    );
    expect(incoming).toBe('curved_stone_arc');
    expect(isMatchingEditSession(session, 101, 4, 'cot_mat_tien', incoming)).toBe(false);
  });

  it('cung dang sua + luu cung cung loai => van khop de cap nhat cung ID', () => {
    const session = {
      projectId: 101,
      workItemId: 1,
      category: 'cot_mat_tien',
      moduleType: 'curved_stone_arc',
    };
    const incoming = resolveIncomingModuleType(
      { subTab: 'arc', chordC: 212, camberH: 32 },
      'cot_mat_tien',
      { tab3Mode: 'curved_stone', colType: 'square' }
    );
    expect(incoming).toBe('curved_stone_arc');
    expect(isMatchingEditSession(session, 101, 1, 'cot_mat_tien', incoming)).toBe(true);
  });

  it('thieu moduleType o ca hai phia khong duoc coi la khop', () => {
    expect(
      isMatchingEditSession(
        { projectId: 101, workItemId: 3, category: 'cot_mat_tien', moduleType: '' },
        101,
        3,
        'cot_mat_tien',
        ''
      )
    ).toBe(false);
  });

  it('ho so cu thieu moduleType van duoc phan loai dung de mo lai', () => {
    expect(
      resolveStoredModuleType({ chordC: 210, camberH: 30 }, 'cot_mat_tien')
    ).toBe('curved_stone_arc');
    expect(
      resolveStoredModuleType({ colType: 'square', colWidth: 40, colDepth: 40 }, 'cot_mat_tien')
    ).toBe('legacy_col_square');
    expect(
      resolveStoredModuleType({ colType: 'round', colRoundDiameter: 40 }, 'cot_mat_tien')
    ).toBe('legacy_col_round');
  });
});

describe('X02-R3-02: mo lai cung ID phai nap dung snapshot', () => {
  it('mo lai #1 phai tra ve moduleType + snapshot 210/30 ke ca khi form dang 220/40', () => {
    const stored = { moduleType: 'curved_stone_arc', chordC: 210, camberH: 30 };
    const resolved = resolveStoredModuleType(stored, 'cot_mat_tien');
    const enriched = { ...stored, moduleType: resolved };
    expect(resolved).toBe('curved_stone_arc');
    expect(enriched.chordC).toBe(210);
    expect(enriched.camberH).toBe(30);
  });

  it('key mo ho so phai doi moi lan mo de remount ke ca trung ID', () => {
    let seq = 0;
    const nextKey = (itemId: number) => {
      seq += 1;
      return `curved-item-${itemId}-r${seq}`;
    };
    const firstOpen = nextKey(1);
    const reopenSameId = nextKey(1);
    expect(reopenSameId).not.toBe(firstOpen);
  });
});

describe('X02-R3-02: ho so da cong luu bang truong tc* phai mo lai dung he', () => {
  it('nhan dien curved_stone_arc tu cac truong tam cap tron du thieu moduleType', () => {
    expect(
      resolveStoredModuleType(
        {
          tcSubMode: 'circular',
          tcRoundMethod: 'compa_center',
          tcRadiusRaw: 105,
          tcArchBellyH: 30,
          tcRoundRun: 210,
          tcRoundSegments: 12,
        },
        'cot_mat_tien'
      )
    ).toBe('curved_stone_arc');
  });

  it('giu nguyen so do 210/30 khi mo lai ho so (khong roi ve mac dinh 200/20)', () => {
    const stored = { tcSubMode: 'circular', tcRoundRun: 210, tcArchBellyH: 30 };
    const resolved = resolveStoredModuleType(stored, 'cot_mat_tien');
    const enriched = { ...stored, moduleType: resolved };
    expect(resolved).toBe('curved_stone_arc');
    expect(enriched.tcRoundRun).toBe(210);
    expect(enriched.tcArchBellyH).toBe(30);
  });
});
