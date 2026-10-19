import type {
  Point2D,
  StoneCutPiece,
  LandingWithCoreParams,
  LandingWithCoreResult,
  TamCapStepsParams,
  TamCapStepsResult,
  TamCapElevationBenchmark,
  CircularTamCapParams,
  CircularTamCapResult,
  GeometryValidation,
} from '../../types/stone';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;
const round4 = (n: number): number => Math.round(n * 10000) / 10000;

export * from './stepDivision';

// ============================================================================
// 1. NHÂN HÌNH HỌC PHẲNG 2D GỐC (ĐẨY SONG SONG, BẮT GIAO ĐIỂM, KHÓA ĐƯỜNG CHÉO)
// ============================================================================

/**
 * Đẩy song song một đường thẳng (p1 -> p2) ra một khoảng `distanceCm` vuông góc 90 độ.
 * Dùng để tạo đường cắt Lơi mũi (+2cm) và đường cắt Gối cổ (+2cm) trên mọi cạnh xéo.
 */
export function offsetParallelLine(
  p1: Point2D,
  p2: Point2D,
  distanceCm: number
): [Point2D, Point2D] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  // Vector pháp tuyến đơn vị (vuông góc 90 độ)
  const nx = -dy / len;
  const ny = dx / len;
  return [
    { x: round2(p1.x + nx * distanceCm), y: round2(p1.y + ny * distanceCm) },
    { x: round2(p2.x + nx * distanceCm), y: round2(p2.y + ny * distanceCm) },
  ];
}

/**
 * Bắt Giao Điểm của 2 đường thẳng (a1-a2) và (b1-b2).
 * Quy tắc thợ đá: Hai đường thẳng cắt nhau ở đâu, chấm mực cắt đá ở đó!
 */
export function intersectTwoLines(
  a1: Point2D,
  a2: Point2D,
  b1: Point2D,
  b2: Point2D
): Point2D | null {
  const d = (a1.x - a2.x) * (b1.y - b2.y) - (a1.y - a2.y) * (b1.x - b2.x);
  if (Math.abs(d) < 1e-6) return null; // Hai đường song song
  const t = ((a1.x - b1.x) * (b1.y - b2.y) - (a1.y - b1.y) * (b1.x - b2.x)) / d;
  return {
    x: round2(a1.x + t * (a2.x - a1.x)),
    y: round2(a1.y + t * (a2.y - a1.y)),
  };
}

/**
 * Tìm giao điểm của 2 đường tròn (Dùng để khóa góc tứ giác bậc thang lượn bằng đường chéo).
 * Kiểm tra nghiêm ngặt bất đẳng thức tam giác: nếu d <= 0, r <= 0, d >= r1 + r2 hoặc d <= |r1 - r2|, trả về null.
 */
export function intersectTwoCircles(
  c1: Point2D,
  r1: number,
  c2: Point2D,
  r2: number,
  pickUpper = true
): Point2D | null {
  const dx = c2.x - c1.x;
  const dy = c2.y - c1.y;
  const d = Math.hypot(dx, dy);

  // Bất đẳng thức tam giác & điều kiện hình học
  if (d <= 0 || r1 <= 0 || r2 <= 0 || d >= r1 + r2 || d <= Math.abs(r1 - r2)) {
    return null;
  }

  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hSquare = r1 * r1 - a * a;
  if (hSquare < 0) return null;
  const h = Math.sqrt(hSquare);
  const xm = c1.x + (a * dx) / d;
  const ym = c1.y + (a * dy) / d;
  const sign = pickUpper ? 1 : -1;
  return {
    x: round2(xm - (sign * h * dy) / d),
    y: round2(ym + (sign * h * dx) / d),
  };
}

// ============================================================================
// 2. PHÂN HỆ TAM CẤP THẲNG (MÒI 45°) & LƠI XÒE QUẠT CÁNH CUNG (CHUẨN MỐC CỐT 0.00)
// ============================================================================

