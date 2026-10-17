// src/engine/math/slabNesting.ts
import type { StoneCutPiece, SlabSpec, PlacedSlabPiece, SlabRemnant, SingleSlabPlan, MultiSlabNestingResult, VeinDirection } from '../../types/stone';

/**
 * Thư viện các khổ đá tấm tiêu chuẩn ngoài thị trường Việt Nam
 */
export const STANDARD_SLAB_PRESETS: SlabSpec[] = [
  {
    id: 'granite_280x60',
    name: 'Granite Tiêu Chuẩn (280 × 60 cm)',
    lengthCm: 280,
    widthCm: 60,
    thicknessMm: 18,
    usableMarginCm: 1.0,
    bladeKerfMm: 2.5,
    veinDirection: 'random',
  },
  {
    id: 'granite_300x80',
    name: 'Granite Khổ Trung (300 × 80 cm)',
    lengthCm: 300,
    widthCm: 80,
    thicknessMm: 18,
    usableMarginCm: 1.0,
    bladeKerfMm: 2.5,
    veinDirection: 'random',
  },
  {
    id: 'granite_320x120',
    name: 'Granite Khổ Lớn (320 × 120 cm)',
    lengthCm: 320,
    widthCm: 120,
    thicknessMm: 18,
    usableMarginCm: 1.5,
    bladeKerfMm: 3.0,
    veinDirection: 'random',
  },
  {
    id: 'sintered_320x160',
    name: 'Đá Nung Kết Jumbo (320 × 160 cm)',
    lengthCm: 320,
    widthCm: 160,
    thicknessMm: 12,
    usableMarginCm: 1.5,
    bladeKerfMm: 2.0,
    veinDirection: 'longitudinal',
  },
  {
    id: 'sintered_270x120',
    name: 'Đá Nung Kết Compact (270 × 120 cm)',
    lengthCm: 270,
    widthCm: 120,
    thicknessMm: 12,
    usableMarginCm: 1.0,
    bladeKerfMm: 2.0,
    veinDirection: 'longitudinal',
  },
];

interface OrientationOption {
  lengthCm: number;
  widthCm: number;
  isRotated: boolean;
}

/**
 * Xác định các góc xoay được phép dựa trên quy tắc chiều vân đá
 */
function getOrientationOptions(
  blankL: number,
  blankW: number,
  veinPolicy: VeinDirection
): OrientationOption[] {
  const normL = Math.max(blankL, blankW);
  const normW = Math.min(blankL, blankW);

  switch (veinPolicy) {
    case 'longitudinal':
      // Bắt buộc cạnh dài phôi song song với chiều dài tấm đá (giữ vân dài)
      return [{ lengthCm: normL, widthCm: normW, isRotated: false }];
    case 'transverse':
      // Bắt buộc cạnh dài phôi vuông góc với chiều dài tấm đá
      return [{ lengthCm: normW, widthCm: normL, isRotated: true }];
    case 'random':
    default:
      // Xoay tự do để tiết kiệm đá nhất: thử cả 2 chiều
      return [
        { lengthCm: normL, widthCm: normW, isRotated: false },
        { lengthCm: normW, widthCm: normL, isRotated: true },
      ];
  }
}

/**
 * Thuật toán xếp phôi theo tầng (Shelf / First-Fit Decreasing) cho danh sách phôi đã sắp xếp
 */
