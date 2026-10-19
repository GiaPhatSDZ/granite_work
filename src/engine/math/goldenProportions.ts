// src/engine/math/goldenProportions.ts

export const PHI = (1 + Math.sqrt(5)) / 2;
export const INV_PHI = 1 / PHI;
export const COMP_PHI = 1 - INV_PHI;
export const GOLDEN_BORDER_RATIO = COMP_PHI / 2; // ~19.1% cạnh ngắn

const round1 = (n: number): number => Math.round(n * 10) / 10;
const round2 = (n: number): number => Math.round(n * 100) / 100;
const isFinitePos = (n: number): boolean => Number.isFinite(n) && n > 0;
const isFiniteNonNeg = (n: number): boolean => Number.isFinite(n) && n >= 0;

export type ProportionPresetId = 'slender' | 'golden_short_side' | 'wide_border' | 'custom';
export type BorderSizingPolicy = 'lock_border_cm' | 'lock_short_side_ratio';
export type StarPointCount = 3 | 4 | 5 | 6 | 8;

export interface LandingProportionOption {
  id: ProportionPresetId;
  label: string;
  appliedBorderWidthCm: number; // Giá trị chính xác sẽ được áp dụng khi tính toán
  shortSideRatioPct: number;
  coreLengthCm: number;         // Giữ đúng hướng chiều dài L người thợ đã nhập
  coreWidthCm: number;          // Giữ đúng hướng chiều rộng W người thợ đã nhập
  coreShortSideRatioPct: number;
  coreAreaRatioPct: number;
  isValid: boolean;
  warnings: string[];
  note: string;
}

/**
 * 1. Đánh giá thông số viền hiện tại của thợ (GIỮ NGUYÊN SỐ LẺ CHÍNH XÁC, KHÔNG LÀM TRÒN SỚM)
 * và tạo 3 phương án gợi ý tham khảo theo cạnh ngắn.
 */
