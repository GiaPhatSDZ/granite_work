// src/engine/math/fieldModules.ts
import type { StoneCutPiece } from '../../types/stone';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Phân hệ 4: Đo bậc uốn lượn tự do bằng phương pháp Căng Dây Thẳng Xương Cá
 */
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

/**
 * Phân hệ 7A: Tính Cữ Gá Cắt Hàng Loạt Hoa Văn 3D (Khối Hộp 3 Màu & Thoi Lồng 2 Màu)
 */
export function calc3DPatternAndJig(params: {
  patternType: 'hex_cube_3d' | 'nested_diamond_2d';
  sizeCm: number; // Với hex_cube_3d là cạnh viên hình thoi a (VD: 20cm); với nested_diamond_2d là cạnh ô vuông S (VD: 60cm)
}) {
  const { patternType, sizeCm } = params;

  if (patternType === 'hex_cube_3d') {
    const a = sizeCm;
    // Bản rộng dải đá cần xẻ trước khi cắt góc 60 độ: W = a * sin(60°)
    const stripWidthCm = round1(a * Math.sin(60 * DEG_TO_RAD));
    const shortDiagCm = round1(a);
    const longDiagCm = round1(a * Math.sqrt(3));

    const cutPieces: StoneCutPiece[] = [
      {
        id: 'rhombus_3d_set',
        partName: `Bộ 3 Viên Hình Thoi 3D (Cạnh ${a}cm - Góc 60°/120°)`,
        colorRole: 'accent_mid',
        quantity: 3,
        blankWidthCm: stripWidthCm,
        blankLengthCm: round1(a * 4),
        markingInstructions: [
          `Bước 1: Xẻ các dải đá thẳng từ 3 màu đá (Sáng - Vừa - Tối) có bản rộng chuẩn = ${stripWidthCm} cm.`,
          `Bước 2: Kẹp thanh cữ bàn đẩy nghiêng góc 60°, đặt cục chặn cách lưỡi cắt đúng ${a} cm để cắt hàng loạt.`,
          `Bước 3: Kiểm tra 2 đường chéo viên đá: Chéo ngắn = ${shortDiagCm} cm | Chéo dài = ${longDiagCm} cm.`,
        ],
        edgeFinishing: 'Dán ghép 3 viên (Trên Sáng - Trái Vừa - Phải Tối) lên lưới sợi thủy tinh tại xưởng.',
      },
    ];
    return { stripWidthCm, shortDiagCm, longDiagCm, cutPieces };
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

/**
 * Phân hệ 7B & 7C: Giải Tam Giác 60-80-100 Đo Góc Tường Bếp Chữ L & Tính Chốt Bass Cột
 */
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
