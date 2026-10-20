/**
 * Bộ tính toán hình học thực chiến cho Phần Tròn & Cong (F03)
 * Phục vụ: Bậc tam cấp cong, Vòm cong mặt tiền, Bàn đảo cong, Cột tròn chia múi
 * Dùng thuật ngữ nghề thợ đá: Dây cung, Độ vồng (Bụng cung), Dưỡng 1:1, Phôi bao
 */

import type { StoneCutPiece } from '../../types/stone';

export interface ArcMeasureParams {
  /** Chiều dài dây căng giữa 2 đầu cung (Dây cung C, cm) */
  chordLengthCm: number;
  /** Độ vồng ở giữa bụng cung (Camber / Sagitta h, cm) */
  camberCm: number;
  /** Bản rộng mặt bậc / trán vòm cong (W, cm, mặc định: 30cm) */
  stoneWidthCm?: number;
  /** Độ dày đá (mm, mặc định: 18mm) */
  stoneThickMm?: number;
  /** Bù mép xẻ phôi bao ngoài xưởng (cm, mặc định: 2.0cm) */
  cutMarginCm?: number;
  /** Tùy chọn sinh phôi chỉ đứng cổ bậc uốn cong */
  hasRiser?: boolean;
  /** Chiều cao cổ bậc (cm) */
  riserHeightCm?: number;
  /** Bù mòi/nối hai đầu phôi cổ bậc uốn cong (cm, mặc định: 4.0cm) */
  riserMarginCm?: number;
}

export interface ArcCoordinatePoint {
  /** Khoảng cách từ đầu mút mốc dây cung (cm) */
  xCm: number;
  /** Độ vồng đo vuông góc từ dây cung lên đường cong (cm) */
  yCm: number;
  /** Ghi chú điểm (VD: Mút bắt đầu, Điểm chia 10cm, Đỉnh bụng vồng) */
  note?: string;
}

export interface ArcMeasureResult {
  chordLengthCm: number;
  camberCm: number;
  stoneWidthCm: number;
  stoneThickMm: number;
  cutMarginCm: number;
  hasRiser?: boolean;
  riserHeightCm?: number;
  riserMarginCm?: number;

  /** Bán kính cong chuẩn R (cm) */
  radiusCm: number;
  /** Bán kính cung ngoài (cm) */
  outerRadiusCm: number;
  /** Bán kính cung trong (cm) */
  innerRadiusCm: number;
  /** Góc ở tâm (độ) */
  centralAngleDeg: number;
  /** Chiều dài cung tròn thực tế L_cung (cm) */
  arcLengthCm: number;
  /** Chiều dài cung trong (cm) */
  innerArcLengthCm: number;

  /** Khổ phôi đá chữ nhật (Phôi bao) tối thiểu để xẻ viên đá cong */
  blank: {
    lengthCm: number;
    widthCm: number;
    description: string;
  };

  /** Bảng tọa độ lấy dấu dưỡng cong 1:1 theo mốc 10cm dọc dây cung */
  templatePoints: ArcCoordinatePoint[];

  /** Hướng dẫn lấy dấu vẽ dưỡng thực tế */
  craftsmanGuide: {
    canUseCompass: boolean;
    compassAdvice: string;
    templateAdvice: string;
  };

  /** Danh mục phôi cắt xẻ */
  cutPieces: StoneCutPiece[];
}

/**
 * 1. Tính toán Cung tròn từ Dây cung C và Độ vồng bụng cung h
 */
