/**
 * Bộ tính toán và bóc tách phôi đá chuyên sâu cho Cột vuông, Chân cột giật cấp và Mặt tiền đá hoa cương (F02)
 * Kèm theo quy trình thi công thực chiến chuẩn nghề thợ đá
 */

import type { StoneCutPiece } from '../../types/stone';

export type CornerJointType = 'miter_45' | 'butt_overlap'; // Líp mòi 45 độ | Ghép chồng mí (bắt cạnh)

export interface SquareColumnParams {
  /** Chiều rộng cốt bê tông thô (cm) */
  rawWidthCm: number;
  /** Chiều sâu cốt bê tông thô (cm) */
  rawDepthCm: number;
  /** Khoảng hở bơm keo / bắt bát râu inox (cm, mặc định: 2.0cm) */
  clearanceCm?: number;
  /** Độ dày đá hoa cương (mm, mặc định: 18mm) */
  stoneThickMm?: number;
  /** Chiều cao thân cột (cm) */
  heightCm: number;
  /** Kiểu ghép cạnh góc cột (mặc định: 'miter_45') */
  cornerJoint?: CornerJointType;
  /** Trừ lùi mũi líp 45 độ để mài vát không bị mẻ cạnh (mm, mặc định: 1.0mm) */
  miterPullbackMm?: number;

  /** Cấu hình Chân Cột (Đế cột giật cấp) */
  hasBase?: boolean;
  /** Số cấp đế chân cột (1 cấp hoặc 2 cấp) */
  baseTierCount?: 1 | 2;
  /** Chiều cao cấp 1 dưới cùng (cm, mặc định: 15cm) */
  baseTier1HeightCm?: number;
  /** Độ nhô ra khỏi thân cột của cấp 1 (cm, mặc định: 5.0cm) */
  baseTier1FlareCm?: number;
  /** Chiều cao cấp 2 (cm, mặc định: 10cm) */
  baseTier2HeightCm?: number;
  /** Độ nhô ra khỏi thân cột của cấp 2 (cm, mặc định: 2.5cm) */
  baseTier2FlareCm?: number;
  /** Có nắp đậy chân cột trên cùng (mặc định: true) */
  hasBaseCap?: boolean;
  /** Có nẹp mặt vai ngang giật giữa cấp 1 và cấp 2 (mặc định: true khi 2 cấp) */
  hasTier1Shoulder?: boolean;
  /** Bù mòi nẹp vai và nắp đậy đế cột (cm, mặc định: 2.0cm) */
  baseCapMarginCm?: number;
}

export interface SquareColumnResult {
  finishWidthCm: number;
  finishDepthCm: number;
  heightCm: number;
  cornerJoint: CornerJointType;
  stoneThickCm: number;
  clearanceCm: number;

  /** Kích thước phôi tấm mặt trước & sau */
  frontBackPieceWidthCm: number;
  /** Kích thước phôi tấm mặt hông trái & phải */
  sidePieceWidthCm: number;

  /** Kích thước chân cột giật cấp */
  baseConfig?: {
    tier1: { widthCm: number; depthCm: number; heightCm: number; flareCm: number };
    tier2?: { widthCm: number; depthCm: number; heightCm: number; flareCm: number };
    shoulder?: { widthCm: number; depthCm: number; flareStepCm: number };
    capWidthCm: number;
    capDepthCm: number;
  };

  /** Danh sách phôi xẻ tại xưởng */
  cutPieces: StoneCutPiece[];
  /** Quy trình thi công thực chiến từng bước cho thợ */
  craftsmanGuidelines: string[];
}

