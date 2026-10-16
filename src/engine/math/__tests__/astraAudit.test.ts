// src/engine/math/__tests__/astraAudit.test.ts
import { describe, it, expect } from 'vitest';
import {
  calcTamCapSteps,
  calcLandingWithCore,
  intersectTwoCircles,
  calcCurvedStairTread6Params,
  calcCircularTamCap,
} from '../stoneGeometry';
import { calcStairElevationAndRiserSection } from '../workshopAndElevation';
import { optimizeSlabLayout, STANDARD_SLAB_PRESETS } from '../slabNesting';
import type { StoneCutPiece } from '../../../types/stone';

describe('BẢN VÁ CẤP ĐỘ XƯỞNG - KIỂM THỬ 7 CA KIỂM ĐỊNH ASTRA (17/10/2026)', () => {
  // CA 1: Tam cấp đầu vào không hợp lệ (stepCount = 0 hoặc <= 0)
  it('Ca 1: Tam cấp chặn dữ liệu vô lý khi stepCount = 0 hoặc rawRun <= 0', () => {
    const resInvalidStep = calcTamCapSteps({
      rawRunCm: 56,
      stepCount: 0,
      mortarOffsetCm: 0.8,
      stoneThickCm: 2.0,
      nosingCm: 2.0,
      overlapCm: 0.5,
      lengthL3Cm: 200,
      miterCorners: 2,
    });
    expect(resInvalidStep.validation?.isValid).toBe(false);
    expect(resInvalidStep.cutPieces.length).toBe(0);
    expect(resInvalidStep.validation?.errors.length).toBeGreaterThan(0);

    const resInvalidRun = calcTamCapSteps({
      rawRunCm: -10,
      stepCount: 2,
      mortarOffsetCm: 0.8,
      stoneThickCm: 2.0,
      nosingCm: 2.0,
      overlapCm: 0.5,
      lengthL3Cm: 200,
      miterCorners: 2,
    });
    expect(resInvalidRun.validation?.isValid).toBe(false);
    expect(resInvalidRun.cutPieces.length).toBe(0);
  });

  // CA 2: Chiếu nghỉ 90x90, viền 60cm (2 * Viền >= Min(L, W) - 4)
  it('Ca 2: Chiếu nghỉ 90x90, viền 60cm vượt quá giới hạn khung nhân', () => {
    const res = calcLandingWithCore({
      landingLengthCm: 90,
      landingWidthCm: 90,
      borderWidthCm: 60,
      nosingCm: 2.0,
      overlapCm: 2.0,
      stepMode: 2,
    });
    expect(res.validation?.isValid).toBe(false);
    expect(res.cutPieces.length).toBe(0);
    expect(res.validation?.errors[0]).toContain('Bản rộng viền quá lớn');
  });

  // CA 3: Bậc lượn vi phạm bất đẳng thức tam giác (AB=100, AD=10, BD=5)
  it('Ca 3: intersectTwoCircles và bậc lượn chặn bất đẳng thức tam giác khi AD + BD < AB', () => {
    // AB = 100, AD = 10, BD = 5 -> AD + BD = 15 < 100
    const pt = intersectTwoCircles({ x: 0, y: 0 }, 10, { x: 100, y: 0 }, 5);
    expect(pt).toBeNull();

    const treadRes = calcCurvedStairTread6Params({
      lenFrontAB: 100,
      lenBackCD: 96,
      innerSmallAC: 15,
      outerBigBD: 5,
      diagAD: 10,
      camberFCm: 2.5,
      nosingCm: 2.0,
      overlapCm: 2.0,
    });
    expect(treadRes.isValid).toBe(false);
    expect(treadRes.validation.isValid).toBe(false);
    expect(treadRes.validation.errors.some((e) => e.includes('tam giác') || e.includes('hình học'))).toBe(true);
  });

  // CA 4: Tọa độ giải tích giao điểm đường chéo chiếu nghỉ L=120, W=90, V=12
  it('Ca 4: Tọa độ chính xác giao điểm đường chéo chiếu nghỉ 120x90, viền 12cm', () => {
    const res = calcLandingWithCore({
      landingLengthCm: 120,
      landingWidthCm: 90,
      borderWidthCm: 12,
      nosingCm: 2.0,
      overlapCm: 2.0,
      stepMode: 2,
    });
    expect(res.validation?.isValid).toBe(true);
    // Phương trình y = (90/120)x = 0.75x
    // Tại y = 12 -> x1 = 16. P1 = (16, 12)
    // Tại y = 90 - 12 = 78 -> x2 = 120 - 16 = 104. P2 = (104, 78)
    expect(res.intersectionPoints.x1).toBe(16);
    expect(res.intersectionPoints.y1).toBe(12);
    expect(res.intersectionPoints.x2).toBe(104);
    expect(res.intersectionPoints.y2).toBe(78);

    // Kích thước phôi nhân: (120 - 24) = 96cm, (90 - 24) = 66cm
    expect(res.visibleCore.lengthCm).toBe(96);
    expect(res.visibleCore.widthCm).toBe(66);

    // Tọa độ địa phương chấm thước trên phôi nhân:
    // p1_local = (16 - 12, 12 - 12) = (4, 0)
    // p2_local = (104 - 12, 78 - 12) = (92, 66)
    const corePiece = res.cutPieces.find((p) => p.id === 'core_2steps');
    expect(corePiece).toBeDefined();
    const instructionsStr = corePiece!.markingInstructions.join(' ');
    expect(instructionsStr).toContain('P1_local = (4, 0)');
    expect(instructionsStr).toContain('P2_local = (92, 66)');
  });

  // CA 5: Bao hình giải tích tam cấp tròn sweep 180° (thay thế công thức cũ C² / 8R)
  it('Ca 5: Bao hình chính xác tam cấp tròn sweep 180° đạt 133.0cm thay vì 97cm', () => {
    const res = calcCircularTamCap({
      rawRadiusR3Cm: 100,
      stepRunCm: 28,
      mortarOffsetCm: 3.0,
      nosingCm: 2.0,
      overlapCm: 0.5,
      sweepAngleDeg: 180,
      segmentsPerStep: 1, // 1 múi mở trọn 180°
    });
    expect(res.validation?.isValid).toBe(true);

    // R3 = 100 + 3 = 103, R2 = 131, R1 = 159
    // Bậc 2: rIn = 103 - 0.5 = 102.5; rOut = 131 + 2 = 133.0
    // thetaRad / 2 = 90° -> cos(90°) = 0
    // blankWidthCm = rOut - rIn * cos(90°) = 133.0 - 0 = 133.0cm
    const step2Piece = res.cutPieces.find((p) => p.id === 'arc_Mặt bậc 2 (Giữa)');
    expect(step2Piece).toBeDefined();
    expect(step2Piece!.blankWidthCm).toBe(133.0);
    // Camber h = rIn * (1 - cos(90°)) = 102.5cm
    expect(res.validation?.warnings.length).toBeGreaterThan(0);
    expect(res.validation?.warnings[0]).toContain('quá lớn');
  });

  // CA 6: Phân tách slab riêng biệt theo màu đá và độ dày
  it('Ca 6: optimizeSlabLayout tách riêng biệt nhóm màu đá, không xếp chung slab', () => {
    const pieceDark: StoneCutPiece = {
      id: 'p_dark_1',
      partName: 'Nhân đen chiếu nghỉ',
      colorRole: 'core_dark',
      materialLabel: 'Đá Đen Kim Sa',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm: 50,
      blankLengthCm: 80,
      markingInstructions: [],
      edgeFinishing: '',
    };

    const pieceLight: StoneCutPiece = {
      id: 'p_light_1',
      partName: 'Viền sáng chiếu nghỉ',
      colorRole: 'primary_light',
      materialLabel: 'Đá Trắng Hy Lạp',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm: 20,
      blankLengthCm: 100,
      markingInstructions: [],
      edgeFinishing: '',
    };

    const slabSpec = STANDARD_SLAB_PRESETS[0]; // Granite 280x60
    const result = optimizeSlabLayout([pieceDark, pieceLight], slabSpec);

    expect(result.slabs.length).toBe(2);
    expect(result.slabs[0].materialGroupLabel).toBe('Đá Đen Kim Sa');
    expect(result.slabs[1].materialGroupLabel).toBe('Đá Trắng Hy Lạp');

    // Kiểm tra không có slab nào chứa cả hai loại chi tiết
    for (const slab of result.slabs) {
      const roles = new Set(slab.placedPieces.map((p) => p.piece.colorRole));
      expect(roles.size).toBe(1);
    }
  });

  // CA 7: Cầu thang 21 bậc Y=340cm, khóa cốt chiếu nghỉ bậc 11 ở H1=193cm
  it('Ca 7: Cầu thang khóa cốt chiếu nghỉ báo lỗi an toàn khi |h1 - h2| > 2.5cm và tách cổ bậc 2 vế', () => {
    const res = calcStairElevationAndRiserSection({
      totalFloorHeightCm: 340,
      stepCount: 21,
      treadThicknessCm: 2.0,
      riserThicknessCm: 1.8,
      riserInstallMethod: 'under_tread',
      stairWidthCm: 90,
      landingStepNumber: 11,
      landingRawElevationCm: 190.0, // Finish H1 = 190 + 3 = 193cm
      landingFinishThickCm: 3.0,
      priorStepRawElevationCm: 186.0,
    });

    // h1 = 193 / 11 = 17.55cm
    // h2 = (340 - 193) / 10 = 14.70cm
    // |h1 - h2| = 2.85cm > 2.5cm -> Phải báo lỗi
    expect(res.validation.isValid).toBe(false);
    expect(res.validation.errors.some((e) => e.includes('giới hạn an toàn'))).toBe(true);

    // Kiểm tra kế hoạch 2 vế độc lập
    expect(res.flight1Plan).toBeDefined();
    expect(res.flight2Plan).toBeDefined();
    expect(res.flight1Plan!.riseCm).toBeCloseTo(17.55, 1);
    expect(res.flight2Plan!.riseCm).toBeCloseTo(14.7, 1);

    // Cắt cổ bậc vế 1 = 17.55 - 2.0 = 15.55 -> làm tròn 15.6cm
    // Cắt cổ bậc vế 2 = 14.70 - 2.0 = 12.70 -> làm tròn 12.7cm
    expect(res.flight1Plan!.riserCutCm).toBe(15.6);
    expect(res.flight2Plan!.riserCutCm).toBe(12.7);

    // cutPieces phải tách riêng Vế 1, Vế 2 và Cổ bậc áp sát chiếu nghỉ
    const v1Piece = res.cutPieces.find((p) => p.id === 'riser_flight_1');
    const v2Piece = res.cutPieces.find((p) => p.id === 'riser_flight_2');
    const transPiece = res.cutPieces.find((p) => p.id === 'riser_transition_landing');

    expect(v1Piece).toBeDefined();
    expect(v2Piece).toBeDefined();
    expect(transPiece).toBeDefined();
  });
});
