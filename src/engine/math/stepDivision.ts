/**
 * Bộ tính toán phân rã kích thước mặt bậc hoàn thiện thành khoảng chia cổ bậc
 * và đối chiếu với Cốt Xây Gạch thô hiện trạng ngoài công trình (S01, F01)
 */

export type StepConvention = 'exposed_nosing_only' | 'include_nosing_and_overlap';

export interface FixedTreadCalculationParams {
  /** Kích thước mặt bậc ấn định (cm), ví dụ: 32 cm */
  fixedTreadCm: number;
  /** Mũi lợi nhô ra khỏi mặt bóng cổ dưới (cm), mặc định: 2.0 cm */
  nosingCm?: number;
  /** Phần gối đút dưới chân cổ trên (cm), mặc định: 1.0 cm */
  overlapCm?: number;
  /** Quy ước kích thước ấn định (mặc định: 'exposed_nosing_only' - Mốc 2) */
  convention?: StepConvention;
}

export interface StepConventionDetail {
  convention: StepConvention;
  title: string;
  shortLabel: string;
  description: string;
  formulaDescription: string;
  /** Khoảng chia từ mặt bóng cổ bậc n đến mặt bóng cổ bậc n+1 (cm) - Thợ căng dây */
  riserToRiserCm: number;
  /** Mặt bước chân lộ thực tế (từ mặt bóng cổ ra đầu lợi) (cm) */
  exposedWidthCm: number;
  /** Khổ phôi đá cắt thực tế của mặt bậc (cm) */
  cutWidthCm: number;
  /** Phần gối dưới cổ trên (cm) */
  overlapCm: number;
  /** Mũi lợi nhô ra khỏi cổ dưới (cm) */
  nosingCm: number;
}

export interface FixedTreadCalculationResult {
  fixedTreadCm: number;
  nosingCm: number;
  overlapCm: number;
  selectedConvention: StepConvention;

  /** Kết quả theo quy ước đang được chọn */
  active: StepConventionDetail;

  /** Mốc 1: Ấn định theo toàn bộ Khổ phôi đá (Gồm cả Lợi 2cm và Gối cổ 1cm) */
  moc1: StepConventionDetail;

  /** Mốc 2: Ấn định theo Mặt bước chân lộ ra (Đo từ mặt bóng cổ ra đầu lợi) */
  moc2: StepConventionDetail;
}

/**
 * Tính toán khoảng chia từ mặt bóng cổ n đến mặt bóng cổ n+1 từ kích thước mặt bậc ấn định.
 */
export function calcFixedTreadStepDivision(params: FixedTreadCalculationParams): FixedTreadCalculationResult {
  const fixedTreadCm = Math.max(0, Number(params.fixedTreadCm) || 0);
  const nosingCm = Math.max(0, Number(params.nosingCm ?? 2.0));
  const overlapCm = Math.max(0, Number(params.overlapCm ?? 1.0));
  const selectedConvention: StepConvention = params.convention || 'exposed_nosing_only';

  // --- MỐC 1 ---
  const moc1RiserToRiser = Math.max(0, Math.round((fixedTreadCm - nosingCm - overlapCm) * 10) / 10);
  const moc1Exposed = Math.max(0, Math.round((fixedTreadCm - overlapCm) * 10) / 10);
  const moc1CutWidth = fixedTreadCm;

  const moc1: StepConventionDetail = {
    convention: 'include_nosing_and_overlap',
    title: 'Mốc 1: Khổ phôi đá cắt gồm cả Lợi và Gối cổ',
    shortLabel: 'Mốc 1: Khổ phôi gồm Lợi + Gối',
    description: `Khổ phôi đá cắt = ${fixedTreadCm} cm (đã tính ${nosingCm}cm lợi và ${overlapCm}cm gối cổ)`,
    formulaDescription: `Khoảng chia cổ = ${fixedTreadCm} - ${nosingCm} (lợi) - ${overlapCm} (gối cổ) = ${moc1RiserToRiser} cm`,
    riserToRiserCm: moc1RiserToRiser,
    exposedWidthCm: moc1Exposed,
    cutWidthCm: moc1CutWidth,
    overlapCm,
    nosingCm,
  };

  // --- MỐC 2 ---
  const moc2RiserToRiser = Math.max(0, Math.round((fixedTreadCm - nosingCm) * 10) / 10);
  const moc2Exposed = fixedTreadCm;
  const moc2CutWidth = Math.max(0, Math.round((fixedTreadCm + overlapCm) * 10) / 10);

  const moc2: StepConventionDetail = {
    convention: 'exposed_nosing_only',
    title: 'Mốc 2: Đo từ mặt bóng cổ ra tới đầu lợi (Mặt bước chân lộ thực tế)',
    shortLabel: 'Mốc 2: Đo từ mặt bóng cổ ra đầu lợi',
    description: `Mặt bước lộ = ${fixedTreadCm} cm (cắt đá phải cộng thêm ${overlapCm}cm gối cổ)`,
    formulaDescription: `Khoảng chia cổ = ${fixedTreadCm} - ${nosingCm} (lợi) = ${moc2RiserToRiser} cm`,
    riserToRiserCm: moc2RiserToRiser,
    exposedWidthCm: moc2Exposed,
    cutWidthCm: moc2CutWidth,
    overlapCm,
    nosingCm,
  };

  const active = selectedConvention === 'include_nosing_and_overlap' ? moc1 : moc2;

  return {
    fixedTreadCm,
    nosingCm,
    overlapCm,
    selectedConvention,
    active,
    moc1,
    moc2,
  };
}