export function calcSquareColumnAndBase(params: SquareColumnParams): SquareColumnResult {
  const rawWidthCm = Number(params.rawWidthCm);
  const rawDepthCm = Number(params.rawDepthCm);
  const clearanceCm = Number(params.clearanceCm ?? 2.0);
  const stoneThickMm = Number(params.stoneThickMm ?? 18);
  const rawHeight = Number(params.heightCm);

  if (
    !Number.isFinite(rawWidthCm) ||
    !Number.isFinite(rawDepthCm) ||
    rawWidthCm <= 0 ||
    rawDepthCm <= 0 ||
    !Number.isFinite(stoneThickMm) ||
    stoneThickMm <= 0 ||
    !Number.isFinite(clearanceCm) ||
    clearanceCm < 0
  ) {
    throw new Error('Kích thước cốt cột hoặc độ dày đá không hợp lệ (phải là số dương)');
  }

  if (!Number.isFinite(rawHeight) || rawHeight <= 0) {
    throw new Error('Chiều cao cột không hợp lệ (phải lớn hơn 0)');
  }

  const stoneThickCm = stoneThickMm / 10;
  const heightCm = rawHeight;
  const cornerJoint = params.cornerJoint || 'miter_45';
  const miterPullbackCm = Math.round(((params.miterPullbackMm ?? 1.0) / 10) * 100) / 100;

  // Kích thước phủ bì hoàn thiện của thân cột: Cốt thô + 2 x (Khoảng hở keo + Dày đá)
  const finishWidthCm = Math.round((rawWidthCm + 2 * (clearanceCm + stoneThickCm)) * 10) / 10;
  const finishDepthCm = Math.round((rawDepthCm + 2 * (clearanceCm + stoneThickCm)) * 10) / 10;

  let frontBackPieceWidthCm = finishWidthCm;
  let sidePieceWidthCm = finishDepthCm;

  if (cornerJoint === 'miter_45') {
    // Ghép líp mòi 45 độ: cả 4 mặt cắt theo kích thước phủ bì (trừ lùi mài vát nhẹ nếu có)
    frontBackPieceWidthCm = Math.round((finishWidthCm - 2 * miterPullbackCm) * 10) / 10;
    sidePieceWidthCm = Math.round((finishDepthCm - 2 * miterPullbackCm) * 10) / 10;
  } else {
    // Ghép chồng mí (bắt cạnh): Mặt trước & sau phủ bì, 2 mặt hông lọt lòng trừ 2 x dày đá
    frontBackPieceWidthCm = finishWidthCm;
    sidePieceWidthCm = Math.round((finishDepthCm - 2 * stoneThickCm) * 10) / 10;
  }

  const cutPieces: StoneCutPiece[] = [
    {
      id: 'column_body_front_back',
      partName: 'Thân cột: Mặt Trước & Mặt Sau',
      colorRole: 'primary_light',
      quantity: 2,
      blankWidthCm: frontBackPieceWidthCm,
      blankLengthCm: heightCm,
      markingInstructions: [
        `Khổ phôi: Rộng ${frontBackPieceWidthCm}cm × Dài ${heightCm}cm.`,
        cornerJoint === 'miter_45'
          ? `Cắt líp mòi 45° cả 2 cạnh dài dọc thân cột (lùi mũi ${miterPullbackCm * 10}mm chống mẻ).`
          : 'Cắt vuông cạnh, là tấm mặt tiền phủ bì ôm trùm 2 tấm hông.',
      ],
      edgeFinishing: cornerJoint === 'miter_45' ? 'Líp mòi 45° hai cạnh dài' : 'Mài bóng cạnh tiếp giáp',
    },
    {
      id: 'column_body_sides',
      partName: 'Thân cột: Mặt Hông Trái & Phải',
      colorRole: 'primary_light',
      quantity: 2,
      blankWidthCm: sidePieceWidthCm,
      blankLengthCm: heightCm,
      markingInstructions: [
        `Khổ phôi: Rộng ${sidePieceWidthCm}cm × Dài ${heightCm}cm.`,
        cornerJoint === 'miter_45'
          ? `Cắt líp mòi 45° cả 2 cạnh dài dọc thân cột để khớp với mặt trước/sau.`
          : `Cắt thẳng lọt lòng (đã trừ 2 × độ dày đá ${stoneThickCm}cm = ${Math.round(2 * stoneThickCm * 10) / 10}cm).`,
      ],
      edgeFinishing: cornerJoint === 'miter_45' ? 'Líp mòi 45° hai cạnh dài' : 'Cắt thẳng vuông cạnh',
    },
  ];

  // Xử lý Chân Cột Giật Cấp
  let baseConfig: SquareColumnResult['baseConfig'];
  if (params.hasBase) {
    const tierCount = params.baseTierCount ?? 2;
    const t1H = Math.max(5, Number(params.baseTier1HeightCm ?? 15));
    const t1Flare = Math.max(1, Number(params.baseTier1FlareCm ?? 5.0));
    const t1W = Math.round((finishWidthCm + 2 * t1Flare) * 10) / 10;
    const t1D = Math.round((finishDepthCm + 2 * t1Flare) * 10) / 10;

    let t2W = 0;
    let t2D = 0;
    let t2H = 0;
    let t2Flare = 0;

    // Phôi cấp 1 (Đế dưới cùng)
    cutPieces.push({
      id: 'base_tier1_front_back',
      partName: 'Chân cột cấp 1: Mặt trước & sau',
      colorRole: 'core_dark',
      quantity: 2,
      blankWidthCm: t1W,
      blankLengthCm: t1H,
      markingInstructions: [`Phôi đế cấp 1: Dài ${t1W}cm × Cao ${t1H}cm, líp 45° 2 đầu hồi.`],
      edgeFinishing: 'Líp mòi 45° hai cạnh đứng và cạnh trên',
    });
    cutPieces.push({
      id: 'base_tier1_sides',
      partName: 'Chân cột cấp 1: Hai mặt hông',
      colorRole: 'core_dark',
      quantity: 2,
      blankWidthCm: t1D,
      blankLengthCm: t1H,
      markingInstructions: [`Phôi đế cấp 1 mặt hông: Dài ${t1D}cm × Cao ${t1H}cm, líp 45° 2 đầu hồi.`],
      edgeFinishing: 'Líp mòi 45° hai cạnh đứng và cạnh trên',
    });

    if (tierCount === 2) {
      t2H = Math.max(5, Number(params.baseTier2HeightCm ?? 10));
      t2Flare = Math.max(0.5, Number(params.baseTier2FlareCm ?? 2.5));
      t2W = Math.round((finishWidthCm + 2 * t2Flare) * 10) / 10;
      t2D = Math.round((finishDepthCm + 2 * t2Flare) * 10) / 10;

      cutPieces.push({
        id: 'base_tier2_front_back',
        partName: 'Chân cột cấp 2: Mặt trước & sau',
        colorRole: 'core_dark',
        quantity: 2,
        blankWidthCm: t2W,
        blankLengthCm: t2H,
        markingInstructions: [`Phôi đế cấp 2: Dài ${t2W}cm × Cao ${t2H}cm, líp mòi 45°.`],
        edgeFinishing: 'Líp mòi 45° hai cạnh đứng và cạnh trên',
      });
      cutPieces.push({
        id: 'base_tier2_sides',
        partName: 'Chân cột cấp 2: Hai mặt hông',
        colorRole: 'core_dark',
        quantity: 2,
        blankWidthCm: t2D,
        blankLengthCm: t2H,
        markingInstructions: [`Phôi đế cấp 2 mặt hông: Dài ${t2D}cm × Cao ${t2H}cm, líp mòi 45°.`],
        edgeFinishing: 'Líp mòi 45° hai cạnh đứng và cạnh trên',
      });

      // Phôi nẹp mặt vai ngang giật giữa cấp 1 và cấp 2 (che phủ mặt vai gián tiếp)
      const shoulderFlare = Math.round((t1Flare - t2Flare) * 10) / 10;
      const capMargin = Number(params.baseCapMarginCm ?? 2.0);
      if (!Number.isFinite(capMargin)) {
        throw new Error('Độ bù mòi xẻ nẹp/nắp không hợp lệ (phải là số hữu hạn).');
      }
      if (shoulderFlare > 0 && params.hasTier1Shoulder !== false) {
        const shoulderW = Math.round((shoulderFlare + capMargin) * 10) / 10;
        const shoulderLenFB = Math.round((t1W + capMargin) * 10) / 10;
        const shoulderLenS = Math.round((t1D + capMargin) * 10) / 10;
        if (shoulderW <= 0 || shoulderLenFB <= 0 || shoulderLenS <= 0) {
          throw new Error(`Độ bù mòi (${capMargin}cm) làm kích thước phôi nẹp vai không hợp lệ (nhỏ hơn hoặc bằng 0).`);
        }
        cutPieces.push({
          id: 'base_tier1_shoulder_front_back',
          partName: 'Mặt vai ngang cấp 1: Trước & sau (2 thanh)',
          colorRole: 'core_dark',
          quantity: 2,
          blankWidthCm: shoulderW,
          blankLengthCm: shoulderLenFB,
          markingInstructions: [
            `Cắt 2 thanh nẹp mặt vai trước/sau: Dài ${shoulderLenFB}cm (phủ bì ${t1W}cm + ${capMargin}cm bù mòi 45°).`,
            `Bản rộng che vai ${shoulderW}cm (độ giật ${shoulderFlare}cm + ${capMargin}cm bù mí). Mặt bóng quay lên trên, líp 45° mép ngoài khớp cấp 1, mép trong giáp chân cấp 2.`,
          ],
          edgeFinishing: 'Líp mòi 45° hai đầu, líp mép ngoài tiếp giáp cấp 1',
        });
        cutPieces.push({
          id: 'base_tier1_shoulder_sides',
          partName: 'Mặt vai ngang cấp 1: Hai bên hông (2 thanh)',
          colorRole: 'core_dark',
          quantity: 2,
          blankWidthCm: shoulderW,
          blankLengthCm: shoulderLenS,
          markingInstructions: [
            `Cắt 2 thanh nẹp mặt vai hai bên hông: Dài ${shoulderLenS}cm (phủ bì ${t1D}cm + ${capMargin}cm bù mòi 45°).`,
            `Bản rộng che vai ${shoulderW}cm. Líp 45° hai đầu.`,
          ],
          edgeFinishing: 'Líp mòi 45° hai đầu, líp mép ngoài tiếp giáp cấp 1',
        });
      }
    }

    // Tấm nắp đậy chân cột (mặt bằng nằm ngang đậy lên đế, khoét lỗ ôm thân cột)
    const capW = tierCount === 2 ? t2W : t1W;
    const capD = tierCount === 2 ? t2D : t1D;
    const capMargin = Number(params.baseCapMarginCm ?? 2.0);
    if (!Number.isFinite(capMargin)) {
      throw new Error('Độ bù mòi xẻ nẹp/nắp không hợp lệ (phải là số hữu hạn).');
    }
    if (params.hasBaseCap !== false) {
      const capFlare = tierCount === 2 ? t2Flare : t1Flare;
      const capWidth = Math.round((capFlare + capMargin) * 10) / 10;
      const capLenFB = Math.round((capW + capMargin) * 10) / 10;
      const capLenS = Math.round((capD + capMargin) * 10) / 10;
      if (capWidth <= 0 || capLenFB <= 0 || capLenS <= 0) {
        throw new Error(`Độ bù mòi (${capMargin}cm) làm kích thước phôi nắp đậy chân cột không hợp lệ (nhỏ hơn hoặc bằng 0).`);
      }
      cutPieces.push({
        id: 'base_cap_front_back',
        partName: 'Nắp đậy chân cột: Mặt trước & sau (2 thanh)',
        colorRole: 'core_dark',
        quantity: 2,
        blankWidthCm: capWidth,
        blankLengthCm: capLenFB,
        markingInstructions: [
          `Cắt 2 thanh nắp đậy mặt trước/sau: Dài ${capLenFB}cm (phủ bì ${capW}cm + ${capMargin}cm bù mòi 45°).`,
          `Mặt bóng quay lên trên, mài vát bóng cạnh ngoài giáp với mặt đứng của đế cột.`,
        ],
        edgeFinishing: 'Líp mòi 45° hai đầu, vát bóng cạnh ngoài',
      });
      cutPieces.push({
        id: 'base_cap_sides',
        partName: 'Nắp đậy chân cột: Hai bên hông (2 thanh)',
        colorRole: 'core_dark',
        quantity: 2,
        blankWidthCm: capWidth,
        blankLengthCm: capLenS,
        markingInstructions: [
          `Cắt 2 thanh nắp đậy hai bên hông: Dài ${capLenS}cm (phủ bì ${capD}cm + ${capMargin}cm bù mòi 45°).`,
          `Mặt bóng quay lên trên, mài vát bóng cạnh ngoài giáp với mặt đứng của đế cột.`,
        ],
        edgeFinishing: 'Líp mòi 45° hai đầu, vát bóng cạnh ngoài',
      });
    }

    baseConfig = {
      tier1: { widthCm: t1W, depthCm: t1D, heightCm: t1H, flareCm: t1Flare },
      ...(tierCount === 2
        ? {
            tier2: { widthCm: t2W, depthCm: t2D, heightCm: t2H, flareCm: t2Flare },
            shoulder: { widthCm: t1W, depthCm: t1D, flareStepCm: Math.round((t1Flare - t2Flare) * 10) / 10 },
          }
        : {}),
      capWidthCm: capW,
      capDepthCm: capD,
    };
  }

  const craftsmanGuidelines = [
    'Bước 1 — Thả dây dọi 4 góc: Căng dây dọi lấy tim cốt bê tông thô, kiểm tra độ nghiêng vặn của cốt để chừa khoảng hở keo tối thiểu 2.0cm.',
    'Bước 2 — Khoan cấy râu inox / Bắt bát: Khoan cấy râu inox phi 6 hoặc bắt bát kẹp đá cố định vào bê tông (cự ly tham khảo 60 - 80cm dọc theo chiều cao thân cột tùy kết cấu và độ cứng đá).',
    'Bước 3 — Lấy thăng bằng & Dựng chân đế: Ráp khung đế chân cột trước (gồm các mặt đứng và nẹp mặt vai che gián tiếp), dùng thước thủy cân bằng bọt nước thật phẳng rồi đổ vữa lót chèn đặc bên trong.',
    'Bước 4 — Dựng tấm thân cột & Kẹp góc: Dựng 2 tấm mặt trước và sau, dùng kẹp góc chữ C và băng keo sợi thủy tinh cố định đường líp 45° khít mí ron.',
    'Bước 5 — Đổ keo góc & Chèn vữa chống rỗng: Rót keo Epoxy chuyên dụng vào góc líp 45°, đổ vữa xi măng loãng chống rỗng ruột thân cột (tham khảo đổ từng đợt 1m/lần tránh bục vỡ áp lực). Thời gian tháo nẹp cố định điều chỉnh theo thời tiết và tiêu chuẩn đông kết của keo dán.',
  ];

  return {
    finishWidthCm,
    finishDepthCm,
    heightCm,
    cornerJoint,
    stoneThickCm,
    clearanceCm,
    frontBackPieceWidthCm,
    sidePieceWidthCm,
    baseConfig,
    cutPieces,
    craftsmanGuidelines,
  };
}