export function calcTamCapSteps(params: TamCapStepsParams): TamCapStepsResult {
  const {
    rawRunCm,
    stepCount,
    lengthL3Cm,
    miterCorners,
    nosingCm = 2.0,
    overlapCm = 0.5,
    stoneThickCm = 2.0,
    mortarThickCm = 0.8,
    datumElevationCm = 0.00,
    shapeType = 'straight',
    flareOffsetCm = 0,
    stepRiseCm,
    totalHeightCm,
  } = params;

  // Kiểm tra tính hợp lệ dữ liệu đầu vào (Lỗi 5)
  if (!Number.isFinite(rawRunCm) || rawRunCm <= 0 || !Number.isInteger(stepCount) || stepCount < 1) {
    return {
      stepRunCm: 0,
      cutWidthCm: 0,
      diagonalMortarCm: 0,
      diagonalCutLineCm: 0,
      stringMarksCm: [],
      brickMarksCm: [],
      diagonal45MarksCm: [],
      cutPieces: [],
      datumElevationCm: datumElevationCm ?? 0,
      stoneThickCm: stoneThickCm ?? 2.0,
      mortarThickCm: mortarThickCm ?? 0.8,
      shapeType: shapeType ?? 'straight',
      flareOffsetCm: 0,
      elevationBenchmarks: [],
      validation: {
        isValid: false,
        errors: ['Số bậc phải là số nguyên >= 1 và chiều dài phải > 0'],
        warnings: [],
      },
    };
  }

  // Cố định đá 2.0cm, hồ dầu 0.5 - 1.0cm (mặc định 0.8cm)
  const stoneThick = stoneThickCm;
  const clampedMortarThick = round2(Math.max(0.5, Math.min(1.0, mortarThickCm)));
  const mortarOffset = params.mortarOffsetCm ?? round2(stoneThick + clampedMortarThick);

  // Giữ số đo chính xác unrounded xuyên suốt quy trình tính toán (F01-01-R2)
  const stepRunCm = rawRunCm / stepCount;
  const cutWidthCm = stepRunCm + nosingCm + overlapCm;

  // Mốc kéo thước từ dây căng Cổ 3 (Mốc 0) vs từ Gạch thô Cổ 3 (+mortarOffset)
  const stringMarksCm: number[] = [];
  const brickMarksCm: number[] = [];
  const diagonal45MarksCm: number[] = [];

  for (let i = 0; i <= stepCount; i++) {
    const sMark = i === stepCount ? rawRunCm : i * stepRunCm;
    stringMarksCm.push(sMark);
    brickMarksCm.push(mortarOffset + sMark);
    diagonal45MarksCm.push(sMark * Math.SQRT2);
  }

  // Bảng cao độ thi công từ Mốc Cốt 0.00 (Mặt sân / nền hoàn thiện)
  const rise = stepRiseCm ?? (totalHeightCm ? round2(totalHeightCm / (stepCount + 1)) : 15.0);
  const elevationBenchmarks: TamCapElevationBenchmark[] = [];
  for (let i = 1; i <= stepCount + 1; i++) {
    const finishElevationCm = round1(datumElevationCm + i * rise);
    const rawBrickElevationCm = round1(finishElevationCm - (stoneThick + clampedMortarThick));
    const dropFromBenchmark100Cm = round1(datumElevationCm + 100 - finishElevationCm);
    elevationBenchmarks.push({
      stepIndex: i,
      finishElevationCm,
      rawBrickElevationCm,
      dropFromBenchmark100Cm,
    });
  }

  // Tạo danh sách phôi đá cắt cho từng bậc
  const cutPieces: StoneCutPiece[] = [];
  const k = miterCorners;
  const effectiveFlareOffset = shapeType === 'flared' ? (flareOffsetCm || 20) : 0;
  const flareAngleRad = rawRunCm > 0 ? Math.atan(effectiveFlareOffset / rawRunCm) : 0;
  const flareAngleDeg = round1(flareAngleRad * RAD_TO_DEG);

  if (shapeType === 'flared') {
    // Dạng Tam Cấp Lơi / Xòe Quạt Cánh Cung 2 Bên
    for (let step = stepCount; step >= 1; step--) {
      const downIndex = stepCount - step; // step = stepCount (trên): downIndex = 0; step = 1 (dưới): downIndex = stepCount - 1
      const backDistFromL3 = downIndex * stepRunCm;
      const frontDistFromL3 = (downIndex + 1) * stepRunCm;

      // Độ xòe mỗi bên tại cạnh gối sau và cạnh mũi trước
      const flareBackSide = round1(backDistFromL3 * (effectiveFlareOffset / rawRunCm));
      const flareFrontSide = round1(frontDistFromL3 * (effectiveFlareOffset / rawRunCm) + nosingCm * Math.tan(flareAngleRad));

      const innerBackLen = round1(lengthL3Cm + 2 * flareBackSide);
      const outerNosingLen = round1(lengthL3Cm + 2 * flareFrontSide);
      const sideTaperCm = round1((outerNosingLen - innerBackLen) / 2);

      cutPieces.push({
        id: `tread_flared_${step}`,
        partName: `Mặt bậc ${step} (Dạng lơi xòe quạt)`,
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: cutWidthCm,
        blankLengthCm: outerNosingLen,
        markingInstructions: [
          `Cắt phôi chữ nhật tối thiểu: Dài ${outerNosingLen} cm × Rộng ${cutWidthCm} cm.`,
          `Bậc lơi hình thang cân: Cạnh mũi trước = ${outerNosingLen} cm, Cạnh gối sau = ${innerBackLen} cm (Góc vát lơi ${flareAngleDeg}°).`,
          `Từ 2 mép biên ngoài của phôi, đo thụt vào trên cạnh lưng trong đúng ${sideTaperCm} cm, rồi vạch mực nối chéo ra 2 góc mũi trước để cắt vát lơi hai bên!`,
        ],
        edgeFinishing: `Lơi mũi bo bóng dọc cạnh dài trước (${outerNosingLen}cm) và vát chéo 2 đầu lơi (${flareAngleDeg}°).`,
        polygon2D: [
          { x: sideTaperCm, y: 0 },
          { x: round1(sideTaperCm + innerBackLen), y: 0 },
          { x: outerNosingLen, y: cutWidthCm },
          { x: 0, y: cutWidthCm },
        ],
      });
    }
  } else {
    // Dạng Thẳng / Chữ L (1 đầu xéo 45°) / Chữ U (2 đầu xéo 45°)
    for (let step = stepCount; step >= 1; step--) {
      const downIndex = stepCount - step; // Bậc 2 -> downIndex = 0; Bậc 1 -> downIndex = 1
      const riserBelowLen = round1(lengthL3Cm + k * ((downIndex + 1) * stepRunCm));
      const outerNosingLen = round1(riserBelowLen + k * nosingCm);
      const innerBackLen = round1(outerNosingLen - k * cutWidthCm);

      cutPieces.push({
        id: `tread_${step}`,
        partName: `Mặt bậc ${step}`,
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: cutWidthCm,
        blankLengthCm: outerNosingLen,
        markingInstructions: k > 0
          ? [
              `Cắt phôi dài đúng bằng cạnh mũi ngoài = ${outerNosingLen} cm, khổ rộng R = ${cutWidthCm} cm.`,
              `Tại ${k} đầu xéo: Từ góc mũi ngoài đo thụt vào cạnh lưng trong đúng bằng khổ đá R = ${cutWidthCm} cm (cạnh lưng còn ${innerBackLen} cm), nối chéo ra mũi cắt là chuẩn 45°!`,
            ]
          : [`Cắt thẳng hình chữ nhật: Dài ${outerNosingLen} cm × Rộng ${cutWidthCm} cm.`],
        edgeFinishing: `Lơi mũi dọc cạnh dài (${outerNosingLen}cm) và ${k} đầu xéo.`,
      });
    }
  }

  return {
    stepRunCm,
    cutWidthCm,
    diagonalMortarCm: round2(mortarOffset * Math.SQRT2),
    diagonalCutLineCm: round1(cutWidthCm * Math.SQRT2),
    stringMarksCm,
    brickMarksCm,
    diagonal45MarksCm,
    cutPieces,
    datumElevationCm,
    stoneThickCm: stoneThick,
    mortarThickCm: clampedMortarThick,
    shapeType,
    flareOffsetCm: effectiveFlareOffset,
    flareAngleDeg,
    elevationBenchmarks,
    validation: {
      isValid: true,
      errors: [],
      warnings: [],
    },
  };
}

