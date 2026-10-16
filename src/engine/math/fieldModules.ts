// src/engine/math/fieldModules.ts
import type { StoneCutPiece } from '../../types/stone';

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

export type Star3DType = 'star_6' | 'star_4' | 'star_8' | 'star_3' | 'star_5';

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

export interface Star3DResult {
  starType: Star3DType;
  starName: string;
  outerRadiusCm: number;
  totalPieces: number;
  rhombusSideCm: number;
  stripWidthCm: number;
  miterAngleDeg: number;
  backgroundRecessSizeCm: number;
  jigDescription: string;
  masterTips: string[];
  pieces: StarPieceInfo[];
  cutPieces: StoneCutPiece[];
}

export function calc3DStarPatternAndJig(params: {
  starType: Star3DType;
  outerRadiusCm: number;        // Bán kính phủ bì ngoài của ngôi sao (cm)
  stoneThicknessMm?: number;    // Độ dày đá (VD: 20mm Granite hoặc 12mm Nung kết)
}): Star3DResult {
  const { starType, outerRadiusCm } = params;
  const R = Math.max(10, outerRadiusCm);
  const thicknessMm = params.stoneThicknessMm ?? 20;

  switch (starType) {
    // ------------------------------------------------------------------------
    // SAO 6 CÁNH 3D: Khối lập phương nổi nở hoa (6 viên thoi 60°-120°)
    // ------------------------------------------------------------------------
    case 'star_6': {
      const a = round1(R);
      // Bản rộng dải đá cần xẻ: W = a * sin(60°)
      const stripWidth = round1(a * Math.sin(60 * DEG_TO_RAD));
      const shortDiag = round1(a);
      const longDiag = round1(a * Math.sqrt(3));
      const recessSide = round1(R * 2);

      const pieces: StarPieceInfo[] = [
        {
          id: 's6_light',
          name: '2 Viên Mặt Đỉnh (Đón Sáng)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Ý',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 2,
          description: 'Đặt ở 2 mặt đón sáng trực diện (hướng trên đỉnh).',
        },
        {
          id: 's6_mid',
          name: '2 Viên Mặt Trái (Ánh Sáng Vừa)',
          role: 'medium',
          colorName: 'Vàng Hoàng Gia / Nâu Nhạt',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 2,
          description: 'Đặt ở 2 mặt diện sườn trái tạo độ chuyển sắc 3D.',
        },
        {
          id: 's6_dark',
          name: '2 Viên Mặt Phải (Đổ Bóng Tối)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Xám Armani',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 2,
          description: 'Đặt ở 2 mặt sườn phải tạo bóng đổ làm bật khối hộp không gian.',
        },
      ];

      const cutPieces: StoneCutPiece[] = pieces.map((p) => ({
        id: p.id,
        partName: `Phôi Thoi 60° - ${p.name} (${p.colorName})`,
        colorRole: p.role === 'light' ? 'primary_light' : p.role === 'medium' ? 'accent_mid' : 'core_dark',
        quantity: p.quantity,
        blankWidthCm: p.stripWidthCm,
        blankLengthCm: round1(p.sideLengthCm * p.quantity * 1.3),
        markingInstructions: [
          `1. Xẻ dải đá thẳng bản rộng = ${p.stripWidthCm} cm từ đá ${p.colorName}.`,
          `2. Dùng cữ bàn trượt gá ke 60°, đặt cữ chặn dài ${p.sideLengthCm} cm cắt rời ${p.quantity} viên thoi.`,
          `3. Kiểm tra đường chéo: Chéo ngắn = ${shortDiag} cm, Chéo dài = ${longDiag} cm (phải tuyệt đối bằng nhau).`,
        ],
        edgeFinishing: `Độ dày ${thicknessMm}mm; mài vát nhẹ 0.5mm cạnh sắc để khít chỉ ghép keo AB.`,
      }));

      return {
        starType: 'star_6',
        starName: 'Sao 6 Cánh 3D (Khối Lập Phương Nổi Nở Hoa)',
        outerRadiusCm: R,
        totalPieces: 6,
        rhombusSideCm: a,
        stripWidthCm: stripWidth,
        miterAngleDeg: 60,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá góc 60° cắt dải phôi rộng ${stripWidth} cm thành các viên thoi cạnh ${a} cm.`,
        masterTips: [
          'Quy tắc màu: Đỉnh Trắng Sáng + Trái Vàng Nhạt + Phải Đen Tối = Tạo ảo giác quang học khối 3D lập phương trồi lên mặt đá.',
          'Nghề xưởng: Cắt ghép khô trọn bộ 6 viên trên lưới thủy tinh trước, dùng keo trong AB + bột đá trám khít rồi mới hạ vào ô khoét âm.',
        ],
        pieces,
        cutPieces,
      };
    }

    // ------------------------------------------------------------------------
    // SAO 4 CÁNH 3D: La Bàn Hải Trình (8 tam giác phối sáng/tối hoặc 4 thoi 45°)
    // ------------------------------------------------------------------------
    case 'star_4': {
      const innerR = round1(R * 0.414); // R * (sqrt(2) - 1)
      const stripWidth = round1(R * Math.sin(45 * DEG_TO_RAD));
      const triangleHyp = round1(Math.sqrt(R * R + innerR * innerR));
      const recessSide = round1(R * 2);

      const pieces: StarPieceInfo[] = [
        {
          id: 's4_light',
          name: '4 Cánh Bán Phần Sáng (Nửa Trái)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Volakas',
          angleDeg: 45,
          sideLengthCm: triangleHyp,
          stripWidthCm: innerR,
          quantity: 4,
          description: '4 nửa cánh hứng sáng phía bên trái trục chính.',
        },
        {
          id: 's4_dark',
          name: '4 Cánh Bán Phần Tối (Nửa Phải)',
          role: 'dark',
          colorName: 'Đen Tuyển / Đen Kim Sa',
          angleDeg: 45,
          sideLengthCm: triangleHyp,
          stripWidthCm: innerR,
          quantity: 4,
          description: '4 nửa cánh đổ bóng bên phải trục chính tạo sống gân nổi 3D.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's4_light_slab',
          partName: 'Phôi Dải Cắt 4 Nửa Cánh Sáng (Trắng Sứ)',
          colorRole: 'primary_light',
          quantity: 4,
          blankWidthCm: innerR,
          blankLengthCm: round1(triangleHyp * 4 * 1.2),
          markingInstructions: [
            `1. Xẻ dải đá Trắng bản rộng = ${innerR} cm.`,
            `2. Gá dưỡng cắt vát góc 45° từ đỉnh tâm R = ${R} cm ra mép eo trong r = ${innerR} cm.`,
          ],
          edgeFinishing: 'Mài vát 15° sống lưng giữa 2 nửa cánh để tạo sống chỉ la bàn nổi sắc nét.',
        },
        {
          id: 's4_dark_slab',
          partName: 'Phôi Dải Cắt 4 Nửa Cánh Tối (Đen Kim Sa)',
          colorRole: 'core_dark',
          quantity: 4,
          blankWidthCm: innerR,
          blankLengthCm: round1(triangleHyp * 4 * 1.2),
          markingInstructions: [
            `1. Xẻ dải đá Đen bản rộng = ${innerR} cm.`,
            `2. Cắt 4 tam giác đối xứng gương với nửa cánh sáng.`,
          ],
          edgeFinishing: 'Mài vát 15° sống lưng giữa 2 nửa cánh.',
        },
      ];

      return {
        starType: 'star_4',
        starName: 'Sao 4 Cánh 3D (La Bàn Hải Trình Sống Nổi)',
        outerRadiusCm: R,
        totalPieces: 8,
        rhombusSideCm: triangleHyp,
        stripWidthCm: stripWidth,
        miterAngleDeg: 45,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 45° - bán kính ngoài ${R}cm, bán kính thắt eo ${innerR}cm.`,
        masterTips: [
          'Hiệu ứng La Bàn: Mỗi cánh sao gồm 1 nửa Trắng + 1 nửa Đen ghép chung sống gân chéo.',
          'Khi ánh điện rọi vào, nửa trắng hắt sáng, nửa đen hút sáng làm ngôi sao như đúc nổi 5cm khỏi mặt sàn.',
        ],
        pieces,
        cutPieces,
      };
    }

    // ------------------------------------------------------------------------
    // SAO 8 CÁNH 3D: Bát Giác Phong Thủy (8 viên thoi 45°-135°)
    // ------------------------------------------------------------------------
    case 'star_8': {
      const a = round1(R);
      const stripWidth = round1(a * Math.sin(45 * DEG_TO_RAD));
      const shortDiag = round1(2 * a * Math.sin(22.5 * DEG_TO_RAD));
      const longDiag = round1(2 * a * Math.cos(22.5 * DEG_TO_RAD));
      const recessSide = round1(R * 2);

      const pieces: StarPieceInfo[] = [
        {
          id: 's8_light',
          name: '4 Viên Thoi Hướng Chính (Đông-Tây-Nam-Bắc)',
          role: 'light',
          colorName: 'Vàng Hoàng Gia / Trắng Ý',
          angleDeg: 45,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 4,
          description: '4 viên thoi đặt ở 4 trục chính tạo bộ khung chữ thập.',
        },
        {
          id: 's8_dark',
          name: '4 Viên Thoi Hướng Phụ (Đông Bắc-Tây Bắc-Đông Nam-Tây Nam)',
          role: 'dark',
          colorName: 'Đen Kim Sa / Nâu Cafe',
          angleDeg: 45,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 4,
          description: '4 viên thoi đặt ở 4 góc phụ xen kẽ tạo chiều sâu phong thủy.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's8_light_slab',
          partName: 'Phôi Dải Thoi 45° Đá Vàng Hoàng Gia (4 Viên)',
          colorRole: 'accent_mid',
          quantity: 4,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(a * 5),
          markingInstructions: [
            `1. Xẻ dải đá bản rộng chuẩn = ${stripWidth} cm.`,
            `2. Gá dưỡng 45°, đặt cữ chặn ${a} cm cắt 4 viên thoi góc nhọn 45°.`,
            `3. Kiểm tra chéo ngắn = ${shortDiag} cm, chéo dài = ${longDiag} cm.`,
          ],
          edgeFinishing: 'Cạnh sắc líp 0.5mm ghép mí sợi tóc.',
        },
        {
          id: 's8_dark_slab',
          partName: 'Phôi Dải Thoi 45° Đá Đen Kim Sa (4 Viên)',
          colorRole: 'core_dark',
          quantity: 4,
          blankWidthCm: stripWidth,
          blankLengthCm: round1(a * 5),
          markingInstructions: [
            `1. Xẻ dải đá Đen bản rộng chuẩn = ${stripWidth} cm.`,
            `2. Gá cữ 45° cắt 4 viên thoi góc nhọn 45°.`,
          ],
          edgeFinishing: 'Cạnh sắc líp 0.5mm ghép mí sợi tóc.',
        },
      ];

      return {
        starType: 'star_8',
        starName: 'Sao 8 Cánh 3D (Bát Giác Phong Thủy Khí Thịnh)',
        outerRadiusCm: R,
        totalPieces: 8,
        rhombusSideCm: a,
        stripWidthCm: stripWidth,
        miterAngleDeg: 45,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 45° cắt 8 viên thoi góc 45°-135° có cạnh ${a} cm từ dải rộng ${stripWidth} cm.`,
        masterTips: [
          '8 hướng Bát Quái hội tụ về tâm, là hoa văn được chuộng bậc nhất ở sảnh biệt thự và chiếu nghỉ tam cấp.',
          'Tâm sao có thể gắn thêm 1 hạt kim cương bát giác nhỏ đá đỏ Ruby hoặc ngọc bích để vượng tài.',
        ],
        pieces,
        cutPieces,
      };
    }

    // ------------------------------------------------------------------------
    // SAO 3 CÁNH 3D: Khối Hộp Tam Tuyến Isometric (3 viên thoi 60°-120°)
    // ------------------------------------------------------------------------
    case 'star_3': {
      const a = round1(R);
      const stripWidth = round1(a * Math.sin(60 * DEG_TO_RAD));
      const recessSide = round1(R * 1.8);

      const pieces: StarPieceInfo[] = [
        {
          id: 's3_top_light',
          name: '1 Viên Mặt Nóc (Sáng Nhất)',
          role: 'light',
          colorName: 'Trắng Sứ / Trắng Vân Mây',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Mặt trên cùng của khối hộp lập phương.',
        },
        {
          id: 's3_left_mid',
          name: '1 Viên Vách Trái (Trung Tính)',
          role: 'medium',
          colorName: 'Xám Ghi / Vàng Be',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Vách nghiêng bên trái khối hộp.',
        },
        {
          id: 's3_right_dark',
          name: '1 Viên Vách Phải (Đổ Bóng)',
          role: 'dark',
          colorName: 'Đen Huyền / Nâu Đậm',
          angleDeg: 60,
          sideLengthCm: a,
          stripWidthCm: stripWidth,
          quantity: 1,
          description: 'Vách tối bên phải tạo cảm giác khối lập phương lơ lửng.',
        },
      ];

      const cutPieces: StoneCutPiece[] = pieces.map((p) => ({
        id: p.id,
        partName: `Phôi Thoi 60° Khối 3D - ${p.name}`,
        colorRole: p.role === 'light' ? 'primary_light' : p.role === 'medium' ? 'accent_mid' : 'core_dark',
        quantity: 1,
        blankWidthCm: p.stripWidthCm,
        blankLengthCm: round1(p.sideLengthCm * 1.5),
        markingInstructions: [
          `Cắt 1 viên thoi góc 60°-120° cạnh = ${a} cm từ dải đá rộng ${stripWidth} cm.`,
        ],
        edgeFinishing: 'Cắt chuẩn khít 100% 3 góc chụm vào tâm 120°.',
      }));

      return {
        starType: 'star_3',
        starName: 'Sao 3 Cánh 3D (Khối Hộp Lập Phương Isometric)',
        outerRadiusCm: R,
        totalPieces: 3,
        rhombusSideCm: a,
        stripWidthCm: stripWidth,
        miterAngleDeg: 60,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 60° cắt 3 viên thoi chụm tâm 120° tạo hình hộp không gian 3 chiều.`,
        masterTips: [
          'Cực kỳ tối ưu cho các thân cột vuông hoặc tâm viên gạch chiếu nghỉ nhỏ (60x60cm hoặc 80x80cm).',
          'Ghép 3 viên chụm đỉnh nhọn vào tâm, mắt nhìn vào thấy ngay 1 khối rubik 3D nổi hẳn lên không gian.',
        ],
        pieces,
        cutPieces,
      };
    }

    // ------------------------------------------------------------------------
    // SAO 5 CÁNH 3D: Ngôi Sao Vàng Dập Sống Gân Tỉ Lệ Vàng (10 tam giác mài vát)
    // ------------------------------------------------------------------------
    case 'star_5': {
      // Tỉ lệ vàng: bán kính eo r = R * sin(18°) / sin(54°) = R * 0.382
      const innerR = round1(R * 0.382);
      const sideEdge = round1(Math.sqrt(R * R + innerR * innerR - 2 * R * innerR * Math.cos(36 * DEG_TO_RAD)));
      const recessSide = round1(R * 2);

      const pieces: StarPieceInfo[] = [
        {
          id: 's5_light',
          name: '5 Nửa Cánh Hướng Sáng (Bên Trái)',
          role: 'light',
          colorName: 'Vàng Nghệ / Vàng Hoàng Gia',
          angleDeg: 36,
          sideLengthCm: sideEdge,
          stripWidthCm: innerR,
          quantity: 5,
          description: '5 nửa cánh bên trái sườn đón ánh sáng.',
        },
        {
          id: 's5_dark',
          name: '5 Nửa Cánh Hướng Tối (Bên Phải)',
          role: 'dark',
          colorName: 'Đỏ Ruby / Nâu Đỏ Ấn Độ',
          angleDeg: 36,
          sideLengthCm: sideEdge,
          stripWidthCm: innerR,
          quantity: 5,
          description: '5 nửa cánh bên phải đổ bóng tạo sống gân nhô cao ở giữa cánh.',
        },
      ];

      const cutPieces: StoneCutPiece[] = [
        {
          id: 's5_light_slab',
          partName: 'Phôi Dải 5 Nửa Cánh Sao Vàng (Mặt Sáng)',
          colorRole: 'accent_mid',
          quantity: 5,
          blankWidthCm: innerR,
          blankLengthCm: round1(sideEdge * 6),
          markingInstructions: [
            `Xẻ dải đá rộng ${innerR} cm, dùng dưỡng gá 36° cắt 5 tam giác đỉnh R = ${R} cm, eo r = ${innerR} cm.`,
          ],
          edgeFinishing: 'Mài vát nghiêng 20° dọc cạnh tim nối để tạo gân dập 3D.',
        },
        {
          id: 's5_dark_slab',
          partName: 'Phôi Dải 5 Nửa Cánh Sao Đỏ (Mặt Tối)',
          colorRole: 'core_dark',
          quantity: 5,
          blankWidthCm: innerR,
          blankLengthCm: round1(sideEdge * 6),
          markingInstructions: [
            `Xẻ dải đá đỏ rộng ${innerR} cm, cắt 5 tam giác đối xứng gương.`,
          ],
          edgeFinishing: 'Mài vát nghiêng 20° dọc cạnh tim nối.',
        },
      ];

      return {
        starType: 'star_5',
        starName: 'Sao 5 Cánh 3D (Ngôi Sao Vàng Dập Sống Gân Tỉ Lệ Vàng)',
        outerRadiusCm: R,
        totalPieces: 10,
        rhombusSideCm: sideEdge,
        stripWidthCm: innerR,
        miterAngleDeg: 36,
        backgroundRecessSizeCm: recessSide,
        jigDescription: `Dưỡng gá 36° - 72° theo tỉ lệ vàng Fibonacci: Bán kính ngoài ${R}cm, thắt eo ${innerR}cm.`,
        masterTips: [
          'Biểu tượng kinh điển của ngôi sao vàng quốc kỳ hoặc hoa văn trung tâm sảnh lớn.',
          'Mỗi cánh sao mài vát chéo 2 bên hướng về sống giữa, tạo cảm giác như được dập nổi bằng đồng nguyên khối.',
        ],
        pieces,
        cutPieces,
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
  const grooveDepthMm = isSintered ? 6.0 : 12.0; // Đá nung kết rãnh nông 6mm, Granite rãnh sâu 12mm
  const pinSlotWidthMm = isSintered ? 4.0 : 5.0; // Lưỡi cắt rãnh dày 4-5mm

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