function packShelves(
  orderedPieces: StoneCutPiece[],
  baseSlabSpec: SlabSpec,
  strategyName: string
): MultiSlabNestingResult {
  const margin = baseSlabSpec.usableMarginCm;
  const kerf = baseSlabSpec.bladeKerfMm / 10; // Đổi mm sang cm
  const usableL = baseSlabSpec.lengthCm - 2 * margin;
  const usableW = baseSlabSpec.widthCm - 2 * margin;

  const slabPlans: SingleSlabPlan[] = [];
  const unplacedPieces: StoneCutPiece[] = [];

  // Mở tấm slab đầu tiên
  let currentSlabIndex = 1;
  let currentPlacedPieces: PlacedSlabPiece[] = [];
  let currentX = 0;
  let currentY = 0;
  let currentShelfHeight = 0;

  for (const piece of orderedPieces) {
    // Phôi có thể có số lượng > 1, xếp từng tấm con
    const count = Math.max(1, piece.quantity || 1);

    for (let c = 0; c < count; c++) {
      const options = getOrientationOptions(
        piece.blankLengthCm,
        piece.blankWidthCm,
        baseSlabSpec.veinDirection
      );

      // Kiểm tra phôi có lớn hơn kích thước tối đa của cả tấm đá không
      const fitsAnywhere = options.some(opt => opt.lengthCm <= usableL && opt.widthCm <= usableW);
      if (!fitsAnywhere) {
        unplacedPieces.push(piece);
        continue;
      }

      let placed = false;

      // 1. Thử đặt vào tầng hiện tại (current shelf)
      for (const opt of options) {
        if (currentX + opt.lengthCm <= usableL && currentY + opt.widthCm <= usableW) {
          currentPlacedPieces.push({
            piece,
            xCm: Number((margin + currentX).toFixed(2)),
            yCm: Number((margin + currentY).toFixed(2)),
            lengthCm: opt.lengthCm,
            widthCm: opt.widthCm,
            isRotated: opt.isRotated,
          });
          currentX += opt.lengthCm + kerf;
          currentShelfHeight = Math.max(currentShelfHeight, opt.widthCm);
          placed = true;
          break;
        }
      }

      if (placed) continue;

      // 2. Không vừa tầng hiện tại -> Mở tầng mới trên cùng tấm đá
      const nextY = currentY + currentShelfHeight + kerf;
      currentX = 0;
      let placedOnNewShelf = false;

      for (const opt of options) {
        if (opt.lengthCm <= usableL && nextY + opt.widthCm <= usableW) {
          currentY = nextY;
          currentShelfHeight = opt.widthCm;
          currentPlacedPieces.push({
            piece,
            xCm: Number((margin + currentX).toFixed(2)),
            yCm: Number((margin + currentY).toFixed(2)),
            lengthCm: opt.lengthCm,
            widthCm: opt.widthCm,
            isRotated: opt.isRotated,
          });
          currentX = opt.lengthCm + kerf;
          placedOnNewShelf = true;
          break;
        }
      }

      if (placedOnNewShelf) continue;

      // 3. Tấm đá hiện tại đã đầy -> Đóng tấm đá này lại, lưu trữ và mở tấm đá tiếp theo
      if (currentPlacedPieces.length > 0) {
        slabPlans.push(
          createSingleSlabPlan(currentSlabIndex, baseSlabSpec, currentPlacedPieces, usableL, usableW, margin)
        );
      }

      currentSlabIndex++;
      currentPlacedPieces = [];
      currentX = 0;
      currentY = 0;
      currentShelfHeight = 0;

      // Thử đặt vào đầu tấm đá mới
      for (const opt of options) {
        if (opt.lengthCm <= usableL && opt.widthCm <= usableW) {
          currentPlacedPieces.push({
            piece,
            xCm: Number((margin + currentX).toFixed(2)),
            yCm: Number((margin + currentY).toFixed(2)),
            lengthCm: opt.lengthCm,
            widthCm: opt.widthCm,
            isRotated: opt.isRotated,
          });
          currentX = opt.lengthCm + kerf;
          currentShelfHeight = opt.widthCm;
          placed = true;
          break;
        }
      }

      if (!placed) {
        unplacedPieces.push(piece);
      }
    }
  }

  // Đóng tấm đá cuối cùng nếu có chứa phôi
  if (currentPlacedPieces.length > 0) {
    slabPlans.push(
      createSingleSlabPlan(currentSlabIndex, baseSlabSpec, currentPlacedPieces, usableL, usableW, margin)
    );
  }

  // Tính toán diện tích và hiệu quả tổng thể
  let totalPieceAreaCm2 = 0;
  for (const plan of slabPlans) {
    for (const p of plan.placedPieces) {
      totalPieceAreaCm2 += p.lengthCm * p.widthCm;
    }
  }

  const totalSlabAreaM2 = slabPlans.reduce((sum, s) => sum + s.slabSpec.lengthCm * s.slabSpec.widthCm / 10000, 0);
  const totalPieceAreaM2 = totalPieceAreaCm2 / 10000;
  const totalWasteM2 = Math.max(0, totalSlabAreaM2 - totalPieceAreaM2);
  const overallWastePercentage = totalSlabAreaM2 > 0 ? (totalWasteM2 / totalSlabAreaM2) * 100 : 0;

  return {
    strategyName,
    slabs: slabPlans,
    unplacedPieces,
    totalPieceAreaM2: Number(totalPieceAreaM2.toFixed(3)),
    totalSlabAreaM2: Number(totalSlabAreaM2.toFixed(3)),
    totalWasteM2: Number(totalWasteM2.toFixed(3)),
    overallWastePercentage: Number(overallWastePercentage.toFixed(1)),
    isFeasible: unplacedPieces.length === 0 && slabPlans.length > 0,
  };
}

