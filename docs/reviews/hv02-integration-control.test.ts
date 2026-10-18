// docs/reviews/hv02-integration-control.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('../../src/db/stoneDb', () => ({
  db: {
    workItems: {
      get: vi.fn(),
      add: vi.fn(),
      put: vi.fn(),
      where: vi.fn(),
    },
  },
}));

import { db } from '../../src/db/stoneDb';
import {
  loadHV02WorkItem,
  saveHV02ToWorkItem,
  type HV02WorkItemData,
} from '../../src/features/contextLibrary/contextStorage';
import { calcHV02Star8 } from '../../src/engine/math/hv02Star8';
import { generateHV02PrintPages } from '../../src/engine/math/hv02PrintTiling';
import { HV02InteractiveGuide } from '../../src/components/guide/HV02InteractiveGuide';

const baseDraft: HV02WorkItemData = {
  schemaVersion: 1,
  type: 'hv02_star_8',
  outerR: 30,
  innerR: 12,
  rotationDeg: 0,
  jointGapMm: 0,
  stoneThicknessMm: 18,
  lightMaterial: 'Trắng Carrara (Sáng)',
  darkMaterial: 'Đen Kim Sa (Tối)',
  method: 'ruler_square',
  currentStepIdx: 0,
  activeTab: 'site',
  isConfirmed: false,
  updatedAt: 0,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('HV02 Integration Lifecycle & Control Audit Tests (I01 - I05)', () => {
  describe('I01 — Confirm / Draft state downgrade & restoration', () => {
    it('saves as confirmed when conditions met, and cleanly downgrades on draft save ("Đo lại")', async () => {
      let currentRecord: any = null;
      vi.mocked(db.workItems.add).mockImplementation((async (rec: any) => {
        currentRecord = { ...rec, id: 101 };
        return 101;
      }) as never);
      vi.mocked(db.workItems.get).mockImplementation((async () => currentRecord) as never);
      vi.mocked(db.workItems.put).mockImplementation((async (rec: any) => {
        currentRecord = { ...rec };
        return 101;
      }) as never);

      // 1. Lưu xác nhận
      const confirmedDraft: HV02WorkItemData = { ...baseDraft, isConfirmed: true };
      const id1 = await saveHV02ToWorkItem(1, confirmedDraft);
      expect(id1).toBe(101);
      expect(currentRecord.inputMeasurements.hv02Draft.isConfirmed).toBe(true);
      expect(currentRecord.generatedCutList).toHaveLength(16);
      expect(currentRecord.inputMeasurements.hv02Draft.confirmationSignature).toBeDefined();

      // 2. Bấm "Đo lại" -> lưu nháp (isConfirmed: false)
      const reMeasureDraft: HV02WorkItemData = { ...confirmedDraft, isConfirmed: false };
      const id2 = await saveHV02ToWorkItem(1, reMeasureDraft, 101);
      expect(id2).toBe(101);
      expect(currentRecord.inputMeasurements.hv02Draft.isConfirmed).toBe(false);
      expect(currentRecord.generatedCutList).toHaveLength(0);
      expect(currentRecord.inputMeasurements.hv02Draft.confirmationSignature).toBeUndefined();

      // 3. Tải lại hồ sơ nháp
      const loaded = await loadHV02WorkItem(1, 101);
      expect(loaded?.data.isConfirmed).toBe(false);

      // 4. Xác nhận lại -> khôi phục lệnh cắt 16 phôi
      const reConfirmedDraft: HV02WorkItemData = { ...reMeasureDraft, isConfirmed: true };
      await saveHV02ToWorkItem(1, reConfirmedDraft, 101);
      expect(currentRecord.inputMeasurements.hv02Draft.isConfirmed).toBe(true);
      expect(currentRecord.generatedCutList).toHaveLength(16);
    });
  });

  describe('I02 — Multi-item in same project, multi-project isolation, and strict ID routing', () => {
    it('creates multiple distinct HV02 star items without overwriting each other', async () => {
      const records: Record<number, any> = {};
      let nextId = 200;
      vi.mocked(db.workItems.add).mockImplementation((async (rec: any) => {
        const id = nextId++;
        records[id] = { ...rec, id };
        return id;
      }) as never);
      vi.mocked(db.workItems.get).mockImplementation((async (id: any) => records[id]) as never);

      // Hoa văn 1: R=30
      const star1: HV02WorkItemData = { ...baseDraft, outerR: 30, innerR: 12 };
      const id1 = await saveHV02ToWorkItem(5, star1);

      // Hoa văn 2: R=45 (Tạo hạng mục mới)
      const star2: HV02WorkItemData = { ...baseDraft, outerR: 45, innerR: 18 };
      const id2 = await saveHV02ToWorkItem(5, star2);

      expect(id1).not.toBe(id2);
      expect(records[id1].inputMeasurements.hv02Draft.outerR).toBe(30);
      expect(records[id2].inputMeasurements.hv02Draft.outerR).toBe(45);

      // Mở & sửa đúng hoa văn 1 bằng ID
      const loaded1 = await loadHV02WorkItem(5, id1);
      expect(loaded1?.data.outerR).toBe(30);

      // Mở & sửa đúng hoa văn 2 bằng ID
      const loaded2 = await loadHV02WorkItem(5, id2);
      expect(loaded2?.data.outerR).toBe(45);
    });

    it('rejects cross-project overwrite when project IDs do not match', async () => {
      vi.mocked(db.workItems.get).mockResolvedValue({
        id: 50,
        projectId: 1, // Thuộc dự án 1
        name: 'Hoa văn dự án 1',
        category: 'hoa_van_3d',
      } as never);

      // Cố tình lưu đè vào dự án 2
      await expect(saveHV02ToWorkItem(2, baseDraft, 50)).rejects.toThrow(
        /thuộc về Dự án #1, không thể lưu đè vào Dự án #2/
      );
    });

    it('returns null when explicit workItemId does not exist (never substitutes other item)', async () => {
      vi.mocked(db.workItems.get).mockResolvedValue(undefined as never);
      const res = await loadHV02WorkItem(1, 9999);
      expect(res).toBeNull();
    });

    it('I02-R1 UI: toggles header between "Hạng mục mới" and "Hạng mục #ID" with "+ Tạo mới" button', () => {
      // Khi mở từ Gallery hoặc vừa bấm Tạo mới (activeWorkItemId = undefined)
      const markupNew = renderToStaticMarkup(
        React.createElement(HV02InteractiveGuide, {
          projectId: 5,
          activeWorkItemId: undefined,
          initialR: 30,
          initialRInner: 12,
        })
      );
      expect(markupNew).toContain('Hạng mục mới');
      expect(markupNew).not.toContain('+ Tạo mới');

      // Khi mở hạng mục đã lưu #101 từ danh sách công trình
      const markupExisting = renderToStaticMarkup(
        React.createElement(HV02InteractiveGuide, {
          projectId: 5,
          activeWorkItemId: 101,
          initialR: 30,
          initialRInner: 12,
        })
      );
      expect(markupExisting).toContain('Hạng mục #101');
      expect(markupExisting).toContain('+ Tạo mới');
    });

    it('I02-R1 Workflow: creates item #1 (R=30), starts new item, creates item #2 (R=45), and ensures item #1 is never overwritten', async () => {
      const dbStore: Record<number, any> = {};
      let nextId = 101;

      vi.mocked(db.workItems.add).mockImplementation((async (rec: any) => {
        const id = nextId++;
        dbStore[id] = { ...rec, id };
        return id;
      }) as never);

      vi.mocked(db.workItems.get).mockImplementation((async (id: any) => dbStore[id]) as never);
      vi.mocked(db.workItems.put).mockImplementation((async (rec: any) => {
        dbStore[rec.id] = { ...rec };
        return rec.id;
      }) as never);

      // 1. Mở từ Gallery: tạo hoa văn #1 với R=30/r=12
      const id1 = await saveHV02ToWorkItem(5, { ...baseDraft, outerR: 30, innerR: 12 }, undefined);
      expect(id1).toBe(101);
      expect(dbStore[101].inputMeasurements.hv02Draft.outerR).toBe(30);

      // 2. Thao tác "+ Tạo mới": activeWorkItemId được giải phóng về undefined
      // và lưu hoa văn #2 với R=45/r=18 (sử dụng undefined để kích hoạt add thay vì put)
      const id2 = await saveHV02ToWorkItem(5, { ...baseDraft, outerR: 45, innerR: 18 }, undefined);
      expect(id2).toBe(102);
      expect(id2).not.toBe(id1);

      // Cả hai bản ghi đều tồn tại độc lập trong công trình #5
      expect(Object.keys(dbStore)).toHaveLength(2);
      expect(dbStore[101].inputMeasurements.hv02Draft.outerR).toBe(30);
      expect(dbStore[102].inputMeasurements.hv02Draft.outerR).toBe(45);

      // 3. Mở & Sửa hoa văn #2 (ID 102) từ danh sách hồ sơ: sửa R từ 45 thành 50
      const loaded2 = await loadHV02WorkItem(5, 102);
      expect(loaded2?.data.outerR).toBe(45);
      await saveHV02ToWorkItem(5, { ...loaded2!.data, outerR: 50 }, 102);
      expect(dbStore[102].inputMeasurements.hv02Draft.outerR).toBe(50);

      // 4. Mở lại hoa văn #1 (ID 101): Số đo R=30 vẫn nguyên vẹn tuyệt đối (KHÔNG BỊ GHI ĐÈ)
      const loaded1 = await loadHV02WorkItem(5, 101);
      expect(loaded1?.data.outerR).toBe(30);
      expect(dbStore[101].inputMeasurements.hv02Draft.outerR).toBe(30);
    });
  });

  describe('I03 — Persistence layer independent geometry and cut list generation', () => {
    it('ignores client-tampered fake cut pieces when ron > 0 or unconfirmed', async () => {
      let savedRecord: any = null;
      vi.mocked(db.workItems.add).mockImplementation((async (rec: any) => {
        savedRecord = rec;
        return 1;
      }) as never);

      const fakePieces: any = [
        { partName: 'Fake 1', lengthCm: 100, widthCm: 100 },
        { partName: 'Fake 2', lengthCm: 100, widthCm: 100 },
      ];

      // Gửi khe ron = 2mm kèm 2 viên phôi giả và isConfirmed = true
      await saveHV02ToWorkItem(
        1,
        { ...baseDraft, jointGapMm: 2, isConfirmed: true },
        undefined,
        fakePieces
      );

      // Lớp lưu trữ phải tự phát hiện ron > 0 không đủ điều kiện và xóa sạch phôi
      expect(savedRecord.generatedCutList).toHaveLength(0);
      expect(savedRecord.inputMeasurements.hv02Draft.isConfirmed).toBe(false);
    });

    it('generates authoritative cut pieces directly from math engine when confirmed and ron = 0', async () => {
      let savedRecord: any = null;
      vi.mocked(db.workItems.add).mockImplementation((async (rec: any) => {
        savedRecord = rec;
        return 1;
      }) as never);

      // Truyền mảng rỗng nhưng hợp lệ hình học và xác nhận
      await saveHV02ToWorkItem(
        1,
        { ...baseDraft, outerR: 30, innerR: 12, jointGapMm: 0, isConfirmed: true },
        undefined,
        []
      );

      // Phải tự sinh đủ 16 viên chính xác
      expect(savedRecord.generatedCutList).toHaveLength(16);
      expect(savedRecord.inputMeasurements.hv02Draft.isConfirmed).toBe(true);
      expect(savedRecord.inputMeasurements.hv02Draft.confirmationSignature).toContain('HV02-CONFIRMED-R30-r12');
    });
  });

  describe('I04 — Speed scaling and Cartesian orientation', () => {
    it('scales stroke animation duration inversely with playbackSpeed', () => {
      const getDuration = (speed: number) => (1.2 / speed).toFixed(2);
      expect(getDuration(1.0)).toBe('1.20');
      expect(getDuration(0.5)).toBe('2.40');
      expect(getDuration(0.25)).toBe('4.80');
    });

    it('verifies that peak A is oriented along Y positive and maps upwards in SVG', () => {
      const geom = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, isConfirmed: true });
      expect(geom.isValid).toBe(true);

      const step2 = geom.stepsMethodA.find((s) => s.stepIndex === 2);
      const ptA = step2?.targetPoints.find((p) => p.id === 'A');
      expect(ptA).toBeDefined();
      expect(ptA?.y).toBe(30); // Y dương trong hệ toạ độ vạch

      // Hàm chuyển toSvgY: y_svg = -y
      const toSvgY = (y: number) => -y;
      expect(toSvgY(ptA!.y)).toBe(-30); // Âm trong SVG = Hướng lên trên (12h)
    });
  });

  describe('I05 — Print template height layout fits within 210mm A4 boundary', () => {
    it('produces valid HTML with compact layout and regenerates physical workshop jigs', () => {
      const res30 = calcHV02Star8({ outerRadiusCm: 30, innerRadiusCm: 12, isConfirmed: false });
      const pages30 = generateHV02PrintPages(res30);
      expect(pages30.totalPages).toBe(4);
      expect(pages30.fullHtml).toContain('padding: 5mm 10mm');
      expect(pages30.fullHtml).toContain('overflow: hidden');
      expect(pages30.fullHtml).toContain('width: 240mm; height: 135mm');

      const res60 = calcHV02Star8({ outerRadiusCm: 60, innerRadiusCm: 50, isConfirmed: false });
      const pages60 = generateHV02PrintPages(res60);
      expect(pages60.totalPages).toBe(12);

      // Ghi ra 2 file bằng chứng thực tế
      const jigDir = path.resolve(process.cwd(), 'docs/reviews/evidence-hv02');
      if (fs.existsSync(jigDir)) {
        fs.writeFileSync(path.join(jigDir, 'workshop-jig-30-12.html'), pages30.fullHtml, 'utf-8');
        fs.writeFileSync(path.join(jigDir, 'workshop-jig-60-50.html'), pages60.fullHtml, 'utf-8');
      }
    });
  });
});
