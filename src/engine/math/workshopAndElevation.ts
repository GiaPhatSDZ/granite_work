// src/engine/math/workshopAndElevation.ts
import type { StoneCutPiece, StoneMaterial, GeometryValidation } from '../../types/stone';

const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;

// ============================================================================
// 1. CHIA CAO ĐỘ CẦU THANG & TÍNH KHỔ CẮT ĐÁ CỔ BẬC (MẶT CẮT ĐỨNG)
// ============================================================================

export interface StairElevationParams {
  totalFloorHeightCm: number;    // Tổng chiều cao từ nền hoàn thiện dưới lên sàn hoàn thiện trên (VD: 360cm)
  stepCount: number;             // Tổng số bậc chia (VD: 21 hoặc 22 bậc)
  treadThicknessCm: number;      // Độ dày đá mặt bậc (VD: 1.8cm hoặc 2.0cm)
  riserThicknessCm: number;      // Độ dày đá cổ bậc (VD: 1.8cm)
  riserInstallMethod: 'under_tread' | 'full_height' | 'rabbet_joint'; // Cổ nằm dưới mặt bậc trên vs Cổ chạy suốt vs Ngàm âm 5mm
  stairWidthCm: number;          // Chiều rộng vế thang (VD: 90cm)
  landingStepNumber?: number;    // Vị trí bậc chiếu nghỉ (Linh hoạt: Bậc 9, 10, 11, 13, 15...)
  landingRawElevationCm?: number; // Cốt bê tông thô hiện trạng của chiếu nghỉ (đo máy laser / thủy chuẩn)
  landingFinishThickCm?: number;  // Chiều dày hoàn thiện đá chiếu nghỉ (mặc định: 3.0 cm, gồm đá 2cm + hồ 1cm)
  existingRawStepHeights?: number[]; // Mảng cao độ cốt thô đo thực tế của các bậc bên dưới
  priorStepRawElevationCm?: number; // Cốt thô của bậc ngay trước chiếu nghỉ đo thực tế (VD: 186.0 cm)
}

export interface MortarCalibrationRow {
  stepIndex: number;
  finishElevationCm: number;
  rawElevationCm: number;
  mortarThickCm: number;
  actionNote: string;
}

export interface LaserBenchmarkRow {
  stepIndex: number;
  dropFromLaserCm: number;
}

export interface TransitionRiserPlan {
  step1RiserHeightCm: number;
  typicalRiserHeightCm: number;
  landingAdjacentRiserHeightCm: number;
  method: 'under_tread' | 'full_height' | 'rabbet_joint';
  rabbetOffsetCm: number;
  note: string;
}

export interface StairElevationResult {
  finishedStepRiseCm: number;
  riserCutHeightCm: number;
  cumulativeElevationsCm: number[];
  riserPiece: StoneCutPiece;
  cutPieces: StoneCutPiece[];
  idealRiseCm: number;
  landingFinishElevationCm: number;
  discrepancyCm: number;
  mortarCalibrationTable: MortarCalibrationRow[];
  laserBenchmarkLine100Cm: LaserBenchmarkRow[];
  transitionRiserPlan: TransitionRiserPlan;
  validation: GeometryValidation;
  flight1Plan?: { riseCm: number; riserCutCm: number; count: number };
  flight2Plan?: { riseCm: number; riserCutCm: number; count: number };
}

