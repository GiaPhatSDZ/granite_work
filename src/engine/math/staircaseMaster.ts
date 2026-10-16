import type { StoneCutPiece, GeometryValidation } from '../../types/stone';

const DEG_TO_RAD = Math.PI / 180;
const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface TwoFlightStairInput {
  // 1. Thông số Tổng Cốt & Đá
  totalHeightYCm: number;       // Y - Tổng chiều cao từ nền lên mặt sàn lầu 1 (VD: 340 cm)
  totalStepsC: number;          // C - Tổng số bậc toàn cầu thang (VD: 21 bậc)
  stoneThicknessZCm: number;    // Z - Độ dày tấm đá mặt bậc (VD: 1.8 cm hoặc 2.0 cm)
  nosingFCm: number;            // F - Độ lơi mũi bậc (VD: 2.0 cm)
  overlapGCm: number;           // G - Độ gối dưới chân cổ bậc trên (VD: 2.0 cm)

  // 2. Thông số Vế 1 (Từ Nền lên Chiếu Nghỉ)
  v1StepCount: number;          // n1 - Số mặt bậc cần chia ở Vế 1 (VD: 9 mặt bậc)
  v1RawConcreteLengthCm: number;// L1 - Chiều dài kéo thước từ CẠNH BÊ TÔNG CHIẾU NGHỈ xuống mặt ngoài Cổ bậc 1
  v1RiserGapOffsetCm: number;   // c1 - Khoảng hở cổ bậc tại cạnh bê tông chiếu nghỉ để lập Mốc 0 (VD: 3.0 cm)
  v1FlightWidthECm: number;     // E1 - Chiều rộng bản thang Vế 1 (VD: 90 cm)

  // 3. Thông số Vế 2 (Từ Chiếu Nghỉ lên Sàn Lầu 1)
  v2StepCount: number;          // n2 - Số mặt bậc cần chia ở Vế 2 (VD: 9 mặt bậc)
  v2RawConcreteLengthCm: number;// L2 - Chiều dài kéo thước từ CẠNH BÊ TÔNG SÀN LẦU 1 xuống Cổ bậc đầu Vế 2
  v2RiserGapOffsetCm: number;   // c2 - Khoảng hở cổ bậc tại cạnh bê tông sàn lầu 1 để lập Mốc 0 (VD: 3.0 cm)
  v2FlightWidthECm: number;     // E2 - Chiều rộng bản thang Vế 2 (VD: 90 cm)

  // 4. Thông số Chiếu Nghỉ (Liên kết Vế 1 & Vế 2)
  landingStepCountP: number;    // P / CP - Số bậc tại chiếu nghỉ (1 = Phẳng, 2 = 2 tam giác, 3 = 3 tam giác)
  landingMeasuredDiagCm: number;// Đường chéo kiểm tra độ vuông góc của chiếu nghỉ (theo tam giác 60-80-100cm)
}

