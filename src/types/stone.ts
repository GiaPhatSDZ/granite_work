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

export interface GeometryValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Thuộc tính gia công chi tiết cho từng cạnh của đa giác phôi đá
 */
export interface StonePieceEdge {
  edgeId: string;
  finishType: 'rough' | 'polish' | 'miter' | 'joint';
  miterAngleDeg?: number; // VD: 45
  nosingCm?: number;      // Độ lơi mũi nếu có
  overlapCm?: number;     // Độ gối nếu có
  label?: string;
}

/**
 * Chuẩn hóa đầu ra: Mọi bài toán đều xuất ra danh sách Phôi Đá để gửi xưởng hoặc cầm thước vạch mực
 */
export interface StoneCutPiece {
  id: string;
  partName: string;           // VD: "Nhân đen bậc trên", "Viền kem số 1", "Mặt bậc 2"
  colorRole: 'primary_light' | 'core_dark' | 'accent_mid' | 'riser';
  materialLabel?: string;     // VD: 'Đá Chính (Màu Sáng/Kem)', 'Đá Nhân/Điểm Nhấn (Màu Đen)', 'Đá Cổ Bậc'
  thicknessMm?: number;       // VD: 18 hoặc 12
  grainDirection?: 'length' | 'width' | 'free';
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
  // Mảng chi tiết thuộc tính từng cạnh (nếu có để render chính xác từng đoạn, không suy đoán)
  edges?: StonePieceEdge[];
}

/**
 * Dưỡng bìa cứng / dưỡng Alu / dưỡng gỗ để thợ vạch đá hoặc dưỡng kiểm tra góc
 * Tách biệt hoàn toàn khỏi phôi đá thật (StoneCutPiece) để không xếp nhầm vào tấm đá Slab
 */
export interface TemplateGuideItem {
  id: string;
  name: string;
  material: 'cardboard' | 'alu' | 'plywood' | 'mdf' | 'paper_1_to_1';
  materialLabel: string; // VD: 'Bìa cứng / Tấm Alu'
  quantity: number;
  lengthCm: number;
  widthCm: number;
  markingInstructions: string[];
  edgeFinishingNotes?: string;
  polygon2D?: Point2D[];
}

/**
 * Phần đá thừa / phế liệu sau khi cắt (Phần bỏ)
 */
export interface WasteRegion {
  id: string;
  name: string;
  polygon2D?: Point2D[];
  areaCm2: number;
  description?: string;
}

export type WorkItemCategory =
  | 'cau_thang_2_ve'
  | 'can_cot_chieu_nghi'
  | 'chieu_nghi_nhan_3d'
  | 'thang_xoan_luon'
  | 'tam_cap_thang_goc'
  | 'tam_cap_tron'
  | 'tam_cap_loi'
  | 'hoa_van_3d'
  | 'bep_lavabo'
  | 'cot_mat_tien'
  | 'mam_xeo_thang_luon'
  | 'day_xuong_ca'
  | 'ban_vach_muc_phoi'
  | 'hoa_van_bep_cot'
  | 'boi_canh_mau';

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
  materialGroupLabel?: string;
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

/**
 * Tham số đầu vào cho Chiếu nghỉ hình chữ nhật L × W và chia mâm 1, 2, 3 bậc
 */
export interface LandingWithCoreParams {
  landingLengthCm?: number; // Chiều dài L (cm)
  landingWidthCm?: number;  // Chiều rộng W (cm)
  borderWidthCm: number;    // Bản rộng viền kem V (cm)
  nosingCm: number;         // Lơi mũi (+2cm)
  overlapCm: number;        // Gối cổ (+2cm)
  stepMode: 1 | 2 | 3;      // 1: Phẳng 1 bậc, 2: Mâm 2 bậc tam giác, 3: Mâm 3 bậc tam giác
}

/**
 * Kết quả tính toán Chiếu nghỉ L × W với nhân đen và viền kem
 */
export interface LandingWithCoreResult {
  landingLengthCm: number;
  landingWidthCm: number;
  borderWidthCm: number;
  diagonalTotalCm: number;
  intersectionPoints: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
  riserSegments: {
    dKem1: number;
    dNhan: number;
    dKem2: number;
    total: number;
  };
  normalVector: {
    nx: number;
    ny: number;
  };
  markingCoordinates: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    pullTapeCornerInstructions: string[];
    instructions?: string[];
  };
  visibleCore: {
    lengthCm: number;
    widthCm: number;
  };
  visibleCoreSizeCm: number;
  expandedCoreSquareCm: number;
  wallDivision3Steps: { wallA3Cm: number; wallB3Cm: number; slip30Cm: number };
  cutPieces: StoneCutPiece[];
  validation?: GeometryValidation;
}