export interface FacadeParams {
  /** Chiều rộng lọt lòng cửa (cm, VD: 260cm) */
  clearSpanWidthCm: number;
  /** Bản rộng cột biên trái (cm, VD: 40cm) */
  leftColumnWidthCm: number;
  /** Bản rộng cột biên phải (cm, VD: 40cm) */
  rightColumnWidthCm: number;
  /** Chiều cao cột biên (cm, VD: 320cm) */
  columnHeightCm: number;
  /** Chiều cao đà ngang / trán cửa (cm, VD: 60cm) */
  lintelHeightCm: number;
  /** Chiều sâu lòng đà / đáy trán cửa (cm, VD: 25cm) */
  soffitDepthCm: number;
  /** Chiều sâu ốp hồi cột biên (cm, VD: 20cm) */
  columnReturnDepthCm: number;
  /** Khổ slab tối đa cho phép để chia mạch (cm, mặc định: 220cm) */
  maxSlabLengthCm?: number;
  /** Độ dày đá hoa cương (mm, mặc định: 18mm) */
  stoneThickMm?: number;
}

export interface FacadeResult {
  totalWidthCm: number;
  totalHeightCm: number;
  leftColumnWidthCm: number;
  rightColumnWidthCm: number;
  lintelHeightCm: number;