export function calcStairElevationAndRiserSection(params: StairElevationParams): StairElevationResult {
  const {
    totalFloorHeightCm,
    stepCount,
    treadThicknessCm,
    riserThicknessCm,
    riserInstallMethod,
    stairWidthCm,
    landingStepNumber,
    landingRawElevationCm,
    landingFinishThickCm,
    existingRawStepHeights,
    priorStepRawElevationCm,
  } = params;

  const validSteps = Math.max(1, stepCount);
  const landingFinishThick = landingFinishThickCm ?? 3.0;
  const rabbetOffsetCm = riserInstallMethod === 'rabbet_joint' ? 0.5 : 0;

  // Hàm tính khổ cắt cổ bậc theo phương pháp thi công
  const calcRiserCut = (riseCm: number): number => {
    return round1(
      riserInstallMethod === 'under_tread'
        ? riseCm - treadThicknessCm
        : riserInstallMethod === 'rabbet_joint'
        ? riseCm - treadThicknessCm + 0.5
        : riseCm
    );
  };

  // Vị trí bậc chiếu nghỉ k (VD: 11)
  const targetLandingStep = landingStepNumber ?? (landingRawElevationCm !== undefined ? 11 : validSteps);
  const k = Math.min(validSteps, Math.max(1, targetLandingStep));
  const nStepsBelow = Math.max(1, k - 1);
  const nStepsAbove = Math.max(0, validSteps - k);

  const errors: string[] = [];
  const warnings: string[] = [];

  let idealRiseCm: number;
  let landingFinishElevationCm: number;
  let flight1RiseCm: number;
  let flight1RiserCut: number;
  let flight2RiseCm: number = 0;
  let flight2RiserCut: number = 0;

  if (landingRawElevationCm !== undefined) {
    // 1. Cốt hoàn thiện chiếu nghỉ đích H1 = landingRawElevationCm + landingFinishThick
    landingFinishElevationCm = round2(landingRawElevationCm + landingFinishThick);

    // Đoạn 1 (Từ nền lên chiếu nghỉ: k bậc): H1 = landingFinishElevationCm
    flight1RiseCm = round2(landingFinishElevationCm / k);
    flight1RiserCut = calcRiserCut(flight1RiseCm);

    // Đoạn 2 (Từ chiếu nghỉ lên sàn trên: validSteps - k bậc)
    if (nStepsAbove > 0) {
      const H2 = round2(totalFloorHeightCm - landingFinishElevationCm);
      flight2RiseCm = round2(H2 / nStepsAbove);
      flight2RiserCut = calcRiserCut(flight2RiseCm);
    } else {
      flight2RiseCm = flight1RiseCm;
      flight2RiserCut = flight1RiserCut;
    }
    idealRiseCm = flight1RiseCm;
  } else {
    landingFinishElevationCm = totalFloorHeightCm;
    idealRiseCm = round2(totalFloorHeightCm / validSteps);
    flight1RiseCm = idealRiseCm;
    flight1RiserCut = calcRiserCut(flight1RiseCm);
    flight2RiseCm = idealRiseCm;
    flight2RiserCut = flight1RiserCut;
  }

  const finishedStepRiseCm = idealRiseCm;
  const riserCutHeightCm = flight1RiserCut;

  // 4. Phát hiện sai số / chênh lệch hụt cốt tại bậc áp sát chiếu nghỉ
  let discrepancyCm = 0;
  const hasRawHeights = !!(existingRawStepHeights && existingRawStepHeights.length > 0);
  const priorRawHeight = priorStepRawElevationCm ?? (hasRawHeights ? existingRawStepHeights![existingRawStepHeights!.length - 1] : undefined);

  if (priorRawHeight !== undefined && landingRawElevationCm !== undefined) {
    discrepancyCm = round1(landingFinishElevationCm - (priorRawHeight + treadThicknessCm + flight1RiseCm));
  }

  const landingAdjacentRiserHeightCm = round1(
    discrepancyCm !== 0
      ? flight1RiserCut + discrepancyCm
      : flight1RiserCut
  );

  // Kiểm tra an toàn kỹ thuật (Lỗi 3)
  if (landingRawElevationCm !== undefined && nStepsAbove > 0) {
    if (Math.abs(flight1RiseCm - flight2RiseCm) > 2.5) {
      errors.push(
        `Cốt chiếu nghỉ khóa hiện tại làm cổ bậc bị lùn/chênh bước chân quá giới hạn an toàn, cần đục hạ hoặc đắp bù bê tông thô trước khi cắt đá!`
      );
    }
  }

  if (
    flight1RiserCut < 3.0 ||
    (nStepsAbove > 0 && flight2RiserCut < 3.0) ||
    (discrepancyCm !== 0 && landingAdjacentRiserHeightCm < 3.0)
  ) {
    errors.push(
      `Khổ đá cổ bậc (${Math.min(flight1RiserCut, flight2RiserCut, landingAdjacentRiserHeightCm)}cm) quá lùn (< 3.0cm), không thể thi công hoặc gây nguy cơ nứt gãy đá!`
    );
  }

  // 5. Bảng cân vữa lót khô (mortarCalibrationTable)
  const mortarCalibrationTable: MortarCalibrationRow[] = [];
  for (let i = 1; i <= k; i++) {
    const finishElevationCm = round1(i * flight1RiseCm);
    let rawElevationCm: number;
    if (i === k && landingRawElevationCm !== undefined) {
      rawElevationCm = landingRawElevationCm;
    } else if (i === nStepsBelow && priorRawHeight !== undefined) {
      rawElevationCm = priorRawHeight;
    } else if (hasRawHeights && existingRawStepHeights![i - 1] !== undefined) {
      rawElevationCm = round1(existingRawStepHeights![i - 1]);
    } else {
      rawElevationCm = round1(finishElevationCm - treadThicknessCm - 1.0);
    }

    const mortarThickCm = round1(
      finishElevationCm - rawElevationCm - (i === k ? landingFinishThick - 1.0 : treadThicknessCm)
    );

    let actionNote: string;
    if (i === k) {
      actionNote = `★ Chiếu nghỉ bậc ${i}: Cốt thô ${rawElevationCm}cm → Hoàn thiện ${finishElevationCm}cm`;
    } else if (mortarThickCm < 0.5) {
      actionNote = `⚠ Đục bớt bê tông (Dương cốt ${mortarThickCm}cm)`;
    } else if (mortarThickCm <= 2.0) {
      actionNote = `✓ Lớp hồ chuẩn (${mortarThickCm}cm)`;
    } else {
      actionNote = `⚠ Chêm vữa/gạch lót (Trũng cốt ${mortarThickCm}cm)`;
    }

    mortarCalibrationTable.push({
      stepIndex: i,
      finishElevationCm,
      rawElevationCm,
      mortarThickCm,
      actionNote,
    });
  }

  // 6. Bảng tia laser tham chiếu +1.00m
  const laserBenchmarkLine100Cm: LaserBenchmarkRow[] = [];
  for (let i = 1; i <= nStepsBelow; i++) {
    const finishElevationCm = round1(i * flight1RiseCm);
    laserBenchmarkLine100Cm.push({
      stepIndex: i,
      dropFromLaserCm: round1(100.0 - finishElevationCm),
    });
  }

  // 7. Phương án cổ chuyển tiếp (transitionRiserPlan)
  const transitionNote =
    discrepancyCm !== 0
      ? `Cổ bậc ${nStepsBelow} (áp sát chiếu nghỉ) điều chỉnh ${discrepancyCm > 0 ? '+' : ''}${discrepancyCm} cm (cắt cao ${landingAdjacentRiserHeightCm} cm) để ôm sát cốt sàn chiếu nghỉ.`
      : landingRawElevationCm !== undefined && nStepsAbove > 0
      ? `Vế 1 (${k} bậc) cổ cắt ${flight1RiserCut} cm; Vế 2 (${nStepsAbove} bậc) cổ cắt ${flight2RiserCut} cm.`
      : `Tất cả các cổ bậc cắt đồng bộ chuẩn ${flight1RiserCut} cm.`;

  const transitionRiserPlan: TransitionRiserPlan = {
    step1RiserHeightCm: flight1RiserCut,
    typicalRiserHeightCm: flight1RiserCut,
    landingAdjacentRiserHeightCm,
    method: riserInstallMethod,
    rabbetOffsetCm,
    note: transitionNote,
  };

  // 8. Cumulative elevations
  const cumulativeElevationsCm: number[] = [];
  for (let i = 1; i <= k; i++) {
    cumulativeElevationsCm.push(round1(i * flight1RiseCm));
  }
  if (landingRawElevationCm !== undefined && nStepsAbove > 0) {
    for (let j = 1; j <= nStepsAbove; j++) {
      cumulativeElevationsCm.push(round1(landingFinishElevationCm + j * flight2RiseCm));
    }
  }

  // 9. Danh sách phôi cổ bậc thực tế (BẮT BUỘC TÁCH RIÊNG THEO ĐOẠN - Lỗi 3)
  const cutPieces: StoneCutPiece[] = [];
  const hasTransitionDiff = discrepancyCm !== 0 && landingAdjacentRiserHeightCm !== flight1RiserCut;

  if (landingRawElevationCm !== undefined && nStepsAbove > 0) {
    // Vế 1 (Dưới chiếu nghỉ)
    const flight1Count = hasTransitionDiff ? Math.max(1, k - 1) : k;
    cutPieces.push({
      id: 'riser_flight_1',
      partName: `Cổ Bậc Vế 1 (Dưới chiếu nghỉ — ${flight1Count} bậc)`,
      colorRole: 'riser',
      materialLabel: 'Đá Cổ Bậc',
      thicknessMm: riserThicknessCm * 10,
      quantity: flight1Count,
      blankWidthCm: flight1RiserCut,
      blankLengthCm: stairWidthCm,
      markingInstructions: [
        `Khổ cao cổ Vế 1 = ${flight1RiserCut} cm (Cao hoàn thiện h1 = ${flight1RiseCm} cm trừ đá mặt ${treadThicknessCm} cm).`,
        `Số lượng: ${flight1Count} tấm × dài ${stairWidthCm} cm.`,
      ],
      edgeFinishing: 'Cắt thẳng phẳng cạnh trên dưới, giáp mí gối mặt bậc.',
    });

    // Cổ chuyển tiếp nếu có sai lệch
    if (hasTransitionDiff) {
      cutPieces.push({
        id: 'riser_transition_landing',
        partName: `Cổ Bậc Chuyển Tiếp Bậc ${nStepsBelow} (Áp sát chiếu nghỉ)`,
        colorRole: 'riser',
        materialLabel: 'Đá Cổ Bậc',
        thicknessMm: riserThicknessCm * 10,
        quantity: 1,
        blankWidthCm: landingAdjacentRiserHeightCm,
        blankLengthCm: stairWidthCm,
        markingInstructions: [
          `Cắt riêng 1 tấm cổ bậc ${nStepsBelow} cao = ${landingAdjacentRiserHeightCm} cm (bù sai lệch cốt thô ΔH = ${discrepancyCm}cm).`,
        ],
        edgeFinishing: 'Cắt chính xác theo cốt rà máy laser tại chân chiếu nghỉ.',
      });
    }

    // Vế 2 (Trên chiếu nghỉ)
    cutPieces.push({
      id: 'riser_flight_2',
      partName: `Cổ Bậc Vế 2 (Trên chiếu nghỉ — ${nStepsAbove} bậc)`,
      colorRole: 'riser',
      materialLabel: 'Đá Cổ Bậc',
      thicknessMm: riserThicknessCm * 10,
      quantity: nStepsAbove,
      blankWidthCm: flight2RiserCut,
      blankLengthCm: stairWidthCm,
      markingInstructions: [
        `Khổ cao cổ Vế 2 = ${flight2RiserCut} cm (Cao hoàn thiện h2 = ${flight2RiseCm} cm trừ đá mặt ${treadThicknessCm} cm).`,
        `Số lượng: ${nStepsAbove} tấm × dài ${stairWidthCm} cm.`,
      ],
      edgeFinishing: 'Cắt thẳng phẳng cạnh trên dưới, giáp mí gối mặt bậc.',
    });
  } else {
    // Không khóa chiếu nghỉ hoặc thang 1 vế đồng bộ
    cutPieces.push({
      id: 'riser_standard_vertical',
      partName: `Phôi Đá Cổ Bậc Đứng (${validSteps} bậc đồng bộ)`,
      colorRole: 'riser',
      materialLabel: 'Đá Cổ Bậc',
      thicknessMm: riserThicknessCm * 10,
      quantity: validSteps,
      blankWidthCm: flight1RiserCut,
      blankLengthCm: stairWidthCm,
      markingInstructions: [
        `Mỗi bậc cao hoàn thiện = ${flight1RiseCm} cm (Tổng cao ${totalFloorHeightCm} cm ÷ ${validSteps} bậc).`,
        `Chiều cao cắt đá cổ bậc = ${flight1RiserCut} cm (đã trừ đá mặt ${treadThicknessCm} cm).`,
      ],
      edgeFinishing: 'Cắt thẳng phẳng cạnh trên dưới, giáp mí gối mặt bậc.',
    });
  }

  const riserPiece = cutPieces[0];

  return {
    finishedStepRiseCm,
    riserCutHeightCm,
    cumulativeElevationsCm,
    riserPiece,
    cutPieces,
    idealRiseCm,
    landingFinishElevationCm,
    discrepancyCm,
    mortarCalibrationTable,
    laserBenchmarkLine100Cm,
    transitionRiserPlan,
    validation: {
      isValid: errors.length === 0,
      errors,
      warnings,
    },
    flight1Plan: { riseCm: flight1RiseCm, riserCutCm: flight1RiserCut, count: k },
    flight2Plan: nStepsAbove > 0 ? { riseCm: flight2RiseCm, riserCutCm: flight2RiserCut, count: nStepsAbove } : undefined,
  };
}

