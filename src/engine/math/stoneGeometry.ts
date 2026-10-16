import type { Point2D, StoneCutPiece } from '../../types/stone';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;

// ============================================================================
// 1. NHÂN HÌNH HỌC PHẲNG 2D GỐC (ĐẨY SONG SONG, BẮT GIAO ĐIỂM, KHÓA ĐƯỜNG CHÉO)
// ============================================================================

/**
 * Đẩy tịnh tiến một đường thẳng (p1 -> p2) ra một khoảng `distanceCm` vuông góc 90 độ.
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
 * Tìm giao điểm của 2 đường tròn (Dùng để khóa góc tứ giác bậc thang lượn bằng đường chéo)
 */
export function intersectTwoCircles(
  c1: Point2D,
  r1: number,
  c2: Point2D,
  r2: number,
  pickUpper = true
): Point2D {
  const dx = c2.x - c1.x;
  const dy = c2.y - c1.y;
  const d = Math.hypot(dx, dy) || 1;
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const xm = c1.x + (a * dx) / d;
  const ym = c1.y + (a * dy) / d;
  const sign = pickUpper ? 1 : -1;
  return {
    x: round2(xm - (sign * h * dy) / d),
    y: round2(ym + (sign * h * dx) / d),
  };
}

// ============================================================================
// 2. PHÂN HỆ TAM CẤP THẲNG, CHỮ L (1 GÓC XÉO), CHỮ U (2 GÓC XÉO 45 ĐỘ)
// ============================================================================

export function calcTamCapSteps(params: {
  rawRunCm: number;        // Khoảng cách gạch thô Cổ 3 -> Cổ 1 (VD: 56cm)
  stepCount: number;       // Số bậc chia (VD: 2 mặt bậc dưới + nền bậc 3)
  mortarOffsetCm: number;  // Độ dày hồ dầu + đá cổ (VD: 3.0cm)
  nosingCm: number;        // Độ lơi mũi (VD: 2.0cm)
  overlapCm: number;       // Độ gối dưới cổ trên (0.5cm cho tam cấp, 2.0cm cho cầu thang)
  lengthL3Cm: number;      // Chiều dài hoàn thiện của Cổ bậc 3 trên cùng (VD: 200cm)
  miterCorners: 0 | 1 | 2; // 0 = Thẳng, 1 = Chữ L (1 đầu xéo), 2 = Chữ U (2 đầu xéo)
}) {
  const { rawRunCm, stepCount, mortarOffsetCm, nosingCm, overlapCm, lengthL3Cm, miterCorners } = params;
  const stepRunCm = round1(rawRunCm / stepCount); // 56 / 2 = 28.0 cm
  const cutWidthCm = round1(stepRunCm + nosingCm + overlapCm); // 28 + 2 + 0.5 = 30.5 cm

  // Mốc kéo thước từ dây căng Cổ 3 (Mốc 0) vs từ Gạch thô Cổ 3 (+3cm)
  const stringMarksCm: number[] = [];
  const brickMarksCm: number[] = [];
  const diagonal45MarksCm: number[] = [];

  for (let i = 0; i <= stepCount; i++) {
    const sMark = round1(i * stepRunCm);
    stringMarksCm.push(sMark);
    brickMarksCm.push(round1(mortarOffsetCm + sMark));
    diagonal45MarksCm.push(round1(sMark * Math.SQRT2));
  }

  // Tạo danh sách phôi đá cắt cho từng bậc
  const cutPieces: StoneCutPiece[] = [];
  const k = miterCorners; // Số đầu vát 45 độ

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

  return {
    stepRunCm,
    cutWidthCm,
    diagonalMortarCm: round2(mortarOffsetCm * Math.SQRT2),
    diagonalCutLineCm: round1(cutWidthCm * Math.SQRT2),
    stringMarksCm,
    brickMarksCm,
    diagonal45MarksCm,
    cutPieces,
  };
}

// ============================================================================
// 3. PHÂN HỆ TAM CẤP TRÒN & CÁNH CUNG (QUAY COMPA + ĐỘ VỒNG BỤNG CUNG h)
// ============================================================================

