// src/engine/math/hv02Star8.ts
/**
 * BÀI HV02: SAO 8 CÁNH GHÉP PHẲNG (16 VIÊN TAM GIÁC SÁNG / TỐI)
 * Cẩm nang hình học thực hành cho thợ đá
 * Đặc tả chuẩn: docs/superpowers/specs/2026-10-18-cam-nang-hinh-hoc-thuc-hanh-design.md
 * 
 * Mô hình hình học duy nhất làm nguồn cho:
 * 1. Bảng tọa độ và kích thước đối chứng (Thước mét + Ke vuông & Compa + Thước đo góc)
 * 2. Các bước dựng hình từng thao tác kèm hình động SVG
 * 3. Bộ dưỡng cắt 2 tay (Tay phải Sáng & Tay trái Tối)
 * 4. 16 phôi đá thành phẩm (S1..S8 & T1..T8)
 * 5. Phần bỏ khi xẻ phôi chữ nhật
 * 6. Sơ đồ ráp thử khép kín quanh tâm O
 */

import type { Point2D, StoneCutPiece, TemplateGuideItem, WasteRegion, GeometryValidation } from '../../types/stone';

export interface HV02Input {
  outerRadiusCm: number;        // Bán kính đỉnh R (cm)
  innerRadiusCm: number;        // Bán kính eo r (cm)
  rotationDeg?: number;         // Góc xoay trục đỉnh chính (độ, mặc định 0: đỉnh A hướng lên trục Y)
  lightColorMaterial?: string;  // Tên loại đá sáng (nhóm S)
  darkColorMaterial?: string;   // Tên loại đá tối (nhóm T)
  stoneThicknessMm?: number;    // Độ dày đá thực tế (mm)
  jointGapMm?: number;          // Khe ron giữa các viên (mm, mặc định 0)
  sawKerfMm?: number;           // Hao hụt mạch cưa xẻ phôi (mm, mặc định 3mm)
  grindMarginMm?: number;       // Lượng chừa mài đánh bóng cạnh (mm, mặc định 1mm)
  grainDirection?: 'along_length' | 'radial' | 'uniform';
  frontSideUp?: boolean;
  isConfirmed?: boolean;        // Thợ đã kiểm tra và bấm xác nhận thực tế tại công trình
}

export interface HalfWingMetrics {
  R: number;                     // OA: Bán kính đỉnh (cm)
  r: number;                     // OE: Bán kính eo (cm)
  OH: number;                    // r * cos(22.5°) (cm)
  HE: number;                    // r * sin(22.5°) (cm)
  OA: number;                    // R (cm)
  OE: number;                    // r (cm)
  AE: number;                    // Cạnh vát ngoài: sqrt((R - OH)^2 + HE^2) (cm)
  tipAngleDeg: number;           // Góc tại đỉnh A của nửa cánh (độ)
  waistAngleDeg: number;         // Góc tại eo E của nửa cánh (độ)
  centerAngleDeg: number;        // Góc tại tâm O (22.5 độ)
  blankLengthCm: number;         // Khổ phôi xẻ thô chiều dài (cm)
  blankWidthCm: number;          // Khổ phôi xẻ thô chiều rộng (cm)
  triangleAreaCm2: number;       // Diện tích 1 viên đá tam giác (cm2)
  wasteAreaCm2: number;          // Diện tích phần đá bỏ đi của 1 viên từ khổ chữ nhật (cm2)
  totalStarAreaCm2: number;      // Tổng diện tích hoàn thiện 16 viên (cm2)
}

export interface GuideStepLine {
  id: string;
  label: string;
  p1: Point2D;
  p2: Point2D;
  style: 'axis' | 'construction' | 'finished' | 'dimension' | 'highlight';
}

export interface GuideStepPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  description: string;
}

export interface GuideStep {
  stepIndex: number;
  title: string;
  instruction: string;
  targetPoints: GuideStepPoint[];
  targetLines: GuideStepLine[];
  checkDescription: string;
  audioHint?: string;
}

export interface CoordinatePoint {
  pointId: string;
  description: string;
  xCm: number;
  yCm: number;
  radiusCm: number;
  angleDeg: number;
}

export interface CrossCheckItem {
  name: string;
  formula: string;
  expectedValue: number;
  unit: string;
  description: string;
}