/**
 * Tạo bản ghi thống kê và tìm mẩu phôi đá thừa (Remnants) cho 1 tấm đá
 */
function createSingleSlabPlan(
  slabIndex: number,
  slabSpec: SlabSpec,
  placedPieces: PlacedSlabPiece[],
  usableL: number,
  usableW: number,
  margin: number
): SingleSlabPlan {
  let usedAreaCm2 = 0;
  let maxX = 0;
  let maxY = 0;

  for (const p of placedPieces) {
    usedAreaCm2 += p.lengthCm * p.widthCm;
    maxX = Math.max(maxX, p.xCm + p.lengthCm - margin);
    maxY = Math.max(maxY, p.yCm + p.widthCm - margin);
  }

  const usableAreaCm2 = usableL * usableW;
  const usedAreaM2 = usedAreaCm2 / 10000;
  const usableAreaM2 = usableAreaCm2 / 10000;
  const wasteAreaM2 = Math.max(0, (slabSpec.lengthCm * slabSpec.widthCm / 10000) - usedAreaM2);
  const wastePercentage = slabSpec.lengthCm * slabSpec.widthCm > 0
    ? (wasteAreaM2 / (slabSpec.lengthCm * slabSpec.widthCm / 10000)) * 100
    : 0;

  // Nhận diện mẩu phôi thừa an toàn (Safe Remnants >= 0.08 m2)
  const remnants: SlabRemnant[] = [];

  // Mẩu thừa phía bên phải (strip to the right)
  const rightWidth = usableL - maxX;
  if (rightWidth >= 15 && usableW >= 30) {
    const area = (rightWidth * usableW) / 10000;
    if (area >= 0.06) {
      remnants.push({
        xCm: Number((margin + maxX).toFixed(1)),
        yCm: margin,
        lengthCm: Number(rightWidth.toFixed(1)),
        widthCm: Number(usableW.toFixed(1)),
        areaM2: Number(area.toFixed(3)),
      });
    }
  }

  // Mẩu thừa phía bên dưới (strip at the bottom)
  const bottomHeight = usableW - maxY;
  if (bottomHeight >= 15 && maxX >= 30) {
    const area = (maxX * bottomHeight) / 10000;
    if (area >= 0.06) {
      remnants.push({
        xCm: margin,
        yCm: Number((margin + maxY).toFixed(1)),
        lengthCm: Number(maxX.toFixed(1)),
        widthCm: Number(bottomHeight.toFixed(1)),
        areaM2: Number(area.toFixed(3)),
      });
    }
  }

  return {
    slabIndex,
    slabSpec,
    placedPieces,
    remnants,
    usedAreaM2: Number(usedAreaM2.toFixed(3)),
    usableAreaM2: Number(usableAreaM2.toFixed(3)),
    wasteAreaM2: Number(wasteAreaM2.toFixed(3)),
    wastePercentage: Number(wastePercentage.toFixed(1)),
  };
}

export function getMaterialGroupLabel(colorRole: string, thicknessMm = 18): string {
  const colorMap: Record<string, string> = {
    primary_light: 'Đá Chính Màu Sáng (Kem/Trắng)',
    core_dark: 'Đá Nhân/Điểm Nhấn Màu Đen',
    accent_mid: 'Đá Vàng/Hoa Văn',
    riser: 'Đá Cổ Bậc Đứng',
  };
  const label = colorMap[colorRole] ?? colorRole;
  return `${label} (${thicknessMm}mm)`;
}