export function calcTwoFlightStairMaster(input: TwoFlightStairInput) {
  const {
    totalHeightYCm,
    totalStepsC,
    stoneThicknessZCm,
    nosingFCm,
    overlapGCm,
    v1StepCount,
    v1RawConcreteLengthCm,
    v1RiserGapOffsetCm,
    v1FlightWidthECm,
    v2StepCount,
    v2RawConcreteLengthCm,
    v2RiserGapOffsetCm,
    v2FlightWidthECm,
    landingStepCountP,
    landingMeasuredDiagCm,
  } = input;

  const errors: string[] = [];
  if (!Number.isFinite(totalHeightYCm) || totalHeightYCm <= 0) errors.push('Tổng chiều cao thang phải > 0');
  if (!Number.isInteger(totalStepsC) || totalStepsC < 1) errors.push('Tổng số bậc thang phải là số nguyên >= 1');
  if (!Number.isInteger(v1StepCount) || v1StepCount < 1) errors.push('Số bậc Vế 1 phải >= 1');
  if (!Number.isInteger(v2StepCount) || v2StepCount < 1) errors.push('Số bậc Vế 2 phải >= 1');
  if (v1RawConcreteLengthCm <= v1RiserGapOffsetCm) errors.push('Chiều dài đo thô Vế 1 phải lớn hơn khoảng hở cổ bậc c1');
  if (v2RawConcreteLengthCm <= v2RiserGapOffsetCm) errors.push('Chiều dài đo thô Vế 2 phải lớn hơn khoảng hở cổ bậc c2');

  const validation: GeometryValidation = {
    isValid: errors.length === 0,
    errors,
    warnings: [],
  };

  if (!validation.isValid) {
    return {
      stepRiseHCm: 0,
      riserStoneCutHeightCm: 0,
      v1NetTotalRunCm: 0,
      v1StepRunCm: 0,
      v1CutWidthCm: 0,
      v1TapeMarksFromConcreteCm: [],
      v2NetTotalRunCm: 0,
      v2StepRunCm: 0,
      v2CutWidthCm: 0,
      v2TapeMarksFromConcreteCm: [],
      blondelV1Cm: 0,
      blondelV2Cm: 0,
      slopeV1Deg: 0,
      slopeV2Deg: 0,
      landingAngleDeg: 90,
      landingSkewOffsetCm: 0,
      landingStepCountP,
      cutPieces: [] as StoneCutPiece[],
      validation,
    };
  }

  // 1. Tính Cao Độ (Tổng Cốt) & Khổ Cắt Đá Cổ Bậc
  const stepRiseHCm = round2(totalHeightYCm / Math.max(1, totalStepsC));
  const riserStoneCutHeightCm = round2(stepRiseHCm - stoneThicknessZCm);

  // 2. Tính Chia Mặt Bậc VẾ 1 (Trừ khoảng hở cổ bậc c1 tại cạnh bê tông chiếu nghỉ)
  const v1NetTotalRunCm = round1(v1RawConcreteLengthCm - v1RiserGapOffsetCm);
  const v1StepRunCm = round2(v1NetTotalRunCm / Math.max(1, v1StepCount));
  const v1CutWidthCm = round1(v1StepRunCm + nosingFCm + overlapGCm);

  // Mốc vạch mực trên thước khi đầu thước chạm vào cạnh bê tông chiếu nghỉ
  const v1TapeMarksFromConcreteCm: number[] = [];
  for (let i = 0; i <= v1StepCount; i++) {
    v1TapeMarksFromConcreteCm.push(round1(v1RiserGapOffsetCm + i * v1StepRunCm));
  }

  // 3. Tính Chia Mặt Bậc VẾ 2 (Trừ khoảng hở cổ bậc c2 tại cạnh bê tông sàn lầu 1)
  const v2NetTotalRunCm = round1(v2RawConcreteLengthCm - v2RiserGapOffsetCm);
  const v2StepRunCm = round2(v2NetTotalRunCm / Math.max(1, v2StepCount));
  const v2CutWidthCm = round1(v2StepRunCm + nosingFCm + overlapGCm);

  const v2TapeMarksFromConcreteCm: number[] = [];
  for (let i = 0; i <= v2StepCount; i++) {
    v2TapeMarksFromConcreteCm.push(round1(v2RiserGapOffsetCm + i * v2StepRunCm));
  }

  // 4. Kiểm tra Công thức Kỹ sư Xây dựng (Blondel: 2*h + d = 63 +- 3cm) & Góc nghiêng thang
  const blondelV1Cm = round1(2 * stepRiseHCm + v1StepRunCm);
  const blondelV2Cm = round1(2 * stepRiseHCm + v2StepRunCm);
  const slopeV1Deg = round1(Math.atan2(stepRiseHCm, v1StepRunCm) * (180 / Math.PI));
  const slopeV2Deg = round1(Math.atan2(stepRiseHCm, v2StepRunCm) * (180 / Math.PI));

  // 5. Kiểm tra Độ Vuông Góc của Bản Thang & Chiếu Nghỉ (Tam giác 60-80-100cm)
  const cosLanding = (60 * 60 + 80 * 80 - landingMeasuredDiagCm * landingMeasuredDiagCm) / (2 * 60 * 80);
  const landingAngleDeg = round1(Math.acos(Math.max(-1, Math.min(1, cosLanding))) * (180 / Math.PI));
  const landingSkewOffsetCm = round1(v1FlightWidthECm * Math.tan((landingAngleDeg - 90) * DEG_TO_RAD));

  // 6. Xuất Danh Sách Phôi Đá (StoneCutPiece[])
  const cutPieces: StoneCutPiece[] = [
    {
      id: 'riser_all',
      partName: `Đá Cổ Bậc Toàn Cầu Thang (${totalStepsC} bậc)`,
      colorRole: 'riser',
      quantity: totalStepsC,
      blankWidthCm: riserStoneCutHeightCm,
      blankLengthCm: Math.max(v1FlightWidthECm, v2FlightWidthECm),
      markingInstructions: [
        `Tổng cốt Y = ${totalHeightYCm} cm ÷ ${totalStepsC} bậc = Cao mỗi bậc ${stepRiseHCm} cm.`,
        `Trừ độ dày đá mặt bậc Z (${stoneThicknessZCm} cm) → Khổ rộng Đá Cổ Bậc phải cắt = ${riserStoneCutHeightCm} cm.`,
      ],
      edgeFinishing: 'Cắt thẳng vuông cạnh, ốp lọt dưới mũi bậc trên.',
    },
    {
      id: 'v1_treads',
      partName: `Mặt Bậc Vế 1 (Từ Nền lên Chiếu Nghỉ - ${v1StepCount} bậc)`,
      colorRole: 'primary_light',
      quantity: v1StepCount,
      blankWidthCm: v1CutWidthCm,
      blankLengthCm: v1FlightWidthECm,
      markingInstructions: [
        `Đặt đầu thước chạm cạnh bê tông Chiếu nghỉ, lấy Mốc 0 tại c1 = ${v1RiserGapOffsetCm} cm (khoảng hở cổ bậc).`,
        `Chia thông thủy mỗi bậc d1 = (${v1RawConcreteLengthCm} - ${v1RiserGapOffsetCm}) ÷ ${v1StepCount} = ${v1StepRunCm} cm.`,
        `Mốc thước từ bê tông chiếu nghỉ kéo xuống: [${v1TapeMarksFromConcreteCm.join(' → ')} cm].`,
        `Khổ đá cắt = ${v1StepRunCm} (chia) + ${nosingFCm} (lơi) + ${overlapGCm} (gối) = ${v1CutWidthCm} cm.`,
      ],
      edgeFinishing: `Mài bóng / líp mòi mũi bậc dài ${v1FlightWidthECm} cm.`,
    },
    {
      id: 'v2_treads',
      partName: `Mặt Bậc Vế 2 (Từ Chiếu Nghỉ lên Sàn Lầu 1 - ${v2StepCount} bậc)`,
      colorRole: 'primary_light',
      quantity: v2StepCount,
      blankWidthCm: v2CutWidthCm,
      blankLengthCm: v2FlightWidthECm,
      markingInstructions: [
        `Đặt đầu thước chạm cạnh bê tông Sàn Lầu 1 (SP), lấy Mốc 0 tại c2 = ${v2RiserGapOffsetCm} cm.`,
        `Chia thông thủy mỗi bậc d2 = (${v2RawConcreteLengthCm} - ${v2RiserGapOffsetCm}) ÷ ${v2StepCount} = ${v2StepRunCm} cm.`,
        `Mốc thước từ bê tông Sàn Lầu 1 kéo xuống: [${v2TapeMarksFromConcreteCm.join(' → ')} cm].`,
        `Khổ đá cắt = ${v2StepRunCm} (chia) + ${nosingFCm} (lơi) + ${overlapGCm} (gối) = ${v2CutWidthCm} cm.`,
      ],
      edgeFinishing: `Mài bóng / líp mòi mũi bậc dài ${v2FlightWidthECm} cm.`,
    },
  ];

  return {
    stepRiseHCm,
    riserStoneCutHeightCm,
    v1NetTotalRunCm,
    v1StepRunCm,
    v1CutWidthCm,
    v1TapeMarksFromConcreteCm,
    v2NetTotalRunCm,
    v2StepRunCm,
    v2CutWidthCm,
    v2TapeMarksFromConcreteCm,
    blondelV1Cm,
    blondelV2Cm,
    slopeV1Deg,
    slopeV2Deg,
    landingAngleDeg,
    landingSkewOffsetCm,
    landingStepCountP,
    cutPieces,
    validation,
  };
}