// ============================================================================
// 2. LAVABO ĐÁ NGUYÊN KHỐI (TÍNH ĐỘ DỐC THOÁT NƯỚC & LÍP MÒI 45 ĐỘ)
// ============================================================================

export function calcMonolithicLavabo(params: {
  outerLengthCm: number;   // Dài phủ bì bàn Lavabo (VD: 80cm)
  outerWidthCm: number;    // Sâu phủ bì bàn Lavabo (VD: 50cm)
  apronHeightCm: number;   // Cao lợi trước líp mòi 45° (VD: 15cm)
  basinLengthCm: number;   // Dài lòng chậu âm (VD: 50cm)
  basinWidthCm: number;    // Rộng lòng chậu âm (VD: 35cm)
  drainSlopeDropCm: number;// Độ chênh dốc đáy thoát nước (VD: 8cm -> 12cm)
}) {
  const {
    outerLengthCm,
    outerWidthCm,
    apronHeightCm,
    basinLengthCm,
    basinWidthCm,
    drainSlopeDropCm,
  } = params;

  // Chiều dài thực tế của tấm đá đáy chậu đặt nghiêng theo định lý Pythagoras
  const slopedBottomLengthCm = round1(
    Math.hypot(basinLengthCm, drainSlopeDropCm)
  );
  const slopeAngleDeg = round1(
    (Math.atan2(drainSlopeDropCm, basinLengthCm) * 180) / Math.PI
  );

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'lavabo_sloped_bottom',
      partName: 'Tấm Đáy Dốc Thoát Nước Lavabo (Giấu khe thoát nước)',
      colorRole: 'primary_light',
      quantity: 1,
      blankWidthCm: round1(basinWidthCm - 0.2), // Trừ 2mm khe keo hai bên thành
      blankLengthCm: round1(slopedBottomLengthCm - 1.2), // Trừ 1.2cm tạo khe thoát nước ẩn cuối chậu
      markingInstructions: [
        `Lòng chậu dài ngang ${basinLengthCm} cm nhưng đặt nghiêng dốc xuống ${drainSlopeDropCm} cm (góc dốc ${slopeAngleDeg}°).`,
        `Chiều dài nghiêng toàn phần = ${slopedBottomLengthCm} cm → Cắt hụt lại 1.2 cm ở cuối để tạo khe thoát nước giấu kín (thực cắt dài ${round1(slopedBottomLengthCm - 1.2)} cm).`,
      ],
      edgeFinishing: 'Líp mòi cạnh trước khớp vào mép dưới thành trong; mài bóng cạnh khe thoát nước.',
    },
    {
      id: 'lavabo_front_apron',
      partName: 'Tấm Lợi Trước Lavabo (Líp mòi 45° liền vân)',
      colorRole: 'primary_light',
      quantity: 1,
      blankWidthCm: apronHeightCm,
      blankLengthCm: outerLengthCm,
      markingInstructions: [
        `Xẻ liền kề với tấm mặt trên cùng 1 Slab để nối vân đổ thác.`,
        `Cắt vát mòi 45.5° - 46° dọc cạnh dài ${outerLengthCm} cm, chừa lợi 1.5 mm chống mẻ dăm.`,
      ],
      edgeFinishing: 'Líp mòi 45° đỉnh trên và 2 bên hông.',
    },
  ];

  return {
    slopedBottomLengthCm,
    slopeAngleDeg,
    frontBackRimSumCm: round1(outerWidthCm - basinWidthCm),
    cutPieces,
  };
}