export function calcArcFromChordAndCamber(params: ArcMeasureParams): ArcMeasureResult {
  const C = Number(params.chordLengthCm);
  const h = Number(params.camberCm);
  const W = Number(params.stoneWidthCm ?? 30);
  const thickMm = Number(params.stoneThickMm ?? 18);
  const margin = Number(params.cutMarginCm ?? 2.0);

  if (!Number.isFinite(C) || !Number.isFinite(h) || C <= 0 || h <= 0) {
    throw new Error('Kích thước dây cung hoặc độ vồng không hợp lệ (phải là số dương)');
  }

  if (!Number.isFinite(W) || W <= 0) {
    throw new Error('Bản rộng đá không hợp lệ (phải là số dương lớn hơn 0)');
  }

  if (!Number.isFinite(thickMm) || thickMm <= 0) {
    throw new Error('Độ dày đá không hợp lệ (phải là số dương lớn hơn 0)');
  }

  if (!Number.isFinite(margin) || margin < 0) {
    throw new Error('Bù mép xẻ không hợp lệ (không được là số âm)');
  }

  // Công thức hình học chuẩn không làm tròn sớm: R = C^2 / (8*h) + h / 2
  const R = (C * C) / (8 * h) + h / 2;

  // Kiểm tra điều kiện hình học vành cung: bản rộng W phải nhỏ hơn bán kính cong R
  if (W >= R) {
    throw new Error(`Bản rộng đá không hợp lệ: bản rộng đá ${W}cm vượt quá bán kính cong R = ${Math.round(R * 10) / 10}cm`);
  }

  // Góc ở tâm theta = 4 * atan(2h / C)
  // Công thức này đúng cho cả cung nhỏ (h < C/2), nửa vòng (h = C/2), và cung lớn (h > C/2)
  const thetaRad = 4 * Math.atan((2 * h) / C);
  const centralAngleDeg = Math.round(((thetaRad * 180) / Math.PI) * 1000) / 1000;

  // Chiều dài cung tròn L = R * theta
  const arcLengthCm = Math.round(R * thetaRad * 10) / 10;

  // Bán kính cung trong:
  const innerRadiusCm = Math.round((R - W) * 10) / 10;
  const outerRadiusCm = Math.round(R * 10) / 10;
  const innerArcLengthCm = Math.round((R - W) * thetaRad * 10) / 10;

  // Khổ phôi đá chữ nhật (Phôi bao) ôm trọn viên đá cong:
  // Nếu cung lớn (h > R): bề ngang cực đại là 2R thay vì C
  const arcSpanX = h > R ? 2 * R : C;
  const blankLengthCm = Math.round((arcSpanX + 2 * margin) * 10) / 10;
  const blankWidthCm = Math.round((W + h + margin) * 10) / 10;

  // Bảng tọa độ lấy dấu dưỡng cong 1:1:
  // Đặt mốc x từ 0 đến C. Đỉnh bụng vồng tại x = C/2 với y = h.
  // y(x) = sqrt(R^2 - (x - C/2)^2) - (R - h)
  const templatePoints: ArcCoordinatePoint[] = [];
  const stepInterval = 10; // Cứ mỗi 10 cm

  templatePoints.push({
    xCm: 0,
    yCm: 0,
    note: 'Đầu mút mốc dây cung (Gốc 0)',
  });

  const halfC = C / 2;
  const rMinusH = R - h;

  for (let x = stepInterval; x < C; x += stepInterval) {
    const dx = x - halfC;
    const yVal = Math.sqrt(Math.max(0, R * R - dx * dx)) - rMinusH;
    const yRounded = Math.round(Math.max(0, yVal) * 10) / 10;

    let note: string | undefined;
    if (Math.abs(x - halfC) < stepInterval / 2) {
      note = 'Đỉnh bụng vồng (trung điểm dây cung)';
    }

    templatePoints.push({
      xCm: x,
      yCm: yRounded,
      note,
    });
  }

  // Luôn bổ sung điểm chính giữa C/2 nếu chưa rơi đúng vào bước 10cm
  const hasExactCenter = templatePoints.some((pt) => Math.abs(pt.xCm - halfC) < 0.05);
  if (!hasExactCenter) {
    const centerPoint: ArcCoordinatePoint = {
      xCm: Math.round(halfC * 10) / 10,
      yCm: h,
      note: 'Đỉnh bụng vồng chính giữa (Đo cao nhất)',
    };
    templatePoints.push(centerPoint);
  }

  templatePoints.push({
    xCm: C,
    yCm: 0,
    note: 'Đầu mút cuối dây cung',
  });

  // Nếu cung lớn (h > C/2), cung tròn nhô sang 2 bên ra ngoài mốc dây cung [0, C]
  // Tâm (halfC, h - R). Hai điểm cực trị nhô ra xa nhất là (halfC - R, h - R) và (halfC + R, h - R)
  if (h > halfC) {
    templatePoints.push({
      xCm: halfC - R,
      yCm: Math.max(0, Math.round((h - R) * 10) / 10),
      note: 'Điểm biên vồng xa nhất bên trái (nhô qua mốc dây)',
    });
    templatePoints.push({
      xCm: halfC + R,
      yCm: Math.max(0, Math.round((h - R) * 10) / 10),
      note: 'Điểm biên vồng xa nhất bên phải (nhô qua mốc dây)',
    });
  }

  templatePoints.sort((a, b) => a.xCm - b.xCm);

  // Hướng dẫn vẽ dưỡng
  const canUseCompass = R <= 250; // Dưới 2.5m có thể quay compa ở xưởng
  const compassAdvice = canUseCompass
    ? `Bán kính R = ${Math.round(R * 10) / 10}cm (dưới 2.5m): Có thể đóng đinh tâm trên sàn xưởng, dùng compa thanh gỗ hoặc dây thép vạch trực tiếp cung tròn lên tấm bìa/Alu.`
    : `Bán kính R = ${Math.round(R * 10) / 10}cm (quá lớn, ${Math.round((R / 100) * 10) / 10}m): Không đủ sân quay compa. Bắt buộc áp dụng Bảng tọa độ đo vồng 1:1 bên dưới để chấm điểm.`;

  let templateAdvice = '';
  if (h <= halfC) {
    templateAdvice = `Căng sợi dây thẳng dài ${C}cm trên tấm dưỡng (Alu/bìa carton). Đánh dấu các vạch 10cm, đo vuông góc lên một đoạn y tương ứng trong bảng tọa độ. Uốn nẹp nhôm/nhựa qua các đầu đinh chấm điểm và vạch đường cong mép ngoài 1:1. Dùng cữ song song lấy vào một đoạn bằng bản rộng W = ${W}cm để vạch đường cong mép trong (Bán kính mép trong R_trong = ${innerRadiusCm}cm).`;
  } else {
    const leftBulgeX = Math.round((halfC - R) * 10) / 10;
    const rightBulgeX = Math.round((halfC + R) * 10) / 10;
    const bulgeY = Math.round((h - R) * 10) / 10;
    templateAdvice = `Cung lớn (h = ${h}cm > C/2 = ${halfC}cm, Góc tâm ${centralAngleDeg}° > 180°): Đường cong phình sang 2 bên ra ngoài mốc dây cung.
- Cách 1 (Quay compa tâm thực): Đóng đinh tâm tại điểm (x = ${Math.round(halfC * 10) / 10}cm, y = ${bulgeY}cm bên dưới đỉnh vồng R = ${R}cm), dùng compa dây/thanh quay bán kính R = ${R}cm vạch mép ngoài, và quay bán kính R_trong = ${innerRadiusCm}cm vạch mép trong.
- Cách 2 (Uốn nẹp theo thứ tự chu vi đường cong): Uốn nẹp bắt đầu từ mút (0, 0) -> vòng sang cực biên trái (${leftBulgeX}cm, ${bulgeY}cm) -> qua các điểm đo vồng lên đỉnh bụng (${Math.round(halfC * 10) / 10}cm, ${h}cm) -> vòng qua cực biên phải (${rightBulgeX}cm, ${bulgeY}cm) -> về mút kết thúc (${C}cm, 0). Sau khi hoàn thành mép ngoài, dùng cữ song song vạch vào bản rộng W = ${W}cm để được đường cắt mép trong.`;
  }

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'curved_stone_blank',
      partName: `Phôi bao đá cong (Dây ${C}cm, Vồng ${h}cm)`,
      colorRole: 'primary_light',
      quantity: 1,
      blankWidthCm: blankWidthCm,
      blankLengthCm: blankLengthCm,
      markingInstructions: [
        `Khổ phôi bao chữ nhật: ${blankWidthCm}cm × ${blankLengthCm}cm.`,
        `Đã cộng bù ${margin}cm mép xẻ chống mẻ góc khi lọng theo dưỡng.`,
        `Bán kính ngoài R = ${outerRadiusCm}cm, Bán kính trong R = ${innerRadiusCm}cm.`,
      ],
      edgeFinishing: 'Cắt lọng theo dưỡng cong 1:1, mài bóng cạnh cung tròn',
    },
  ];

  const riserMargin = Number(params.riserMarginCm ?? 4.0);
  if (params.hasRiser) {
    const rHeight = Number(params.riserHeightCm);
    if (!Number.isFinite(rHeight) || rHeight <= 0) {
      throw new Error('Chiều cao cổ bậc không hợp lệ (phải là số dương lớn hơn 0)');
    }
    if (!Number.isFinite(riserMargin)) {
      throw new Error('Bù mòi nối cổ bậc không hợp lệ (phải là số hữu hạn)');
    }
    const riserBlankLen = Math.round((arcLengthCm + riserMargin) * 10) / 10;
    if (riserBlankLen <= 0) {
      throw new Error(`Chiều dài phôi cổ bậc không hợp lệ (${riserBlankLen}cm <= 0 do bù mòi quá nhỏ)`);
    }
    cutPieces.push({
      id: 'curved_riser_strip',
      partName: `Chỉ đứng cổ bậc uốn cong (Dài cung L = ${arcLengthCm}cm)`,
      colorRole: 'core_dark',
      quantity: 1,
      blankWidthCm: rHeight,
      blankLengthCm: riserBlankLen,
      markingInstructions: [
        `Chiều dài phôi cổ bậc: ${riserBlankLen}cm (chiều dài cung thực tế ${arcLengthCm}cm ${riserMargin >= 0 ? '+ ' + riserMargin : '- ' + Math.abs(riserMargin)}cm bù mòi hai đầu).`,
        'Nếu dùng đá tấm xẻ rãnh lưng để uốn cong: cự ly khía rãnh (tham khảo 1.5 - 2.0cm, độ sâu 2/3 bề dày đá) cần thử nghiệm mẫu uốn với từng dòng đá và kiểm tra độ dẻo của lưới sợi thủy tinh gia cường sau lưng đá.',
      ],
      edgeFinishing: 'Khía rãnh uốn cong hoặc chia đoạn mòi',
    });
  }

  return {
    chordLengthCm: C,
    camberCm: h,
    stoneWidthCm: W,
    stoneThickMm: thickMm,
    cutMarginCm: margin,
    hasRiser: Boolean(params.hasRiser),
    riserHeightCm: params.hasRiser ? params.riserHeightCm : undefined,
    riserMarginCm: params.hasRiser ? riserMargin : undefined,
    radiusCm: R,
    outerRadiusCm,
    innerRadiusCm,
    centralAngleDeg,
    arcLengthCm,
    innerArcLengthCm,
    blank: {
      lengthCm: blankLengthCm,
      widthCm: blankWidthCm,
      description: `Khổ phôi đá bao: Rộng ${blankWidthCm}cm × Dài ${blankLengthCm}cm`,
    },
    templatePoints,
    craftsmanGuide: {
      canUseCompass,
      compassAdvice,
      templateAdvice,
    },
    cutPieces,
  };
}