/**
 * Thuật toán Cầu Thang Xoắn Ốc (Spiral Staircase) chuẩn theo sơ đồ W1, W2, h, alpha, D1, D2
 */
export function calcSpiralStaircaseMaster(params: {
  totalHeightHCm: number;    // H - Chiều cao cầu thang (cm)
  outerDiameterD1Cm: number; // D1 - Đường kính bên ngoài (cm, VD: 200 cm)
  innerDiameterD2Cm: number; // D2 - Đường kính trụ bên trong (cm, VD: 20 cm)
  stepCountC: number;        // C - Số bậc (VD: 16 bậc)
  rotationAngleADeg: number; // A - Tổng góc quay thang (VD: 270° hoặc 360°)
  stoneThicknessZCm: number; // Z - Độ dày đá mặt bậc (VD: 2.0 cm)
  nosingFCm: number;         // Độ lơi mũi trước (VD: 2.0 cm)
  overlapGCm: number;        // Độ gối dưới cổ bậc trên (VD: 2.0 cm)
}) {
  const {
    totalHeightHCm,
    outerDiameterD1Cm,
    innerDiameterD2Cm,
    stepCountC,
    rotationAngleADeg,
    stoneThicknessZCm,
    nosingFCm,
    overlapGCm,
  } = params;

  const errors: string[] = [];
  if (!Number.isFinite(totalHeightHCm) || totalHeightHCm <= 0) errors.push('Chiều cao thang phải > 0');
  if (outerDiameterD1Cm <= innerDiameterD2Cm) errors.push('Đường kính ngoài D1 phải lớn hơn đường kính trụ trong D2');
  if (!Number.isInteger(stepCountC) || stepCountC < 1) errors.push('Số bậc phải là số nguyên >= 1');

  const validation: GeometryValidation = {
    isValid: errors.length === 0,
    errors,
    warnings: [],
  };

  if (!validation.isValid) {
    return {
      stepLengthHCm: 0,
      stepAngleAlphaDeg: 0,
      stepRiseCm: 0,
      riserCutHeightCm: 0,
      chordW1NetCm: 0,
      blankStageWidthW2Cm: 0,
      centerWalkDepthCm: 0,
      innerSmallWidthCm: 0,
      cutPieces: [] as StoneCutPiece[],
      validation,
    };
  }

  const rOuter = outerDiameterD1Cm / 2;
  const rInner = innerDiameterD2Cm / 2;
  const stepLengthHCm = round1(rOuter - rInner); // h - Chiều dài bước thang (khuyến nghị >= 80cm)
  const stepAngleAlphaDeg = round2(rotationAngleADeg / Math.max(1, stepCountC));
  const alphaRad = stepAngleAlphaDeg * DEG_TO_RAD;

  // Chiều cao mỗi bậc và đá cổ bậc
  const stepRiseCm = round2(totalHeightHCm / Math.max(1, stepCountC));
  const riserCutHeightCm = round2(stepRiseCm - stoneThicknessZCm);

  // W1: Dây cung phần rộng nhất của bậc thang thông thủy
  const chordW1NetCm = round1(2 * rOuter * Math.sin(alphaRad / 2));
  // W2: Chiều rộng của giai đoạn phôi đá chữ nhật (Cộng lơi mũi + gối cổ + độ vồng cung ngoài)
  const camberOuterCm = round1(rOuter * (1 - Math.cos(alphaRad / 2)));
  const blankStageWidthW2Cm = round1(chordW1NetCm + nosingFCm + overlapGCm + camberOuterCm);

  // Độ sâu bước chân tại trung tâm (đường đi bộ) để kiểm tra tiêu chuẩn >= 20-25cm
  const rCenter = (rOuter + rInner) / 2;
  const centerWalkDepthCm = round1(rCenter * alphaRad);
  const innerSmallWidthCm = round1(2 * rInner * Math.sin(alphaRad / 2) + nosingFCm + overlapGCm);

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'spiral_tread',
      partName: `Mặt Bậc Cầu Thang Xoắn Ốc (Góc mở α = ${stepAngleAlphaDeg}°)`,
      colorRole: 'primary_light',
      quantity: stepCountC,
      blankWidthCm: blankStageWidthW2Cm,
      blankLengthCm: round1(stepLengthHCm + 3.0),
      markingInstructions: [
        `h (Chiều dài bậc thang từ trụ ra mép ngoài) = ${stepLengthHCm} cm.`,
        `W1 (Phần rộng nhất thông thủy) = ${chordW1NetCm} cm | Đầu nhỏ sát trụ trong (đã +lơi/gối) = ${innerSmallWidthCm} cm.`,
        `W2 (Chiều rộng giai đoạn phôi đá chữ nhật cần xẻ) = ${blankStageWidthW2Cm} cm (Đã cộng lơi ${nosingFCm}cm, gối ${overlapGCm}cm và độ vồng ${camberOuterCm}cm).`,
      ],
      edgeFinishing: 'Lượn tròn cạnh lưng ngoài theo bán kính R1 = D1/2; mài bóng mũi bậc.',
    },
  ];

  return {
    stepLengthHCm,
    stepAngleAlphaDeg,
    stepRiseCm,
    riserCutHeightCm,
    chordW1NetCm,
    blankStageWidthW2Cm,
    centerWalkDepthCm,
    innerSmallWidthCm,
    cutPieces,
    validation,
  };
}