// ============================================================================
// 3. KHOÉT LỖ BẾP TỪ / CHẬU RỬA CHỐNG NỨT ĐÁ NUNG KẾT & GRANITE
// ============================================================================

export function checkKitchenCutoutSafety(params: {
  countertopDepthCm: number; // Chiều sâu mặt đá bếp (VD: 60 - 61cm)
  cutoutWidthCm: number;     // Chiều rộng lỗ khoét trước-sau (VD: 46 - 49cm)
  cutoutLengthCm: number;    // Chiều dài lỗ khoét trái-phải (VD: 70 - 78cm)
  material: StoneMaterial;
}) {
  const { countertopDepthCm, cutoutWidthCm, cutoutLengthCm, material } = params;
  const remainingRailTotalCm = round1(countertopDepthCm - cutoutWidthCm);
  const eachRailWidthCm = round1(remainingRailTotalCm / 2);

  const isSintered = material === 'sintered_12mm';
  const minSafeRailCm = isSintered ? 6.0 : 5.5;
  const minDistanceToSeamCm = isSintered ? 15.0 : 10.0;
  const pilotDrillDiameterMm = isSintered ? 'Φ16 mm – Φ20 mm' : 'Φ10 mm – Φ12 mm';

  const isSafe = eachRailWidthCm >= minSafeRailCm;

  return {
    eachRailWidthCm,
    frontRimCm: eachRailWidthCm,
    backRimCm: eachRailWidthCm,
    minSafeRailCm,
    minDistanceToSeamCm,
    pilotDrillDiameterMm,
    isSafe,
    safetyChecklist: [
      `Đố đá còn lại phía trước & phía sau: Mỗi bên ~${eachRailWidthCm} cm (Yêu cầu tối thiểu ≥ ${minSafeRailCm} cm).`,
      `Bắt buộc khoan mồi 4 góc bằng mũi khoan rút lõi kim cương ${pilotDrillDiameterMm} trước khi hạ lưỡi cắt thẳng (${cutoutLengthCm} × ${cutoutWidthCm} cm).`,
      isSintered
        ? 'Đá Nung Kết: Tuyệt đối không cắt lẹm chữ thập "+" qua lỗ khoan góc; bo nhẵn cạnh khoét bằng lá số #100-#200 và dán băng keo nhôm cách nhiệt quanh thành lỗ bếp từ!'
        : 'Nếu đố đá mỏng dưới 5.5 cm, bắt buộc xẻ rãnh mặt lưng âm thanh sắt gân/lập là inox + keo Epoxy AB.',
    ],
  };
}