  /** Cách chia mạch đá đối xứng qua tim đà ngang */
  lintelJointLayout: {
    pieceCount: number;
    isSymmetrical: boolean;
    centerPieceWidthCm?: number;
    sidePieceWidthCm?: number;
    layoutDescription: string;
  };

  /** Danh sách phôi xẻ chi tiết */
  cutPieces: StoneCutPiece[];
  /** Quy trình lắp dựng mặt tiền chuẩn */
  installationSteps: string[];
}

export function calcFacadeLayout(params: FacadeParams): FacadeResult {
  const clearSpan = Number(params.clearSpanWidthCm);
  const leftColW = Number(params.leftColumnWidthCm);
  const rightColW = Number(params.rightColumnWidthCm);
  const colH = Number(params.columnHeightCm);
  const lintelH = Number(params.lintelHeightCm);
  const soffitDepth = Number(params.soffitDepthCm);
  const colReturn = Number(params.columnReturnDepthCm);
  const maxSlabLen = Number(params.maxSlabLengthCm);

  if (
    !Number.isFinite(clearSpan) || clearSpan <= 0 ||
    !Number.isFinite(leftColW) || leftColW <= 0 ||
    !Number.isFinite(rightColW) || rightColW <= 0 ||
    !Number.isFinite(colH) || colH <= 0 ||
    !Number.isFinite(lintelH) || lintelH <= 0 ||
    !Number.isFinite(soffitDepth) || soffitDepth <= 0 ||
    !Number.isFinite(colReturn) || colReturn <= 0 ||
    !Number.isFinite(maxSlabLen) || maxSlabLen <= 0
  ) {
    throw new Error('Kích thước mặt tiền hoặc khổ đá slab không hợp lệ (phải là số dương)');
  }

  // Tổng chiều rộng mặt tiền = Lọt lòng + Cột trái + Cột phải
  const totalWidthCm = Math.round((clearSpan + leftColW + rightColW) * 10) / 10;
  // Tổng chiều cao mặt tiền = Chiều cao cột + Chiều cao đà ngang
  const totalHeightCm = Math.round((colH + lintelH) * 10) / 10;

  // Kiểm tra tính đối xứng qua tim cửa
  const isSymmetrical = Math.abs(leftColW - rightColW) < 0.1;

  // Tính chia mạch đà ngang:
  let lintelPieceCount = 1;
  let centerPieceWidthCm: number | undefined;
  let sidePieceWidthCm: number | undefined;
  let layoutDescription = '';
  let equalPieceLen = totalWidthCm;

  if (totalWidthCm <= maxSlabLen) {
    lintelPieceCount = 1;
    layoutDescription = `1 tấm đà nguyên dài ${totalWidthCm}cm không nối mạch (nằm trong khổ đá ${maxSlabLen}cm).`;
  } else if (isSymmetrical && totalWidthCm <= maxSlabLen * 2) {
    const idealCenterW = Math.min(maxSlabLen, Math.round(clearSpan * 0.7));
    const sideW = Math.ceil(((totalWidthCm - idealCenterW) / 2) * 10) / 10;

    if (sideW >= 40 && idealCenterW <= maxSlabLen && sideW <= maxSlabLen) {
      lintelPieceCount = 3;
      centerPieceWidthCm = idealCenterW;
      sidePieceWidthCm = sideW;
      layoutDescription = `3 tấm chia đối xứng qua tim cửa: Tấm giữa ${idealCenterW}cm + 2 tấm biên 2 bên đều nhau ${sideW}cm (tránh mạch rơi vào góc đà).`;
    } else {
      lintelPieceCount = 2;
      const halfW = Math.ceil((totalWidthCm / 2) * 10) / 10;
      layoutDescription = `2 tấm đều nhau nối mạch chính xác tại tim cửa: Mỗi tấm dài ${halfW}cm.`;
    }
  } else {
    // Chiều rộng lớn hoặc không đối xứng: chia thành K tấm sao cho mỗi tấm <= maxSlabLen
    let K = Math.max(2, Math.ceil(totalWidthCm / maxSlabLen));
    let equalLen = Math.ceil((totalWidthCm / K) * 10) / 10;
    while (equalLen > maxSlabLen) {
      K++;
      equalLen = Math.ceil((totalWidthCm / K) * 10) / 10;
    }
    lintelPieceCount = K;
    equalPieceLen = equalLen;
    layoutDescription = `${K} tấm chia đều (mỗi tấm dài ${equalPieceLen}cm) nằm gọn trong khổ đá ${maxSlabLen}cm.`;
  }

  const cutPieces: StoneCutPiece[] = [
    // 1. Cột biên trái & phải (Mặt chính)
    {
      id: 'facade_column_left',
      partName: 'Cột biên trái mặt tiền',
      colorRole: 'primary_light',
      quantity: 1,
      blankWidthCm: leftColW,
      blankLengthCm: colH,
      markingInstructions: [`Bản rộng ${leftColW}cm × Cao ${colH}cm. Líp mòi 45° mép ngoài, mép trong ôm đà.`],
      edgeFinishing: 'Líp mòi 45° mép ngoài, mài bóng mép cửa',
    },
    {
      id: 'facade_column_right',
      partName: 'Cột biên phải mặt tiền',
      colorRole: 'primary_light',
      quantity: 1,
      blankWidthCm: rightColW,
      blankLengthCm: colH,
      markingInstructions: [`Bản rộng ${rightColW}cm × Cao ${colH}cm. Líp mòi 45° mép ngoài, mép trong ôm đà.`],
      edgeFinishing: 'Líp mòi 45° mép ngoài, mài bóng mép cửa',
    },
    // 2. Ốp hồi cột biên (Hai bên hông)
    {
      id: 'facade_column_returns',
      partName: 'Ốp hồi cột biên (Mặt hông 2 bên)',
      colorRole: 'primary_light',
      quantity: 2,
      blankWidthCm: colReturn,
      blankLengthCm: colH,
      markingInstructions: [`Bản rộng hồi ${colReturn}cm × Cao ${colH}cm. Khớp líp mòi 45° với mặt trước.`],
      edgeFinishing: 'Líp mòi 45° mép trước tiếp giáp mặt tiền',
    },
  ];

  // 3. Đáy đà (Lòng đà / Trần cửa) - Đảm bảo không vượt quá maxSlabLen
  if (clearSpan <= maxSlabLen) {
    cutPieces.push({
      id: 'facade_soffit',
      partName: 'Đáy đà ngang (Trần lòng cửa)',
      colorRole: 'core_dark',
      quantity: 1,
      blankWidthCm: soffitDepth,
      blankLengthCm: clearSpan,
      markingInstructions: [
        `Chiều dài lọt lòng ${clearSpan}cm × Sâu ${soffitDepth}cm.`,
        'Bắt bát đỡ inox âm trần đà ngang chịu lực chống rơi.',
      ],
      edgeFinishing: 'Mài bóng cạnh mép ngoài lộ mặt tiền',
    });
  } else {
    let soffitCount = Math.max(2, Math.ceil(clearSpan / maxSlabLen));
    let soffitPieceLen = Math.ceil((clearSpan / soffitCount) * 10) / 10;
    while (soffitPieceLen > maxSlabLen) {
      soffitCount++;
      soffitPieceLen = Math.ceil((clearSpan / soffitCount) * 10) / 10;
    }
    cutPieces.push({
      id: 'facade_soffit',
      partName: `Đáy đà ngang (${soffitCount} tấm nối)`,
      colorRole: 'core_dark',
      quantity: soffitCount,
      blankWidthCm: soffitDepth,
      blankLengthCm: soffitPieceLen,
      markingInstructions: [
        `Chia ${soffitCount} tấm đáy đà (mỗi tấm dài ${soffitPieceLen}cm, vừa khổ ${maxSlabLen}cm) × Sâu ${soffitDepth}cm.`,
        'Bắt bát đỡ inox âm trần đà ngang chịu lực chống rơi.',
      ],
      edgeFinishing: 'Mài bóng cạnh mép ngoài lộ mặt tiền',
    });
  }

  // 4. Các tấm đà ngang theo phân bổ mạch đối xứng
  const lintelRoughNotice = 'LƯU Ý XƯỞNG: Kích thước trên là phôi thô danh định theo tổng phủ bì, CHƯA trừ khe ron kỹ thuật (1.5 - 2.0mm) và CHƯA tính phần bù chừa mép sửa đá thành phẩm (chưa phải kích thước cắt hoàn thiện).';

  if (lintelPieceCount === 1) {
    cutPieces.push({
      id: 'facade_lintel_full',
      partName: 'Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP] (Tấm nguyên liền khối)',
      colorRole: 'core_dark',
      quantity: 1,
      blankWidthCm: lintelH,
      blankLengthCm: totalWidthCm,
      markingInstructions: [
        `Đà nguyên khối: Dài ${totalWidthCm}cm × Cao ${lintelH}cm. Líp 45° mép trên và 2 đầu hồi.`,
        lintelRoughNotice,
      ],
      edgeFinishing: 'Líp mòi 45° mép trên và mép dưới tiếp giáp đáy đà',
    });
  } else if (lintelPieceCount === 2) {
    const halfW = Math.ceil((totalWidthCm / 2) * 10) / 10;
    const doorCenter = leftColW + clearSpan / 2;
    const facadeCenter = totalWidthCm / 2;
    const isDoorSymmetric = Math.abs(doorCenter - facadeCenter) < 0.1;
    const jointNote = isDoorSymmetric
      ? 'Nối chỉ ron siêu nhỏ tại tim cửa.'
      : `Nối tại vị trí ${halfW}cm từ mép trái (lệch ${Math.abs(doorCenter - facadeCenter).toFixed(1)}cm so với tim cửa do 2 cột không đều).`;

    cutPieces.push({
      id: 'facade_lintel_halves',
      partName: 'Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP] (2 tấm đối xứng)',
      colorRole: 'core_dark',
      quantity: 2,
      blankWidthCm: lintelH,
      blankLengthCm: halfW,
      markingInstructions: [
        `Mỗi tấm đà: Dài ${halfW}cm × Cao ${lintelH}cm. ${jointNote}`,
        lintelRoughNotice,
      ],
      edgeFinishing: 'Líp mòi 45° mép trên và mép dưới, mài phẳng mép nối',
    });
  } else if (lintelPieceCount === 3 && centerPieceWidthCm && sidePieceWidthCm) {
    cutPieces.push({
      id: 'facade_lintel_center',
      partName: 'Đà ngang [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]: Tấm giữa ôm tim cửa',
      colorRole: 'core_dark',
      quantity: 1,
      blankWidthCm: lintelH,
      blankLengthCm: centerPieceWidthCm,
      markingInstructions: [
        `Tấm giữa lấy tim: Dài ${centerPieceWidthCm}cm × Cao ${lintelH}cm.`,
        lintelRoughNotice,
      ],
      edgeFinishing: 'Líp mòi 45° mép trên/dưới, mài phẳng 2 cạnh đứng nối mạch',
    });
    cutPieces.push({
      id: 'facade_lintel_sides',
      partName: 'Đà ngang [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]: 2 tấm biên cân xứng 2 đầu',
      colorRole: 'core_dark',
      quantity: 2,
      blankWidthCm: lintelH,
      blankLengthCm: sidePieceWidthCm,
      markingInstructions: [
        `Hai tấm biên cân đối: Dài ${sidePieceWidthCm}cm × Cao ${lintelH}cm.`,
        lintelRoughNotice,
      ],
      edgeFinishing: 'Líp mòi 45° mép ngoài và mép trên/dưới',
    });
  } else {
    cutPieces.push({
      id: 'facade_lintel_sections',
      partName: `Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP] (${lintelPieceCount} tấm)`,
      colorRole: 'core_dark',
      quantity: lintelPieceCount,
      blankWidthCm: lintelH,
      blankLengthCm: equalPieceLen,
      markingInstructions: [
        `Đà chia ${lintelPieceCount} tấm: Mỗi tấm dài ${equalPieceLen}cm × Cao ${lintelH}cm.`,
        lintelRoughNotice,
      ],
      edgeFinishing: 'Líp mòi 45° mép trên/dưới, mài phẳng các cạnh ghép',
    });
  }

  const doorCenterFromLeft = Math.round((leftColW + clearSpan / 2) * 10) / 10;
  const jointFromLeft = Math.ceil((totalWidthCm / 2) * 10) / 10;
  const isJointAtDoorCenter = Math.abs(jointFromLeft - doorCenterFromLeft) <= 0.5;

  let lintelStep5 = '';
  if (lintelPieceCount === 1) {
    lintelStep5 = `Bước 5 — Dựng trán đà ngang nguyên tấm: Nâng tấm đà nguyên dài ${totalWidthCm}cm lên hệ bát đỡ, căn chỉnh cân bằng cốt laser, chừa khe ron kỹ thuật 1.5 - 2.0mm với 2 cột biên và siết khóa ngàm bát đỉnh đà.`;
  } else if (lintelPieceCount === 2) {
    if (isJointAtDoorCenter) {
      lintelStep5 = `Bước 5 — Dựng trán đà ngang (2 tấm đối xứng nối tại tim cửa): Căn chỉnh tấm đà thứ nhất giáp tim cửa, khóa ngàm bát inox; dựng tiếp tấm đà thứ hai khít mí ron tim cửa (khe ron kỹ thuật 1.5 - 2.0mm trám keo Epoxy cùng màu đá), khóa ngàm đỉnh đà.`;
    } else {
      const offsetCm = Math.round((jointFromLeft - doorCenterFromLeft) * 10) / 10;
      lintelStep5 = `Bước 5 — Dựng trán đà ngang (2 tấm chia đều, mạch ghép cách mép trái ${jointFromLeft}cm, lệch tim cửa ${Math.abs(offsetCm)}cm): Dựng tấm đà thứ nhất căn theo cốt cột biên trái, khóa ngàm bát inox; ghép tiếp tấm thứ hai căn phẳng cốt và khít mí ron nối 1.5 - 2.0mm, khóa ngàm bu lông đỉnh đà.`;
    }
  } else if (lintelPieceCount === 3 && centerPieceWidthCm && sidePieceWidthCm) {
    lintelStep5 = `Bước 5 — Dựng trán đà ngang (3 tấm đối xứng): Canh tấm giữa ${centerPieceWidthCm}cm đúng tim cửa, khóa ngàm bát đỉnh đà rồi ghép 2 tấm biên ${sidePieceWidthCm}cm cân xứng 2 bên khít mí ron 1.5 - 2.0mm.`;
  } else {
    lintelStep5 = `Bước 5 — Dựng trán đà ngang (${lintelPieceCount} tấm chia đều): Lắp lần lượt từng tấm đà từ một bên cột sang (hoặc từ tim chia sang 2 bên), căn chỉnh khe ron đều 1.5 - 2.0mm giữa các tấm và khóa ngàm bu lông bát inox.`;
  }

  const installationSteps = [
    'Bước 1 — Bắn cốt laser & Thả dọi mặt phẳng: Rà phẳng cốt dầm đà và 2 cột biên, định vị cốt đáy đà ngang và tim cửa chính.',
    'Bước 2 — Khoan cấy bát râu Inox chịu lực: Mặt tiền chịu gió và rung chấn lớn, sử dụng bát kẹp inox (khuyến nghị độ dày 3mm hoặc theo hồ sơ kết cấu chịu tải gió công trình) kẹp ngàm đá trên và dưới, cấy bu lông nở inox vào bê tông (cự ly khuyến nghị 60 - 80cm; thợ cần kiểm tra độ cứng của đá và thử tải nhổ bu lông tại hiện trường).',
    'Bước 3 — Lắp dựng Cột biên trước: Ráp 2 cột biên trái/phải kẹp ke góc thẳng đứng, đổ keo chuyên dụng/vữa chèn khóa chân cột.',
    'Bước 4 — Treo đáy đà (Lòng đà): Bắt giá đỡ đà ngang tạm thời, nâng tấm đáy đà vào ngàm bát inox, chêm nêm keo cứng cáp.',
    lintelStep5,
    'Bước 6 — Giới hạn tính toán & xử lý ron thực tế: Kích thước phôi đà hiện tại là kích thước phôi thô danh định theo tổng phủ bì công trình, chưa tự động trừ khe ron kỹ thuật 1.5 - 2.0mm và chưa tính phần bù chừa mép sửa đá thành phẩm. Thợ tại xưởng cần căn cứ khe ron thực tế để khấu trừ hoặc bù mép khi cắt hạ phôi hoàn thiện.',
  ];

  return {
    totalWidthCm,
    totalHeightCm,
    leftColumnWidthCm: leftColW,
    rightColumnWidthCm: rightColW,
    lintelHeightCm: lintelH,
    lintelJointLayout: {
      pieceCount: lintelPieceCount,
      isSymmetrical,
      centerPieceWidthCm,
      sidePieceWidthCm,
      layoutDescription,
    },
    cutPieces,
    installationSteps,
  };
}