export interface CircularColumnParams {
  /** Đường kính cốt bê tông thô (cm, VD: 35cm) */
  rawDiameterCm: number;
  /** Khoảng hở bơm keo / vữa chèn (cm, mặc định: 2.0cm) */
  clearanceCm?: number;
  /** Độ dày đá hoa cương (mm, mặc định: 18mm) */
  stoneThickMm?: number;
  /** Chiều cao thân cột tròn (cm, VD: 300cm) */
  heightCm: number;
  /** Số múi nan đá ghép vòng tròn (thường là 8, 12, 16 múi) */
  facetCount: number;
}

export interface CircularColumnResult {
  finishDiameterCm: number;
  finishRadiusCm: number;
  rawDiameterCm: number;
  facetCount: number;
  heightCm: number;
  stoneThickCm: number;

  /** Góc vát nghiêng lưỡi cưa của mỗi cạnh nan đá (độ) = 180 / n */
  bladeTiltAngleDeg: number;

  /** Bề rộng nan đá ngoại tiếp (phôi thô trước khi bo tròn) */
  staveOuterWidthCm: number;
  /** Bề rộng nan đá mặt trong (tiếp giáp cốt lõi) */
  staveInnerWidthCm: number;
  /** Bản rộng phôi xẻ chữ nhật an toàn tại xưởng */
  blankWidthCm: number;