/**
 * Mốc cao độ thi công Tam cấp từ Cốt 0.00
 */
export interface TamCapElevationBenchmark {
  stepIndex: number;              // Bậc 1, 2, 3...
  finishElevationCm: number;      // Cốt hoàn thiện từ Mốc 0.00 (+h, +2h, +3h)
  rawBrickElevationCm: number;    // Cốt gạch thô (+h - (đá + hồ))
  dropFromBenchmark100Cm: number; // Mốc laser +100cm đo hạ xuống
}

/**
 * Tham số đầu vào Tam cấp (Thẳng mòi 45° & Lơi xòe quạt cánh cung)
 */
export interface TamCapStepsParams {
  rawRunCm: number;         // Khoảng cách gạch thô Cổ 3 -> Cổ 1 (cm)
  stepCount: number;        // Số bậc chia (VD: 2 mặt bậc dưới + nền bậc 3)
  mortarOffsetCm?: number;  // Độ dày hồ dầu + đá cổ (Mặc định: 2.8cm = 2.0 đá + 0.8 hồ)
  mortarThickCm?: number;   // Hồ dầu kết dính (0.5 - 1.0 cm, mặc định 0.8 cm)
  stoneThickCm?: number;    // Độ dày đá chuẩn (mặc định 2.0 cm)
  datumElevationCm?: number;// Mốc cốt chuẩn 0.00
  stepRiseCm?: number;      // Chiều cao bậc (mặc định 15.0 cm)
  totalHeightCm?: number;   // Tổng chiều cao tam cấp (nếu có)
  nosingCm: number;         // Độ lơi mũi (VD: 2.0cm)
  overlapCm: number;        // Độ gối dưới cổ trên (0.5cm cho tam cấp, 2.0cm cho cầu thang)
  lengthL3Cm: number;       // Chiều dài hoàn thiện của Cổ bậc 3 trên cùng (VD: 200cm)
  miterCorners: 0 | 1 | 2;  // 0 = Thẳng, 1 = Chữ L (1 đầu xéo), 2 = Chữ U (2 đầu xéo)
  shapeType?: 'straight' | 'flared'; // 'straight': thẳng mòi, 'flared': lơi xòe cánh cung
  flareOffsetCm?: number;   // Khoảng xòe mỗi bên (cm, VD: 15-30cm)
}

/**
 * Kết quả tính toán Tam cấp
 */
export interface TamCapStepsResult {
  stepRunCm: number;
  cutWidthCm: number;
  diagonalMortarCm: number;
  diagonalCutLineCm: number;
  stringMarksCm: number[];
  brickMarksCm: number[];
  diagonal45MarksCm: number[];
  cutPieces: StoneCutPiece[];
  datumElevationCm: number;
  stoneThickCm: number;
  mortarThickCm: number;
  shapeType: 'straight' | 'flared';
  flareOffsetCm: number;
  flareAngleDeg?: number;
  elevationBenchmarks: TamCapElevationBenchmark[];
  validation?: GeometryValidation;
}

/**
 * Tham số Tam cấp tròn / cánh cung quay compa
 */
export interface CircularTamCapParams {
  rawRadiusR3Cm: number;  // Bán kính gạch thô Cổ 3 từ đinh Tâm O (VD: 100cm)
  stepRunCm: number;      // Khoảng chia từ cổ đến cổ (lọt lòng) (VD: 28cm)
  mortarOffsetCm: number; // Độ dày hồ + đá cổ bậc (VD: 3cm)
  nosingCm: number;       // Độ lơi mũi (VD: 2cm)
  overlapCm: number;      // Độ gối cổ (VD: 0.5cm)
  sweepAngleDeg: number;  // Góc mở toàn cung (VD: 180 độ cho bán nguyệt)
  segmentsPerStep: number;// Số tấm chia múi trên 1 bậc (VD: 4 tấm)
}

/**
 * Kết quả tính toán Tam cấp tròn
 */
export interface CircularTamCapResult {
  compassRadiiCm: { R3: number; R2: number; R1: number };
  camberHCm?: number;
  cutPieces: StoneCutPiece[];
  validation?: GeometryValidation;
}