// ============================================================================
// BỔ SUNG NGHIỆP VỤ THỰC CHIẾN F01: CỐT XÂY GẠCH VÀ ĐỐI CHIẾU HOÀN THIỆN
// ============================================================================

export interface RawBrickStepParams {
  /** Số bậc thang (N bậc) */
  stepCount: number;
  /** Bề rộng mặt cốt gạch thô trung bình mỗi bậc (cm) */
  rawBrickRunCm?: number;
  /** Hoặc Tổng chiều dài đo trên cốt gạch từ cổ 1 đến cổ cuối (cm) */
  totalBrickLengthCm?: number;
  /** Độ dày hồ dán + đá cổ bậc 1 đầu tiên (cm, mặc định: 2.5cm) */
  firstRiserOffsetCm?: number;
  /** Độ dày hồ dán + đá cổ bậc cuối trên cùng (cm, mặc định: 3.0cm) */
  lastRiserOffsetCm?: number;
  /** Mũi lợi nhô ra (cm, mặc định: 2.0cm) */
  nosingCm?: number;
  /** Phần gối đút dưới cổ trên (cm, mặc định: 1.0cm) */
  overlapCm?: number;
}

export interface RawBrickStepResult {
  stepCount: number;
  rawBrickRunCm: number;
  totalBrickLengthCm: number;
  totalFinishLengthCm: number;
  firstRiserOffsetCm: number;
  lastRiserOffsetCm: number;
  /** Khoảng chia từ mặt bóng cổ bậc n đến mặt bóng cổ bậc n+1 (d_cổ) (cm) */
  riserToRiserCm: number;
  /** Mặt bước chân lộ hoàn thiện (d_cổ + Lợi) (cm) */
  exposedWidthCm: number;
  /** Khổ phôi đá cắt thực tế (d_cổ + Lợi + Gối) (cm) */
  cutWidthCm: number;
  nosingCm: number;
  overlapCm: number;
  /** Danh sách mốc căng dây thước kéo từ mặt bóng cổ bậc 1 lên */
  tapeMarksFromRiser1Cm: number[];
  craftsmanNote: string;
}

/**
 * Chế độ A (F01): Tính từ Cốt Xây Gạch hiện trạng ra Kích thước Hoàn Thiện & Phôi Đá
 */