// ============================================================================
// 3. PHÂN HỆ TAM CẤP TRÒN & CÁNH CUNG (QUAY COMPA + ĐỘ VỒNG BỤNG CUNG h = C² / 8R)
// ============================================================================

export function calcCircularTamCap(params: CircularTamCapParams): CircularTamCapResult {
  const { rawRadiusR3Cm, stepRunCm, mortarOffsetCm, nosingCm, overlapCm, sweepAngleDeg, segmentsPerStep } = params;

  // Kiểm tra dữ liệu đầu vào (Lỗi 5)
  if (rawRadiusR3Cm <= 0 || stepRunCm <= 0 || sweepAngleDeg <= 0 || !Number.isInteger(segmentsPerStep) || segmentsPerStep < 1) {
    return {
      compassRadiiCm: { R3: 0, R2: 0, R1: 0 },
      camberHCm: 0,
      cutPieces: [],
      validation: {
        isValid: false,
        errors: ['Bán kính R3, khoảng chia bậc và góc mở phải > 0, số múi chia phải là số nguyên >= 1'],
        warnings: [],
      },
    };
  }

  const R3 = round1(rawRadiusR3Cm + mortarOffsetCm);
  const R2 = round1(R3 + stepRunCm);
  const R1 = round1(R2 + stepRunCm);

  const segmentAngleDeg = sweepAngleDeg / segmentsPerStep;
  const thetaRad = segmentAngleDeg * DEG_TO_RAD;

  const warnings: string[] = [];
  if (segmentAngleDeg > 120) {
    warnings.push(
      `Góc mở 1 múi (${round1(segmentAngleDeg)}°) quá lớn, nên chia tối thiểu ${Math.ceil(sweepAngleDeg / 90)} tấm để không vượt khổ đá!`
    );
  }

  const calcSegmentBlank = (stepLabel: string, rUpperRiser: number, rLowerRiser: number): StoneCutPiece => {
    const rIn = rUpperRiser - overlapCm;
    const rOut = rLowerRiser + nosingCm;
    const chordLengthCm = round1(2 * rOut * Math.sin(thetaRad / 2));

    // Bỏ hoàn toàn xấp xỉ C^2 / 8R (Lỗi 7), tính chính xác theo hình học giải tích:
    // camberHCm = rIn * (1 - cos(thetaRad / 2))
    // blankWidthCm = rOut - rIn * cos(thetaRad / 2)
    const cosHalfTheta = Math.cos(thetaRad / 2);
    const camberHCm = round1(rIn * (1 - cosHalfTheta));
    const blankWidthCm = round1(rOut - rIn * cosHalfTheta);
    const blankLengthCm = round1(chordLengthCm + 2.0); // +2cm trừ hao mạch cắt hai đầu

    return {
      id: `arc_${stepLabel}`,
      partName: `${stepLabel} (Chia ${segmentsPerStep} tấm cánh cung)`,
      colorRole: 'primary_light',
      materialLabel: 'Đá Chính Mặt Bậc (Màu Sáng/Kem)',
      thicknessMm: 18,
      quantity: segmentsPerStep,
      blankWidthCm,
      blankLengthCm,
      markingInstructions: [
        `Bán kính cung trong (gối cổ) = ${round1(rIn)} cm | Bán kính cung ngoài (mũi lơi) = ${round1(rOut)} cm.`,
        `Độ vồng bụng cung h = ${camberHCm} cm (chuẩn hình học giải tích rIn × (1 - cos(θ/2))).`,
        `Bắt buộc xẻ phôi chữ nhật tối thiểu: Rộng ${blankWidthCm} cm × Dài ${blankLengthCm} cm (đã tính bao hình chính xác).`,
      ],
      edgeFinishing: `Bo bóng/líp mòi theo cung ngoài R = ${round1(rOut)} cm; 2 cạnh bên cắt thẳng hướng về Tâm O.`,
    };
  };

  const p2 = calcSegmentBlank('Mặt bậc 2 (Giữa)', R3, R2);
  const p1 = calcSegmentBlank('Mặt bậc 1 (Ngoài cùng)', R2, R1);
  const camberMax = round1((R1 + nosingCm) * (1 - Math.cos(thetaRad / 2)));

  return {
    compassRadiiCm: { R3, R2, R1 },
    camberHCm: camberMax,
    cutPieces: [p2, p1],
    validation: {
      isValid: true,
      errors: [],
      warnings,
    },
  };
}

// ============================================================================
// 3B. TAM CẤP TRÒN ĐO THỰC TẾ TỪ CỔ BẬC 3 (KHÔNG CẦN TÂM O / THƯỚC ĐO ĐỘ)
// Phương pháp thợ cả: Dùng thước ke 90° phóng tia + Lấy ngoài trừ trong chia đôi
// ============================================================================

export interface CircularTamCapFromRiser3Params {
  chordInnerL3Cm: number;  // Chiều dài đo thẳng giữa 2 vạch chia ron trên Cổ bậc 3 (VD: 100 cm)
  chordOuterL2Cm: number;  // Chiều dài đo thẳng giữa 2 vạch chia ron tương ứng trên Cổ bậc 2 sau khi phóng ra 28cm (VD: 118 cm)
  chordOuterL1Cm: number;  // Chiều dài đo thẳng giữa 2 vạch chia ron tương ứng trên Cổ bậc 1 sau khi phóng ra 56cm (VD: 136 cm)
  archBellyHCm: number;    // Độ phình bụng cung (Hình trái chuối - đo từ sợi dây căng thẳng nối 2 vạch ron ra bụng cong, VD: 6.0 cm)
  stepRunCm?: number;      // Khoảng chia mặt bậc từ cổ đến cổ (mặc định 28 cm)
  nosingCm?: number;       // Lơi mũi ngoài (mặc định 2.0 cm)
  overlapCm?: number;      // Gối cổ dưới (mặc định 0.5 cm)
}