export function calcCircularTamCap(params: {
  rawRadiusR3Cm: number; // Bán kính gạch thô Cổ 3 từ đinh Tâm O (VD: 100cm)
  stepRunCm: number;     // Khoảng chia thông thủy (VD: 28cm)
  mortarOffsetCm: number;// Độ dày hồ + đá cổ bậc (VD: 3cm)
  nosingCm: number;      // Độ lơi mũi (VD: 2cm)
  overlapCm: number;     // Độ gối cổ (VD: 0.5cm)
  sweepAngleDeg: number; // Góc mở toàn cung (VD: 180 độ cho bán nguyệt)
  segmentsPerStep: number;// Số tấm chia múi trên 1 bậc (VD: 4 tấm)
}) {
  const { rawRadiusR3Cm, stepRunCm, mortarOffsetCm, nosingCm, overlapCm, sweepAngleDeg, segmentsPerStep } = params;
  const R3 = round1(rawRadiusR3Cm + mortarOffsetCm);
  const R2 = round1(R3 + stepRunCm);
  const R1 = round1(R2 + stepRunCm);

  const thetaRad = (sweepAngleDeg / segmentsPerStep) * DEG_TO_RAD;
  const netWidthCm = round1(stepRunCm + nosingCm + overlapCm); // 30.5 cm

  const calcSegmentBlank = (stepLabel: string, rUpperRiser: number, rLowerRiser: number): StoneCutPiece => {
    const rIn = rUpperRiser - overlapCm;
    const rOut = rLowerRiser + nosingCm;
    const chordLengthCm = round1(2 * rOut * Math.sin(thetaRad / 2));
    // Độ vồng bụng cung h = Rin * (1 - cos(theta/2))
    const camberHCm = round1(rIn * (1 - Math.cos(thetaRad / 2)));
    const blankWidthCm = round1(netWidthCm + camberHCm);

    return {
      id: `arc_${stepLabel}`,
      partName: `${stepLabel} (Chia ${segmentsPerStep} tấm cánh cung)`,
      colorRole: 'primary_light',
      quantity: segmentsPerStep,
      blankWidthCm,
      blankLengthCm: round1(chordLengthCm + 2), // +2cm trừ hao mạch cắt hai đầu
      markingInstructions: [
        `Bán kính cung trong (gối cổ) = ${round1(rIn)} cm | Bán kính cung ngoài (mũi lơi) = ${round1(rOut)} cm.`,
        `Bụng cung vồng lên h = +${camberHCm} cm → Bắt buộc xẻ phôi chữ nhật rộng ${blankWidthCm} cm (nếu chỉ xẻ ${netWidthCm} cm sẽ bị hụt mất 2 đầu!).`,
      ],
      edgeFinishing: `Bo bóng/líp mòi theo cung ngoài R = ${round1(rOut)} cm; 2 cạnh bên cắt thẳng hướng về Tâm O.`,
    };
  };

  return {
    compassRadiiCm: { R3, R2, R1 },
    cutPieces: [
      calcSegmentBlank('Mặt bậc 2 (Giữa)', R3, R2),
      calcSegmentBlank('Mặt bậc 1 (Ngoài cùng)', R2, R1),
    ],
  };
}

// ============================================================================
// 4. PHÂN HỆ CHIẾU NGHỈ NHÂN VUÔNG & MÂM XÉO 2 BẬC - 3 BẬC TAM GIÁC
// ============================================================================