export function calcLandingProportionOptions(params: {
  lengthCm: number;
  widthCm: number;
  currentBorderCm: number;
}): {
  isValidSiteSize: boolean;
  error?: string;
  currentApplied: LandingProportionOption;
  suggestions: LandingProportionOption[];
} {
  const { lengthCm, widthCm, currentBorderCm } = params;

  if (!isFinitePos(lengthCm) || !isFinitePos(widthCm)) {
    return {
      isValidSiteSize: false,
      error: 'Chiều dài và chiều rộng nơi ráp phải là số hữu hạn lớn hơn 0.',
      currentApplied: {
        id: 'custom',
        label: 'Thông số thợ đang nhập',
        appliedBorderWidthCm: currentBorderCm,
        shortSideRatioPct: 0,
        coreLengthCm: 0,
        coreWidthCm: 0,
        coreShortSideRatioPct: 0,
        coreAreaRatioPct: 0,
        isValid: false,
        warnings: [],
        note: 'Kích thước nơi ráp chưa hợp lệ.',
      },
      suggestions: [],
    };
  }

  const shortSide = Math.min(lengthCm, widthCm);
  const totalArea = lengthCm * widthCm;

  const evaluateExactBorder = (
    id: ProportionPresetId,
    label: string,
    exactBorderCm: number,
    note: string
  ): LandingProportionOption => {
    if (!isFiniteNonNeg(exactBorderCm)) {
      return {
        id,
        label,
        appliedBorderWidthCm: exactBorderCm,
        shortSideRatioPct: 0,
        coreLengthCm: 0,
        coreWidthCm: 0,
        coreShortSideRatioPct: 0,
        coreAreaRatioPct: 0,
        isValid: false,
        warnings: [],
        note: 'Bản rộng viền phải là số hữu hạn >= 0.',
      };
    }

    // Tính chính xác tuyệt đối từ exactBorderCm (VD: 90 - 2 * 17.25 = 55.5 cm)
    const exactCoreL = lengthCm - 2 * exactBorderCm;
    const exactCoreW = widthCm - 2 * exactBorderCm;
    const isValid = exactCoreL > 0 && exactCoreW > 0;
    const coreArea = isValid ? exactCoreL * exactCoreW : 0;
    const warnings: string[] = [];

    if (isValid && (exactCoreL < 10 || exactCoreW < 10)) {
      warnings.push('Phần nhân còn lại khá hẹp (< 10 cm), cần kiểm tra thực tế gia công.');
    }

    return {
      id,
      label,
      appliedBorderWidthCm: round2(exactBorderCm),
      shortSideRatioPct: round1((exactBorderCm / shortSide) * 100),
      coreLengthCm: round2(exactCoreL),
      coreWidthCm: round2(exactCoreW),
      coreShortSideRatioPct: round1(((shortSide - 2 * exactBorderCm) / shortSide) * 100),
      coreAreaRatioPct: round1((coreArea / totalArea) * 100),
      isValid,
      warnings,
      note: isValid
        ? note
        : `Viền ${round2(exactBorderCm)} cm vượt quá một nửa cạnh ngắn (${shortSide} cm), làm phần nhân <= 0.`,
    };
  };

  // Số của thợ: Giữ nguyên không round1 trước khi nhân!
  const currentApplied = evaluateExactBorder(
    'custom',
    'Thông số thợ đang áp dụng',
    currentBorderCm,
    'Dữ liệu thi công do người thợ xác nhận.'
  );

  // 3 phương án gợi ý: đề xuất số làm tròn 0.1cm rõ ràng và tính nhân từ đúng số đề xuất đó
  const suggestions: LandingProportionOption[] = [
    evaluateExactBorder(
      'slender',
      'Phương án Thanh thoát (16% cạnh ngắn)',
      round1(shortSide * 0.16),
      'Gợi ý tham khảo: viền mỗi bên khoảng 16% cạnh ngắn.'
    ),
    evaluateExactBorder(
      'golden_short_side',
      'Gợi ý tỷ lệ vàng theo cạnh ngắn (19.1%)',
      round1(shortSide * GOLDEN_BORDER_RATIO),
      'Gợi ý tham khảo: mỗi bên viền khoảng 19.1% cạnh ngắn; nhân chiếm khoảng 61.8% chiều cạnh ngắn.'
    ),
    evaluateExactBorder(
      'wide_border',
      'Phương án Viền rộng (23% cạnh ngắn)',
      round1(shortSide * 0.23),
      'Gợi ý tham khảo: viền mỗi bên khoảng 23% cạnh ngắn.'
    ),
  ];

  return {
    isValidSiteSize: true,
    currentApplied,
    suggestions,
  };
}

/**
 * 2. Phân tích Cổ bậc (h) và Mặt bậc (d) theo từng vế với số lượng Cổ & Mặt do thợ xác nhận
 */
export function analyzeFlightStepGeometry(params: {
  flightElevationHCm: number; // Chiều cao H giữa 2 mốc cốt cao độ của vế
  flightNetRunLCm: number;    // Chiều dài lọt lòng L của vế (đã trừ khoảng hở cổ bậc c)
  riserCount: number;         // Số lượng cổ bậc đứng trong phạm vi đo H
  treadCount: number;         // Số lượng mặt bậc trong phạm vi đo L (do thợ xác nhận hoặc chọn mẫu)
}) {
  const { flightElevationHCm, flightNetRunLCm, riserCount, treadCount } = params;

  if (
    !isFinitePos(flightElevationHCm) ||
    !isFinitePos(flightNetRunLCm) ||
    !Number.isInteger(riserCount) ||
    !Number.isInteger(treadCount) ||
    riserCount < 1 ||
    treadCount < 1
  ) {
    return {
      isValid: false,
      error: 'Chiều cao H, chiều dài L phải > 0; số cổ bậc và số mặt bậc phải là số nguyên >= 1.',
    };
  }

  const exactRiseH = flightElevationHCm / riserCount;
  const exactRunD = flightNetRunLCm / treadCount;
  const exactBlondel = 2 * exactRiseH + exactRunD;
  const exactSlopeDeg = (Math.atan2(exactRiseH, exactRunD) * 180) / Math.PI;
  const exactRatioDH = exactRunD / exactRiseH;

  return {
    isValid: true,
    riserCount,
    treadCount,
    riseHCm: round2(exactRiseH),
    runDCm: round2(exactRunD),
    blondelCm: round1(exactBlondel),
    slopeDeg: round1(exactSlopeDeg),
    ratioDH: round2(exactRatioDH),
    goldenReferenceRatio: round2(PHI),
    isWithinBlondelReferenceRange: exactBlondel >= 60 && exactBlondel <= 66,
    blondelStatusLabel:
      exactBlondel >= 60 && exactBlondel <= 66
        ? 'Trong khoảng nhịp bước tham khảo (60–66 cm)'
        : 'Ngoài khoảng nhịp bước tham khảo (60–66 cm)',
  };
}