export interface CircularTamCapFromRiser3Result {
  miterPullbackStep2Cm: number; // Độ thụt thước cắt xéo mỗi đầu Bậc 2 = (L2 - L3) / 2 (VD: 9.0 cm)
  miterPullbackStep1Cm: number; // Độ thụt thước cắt xéo mỗi đầu Bậc 1 = (L1 - L2) / 2 (VD: 9.0 cm)
  cutWidthCm: number;           // Khổ phôi đá cắt thực tế: 28 + 2 + 0.5 = 30.5 cm
  blankWidthCm: number;         // Khổ phôi chữ nhật xẻ thô = cutWidth + archBellyHCm (VD: 36.5 cm)
  blankLengthStep2Cm: number;   // chordOuterL2Cm + 2 cm
  blankLengthStep1Cm: number;   // chordOuterL1Cm + 2 cm
  chordInnerL3Cm: number;
  chordOuterL2Cm: number;
  chordOuterL1Cm: number;
  archBellyHCm: number;
  stepRunCm: number;
  nosingCm: number;
  overlapCm: number;
  cutPieces: StoneCutPiece[];
  validation?: GeometryValidation;
}

export function calcCircularTamCapFromRiser3(
  params: CircularTamCapFromRiser3Params
): CircularTamCapFromRiser3Result {
  const chordInnerL3Cm = params.chordInnerL3Cm;
  const chordOuterL2Cm = params.chordOuterL2Cm;
  const chordOuterL1Cm = params.chordOuterL1Cm;
  const archBellyHCm = params.archBellyHCm;
  const stepRunCm = params.stepRunCm ?? 28;
  const nosingCm = params.nosingCm ?? 2.0;
  const overlapCm = params.overlapCm ?? 0.5;

  if (chordInnerL3Cm <= 0 || chordOuterL2Cm <= 0 || chordOuterL1Cm <= 0) {
    return {
      miterPullbackStep2Cm: 0,
      miterPullbackStep1Cm: 0,
      cutWidthCm: 0,
      blankWidthCm: 0,
      blankLengthStep2Cm: 0,
      blankLengthStep1Cm: 0,
      chordInnerL3Cm,
      chordOuterL2Cm,
      chordOuterL1Cm,
      archBellyHCm,
      stepRunCm,
      nosingCm,
      overlapCm,
      cutPieces: [],
      validation: {
        isValid: false,
        errors: ['Chiều dài dây cung các cổ bậc phải lớn hơn 0'],
        warnings: [],
      },
    };
  }

  // 1. Độ thụt thước cắt xéo đường ron ở mỗi đầu tấm đá (Quy tắc Thợ Cả: Lấy ngoài trừ trong chia đôi)
  const miterPullbackStep2Cm = round1((chordOuterL2Cm - chordInnerL3Cm) / 2);
  const miterPullbackStep1Cm = round1((chordOuterL1Cm - chordOuterL2Cm) / 2);

  // 2. Chiều rộng mặt đá lọt lòng và Khổ xẻ phôi chữ nhật tối thiểu (tránh hụt bụng trái chuối)
  const cutWidthCm = round1(stepRunCm + nosingCm + overlapCm);
  const blankWidthCm = round1(cutWidthCm + archBellyHCm);

  const blankLengthStep2Cm = round1(chordOuterL2Cm + 2.0);
  const blankLengthStep1Cm = round1(chordOuterL1Cm + 2.0);

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'step2_from_riser3',
      partName: 'Mặt Bậc 2 Cung Tròn (Đo Từ Cổ 3 Ra 28cm)',
      colorRole: 'primary_light',
      materialLabel: 'Đá Chính Mặt Bậc (Màu Sáng/Kem)',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm,
      blankLengthCm: blankLengthStep2Cm,
      markingInstructions: [
        `1. Xẻ phôi chữ nhật: Rộng ${blankWidthCm} cm × Dài ${blankLengthStep2Cm} cm (Đã cộng phình bụng trái chuối ${archBellyHCm}cm tránh hụt 2 đầu cung).`,
        `2. Lấy cạnh dài ngoài = ${chordOuterL2Cm} cm. Từ 2 góc ngoài đo thụt vào ở mỗi đầu = ${miterPullbackStep2Cm} cm, kẻ đường xéo về cạnh trong (còn ${chordInnerL3Cm} cm) để cắt đường ron.`,
        `3. Căng dây thẳng nối 2 góc mũi ngoài, lấy dưỡng uốn độ phình bụng cung = ${archBellyHCm} cm rồi cắt lượn mũi ngoài.`,
      ],
      edgeFinishing: `Líp mòi / mài bóng cung mũi ngoài dài ${chordOuterL2Cm} cm (+ lơi mũi ${nosingCm} cm).`,
    },
    {
      id: 'step1_from_riser3',
      partName: 'Mặt Bậc 1 Cung Tròn (Đo Từ Cổ 2 Ra Tiếp 28cm)',
      colorRole: 'primary_light',
      materialLabel: 'Đá Chính Mặt Bậc (Màu Sáng/Kem)',
      thicknessMm: 18,
      quantity: 1,
      blankWidthCm,
      blankLengthCm: blankLengthStep1Cm,
      markingInstructions: [
        `1. Xẻ phôi chữ nhật: Rộng ${blankWidthCm} cm × Dài ${blankLengthStep1Cm} cm (Đã cộng phình bụng trái chuối ${archBellyHCm}cm).`,
        `2. Lấy cạnh dài ngoài = ${chordOuterL1Cm} cm. Từ 2 góc ngoài đo thụt vào ở mỗi đầu = ${miterPullbackStep1Cm} cm, kẻ đường xéo về cạnh trong (còn ${chordOuterL2Cm} cm) để cắt đường ron.`,
        `3. Căng dây thẳng nối 2 vạch ron ngoài, uốn dưỡng theo độ phình bụng cung = ${archBellyHCm} cm rồi cắt bo mũi ngoài.`,
      ],
      edgeFinishing: `Líp mòi / mài bóng cung mũi ngoài dài ${chordOuterL1Cm} cm (+ lơi mũi ${nosingCm} cm).`,
    },
  ];

  return {
    miterPullbackStep2Cm,
    miterPullbackStep1Cm,
    cutWidthCm,
    blankWidthCm,
    blankLengthStep2Cm,
    blankLengthStep1Cm,
    chordInnerL3Cm,
    chordOuterL2Cm,
    chordOuterL1Cm,
    archBellyHCm,
    stepRunCm,
    nosingCm,
    overlapCm,
    cutPieces,
    validation: {
      isValid: true,
      errors: [],
      warnings: [],
    },
  };
}

