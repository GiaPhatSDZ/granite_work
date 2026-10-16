// src/types/stone.ts

export type StoneMaterial = 'granite_18mm' | 'sintered_12mm' | 'marble_18mm';

export interface Point2D {
  x: number; // Tọa độ ngang (cm)
  y: number; // Tọa độ dọc (cm)
}

export interface ProjectDefaultParams {
  stoneMaterial: StoneMaterial;
  stoneThicknessMm: number;   // VD: 18mm (Granite) hoặc 12mm (Nung kết)
  mortarOffsetCm: number;     // Độ dày Hồ dầu + Đá cổ bậc (Mặc định: 3.0 cm)
  nosingCm: number;           // Độ lơi mũi bậc (Mặc định: 2.0 cm)
  overlapTamCapCm: number;    // Gối dưới cổ trên của Tam cấp (Mặc định: 0.5 cm)
  overlapCauThangCm: number;  // Gối dưới cổ trên của Cầu thang (Mặc định: 2.0 cm)
  bladeKerfMm: number;        // Độ hao hụt đường lưỡi cắt (Mặc định: 2.0 mm)
}

/**
 * Chuẩn hóa đầu ra: Mọi bài toán đều xuất ra danh sách Phôi Đá để gửi xưởng hoặc cầm thước vạch mực
 */
export interface StoneCutPiece {
  id: string;
  partName: string;           // VD: "Nhân đen bậc trên", "Viền kem số 1", "Mặt bậc 2"
  colorRole: 'primary_light' | 'core_dark' | 'accent_mid' | 'riser';
  quantity: number;
  // Khổ phôi đá hình chữ nhật tối thiểu cần xẻ tại xưởng (cm)
  blankWidthCm: number;
  blankLengthCm: number;
  // Hướng dẫn cầm thước chấm điểm từ góc phôi (0,0) để nối đường cắt
  markingInstructions: string[];
  // Ghi chú gia công cạnh (Mài bóng, Líp mòi 45°, Chừa lợi 1.5mm, hay Để thô gối cổ)
  edgeFinishing: string;
  // Danh sách các đỉnh đa giác 2D để Canvas vẽ trực tiếp lên màn hình
  polygon2D?: Point2D[];
}

export type WorkItemCategory =
  | 'tam_cap_thang_goc'
  | 'tam_cap_tron'
  | 'mam_xeo_thang_luon'
  | 'day_xuong_ca'
  | 'chieu_nghi_nhan_3d'
  | 'ban_vach_muc_phoi'
  | 'hoa_van_bep_cot';

export interface ProjectRecord {
  id?: number;
  name: string;               // Tên công trình / chủ nhà
  address?: string;           // Địa chỉ công trình
  measuringDate: string;      // Ngày đo
  notes?: string;             // Ghi chú
  defaultParams: ProjectDefaultParams;
  createdAt: number;
  updatedAt: number;
}

export interface WorkItemRecord {
  id?: number;
  projectId: number;          // Khóa ngoại liên kết bảng projects
  name: string;               // Tên hạng mục (VD: "Cầu thang tầng trệt -> Lầu 1")
  category: WorkItemCategory; // 7 phân hệ nghiệp vụ
  inputMeasurements: Record<string, any>; // JSON các thông số đầu vào
  generatedCutList: StoneCutPiece[];      // Danh sách phôi đá tự động tính ra
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * Hướng vân đá (Grain / Vein Direction)
 */
export type VeinDirection = 'random' | 'longitudinal' | 'transverse';

/**
 * Thông số tấm đá nguyên (Slab Specification)
 */
export interface SlabSpec {
  id: string;
  name: string;
  lengthCm: number;
  widthCm: number;
  thicknessMm: number;
  usableMarginCm: number; // Lề cắt mép biên (thường 1.0 - 2.0 cm)
  bladeKerfMm: number;    // Bề rộng mạch lưỡi xẻ (thường 2.0 - 3.2 mm)
  veinDirection: VeinDirection;
  photoUrl?: string;      // Ảnh slab thực tế (đã qua de-skew hoặc raw)
}

/**
 * Tọa độ và trạng thái đặt một mảnh phôi trên tấm đá
 */
export interface PlacedSlabPiece {
  piece: StoneCutPiece;
  xCm: number;
  yCm: number;
  widthCm: number;
  lengthCm: number;
  isRotated: boolean;
}

/**
 * Mảnh phôi đá thừa có thể tận dụng (Remnant)
 */
export interface SlabRemnant {
  xCm: number;
  yCm: number;
  widthCm: number;
  lengthCm: number;
  areaM2: number;
}

/**
 * Bản vẽ sắp xếp cho 1 tấm đá
 */
export interface SingleSlabPlan {
  slabIndex: number;
  slabSpec: SlabSpec;
  placedPieces: PlacedSlabPiece[];
  remnants: SlabRemnant[];
  usedAreaM2: number;
  usableAreaM2: number;
  wasteAreaM2: number;
  wastePercentage: number;
}

/**
 * Kết quả tối ưu xếp phôi toàn bộ (có thể trải trên nhiều tấm slab)
 */
export interface MultiSlabNestingResult {
  strategyName: string;
  slabs: SingleSlabPlan[];
  unplacedPieces: StoneCutPiece[];
  totalPieceAreaM2: number;
  totalSlabAreaM2: number;
  totalWasteM2: number;
  overallWastePercentage: number;
  isFeasible: boolean;
}