/**
 * 3. Tính Vùng Đặt Hoa Văn Thực Tế (Hỗ trợ đủ 3, 4, 5, 6, 8 cánh, kiểm tra hữu hạn, không chặn cứng 4cm)
 */
export function calcAvailablePatternZone(params: {
  coreLengthCm: number;
  coreWidthCm: number;
  patternMarginCm: number;
  starPoints?: StarPointCount;
  customWaistRatioPct?: number;
}) {
  const {
    coreLengthCm,
    coreWidthCm,
    patternMarginCm,
    starPoints = 8,
    customWaistRatioPct,
  } = params;

  if (!isFinitePos(coreLengthCm) || !isFinitePos(coreWidthCm) || !isFiniteNonNeg(patternMarginCm)) {
    return {
      isValid: false,
      error: 'Kích thước nhân và khoảng lùi hoa văn phải là số hữu hạn hợp lệ.',
      warnings: [] as string[],
    };
  }

  const availLength = coreLengthCm - 2 * patternMarginCm;
  const availWidth = coreWidthCm - 2 * patternMarginCm;
  const maxPatternDiameter = Math.min(availLength, availWidth);

  // Chỉ chặn khi hình học vùng hoa văn <= 0
  if (maxPatternDiameter <= 0) {
    return {
      isValid: false,
      error: `Khoảng lùi hoa văn (${patternMarginCm} cm) lớn hơn hoặc bằng một nửa kích thước nhân, làm vùng đặt hoa văn <= 0.`,
      warnings: [] as string[],
    };
  }

  // Mẫu tạo hình tham khảo cho tỷ lệ thắt eo theo số cánh sao (3, 4, 5, 6, 8 cánh)
  const templateWaistMap: Record<StarPointCount, number> = {
    3: 25.0,
    4: 28.0,
    5: 38.2,
    6: 35.0,
    8: round1(COMP_PHI * 100), // 38.2%
  };

  const appliedWaistPct = customWaistRatioPct !== undefined ? customWaistRatioPct : templateWaistMap[starPoints];

  if (!Number.isFinite(appliedWaistPct) || appliedWaistPct <= 0 || appliedWaistPct >= 100) {
    return {
      isValid: false,
      error: 'Tỷ lệ thắt eo cánh sao phải nằm trong khoảng từ > 0% đến < 100% bán kính ngoài.',
      warnings: [] as string[],
    };
  }

  const warnings: string[] = [];
  if (maxPatternDiameter < 12) {
    warnings.push(
      `Đường kính vùng hoa văn còn ${round2(maxPatternDiameter)} cm (khá nhỏ), cần đối chiếu độ mảnh của mũi sao với loại đá và đường lưỡi cắt.`
    );
  }

  const patternRadius = maxPatternDiameter / 2;
  const starWaistRadiusCm = (patternRadius * appliedWaistPct) / 100;

  return {
    isValid: true,
    warnings,
    starPoints,
    availLengthCm: round2(availLength),
    availWidthCm: round2(availWidth),
    maxPatternDiameterCm: round2(maxPatternDiameter),
    patternRadiusCm: round2(patternRadius),
    appliedWaistPct: round1(appliedWaistPct),
    starWaistRadiusCm: round2(starWaistRadiusCm),
    note: 'Tỷ lệ eo là mẫu tạo hình tham khảo; người thợ có thể tùy chỉnh theo thực tế gia công.',
  };
}