export function calcRawBrickStepDivision(params: RawBrickStepParams): RawBrickStepResult {
  const stepCount = Math.max(1, Math.round(params.stepCount) || 1);
  const firstRiserOffsetCm = Number(params.firstRiserOffsetCm ?? 2.5);
  const lastRiserOffsetCm = Number(params.lastRiserOffsetCm ?? 3.0);
  const nosingCm = Math.max(0, Number(params.nosingCm ?? 2.0));
  const overlapCm = Math.max(0, Number(params.overlapCm ?? 1.0));

  let rawBrickRunCm = params.rawBrickRunCm;
  let totalBrickLengthCm = params.totalBrickLengthCm;

  if (totalBrickLengthCm != null && totalBrickLengthCm > 0) {
    rawBrickRunCm = Math.round((totalBrickLengthCm / stepCount) * 10) / 10;
  } else if (rawBrickRunCm != null && rawBrickRunCm > 0) {
    totalBrickLengthCm = Math.round(rawBrickRunCm * stepCount * 10) / 10;
  } else {
    rawBrickRunCm = 28.5;
    totalBrickLengthCm = Math.round(28.5 * stepCount * 10) / 10;
  }

  // Tổng chiều dài hoàn thiện giữa mặt bóng cổ 1 và mặt bóng cổ cuối
  const totalFinishLengthCm = Math.max(
    0,
    totalBrickLengthCm + firstRiserOffsetCm - lastRiserOffsetCm
  );

  // Khoảng chia chuẩn giữa 2 mặt bóng cổ liên tiếp (giữ số đo chính xác unrounded trong engine):
  const riserToRiserCm = stepCount > 0 ? totalFinishLengthCm / stepCount : 0;
  const exposedWidthCm = riserToRiserCm + nosingCm;
  const cutWidthCm = riserToRiserCm + nosingCm + overlapCm;

  const tapeMarksFromRiser1Cm: number[] = [];
  for (let i = 0; i <= stepCount; i++) {
    if (i === 0) {
      tapeMarksFromRiser1Cm.push(0);
    } else if (i === stepCount) {
      tapeMarksFromRiser1Cm.push(totalFinishLengthCm);
    } else {
      tapeMarksFromRiser1Cm.push(Math.round(i * riserToRiserCm * 1e8) / 1e8);
    }
  }

  const displayRiserToRiser = Number(riserToRiserCm.toFixed(2));
  const displayCutWidth = Number(cutWidthCm.toFixed(2));
  const displayExposedWidth = Number(exposedWidthCm.toFixed(2));

  const craftsmanNote =
    `Từ cốt gạch thô mỗi bậc ${rawBrickRunCm}cm, sau khi bù cổ 1 (+${firstRiserOffsetCm}cm) và trừ cổ cuối (-${lastRiserOffsetCm}cm), ` +
    `khoảng chia cổ chuẩn là ${displayRiserToRiser}cm. Cắt phôi đá khổ ${displayCutWidth}cm, mặt lộ bước chân là ${displayExposedWidth}cm.`;

  return {
    stepCount,
    rawBrickRunCm,
    totalBrickLengthCm,
    totalFinishLengthCm,
    firstRiserOffsetCm,
    lastRiserOffsetCm,
    riserToRiserCm,
    exposedWidthCm,
    cutWidthCm,
    nosingCm,
    overlapCm,
    tapeMarksFromRiser1Cm,
    craftsmanNote,
  };
}

export interface BrickOffsetComparisonParams {
  /** Mặt bậc hoàn thiện chủ nhà ấn định (cm, VD: 32cm) */
  fixedTreadCm: number;
  /** Bề rộng mặt cốt gạch hiện trạng đang xây (cm, VD: 28.5cm) */
  rawBrickRunCm: number;
  /** Số bậc thang (N bậc, VD: 5 bậc) */
  stepCount: number;
  /** Mũi lợi nhô ra (cm, mặc định: 2.0cm) */
  nosingCm?: number;
  /** Phần gối đút dưới cổ (cm, mặc định: 1.0cm) */
  overlapCm?: number;
  /** Quy ước kích thước ấn định (mặc định: 'exposed_nosing_only' - Mốc 2) */
  convention?: StepConvention;
  /** Độ dày hồ dán cổ 1 hiện tại (cm, mặc định: 2.5cm) */
  firstRiserOffsetCm?: number;
}

export interface StepComparisonDetail {
  stepIndex: number;
  /** Khoảng cách mặt bóng cổ bậc này so với mép gạch thô (cm) */
  mortarOffsetFromBrickCm: number;
  /** Trạng thái thao tác tại cổ bậc này */
  action: 'bồi_hồ' | 'đục_gạch' | 'chuẩn_vừa';
  actionDescription: string;
}

export interface BrickOffsetComparisonResult {
  fixedTreadCm: number;
  rawBrickRunCm: number;
  stepCount: number;
  convention: StepConvention;
  /** Khoảng chia cổ bắt buộc để đạt số đo ấn định (cm) */
  requiredRiserToRiserCm: number;
  /** Khổ phôi đá cắt thực tế (cm) */
  cutWidthCm: number;
  /** Mặt bước chân lộ ra (cm) */
  exposedWidthCm: number;
  /** Độ lệch mỗi bậc giữa khoảng chia cổ hoàn thiện và cốt gạch (cm) */
  perStepDeltaCm: number;
  /** Tổng chiều dài cần đẩy cổ bậc 1 ra ngoài (cm) */
  totalPushOutCm: number;
  status: 'hụt_cốt' | 'dư_cốt' | 'khớp_chuẩn';
  /** Chi tiết kiểm tra từng bậc */
  stepDetails: StepComparisonDetail[];
  /** Khuyến nghị thi công thực chiến */
  craftsmanAdvice: string;
}

/**
 * Chế độ B (F01): Chủ đầu tư ấn định Mặt Hoàn Thiện -> Đối chiếu ngược vào Cốt Xây Gạch
 */