export interface HV02Result {
  isValid: boolean;
  validation: GeometryValidation;
  metrics: HalfWingMetrics;
  stepsMethodA: GuideStep[];
  stepsMethodB: GuideStep[];
  pieces: StoneCutPiece[];
  templates: TemplateGuideItem[];
  wasteRegions: WasteRegion[];
  canExportConfirmedCutSheet: boolean;
  nominalOnlyReason?: string;
  coordinateTable: CoordinatePoint[];
  crossChecks: CrossCheckItem[];
  fullStarPolygons: {
    lightTriangles: Point2D[][];
    darkTriangles: Point2D[][];
  };
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// cos(22.5°) = cos(PI / 8) ≈ 0.9238795325112867
const COS_22_5 = Math.cos(22.5 * DEG_TO_RAD);
// sin(22.5°) = sin(PI / 8) ≈ 0.3826834323650898
const SIN_22_5 = Math.sin(22.5 * DEG_TO_RAD);

const isFiniteNum = (n: any): n is number => typeof n === 'number' && Number.isFinite(n);

/**
 * Tính toán hình học toàn diện cho Bài HV02: Sao 8 cánh ghép phẳng
 */
export function calcHV02Star8(input: HV02Input): HV02Result {
  const {
    outerRadiusCm: R,
    innerRadiusCm: r,
    rotationDeg = 0,
    lightColorMaterial = 'Đá Trắng Carrara (Sáng)',
    darkColorMaterial = 'Đá Đen Kim Sa (Tối)',
    stoneThicknessMm = 18,
    jointGapMm = 0,
    sawKerfMm = 3,
    grindMarginMm = 1,
  } = input;

  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. KIỂM TRA ĐIỀU KIỆN HÌNH HỌC HỢP LỆ VÀ HỮU HẠN CỦA MỌI TRƯỜNG
  if (!isFiniteNum(R) || R <= 0) {
    errors.push('Bán kính đỉnh R phải là số hữu hạn dương (> 0 cm)');
  }
  if (!isFiniteNum(r) || r <= 0) {
    errors.push('Bán kính eo r phải là số hữu hạn dương (> 0 cm)');
  }
  if (!isFiniteNum(jointGapMm) || jointGapMm < 0) {
    errors.push('Khe ron jointGapMm phải là số hữu hạn không âm (>= 0 mm)');
  }
  if (!isFiniteNum(stoneThicknessMm) || stoneThicknessMm <= 0) {
    errors.push('Độ dày đá stoneThicknessMm phải là số hữu hạn dương (> 0 mm)');
  }
  if (!isFiniteNum(rotationDeg)) {
    errors.push('Góc xoay rotationDeg phải là số hữu hạn');
  }
  if (!isFiniteNum(sawKerfMm) || sawKerfMm < 0) {
    errors.push('Hao hụt cưa sawKerfMm phải là số hữu hạn không âm (>= 0 mm)');
  }
  if (!isFiniteNum(grindMarginMm) || grindMarginMm < 0) {
    errors.push('Lượng chừa mài grindMarginMm phải là số hữu hạn không âm (>= 0 mm)');
  }

  // Điều kiện sao 8 cánh đều dạng lõm: 0 < r < R * cos(22.5°)
  if (isFiniteNum(R) && isFiniteNum(r) && R > 0 && r > 0) {
    const maxAllowedWaist = R * COS_22_5;
    if (r >= maxAllowedWaist) {
      errors.push(
        `Bán kính eo r (${r} cm) không hợp lệ: phải nhỏ hơn r_max = R × cos(22.5°) ≈ ${maxAllowedWaist.toFixed(2)} cm để tạo thành sao 8 cánh lõm`
      );
    }
  }

  // Cảnh báo khả năng gia công khi kích thước nhỏ
  if (isFiniteNum(R) && R > 0 && R < 10) {
    warnings.push(
      'Bán kính nhỏ hơn 10 cm: các mũi nhọn của cánh sao rất mảnh (< 1.5 cm), cần kiểm tra độ cứng của loại đá và dùng lưỡi cắt chuyên dụng tránh mẻ góc'
    );
  }

  const isValid = errors.length === 0;

  // Nếu dữ liệu đầu vào không hợp lệ: Tuyệt đối không sinh hình thay thế
  if (!isValid) {
    return {
      isValid: false,
      validation: { isValid: false, errors, warnings },
      metrics: {
        R: isFiniteNum(R) && R > 0 ? R : 0,
        r: isFiniteNum(r) && r > 0 ? r : 0,
        OH: 0,
        HE: 0,
        OA: 0,
        OE: 0,
        AE: 0,
        tipAngleDeg: 0,
        waistAngleDeg: 0,
        centerAngleDeg: 0,
        blankLengthCm: 0,
        blankWidthCm: 0,
        triangleAreaCm2: 0,
        wasteAreaCm2: 0,
        totalStarAreaCm2: 0,
      },
      stepsMethodA: [],
      stepsMethodB: [],
      pieces: [],
      templates: [],
      wasteRegions: [],
      canExportConfirmedCutSheet: false,
      nominalOnlyReason: errors.join('; '),
      coordinateTable: [],
      crossChecks: [],
      fullStarPolygons: {
        lightTriangles: [],
        darkTriangles: [],
      },
    };
  }

  // Kiểm tra xử lý ron lắp và trạng thái xác nhận
  let canExportConfirmedCutSheet = false;
  let nominalOnlyReason: string | undefined;

  if (jointGapMm > 0) {
    canExportConfirmedCutSheet = false;
    nominalOnlyReason =
      `Đang có khe ron lắp ${jointGapMm} mm: Mô hình đang hiển thị kích thước hình học danh nghĩa. Thuật toán bù trừ khe ron vuông góc và giải nút giao tại tâm O được hoãn triển khai ở giai đoạn kiểm định chuyên sâu, chưa xuất lệnh cắt xưởng.`;
    warnings.push(nominalOnlyReason);
  } else if (!input.isConfirmed) {
    canExportConfirmedCutSheet = false;
    nominalOnlyReason =
      'Số đo danh nghĩa/bản nháp: Cần kiểm tra đo đạc thực tế tại công trình và xác nhận trước khi xuất lệnh cắt xưởng.';
  } else {
    canExportConfirmedCutSheet = true;
  }

  // 2. TÍNH TOÁN CÁC THÔNG SỐ CƠ BẢN CỦA NỬA CÁNH TAM GIÁC OAE
  const safeR = R;
  const safeRInner = r;

  const OH = safeRInner * COS_22_5;
  const HE = safeRInner * SIN_22_5;
  const OA = safeR;
  const OE = safeRInner;
  const AE = Math.sqrt((safeR - OH) * (safeR - OH) + HE * HE);

  // Các góc của tam giác OAE
  // Góc tại tâm O: 22.5°
  const centerAngleDeg = 22.5;
  // Góc tại đỉnh A: arctan(HE / (OA - OH))
  const tipAngleDeg = Math.atan2(HE, safeR - OH) * RAD_TO_DEG;
  // Góc tại eo E: 180° - 22.5° - tipAngleDeg
  const waistAngleDeg = 180 - centerAngleDeg - tipAngleDeg;

  // Diện tích 1 tam giác: S = 1/2 * OA * HE
  const triangleAreaCm2 = 0.5 * safeR * HE;
  // Khổ phôi xẻ thô bao ngoài tam giác vuông bao: OA dọc chiều dài, HE ngang chiều rộng
  const marginCm = (sawKerfMm + grindMarginMm) / 10;
  // Bắt buộc làm tròn lên (Math.ceil) ra ngoài để không bao giờ bị hụt kích thước phôi
  const blankLengthCm = Math.ceil((safeR + marginCm) * 10) / 10;
  const blankWidthCm = Math.ceil((HE + marginCm) * 10) / 10;
  // Diện tích phôi thô chữ nhật
  const rawBlankAreaCm2 = blankLengthCm * blankWidthCm;
  const wasteAreaCm2 = Math.max(0, rawBlankAreaCm2 - triangleAreaCm2);
  const totalStarAreaCm2 = triangleAreaCm2 * 16;

  const metrics: HalfWingMetrics = {
    R: safeR,
    r: safeRInner,
    OH,
    HE,
    OA,
    OE,
    AE,
    tipAngleDeg,
    waistAngleDeg,
    centerAngleDeg,
    blankLengthCm,
    blankWidthCm,
    triangleAreaCm2,
    wasteAreaCm2,
    totalStarAreaCm2,
  };

  // 3. BẢNG ĐIỂM TỌA ĐỘ VÀ KIỂM TRA CHÉO (DÙNG ĐỂ ĐỐI CHIẾU THỰC HÀNH)
  const coordinateTable: CoordinatePoint[] = [
    {
      pointId: 'O',
      description: 'Tâm sao (Gốc tọa độ chung)',
      xCm: 0,
      yCm: 0,
      radiusCm: 0,
      angleDeg: 0,
    },
    {
      pointId: 'A',
      description: 'Đỉnh cánh sao chính trên trục Y',
      xCm: 0,
      yCm: safeR,
      radiusCm: safeR,
      angleDeg: 90,
    },
    {
      pointId: 'H',
      description: 'Chân đường hạ vuông góc từ eo E xuống trục OA',
      xCm: 0,
      yCm: OH,
      radiusCm: OH,
      angleDeg: 90,
    },
    {
      pointId: 'E',
      description: 'Điểm đáy eo sao kề bên phải đỉnh A',
      xCm: HE,
      yCm: OH,
      radiusCm: safeRInner,
      angleDeg: 90 - 22.5, // 67.5°
    },
  ];

  const crossChecks: CrossCheckItem[] = [
    {
      name: 'Bán kính đỉnh OA',
      formula: 'OA = R',
      expectedValue: safeR,
      unit: 'cm',
      description: 'Khoảng cách từ tâm O đo dọc trục chính lên đỉnh A',
    },
    {
      name: 'Khoảng cách chân ke OH',
      formula: 'OH = r × cos(22.5°)',
      expectedValue: OH,
      unit: 'cm',
      description: 'Từ tâm O đo dọc trục OA lấy điểm đặt ke vuông góc',
    },
    {
      name: 'Độ giạt ngang HE',
      formula: 'HE = r × sin(22.5°)',
      expectedValue: HE,
      unit: 'cm',
      description: 'Từ điểm H gióng vuông góc 90° sang phải để chấm điểm eo E',
    },
    {
      name: 'Kiểm tra đường xiên bán kính eo OE',
      formula: 'OE = sqrt(OH² + HE²) = r',
      expectedValue: safeRInner,
      unit: 'cm',
      description: 'Kéo thước trực tiếp từ O đến E phải đúng bằng bán kính eo r',
    },
    {
      name: 'Kiểm tra cạnh vát ngoài AE',
      formula: 'AE = sqrt((OA - OH)² + HE²)',
      expectedValue: AE,
      unit: 'cm',
      description: 'Đo cạnh vát ngoài từ đỉnh A xuống eo E trên dưỡng hoặc phôi đá',
    },
  ];

  // 4. BỘ CÁC BƯỚC HƯỚNG DẪN THAO TÁC CÓ HÌNH ĐỘNG SVG (2 PHƯƠNG PHÁP)
  // Phương pháp A: Thước mét + Ke vuông
  const stepsMethodA: GuideStep[] = [
    {
      stepIndex: 1,
      title: 'Bước 1: Lấy mốc tâm O và 2 trục vuông góc',
      instruction:
        'Đặt tấm dưỡng (bìa cứng hoặc alu) lên mặt phẳng bằng phẳng. Đánh dấu tâm O(0, 0), dùng ke vuông góc vạch 2 đường trục X và Y cắt nhau tại O. Đánh dấu chiều "MẶT A" lên dưỡng.',
      targetPoints: [
        { id: 'O', label: 'Tâm O (0,0)', x: 0, y: 0, description: 'Gốc tâm sao' },
      ],
      targetLines: [
        { id: 'axis-Y', label: 'Trục Y chính (OA)', p1: { x: 0, y: -5 }, p2: { x: 0, y: safeR + 5 }, style: 'axis' },
        { id: 'axis-X', label: 'Trục X ngang', p1: { x: -HE - 5, y: 0 }, p2: { x: HE + 5, y: 0 }, style: 'axis' },
      ],
      checkDescription: 'Dùng ke kiểm tra góc giữa 2 trục chính xác 90°.',
      audioHint: 'Lấy dấu tâm O và vạch hai trục vuông góc chính xác bằng ke.',
    },
    {
      stepIndex: 2,
      title: 'Bước 2: Đo định vị đỉnh A',
      instruction:
        `Từ tâm O, kéo thước dọc theo trục Y lấy đoạn OA = ${safeR.toFixed(1)} cm. Chấm bút nhọn đánh dấu điểm đỉnh A.`,
      targetPoints: [
        { id: 'O', label: 'O', x: 0, y: 0, description: 'Tâm O' },
        { id: 'A', label: `Đỉnh A (${safeR} cm)`, x: 0, y: safeR, description: 'Đỉnh cánh sao' },
      ],
      targetLines: [
        { id: 'line-OA', label: `OA = ${safeR} cm`, p1: { x: 0, y: 0 }, p2: { x: 0, y: safeR }, style: 'dimension' },
      ],
      checkDescription: `Đo lại khoảng cách OA đúng ${safeR.toFixed(1)} cm.`,
      audioHint: `Đo từ tâm O lên trục Y một đoạn ${safeR} cm để lấy đỉnh A.`,
    },
    {
      stepIndex: 3,
      title: 'Bước 3: Lấy điểm chân ke H trên trục OA',
      instruction:
        `Từ tâm O dọc theo trục OA, đo một đoạn OH = ${OH.toFixed(2)} cm. Chấm điểm H (đây là vị trí đặt ke vuông góc để sang eo E).`,
      targetPoints: [
        { id: 'H', label: `H (${OH.toFixed(2)} cm)`, x: 0, y: OH, description: 'Chân đường vuông góc' },
      ],
      targetLines: [
        { id: 'line-OH', label: `OH = ${OH.toFixed(2)} cm`, p1: { x: 0, y: 0 }, p2: { x: 0, y: OH }, style: 'highlight' },
      ],
      checkDescription: `Đo khoảng cách từ H đến đỉnh A: HA = ${(safeR - OH).toFixed(2)} cm.`,
      audioHint: `Từ O đo lên ${OH.toFixed(1)} cm đánh dấu điểm H.`,
    },
    {
      stepIndex: 4,
      title: 'Bước 4: Áp ke vạch điểm eo E',
      instruction:
        `Áp cạnh ngắn của ke vuông góc vào trục OA tại điểm H. Kéo thước sang phía bên phải một khoảng HE = ${HE.toFixed(2)} cm. Chấm mũi bút đánh dấu điểm eo E.`,
      targetPoints: [
        { id: 'E', label: `Eo E (${HE.toFixed(2)} cm)`, x: HE, y: OH, description: 'Điểm eo sao' },
      ],
      targetLines: [
        { id: 'line-HE', label: `HE = ${HE.toFixed(2)} cm`, p1: { x: 0, y: OH }, p2: { x: HE, y: OH }, style: 'construction' },
      ],
      checkDescription: 'Dùng ke kiểm tra góc OHE đúng 90°.',
      audioHint: `Áp ke tại H, kéo ngang sang phải ${HE.toFixed(1)} cm chấm điểm E.`,
    },
    {
      stepIndex: 5,
      title: 'Bước 5: Nối đường bao tam giác nửa cánh OAE',
      instruction:
        'Dùng thước thẳng thép nối 3 đoạn: từ O đến E, từ E đến A, và từ A về O. Đây chính là hình dạng chuẩn xác của một nửa cánh sao.',
      targetPoints: [
        { id: 'O', label: 'O', x: 0, y: 0, description: 'Tâm' },
        { id: 'A', label: 'A', x: 0, y: safeR, description: 'Đỉnh' },
        { id: 'E', label: 'E', x: HE, y: OH, description: 'Eo' },
      ],
      targetLines: [
        { id: 'tri-OE', label: `OE = ${safeRInner} cm`, p1: { x: 0, y: 0 }, p2: { x: HE, y: OH }, style: 'finished' },
        { id: 'tri-EA', label: `EA = ${AE.toFixed(2)} cm`, p1: { x: HE, y: OH }, p2: { x: 0, y: safeR }, style: 'finished' },
        { id: 'tri-AO', label: `AO = ${safeR} cm`, p1: { x: 0, y: safeR }, p2: { x: 0, y: 0 }, style: 'finished' },
      ],
      checkDescription: `Đo kiểm tra chéo: OE = ${safeRInner} cm, AE = ${AE.toFixed(2)} cm.`,
      audioHint: 'Nối O với E, E với A, A với O thành tam giác nửa cánh.',
    },
    {
      stepIndex: 6,
      title: 'Bước 6: Cắt dưỡng tay phải và lật dưỡng tay trái',
      instruction:
        'Cắt rời tam giác OAE làm Dưỡng S (Cánh Sáng - Tay phải). Lật úp dưỡng S qua cạnh sống OA để vẽ ra Dưỡng T (Cánh Tối - Tay trái). Đánh số rõ ràng từng mặt.',
      targetPoints: [
        { id: 'A', label: 'A', x: 0, y: safeR, description: 'Đỉnh chung' },
        { id: 'E-right', label: 'E phải', x: HE, y: OH, description: 'Eo phải' },
        { id: 'E-left', label: 'E trái', x: -HE, y: OH, description: 'Eo trái đối xứng' },
      ],
      targetLines: [
        { id: 'sym-left-OE', label: 'OE trái', p1: { x: 0, y: 0 }, p2: { x: -HE, y: OH }, style: 'finished' },
        { id: 'sym-left-EA', label: 'EA trái', p1: { x: -HE, y: OH }, p2: { x: 0, y: safeR }, style: 'finished' },
        { id: 'sym-axis-OA', label: 'Cạnh sống chung OA', p1: { x: 0, y: 0 }, p2: { x: 0, y: safeR }, style: 'highlight' },
        { id: 'sym-right-OE', label: 'OE phải', p1: { x: 0, y: 0 }, p2: { x: HE, y: OH }, style: 'finished' },
        { id: 'sym-right-EA', label: 'EA phải', p1: { x: HE, y: OH }, p2: { x: 0, y: safeR }, style: 'finished' },
      ],
      checkDescription: 'Ghép thử cặp dưỡng S và T cạnh nhau, góc tại đỉnh A phải cân đối.',
      audioHint: 'Cắt dưỡng tay phải, lật qua cạnh OA để làm dưỡng tay trái.',
    },
  ];

  // Phương pháp B: Compa + Thước đo góc
  const stepsMethodB: GuideStep[] = [
    {
      stepIndex: 1,
      title: 'Bước 1: Vẽ 2 vòng tròn đồng tâm R và r',
      instruction:
        `Chấm tâm O. Cài compa bán kính R = ${safeR} cm quay vòng tròn ngoài (vòng đỉnh). Cài compa bán kính r = ${safeRInner} cm quay vòng tròn trong (vòng eo).`,
      targetPoints: [
        { id: 'O', label: 'Tâm O', x: 0, y: 0, description: 'Tâm chung' },
      ],
      targetLines: [
        { id: 'circle-R-top', label: `Vòng đỉnh R = ${safeR} cm`, p1: { x: 0, y: 0 }, p2: { x: 0, y: safeR }, style: 'dimension' },
        { id: 'circle-r-top', label: `Vòng eo r = ${safeRInner} cm`, p1: { x: 0, y: 0 }, p2: { x: 0, y: safeRInner }, style: 'dimension' },
      ],
      checkDescription: `Đo đường kính vòng đỉnh đúng ${(safeR * 2).toFixed(1)} cm, vòng eo đúng ${(safeRInner * 2).toFixed(1)} cm.`,
      audioHint: `Quay hai vòng tròn đồng tâm tại O: vòng ngoài ${safeR} cm, vòng trong ${safeRInner} cm.`,
    },
    {
      stepIndex: 2,
      title: 'Bước 2: Chia 8 trục đỉnh cách nhau 45°',
      instruction:
        'Vạch 2 trục chính vuông góc 90°. Dùng compa chia đôi góc 90° để tạo thành 8 trục đỉnh tỏa đều từ tâm O, mỗi trục cách nhau đúng 45°.',
      targetPoints: [
        { id: 'O', label: 'O', x: 0, y: 0, description: 'Tâm' },
        { id: 'A', label: 'Đỉnh A', x: 0, y: safeR, description: 'Đỉnh 1' },
      ],
      targetLines: [
        { id: 'axis-0', label: '0°', p1: { x: 0, y: 0 }, p2: { x: 0, y: safeR }, style: 'axis' },
        { id: 'axis-45', label: '45°', p1: { x: 0, y: 0 }, p2: { x: safeR * Math.SQRT1_2, y: safeR * Math.SQRT1_2 }, style: 'axis' },
        { id: 'axis-90', label: '90°', p1: { x: 0, y: 0 }, p2: { x: safeR, y: 0 }, style: 'axis' },
      ],
      checkDescription: 'Dùng thước đo góc kiểm tra từng góc giữa các trục đỉnh đúng 45°.',
      audioHint: 'Chia tám trục đỉnh cách đều nhau 45 độ quanh tâm.',
    },
    {
      stepIndex: 3,
      title: 'Bước 3: Vạch 8 tia eo xen kẽ ở góc 22.5°',
      instruction:
        'Chia đôi góc 45° giữa các trục đỉnh để tạo thành 8 tia eo. Mỗi tia eo lệch 22.5° so với trục đỉnh kề bên. Cắt vòng tròn trong r tại điểm eo E.',
      targetPoints: [
        { id: 'E', label: 'Điểm eo E', x: HE, y: OH, description: 'Giao điểm với vòng r' },
      ],
      targetLines: [
        { id: 'ray-waist', label: 'Tia eo 22.5°', p1: { x: 0, y: 0 }, p2: { x: HE * 1.5, y: OH * 1.5 }, style: 'construction' },
      ],
      checkDescription: `Đo khoảng cách từ O đến điểm cắt trên tia eo: đúng bằng r = ${safeRInner} cm.`,
      audioHint: 'Lấy tia phân giác 22.5 độ cắt vòng trong tại điểm E.',
    },
    {
      stepIndex: 4,
      title: 'Bước 4: Nối đỉnh A và eo E',
      instruction:
        'Nối điểm A trên vòng ngoài với điểm E trên vòng trong. Nối E với O và A với O để hoàn thiện tam giác nửa cánh OAE.',
      targetPoints: [
        { id: 'O', label: 'O', x: 0, y: 0, description: 'Tâm' },
        { id: 'A', label: 'A', x: 0, y: safeR, description: 'Đỉnh' },
        { id: 'E', label: 'E', x: HE, y: OH, description: 'Eo' },
      ],
      targetLines: [
        { id: 'b-oe', label: 'OE', p1: { x: 0, y: 0 }, p2: { x: HE, y: OH }, style: 'finished' },
        { id: 'b-ea', label: 'EA', p1: { x: HE, y: OH }, p2: { x: 0, y: safeR }, style: 'finished' },
        { id: 'b-ao', label: 'AO', p1: { x: 0, y: safeR }, p2: { x: 0, y: 0 }, style: 'finished' },
      ],
      checkDescription: 'Kiểm tra tọa độ điểm E trùng khớp hoàn toàn với phương pháp thước và ke.',
      audioHint: 'Nối ba điểm O, A, E thành tam giác nửa cánh sao.',
    },
  ];

  // 5. SINH 16 VIÊN ĐÁ THÀNH PHẨM (8 SÁNG S1..S8, 8 TỐI T1..T8)
  const pieces: StoneCutPiece[] = [];
  const lightPolys: Point2D[][] = [];
  const darkPolys: Point2D[][] = [];

  // Tọa độ chuẩn của tam giác nửa cánh bên trong phôi chữ nhật (Local 2D Polygon)
  // Gốc phôi chữ nhật: (0, 0) đến (blankLengthCm, blankWidthCm)
  // Cánh Sáng (S - Tay phải): Điểm O=(0,0), Đỉnh A=(safeR, 0), Eo E=(OH, HE)
  const localTriangleLight: Point2D[] = [
    { x: 0, y: 0 },          // Tâm O
    { x: safeR, y: 0 },      // Đỉnh A dọc chiều dài phôi
    { x: OH, y: HE },        // Eo E
  ];

  // Cánh Tối (T - Tay trái đối xứng gương):
  // Phản chiếu thực qua trục OA: E=(OH, -HE), rồi dời vị trí +HE để trọn trong phôi
  // Điểm O=(0, HE), Đỉnh A=(safeR, HE), Eo E=(OH, 0)
  const localTriangleDark: Point2D[] = [
    { x: 0, y: HE },         // Tâm O
    { x: safeR, y: HE },     // Đỉnh A dọc chiều dài phôi
    { x: OH, y: 0 },         // Eo E (lệch đối xứng sang phía đối diện của trục OA)
  ];

  // Thuộc tính từng cạnh cho viên đá tam giác nửa cánh:
  // Cạnh 1: OA (sống cánh ghép cặp) -> Cắt thô thẳng, khít sống
  // Cạnh 2: AE (biên ngoài cánh) -> Cắt tinh, mài bóng lộ mép
  // Cạnh 3: EO (giáp eo cánh kề) -> Cắt thô thẳng, giáp viên kề
  const lightPieceEdges = [
    {
      edgeId: 'edge-OA',
      finishType: 'rough' as const,
      label: `Cạnh sống cánh OA (${safeR} cm) - Ráp ghép cặp`,
    },
    {
      edgeId: 'edge-AE',
      finishType: 'polish' as const,
      label: `Biên ngoài AE (${AE.toFixed(1)} cm) - Mài bóng cạnh`,
    },
    {
      edgeId: 'edge-EO',
      finishType: 'rough' as const,
      label: `Cạnh ráp eo EO (${safeRInner} cm) - Ráp cánh kề`,
    },
  ];

  const darkPieceEdges = [
    {
      edgeId: 'edge-OA',
      finishType: 'rough' as const,
      label: `Cạnh sống cánh OA (${safeR} cm) - Ráp ghép cặp`,
    },
    {
      edgeId: 'edge-AE',
      finishType: 'polish' as const,
      label: `Biên ngoài AE (${AE.toFixed(1)} cm) - Mài bóng cạnh`,
    },
    {
      edgeId: 'edge-EO',
      finishType: 'rough' as const,
      label: `Cạnh ráp eo EO (${safeRInner} cm) - Ráp cánh kề`,
    },
  ];

  // Sinh 8 cặp cánh phân bố đều 360 độ (dùng số thực chính xác, không làm tròn trung gian)
  for (let k = 0; k < 8; k++) {
    // Góc của trục đỉnh cánh thứ k (độ)
    const tipAngleRad = (rotationDeg + k * 45) * DEG_TO_RAD;
    // Góc của tia eo bên phải (độ)
    const waistRightRad = (rotationDeg + k * 45 - 22.5) * DEG_TO_RAD;
    // Góc của tia eo bên trái (độ)
    const waistLeftRad = (rotationDeg + k * 45 + 22.5) * DEG_TO_RAD;

    const tipPt: Point2D = {
      x: safeR * Math.sin(tipAngleRad),
      y: safeR * Math.cos(tipAngleRad),
    };
    const waistRightPt: Point2D = {
      x: safeRInner * Math.sin(waistRightRad),
      y: safeRInner * Math.cos(waistRightRad),
    };
    const waistLeftPt: Point2D = {
      x: safeRInner * Math.sin(waistLeftRad),
      y: safeRInner * Math.cos(waistLeftRad),
    };

    const origin: Point2D = { x: 0, y: 0 };

    // Tam giác sáng S (Tay phải nhìn từ tâm): O -> Tip -> WaistLeft
    const polyS = [origin, tipPt, waistLeftPt];
    lightPolys.push(polyS);

    pieces.push({
      id: `HV02_PIECE_S${k + 1}`,
      partName: `Viên S${k + 1} (Cánh Sáng #${k + 1})`,
      quantity: 1,
      colorRole: 'primary_light',
      materialLabel: lightColorMaterial,
      thicknessMm: stoneThicknessMm,
      blankLengthCm,
      blankWidthCm,
      markingInstructions: [
        `Khổ phôi xẻ thô chữ nhật: ${blankLengthCm} × ${blankWidthCm} cm.`,
        `Dùng Dưỡng S (Tay phải) áp vào góc chuẩn phôi, mặt bóng A hướng lên trên.`,
        `Cạnh sống OA = ${safeR.toFixed(1)} cm (cắt thẳng ghép với viên T${k + 1}).`,
        `Cạnh ráp eo OE = ${safeRInner.toFixed(1)} cm (ghép với viên T${((k + 1) % 8) + 1}).`,
        `Biên ngoài AE = ${AE.toFixed(1)} cm (mài bóng sau khi ráp thử).`,
      ],
      edgeFinishing: `Cạnh ngoài AE ${AE.toFixed(1)}cm mài bóng; cạnh sống OA và cạnh ráp OE cắt thẳng ráp kín`,
      polygon2D: localTriangleLight,
      edges: lightPieceEdges,
    });

    // Tam giác tối T (Tay trái nhìn từ tâm): O -> WaistRight -> Tip
    const polyT = [origin, waistRightPt, tipPt];
    darkPolys.push(polyT);

    pieces.push({
      id: `HV02_PIECE_T${k + 1}`,
      partName: `Viên T${k + 1} (Cánh Tối #${k + 1})`,
      quantity: 1,
      colorRole: 'core_dark',
      materialLabel: darkColorMaterial,
      thicknessMm: stoneThicknessMm,
      blankLengthCm,
      blankWidthCm,
      markingInstructions: [
        `Khổ phôi xẻ thô chữ nhật: ${blankLengthCm} × ${blankWidthCm} cm.`,
        `Dùng Dưỡng T (Tay trái) áp vào góc chuẩn phôi, mặt bóng A hướng lên trên.`,
        `Cạnh sống OA = ${safeR.toFixed(1)} cm (cắt thẳng ghép với viên S${k + 1}).`,
        `Cạnh ráp eo OE = ${safeRInner.toFixed(1)} cm (ghép với viên S${k === 0 ? 8 : k}).`,
        `Biên ngoài AE = ${AE.toFixed(1)} cm (mài bóng sau khi ráp thử).`,
      ],
      edgeFinishing: `Cạnh ngoài AE ${AE.toFixed(1)}cm mài bóng; cạnh sống OA và cạnh ráp OE cắt thẳng ráp kín`,
      polygon2D: localTriangleDark,
      edges: darkPieceEdges,
    });
  }

  // 6. DANH SÁCH DƯỠNG (BÌA CỨNG / TẤM ALU) TÁCH BIỆT KHỎI PHÔI ĐÁ
  const templates: TemplateGuideItem[] = [
    {
      id: 'HV02_JIG_RIGHT_S',
      name: 'Dưỡng Tay Phải (Nhóm Sáng S1..S8)',
      material: 'alu',
      materialLabel: 'Tấm Alu / Bìa cứng 2mm',
      quantity: 1,
      lengthCm: blankLengthCm,
      widthCm: blankWidthCm,
      markingInstructions: [
        `Kích thước bao ngoài dưỡng: ${blankLengthCm} × ${blankWidthCm} cm.`,
        `Cạnh sống OA = ${safeR.toFixed(1)} cm.`,
        `Chân ke OH = ${OH.toFixed(2)} cm, độ giạt ngang HE = ${HE.toFixed(2)} cm.`,
        `Cạnh eo OE = ${safeRInner.toFixed(1)} cm, cạnh vát AE = ${AE.toFixed(2)} cm.`,
        'Khắc chữ nổi "MẶT A - DƯỠNG S (PHẢI)" để tránh thợ lật úp làm ngược tay đá.',
      ],
      edgeFinishingNotes: 'Cắt gọt mép dưỡng phẳng bằng dao trổ hoặc máy phay alu, mài phẳng ba cạnh.',
      polygon2D: localTriangleLight,
    },
    {
      id: 'HV02_JIG_LEFT_T',
      name: 'Dưỡng Tay Trái (Nhóm Tối T1..T8)',
      material: 'alu',
      materialLabel: 'Tấm Alu / Bìa cứng 2mm',
      quantity: 1,
      lengthCm: blankLengthCm,
      widthCm: blankWidthCm,
      markingInstructions: [
        `Kích thước bao ngoài dưỡng: ${blankLengthCm} × ${blankWidthCm} cm.`,
        'Tạo bằng cách lật đối xứng gương dưỡng S qua trục OA.',
        `Cạnh sống OA = ${safeR.toFixed(1)} cm, cạnh eo OE = ${safeRInner.toFixed(1)} cm, cạnh vát AE = ${AE.toFixed(2)} cm.`,
        'Khắc chữ nổi "MẶT A - DƯỠNG T (TRÁI)" để giữ đúng mặt bóng đá khi vạch mực.',
      ],
      edgeFinishingNotes: 'Đảm bảo cạnh sống OA thẳng tuyệt đối để khi ghép đôi hai viên không bị hở khe giữa.',
      polygon2D: localTriangleDark,
    },
    {
      id: 'HV02_JIG_FULL_STAR',
      name: 'Dưỡng Định Vị Khép Vòng Toàn Bông (In 1:1 hoặc vạch mực nền)',
      material: 'paper_1_to_1',
      materialLabel: 'Bản vẽ in bạt / vạch mực trực tiếp sàn công trình',
      quantity: 1,
      lengthCm: safeR * 2,
      widthCm: safeR * 2,
      markingInstructions: [
        `Đường kính phủ bì: ${(safeR * 2).toFixed(1)} cm.`,
        'Vạch 8 trục đỉnh 45° và 8 tia eo 22.5° để làm dưỡng kiểm tra ráp thử trước khi dán keo.',
      ],
    },
  ];

  // 7. PHẦN ĐÁ THỪA (PHẦN BỎ KHI CẮT)
  const wasteRegions: WasteRegion[] = [
    {
      id: 'HV02_WASTE_CORNER',
      name: 'Phần đá thừa tam giác góc phôi',
      areaCm2: round2(wasteAreaCm2 * 16),
      description: `Mỗi viên cắt từ phôi chữ nhật ${blankLengthCm}×${blankWidthCm} cm để lại góc thừa diện tích ${wasteAreaCm2.toFixed(1)} cm². Tổng 16 viên hao phí ${(wasteAreaCm2 * 16 / 10000).toFixed(3)} m².`,
    },
  ];

  return {
    isValid,
    validation: {
      isValid,
      errors,
      warnings,
    },
    metrics,
    stepsMethodA,
    stepsMethodB,
    pieces,
    templates,
    wasteRegions,
    canExportConfirmedCutSheet,
    nominalOnlyReason,
    coordinateTable,
    crossChecks,
    fullStarPolygons: {
      lightTriangles: lightPolys,
      darkTriangles: darkPolys,
    },
  };
}

function round2(num: number): number {
  return Math.round(num * 100) / 100;
}