// ============================================================================
// 4. PHÂN HỆ CHIẾU NGHỈ CHỮ NHẬT L × W VỚI NHÂN ĐEN & MÂM XÉO 2 BẬC - 3 BẬC
// ============================================================================

export function calcLandingWithCore(params: LandingWithCoreParams): LandingWithCoreResult {
  // Hỗ trợ tương thích ngược: nếu chỉ truyền 1 trong 2 tham số landingLengthCm / landingWidthCm, mặc định L = W
  const L = params.landingLengthCm ?? params.landingWidthCm ?? 90;
  const W = params.landingWidthCm ?? params.landingLengthCm ?? 90;
  const V = params.borderWidthCm;
  const nosingCm = params.nosingCm ?? 2.0;
  const overlapCm = params.overlapCm ?? 2.0;
  const stepMode = params.stepMode;

  const minDim = Math.min(L, W);
  // Kiểm tra tính hợp lệ dữ liệu đầu vào (Lỗi 5)
  if (V * 2 >= minDim - 4 || L <= 0 || W <= 0 || V <= 0) {
    return {
      landingLengthCm: L,
      landingWidthCm: W,
      borderWidthCm: V,
      diagonalTotalCm: round1(Math.hypot(L, W)),
      intersectionPoints: { x1: 0, y1: 0, x2: 0, y2: 0 },
      riserSegments: { dKem1: 0, dNhan: 0, dKem2: 0, total: 0 },
      normalVector: { nx: 0, ny: 0 },
      markingCoordinates: {
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        pullTapeCornerInstructions: ['Bản rộng viền quá lớn làm kích thước nhân <= 0 (2 × Viền phải nhỏ hơn cạnh ngắn chiếu nghỉ)'],
        instructions: ['Bản rộng viền quá lớn làm kích thước nhân <= 0 (2 × Viền phải nhỏ hơn cạnh ngắn chiếu nghỉ)'],
      },
      visibleCore: { lengthCm: 0, widthCm: 0 },
      visibleCoreSizeCm: 0,
      expandedCoreSquareCm: 0,
      wallDivision3Steps: { wallA3Cm: 0, wallB3Cm: 0, slip30Cm: 0 },
      cutPieces: [],
      validation: {
        isValid: false,
        errors: ['Bản rộng viền quá lớn làm kích thước nhân <= 0 (2 × Viền phải nhỏ hơn cạnh ngắn chiếu nghỉ)'],
        warnings: [],
      },
    };
  }

  const visibleCoreLengthCm = round1(L - 2 * V);
  const visibleCoreWidthCm = round1(W - 2 * V);
  const visibleCoreSizeCm = round1(minDim - 2 * V);

  // Chiều dài đường chéo toàn phần: D_total = sqrt(L^2 + W^2)
  const D_total = round2(Math.hypot(L, W));

  // Tọa độ giao điểm đường chéo cắt qua viền kem và nhân đen (Lỗi 4):
  // Phương trình đường chéo toàn ô từ (0,0) đến (L, W): y = (W / L) * x
  let x1: number, y1: number, x2: number, y2: number;
  let D_kem1: number;
  if (L >= W) {
    // Cắt cạnh dưới khung nhân (y = V) và cạnh trên khung nhân (y = W - V)
    x1 = round1((L / W) * V);
    y1 = round1(V);
    x2 = round1(L - (L / W) * V);
    y2 = round1(W - V);
    D_kem1 = round2(Math.hypot(x1, y1));
  } else {
    // W > L, cắt cạnh trái khung nhân (x = V) và cạnh phải khung nhân (x = L - V)
    x1 = round1(V);
    y1 = round1((W / L) * V);
    x2 = round1(L - V);
    y2 = round1(W - (W / L) * V);
    D_kem1 = round2(Math.hypot(x1, y1));
  }

  const D_kem2 = D_kem1;
  const D_nhan = round2(Math.max(0, D_total - 2 * D_kem1));

  // Tọa độ vạch thước trong Hệ Tọa Độ Phôi Nhân (L_core = L - 2*V, W_core = W - 2*V, gốc (0,0) góc dưới trái phôi nhân)
  const p1_local_x = round1(x1 - V);
  const p1_local_y = round1(y1 - V);
  const p2_local_x = round1(x2 - V);
  const p2_local_y = round1(y2 - V);

  // Vectơ pháp tuyến đơn vị vuông góc đường chéo hướng về bậc trên:
  // n = (-W / D_total, L / D_total)
  const nx = round4(-W / (D_total || 1));
  const ny = round4(L / (D_total || 1));

  // Bậc trên (Upper step) dịch chuyển theo vectơ pháp tuyến n bù nosing (+2cm) và overlap (+2cm)
  const expansionDist = round2(nosingCm + overlapCm);
  const shiftX = round2(expansionDist * nx); // < 0
  const shiftY = round2(expansionDist * ny); // > 0
  const absShiftX = Math.abs(shiftX);
  const absShiftY = Math.abs(shiftY);

  const expandedCoreSquareCm = round1(visibleCoreSizeCm + expansionDist * Math.SQRT2);

  // Tỉ lệ chia cạnh tường cho Mâm 3 bậc tam giác (Góc 30 độ: tan(30°) = 0.57735)
  const wallA3Cm = round1(W * Math.tan(30 * DEG_TO_RAD));
  const wallB3Cm = round1(W - wallA3Cm);
  const slip30Cm = round1(overlapCm / Math.cos(30 * DEG_TO_RAD));

  const pullTapeCornerInstructions = [
    `Tọa độ đường chéo toàn ô: Nối P1_global = (${round1(x1)}, ${round1(y1)}) cm đến P2_global = (${round1(x2)}, ${round1(y2)}) cm.`,
    `Tọa độ chấm thước trên phôi nhân (${visibleCoreLengthCm} × ${visibleCoreWidthCm} cm): Nối P1_local = (${p1_local_x}, ${p1_local_y}) cm đến P2_local = (${p2_local_x}, ${p2_local_y}) cm.`,
    `Đoạn cắt viền kem đầu 1: dài D_kem1 = ${round1(D_kem1)} cm | Đoạn cắt nhân đen giữa: D_nhan = ${round1(D_nhan)} cm | Đoạn cắt viền kem đầu 2: D_kem2 = ${round1(D_kem2)} cm.`,
    `Tổng chiều dài đường chéo: D_total = ${round1(D_total)} cm.`,
  ];

  const cutPieces: StoneCutPiece[] = [];

  if (stepMode === 1) {
    cutPieces.push(
      {
        id: 'core_flat',
        partName: 'Tấm Nhân Giữa (Đá Đen)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: round1(Math.min(visibleCoreLengthCm, visibleCoreWidthCm)),
        blankLengthCm: round1(Math.max(visibleCoreLengthCm, visibleCoreWidthCm)),
        markingInstructions: [
          `Cắt tấm đá đen hình chữ nhật chuẩn: Dài ${round1(visibleCoreLengthCm)} cm × Rộng ${round1(visibleCoreWidthCm)} cm.`,
        ],
        edgeFinishing: 'Vát nhẹ mép ghép khít với 4 thanh viền kem xung quanh.',
        polygon2D: [
          { x: V, y: V },
          { x: round1(L - V), y: V },
          { x: round1(L - V), y: round1(W - V) },
          { x: V, y: round1(W - V) },
        ],
      },
      {
        id: 'border_flat_long',
        partName: '2 Thanh Viền Cạnh Dài L (Đá Kem)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: V,
        blankLengthCm: L,
        markingInstructions: [
          `Cạnh ngoài dài ${L} cm, hai đầu đo thụt vào ${V} cm cắt mòi 45° (cạnh trong còn ${round1(visibleCoreLengthCm)} cm).`,
        ],
        edgeFinishing: 'Cắt mòi 45° ở 2 đầu thanh.',
      },
      {
        id: 'border_flat_short',
        partName: '2 Thanh Viền Cạnh Ngắn W (Đá Kem)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: V,
        blankLengthCm: W,
        markingInstructions: [
          `Cạnh ngoài dài ${W} cm, hai đầu đo thụt vào ${V} cm cắt mòi 45° (cạnh trong còn ${round1(visibleCoreWidthCm)} cm).`,
        ],
        edgeFinishing: 'Cắt mòi 45° ở 2 đầu thanh.',
      }
    );
  } else if (stepMode === 2) {
    // Mâm 2 bậc tam giác: Nhân đen cắt đôi bằng đường chéo (x1,y1) -> (x2,y2)
    const coreBlankWidth = round1(Math.min(visibleCoreWidthCm + absShiftY, visibleCoreLengthCm + absShiftX));
    const coreBlankLength = round1(Math.max(visibleCoreWidthCm + absShiftY, visibleCoreLengthCm + absShiftX));

    cutPieces.push(
      {
        id: 'core_2steps',
        partName: 'Phôi Nhân Đen (Xẻ đôi cho cả Bậc Trên & Bậc Dưới)',
        colorRole: 'core_dark',
        materialLabel: 'Đá Nhân/Điểm Nhấn (Màu Đen)',
        thicknessMm: 18,
        quantity: 1,
        blankWidthCm: coreBlankWidth,
        blankLengthCm: coreBlankLength,
        markingInstructions: [
          `Xẻ 1 tấm đá đen hình chữ nhật ${coreBlankLength} × ${coreBlankWidth} cm (đã bù +${round1(expansionDist)}cm dãn nở pháp tuyến n=[${round2(nx)}, ${round2(ny)}]).`,
          `Tọa độ trên toàn ô chiếu nghỉ: Nối P1_global = (${round1(x1)}, ${round1(y1)}) cm đến P2_global = (${round1(x2)}, ${round1(y2)}) cm.`,
          `Tọa độ chấm thước trên phôi nhân (${visibleCoreLengthCm} × ${visibleCoreWidthCm} cm): Nối P1_local = (${p1_local_x}, ${p1_local_y}) cm đến P2_local = (${p2_local_x}, ${p2_local_y}) cm.`,
          `Cắt đường chéo dài D_nhan = ${round1(D_nhan)} cm để tách thành 2 tam giác nhân!`,
        ],
        edgeFinishing: `1 tam giác mài bóng/líp mòi cạnh chéo (${round1(D_nhan)}cm) làm mũi Bậc Trên; 1 tam giác để thô cạnh chéo đút dưới gầm cổ bậc dưới.`,
      },
      {
        id: 'border_lower_front',
        partName: 'Thanh Viền Kem 1 (Mũi bậc dưới - Cạnh dài L)',
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: round1(V + nosingCm),
        blankLengthCm: round1(L + absShiftX),
        markingInstructions: [
          `Xẻ dải đá kem rộng ${round1(V + nosingCm)} cm × dài ${round1(L + absShiftX)} cm.`,
          `Góc vuông đo thụt vào ${V} cm cắt mòi 45°; đầu cổ chéo đo mốc x1 = ${x1} cm cắt ngàm theo đường chéo.`,
        ],
        edgeFinishing: 'Mài bóng cạnh mũi bậc dưới.',
      },
      {
        id: 'border_upper_back',
        partName: 'Thanh Viền Kem 3 (Sát tường trên - Cạnh dài L)',
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: V,
        blankLengthCm: round1(L + absShiftX),
        markingInstructions: [
          `Xẻ dải đá kem rộng ${V} cm × dài ${round1(L + absShiftX)} cm.`,
          `Đo mốc x2 = ${x2} cm nối cắt chéo theo đường chia bậc.`,
        ],
        edgeFinishing: 'Mép áp tường để thô.',
      },
      {
        id: 'border_side_wall',
        partName: 'Thanh Viền Kem 2 (Sát tường bên - Cạnh ngắn W)',
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: V,
        blankLengthCm: round1(W + absShiftY),
        markingInstructions: [
          `Xẻ dải đá kem rộng ${V} cm × dài ${round1(W + absShiftY)} cm.`,
          `Đo mốc y1 = ${y1} cm nối chéo theo đường chia bậc.`,
        ],
        edgeFinishing: 'Mép áp tường để thô.',
      },
      {
        id: 'border_side_railing',
        partName: 'Thanh Viền Kem 4 (Sát lan can / mũi trên - Cạnh ngắn W)',
        colorRole: 'primary_light',
        quantity: 1,
        blankWidthCm: round1(V + nosingCm),
        blankLengthCm: round1(W + absShiftY),
        markingInstructions: [
          `Xẻ dải đá kem rộng ${round1(V + nosingCm)} cm × dài ${round1(W + absShiftY)} cm.`,
          `Đo mốc y2 = ${y2} cm nối chéo mài vát theo mũi bậc trên.`,
        ],
        edgeFinishing: 'Mài bóng cạnh mũi bậc sát lan can.',
      },
      {
        id: 'riser_3segments',
        partName: 'Bộ Cổ Bậc Chéo 3 Khúc (Kem - Đen - Kem)',
        colorRole: 'riser',
        quantity: 1,
        blankWidthCm: 15,
        blankLengthCm: round1(D_total),
        markingInstructions: [
          `Bộ 3 khúc cổ bậc chéo ôm gầm mũi bậc trên (Tổng chiều dài đường chéo = ${round1(D_total)} cm):`,
          `• Khúc 1 (Đá Kem - góc dưới): Dài D_kem1 = ${round1(D_kem1)} cm (từ góc 0,0 đến mốc x1=${x1}cm, y1=${y1}cm).`,
          `• Khúc 2 (Đá Đen - đoạn giữa): Dài D_nhan = ${round1(D_nhan)} cm (nối liền mạch từ nhân đen bậc trên xuống bậc dưới).`,
          `• Khúc 3 (Đá Kem - góc trên): Dài D_kem2 = ${round1(D_kem2)} cm (từ mốc x2=${x2}cm, y2=${y2}cm về góc đối diện).`,
          `Mốc búng mực từ góc tường (0,0): Khúc kem 1 dài ${round1(D_kem1)}cm -> Khúc đen ${round1(D_nhan)}cm -> Khúc kem 2 dài ${round1(D_kem2)}cm.`,
        ],
        edgeFinishing: 'Mài phẳng líp mòi cạnh trên gối dưới mũi bậc; ghép khít mạch đứng giữa 3 khúc.',
      }
    );
  } else {
    // Mâm 3 bậc tam giác có nhân
    const cutWall1And3 = round1(wallA3Cm + nosingCm + slip30Cm);
    const cutWall2 = round1(wallB3Cm + slip30Cm);
    const maxDim = Math.max(L, W);
    const minDim = Math.min(L, W);

    cutPieces.push(
      {
        id: 'winder3_step1_3',
        partName: 'Bậc 1 & Bậc 3 (Hai bậc tam giác bìa - Mâm 3 bậc)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: round1(cutWall1And3 + 2),
        blankLengthCm: round1(maxDim / Math.cos(30 * DEG_TO_RAD) + 6),
        markingInstructions: [
          `Khoảng chia cổ trên tường = ${wallA3Cm} cm → Cạnh tường thực cắt (đã cộng lợi + gối xéo) = ${cutWall1And3} cm.`,
          `Để tách Nhân Đen và Viền Kem: Từ cạnh áp tường của tấm dưỡng, đo thụt lùi vào đúng ${V} cm rồi kẻ đường song song với tường!`,
        ],
        edgeFinishing: 'Mở rộng Đầu Chùa 4.5 - 5.0 cm tại tâm trụ O để đỡ chân cổ bậc trên.',
      },
      {
        id: 'winder3_step2_middle',
        partName: 'Bậc 2 (Bậc ngũ giác giữa ôm góc vuông tường - Mâm 3 bậc)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: Math.round(minDim * 0.78),
        blankLengthCm: Math.round(maxDim * 1.26),
        markingInstructions: [
          `Hai cạnh ôm góc vuông tường thực cắt = ${cutWall2} × ${cutWall2} cm (Lọt lòng ${wallB3Cm}cm + trượt xéo ${slip30Cm}cm).`,
          `Từ cả 2 cạnh góc vuông tường, đo thụt lùi vào ${V} cm kẻ 2 đường song song cắt nhau để tách Mảnh Nhân Đen ở giữa và Khung Viền Kem chữ L ở góc tường.`,
        ],
        edgeFinishing: 'Mép thẳng dài nhất của phôi chữ nhật làm Cạnh Mũi Bậc Xéo.',
      }
    );
  }

  return {
    landingLengthCm: L,
    landingWidthCm: W,
    borderWidthCm: V,
    diagonalTotalCm: round1(D_total),
    intersectionPoints: {
      x1: round1(x1),
      y1: round1(y1),
      x2: round1(x2),
      y2: round1(y2),
    },
    riserSegments: {
      dKem1: round1(D_kem1),
      dNhan: round1(D_nhan),
      dKem2: round1(D_kem2),
      total: round1(D_total),
    },
    normalVector: {
      nx: round2(nx),
      ny: round2(ny),
    },
    markingCoordinates: {
      x1: round1(x1),
      y1: round1(y1),
      x2: round1(x2),
      y2: round1(y2),
      pullTapeCornerInstructions,
      instructions: pullTapeCornerInstructions,
    },
    visibleCore: {
      lengthCm: visibleCoreLengthCm,
      widthCm: visibleCoreWidthCm,
    },
    visibleCoreSizeCm,
    expandedCoreSquareCm,
    wallDivision3Steps: { wallA3Cm, wallB3Cm, slip30Cm },
    cutPieces,
    validation: {
      isValid: true,
      errors: [],
      warnings: [],
    },
  };
}

