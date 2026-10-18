// src/engine/math/fieldModules.ts
import type { StoneCutPiece, TemplateGuideItem, WasteRegion } from '../../types/stone';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const round1 = (n: number): number => Math.round(n * 10) / 10;

// ============================================================================
// 1. PHÂN HỆ ĐO BẬC UỐN LƯỢN TỰ DO BẰNG PHƯƠNG PHÁP CĂNG DÂY THẲNG XƯƠNG CÁ
// ============================================================================

export function calcFishboneCurveSlab(params: {
  chordLengthAbCm: number;   // Chiều dài sợi dây thẳng căng từ A đến B (cm)
  measuredOffsetsCm: number[]; // Mảng khoảng cách đo vuông góc từ dây vào vách cong (VD: 6 mốc)
  addMarginCm: number;       // Độ cộng thêm Lơi mũi hoặc Gối cổ (Mặc định: +2.0 cm)
}) {
  const { chordLengthAbCm, measuredOffsetsCm, addMarginCm } = params;
  const intervals = Math.max(1, measuredOffsetsCm.length - 1);
  const stepXCm = round1(chordLengthAbCm / intervals);
  const cutOffsetsCm = measuredOffsetsCm.map((y) => round1(y + addMarginCm));
  const maxBlankWidthCm = round1(Math.max(...cutOffsetsCm) + 2.0);
  const blankLengthCm = round1(chordLengthAbCm + 4.0);

  const xMarksCm = measuredOffsetsCm.map((_, idx) => round1(idx * stepXCm));

  const cutPiece: StoneCutPiece = {
    id: 'fishbone_curve_slab',
    partName: 'Mặt Bậc Uốn Lượn (Đo Dây Xương Cá)',
    colorRole: 'primary_light',
    quantity: 1,
    blankWidthCm: maxBlankWidthCm,
    blankLengthCm,
    markingInstructions: [
      `1. Lấy mép thẳng dưới cùng của tấm phôi chữ nhật làm dây chuẩn AB = ${chordLengthAbCm} cm.`,
      `2. Dọc theo mép đáy, chấm các vạch cách đều ${stepXCm} cm: [${xMarksCm.join(' → ')} cm].`,
      `3. Tại mỗi vạch, đặt thước ke 90° đo thẳng lên mặt đá (đã +${addMarginCm}cm): [${cutOffsetsCm.join(' → ')} cm].`,
      `4. Uốn thanh nẹp Alu đi qua các điểm vừa chấm để vạch đường cong cắt đá.`,
    ],
    edgeFinishing: 'Cắt lượn theo đường cong và mài bóng/líp mòi cạnh mũi.',
  };

  return {
    stepXCm,
    xMarksCm,
    cutOffsetsCm,
    maxBlankWidthCm,
    blankLengthCm,
    cutPiece,
  };
}

// ============================================================================
// 2. TRỌN BỘ HOA VĂN SAO 3D RÁP MÀI (3, 4, 5, 6, 8 CÁNH)
// ============================================================================

export type Star3DType = 'star_6' | 'star_5' | 'star_4' | 'star_3' | 'star_8' | 'pattern_cube';

export interface StarPieceInfo {
  id: string;
  name: string;
  role: 'light' | 'medium' | 'dark';
  colorName: string;
  angleDeg: number;
  sideLengthCm: number;
  stripWidthCm: number;
  quantity: number;
  description: string;
}

export interface FabricationGuideStep {
  stepIndex: number;
  title: string;
  instruction: string;
  measurementDetails: string;
  artisanWarning?: string;
}

export interface Star3DResult {
  starType: Star3DType;
  starName: string;
  outerRadiusCm: number;
  innerRadiusCm: number;
  totalPieces: number;
  ridgeLengthCm: number;
  halfWingWidthCm: number;
  stripWidthCm: number;
  miterAngleDeg: number;
  tipAngleDeg: number;
  backgroundRecessSizeCm: number;
  jigDescription: string;
  masterTips: string[];
  fabricationSteps: FabricationGuideStep[];
  pieces: StarPieceInfo[];
  cutPieces: StoneCutPiece[];
  templates?: TemplateGuideItem[];
  wasteRegions?: WasteRegion[];
  warnings?: string[];
}