// ============================================================================
// 4. CÔNG THỨC PHA MÀU KEO TEENIAX / LAODA / EPOXY CHO 8 DÒNG ĐÁ PHỔ BIẾN
// ============================================================================

export interface StoneGlueRecipe {
  id: string;
  stoneName: string;
  baseGlue: string;
  colorRatio: string;
  masterTip: string;
}

export const STONE_GLUE_RECIPES: StoneGlueRecipe[] = [
  {
    id: 'super_white',
    stoneName: '1. Trắng Sứ Ý / Trắng Tuyết Nung Kết (Super White)',
    baseGlue: '100% Keo Trắng Sứ (White)',
    colorRatio: '100% Trắng Sứ (Không pha thêm màu)',
    masterTip: 'Bắt buộc dùng đóng rắn màu trắng/trong suốt đúng tỉ lệ 2% để không bị ố vàng hoặc ngả hồng.',
  },
  {
    id: 'volakas_carrara',
    stoneName: '2. Trắng Vân Mây / Carrara / Volakas',
    baseGlue: '90% Keo Trắng Sứ + 10% Keo Trong',
    colorRatio: '97% Trắng + 2% Đen (1 đầu tăm) + 1% Vàng',
    masterTip: 'Chấm 1 đầu tăm Đen + Vàng khử sạch ánh xanh lạnh của keo trắng, tạo tông trắng ngà tự nhiên.',
  },
  {
    id: 'black_galaxy_india',
    stoneName: '3. Đen Kim Sa / Đen Ấn Độ / Đen Tia Chớp',
    baseGlue: '100% Keo Trong Suốt (Clear) — Cấm dùng keo trắng!',
    colorRatio: '90% Màu Đen + 7% Xanh Dương (hoặc Đỏ) + 3% Bột đá đen',
    masterTip: 'Nếu lấy keo Trắng pha Đen sẽ chỉ ra màu Xám chì! Phải dùng Keo Trong pha Đen + chút Xanh Dương mới ra đen tuyền.',
  },
  {
    id: 'pietra_grey',
    stoneName: '4. Đá Nung Kết Xám Khói / Pietra Grey / Armani',
    baseGlue: '70% Keo Trắng + 30% Keo Trong',
    colorRatio: '75% Trắng + 18% Đen + 7% Nâu (Đỏ + Vàng)',
    masterTip: 'Xám tự nhiên luôn có ánh nâu ấm. Chấm thêm chút Nâu giúp tiệp màu đá nung kết ngay lập tức.',
  },
  {
    id: 'royal_gold_marfil',
    stoneName: '5. Vàng Hoàng Gia / Kem Marfil / Vàng Ai Cập',
    baseGlue: '85% Keo Trắng Sứ + 15% Keo Trong',
    colorRatio: '82% Trắng + 14% Vàng Nghệ + 3% Đỏ + 1% Đen',
    masterTip: 'Chấm 1 đầu tăm Đỏ + Đen để hạ độ chói của màu vàng tươi thành màu vàng kem ấm.',
  },
  {
    id: 'emperador_brown',
    stoneName: '6. Nâu Tây Ban Nha / Nâu Anh Quốc',
    baseGlue: '60% Keo Trong + 40% Keo Trắng',
    colorRatio: '50% Vàng + 30% Đỏ + 20% Đen',
    masterTip: 'Muốn nghiêng sang Nâu Đỏ (Nâu Anh Quốc) thì tăng Đỏ; muốn Nâu Socola đậm thì tăng Đen.',
  },
  {
    id: 'ruby_red',
    stoneName: '7. Đỏ Ấn Độ / Đỏ Ruby Bình Định',
    baseGlue: '80% Keo Trong Suốt + 20% Keo Trắng',
    colorRatio: '65% Đỏ + 25% Đen + 10% Vàng',
    masterTip: 'Pha trên nền Keo Trong để giữ độ sâu của hạt hồng ngọc, dùng màu Đen hạ độ tươi xuống tông đỏ bầm.',
  },
  {
    id: 'matte_sintered',
    stoneName: '8. Đá Nung Kết Mặt Mờ (Matte / Satin Finish)',
    baseGlue: '75% Keo Trong + 25% Bột Đá Chính Chủ (mài từ lưng đá)',
    colorRatio: 'Pha màu theo tông đá + 25% Bột đá mịn đã rây sạch',
    masterTip: 'Gọt phẳng bằng lưỡi dao rọc giấy ở phút thứ 3-5 (khi keo dẻo như cục tẩy); chỉ đánh bóng tới lá số #400-#800 để giữ độ mờ Matte.',
  },
];