export function calcLandingWithCore(params: {
  landingWidthCm: number; // Chiều rộng ô chiếu nghỉ vuông W (VD: 90cm)
  borderWidthCm: number;  // Bản rộng viền đá sáng V (VD: 18cm)
  nosingCm: number;       // Lơi mũi bậc (VD: 2.0cm)
  overlapCm: number;      // Gối dưới cổ bậc trên (VD: 2.0cm)
  stepMode: 1 | 2 | 3;    // 1 = Phẳng 1 bậc, 2 = Mâm 2 bậc tam giác, 3 = Mâm 3 bậc tam giác
}) {
  const { landingWidthCm: W, borderWidthCm: V, nosingCm, overlapCm, stepMode } = params;
  const visibleCoreSizeCm = round1(W - 2 * V); // VD: 90 - 36 = 54.0 cm

  // Khi đẩy đường cắt chéo 45 độ ra 2cm vuông góc, cạnh góc vuông dãn thêm 2 * sqrt(2) = 2.83 cm
  const diagShiftCm = round1(nosingCm * Math.SQRT2);
  const expandedCoreSquareCm = round1(visibleCoreSizeCm + diagShiftCm); // 54 + 2.8 = 56.8 cm
  const expandedOuterBorderCm = round1(W + diagShiftCm);                // 90 + 2.8 = 92.8 cm

  // Tỉ lệ chia cạnh tường cho Mâm 3 bậc tam giác (Góc 30 độ: tan(30°) = 0.57735)
  const wallA3Cm = round1(W * Math.tan(30 * DEG_TO_RAD)); // ~58% W (VD: 52.0 cm)
  const wallB3Cm = round1(W - wallA3Cm);                  // ~42% W (VD: 38.0 cm)
  const slip30Cm = round1(overlapCm / Math.cos(30 * DEG_TO_RAD)); // Trượt dọc tường = 2.3 cm

  const cutPieces: StoneCutPiece[] = [];

  if (stepMode === 1) {
    cutPieces.push(
      {
        id: 'core_flat',
        partName: 'Tấm Nhân Vuông Giữa (Đá Đen)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: visibleCoreSizeCm,
        blankLengthCm: visibleCoreSizeCm,
        markingInstructions: [`Cắt vuông chuẩn ${visibleCoreSizeCm} × ${visibleCoreSizeCm} cm.`],
        edgeFinishing: 'Vát nhẹ mép ghép khít với 4 thanh viền kem.',
      },
      {
        id: 'border_flat',
        partName: '4 Thanh Viền Xung Quanh (Đá Kem)',
        colorRole: 'primary_light',
        quantity: 4,
        blankWidthCm: V,
        blankLengthCm: W,
        markingInstructions: [`Cạnh ngoài dài ${W} cm, hai đầu đo thụt vào ${V} cm cắt mòi 45° (cạnh trong còn ${visibleCoreSizeCm} cm).`],
        edgeFinishing: 'Cắt mòi 45° ở 4 góc khung.',
      }
    );
  } else if (stepMode === 2) {
    // Mâm 2 bậc tam giác có nhân vuông ở giữa
    const coreHypotenuseCm = round1(expandedCoreSquareCm * Math.SQRT2);
    const riserBlackCenterCm = round1(visibleCoreSizeCm * Math.SQRT2);
    const riserCreamEndCm = round1(V * Math.SQRT2);

    cutPieces.push(
      {
        id: 'core_2steps',
        partName: 'Phôi Nhân Đen (Cắt đôi được cả Bậc Trên & Bậc Dưới)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: expandedCoreSquareCm,
        blankLengthCm: expandedCoreSquareCm,
        markingInstructions: [
          `Xẻ 1 tấm đá đen hình vuông ${expandedCoreSquareCm} × ${expandedCoreSquareCm} cm (đã cộng bù +${diagShiftCm}cm dãn đường chéo).`,
          `Đặt thước nối thẳng 2 góc đối diện, cắt chéo 45° một đường duy nhất (dài ${coreHypotenuseCm} cm) để tách thành 2 tam giác nhân!`,
        ],
        edgeFinishing: `1 tam giác mài bóng/líp mòi cạnh chéo (${coreHypotenuseCm}cm) làm mũi Bậc Trên; 1 tam giác để thô cạnh chéo đút dưới gầm cổ.`,
      },
      {
        id: 'border_with_nosing',
        partName: 'Thanh Viền Kem số 1 (Mũi dưới) & số 3 (Tường trên)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: round1(V + nosingCm),
        blankLengthCm: expandedOuterBorderCm,
        markingInstructions: [
          `Xẻ dải đá kem rộng ${round1(V + nosingCm)} cm × dài ${expandedOuterBorderCm} cm.`,
          `Đầu ghép vuông góc đo thụt vào ${V} cm; đầu đi qua cổ bậc chéo đo thụt vào ${round1(V + nosingCm)} cm rồi nối chéo cắt 45°.`,
        ],
        edgeFinishing: 'Mài bóng cạnh mũi bậc.',
      },
      {
        id: 'border_standard',
        partName: 'Thanh Viền Kem số 2 (Tường trái) & số 4 (Sát lan can)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: V,
        blankLengthCm: expandedOuterBorderCm,
        markingInstructions: [
          `Xẻ dải đá kem rộng đúng ${V} cm × dài ${expandedOuterBorderCm} cm.`,
          `Cả 2 đầu đều đo thụt vào cạnh trong đúng ${V} cm rồi nối chéo 45° cắt.`,
        ],
        edgeFinishing: 'Thanh số 4 mài bóng đầu nhọn làm mũi bậc chéo.',
      },
      {
        id: 'riser_3segments',
        partName: 'Bộ Cổ Bậc Chéo 3 Khúc (Kem - Đen - Kem)',
        colorRole: 'riser',
        quantity: 1,
        blankWidthCm: 15,
        blankLengthCm: round1(W * Math.SQRT2),
        markingInstructions: [
          `Chia tấm cổ bậc chéo thành 3 khúc để đường màu nhân đen chảy liền mạch từ bậc trên xuống bậc dưới:`,
          `• 2 khúc đầu (Đá Kem): Mỗi khúc dài ${riserCreamEndCm} cm.`,
          `• 1 khúc giữa (Đá Đen): Dài ${riserBlackCenterCm} cm.`,
        ],
        edgeFinishing: 'Ghép khít mạch đứng giữa 3 khúc cổ bậc.',
      }
    );
  } else {
    // Mâm 3 bậc tam giác có nhân
    const cutWall1And3 = round1(wallA3Cm + nosingCm + slip30Cm);
    const cutWall2 = round1(wallB3Cm + slip30Cm);
    cutPieces.push(
      {
        id: 'winder3_step1_3',
        partName: 'Bậc 1 & Bậc 3 (Hai bậc tam giác bìa - Mâm 3 bậc)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: round1(cutWall1And3 + 2),
        blankLengthCm: round1(W / Math.cos(30 * DEG_TO_RAD) + 6),
        markingInstructions: [
          `Khoảng chia thông thủy trên tường = ${wallA3Cm} cm → Cạnh tường thực cắt (đã cộng lơi + gối xéo) = ${cutWall1And3} cm.`,
          `Để tách Nhân Đen và Viền Kem: Từ cạnh áp tường của tấm dưỡng, đo thụt lùi vào đúng ${V} cm rồi kẻ đường song song với tường!`,
        ],
        edgeFinishing: 'Mở rộng Đầu Chùa 4.5 - 5.0 cm tại tâm trụ O để đỡ chân cổ bậc trên.',
      },
      {
        id: 'winder3_step2_middle',
        partName: 'Bậc 2 (Bậc ngũ giác giữa ôm góc vuông tường - Mâm 3 bậc)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: Math.round(W * 0.78),
        blankLengthCm: Math.round(W * 1.26),
        markingInstructions: [
          `Hai cạnh ôm góc vuông tường thực cắt = ${cutWall2} × ${cutWall2} cm (Thông thủy ${wallB3Cm}cm + trượt xéo ${slip30Cm}cm).`,
          `Từ cả 2 cạnh góc vuông tường, đo thụt lùi vào ${V} cm kẻ 2 đường song song cắt nhau để tách Mảnh Nhân Đen ở giữa và Khung Viền Kem chữ L ở góc tường.`,
        ],
        edgeFinishing: 'Mép thẳng dài nhất của phôi chữ nhật làm Cạnh Mũi Bậc Xéo.',
      }
    );
  }

  return {
    visibleCoreSizeCm,
    expandedCoreSquareCm,
    wallDivision3Steps: { wallA3Cm, wallB3Cm, slip30Cm },
    cutPieces,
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
  const D: Point2D = intersectTwoCircles(A, diagAD, B, outerBigBD, true);
  const C: Point2D = intersectTwoCircles(A, innerSmallAC, D, lenBackCD, true);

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