export function calcBrickOffsetComparison(params: BrickOffsetComparisonParams): BrickOffsetComparisonResult {
  const fixedTreadCm = Math.max(0, Number(params.fixedTreadCm) || 32);
  const rawBrickRunCm = Math.max(0, Number(params.rawBrickRunCm) || 28.5);
  const stepCount = Math.max(1, Math.round(params.stepCount) || 1);
  const nosingCm = Math.max(0, Number(params.nosingCm ?? 2.0));
  const overlapCm = Math.max(0, Number(params.overlapCm ?? 1.0));
  const convention: StepConvention = params.convention || 'exposed_nosing_only';
  const firstRiserOffsetCm = Number(params.firstRiserOffsetCm ?? 2.5);

  const division = calcFixedTreadStepDivision({
    fixedTreadCm,
    nosingCm,
    overlapCm,
    convention,
  });

  const requiredRiserToRiserCm = division.active.riserToRiserCm;
  const cutWidthCm = division.active.cutWidthCm;
  const exposedWidthCm = division.active.exposedWidthCm;

  // Độ lệch mỗi bậc: Dương (+) là cốt gạch bị hụt, Âm (-) là cốt gạch bị dư
  const perStepDeltaCm = Math.round((requiredRiserToRiserCm - rawBrickRunCm) * 10) / 10;
  const totalPushOutCm = Math.round(stepCount * perStepDeltaCm * 10) / 10;

  let status: 'hụt_cốt' | 'dư_cốt' | 'khớp_chuẩn' = 'khớp_chuẩn';
  if (perStepDeltaCm > 0.2) {
    status = 'hụt_cốt';
  } else if (perStepDeltaCm < -0.2) {
    status = 'dư_cốt';
  }

  const stepDetails: StepComparisonDetail[] = [];
  for (let i = 1; i <= stepCount; i++) {
    // Khoảng cách mặt bóng cổ so với cốt gạch bậc i
    // Bậc cuối (gần dầm sàn) giữ chuẩn, bậc 1 vươn xa nhất
    const stepPushCm = Math.round((firstRiserOffsetCm + (stepCount - i + 1) * perStepDeltaCm) * 10) / 10;
    let action: 'bồi_hồ' | 'đục_gạch' | 'chuẩn_vừa' = 'chuẩn_vừa';
    let actionDescription = 'Độ dày hồ dán chuẩn bình thường.';

    if (stepPushCm > 4.0) {
      action = 'bồi_hồ';
      actionDescription = `Hở cốt gạch ${stepPushCm}cm: Cần đắp bồi thêm gạch thẻ/vữa lót dày trước khi ốp đá cổ bậc.`;
    } else if (stepPushCm < 1.5) {
      action = 'đục_gạch';
      actionDescription = `Cốt gạch quá sát/nhô cấn (${stepPushCm}cm): Cần đục bớt gạch thô khoảng ${Math.round((2.0 - stepPushCm) * 10) / 10}cm để đủ chỗ cho hồ dán.`;
    }

    stepDetails.push({
      stepIndex: i,
      mortarOffsetFromBrickCm: stepPushCm,
      action,
      actionDescription,
    });
  }

  let craftsmanAdvice = '';
  if (status === 'hụt_cốt') {
    craftsmanAdvice =
      `⚠️ CỐT GẠCH BỊ HỤT: Mỗi bậc cốt gạch thô ngắn hơn khoảng chia hoàn thiện ${perStepDeltaCm}cm. ` +
      `Để đạt mặt bậc hoàn thiện ${fixedTreadCm}cm, tổng vế thang cần ĐẨY CHÂN CỔ BẬC 1 RA NGOÀI ${Math.abs(totalPushOutCm)}cm, ` +
      `đồng thời các bậc dưới cần đắp bồi thêm vữa lót dày để đỡ mặt đá không bị rỗng bụng!`;
  } else if (status === 'dư_cốt') {
    craftsmanAdvice =
      `⚠️ CỐT GẠCH BỊ DƯ: Cốt gạch thô dài hơn khoảng chia ${Math.abs(perStepDeltaCm)}cm. ` +
      `Nếu không muốn thang vươn dài ra sảnh/hành lang, cần báo thợ hồ ĐỤC BỚT GẠCH CỔ BẬC trung bình ${Math.abs(perStepDeltaCm)}cm/bậc ` +
      `hoặc thu hẹp mặt bậc lại cho vừa cốt gạch!`;
  } else {
    craftsmanAdvice =
      `✅ CỐT GẠCH KHỚP CHUẨN: Mặt cốt gạch ${rawBrickRunCm}cm khớp với khoảng chia cổ ${requiredRiserToRiserCm}cm trong dung sai cho phép. ` +
      `Chỉ cần đắp hồ dán chuẩn 2.0 - 2.5cm là thi công được ngay!`;
  }

  return {
    fixedTreadCm,
    rawBrickRunCm,
    stepCount,
    convention,
    requiredRiserToRiserCm,
    cutWidthCm,
    exposedWidthCm,
    perStepDeltaCm,
    totalPushOutCm,
    status,
    stepDetails,
    craftsmanAdvice,
  };
}