function optimizeSingleGroup(
  pieces: StoneCutPiece[],
  slabSpec: SlabSpec,
  groupLabel: string
): MultiSlabNestingResult {
  // Chiến lược 1: Ưu tiên diện tích lớn xếp trước (AREA)
  const byArea = [...pieces].sort(
    (a, b) => b.blankLengthCm * b.blankWidthCm - a.blankLengthCm * a.blankWidthCm
  );
  const planArea = packShelves(byArea, slabSpec, `Chiến lược 1 (${groupLabel}): Diện tích lớn xếp trước`);

  // Chiến lược 2: Ưu tiên chiều dài dài nhất xếp trước (LONG)
  const byLong = [...pieces].sort(
    (a, b) => Math.max(b.blankLengthCm, b.blankWidthCm) - Math.max(a.blankLengthCm, a.blankWidthCm)
  );
  const planLong = packShelves(byLong, slabSpec, `Chiến lược 2 (${groupLabel}): Phôi dài xếp trước`);

  // Chiến lược 3: Ưu tiên khổ rộng lớn xếp trước (WIDTH)
  const byWidth = [...pieces].sort(
    (a, b) => Math.min(b.blankLengthCm, b.blankWidthCm) - Math.min(a.blankLengthCm, a.blankWidthCm)
  );
  const planWidth = packShelves(byWidth, slabSpec, `Chiến lược 3 (${groupLabel}): Khổ rộng xếp trước`);

  const candidates = [planArea, planLong, planWidth];

  candidates.sort((a, b) => {
    if (a.isFeasible !== b.isFeasible) return a.isFeasible ? -1 : 1;
    if (a.slabs.length !== b.slabs.length) return a.slabs.length - b.slabs.length;
    return a.overallWastePercentage - b.overallWastePercentage;
  });

  const best = candidates[0];
  best.slabs.forEach((s) => {
    s.materialGroupLabel = groupLabel;
  });
  return best;
}

/**
 * Tối ưu hóa xếp phôi đa chiến lược (Multi-Strategy Slab Nesting Optimizer)
 * BẮT BUỘC: Nhóm phôi theo màu đá và độ dày trước khi xếp — KHÔNG gom đá khác màu lên cùng 1 tấm slab!
 */
export function optimizeSlabLayout(
  pieces: StoneCutPiece[],
  slabSpec: SlabSpec
): MultiSlabNestingResult {
  if (!pieces || pieces.length === 0) {
    return {
      strategyName: 'Không có phôi',
      slabs: [],
      unplacedPieces: [],
      totalPieceAreaM2: 0,
      totalSlabAreaM2: 0,
      totalWasteM2: 0,
      overallWastePercentage: 0,
      isFeasible: false,
    };
  }

  // 1. Phân nhóm độc lập theo colorRole, materialLabel và độ dày thicknessMm (Lỗi 6 + ContextLibrary)
  const groups: Record<string, StoneCutPiece[]> = {};
  for (const piece of pieces) {
    const thick = piece.thicknessMm ?? slabSpec.thicknessMm ?? 18;
    const mat = piece.materialLabel?.trim() || piece.colorRole;
    const key = `${piece.colorRole}_${mat}_${thick}mm`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(piece);
  }

  const allSlabs: SingleSlabPlan[] = [];
  const allUnplaced: StoneCutPiece[] = [];
  let totalPieceArea = 0;
  let totalSlabArea = 0;
  let totalWasteArea = 0;
  let allFeasible = true;
  let slabCounter = 1;

  for (const groupPieces of Object.values(groups)) {
    const first = groupPieces[0];
    const thick = first.thicknessMm ?? slabSpec.thicknessMm ?? 18;
    const groupLabel = first.materialLabel ?? getMaterialGroupLabel(first.colorRole, thick);

    const groupResult = optimizeSingleGroup(groupPieces, slabSpec, groupLabel);

    if (!groupResult.isFeasible) allFeasible = false;
    allUnplaced.push(...groupResult.unplacedPieces);
    totalPieceArea += groupResult.totalPieceAreaM2;
    totalSlabArea += groupResult.totalSlabAreaM2;
    totalWasteArea += groupResult.totalWasteM2;

    for (const slab of groupResult.slabs) {
      allSlabs.push({
        ...slab,
        slabIndex: slabCounter++,
        materialGroupLabel: groupLabel,
      });
    }
  }

  const overallWastePct =
    totalSlabArea > 0 ? Number(((totalWasteArea / totalSlabArea) * 100).toFixed(1)) : 0;

  return {
    strategyName: `Xếp phôi theo ${Object.keys(groups).length} nhóm vật liệu độc lập`,
    slabs: allSlabs,
    unplacedPieces: allUnplaced,
    totalPieceAreaM2: Number(totalPieceArea.toFixed(3)),
    totalSlabAreaM2: Number(totalSlabArea.toFixed(3)),
    totalWasteM2: Number(totalWasteArea.toFixed(3)),
    overallWastePercentage: overallWastePct,
    isFeasible: allFeasible,
  };
}