export function calc3DStarPatternAndJig(params: {
  starType: Star3DType;
  outerRadiusCm: number;        // Bán kính phủ bì ngoài của ngôi sao (cm)
  stoneThicknessMm?: number;    // Độ dày đá (VD: 20mm Granite hoặc 12mm Nung kết)
}): Star3DResult {
  const { starType, outerRadiusCm, stoneThicknessMm = 20 } = params;
  const warnings: string[] = [];
  if (!Number.isFinite(outerRadiusCm) || outerRadiusCm <= 0) {
    warnings.push('Bán kính ngoài không hợp lệ: phải là số dương lớn hơn 0');
    return {
      starType,
      starName: 'Ngôi sao không hợp lệ',
      outerRadiusCm: 0,
      innerRadiusCm: 0,
      totalPieces: 0,
      ridgeLengthCm: 0,
      halfWingWidthCm: 0,
      stripWidthCm: 0,
      miterAngleDeg: 0,
      tipAngleDeg: 0,
      backgroundRecessSizeCm: 0,
      jigDescription: 'Không hợp lệ',
      masterTips: [],
      fabricationSteps: [],
      pieces: [],
      cutPieces: [],
      templates: [],
      warnings,
    };
  }
  const R = outerRadiusCm;
  if (R < 10) {
    warnings.push('Bán kính nhỏ hơn 10 cm: các mũi nhọn rất mảnh, cần kiểm tra khả năng cắt thực tế theo loại đá');
  }
  const thicknessMm = stoneThicknessMm;

  switch (starType) {
    // ------------------------------------------------------------------------
    // 1. SAO 6 CÁNH 3D: 6 Cánh Nhọn Vát Gân Sống Trâu (12 Tam Giác Ghép Chụm Tâm)
    // ------------------------------------------------------------------------
    case 'star_6': {
      const r = round1(R * 0.42);
      const ridgeLen = round1(R);
      const sideHyp = round1(Math.sqrt(R * R + r * r - 2 * R * r * Math.cos(30 * DEG_TO_RAD)));
      const stripWidth = round1(r * Math.sin(30 * DEG_TO_RAD));
      const halfWingW = stripWidth;
      const halfTipAngle = Math.asin((r * Math.sin(30 * DEG_TO_RAD)) / sideHyp) * RAD_TO_DEG;
      const tipAngle = round1(halfTipAngle * 2);
      const recessSide = round1(R * 2 + 6);

      const pieces: StarPieceInfo[] = [
        {
          id: 's6_light',
          name: '6 Nửa Cánh Đón Sáng (Tam Giác Trái)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Ý / Vàng Hoàng Gia',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 6,
          description: '6 tam giác vát đón sáng, ôm lấy sườn trái của 6 đường sống gân sao.',
        },
        {
          id: 's6_dark',
          name: '6 Nửa Cánh Hút Tối (Tam Giác Phải)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Nâu Cafe Tây Ban Nha',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 6,
          description: '6 tam giác đổ bóng tối, ôm lấy sườn phải của 6 đường sống gân sao tạo khối 3D.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's6_light_strip',
          partName: 'Dải Phôi Xẻ Thẳng Đá Trắng Sáng (Cắt 6 Nửa Cánh Trái)',
          colorRole: 'primary_light',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 7),
          markingInstructions: [
            `1. Xẻ 1 dải đá màu sáng bản rộng chuẩn W = ${stripWidth} cm từ tấm slab.`,
            `2. Gá cữ chặn bàn trượt cắt nước góc nhọn đỉnh ${round1(halfTipAngle)}° và góc chân tâm 30°.`,
            `3. Cắt hàng loạt 6 tam giác nửa cánh trái có cạnh sống lưng = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
          ],
          edgeFinishing: `Mài vát sống lưng 12°-15° dọc cạnh ${ridgeLen}cm để nổi gân 3D sống trâu.`,
        },
        {
          id: 's6_dark_strip',
          partName: 'Dải Phôi Xẻ Thẳng Đá Đen Tối (Cắt 6 Nửa Cánh Phải)',
          colorRole: 'core_dark',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 7),
          markingInstructions: [
            `1. Xẻ 1 dải đá Đen Kim Sa bản rộng chuẩn W = ${stripWidth} cm.`,
            `2. Cắt 6 tam giác nửa cánh phải đối xứng gương hoàn toàn với nửa cánh sáng.`,
          ],
          edgeFinishing: `Mài vát sống lưng 12°-15° dọc cạnh ${ridgeLen}cm để khớp khít gân với nửa sáng.`,
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Xẻ 2 Dải Phôi Thẳng Song Song Từ Tấm Slab',
          instruction: `Xẻ 2 dải đá thẳng tắp (1 dải đá Trắng sáng, 1 dải đá Đen tối) với bản rộng chuẩn W = ${stripWidth} cm.`,
          measurementDetails: `Khổ xẻ: Dày ${thicknessMm}mm × Rộng ${stripWidth}cm × Dài ${round1(sideHyp * 7)}cm.`,
          artisanWarning: 'Hai mép dải xẻ phải song song tuyệt đối (dung sai < 0.3mm) để góc ghép không bị hở.',
        },
        {
          stepIndex: 2,
          title: 'Gá Cữ Bàn Đẩy Cắt Nước Kim Cương Cắt Hàng Loạt 12 Tam Giác',
          instruction: `Chặn cữ góc cắt nước: Cắt 6 tam giác sáng và 6 tam giác tối theo đúng chiều dài sống lưng ${ridgeLen} cm và cạnh xiên ${sideHyp} cm.`,
          measurementDetails: `Góc đỉnh nhọn: ${tipAngle}° (mỗi nửa cánh ${round1(halfTipAngle)}°). Chiều dài sống lưng: ${ridgeLen} cm.`,
        },
        {
          stepIndex: 3,
          title: 'Mài Vát Sống Gân 3D (Bevel Chamfer 12° - 15°)',
          instruction: `Dọc cạnh sống lưng ${ridgeLen} cm tiếp giáp giữa nửa sáng và nửa tối, mài vát nhẹ 1.5 - 2mm góc 12° - 15°.`,
          measurementDetails: 'Dùng lưỡi mài số #150 → #500 → #1000 → #3000 đánh bóng gương đường sống gân.',
          artisanWarning: 'Không mài lẹm vào mũi nhọn đỉnh cánh; chỉ vuốt sống gân để khi rọi đèn tạo bóng đổ 3D sâu hun hút.',
        },
        {
          stepIndex: 4,
          title: 'Ráp Khô Trên Dưỡng 1:1 & Dán Lưới Thủy Tinh Keo AB',
          instruction: `Vẽ dưỡng 1:1 với 6 trục 60° lên mặt bàn phẳng. Xếp khô toàn bộ 12 viên kiểm tra độ khít (< 0.5mm). Dán băng keo giấy mặt tiền, lật úp mặt đáy quét keo AB pha bột đá + ép 1 lớp lưới sợi thủy tinh gia cường.`,
          measurementDetails: 'Chờ keo AB đóng rắn 3 - 4 tiếng thành một tấm hoa văn liền khối vững chắc, không bao giờ gãy cánh.',
        },
        {
          stepIndex: 5,
          title: 'Dưỡng Khoét Âm Sàn Chiếu Nghỉ & Hạ Nivo',
          instruction: `Dùng khối sao hoàn thiện làm cữ dưỡng áp lên sàn đá chiếu nghỉ, lấy bút lông vạch biên dạng sao 6 cánh. Dùng máy cắt cầm tay tỉa khoét âm lòng sâu đúng ${thicknessMm}mm.`,
          measurementDetails: `Kích thước ô khoét vuông bao ngoài tối thiểu: ${recessSide} × ${recessSide} cm.`,
          artisanWarning: 'Trát đều hồ dầu/keo dán đá c60, hạ trọn cụm sao vào tim sàn, dùng búa cao su và thước nivo gõ phẳng tuyệt đối mặt đá.',
        },
      ];

      return {
        starType: 'star_6',
        starName: 'Sao 6 Cánh 3D (6 Cánh Nhọn Vát Gân Sống Trâu)',
        outerRadiusCm: R,
        innerRadiusCm: r,
        totalPieces: 12,
        ridgeLengthCm: ridgeLen,
        halfWingWidthCm: halfWingW,
        stripWidthCm: stripWidth,
        miterAngleDeg: 60,
        tipAngleDeg: tipAngle,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá sao 6 cánh nhọn: R = ${R}cm, thắt eo r = ${r}cm, 12 tam giác vát phối sáng/tối.`,
        masterTips: [
          'Đây là mẫu sao 6 cánh nhọn vát gân thực thụ, hoàn toàn khác khối hộp lập phương.',
          'Mỗi cánh sao nhọn hoắt gồm 1 nửa Trắng + 1 nửa Đen chụm sống gân, khi ánh đèn rọi vào tạo hiệu ứng 3D khối nổi vươn cao.',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        warnings,
      };
    }

    // ------------------------------------------------------------------------
    // ------------------------------------------------------------------------
    // 2. SAO 3 CÁNH 3D: Phi Tiêu Nhọn 3 Cánh Vát Gân 120° (6 Tam Giác Ghép)
    // ------------------------------------------------------------------------
    case 'star_3': {
      const r = round1(R * 0.28);
      const ridgeLen = round1(R);
      const sideHyp = round1(Math.sqrt(R * R + r * r - 2 * R * r * Math.cos(60 * DEG_TO_RAD)));
      const stripWidth = round1(r * Math.sin(60 * DEG_TO_RAD));
      const halfTipAngle = Math.asin((r * Math.sin(60 * DEG_TO_RAD)) / sideHyp) * RAD_TO_DEG;
      const tipAngle = round1(halfTipAngle * 2);
      const recessSide = round1(R * 2 + 4);

      const pieces: StarPieceInfo[] = [
        {
          id: 's3_light',
          name: '3 Nửa Cánh Đón Sáng (Tam Giác Trái)',
          role: 'light',
          colorName: 'Trắng Sứ / Vàng Hoàng Gia',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 3,
          description: '3 tam giác vát sáng ôm sườn đón sáng của 3 cánh phi tiêu.',
        },
        {
          id: 's3_dark',
          name: '3 Nửa Cánh Hút Tối (Tam Giác Phải)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Đỏ Ruby',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 3,
          description: '3 tam giác vát tối tạo bóng đổ làm nhô cao sống gân 3 cánh.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's3_light_strip',
          partName: 'Dải Phôi Đá Sáng (Cắt 3 Nửa Cánh Trái)',
          colorRole: 'primary_light',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 4),
          markingInstructions: [
            `1. Xẻ dải đá màu sáng bản rộng W = ${stripWidth} cm.`,
            `2. Gá cữ chặn bàn đẩy: góc nhọn đỉnh ${round1(halfTipAngle)}°, cạnh sống gân = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
            `3. Cắt 3 tam giác nửa cánh trái.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 12°-15° tạo gân nổi phi tiêu.',
        },
        {
          id: 's3_dark_strip',
          partName: 'Dải Phôi Đá Tối (Cắt 3 Nửa Cánh Phải)',
          colorRole: 'core_dark',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 4),
          markingInstructions: [
            `1. Xẻ dải đá tối bản rộng W = ${stripWidth} cm.`,
            `2. Cắt 3 tam giác nửa cánh phải đối xứng gương.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 12°-15° tạo gân nổi phi tiêu.',
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Xẻ Phôi 2 Dải Đá Sáng & Tối',
          instruction: `Xẻ dải đá phẳng bản rộng chuẩn W = ${stripWidth} cm từ 2 tấm slab màu đối lập.`,
          measurementDetails: `Bản rộng: ${stripWidth} cm. Chiều dài phôi tối thiểu: ${round1(sideHyp * 4)} cm.`,
        },
        {
          stepIndex: 2,
          title: 'Cắt 6 Tam Giác Sống Nhọn 120°',
          instruction: `Cắt 3 tam giác sáng và 3 tam giác tối có sống gân = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm, góc mũi = ${tipAngle}°.`,
          measurementDetails: `Góc mũi cánh nhọn: ${tipAngle}°. Góc chụm tâm: 60° mỗi nửa cánh.`,
        },
        {
          stepIndex: 3,
          title: 'Mài Vát Gân Phi Tiêu 3D',
          instruction: 'Mài vát 12° dọc sống lưng giữa 2 nửa cánh, đánh bóng gương từ số #150 đến #3000.',
          measurementDetails: 'Độ bóng đồng nhất với bề mặt slab nguyên bản.',
        },
        {
          stepIndex: 4,
          title: 'Ghép Khô & Đổ Keo AB Lưới Thủy Tinh Mặt Đáy',
          instruction: 'Căn 3 cánh đối xứng 120° trên dưỡng tim. Dán cố định mặt trên, lật đáy trát keo AB + dán lưới sợi thủy tinh.',
          measurementDetails: 'Khe ghép mí khít < 0.3mm.',
        },
        {
          stepIndex: 5,
          title: 'Khoét Lòng Âm Thân Cột Hoặc Chiếu Nghỉ',
          instruction: 'Khoét âm sâu bằng chiều dày đá, đặt trọn cụm sao phi tiêu vào và cân nivo phẳng mặt nền.',
          measurementDetails: `Kích thước bao sàn tối thiểu: ${recessSide} × ${recessSide} cm.`,
        },
      ];

      return {
        starType: 'star_3',
        starName: 'Sao 3 Cánh 3D (Phi Tiêu Nhọn Vát Gân 120°)',
        outerRadiusCm: R,
        innerRadiusCm: r,
        totalPieces: 6,
        ridgeLengthCm: ridgeLen,
        halfWingWidthCm: stripWidth,
        stripWidthCm: stripWidth,
        miterAngleDeg: 120,
        tipAngleDeg: tipAngle,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá phi tiêu 3 cánh nhọn: R = ${R}cm, thắt eo r = ${r}cm, 3 cánh đối xứng 120°.`,
        masterTips: [
          'Đây là mẫu Sao 3 cánh nhọn phi tiêu vát gân thực thụ, KHÔNG phải khối hộp isometric.',
          'Cực kỳ đắc địa khi gắn tại tâm thân cột vuông sảnh hoặc tâm chiếu nghỉ hẹp.',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        warnings,
      };
    }

    // ------------------------------------------------------------------------
    // 3. SAO 4 CÁNH 3D: La Bàn Hải Trình 4 Phương Sống Nổi (8 Tam Giác Ghép)
    // ------------------------------------------------------------------------
    case 'star_4': {
      const r = round1(R * 0.414);
      const ridgeLen = round1(R);
      const sideHyp = round1(Math.sqrt(R * R + r * r - 2 * R * r * Math.cos(45 * DEG_TO_RAD)));
      const stripWidth = round1(r * Math.sin(45 * DEG_TO_RAD));
      const halfTipAngle = Math.asin((r * Math.sin(45 * DEG_TO_RAD)) / sideHyp) * RAD_TO_DEG;
      const tipAngle = round1(halfTipAngle * 2);
      const recessSide = round1(R * 2 + 4);

      const pieces: StarPieceInfo[] = [
        {
          id: 's4_light',
          name: '4 Nửa Cánh Đón Sáng (Tam Giác Trái)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Ý',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 4,
          description: '4 tam giác nửa cánh đón sáng theo 4 phương Đông - Tây - Nam - Bắc.',
        },
        {
          id: 's4_dark',
          name: '4 Nửa Cánh Hút Tối (Tam Giác Phải)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Xanh Rêu Đậm',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 4,
          description: '4 tam giác nửa cánh đổ bóng theo 4 phương tạo sống gân chữ thập.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's4_light_strip',
          partName: 'Dải Phôi Đá Sáng (Cắt 4 Nửa Cánh Trái)',
          colorRole: 'primary_light',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 5),
          markingInstructions: [
            `1. Xẻ dải đá sáng bản rộng W = ${stripWidth} cm.`,
            `2. Gá cữ chặn góc nhọn đỉnh ${round1(halfTipAngle)}°, cạnh sống = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 12°-15° tạo sống chỉ la bàn nổi sắc nét.',
        },
        {
          id: 's4_dark_strip',
          partName: 'Dải Phôi Đá Tối (Cắt 4 Nửa Cánh Phải)',
          colorRole: 'core_dark',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 5),
          markingInstructions: [
            `1. Xẻ dải đá tối bản rộng W = ${stripWidth} cm.`,
            `2. Cắt 4 tam giác đối xứng gương hoàn toàn với nửa cánh sáng.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 12°-15° tạo sống chỉ la bàn nổi.',
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Xẻ 2 Dải Phôi La Bàn Bản Rộng Chuẩn',
          instruction: `Xẻ dải đá sáng và tối với bản rộng chuẩn W = ${stripWidth} cm.`,
          measurementDetails: `Bản rộng: ${stripWidth} cm. Chiều dài dải: ${round1(sideHyp * 5)} cm.`,
        },
        {
          stepIndex: 2,
          title: 'Cắt 8 Tam Giác La Bàn 4 Phương',
          instruction: `Cắt 4 tam giác sáng và 4 tam giác tối theo cữ bàn trượt. Cạnh sống = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
          measurementDetails: `Góc nhọn đỉnh mỗi cánh: ${tipAngle}°. Góc đáy chụm tâm: 45°.`,
        },
        {
          stepIndex: 3,
          title: 'Mài Vát Sống Gân La Bàn Nổi Khối',
          instruction: 'Mài vát 12°-15° mép sống gân, đánh bóng hoàn thiện từ #150 đến #3000.',
          measurementDetails: 'Tạo cảm giác 4 mũi kim la bàn nổi bổng khỏi mặt sàn.',
        },
        {
          stepIndex: 4,
          title: 'Ghép Khô & Đổ Keo AB Lưới Thủy Tinh Mặt Đáy',
          instruction: 'Ráp 8 miếng trên dưỡng chữ thập vuông góc 90°. Dán băng dính mặt trên, trát keo AB + dán lưới thủy tinh đáy.',
          measurementDetails: 'Dung sai đường ron ghép mí < 0.3mm.',
        },
        {
          stepIndex: 5,
          title: 'Khoét Âm Sàn Chiếu Nghỉ & Lát Nền',
          instruction: 'Dùng cữ khoét âm sàn theo biên dạng sao 4 cánh, hạ trọn cụm sao và cân nivo phẳng.',
          measurementDetails: `Khổ ô khoét vuông bao ngoài: ${recessSide} × ${recessSide} cm.`,
        },
      ];

      return {
        starType: 'star_4',
        starName: 'Sao 4 Cánh 3D (La Bàn Hải Trình 4 Phương Sống Nổi)',
        outerRadiusCm: R,
        innerRadiusCm: r,
        totalPieces: 8,
        ridgeLengthCm: ridgeLen,
        halfWingWidthCm: stripWidth,
        stripWidthCm: stripWidth,
        miterAngleDeg: 90,
        tipAngleDeg: tipAngle,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá la bàn 4 cánh nhọn: R = ${R}cm, thắt eo r = ${r}cm, 8 tam giác phối sáng/tối.`,
        masterTips: [
          'Biểu tượng định hướng phong thủy vững chãi, hướng tài lộc 4 phương về nhà.',
          'Mỗi cánh sao gồm 1 nửa Trắng + 1 nửa Đen ghép chung sống gân chéo, hiệu ứng la bàn 3D sống động.',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        warnings,
      };
    }

    // ------------------------------------------------------------------------
    // 4. SAO 5 CÁNH 3D: Ngôi Sao Vàng Dập Sống Gân Tỉ Lệ Vàng (10 Tam Giác Ghép)
    // ------------------------------------------------------------------------
    case 'star_5': {
      const r = round1(R * 0.382);
      const ridgeLen = round1(R);
      const sideHyp = round1(Math.sqrt(R * R + r * r - 2 * R * r * Math.cos(36 * DEG_TO_RAD)));
      const stripWidth = round1(r * Math.sin(36 * DEG_TO_RAD));
      const halfTipAngle = Math.asin((r * Math.sin(36 * DEG_TO_RAD)) / sideHyp) * RAD_TO_DEG;
      const tipAngle = round1(halfTipAngle * 2);
      const recessSide = round1(R * 2 + 4);

      const pieces: StarPieceInfo[] = [
        {
          id: 's5_light',
          name: '5 Nửa Cánh Hướng Sáng (Tam Giác Trái)',
          role: 'light',
          colorName: 'Vàng Nghệ / Vàng Hoàng Gia',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 5,
          description: '5 tam giác nửa cánh bên trái sườn đón ánh sáng.',
        },
        {
          id: 's5_dark',
          name: '5 Nửa Cánh Hướng Tối (Tam Giác Phải)',
          role: 'dark',
          colorName: 'Đỏ Ruby / Nâu Đỏ Ấn Độ',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 5,
          description: '5 tam giác nửa cánh bên phải đổ bóng tạo sống gân nhô cao ở giữa cánh.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's5_light_strip',
          partName: 'Dải Phôi Đá Vàng (Cắt 5 Nửa Cánh Trái)',
          colorRole: 'accent_mid',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 6),
          markingInstructions: [
            `1. Xẻ dải đá vàng bản rộng W = ${stripWidth} cm.`,
            `2. Gá cữ chặn góc nhọn đỉnh ${round1(halfTipAngle)}°, cạnh sống = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 15° tạo gân sao dập nổi 3D.',
        },
        {
          id: 's5_dark_strip',
          partName: 'Dải Phôi Đá Đỏ (Cắt 5 Nửa Cánh Phải)',
          colorRole: 'core_dark',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(sideHyp * 6),
          markingInstructions: [
            `1. Xẻ dải đá đỏ bản rộng W = ${stripWidth} cm.`,
            `2. Cắt 5 tam giác đối xứng gương hoàn toàn với nửa cánh vàng.`,
          ],
          edgeFinishing: 'Mài vát sống lưng 15° tạo gân sao dập nổi 3D.',
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Xẻ 2 Dải Phôi Đá Vàng & Đỏ Tỉ Lệ Vàng',
          instruction: `Xẻ dải đá bản rộng chuẩn W = ${stripWidth} cm từ slab Vàng Hoàng Gia và Đỏ Ruby.`,
          measurementDetails: `Bản rộng: ${stripWidth} cm. Chiều dài dải: ${round1(sideHyp * 6)} cm.`,
        },
        {
          stepIndex: 2,
          title: 'Cắt Hàng Loạt 10 Tam Giác Cánh Sao',
          instruction: `Cắt 5 tam giác vàng và 5 tam giác đỏ theo cữ bàn trượt. Cạnh sống = ${ridgeLen} cm, cạnh xiên = ${sideHyp} cm.`,
          measurementDetails: `Góc nhọn đỉnh mỗi cánh: ${tipAngle}°. Góc chân tâm: 36° mỗi nửa cánh.`,
        },
        {
          stepIndex: 3,
          title: 'Mài Vát Gân Sống Nổi Tỉ Lệ Vàng',
          instruction: 'Mài vát 15° dọc theo 5 đường sống gân nối từ tâm ra 5 đỉnh cánh, đánh bóng gương.',
          measurementDetails: 'Tạo cảm giác ngôi sao vàng như được dập nổi bằng đồng nguyên khối.',
        },
        {
          stepIndex: 4,
          title: 'Ghép Khô & Đổ Keo AB Lưới Thủy Tinh Mặt Đáy',
          instruction: 'Ráp 10 mảnh trên dưỡng sao 5 cánh tỉ lệ vàng. Dán băng keo mặt trên, lật đáy trát keo AB + dán lưới thủy tinh gia cường.',
          measurementDetails: 'Dung sai đường ron ghép mí < 0.3mm.',
        },
        {
          stepIndex: 5,
          title: 'Khoét Âm Sàn Chiếu Nghỉ & Lát Nền',
          instruction: 'Dùng cữ khoét âm sàn theo biên dạng sao 5 cánh, hạ trọn cụm sao và cân nivo phẳng mặt đá nền.',
          measurementDetails: `Khổ ô khoét vuông bao ngoài: ${recessSide} × ${recessSide} cm.`,
        },
      ];

      return {
        starType: 'star_5',
        starName: 'Sao 5 Cánh 3D (Ngôi Sao Vàng Dập Sống Gân Tỉ Lệ Vàng)',
        outerRadiusCm: R,
        innerRadiusCm: r,
        totalPieces: 10,
        ridgeLengthCm: ridgeLen,
        halfWingWidthCm: stripWidth,
        stripWidthCm: stripWidth,
        miterAngleDeg: 72,
        tipAngleDeg: tipAngle,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 36° - 72° theo tỉ lệ vàng Fibonacci: R = ${R}cm, thắt eo r = ${r}cm.`,
        masterTips: [
          'Biểu tượng kinh điển của ngôi sao vàng quốc kỳ hoặc hoa văn trung tâm sảnh lớn.',
          'Mỗi cánh sao mài vát chéo 2 bên hướng về sống giữa, tạo cảm giác như được dập nổi bằng đồng nguyên khối.',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        warnings,
      };
    }

    // ------------------------------------------------------------------------
    // 5. SAO 8 CÁNH 3D: Bát Giác Phong Thủy Khí Thịnh (16 Tam Giác Ghép Sống Gân)
    // PHƯƠNG PHÁP BÌA VUÔNG CẮT 1 MIẾNG DƯỠNG (NGỬA 8 SÁNG + ÚP 8 TỐI)
    // ------------------------------------------------------------------------
    case 'star_8': {
      const squareSizeS = round1(R * 2); // Kích thước ô vuông bao quanh (VD: 60 cm khi R = 30 cm)
      const waistCm = round1(R * 0.4);   // Điểm eo ngôi sao trên đường phân giác 22.5° (VD: 12.0 cm khi R = 30 cm)
      const r = waistCm;
      const blankLength = Math.ceil(R * 10) / 10;
      const finishedRidge = R;
      const sideHyp = round1(Math.sqrt(R * R + r * r - 2 * R * r * Math.cos(22.5 * DEG_TO_RAD)));
      // Khổ phôi xẻ thô (blankWidth) bắt buộc làm tròn ra ngoài (Math.ceil) để không bị hụt phôi ngoài xưởng (C04, R2-03)
      const stripWidth = Math.ceil(r * Math.sin(22.5 * DEG_TO_RAD) * 10) / 10;
      const halfTipAngle = Math.asin((r * Math.sin(22.5 * DEG_TO_RAD)) / sideHyp) * RAD_TO_DEG;
      const tipAngle = round1(halfTipAngle * 2);
      const recessSide = round1(R * 2 + 4);

      const pieces: StarPieceInfo[] = [
        {
          id: 's8_light',
          name: '8 Nửa Cánh Hướng Sáng (Đặt Ngửa Miếng Dưỡng)',
          role: 'light',
          colorName: 'Vàng Hoàng Gia / Trắng Ý',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 8,
          description: '8 tam giác cắt bằng cách đặt NGỬA miếng dưỡng (O - Đỉnh - Eo) lên đá sáng.',
        },
        {
          id: 's8_dark',
          name: '8 Nửa Cánh Hút Tối (Lật Úp Miếng Dưỡng)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Nâu Cafe',
          angleDeg: round1(halfTipAngle),
          sideLengthCm: sideHyp,
          stripWidthCm: stripWidth,
          quantity: 8,
          description: '8 tam giác cắt bằng cách LẬT ÚP mặt kia của miếng dưỡng lên đá tối (đối xứng gương kiểm tra ráp thử).',
        },
      ];

      const templates: TemplateGuideItem[] = [
        {
          id: 's8_jig_template',
          name: 'Miếng Dưỡng Tam Giác Chuẩn (O - Đỉnh - Eo)',
          material: 'alu',
          materialLabel: 'Bìa cứng / Tấm Alu',
          quantity: 1,
          widthCm: waistCm,
          lengthCm: finishedRidge,
          markingInstructions: [
            `1. Cắt 1 tấm bìa cứng / tấm Alu vuông kích thước S = ${squareSizeS} × ${squareSizeS} cm (Tâm O ở giữa).`,
            `2. Kẻ 2 đường trục chữ thập và 2 đường chéo qua Tâm O.`,
            `3. Trên trục chính: Chấm Đỉnh sao cách Tâm O = R = ${finishedRidge} cm.`,
            `4. Trên đường phân giác 22.5°: Chấm Điểm eo sao cách Tâm O = ${waistCm} cm.`,
            `5. Cắt rời 1 miếng dưỡng tam giác chuẩn duy nhất nối 3 điểm (Tâm O - Đỉnh sao - Điểm eo sao).`,
          ],
          edgeFinishingNotes: 'Cắt ngọt đường viền dưỡng bằng dao trổ hoặc máy cắt nhôm để cữ không bị ba-via.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's8_light_pieces',
          partName: '8 Viên Đá Sáng (Cắt Đặt Ngửa Dưỡng)',
          colorRole: 'primary_light',
          quantity: 8,
          blankWidthCm: stripWidth,
          blankLengthCm: blankLength,
          markingInstructions: [
            `Đặt NGỬA miếng dưỡng tam giác lên tấm đá màu sáng (Trắng/Vàng), lấy bút vạch viền rồi cắt đúng 8 mảnh theo dưỡng thành phẩm R = ${finishedRidge} cm (khổ phôi thô: dài ${blankLength} cm, rộng ${stripWidth} cm).`,
          ],
          edgeFinishing: `Ghép phẳng sàn (Bài HV02): Cắt cạnh 90°, không vát mép sống lưng. Nếu hoa văn nổi 3D: Mài vát nhẹ 12°-15° cạnh sống lưng dài ${finishedRidge} cm.`,
        },
        {
          id: 's8_dark_pieces',
          partName: '8 Viên Đá Tối (Cắt Lật Úp Dưỡng)',
          colorRole: 'core_dark',
          quantity: 8,
          blankWidthCm: stripWidth,
          blankLengthCm: blankLength,
          markingInstructions: [
            `LẬT ÚP mặt kia của miếng dưỡng tam giác lên tấm đá màu tối (Đen Kim Sa), vạch viền rồi cắt đúng 8 mảnh đối xứng gương theo dưỡng thành phẩm R = ${finishedRidge} cm (khổ phôi thô: dài ${blankLength} cm, rộng ${stripWidth} cm).`,
          ],
          edgeFinishing: `Ghép phẳng sàn (Bài HV02): Cắt cạnh 90°, không vát mép sống lưng. Nếu hoa văn nổi 3D: Mài vát nhẹ 12°-15° cạnh sống lưng dài ${finishedRidge} cm.`,
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Kẻ Trục Chữ Thập & Đường Chéo Trên Bìa Vuông S × S cm',
          instruction: `Lấy tấm bìa cứng hoặc tấm Alu vuông cạnh S = ${squareSizeS} cm. Kẻ 2 đường trục giữa vuông góc và 2 đường chéo 45° giao nhau tại Tâm O.`,
          measurementDetails: `Khổ ô vuông: ${squareSizeS} × ${squareSizeS} cm. Bán kính đỉnh R = ${R} cm.`,
          artisanWarning: 'Kẻ đường chữ thập vuông góc 90° chuẩn xác tuyệt đối bằng thước ke tam giác.',
        },
        {
          stepIndex: 2,
          title: 'Chấm Đỉnh (R) & Eo (waist) Để Cắt Rời 1 Miếng Dưỡng Tam Giác Duy Nhất',
          instruction: `Trên 1 trục chính: Đo từ O ra ${finishedRidge} cm đánh dấu ĐỈNH SAO. Trên đường phân giác liền kề: Đo từ O ra ${waistCm} cm đánh dấu ĐIỂM EO SAO. Cắt rời miếng tam giác (O - Đỉnh - Eo).`,
          measurementDetails: `Cạnh sống lưng hoàn thiện (O - Đỉnh) = ${finishedRidge} cm. Khổ phôi thô cắt ngoài xưởng: dài ${blankLength} cm × rộng ${stripWidth} cm.`,
          artisanWarning: 'Chỉ cần cắt ĐÚNG 1 MIẾNG DƯỠNG NÀY là có thể nhân bản chuẩn xác các viên.',
        },
        {
          stepIndex: 3,
          title: 'Đặt Ngửa Cắt 8 Viên Sáng + Lật Úp Cắt 8 Viên Tối',
          instruction: `Áp miếng dưỡng lên đá: Đặt NGỬA mặt dưỡng lên đá Sáng cắt 8 viên; LẬT ÚP mặt dưỡng lên đá Tối cắt 8 viên. Giữ mặt bóng của đá luôn hướng lên trên khi lắp.`,
          measurementDetails: 'Tổng cộng: 8 viên đá Sáng + 8 viên đá Tối = 16 viên tam giác.',
        },
        {
          stepIndex: 4,
          title: 'Mài Vát Sống Gân & Ghép Xen Kẽ Trên Lưới Thủy Tinh Keo AB',
          instruction: `Ghép phẳng sàn (Bài HV02): Cắt cạnh vuông 90° ráp phẳng quanh Tâm O. Nếu hoa văn nổi 3D: Mài vát nhẹ 12°-15° cạnh sống dài ${finishedRidge} cm. Xếp thử 16 viên quanh Tâm O kiểm tra khe khít và độ khép vòng 360° trước khi cố định keo.`,
          measurementDetails: 'Chờ keo khô theo đúng hướng dẫn kỹ thuật của nhà sản xuất trước khi chuyển thi công sàn.',
        },
      ];

      return {
        starType: 'star_8',
        starName: 'Sao 8 Cánh 3D (Phương Pháp Bìa Vuông: 1 Miếng Dưỡng Đảo Mặt)',
        outerRadiusCm: R,
        innerRadiusCm: r,
        totalPieces: 16,
        ridgeLengthCm: finishedRidge,
        halfWingWidthCm: stripWidth,
        stripWidthCm: stripWidth,
        miterAngleDeg: 45,
        tipAngleDeg: tipAngle,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá bìa vuông S = ${squareSizeS}cm: Đỉnh R = ${R}cm, Điểm eo waist = ${waistCm}cm.`,
        masterTips: [
          'Bí quyết gia truyền của thợ cả: Dùng 1 miếng dưỡng tam giác (O - Đỉnh - Eo).',
          'Đặt NGỬA cắt 8 viên Sáng, LẬT ÚP cắt 8 viên Tối -> Luôn ráp thử 16 viên quanh tâm O trước khi dán keo cố định.',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        templates,
        warnings,
      };
    }

    // ------------------------------------------------------------------------
    // 6. KHỐI HỘP LẬP PHƯƠNG 3D: Isometric Cube (3 Viên Thoi Ảo Giác Không Gian)
    // ------------------------------------------------------------------------
    case 'pattern_cube':
    default: {
      const a = round1(R);
      const stripWidth = round1(a * Math.sin(60 * DEG_TO_RAD));
      const shortDiag = round1(a);
      const longDiag = round1(a * Math.sqrt(3));
      const recessSide = round1(R * 1.8);

      const pieces: StarPieceInfo[] = [
        {
          id: 'cube_top',
          name: '1 Viên Thoi Nóc Hộp (Đón Sáng Nhất)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Vân Mây',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Mặt trên đỉnh đón sáng trực tiếp của khối hộp lập phương.',
        },
        {
          id: 'cube_left',
          name: '1 Viên Thoi Sườn Trái (Ánh Sáng Vừa)',
          role: 'medium',
          colorName: 'Vàng Hoàng Gia / Nâu Nhạt',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Mặt diện sườn trái tạo độ chuyển sắc 3D trung tính.',
        },
        {
          id: 'cube_right',
          name: '1 Viên Thoi Sườn Phải (Đổ Bóng Tối)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Xám Armani',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Mặt diện sườn phải tạo bóng đổ làm bật khối hộp không gian 3 chiều.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 'cube_light_strip',
          partName: 'Phôi Dải Thoi 60° Đá Trắng Nóc',
          colorRole: 'primary_light',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(a * 2),
          markingInstructions: [
            `Xẻ dải đá rộng W = ${stripWidth} cm, gá cữ 60° cắt 1 viên thoi cạnh = ${a} cm.`,
          ],
          edgeFinishing: 'Cắt chuẩn khít 100% 3 góc chụm vào tâm 120°.',
        },
        {
          id: 'cube_mid_strip',
          partName: 'Phôi Dải Thoi 60° Đá Vàng Trái',
          colorRole: 'accent_mid',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(a * 2),
          markingInstructions: [
            `Xẻ dải đá rộng W = ${stripWidth} cm, gá cữ 60° cắt 1 viên thoi cạnh = ${a} cm.`,
          ],
          edgeFinishing: 'Cắt chuẩn khít 100% 3 góc chụm vào tâm 120°.',
        },
        {
          id: 'cube_dark_strip',
          partName: 'Phôi Dải Thoi 60° Đá Đen Phải',
          colorRole: 'core_dark',
          quantity: 1,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(a * 2),
          markingInstructions: [
            `Xẻ dải đá rộng W = ${stripWidth} cm, gá cữ 60° cắt 1 viên thoi cạnh = ${a} cm.`,
          ],
          edgeFinishing: 'Cắt chuẩn khít 100% 3 góc chụm vào tâm 120°.',
        },
      ];

      const fabricationSteps: FabricationGuideStep[] = [
        {
          stepIndex: 1,
          title: 'Xẻ 3 Dải Phôi Thoi 60° Từ 3 Màu Đá',
          instruction: `Xẻ dải đá rộng W = ${stripWidth} cm từ 3 tấm slab Trắng, Vàng, Đen.`,
          measurementDetails: `Bản rộng: ${stripWidth} cm. Chiều dài cạnh thoi: ${a} cm.`,
        },
        {
          stepIndex: 2,
          title: 'Cắt 3 Viên Thoi Góc 60° - 120°',
          instruction: `Gá cữ 60° trên bàn trượt, cắt 3 viên thoi chuẩn từng góc độ. Chéo ngắn = ${shortDiag} cm, chéo dài = ${longDiag} cm.`,
          measurementDetails: `Cạnh thoi: ${a} cm. 3 viên chụm đỉnh 60° vào tâm tạo 360°.`,
        },
        {
          stepIndex: 3,
          title: 'Mài Líp Mép & Ráp Khô Đổ Keo AB Lưới Thủy Tinh',
          instruction: 'Mài líp mép 0.5mm, ráp khít 3 viên chụm tâm trên dưỡng, dán keo AB và ép lưới thủy tinh mặt đáy.',
          measurementDetails: 'Dung sai mối ghép < 0.2mm.',
        },
        {
          stepIndex: 4,
          title: 'Khoét Âm Sàn Hoặc Ốp Cột Vuông',
          instruction: 'Khoét âm sàn sảnh hoặc ghép trực tiếp làm điểm nhấn hoa văn thân cột vuông.',
          measurementDetails: `Kích thước bao ngoài tối thiểu: ${recessSide} × ${recessSide} cm.`,
        },
      ];

      return {
        starType: 'pattern_cube',
        starName: 'Khối Hộp Lập Phương 3D (Isometric Cube Ảo Giác)',
        outerRadiusCm: R,
        innerRadiusCm: round1(R / 2),
        totalPieces: 3,
        ridgeLengthCm: a,
        halfWingWidthCm: stripWidth,
        stripWidthCm: stripWidth,
        miterAngleDeg: 60,
        tipAngleDeg: 60,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 60° cắt 3 viên thoi chụm tâm 120° tạo hình hộp không gian 3 chiều.`,
        masterTips: [
          'Đây là hoa văn Khối Hộp Lập Phương 3D (Isometric Cube) đánh lừa thị giác người nhìn.',
          'Cực kỳ tối ưu cho các thân cột vuông hoặc tâm viên gạch chiếu nghỉ nhỏ (60x60cm hoặc 80x80cm).',
        ],
        fabricationSteps,
        pieces,
        cutPieces,
        warnings,
      };
    }
  }
}

// Giữ nguyên hàm cũ calc3DPatternAndJig để tương thích ngược 100% với các component đang dùng
export function calc3DPatternAndJig(params: {
  patternType: 'hex_cube_3d' | 'nested_diamond_2d';
  sizeCm: number;
}) {
  const { patternType, sizeCm } = params;

  if (patternType === 'hex_cube_3d') {
    const starRes = calc3DStarPatternAndJig({
      starType: 'star_6',
      outerRadiusCm: sizeCm,
    });
    return {
      stripWidthCm: starRes.stripWidthCm,
      shortDiagCm: round1(sizeCm),
      longDiagCm: round1(sizeCm * Math.sqrt(3)),
      cutPieces: starRes.cutPieces,
    };
  } else {
    const S = sizeCm;
    const centerDiamondSideCm = round1(S / Math.SQRT2);
    const cornerSquareSideCm = round1(S / 2);

    const cutPieces: StoneCutPiece[] = [
      {
        id: 'diamond_center_dark',
        partName: 'Nhân Hình Vuông Xoay 45° Giữa (Đá Đen)',
        colorRole: 'core_dark',
        quantity: 1,
        blankWidthCm: centerDiamondSideCm,
        blankLengthCm: centerDiamondSideCm,
        markingInstructions: [
          `Không cần tính góc xéo! Chỉ cần cắt 1 tấm đá đen hình vuông chuẩn ${centerDiamondSideCm} × ${centerDiamondSideCm} cm rồi đặt xoay nghiêng 45° vào tâm.`,
        ],
        edgeFinishing: 'Vát nhẹ 4 cạnh ghép khít với 4 tam giác góc.',
      },
      {
        id: 'diamond_corners_light',
        partName: '4 Tam Giác Góc Ngoài (Đá Kem)',
        colorRole: 'primary_light',
        quantity: 2,
        blankWidthCm: cornerSquareSideCm,
        blankLengthCm: cornerSquareSideCm,
        markingInstructions: [
          `Xẻ 2 tấm đá kem hình vuông ${cornerSquareSideCm} × ${cornerSquareSideCm} cm, cắt chéo 45° mỗi tấm làm đôi sẽ được đủ 4 tam giác góc!`,
        ],
        edgeFinishing: 'Ghép 4 cạnh huyền ôm sát 4 cạnh của nhân đá đen.',
      },
    ];
    return { centerDiamondSideCm, cornerSquareSideCm, cutPieces };
  }
}

// ============================================================================
// 3. ỐP CỘT VUÔNG / CHỮ NHẬT MÒI 45° & MÓC BASS INOX (BỎ CỘT TRÒN)
// ============================================================================

export interface SquareColumnParams {
  columnWidthCm: number;       // Chiều rộng cốt thô bê tông (VD: 40cm)
  columnDepthCm: number;       // Chiều sâu cốt thô bê tông (VD: 40cm hoặc 60cm)
  columnHeightCm: number;      // Chiều cao cột cần ốp (VD: 300cm)
  stoneThicknessMm?: number;   // Độ dày đá ốp (VD: 20mm Granite, 12mm Nung kết)
  jointGapMm?: number;         // Khoảng hở vữa/khung xương treo đá ra tia laser (VD: 35mm)
  pinOffsetMm?: number;        // Khoảng cách từ mặt bóng đá vào tim rãnh bass (VD: 10mm)
  isSinteredStone?: boolean;   // true: Đá Nung Kết (dày 12mm), false: Granite (dày 20mm)
}

export interface SquareColumnResult {
  finishedWidthCm: number;     // Chiều rộng phủ bì cột hoàn thiện
  finishedDepthCm: number;     // Chiều sâu phủ bì cột hoàn thiện
  columnHeightCm: number;
  totalFaces: number;
  miterAngleDeg: number;       // Góc líp mòi (45 độ)
  pinProjectionMm: number;     // Độ nhô của chốt bass ra khỏi bề mặt bê tông (mm)
  cavityGapMm: number;         // Khoảng hở lưng đá tới mặt bê tông (mm)
  grooveDepthMm: number;       // Độ sâu rãnh xẻ lưng đá (mm)
  pinSlotWidthMm: number;      // Độ rộng lưỡi xẻ rãnh (mm)
  bassCountEstimate: number;   // Ước tính tổng số bass inox treo cột
  facadePieces: StoneCutPiece[];
}

export function calcSquareColumnCover(params: SquareColumnParams): SquareColumnResult {
  const { columnWidthCm, columnDepthCm, columnHeightCm } = params;
  const isSintered = params.isSinteredStone ?? false;
  const stoneThickMm = params.stoneThicknessMm ?? (isSintered ? 12 : 20);
  const jointGapMm = params.jointGapMm ?? 35; // Khoảng cách từ bê tông ra mặt ngoài tia laser
  const jointGapCm = jointGapMm / 10;
  const pinOffsetMm = params.pinOffsetMm ?? (isSintered ? 6 : 10);

  // Kích thước phủ bì hoàn thiện của cột: Cốt bê tông + 2 bên khoảng hở hoàn thiện
  // Mặt ngoài đá = Mặt bê tông + jointGap
  const finishedWidthCm = round1(columnWidthCm + 2 * jointGapCm);
  const finishedDepthCm = round1(columnDepthCm + 2 * jointGapCm);

  // Thông số kỹ thuật Bass Inox & Rãnh Xẻ Lưng
  const pinProjectionMm = round1(jointGapMm - pinOffsetMm);
  const cavityGapMm = round1(jointGapMm - stoneThickMm);
  const grooveDepthMm = isSintered ? 4.0 : 8.0; // Đá nung kết 12mm rãnh tối đa 4.0mm (chừa 8mm thịt đá), Granite 18-20mm rãnh sâu 8.0mm
  const pinSlotWidthMm = isSintered ? 3.0 : 4.0; // Mạch cưa rãnh bass mỏng chuyên dụng

  // Ước tính bass: Mỗi tấm đá dọc cần tối thiểu 4 bass (2 bass đỡ đáy + 2 bass neo đỉnh)
  // Nếu cột cao > 150cm, thêm 2 bass ở giữa mỗi tấm
  const bassPerFace = columnHeightCm > 180 ? 6 : 4;
  const bassCountEstimate = bassPerFace * 4;

  const facadePieces: StoneCutPiece[] = [
    {
      id: 'col_front_back',
      partName: `2 Tấm Mặt Tiền & Hậu Cột Vuông (Rộng ${finishedWidthCm} cm × Cao ${columnHeightCm} cm)`,
      colorRole: 'primary_light',
      quantity: 2,
      blankWidthCm: finishedWidthCm,
      blankLengthCm: columnHeightCm,
      markingInstructions: [
        `Khổ cắt phủ bì = ${finishedWidthCm} cm × ${columnHeightCm} cm.`,
        `Líp mòi 45° cả 2 cạnh mép đứng suốt chiều cao để giấu kín mí đá.`,
        `Xẻ ${bassPerFace / 2} điểm rãnh móc bass ở mỗi cạnh lưng, tim rãnh cách mặt bóng đúng ${pinOffsetMm} mm, sâu ${grooveDepthMm} mm.`,
      ],
      edgeFinishing: 'Mòi 45° hai cạnh đứng, cạnh đầu và chân cắt thẳng 90° ngồi lên chân đế.',
    },
    {
      id: 'col_left_right',
      partName: `2 Tấm Mặt Hông Trái & Phải Cột (Rộng ${finishedDepthCm} cm × Cao ${columnHeightCm} cm)`,
      colorRole: 'primary_light',
      quantity: 2,
      blankWidthCm: finishedDepthCm,
      blankLengthCm: columnHeightCm,
      markingInstructions: [
        `Khổ cắt phủ bì = ${finishedDepthCm} cm × ${columnHeightCm} cm.`,
        `Líp mòi 45° cả 2 cạnh mép đứng ghép đối đầu khít với 2 tấm mặt tiền.`,
        `Độ nhô tim chốt bass ra khỏi mặt bê tông thô = ${pinProjectionMm} mm (${round1(pinProjectionMm / 10)} cm).`,
      ],
      edgeFinishing: 'Mòi 45° hai cạnh đứng khít mí không hở ron.',
    },
  ];

  return {
    finishedWidthCm,
    finishedDepthCm,
    columnHeightCm,
    totalFaces: 4,
    miterAngleDeg: 45,
    pinProjectionMm,
    cavityGapMm,
    grooveDepthMm,
    pinSlotWidthMm,
    bassCountEstimate,
    facadePieces,
  };
}

// ============================================================================
// 4. BẢO TỒN CALCKITCHENANDCOLUMNBASS ĐỂ TƯƠNG THÍCH NGƯỢC 100%
// ============================================================================

export function calcKitchenAndColumnBass(params: {
  measuredDiagCm: number;  // Đường chéo đo thực tế giữa mốc 60cm và 80cm (Chuẩn 90° = 100cm)
  wingLengthCm: number;    // Chiều dài cánh bếp cần cắt (cm)
  laserDistKMm: number;    // Khoảng cách từ bê tông thô ra tia Laser mặt ngoài đá (mm)
  slotOffsetDMm: number;   // Khoảng cách từ mặt bóng đá vào tim rãnh xẻ (mm)
  isSinteredStone: boolean;// true = Đá Nung Kết (12mm), false = Đá Granite (18mm)
}) {
  const { measuredDiagCm, wingLengthCm, laserDistKMm, slotOffsetDMm, isSinteredStone } = params;

  // Định lý Cosin trong tam giác có cạnh a = 60, b = 80, c = measuredDiagCm
  const cosAngle = (60 * 60 + 80 * 80 - measuredDiagCm * measuredDiagCm) / (2 * 60 * 80);
  const clampedCos = Math.max(-1, Math.min(1, cosAngle));
  const actualAngleDeg = round1(Math.acos(clampedCos) * RAD_TO_DEG);
  const diffDeg = round1(actualAngleDeg - 90);
  const backWallTaperCm = round1(wingLengthCm * Math.tan(diffDeg * DEG_TO_RAD));

  // Tính Bass cột
  const pinProjectionMm = round1(laserDistKMm - slotOffsetDMm);
  const stoneThicknessMm = isSinteredStone ? 12 : 18;
  const cavityGapMm = round1(laserDistKMm - stoneThicknessMm);
  const maxSafeBackGrooveMm = isSinteredStone ? 5.0 : 9.0;
  const cornerHoleDiameterMm = isSinteredStone ? 16 : 10;

  return {
    actualAngleDeg,
    diffDeg,
    backWallTaperCm,
    pinProjectionMm,
    cavityGapMm,
    maxSafeBackGrooveMm,
    cornerHoleDiameterMm,
  };
}

// ============================================================================
// 5. PHÂN HỆ ỐP CỘT TRÒN (CHIA MÚI ĐỨNG VÁT MÒI & CHỈ CHÂN CỘT)
// ============================================================================

export interface RoundColumnParams {
  rawDiameterCm: number;        // Đường kính cột bê tông thô (VD: 40 cm)
  columnHeightCm: number;       // Chiều cao cột (VD: 280 cm)
  segmentsCount?: number;       // Số múi đứng ghép tròn (mặc định 12 múi)
  jointGapMm?: number;          // Khoảng cách hồ vữa từ bê tông ra mặt đá (mặc định 30 mm)
  stoneThicknessMm?: number;    // Độ dày đá (VD: 18mm hoặc 12mm)
}

export interface RoundColumnResult {
  rawDiameterCm: number;
  finishedDiameterCm: number;   // Đường kính hoàn thiện phủ bì (cm)
  segmentCount: number;         // Số múi ghép tròn
  segmentOuterWidthCm: number;  // Bản rộng mặt ngoài mỗi múi (cm)
  segmentInnerWidthCm: number;  // Bản rộng mặt trong mỗi múi (cm)
  miterBevelAngleDeg: number;   // Góc vát mòi 2 mép cạnh đứng (180 / segmentCount)
  columnHeightCm: number;
  plinthDiameterCm: number;     // Đường kính phào chân cột (cm)
  facadePieces: StoneCutPiece[];
}

export function calcRoundColumnCover(params: RoundColumnParams): RoundColumnResult {
  const { rawDiameterCm, columnHeightCm } = params;
  const segments = params.segmentsCount && params.segmentsCount >= 4 ? params.segmentsCount : 12;
  const jointGapMm = params.jointGapMm ?? 30;
  const stoneThickMm = params.stoneThicknessMm ?? 18;

  const rawRadiusCm = rawDiameterCm / 2;
  const finishRadiusCm = rawRadiusCm + jointGapMm / 10;
  const finishedDiameterCm = round1(finishRadiusCm * 2);

  const anglePerSegmentRad = (2 * Math.PI) / segments;
  const miterBevelAngleDeg = round1(180 / segments);

  const segmentOuterWidthCm = round1(2 * finishRadiusCm * Math.sin(anglePerSegmentRad / 2));
  const innerRadiusCm = finishRadiusCm - stoneThickMm / 10;
  const segmentInnerWidthCm = round1(2 * innerRadiusCm * Math.sin(anglePerSegmentRad / 2));

  const plinthDiameterCm = round1(finishedDiameterCm + 6.0);

  const facadePieces: StoneCutPiece[] = [
    {
      id: 'round_col_segments',
      partName: `Bộ ${segments} Múi Đứng Ốp Cột Tròn (Ф${finishedDiameterCm} cm × Cao ${columnHeightCm} cm)`,
      colorRole: 'primary_light',
      materialLabel: 'Đá Chính Ốp Cột Tròn',
      thicknessMm: stoneThickMm,
      quantity: segments,
      blankWidthCm: segmentOuterWidthCm,
      blankLengthCm: columnHeightCm,
      markingInstructions: [
        `Khổ phôi chữ nhật mỗi thanh: Rộng ${segmentOuterWidthCm} cm × Dài ${columnHeightCm} cm.`,
        `Vát mòi 2 mép cạnh đứng góc ${miterBevelAngleDeg}° suốt chiều cao (mặt trong còn rộng ${segmentInnerWidthCm} cm) để ráp kín thành khối trụ tròn.`,
        `Mài bóng/lưng phẳng mặt ngoài, dán keo lưới sợi thủy tinh mặt sau trước khi ốp.`,
      ],
      edgeFinishing: `Vát mòi ${miterBevelAngleDeg}° cả 2 cạnh mép đứng.`,
    },
    {
      id: 'round_col_plinth',
      partName: `Chỉ Phào Chân Cột Tròn (Ф${plinthDiameterCm} cm — ${segments} đoạn)`,
      colorRole: 'accent_mid',
      materialLabel: 'Đá Chỉ Phào Chân Cột',
      thicknessMm: stoneThickMm,
      quantity: segments,
      blankWidthCm: 15.0,
      blankLengthCm: round1(segmentOuterWidthCm + 1.5),
      markingInstructions: [
        `Xẻ ${segments} thanh chỉ chân cột rộng 15 cm × dài ${round1(segmentOuterWidthCm + 1.5)} cm, vát mòi 2 đầu ${miterBevelAngleDeg}°.`,
      ],
      edgeFinishing: 'Soi chỉ phào cong R=20mm mặt trước.',
    },
  ];

  return {
    rawDiameterCm,
    finishedDiameterCm,
    segmentCount: segments,
    segmentOuterWidthCm,
    segmentInnerWidthCm,
    miterBevelAngleDeg,
    columnHeightCm,
    plinthDiameterCm,
    facadePieces,
  };
}
