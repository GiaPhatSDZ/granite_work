/**
 * Bộ tính toán phân rã kích thước mặt bậc hoàn thiện thành khoảng chia cổ bậc
 * Phục vụ thợ đá hoa cương căng dây lấy mốc và cắt phôi chuẩn xác (S01)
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
 * 
 * - Mốc 1: Nếu kích thước ấn định (ví dụ 32cm) đã bao gồm cả Lợi (2cm) và Gối cổ (1cm):
 *   + Khoảng chia cổ n đến n+1 = 32 - 2 - 1 = 29 cm
 *   + Mặt bước chân lộ ra = 32 - 1 = 31 cm
 *   + Khổ phôi đá cắt = 32 cm
 * 
 * - Mốc 2: Nếu kích thước ấn định (ví dụ 32cm) là mặt hoàn thiện đo từ mặt bóng cổ ra đầu lợi:
 *   + Khoảng chia cổ n đến n+1 = 32 - 2 = 30 cm
 *   + Khổ phôi đá cắt (phải cộng thêm 1cm gối cổ) = 32 + 1 = 33 cm
 *   + Mặt bước chân lộ ra = 32 cm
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