// ============================================================================
// 5. PHÂN HỆ CẦU THANG LƯỢN (GIẢI 6 SỐ ĐO KHÓA ĐƯỜNG CHÉO & PHÔI ĐÔI)
// ============================================================================

export function calcCurvedStairTread6Params(params: {
  lenFrontAB: number; // 1. Dài cổ bậc dưới AB (cm)
  lenBackCD: number;  // 2. Dài cổ bậc trên CD (cm)
  innerSmallAC: number;// 3. Rộng bụng trong đầu nhỏ AC (cm)
  outerBigBD: number; // 4. Rộng lưng tường đầu to BD (cm)
  diagAD: number;     // 5. Đường chéo khóa góc AD (cm)
  camberFCm: number;  // 6. Độ vồng cong của tường ngoài f (cm)
  nosingCm: number;   // Lơi mũi trước (Mặc định 2.0 cm)
  overlapCm: number;  // Gối dưới cổ trên (Mặc định 2.0 cm)
}) {
  const { lenFrontAB, lenBackCD, innerSmallAC, outerBigBD, diagAD, camberFCm, nosingCm, overlapCm } = params;
  const A: Point2D = { x: 0, y: 0 };
  const B: Point2D = { x: lenFrontAB, y: 0 };
  const D: Point2D | null = intersectTwoCircles(A, diagAD, B, outerBigBD, true);
  const C: Point2D | null = D ? intersectTwoCircles(A, innerSmallAC, D, lenBackCD, true) : null;

  if (!D || !C) {
    return {
      vertices2D: { A, B, C: { x: 0, y: 0 }, D: { x: 0, y: 0 } },
      cutSmallCm: 0,
      cutBigCm: 0,
      doubleNestedSlabWidthCm: 0,
      slabLengthCm: 0,
      isValid: false,
      validation: {
        isValid: false,
        errors: ['Không thể tạo được tứ giác bậc thang lượn từ 6 số đo đã nhập (Vi phạm bất đẳng thức tam giác)'],
        warnings: [],
      },
    };
  }

  const cutSmallCm = round1(innerSmallAC + nosingCm + overlapCm);
  const cutBigCm = round1(outerBigBD + nosingCm + overlapCm);
  const doubleNestedSlabWidthCm = round1(cutBigCm + cutSmallCm + Math.abs(camberFCm) + 3.0);
  const slabLengthCm = round1(Math.max(lenFrontAB, lenBackCD, diagAD) + 4.0);

  return {
    vertices2D: { A, B, C, D },
    cutSmallCm,
    cutBigCm,
    doubleNestedSlabWidthCm,
    slabLengthCm,
    isValid: true,
    validation: {
      isValid: true,
      errors: [],
      warnings: [],
    },
  };
}