  /** Bán kính đỉnh đa giác trong */
  innerVertexRadiusCm: number;
  /** Độ dày thịt đá tối thiểu tại mối nối sau khi mài tròn */
  remainingThickAtJointCm: number;
  /** Khả thi gia công */
  canFabricate: boolean;
  isValid: boolean;

  /** Danh mục phôi cắt xẻ */
  cutPieces: StoneCutPiece[];

  /** Quy trình hướng dẫn thợ gia công cột tròn */
  craftsmanSteps: string[];
}

/**
 * 2. Chia múi nan đá ốp Cột Tròn (hoặc Cổ Bậc Cong chia múi)
 */
export function calcCircularColumnStaves(params: CircularColumnParams): CircularColumnResult {
  const rawD = Number(params.rawDiameterCm);
  const clearance = Number(params.clearanceCm ?? 2.0);
  const thickMm = Number(params.stoneThickMm ?? 18);
  const stoneThickCm = thickMm / 10;
  const heightCm = Number(params.heightCm);
  const n = Math.round(Number(params.facetCount) || 12);

  if (!Number.isFinite(rawD) || rawD <= 0) {
    throw new Error('Đường kính cốt thô không hợp lệ (phải là số dương > 0)');
  }
  if (!Number.isFinite(clearance) || clearance < 0) {
    throw new Error('Độ hở keo không hợp lệ (phải >= 0)');
  }
  if (!Number.isFinite(thickMm) || thickMm <= 0) {
    throw new Error('Độ dày đá không hợp lệ (phải > 0)');
  }
  if (!Number.isFinite(heightCm) || heightCm <= 0) {
    throw new Error('Chiều cao cột không hợp lệ (phải > 0)');
  }
  if (!Number.isFinite(n) || n < 3) {
    throw new Error('Số múi chia không hợp lệ (phải >= 3)');
  }

  // Đường kính hoàn thiện = Cốt thô + 2 x (Hở keo + Dày đá)
  const finishDiameterCm = rawD + 2 * (clearance + stoneThickCm);
  const finishRadiusCm = finishDiameterCm / 2;

  // Góc nghiêng vát cưa: Mỗi nan đá có 2 cạnh vát góc alpha = 180 / n
  // Vì tổng góc trong của đa giác n cạnh là (n - 2)*180, mỗi góc ở đỉnh là (n-2)*180/n.
  // Góc ghép líp giữa 2 nan kề nhau là 180 - (n-2)*180/n = 360 / n.
  // Lưỡi cưa vát một nửa góc đó: alpha = 180 / n.
  const bladeTiltAngleDeg = Math.round((180 / n) * 100) / 100;

  // Bề rộng nan đá ngoại tiếp (để sau khi ghép có đủ thịt mài tròn hạ cốt về finishDiameter)
  // W_out = 2 * R * tan(180 / (2 * n))
  const halfAngleRad = (Math.PI / n);

  // Kiểm tra đủ thịt đá sau khi mài tròn:
  // Đỉnh trong của đa giác nan đá cách tâm R_inner_vertex = (finishRadiusCm - stoneThickCm) / cos(pi / n).
  // Nếu R_inner_vertex >= finishRadiusCm thì mài tròn bán kính finishRadiusCm sẽ mài xuyên thủng mối ghép!
  const innerVertexRadiusCm = (finishRadiusCm - stoneThickCm) / Math.cos(halfAngleRad);
  const remainingThickAtJointCm = Math.round((finishRadiusCm - innerVertexRadiusCm) * 100) / 100;
  if (remainingThickAtJointCm <= 0) {
    throw new Error(
      `Độ dày đá ${stoneThickCm}cm không đủ thịt mài tròn cho cột ${n} múi (mép trong vượt bán kính hoàn thiện ${Math.abs(remainingThickAtJointCm)}cm, sẽ bị mài thủng mối ghép). Cần tăng số múi nan hoặc tăng bề dày đá.`
    );
  }

  const staveOuterWidthCm = Math.round(2 * finishRadiusCm * Math.tan(halfAngleRad) * 10) / 10;

  // Bề rộng nan đá mặt trong
  const innerR = Math.max(1, finishRadiusCm - stoneThickCm);
  const staveInnerWidthCm = Math.round(2 * innerR * Math.tan(halfAngleRad) * 10) / 10;

  // Bản rộng phôi xẻ chữ nhật an toàn: lấy W_out làm tròn lên 0.5cm
  const blankWidthCm = Math.round((staveOuterWidthCm + 0.5) * 10) / 10;

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'circular_column_stave',
      partName: `Nan đá ốp cột tròn (${n} múi giáp vòng)`,
      colorRole: 'primary_light',
      quantity: n,
      blankWidthCm: blankWidthCm,
      blankLengthCm: heightCm,
      markingInstructions: [
        `Xẻ ${n} thanh phôi: Bản rộng ${blankWidthCm}cm × Dài ${heightCm}cm.`,
        `Nghiêng lưỡi cưa máy đúng ${bladeTiltAngleDeg}° vát cả 2 cạnh dài dọc thân thanh đá.`,
        `Bản rộng mặt ngoài sau khi vát cưa: ${staveOuterWidthCm}cm; mặt trong: ${staveInnerWidthCm}cm.`,
      ],
      edgeFinishing: `Vát cưa nghiêng ${bladeTiltAngleDeg}° hai cạnh dài dọc thân`,
    },
  ];

  const craftsmanSteps = [
    `Bước 1 — Kiểm tra cốt bê tông: Dùng dây dọi kiểm tra độ nghiêng của cốt trụ tròn D = ${rawD}cm, đảm bảo khoảng hở keo tối thiểu ${clearance}cm quanh chu vi.`,
    `Bước 2 — Cắt nan và vát mòi: Xẻ đủ ${n} thanh đá phôi rộng ${blankWidthCm}cm, nghiêng lưỡi cưa ${bladeTiltAngleDeg}° vát đều 2 cạnh bên.`,
    `Bước 3 — Ghép thử khô vòng tròn tại xưởng: Dùng đai siết thép hoặc băng keo sợi thủy tinh bó ráp khô ${n} nan quanh vành dưỡng tròn để kiểm tra độ khít mí của các đường vát mòi trước khi chuyển ra công trình.`,
    `Bước 4 — Dựng nan vào cột tại công trình: Quét hồ dầu xi măng/keo dán đá, dựng từng nan đá áp vào cốt bê tông, dùng đai siết ống inox siết chặt quanh thân cột cách nhau 50cm.`,
    `Bước 5 — Mài tròn và đánh bóng hoàn thiện: Tháo đai siết sau khi keo dán đông kết hoàn toàn (thời gian đông kết tham khảo 12 - 24h tùy nhiệt độ môi trường và chỉ dẫn kỹ thuật của nhà sản xuất keo Epoxy). Dùng máy mài cầm tay lắp đĩa mài hạ gờ các đỉnh đa giác, bo tròn đều thân cột theo dưỡng tròn rồi đánh bóng mịn.`,
  ];

  return {
    finishDiameterCm,
    finishRadiusCm,
    rawDiameterCm: rawD,
    facetCount: n,
    heightCm,
    stoneThickCm,
    bladeTiltAngleDeg,
    staveOuterWidthCm,
    staveInnerWidthCm,
    blankWidthCm,
    innerVertexRadiusCm: Math.round(innerVertexRadiusCm * 100) / 100,
    remainingThickAtJointCm,
    canFabricate: true,
    isValid: true,
    cutPieces,
    craftsmanSteps,
  };
}