// ============================================================================
// 6. PHÂN HỆ KIỂM TRA GÓC LỆCH TƯỜNG BẾP (ĐỊNH LÝ COSIN 60-80-DIAGONAL)
// ============================================================================

/**
 * Giải tam giác kiểm tra góc tường (VD mốc 60cm - 80cm) để xác định độ lệch ke
 * và độ vát xéo của cạnh lưng tấm đá bếp.
 */
export function calcCosineWallAngle(params: {
  sideA: number;          // Mốc cạnh thứ nhất (VD: 60 cm)
  sideB: number;          // Mốc cạnh thứ hai (VD: 80 cm)
  measuredDiagonal: number; // Đường chéo đo thực tế (VD: 101.5 cm)
  targetLength: number;   // Chiều dài cánh mặt bếp cần cắt (VD: 200 cm)
}) {
  const { sideA, sideB, measuredDiagonal, targetLength } = params;
  const cosA = (sideA * sideA + sideB * sideB - measuredDiagonal * measuredDiagonal) / (2 * sideA * sideB);
  const clampedCosA = Math.max(-1, Math.min(1, cosA));
  const angleDeg = round1(Math.acos(clampedCosA) * RAD_TO_DEG);
  const diffDeg = round1(angleDeg - 90);
  // Độ lệch ở cuối cánh bếp: offset = targetLength * tan(diff)
  const wallOffsetCm = round1(targetLength * Math.tan(diffDeg * DEG_TO_RAD));

  let status: 'exact_square' | 'obtuse_wide' | 'acute_tight';
  let description: string;

  if (Math.abs(diffDeg) < 0.1) {
    status = 'exact_square';
    description = 'Góc tường VUÔNG 90° CHUẨN! Cắt đá vuông góc theo mặt trước tủ.';
  } else if (diffDeg > 0) {
    status = 'obtuse_wide';
    description = `Góc tường BỊ TÙ (Mở rộng ra +${Math.abs(wallOffsetCm)} cm ở cuối mặt bếp ${targetLength}cm). Cần cắt vát xéo cạnh lưng để cạnh trước song song cánh tủ.`;
  } else {
    status = 'acute_tight';
    description = `Góc tường BỊ NHỌN (Khép vào -${Math.abs(wallOffsetCm)} cm ở cuối mặt bếp ${targetLength}cm). Cần gọt cạnh lưng đá để tránh cấn tường.`;
  }

  return {
    angleDeg,
    diffDeg,
    wallOffsetCm,
    status,
    description,
  };
}
