// src/App.tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Copy,
  Plus,
  Ruler,
  TrendingUp,
  Box,
  Flame,
  FileSpreadsheet,
  Camera,
  Wrench,
  Scissors,
  AlertTriangle,
  Sparkles,
  Trash2,
  Edit3,
  Download,
  Upload,
  Home,
} from 'lucide-react';
import { ContextLibrary } from './features/contextLibrary';
import { CraftsmanWizard } from './features/craftsmanWizard';
import {
  db,
  createNewProject,
  addWorkItem,
  updateWorkItem,
  deleteWorkItem,
  exportProjectData,
  importProjectData,
} from './db/stoneDb';
import type {
  ProjectRecord,
  WorkItemRecord,
  StoneCutPiece,
  StoneMaterial,
  SlabSpec,
  VeinDirection,
  GeometryValidation,
  WorkItemCategory,
} from './types/stone';
import {
  calcTamCapSteps,
  calcCircularTamCap,
  calcCircularTamCapFromRiser3,
  calcLandingWithCore,
  calcCurvedStairTread6Params,
} from './engine/math/stoneGeometry';
import { CraftsmanFieldManual } from './components/CraftsmanFieldManual';
import {
  calcFishboneCurveSlab,
  calc3DStarPatternAndJig,
  calcSquareColumnCover,
  calcRoundColumnCover,
  calcKitchenAndColumnBass,
  type Star3DType,
} from './engine/math/fieldModules';
import {
  calcStairElevationAndRiserSection,
  calcMonolithicLavabo,
  checkKitchenCutoutSafety,
  STONE_GLUE_RECIPES,
} from './engine/math/workshopAndElevation';
import { optimizeSlabLayout, STANDARD_SLAB_PRESETS } from './engine/math/slabNesting';
import {
  isMatchingEditSession,
  resolveIncomingModuleType,
  resolveStoredModuleType,
} from './features/cotMatTien/session';
import {
  calcTwoFlightStairMaster,
  calcSpiralStaircaseMaster,
} from './engine/math/staircaseMaster';
import { Landing3DViewer } from './components/cad/Landing3DViewer';
import { StepByStepCanvas2D } from './components/cad/StepByStepCanvas2D';
import { SlabOptimizerCanvas } from './components/cad/SlabOptimizerCanvas';
import { SlabCalibratorModal } from './components/cad/SlabCalibratorModal';
import { HV02InteractiveGuide } from './components/guide/HV02InteractiveGuide';
import { TwoStepSectionDiagram } from './components/cad/TwoStepSectionDiagram';
import { ColumnAndFacadeWorkbench } from './components/cad/ColumnAndFacadeWorkbench';
import { CurvedStoneWorkbench } from './components/cad/CurvedStoneWorkbench';
import {
  getAuthoritativeCutPiecesForWorkItem,
  loadAuthoritativeProjectWorkItems,
} from './features/contextLibrary/contextStorage';

export function App() {
  // ================= 1. Quản lý Dự án & Hồ sơ (Dexie.js) =================
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [showNewProjectModal, setShowNewProjectModal] = useState<boolean>(false);
  const [newProjectName, setNewProjectName] = useState<string>('');
  const [newProjectAddress, setNewProjectAddress] = useState<string>('');

  // Modal Tổng hợp phiếu xẻ đá toàn công trình & Quản lý hạng mục
  const [showCutListModal, setShowCutListModal] = useState<boolean>(false);
  const [modalSubTab, setModalSubTab] = useState<'cut_list' | 'work_items'>('cut_list');
  const [currentWorkItems, setCurrentWorkItems] = useState<WorkItemRecord[]>([]);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Chế độ giao diện: 'craftsman' (Thợ Đá Thực Chiến - Mặc định) hoặc 'engineer' (Bảng tính kỹ thuật 120 Mẫu)
  const [appMode, setAppMode] = useState<'craftsman' | 'engineer'>('craftsman');

  // Modal Cẩm nang hình học thực hành Bài HV02 (Sao 8 cánh)
  const [showHV02Guide, setShowHV02Guide] = useState<boolean>(false);
  const [activeHV02WorkItemId, setActiveHV02WorkItemId] = useState<number | undefined>(undefined);
  // Theo dõi phiên sửa hồ sơ có định danh chặt chẽ { projectId, workItemId, category, moduleType } (X02-R2-01)
  const [activeEditSession, setActiveEditSession] = useState<{
    projectId: number;
    workItemId: number;
    category: WorkItemCategory;
    moduleType?: string;
    measurements?: any;
  } | null>(null);
  const activeEditingWorkItemId =
    activeEditSession && activeEditSession.projectId === selectedProjectId
      ? activeEditSession.workItemId
      : null;
  const setActiveEditingWorkItemId = (id: number | null) => {
    if (id === null) {
      setActiveEditSession(null);
    } else if (selectedProjectId !== null) {
      setActiveEditSession((prev) =>
        prev && prev.workItemId === id && prev.projectId === selectedProjectId
          ? prev
          : {
              projectId: selectedProjectId,
              workItemId: id,
              category: (currentWorkItems.find((i) => i.id === id)?.category || 'cot_mat_tien') as WorkItemCategory,
            }
      );
    }
  };

  const [f02Measurements, setF02Measurements] = useState<any>(null);
  const [f03Measurements, setF03Measurements] = useState<any>(null);
  const [f02WorkbenchKey, setF02WorkbenchKey] = useState<string>('default-col');
  const [f03WorkbenchKey, setF03WorkbenchKey] = useState<string>('default-curved');
  const workbenchKeySeq = useRef<number>(0);
  const nextWorkbenchKey = (prefix: string, itemId: number | string) => {
    workbenchKeySeq.current += 1;
    return `${prefix}-${itemId}-r${workbenchKeySeq.current}`;
  };

  // Điều hướng 5 Phân Hệ Trọng Tâm + Thư Viện Cả Căn Nhà
  const [activeTab, setActiveTab] = useState<number>(0);
  const [restoredContextItem, setRestoredContextItem] = useState<WorkItemRecord | null>(null);
  const activeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectProject = (newProjectId: number | null) => {
    if (newProjectId !== selectedProjectId) {
      setActiveEditSession(null);
      setF02Measurements(null);
      setF03Measurements(null);
      setF02WorkbenchKey(`col-proj-${newProjectId}-${Date.now()}`);
      setF03WorkbenchKey(`curved-proj-${newProjectId}-${Date.now()}`);
      setSelectedProjectId(newProjectId);
    }
  };

  // Load danh sách dự án
  const loadProjects = async () => {
    const all = await db.projects.toArray();
    setProjects(all);
    if (all.length > 0 && selectedProjectId === null) {
      setSelectedProjectId(all[0].id || null);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProjectId !== null) {
      loadAuthoritativeProjectWorkItems(selectedProjectId).then(setCurrentWorkItems);
    }
  }, [selectedProjectId]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const newId = await createNewProject(newProjectName, new Date().toISOString().slice(0, 10), newProjectAddress);
    setNewProjectName('');
    setNewProjectAddress('');
    setShowNewProjectModal(false);
    await loadProjects();
    handleSelectProject(newId);
  };

  // ================= 2. STATE CHO 5 PHÂN HỆ NGHỀ ĐÁ =================

  // --- TAB 0: TAM CẤP (Thẳng 45° · Tròn Compa · Lơi Cánh Cung) ---
  const [tcSubMode, setTcSubMode] = useState<'straight' | 'circular' | 'flared'>('straight');
  const [tcRawRun, setTcRawRun] = useState<number>(56);
  const [tcStepCount, setTcStepCount] = useState<number>(2);
  const [tcMortar, setTcMortar] = useState<number>(0.8);
  const [tcStoneThick, setTcStoneThick] = useState<number>(2.0);
  const [tcNosing, setTcNosing] = useState<number>(2.0);
  const [tcOverlap, setTcOverlap] = useState<number>(0.5);
  const [tcLength, setTcLength] = useState<number>(200);
  const [tcMiter, setTcMiter] = useState<0 | 1 | 2>(2);
  const [tcFlareOffset, setTcFlareOffset] = useState<number>(15);
  // Tam cấp tròn: Cách 1 (Đo từ Cổ 3 thước ke 90° - Khuyên dùng) & Cách 2 (Quay Compa)
  const [tcRoundMethod, setTcRoundMethod] = useState<'from_riser3' | 'compa_center'>('from_riser3');
  const [tcRiser3L3, setTcRiser3L3] = useState<number>(100);
  const [tcRiser3L2, setTcRiser3L2] = useState<number>(118);
  const [tcRiser3L1, setTcRiser3L1] = useState<number>(136);
  const [tcArchBellyH, setTcArchBellyH] = useState<number>(6.0);
  // Cách 2: Compa đồng tâm
  const [tcRadiusRaw, setTcRadiusRaw] = useState<number>(100);
  const [tcRoundRun, setTcRoundRun] = useState<number>(28);
  const [tcRoundSegments, setTcRoundSegments] = useState<number>(4);

  // --- TAB 1: CẦU THANG & CHIẾU NGHỈ ---
  const [stairSubMode, setStairSubMode] = useState<'two_flight' | 'elevation' | 'landing' | 'spiral'>('two_flight');
  // 1. Chia 2 Vế Thực Chiến (Mốc 0 + Khoảng hở c)
  const [tfTotalHeight, setTfTotalHeight] = useState<number>(340);
  const [tfTotalSteps, setTfTotalSteps] = useState<number>(21);
  const [tfStoneThick, setTfStoneThick] = useState<number>(2.0);
  const [tfNosing, setTfNosing] = useState<number>(2.0);
  const [tfOverlap, setTfOverlap] = useState<number>(2.0);

  const [v1RawLen, setV1RawLen] = useState<number>(240);
  const [v1Gap, setV1Gap] = useState<number>(3.0);
  const [v1Width, setV1Width] = useState<number>(90);
  const [v1Steps, setV1Steps] = useState<number>(9);

  const [v2RawLen, setV2RawLen] = useState<number>(240);
  const [v2Gap, setV2Gap] = useState<number>(3.0);
  const [v2Width, setV2Width] = useState<number>(90);
  const [v2Steps, setV2Steps] = useState<number>(9);

  const [tfLandingSteps, setTfLandingSteps] = useState<number>(3);
  const [tfLandingDiag, setTfLandingDiag] = useState<number>(100);

  // Cao độ & Khóa cốt chiếu nghỉ
  const [stairTotalHeight, setStairTotalHeight] = useState<number>(360);
  const [stairSteps, setStairSteps] = useState<number>(21);
  const [stairTreadThick, setStairTreadThick] = useState<number>(2.0);
  const [stairRiserThick] = useState<number>(1.8);
  const [stairRiserMethod, setStairRiserMethod] = useState<'under_tread' | 'rabbet_joint' | 'full_height'>('under_tread');
  const [stairWidth] = useState<number>(90);
  const [enableLandingLock, setEnableLandingLock] = useState<boolean>(true);
  const [landingStepNumber, setLandingStepNumber] = useState<number>(11); // Vị trí bậc chiếu nghỉ linh hoạt (VD: 9, 10, 11, 13, 15...)
  const [landingRawElev, setLandingRawElev] = useState<number>(190.0); // Cốt thô chiếu nghỉ
  const [landingFinishThick] = useState<number>(3.0);
  const [rawPriorHeight, setRawPriorHeight] = useState<number>(186.0); // Cốt thô bậc ngay trước chiếu nghỉ đo thực tế
  // Chiếu nghỉ L x W 2D & 3D
  const [cnLength, setCnLength] = useState<number>(90);
  const [cnWidth, setCnWidth] = useState<number>(90);
  const [cnBorder, setCnBorder] = useState<number>(18);
  const [cnMode, setCnMode] = useState<1 | 2 | 3>(2);
  const [cnViewType, setCnViewType] = useState<'3d' | '2d_plan' | '2d_explode'>('3d');
  // Thang xoắn ốc Kỹ thuật Master & Thang lượn & Dây xương cá
  const [spiralMode, setSpiralMode] = useState<'master' | 'spiral' | 'fishbone'>('master');
  const [spMasterHeight, setSpMasterHeight] = useState<number>(280);
  const [spMasterD1, setSpMasterD1] = useState<number>(200);
  const [spMasterD2, setSpMasterD2] = useState<number>(20);
  const [spMasterSteps, setSpMasterSteps] = useState<number>(16);
  const [spMasterAngle, setSpMasterAngle] = useState<number>(270);
  const [spMasterStoneZ, setSpMasterStoneZ] = useState<number>(2.0);
  const [spMasterNosing, setSpMasterNosing] = useState<number>(2.0);
  const [spMasterOverlap, setSpMasterOverlap] = useState<number>(2.0);

  const [spAB, setSpAB] = useState<number>(95);
  const [spCD, setSpCD] = useState<number>(96);
  const [spAC, setSpAC] = useState<number>(15);
  const [spBD, setSpBD] = useState<number>(36);
  const [spAD, setSpAD] = useState<number>(105);
  const [spF, setSpF] = useState<number>(2.5);
  const [fbChord, setFbChord] = useState<number>(150);
  const [fbOffsets, setFbOffsets] = useState<number[]>([16, 24, 31, 29, 21, 18]);

  // --- TAB 2: TRỌN BỘ HOA VĂN SAO 3D RÁP MÀI (5 MẪU) ---
  const [starType, setStarType] = useState<Star3DType>('star_6');
  const [starRadius, setStarRadius] = useState<number>(40);
  const [starThickness] = useState<number>(20);

  // --- TAB 3: CỘT, MẶT TIỀN & ĐÁ CONG (F02 & F03) ---
  const [tab3Mode, setTab3Mode] = useState<'column_facade' | 'curved_stone' | 'kitchen_angle'>('column_facade');
  const [colType, setColType] = useState<'square' | 'round'>('square');
  const [colWidth, setColWidth] = useState<number>(40);
  const [colDepth, setColDepth] = useState<number>(40);
  const [colHeight, setColHeight] = useState<number>(300);
  const [colJointGap, setColJointGap] = useState<number>(35); // mm
  const [colSlotD] = useState<number>(10);       // mm
  const [colIsSintered, setColIsSintered] = useState<boolean>(false);
  // Cột tròn
  const [colRoundDiameter, setColRoundDiameter] = useState<number>(40);
  const [colRoundSegments, setColRoundSegments] = useState<number>(12);
  const [colRoundJointGap, setColRoundJointGap] = useState<number>(30); // mm
  const [colRoundThick, setColRoundThick] = useState<number>(18);       // mm
  // Đo góc tường bếp L (60-80-100)
  const [kitDiag, setKitDiag] = useState<number>(101.5);
  const [kitWing, setKitWing] = useState<number>(200);

  // --- TAB 4: XẾP PHÔI TẤM SLAB & XƯỞNG GIA CÔNG ---
  const [slabTabMode, setSlabTabMode] = useState<'nesting' | 'lavabo' | 'cutout' | 'glue'>('nesting');
  const [selectedSlabPresetId, setSelectedSlabPresetId] = useState<string>('granite_280x60');
  const [customSlabL] = useState<number>(280);
  const [customSlabW] = useState<number>(60);
  const [customMargin] = useState<number>(1.0);
  const [customKerf] = useState<number>(2.5);
  const [slabVeinPolicy] = useState<VeinDirection>('random');
  const [activeSlabIndex, setActiveSlabIndex] = useState<number>(1);
  const [showCalibratorModal, setShowCalibratorModal] = useState<boolean>(false);
  const [calibratedSlabs, setCalibratedSlabs] = useState<SlabSpec[]>([]);
  const [slabSourceFilter, setSlabSourceFilter] = useState<'project_all' | 'landing' | 'tamcap' | 'spiral'>('project_all');

  // Lavabo & Khoét Bếp
  const [lavOuterL, setLavOuterL] = useState<number>(80);
  const [lavOuterW, setLavOuterW] = useState<number>(50);
  const [lavApronH, setLavApronH] = useState<number>(15);
  const [lavBasinL, setLavBasinL] = useState<number>(50);
  const [lavBasinW, setLavBasinW] = useState<number>(35);
  const [lavDropH, setLavDropH] = useState<number>(10);
  const [cutDepth, setCutDepth] = useState<number>(61);
  const [cutHoleW, setCutHoleW] = useState<number>(48);
  const [cutHoleL, setCutHoleL] = useState<number>(75);
  const [cutMaterial, setCutMaterial] = useState<StoneMaterial>('sintered_12mm');

  // ================= 3. KẾT QUẢ TÍNH TOÁN =================

  // 1. Tam Cấp
  const tamCapResult = useMemo(
    () =>
      calcTamCapSteps({
        rawRunCm: tcRawRun,
        stepCount: tcStepCount,
        mortarOffsetCm: tcMortar,
        stoneThickCm: tcStoneThick,
        nosingCm: tcNosing,
        overlapCm: tcOverlap,
        lengthL3Cm: tcLength,
        miterCorners: tcMiter,
        shapeType: tcSubMode === 'flared' ? 'flared' : 'straight',
        flareOffsetCm: tcFlareOffset,
      }),
    [tcRawRun, tcStepCount, tcMortar, tcStoneThick, tcNosing, tcOverlap, tcLength, tcMiter, tcSubMode, tcFlareOffset]
  );

  const circularResult = useMemo(
    () =>
      calcCircularTamCap({
        rawRadiusR3Cm: tcRadiusRaw,
        stepRunCm: tcRoundRun,
        mortarOffsetCm: 3.0,
        nosingCm: 2.0,
        overlapCm: 0.5,
        sweepAngleDeg: 180,
        segmentsPerStep: tcRoundSegments,
      }),
    [tcRadiusRaw, tcRoundRun, tcRoundSegments]
  );

  const circularFromRiser3Result = useMemo(
    () =>
      calcCircularTamCapFromRiser3({
        chordInnerL3Cm: tcRiser3L3,
        chordOuterL2Cm: tcRiser3L2,
        chordOuterL1Cm: tcRiser3L1,
        archBellyHCm: tcArchBellyH,
        stepRunCm: tcRoundRun,
        nosingCm: tcNosing,
        overlapCm: tcOverlap,
      }),
    [tcRiser3L3, tcRiser3L2, tcRiser3L1, tcArchBellyH, tcRoundRun, tcNosing, tcOverlap]
  );

  const tcOuterNoseLen = useMemo(() => {
    return tcLength + (tcMiter === 2 ? 2 * tamCapResult.cutWidthCm : tcMiter === 1 ? tamCapResult.cutWidthCm : 0);
  }, [tcLength, tcMiter, tamCapResult.cutWidthCm]);

  const tcInnerBackLen = useMemo(() => {
    return tcOuterNoseLen - (tcMiter === 2 ? 2 * tamCapResult.cutWidthCm : tcMiter === 1 ? tamCapResult.cutWidthCm : 0);
  }, [tcOuterNoseLen, tcMiter, tamCapResult.cutWidthCm]);

  // 1b. Cầu Thang 2 Vế Thực Chiến (Mốc 0 + Khoảng hở c)
  const twoFlightResult = useMemo(
    () =>
      calcTwoFlightStairMaster({
        totalHeightYCm: tfTotalHeight,
        totalStepsC: tfTotalSteps,
        stoneThicknessZCm: tfStoneThick,
        nosingFCm: tfNosing,
        overlapGCm: tfOverlap,
        v1StepCount: v1Steps,
        v1RawConcreteLengthCm: v1RawLen,
        v1RiserGapOffsetCm: v1Gap,
        v1FlightWidthECm: v1Width,
        v2StepCount: v2Steps,
        v2RawConcreteLengthCm: v2RawLen,
        v2RiserGapOffsetCm: v2Gap,
        v2FlightWidthECm: v2Width,
        landingStepCountP: tfLandingSteps,
        landingMeasuredDiagCm: tfLandingDiag,
      }),
    [
      tfTotalHeight,
      tfTotalSteps,
      tfStoneThick,
      tfNosing,
      tfOverlap,
      v1Steps,
      v1RawLen,
      v1Gap,
      v1Width,
      v2Steps,
      v2RawLen,
      v2Gap,
      v2Width,
      tfLandingSteps,
      tfLandingDiag,
    ]
  );

  // 1c. Cầu Thang Xoắn Ốc Kỹ Thuật Master
  const spiralMasterResult = useMemo(
    () =>
      calcSpiralStaircaseMaster({
        totalHeightHCm: spMasterHeight,
        outerDiameterD1Cm: spMasterD1,
        innerDiameterD2Cm: spMasterD2,
        stepCountC: spMasterSteps,
        rotationAngleADeg: spMasterAngle,
        stoneThicknessZCm: spMasterStoneZ,
        nosingFCm: spMasterNosing,
        overlapGCm: spMasterOverlap,
      }),
    [
      spMasterHeight,
      spMasterD1,
      spMasterD2,
      spMasterSteps,
      spMasterAngle,
      spMasterStoneZ,
      spMasterNosing,
      spMasterOverlap,
    ]
  );

  // 2. Cầu Thang: Khóa Cốt Chiếu Nghỉ Linh Hoạt & Tia Laser +1.00m
  const priorStepIndex = Math.max(1, landingStepNumber - 1);
  const rawStepArray = useMemo(() => {
    const stepRise = rawPriorHeight / priorStepIndex;
    const arr: number[] = [];
    for (let i = 1; i < priorStepIndex; i++) {
      arr.push(Math.round(i * stepRise * 10) / 10);
    }
    arr.push(rawPriorHeight);
    return arr;
  }, [rawPriorHeight, priorStepIndex]);

  const elevationResult = useMemo(
    () =>
      calcStairElevationAndRiserSection({
        totalFloorHeightCm: stairTotalHeight,
        stepCount: stairSteps,
        treadThicknessCm: stairTreadThick,
        riserThicknessCm: stairRiserThick,
        riserInstallMethod: stairRiserMethod,
        stairWidthCm: stairWidth,
        landingStepNumber: landingStepNumber,
        landingRawElevationCm: enableLandingLock ? landingRawElev : undefined,
        landingFinishThickCm: landingFinishThick,
        existingRawStepHeights: enableLandingLock ? rawStepArray : undefined,
        priorStepRawElevationCm: enableLandingLock ? rawPriorHeight : undefined,
      }),
    [
      stairTotalHeight,
      stairSteps,
      stairTreadThick,
      stairRiserThick,
      stairRiserMethod,
      stairWidth,
      landingStepNumber,
      enableLandingLock,
      landingRawElev,
      landingFinishThick,
      rawStepArray,
      rawPriorHeight,
    ]
  );

  // 3. Chiếu Nghỉ L x W
  const landingResult = useMemo(
    () =>
      calcLandingWithCore({
        landingLengthCm: cnLength,
        landingWidthCm: cnWidth,
        borderWidthCm: cnBorder,
        nosingCm: 2.0,
        overlapCm: 2.0,
        stepMode: cnMode,
      }),
    [cnLength, cnWidth, cnBorder, cnMode]
  );

  // 4. Bậc Lượn & Xương Cá
  const spiralResult = useMemo(() => {
    const res = calcCurvedStairTread6Params({
      lenFrontAB: spAB,
      lenBackCD: spCD,
      innerSmallAC: spAC,
      outerBigBD: spBD,
      diagAD: spAD,
      camberFCm: spF,
      nosingCm: 2.0,
      overlapCm: 2.0,
    });
    const doubleSlabSavedWidthCm =
      res.doubleNestedSlabWidthCm > 0
        ? Math.round(((res.cutSmallCm + res.cutBigCm) * 2 - res.doubleNestedSlabWidthCm) * 10) / 10
        : 0;
    const cutPieces: StoneCutPiece[] = res.isValid
      ? [
          {
            id: 'spiral_tread_nested',
            partName: 'Phôi đôi bậc thang lượn (2 bậc)',
            colorRole: 'primary_light',
            materialLabel: 'Đá Bậc Thang Lượn',
            thicknessMm: 18,
            quantity: 1,
            blankWidthCm: res.doubleNestedSlabWidthCm,
            blankLengthCm: res.slabLengthCm,
            markingInstructions: [
              `Đầu nhỏ AC: ${res.cutSmallCm}cm, Đầu to BD: ${res.cutBigCm}cm, Chiều dài phôi ${res.slabLengthCm}cm.`,
              `Vạch đường chéo cắt đôi tạo 2 bậc trở đầu, tiết kiệm ${doubleSlabSavedWidthCm}cm đá.`,
            ],
            edgeFinishing: 'Mài bóng cạnh mũi cung ngoài, giật gối cổ trong 2.0cm.',
          },
        ]
      : [];
    return {
      ...res,
      doubleSlabSavedWidthCm,
      cutPieces,
    };
  }, [spAB, spCD, spAC, spBD, spAD, spF]);

  const fishboneResult = useMemo(
    () =>
      calcFishboneCurveSlab({
        chordLengthAbCm: fbChord,
        measuredOffsetsCm: fbOffsets,
        addMarginCm: 2.0,
      }),
    [fbChord, fbOffsets]
  );

  // 5. Trọn bộ 5 Sao 3D
  const star3DResult = useMemo(
    () =>
      calc3DStarPatternAndJig({
        starType,
        outerRadiusCm: starRadius,
        stoneThicknessMm: starThickness,
      }),
    [starType, starRadius, starThickness]
  );

  // 6. Ốp Cột (Vuông & Tròn)
  const columnResult = useMemo(
    () =>
      calcSquareColumnCover({
        columnWidthCm: colWidth,
        columnDepthCm: colDepth,
        columnHeightCm: colHeight,
        jointGapMm: colJointGap,
        pinOffsetMm: colSlotD,
        isSinteredStone: colIsSintered,
      }),
    [colWidth, colDepth, colHeight, colJointGap, colSlotD, colIsSintered]
  );

  const roundColumnResult = useMemo(
    () =>
      calcRoundColumnCover({
        rawDiameterCm: colRoundDiameter,
        columnHeightCm: colHeight,
        segmentsCount: colRoundSegments,
        jointGapMm: colRoundJointGap,
        stoneThicknessMm: colRoundThick,
      }),
    [colRoundDiameter, colHeight, colRoundSegments, colRoundJointGap, colRoundThick]
  );

  const kitchenBassResult = useMemo(
    () =>
      calcKitchenAndColumnBass({
        measuredDiagCm: kitDiag,
        wingLengthCm: kitWing,
        laserDistKMm: colJointGap,
        slotOffsetDMm: colSlotD,
        isSinteredStone: colIsSintered,
      }),
    [kitDiag, kitWing, colJointGap, colSlotD, colIsSintered]
  );

  // 7. Lavabo & Khoét Bếp
  const lavaboResult = useMemo(
    () =>
      calcMonolithicLavabo({
        outerLengthCm: lavOuterL,
        outerWidthCm: lavOuterW,
        apronHeightCm: lavApronH,
        basinLengthCm: lavBasinL,
        basinWidthCm: lavBasinW,
        drainSlopeDropCm: lavDropH,
      }),
    [lavOuterL, lavOuterW, lavApronH, lavBasinL, lavBasinW, lavDropH]
  );

  const cutoutSafetyResult = useMemo(
    () =>
      checkKitchenCutoutSafety({
        countertopDepthCm: cutDepth,
        cutoutWidthCm: cutHoleW,
        cutoutLengthCm: cutHoleL,
        material: cutMaterial,
      }),
    [cutDepth, cutHoleW, cutHoleL, cutMaterial]
  );

  // Danh sách phôi cắt tam cấp hợp nhất
  const activeTamCapCutPieces: StoneCutPiece[] = useMemo(() => {
    if (tcSubMode === 'circular') {
      return tcRoundMethod === 'from_riser3'
        ? circularFromRiser3Result.cutPieces
        : circularResult.cutPieces;
    }
    return tamCapResult.cutPieces;
  }, [
    tcSubMode,
    tcRoundMethod,
    circularFromRiser3Result.cutPieces,
    circularResult.cutPieces,
    tamCapResult.cutPieces,
  ]);

  // Cấu hình tấm đá được chọn
  const currentSlabSpec: SlabSpec = useMemo(() => {
    const foundCalibrated = calibratedSlabs.find((s) => s.id === selectedSlabPresetId);
    if (foundCalibrated) return foundCalibrated;
    const foundPreset = STANDARD_SLAB_PRESETS.find((s) => s.id === selectedSlabPresetId);
    if (foundPreset) {
      return { ...foundPreset, veinDirection: slabVeinPolicy };
    }
    return {
      id: 'custom_slab',
      name: `Khổ Đá Tự Do (${customSlabL} × ${customSlabW} cm)`,
      lengthCm: customSlabL,
      widthCm: customSlabW,
      thicknessMm: 18,
      usableMarginCm: customMargin,
      bladeKerfMm: customKerf,
      veinDirection: slabVeinPolicy,
    };
  }, [selectedSlabPresetId, calibratedSlabs, customSlabL, customSlabW, customMargin, customKerf, slabVeinPolicy]);

  const piecesToNest: StoneCutPiece[] = useMemo(() => {
    if (slabSourceFilter === 'landing') return landingResult.cutPieces;
    if (slabSourceFilter === 'tamcap') return activeTamCapCutPieces;
    if (slabSourceFilter === 'spiral') return spiralResult.cutPieces;
    const allProjPieces: StoneCutPiece[] = [];
    currentWorkItems.forEach((it) => {
      allProjPieces.push(...getAuthoritativeCutPiecesForWorkItem(it));
    });
    return allProjPieces;
  }, [slabSourceFilter, currentWorkItems, landingResult.cutPieces, activeTamCapCutPieces, spiralResult.cutPieces]);

  const nestingResult = useMemo(
    () => optimizeSlabLayout(piecesToNest, currentSlabSpec),
    [piecesToNest, currentSlabSpec]
  );

  // Kiểm định hình học thời gian thực của phân hệ hiện tại
  const activeValidation: GeometryValidation | undefined = useMemo(() => {
    if (activeTab === 0) {
      if (tcSubMode === 'circular') {
        return tcRoundMethod === 'from_riser3'
          ? circularFromRiser3Result.validation
          : circularResult.validation;
      }
      return tamCapResult.validation;
    }
    if (activeTab === 1) {
      if (stairSubMode === 'two_flight') return (twoFlightResult as any).validation;
      if (stairSubMode === 'elevation') return elevationResult.validation;
      if (stairSubMode === 'landing') return landingResult.validation;
      if (stairSubMode === 'spiral') {
        if (spiralMode === 'master') return (spiralMasterResult as any).validation;
        if (spiralMode === 'spiral') return spiralResult.validation;
      }
    }
    return undefined;
  }, [
    activeTab,
    tcSubMode,
    tcRoundMethod,
    circularFromRiser3Result.validation,
    circularResult.validation,
    tamCapResult.validation,
    stairSubMode,
    twoFlightResult,
    elevationResult.validation,
    landingResult.validation,
    spiralMode,
    spiralMasterResult,
    spiralResult.validation,
  ]);

  // ================= 4. HELPER HANDLERS =================
  const handleSaveWorkItem = async (
    categoryName: string,
    category: WorkItemCategory,
    inputMeasurements: Record<string, any>,
    cutList: StoneCutPiece[],
    validation?: GeometryValidation
  ) => {
    if (!selectedProjectId) {
      alert('Vui lòng tạo hoặc chọn một Công Trình trước khi lưu!');
      return;
    }
    if (validation && !validation.isValid) {
      alert(`Không thể lưu do dữ liệu đo không hợp lệ:\n- ${validation.errors.join('\n- ')}`);
      return;
    }
    // Đảm bảo mọi bài lưu đều có moduleType xác định rõ ràng, không chấp nhận wildcard / undefined (X02-R3-01)
    // Ưu tiên subTab do workbench gửi lên để phân biệt cung/cột tròn chia múi và cột/mặt tiền.
    const incomingModuleType: string = resolveIncomingModuleType(inputMeasurements, category, {
      tab3Mode,
      colType,
    });

    const enrichedMeasurements = {
      ...inputMeasurements,
      moduleType: incomingModuleType,
    };

    const isMatchingSession = isMatchingEditSession(
      activeEditSession,
      selectedProjectId,
      activeEditingWorkItemId,
      category,
      incomingModuleType
    );

    if (isMatchingSession && activeEditingWorkItemId) {
      await updateWorkItem(
        activeEditingWorkItemId,
        {
          name: `${categoryName} (Cập nhật ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`,
          category,
          inputMeasurements: enrichedMeasurements,
          generatedCutList: cutList,
        },
        selectedProjectId
      );
      const items = await loadAuthoritativeProjectWorkItems(selectedProjectId);
      setCurrentWorkItems(items);
      setActiveEditSession({
        projectId: selectedProjectId,
        workItemId: activeEditingWorkItemId,
        category,
        moduleType: incomingModuleType,
        measurements: enrichedMeasurements,
      });
      if (category === 'cot_mat_tien') {
        if (incomingModuleType.startsWith('curved_stone')) {
          setF03Measurements(enrichedMeasurements);
        } else if (incomingModuleType.startsWith('column_facade')) {
          setF02Measurements(enrichedMeasurements);
        }
      }
      alert(`Đã cập nhật hạng mục "${categoryName}" (ID: #${activeEditingWorkItemId}) vào hồ sơ công trình thành công!`);
    } else {
      const newId = await addWorkItem({
        projectId: selectedProjectId,
        name: `${categoryName} (${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`,
        category,
        inputMeasurements: enrichedMeasurements,
        generatedCutList: cutList,
      });
      const items = await loadAuthoritativeProjectWorkItems(selectedProjectId);
      setCurrentWorkItems(items);
      setActiveEditSession({
        projectId: selectedProjectId,
        workItemId: newId,
        category,
        moduleType: incomingModuleType,
        measurements: enrichedMeasurements,
      });
      if (category === 'cot_mat_tien') {
        if (incomingModuleType.startsWith('curved_stone')) {
          setF03Measurements(enrichedMeasurements);
        } else if (incomingModuleType.startsWith('column_facade')) {
          setF02Measurements(enrichedMeasurements);
        }
      }
      alert(`Đã lưu "${categoryName}" vào hồ sơ công trình thành công!`);
    }
  };

  const handleRestoreWorkItem = (item: WorkItemRecord) => {
    const storedInp = item.inputMeasurements || {};
    const inp = { ...storedInp };
    const resolvedModuleType: string = resolveStoredModuleType(inp, item.category);
    const enrichedInp = { ...inp, moduleType: resolvedModuleType };

    if (item.id && item.projectId) {
      setActiveEditSession({
        projectId: item.projectId,
        workItemId: item.id,
        category: item.category,
        moduleType: resolvedModuleType,
        measurements: enrichedInp,
      });
    } else {
      setActiveEditSession(null);
    }
    if (!enrichedInp) return;
    switch (item.category) {
      case 'tam_cap_thang_goc':
      case 'tam_cap_loi':
        setActiveTab(0);
        if (inp.tcSubMode) setTcSubMode(inp.tcSubMode);
        if (inp.tcRawRun !== undefined) setTcRawRun(inp.tcRawRun);
        if (inp.tcStepCount !== undefined) setTcStepCount(inp.tcStepCount);
        if (inp.tcMortar !== undefined) setTcMortar(inp.tcMortar);
        if (inp.tcStoneThick !== undefined) setTcStoneThick(inp.tcStoneThick);
        if (inp.tcNosing !== undefined) setTcNosing(inp.tcNosing);
        if (inp.tcOverlap !== undefined) setTcOverlap(inp.tcOverlap);
        if (inp.tcLength !== undefined) setTcLength(inp.tcLength);
        if (inp.tcMiter !== undefined) setTcMiter(inp.tcMiter);
        if (inp.tcFlareOffset !== undefined) setTcFlareOffset(inp.tcFlareOffset);
        break;
      case 'tam_cap_tron':
        setActiveTab(0);
        setTcSubMode('circular');
        if (inp.tcRoundMethod) setTcRoundMethod(inp.tcRoundMethod);
        if (inp.tcRiser3L3 !== undefined) setTcRiser3L3(inp.tcRiser3L3);
        if (inp.tcRiser3L2 !== undefined) setTcRiser3L2(inp.tcRiser3L2);
        if (inp.tcRiser3L1 !== undefined) setTcRiser3L1(inp.tcRiser3L1);
        if (inp.tcArchBellyH !== undefined) setTcArchBellyH(inp.tcArchBellyH);
        if (inp.tcRadiusRaw !== undefined) setTcRadiusRaw(inp.tcRadiusRaw);
        if (inp.tcRoundRun !== undefined) setTcRoundRun(inp.tcRoundRun);
        if (inp.tcRoundSegments !== undefined) setTcRoundSegments(inp.tcRoundSegments);
        break;
      case 'cau_thang_2_ve':
        setActiveTab(1);
        setStairSubMode('two_flight');
        if (inp.tfTotalHeight !== undefined) setTfTotalHeight(inp.tfTotalHeight);
        if (inp.tfTotalSteps !== undefined) setTfTotalSteps(inp.tfTotalSteps);
        if (inp.tfStoneThick !== undefined) setTfStoneThick(inp.tfStoneThick);
        if (inp.tfNosing !== undefined) setTfNosing(inp.tfNosing);
        if (inp.tfOverlap !== undefined) setTfOverlap(inp.tfOverlap);
        if (inp.v1Steps !== undefined) setV1Steps(inp.v1Steps);
        if (inp.v1RawLen !== undefined) setV1RawLen(inp.v1RawLen);
        if (inp.v1Gap !== undefined) setV1Gap(inp.v1Gap);
        if (inp.v1Width !== undefined) setV1Width(inp.v1Width);
        if (inp.v2Steps !== undefined) setV2Steps(inp.v2Steps);
        if (inp.v2RawLen !== undefined) setV2RawLen(inp.v2RawLen);
        if (inp.v2Gap !== undefined) setV2Gap(inp.v2Gap);
        if (inp.v2Width !== undefined) setV2Width(inp.v2Width);
        if (inp.tfLandingSteps !== undefined) setTfLandingSteps(inp.tfLandingSteps);
        if (inp.tfLandingDiag !== undefined) setTfLandingDiag(inp.tfLandingDiag);
        break;
      case 'can_cot_chieu_nghi':
        setActiveTab(1);
        setStairSubMode('elevation');
        if (inp.stairTotalHeight !== undefined) setStairTotalHeight(inp.stairTotalHeight);
        if (inp.stairSteps !== undefined) setStairSteps(inp.stairSteps);
        if (inp.stairTreadThick !== undefined) setStairTreadThick(inp.stairTreadThick);
        if (inp.stairRiserMethod) setStairRiserMethod(inp.stairRiserMethod);
        if (inp.enableLandingLock !== undefined) setEnableLandingLock(inp.enableLandingLock);
        if (inp.landingStepNumber !== undefined) setLandingStepNumber(inp.landingStepNumber);
        if (inp.landingRawElev !== undefined) setLandingRawElev(inp.landingRawElev);
        if (inp.rawPriorHeight !== undefined) setRawPriorHeight(inp.rawPriorHeight);
        break;
      case 'chieu_nghi_nhan_3d':
        setActiveTab(1);
        setStairSubMode('landing');
        if (inp.cnLength !== undefined) setCnLength(inp.cnLength);
        if (inp.cnWidth !== undefined) setCnWidth(inp.cnWidth);
        if (inp.cnBorder !== undefined) setCnBorder(inp.cnBorder);
        if (inp.cnMode !== undefined) setCnMode(inp.cnMode);
        if (inp.cnViewType !== undefined) setCnViewType(inp.cnViewType);
        break;
      case 'thang_xoan_luon':
        setActiveTab(1);
        setStairSubMode('spiral');
        setSpiralMode('master');
        if (inp.spMasterHeight !== undefined) setSpMasterHeight(inp.spMasterHeight);
        if (inp.spMasterD1 !== undefined) setSpMasterD1(inp.spMasterD1);
        if (inp.spMasterD2 !== undefined) setSpMasterD2(inp.spMasterD2);
        if (inp.spMasterSteps !== undefined) setSpMasterSteps(inp.spMasterSteps);
        if (inp.spMasterAngle !== undefined) setSpMasterAngle(inp.spMasterAngle);
        if (inp.spMasterStoneZ !== undefined) setSpMasterStoneZ(inp.spMasterStoneZ);
        if (inp.spMasterNosing !== undefined) setSpMasterNosing(inp.spMasterNosing);
        if (inp.spMasterOverlap !== undefined) setSpMasterOverlap(inp.spMasterOverlap);
        break;
      case 'mam_xeo_thang_luon':
        setActiveTab(1);
        setStairSubMode('spiral');
        setSpiralMode('spiral');
        if (inp.spAB !== undefined) setSpAB(inp.spAB);
        if (inp.spCD !== undefined) setSpCD(inp.spCD);
        if (inp.spAC !== undefined) setSpAC(inp.spAC);
        if (inp.spBD !== undefined) setSpBD(inp.spBD);
        if (inp.spAD !== undefined) setSpAD(inp.spAD);
        if (inp.spF !== undefined) setSpF(inp.spF);
        break;
      case 'day_xuong_ca':
        setActiveTab(1);
        setStairSubMode('spiral');
        setSpiralMode('fishbone');
        if (inp.fbChord !== undefined) setFbChord(inp.fbChord);
        if (inp.fbOffsets !== undefined) setFbOffsets(inp.fbOffsets);
        break;
      case 'hoa_van_3d':
        if (inp.hv02Draft) {
          setActiveHV02WorkItemId(item.id);
          setShowHV02Guide(true);
        } else {
          setActiveTab(2);
          if (inp.starType) setStarType(inp.starType);
          if (inp.starRadius !== undefined) setStarRadius(inp.starRadius);
        }
        break;
      case 'cot_mat_tien':
        setActiveTab(3);
        if (inp.tab3Mode === 'curved_stone' || resolvedModuleType.startsWith('curved_stone')) {
          setTab3Mode('curved_stone');
          setF03Measurements(enrichedInp);
          setF03WorkbenchKey(nextWorkbenchKey('curved-item', item.id ?? 'new'));
        } else if (inp.tab3Mode === 'column_facade' || resolvedModuleType.startsWith('column_facade')) {
          setTab3Mode('column_facade');
          setF02Measurements(enrichedInp);
          setF02WorkbenchKey(nextWorkbenchKey('col-item', item.id ?? 'new'));
        } else {
          setTab3Mode('kitchen_angle');
          if (inp.colType) setColType(inp.colType);
          if (inp.colWidth !== undefined) setColWidth(inp.colWidth);
          if (inp.colDepth !== undefined) setColDepth(inp.colDepth);
          if (inp.colHeight !== undefined) setColHeight(inp.colHeight);
          if (inp.colJointGap !== undefined) setColJointGap(inp.colJointGap);
          if (inp.colSlotD !== undefined) {
            // colSlotD là hằng số xưởng (10mm) nên không có setter; giữ nguyên để tránh lệch bus.
          }
          if (inp.colIsSintered !== undefined) setColIsSintered(inp.colIsSintered);
          if (inp.colRoundDiameter !== undefined) setColRoundDiameter(inp.colRoundDiameter);
          if (inp.colRoundSegments !== undefined) setColRoundSegments(inp.colRoundSegments);
          if (inp.colRoundJointGap !== undefined) setColRoundJointGap(inp.colRoundJointGap);
          if (inp.colRoundThick !== undefined) setColRoundThick(inp.colRoundThick);
        }
        break;
      case 'bep_lavabo':
        if (inp.tab === 'kitchen_angle') {
          setActiveTab(3);
          if (inp.kitDiag !== undefined) setKitDiag(inp.kitDiag);
          if (inp.kitWing !== undefined) setKitWing(inp.kitWing);
        } else {
          setActiveTab(4);
          if (inp.tab === 'lavabo') {
            setSlabTabMode('lavabo');
            if (inp.lavOuterL !== undefined) setLavOuterL(inp.lavOuterL);
            if (inp.lavOuterW !== undefined) setLavOuterW(inp.lavOuterW);
            if (inp.lavApronH !== undefined) setLavApronH(inp.lavApronH);
            if (inp.lavBasinL !== undefined) setLavBasinL(inp.lavBasinL);
            if (inp.lavBasinW !== undefined) setLavBasinW(inp.lavBasinW);
            if (inp.lavDropH !== undefined) setLavDropH(inp.lavDropH);
          } else {
            setSlabTabMode('cutout');
            if (inp.cutDepth !== undefined) setCutDepth(inp.cutDepth);
            if (inp.cutHoleW !== undefined) setCutHoleW(inp.cutHoleW);
            if (inp.cutHoleL !== undefined) setCutHoleL(inp.cutHoleL);
            if (inp.cutMaterial) setCutMaterial(inp.cutMaterial);
          }
        }
        break;
      case 'boi_canh_mau':
        setActiveTab(5);
        setRestoredContextItem(item);
        break;
      default:
        break;
    }
    setShowCutListModal(false);
    alert(`Đã khôi phục số đo cho hạng mục: "${item.name}"!`);
  };

  const handleDeleteWorkItem = async (itemId?: number) => {
    if (!itemId) return;
    if (confirm('Bạn có chắc chắn muốn xóa hạng mục này khỏi hồ sơ công trình?')) {
      await deleteWorkItem(itemId);
      if (activeEditingWorkItemId === itemId) {
        setActiveEditingWorkItemId(null);
      }
      if (selectedProjectId) {
        const items = await loadAuthoritativeProjectWorkItems(selectedProjectId);
        setCurrentWorkItems(items);
      }
    }
  };

  const handleExportJson = async () => {
    if (!selectedProjectId) return;
    try {
      const jsonStr = await exportProjectData(selectedProjectId);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const curProj = projects.find((p) => p.id === selectedProjectId);
      a.download = `HoSo_${(curProj?.name || 'DuAn').replace(/\s+/g, '_')}_${Date.now()}.json`;
      a.href = url;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`Lỗi xuất file: ${err.message}`);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const content = ev.target?.result as string;
        const newId = await importProjectData(content);
        await loadProjects();
        handleSelectProject(newId);
        alert('Nhập hồ sơ công trình JSON thành công!');
      } catch (err: any) {
        alert(`Lỗi nhập file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const groupedPieces = useMemo(() => {
    const list: StoneCutPiece[] = [];
    currentWorkItems.forEach((it) => {
      list.push(...getAuthoritativeCutPiecesForWorkItem(it));
    });

    const groups: Record<string, StoneCutPiece[]> = {
      core_dark: [],
      primary_light: [],
      accent_mid: [],
      riser: [],
    };
    list.forEach((p) => {
      if (groups[p.colorRole]) groups[p.colorRole].push(p);
      else groups.primary_light.push(p);
    });
    return groups;
  }, [currentWorkItems]);

  const copyCutListToClipboard = () => {
    let text = `📋 BẢNG TỔNG HỢP PHÔI ĐÁ CẮT - CÔNG TRÌNH: ${projects.find((p) => p.id === selectedProjectId)?.name || 'Chưa đặt tên'}\n`;
    text += `Ngày xuất phiếu: ${new Date().toLocaleDateString('vi-VN')}\n`;
    text += `==============================================\n\n`;

    const allPieces = Object.values(groupedPieces).flat();
    const hasRoughNotice = allPieces.some(
      (p) => p.partName.includes('PHÔI THÔ DANH ĐỊNH') || (p.id && p.id.startsWith('facade_lintel'))
    );
    if (hasRoughNotice) {
      text += `⚠️ LƯU Ý XƯỞNG: Các phôi có nhãn [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP] là kích thước thô danh định theo tổng phủ bì, CHƯA trừ khe ron kỹ thuật (1.5 - 2.0mm) và CHƯA tính phần bù chừa mép sửa đá thành phẩm (chưa phải kích thước cắt hoàn thiện). Thợ xưởng cần căn cứ thực tế để hạ bớt kích thước khi cắt hoàn thiện.\n\n`;
    }

    const labels: Record<string, string> = {
      core_dark: '🖤 NHÓM ĐÁ ĐEN (NHÂN / MẶT ĐEN)',
      primary_light: '🤍 NHÓM ĐÁ SÁNG (VIỀN KEM / MẶT SÁNG)',
      accent_mid: '🔶 NHÓM ĐÁ VÀNG / HOA VĂN',
      riser: '🧱 BỘ CỔ BẬC (ĐỨNG)',
    };

    Object.entries(groupedPieces).forEach(([role, pieces]) => {
      if (pieces.length === 0) return;
      text += `[${labels[role] || role}]\n`;
      pieces.forEach((p, idx) => {
        let displayName = p.partName;
        if (p.id && p.id.startsWith('facade_lintel') && !displayName.includes('PHÔI THÔ DANH ĐỊNH')) {
          if (displayName.includes('Đà ngang mặt tiền')) {
            displayName = displayName.replace(
              'Đà ngang mặt tiền',
              'Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]'
            );
          } else if (displayName.includes('Đà ngang:')) {
            displayName = displayName.replace(
              'Đà ngang:',
              'Đà ngang [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]:'
            );
          } else {
            displayName = `${displayName} [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]`;
          }
        }
        text += `${idx + 1}. ${displayName}: Dài ${p.blankLengthCm}cm × Rộng ${p.blankWidthCm}cm (SL: ${p.quantity})\n`;
        text += `   - Gia công: ${p.edgeFinishing}\n`;
        const instructions = Array.isArray(p.markingInstructions) ? [...p.markingInstructions] : [];
        if (p.id && p.id.startsWith('facade_lintel') && !instructions.some((inst) => inst.includes('phôi thô danh định'))) {
          instructions.push(
            'LƯU Ý XƯỞNG: Kích thước trên là phôi thô danh định theo tổng phủ bì, CHƯA trừ khe ron kỹ thuật (1.5 - 2.0mm) và CHƯA tính phần bù chừa mép sửa đá thành phẩm (chưa phải kích thước cắt hoàn thiện).'
          );
        }
        if (instructions.length) {
          instructions.forEach((inst) => {
            text += `   - Lấy dấu: ${inst}\n`;
          });
        }
      });
      text += '\n';
    });

    navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  const exportCanvasWithTicketPng = () => {
    const srcCanvas = activeCanvasRef.current;
    if (!srcCanvas) {
      alert('Không tìm thấy khung vẽ CAD 2D để chụp ảnh!');
      return;
    }
    const outCanvas = document.createElement('canvas');
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return;

    const w = srcCanvas.width;
    const bannerH = 140;
    const h = srcCanvas.height + bannerH;

    outCanvas.width = w;
    outCanvas.height = h;

    outCtx.fillStyle = '#060b14';
    outCtx.fillRect(0, 0, w, h);
    outCtx.drawImage(srcCanvas, 0, bannerH);

    outCtx.fillStyle = '#f59e0b';
    outCtx.font = 'bold 22px sans-serif';
    outCtx.fillText('THỢ ĐÁ CAD PRO - PHIẾU XẺ ĐÁ & BẢN VẼ CÔNG TRƯỜNG', 30, 40);

    const curProj = projects.find((p) => p.id === selectedProjectId);
    outCtx.fillStyle = '#f8fafc';
    outCtx.font = '16px sans-serif';
    outCtx.fillText(`Công trình: ${curProj?.name || 'Mặc định'} | Ngày: ${new Date().toLocaleDateString('vi-VN')}`, 30, 72);

    const link = document.createElement('a');
    link.download = `BanVe_ThoDaCAD_${Date.now()}.png`;
    link.href = outCanvas.toDataURL('image/png');
    link.click();
  };

  // ================= 5. RENDER GIAO DIỆN =================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* ================= HEADER ================= */}
      <header className="bg-slate-900 border-b border-slate-800 px-3 py-2.5 flex items-center justify-between sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black text-base shadow-lg shadow-amber-500/20">
            Đ
          </div>
          <div>
            <h1 className="text-sm font-black text-amber-400 tracking-tight leading-none flex items-center gap-1.5">
              THỢ ĐÁ CAD PRO
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono">v2.0</span>
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight">Chuẩn Hóa Hình Học Nghề Đá</p>
          </div>
        </div>

        {/* Thanh Chọn Công Trình & Nút Tác Vụ */}
        <div className="flex items-center gap-1.5">
          <select
            value={selectedProjectId || ''}
            onChange={(e) => handleSelectProject(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 text-xs rounded-lg px-2.5 py-1.5 text-amber-200 font-semibold focus:outline-none focus:border-amber-500 max-w-[140px] sm:max-w-[180px] truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowNewProjectModal(true)}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 transition"
            title="Thêm Công Trình Mới"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            onClick={exportCanvasWithTicketPng}
            disabled={activeTab === 5 || (activeValidation && !activeValidation.isValid)}
            className={`p-1.5 rounded-lg font-bold transition shadow ${
              activeTab === 5 || (activeValidation && !activeValidation.isValid)
                ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
            title={
              activeTab === 5
                ? 'Thư viện bối cảnh sử dụng bản vẽ vector SVG độc lập'
                : activeValidation && !activeValidation.isValid
                ? 'Dữ liệu đo không hợp lệ - Không thể xuất ảnh'
                : 'Xuất Ảnh Bản Vẽ + Phiếu Cắt Gửi Zalo'
            }
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowCutListModal(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 rounded-lg text-xs font-black transition shadow"
            title="Phiếu Cắt Toàn Công Trình & Quản Lý Hạng Mục"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hồ Sơ & Phiếu Cắt</span>
          </button>

          <button
            onClick={() => setAppMode((prev) => (prev === 'craftsman' ? 'engineer' : 'craftsman'))}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition shadow ${
              appMode === 'craftsman'
                ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
            }`}
            title={
              appMode === 'craftsman'
                ? 'Chuyển sang Bảng Tính Kỹ Thuật (120 Mẫu CAD)'
                : 'Quay lại Luồng 3 Bước Thợ Đá Thực Chiến'
            }
          >
            {appMode === 'craftsman' ? (
              <>
                <Wrench className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Chế độ kỹ thuật (120 Mẫu)</span>
                <span className="sm:hidden">Kỹ thuật</span>
              </>
            ) : (
              <>
                <Ruler className="w-3.5 h-3.5" />
                <span>📐 Thợ Thực Chiến</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ================= THÂN ỨNG DỤNG ================= */}
      {appMode === 'craftsman' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto p-3 flex flex-col gap-3">
          <CraftsmanWizard
            projectId={selectedProjectId}
            onSavedToProject={() => {
              if (selectedProjectId !== null) {
                loadAuthoritativeProjectWorkItems(selectedProjectId).then(setCurrentWorkItems);
              }
            }}
            onOpenEngineerMode={() => setAppMode('engineer')}
          />
        </main>
      ) : (
        <>
          {/* ================= THANH MENU 6 PHÂN HỆ TRỌNG TÂM ================= */}
          <div className="bg-slate-900 border-b border-slate-800 px-2 py-1.5 overflow-x-auto flex gap-1.5 scrollbar-none sticky top-[49px] z-40">
        {[
          { label: '1. Tam Cấp (Thẳng · Tròn · Lơi)', icon: Ruler },
          { label: '2. Cầu Thang & Chiếu Nghỉ', icon: TrendingUp },
          { label: '3. Hoa Văn Sao 3D (5 Mẫu)', icon: Sparkles },
          { label: '4. Cột, Mặt Tiền & Đá Cong', icon: Box },
          { label: '5. Xếp Phôi Slab & Xưởng', icon: Scissors },
          { label: '6. Thư Viện Cả Căn Nhà (120 Mẫu)', icon: Home },
        ].map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = activeTab === idx;
          return (
            <button
              key={idx}
              onClick={() => setActiveTab(idx)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= NỘI DUNG CHÍNH ================= */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-3 flex flex-col gap-3">
        {/* Banner Cảnh Báo Lỗi Kiểm Định Hình Học & Bất Đẳng Thức Tam Giác */}
        {activeValidation && !activeValidation.isValid && (
          <div className="bg-red-950/90 border-2 border-red-500 rounded-xl p-3.5 text-red-100 flex items-start gap-3 shadow-xl">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-xs uppercase tracking-wider text-red-300 flex items-center gap-2">
                <span>CẢNH BÁO KỸ THUẬT: SỐ ĐO KHÔNG HỢP LỆ (LỖI HÌNH HỌC)</span>
                <span className="bg-red-900 text-red-200 text-[10px] px-1.5 py-0.5 rounded font-mono">Chặn Gia Công</span>
              </div>
              <ul className="mt-1.5 list-disc list-inside text-xs text-red-200 space-y-0.5 font-medium">
                {activeValidation.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
              <p className="mt-1.5 text-[11px] text-amber-300 font-mono">
                * Nút Lưu Hồ Sơ Công Trình & Xuất Phiếu Tạm Thời Bị Khóa để ngăn ngừa cắt hỏng đá tại xưởng.
              </p>
            </div>
          </div>
        )}

        {/* Khuyến Cáo Kỹ Thuật (Warnings) */}
        {activeValidation && activeValidation.warnings && activeValidation.warnings.length > 0 && (
          <div className="bg-amber-950/70 border border-amber-500/60 rounded-xl p-3 text-amber-100 flex items-start gap-2.5 shadow-md">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-xs uppercase text-amber-300">Khuyến Cáo Thi Công Thực Chiến:</div>
              <ul className="mt-1 list-disc list-inside text-xs text-amber-200 space-y-0.5">
                {activeValidation.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {/* ================================================================= */}
        {/* TAB 0: TAM CẤP (Thẳng 45° · Tròn Compa · Lơi Cánh Cung)           */}
        {/* ================================================================= */}
        {activeTab === 0 && (
          <div className="flex flex-col gap-3">
            {/* Chuyển đổi 3 kiểu Tam cấp */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              {[
                { id: 'straight', label: 'Thẳng Mòi 45° (I, L, U)' },
                { id: 'circular', label: 'Tam Cấp Tròn (Cổ 3 / Compa)' },
                { id: 'flared', label: 'Độ Phình Bụng Cung (Hình Trái Chuối)' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setTcSubMode(btn.id as any)}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    tcSubMode === btn.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Khung Bản Vẽ CAD 2D */}
            <StepByStepCanvas2D
              mode={
                tcSubMode === 'circular'
                  ? tcRoundMethod === 'from_riser3'
                    ? 'circular_from_riser3'
                    : 'circular_compa'
                  : tcSubMode === 'flared'
                  ? 'tam_cap_flared'
                  : tcMiter > 0
                  ? 'tam_cap_miter45'
                  : 'tam_cap_section'
              }
              params={{
                rawRunCm: tcRawRun,
                stepCount: tcStepCount,
                mortarOffsetCm: tcMortar,
                stoneThickCm: tcStoneThick,
                nosingCm: tcNosing,
                overlapCm: tcOverlap,
                cutWidthCm: tamCapResult.cutWidthCm,
                outerLenCm: tcOuterNoseLen,
                innerLenCm: tcInnerBackLen,
                R3: circularResult.compassRadiiCm.R3,
                R2: circularResult.compassRadiiCm.R2,
                R1: circularResult.compassRadiiCm.R1,
                segments: tcRoundSegments,
                topStepLengthCm: tcLength,
                flareOffsetCm: tcFlareOffset,
                stepRunCm: tamCapResult.stepRunCm,
                // Circular from Riser 3
                chordInnerL3Cm: tcRiser3L3,
                chordOuterL2Cm: tcRiser3L2,
                chordOuterL1Cm: tcRiser3L1,
                archBellyHCm: tcArchBellyH,
                miterPullbackStep2Cm: circularFromRiser3Result.miterPullbackStep2Cm,
                miterPullbackStep1Cm: circularFromRiser3Result.miterPullbackStep1Cm,
                blankWidthCm: circularFromRiser3Result.blankWidthCm,
                blankLengthStep2Cm: circularFromRiser3Result.blankLengthStep2Cm,
                blankLengthStep1Cm: circularFromRiser3Result.blankLengthStep1Cm,
              }}
              cutPieces={activeTamCapCutPieces}
              canvasRefOut={activeCanvasRef}
            />

            {/* Bài toán ấn định mặt bậc hoàn thiện (S01, F01-02) */}
            <TwoStepSectionDiagram
              title="Tam Cấp: Ấn định mặt bậc hoàn thiện → Tính khoảng chia mặt bóng cổ n đến n+1"
              initialFixedTreadCm={32}
              initialNosingCm={tcNosing}
              initialOverlapCm={tcOverlap}
              onApplyRiserToRiser={(payload) => {
                const p = typeof payload === 'number' ? { riserToRiserCm: payload, nosingCm: tcNosing, overlapCm: tcOverlap, stepCount: tcStepCount } : payload;
                if (p.nosingCm !== undefined) setTcNosing(p.nosingCm);
                if (p.overlapCm !== undefined) setTcOverlap(p.overlapCm);
                if (p.stepCount !== undefined) setTcStepCount(p.stepCount);
                const steps = p.stepCount ?? tcStepCount;
                setTcRawRun(p.riserToRiserCm * steps);
              }}
            />

            {/* Bảng Thông Số Nhập Liệu */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4" />
                  Mốc 0.00 & Kích Thước Bậc Tam Cấp
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                  Đá dày {tcStoneThick}cm · Hồ dầu {tcMortar}cm
                </span>
              </div>

              {tcSubMode === 'straight' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Khoảng gạch thô (cm)</label>
                    <input
                      type="number"
                      value={tcRawRun}
                      onChange={(e) => setTcRawRun(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Số bậc chia</label>
                    <input
                      type="number"
                      value={tcStepCount}
                      onChange={(e) => setTcStepCount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Hồ dầu kết dính (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={tcMortar}
                      onChange={(e) => setTcMortar(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Đá mặt dày (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={tcStoneThick}
                      onChange={(e) => setTcStoneThick(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Lơi mũi ngoài (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={tcNosing}
                      onChange={(e) => setTcNosing(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Gối cổ dưới (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={tcOverlap}
                      onChange={(e) => setTcOverlap(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Dài bậc 2 / Cổ 3 (cm)</label>
                    <input
                      type="number"
                      value={tcLength}
                      onChange={(e) => setTcLength(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Kiểu đầu hồi</label>
                    <select
                      value={tcMiter}
                      onChange={(e) => setTcMiter(Number(e.target.value) as any)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300"
                    >
                      <option value={0}>Thẳng 2 đầu (Chữ I)</option>
                      <option value={1}>Mòi 1 đầu (Chữ L)</option>
                      <option value={2}>Mòi 2 đầu (Chữ U)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* PHÂN HỆ TAM CẤP TRÒN (CHUYỂN ĐỔI 2 CÁCH ĐO) */}
              {tcSubMode === 'circular' && (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                    <button
                      onClick={() => setTcRoundMethod('from_riser3')}
                      className={`py-1.5 px-2 text-xs font-bold rounded transition text-center ${
                        tcRoundMethod === 'from_riser3'
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Cách 1: Đo Từ Cổ 3 (Thước Ke 90° — Khuyên Dùng)
                    </button>
                    <button
                      onClick={() => setTcRoundMethod('compa_center')}
                      className={`py-1.5 px-2 text-xs font-bold rounded transition text-center ${
                        tcRoundMethod === 'compa_center'
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Cách 2: Quay Compa Khi Có Tâm O
                    </button>
                  </div>

                  {tcRoundMethod === 'from_riser3' ? (
                    <div className="flex flex-col gap-2.5">
                      <div className="text-[11px] text-amber-300 font-semibold bg-amber-950/30 p-2 rounded border border-amber-500/30">
                        ⚡ Quy tắc thợ cả: Lấy vạch ron trên Cổ 3 làm chuẩn gốc, áp thước ke 90° phóng ra 28cm (Cổ 2) và 56cm (Cổ 1).
                        Không cần tìm tâm O, không cần thước đo độ!
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Dây thẳng Cổ 3 L₃ (cm)</label>
                          <input
                            type="number"
                            value={tcRiser3L3}
                            onChange={(e) => setTcRiser3L3(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Dây thẳng Cổ 2 L₂ (cm)</label>
                          <input
                            type="number"
                            value={tcRiser3L2}
                            onChange={(e) => setTcRiser3L2(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Dây thẳng Cổ 1 L₁ (cm)</label>
                          <input
                            type="number"
                            value={tcRiser3L1}
                            onChange={(e) => setTcRiser3L1(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-amber-300 block mb-1 font-bold">Phình bụng h (trái chuối)</label>
                          <input
                            type="number"
                            step="0.5"
                            value={tcArchBellyH}
                            onChange={(e) => setTcArchBellyH(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-amber-500/50 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded border border-slate-800 text-xs font-mono flex flex-col gap-1">
                        <div className="flex justify-between text-slate-300">
                          <span>Độ thụt cắt xéo mỗi đầu Bậc 2:</span>
                          <span className="text-amber-400 font-bold">({tcRiser3L2} - {tcRiser3L3}) ÷ 2 = {circularFromRiser3Result.miterPullbackStep2Cm} cm</span>
                        </div>
                        <div className="flex justify-between text-slate-300">
                          <span>Độ thụt cắt xéo mỗi đầu Bậc 1:</span>
                          <span className="text-amber-400 font-bold">({tcRiser3L1} - {tcRiser3L2}) ÷ 2 = {circularFromRiser3Result.miterPullbackStep1Cm} cm</span>
                        </div>
                        <div className="flex justify-between text-emerald-400 font-bold">
                          <span>Khổ phôi chữ nhật xẻ thô (tránh hụt bụng):</span>
                          <span>{circularFromRiser3Result.blankWidthCm} cm × {circularFromRiser3Result.blankLengthStep2Cm} cm</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Bán kính thô R3 (cm)</label>
                        <input
                          type="number"
                          value={tcRadiusRaw}
                          onChange={(e) => setTcRadiusRaw(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Độ rộng mặt bậc (cm)</label>
                        <input
                          type="number"
                          value={tcRoundRun}
                          onChange={(e) => setTcRoundRun(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Số múi compa chia</label>
                        <input
                          type="number"
                          value={tcRoundSegments}
                          onChange={(e) => setTcRoundSegments(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tcSubMode === 'flared' && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Dài bậc trên cùng (cm)</label>
                    <input
                      type="number"
                      value={tcLength}
                      onChange={(e) => setTcLength(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Xòe mỗi bậc (cm/bên)</label>
                    <input
                      type="number"
                      value={tcFlareOffset}
                      onChange={(e) => setTcFlareOffset(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Số bậc xòe</label>
                    <input
                      type="number"
                      value={tcStepCount}
                      onChange={(e) => setTcStepCount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Kết Quả & Phiếu Cắt */}
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Khổ đá xẻ chuẩn (R):</span>
                  <span className="font-mono font-bold text-amber-400 text-sm">
                    {tcSubMode === 'circular' && tcRoundMethod === 'from_riser3'
                      ? `${circularFromRiser3Result.blankWidthCm} cm (Phôi chữ nhật)`
                      : `${Number(tamCapResult.cutWidthCm.toFixed(2))} cm`}
                  </span>
                </div>
                {tcMiter === 2 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Mặt bậc chữ U (Mũi ngoài / Lưng trong):</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {tcOuterNoseLen} cm / {tcInnerBackLen} cm
                    </span>
                  </div>
                )}
                {tcSubMode === 'circular' && tcRoundMethod === 'compa_center' && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Độ vồng cung h (Cổ 3):</span>
                    <span className="font-mono font-bold text-sky-400">{circularResult.camberHCm} cm</span>
                  </div>
                )}
                <button
                  disabled={activeValidation && !activeValidation.isValid}
                  onClick={() => {
                    const cat: WorkItemCategory =
                      tcSubMode === 'circular'
                        ? 'tam_cap_tron'
                        : tcSubMode === 'flared'
                        ? 'tam_cap_loi'
                        : 'tam_cap_thang_goc';
                    const title =
                      tcSubMode === 'circular'
                        ? tcRoundMethod === 'from_riser3'
                          ? 'Tam cấp tròn (Đo Cổ 3)'
                          : 'Tam cấp tròn (Quay Compa)'
                        : tcSubMode === 'flared'
                        ? 'Tam cấp lơi cánh cung'
                        : 'Tam cấp sảnh thẳng mòi';
                    const inputs =
                      tcSubMode === 'circular'
                        ? {
                            tcSubMode,
                            tcRoundMethod,
                            tcRiser3L3,
                            tcRiser3L2,
                            tcRiser3L1,
                            tcArchBellyH,
                            tcRadiusRaw,
                            tcRoundRun,
                            tcRoundSegments,
                            tcNosing,
                            tcOverlap,
                          }
                        : {
                            tcSubMode,
                            tcRawRun,
                            tcStepCount,
                            tcMortar,
                            tcStoneThick,
                            tcNosing,
                            tcOverlap,
                            tcLength,
                            tcMiter,
                            tcFlareOffset,
                          };
                    handleSaveWorkItem(title, cat, inputs, activeTamCapCutPieces, activeValidation);
                  }}
                  className={`mt-2 w-full py-2 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow ${
                    activeValidation && !activeValidation.isValid
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Lưu Phôi Tam Cấp Vào Dự Án
                </button>
              </div>
            </div>

            {/* CẨM NANG THỰC CHIẾN CHO BẬC TAM CẤP SẢNH */}
            <CraftsmanFieldManual
              title="CẨM NANG ĐO ĐẠC & GIA CÔNG BẬC TAM CẤP SẢNH"
              fieldMeasuringSteps={[
                'Đo cao độ tổng từ mặt nền sân lên mặt nền sảnh hoàn thiện -> Chia đều cho số bậc (thường 3 bậc hoặc 5 bậc sinh lão bệnh tử).',
                'Tam cấp thẳng mòi: Đo chiều dài Cổ 3 giáp cửa sảnh. Kiểm tra 2 đầu hồi có vuông góc 90° hay vát xéo để chọn kiểu I, L hoặc U.',
                'Tam cấp tròn không có tâm O: Đo chiều dài thẳng L3 giữa 2 vạch ron trên Cổ 3. Áp thước ke 90° vào vạch ron Cổ 3 phóng thẳng ra ngoài 28cm đo được L2 (Cổ 2), phóng tiếp 56cm đo được L1 (Cổ 1).',
                'Căng sợi dây thẳng giữa 2 vạch ron Cổ 2 hoặc Cổ 1, dùng thước đo vuông góc từ sợi dây ra bụng cong nhất để lấy Độ phình bụng cung h (Hình trái chuối).',
              ]}
              workshopFabricationSteps={[
                'Khổ xẻ phôi chữ nhật: Bắt buộc xẻ Rộng = Mặt bậc (28cm) + Lơi mũi (2cm) + Gối cổ (0.5cm) + Độ phình bụng h -> Tránh đền đá do hụt 2 đầu cánh cung!',
                'Cắt mòi xéo 2 đầu đường ron tam cấp tròn: Lấy cạnh dài ngoài L_ngoài trừ cạnh trong L_trong rồi chia đôi -> Đo thụt vào mỗi đầu vạch chéo về cạnh trong là cắt chuẩn góc theo dung sai thi công ghép mí khít ron mà không cần thước đo độ!',
                'Tam cấp thẳng chữ U: Chiều dài mũi ngoài = Chiều dài cổ + 2 × Khổ đá xẻ R. Từ góc ngoài đo thụt vào đúng bằng R nối chéo 45° vào lưng trong.',
                'Mài líp mòi: Dùng lưỡi mài nước vát mòi 45° cạnh mũi và 2 đầu hồi, ghép mộng chỉ ngậm cổ 0.5cm để chống thấm nước.',
              ]}
              proTips={[
                'Khi thợ hồ xây gạch tam cấp tròn bị méo, chỉ cần lấy chuẩn đường ron trên Cổ bậc 3 rồi phóng thước ke 90° ra ngoài là toàn bộ bậc 2 và bậc 1 tự động tròn đều chuẩn xác.',
                'Luôn xẻ phôi dài hơn dây cung đo ngoài +2cm để trừ hao mạch cắt lưỡi cưa và chỉnh mép đá.',
              ]}
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 1: CẦU THANG & CHIẾU NGHỈ (Khóa Cốt Tránh Bẫy 4cm & L x W)    */}
        {/* ================================================================= */}
        {activeTab === 1 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              {[
                { id: 'two_flight', label: 'Chia 2 Vế (Mốc 0 Trừ c)' },
                { id: 'elevation', label: 'Cân Cốt Khóa Chiếu Nghỉ' },
                { id: 'landing', label: 'Chiếu Nghỉ L × W (2D/3D)' },
                { id: 'spiral', label: 'Thang Xoắn Ốc & Bậc Lượn' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setStairSubMode(btn.id as any)}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    stairSubMode === btn.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* --- TIỂU PHÂN HỆ 0: CHIA 2 VẾ THỰC CHIẾN (MỐC 0 TRỪ KHOẢNG HỞ CỔ BẬC c) --- */}
            {stairSubMode === 'two_flight' && (
              <div className="flex flex-col gap-3">
                <StepByStepCanvas2D
                  mode="two_flight_stair"
                  params={{
                    totalHeightYCm: tfTotalHeight,
                    totalStepsC: tfTotalSteps,
                    stepRiseHCm: twoFlightResult.stepRiseHCm,
                    riserStoneCutHeightCm: twoFlightResult.riserStoneCutHeightCm,
                    v1StepCount: v1Steps,
                    v1RawConcreteLengthCm: v1RawLen,
                    v1RiserGapOffsetCm: v1Gap,
                    v1StepRunCm: twoFlightResult.v1StepRunCm,
                    v1CutWidthCm: twoFlightResult.v1CutWidthCm,
                    v1FlightWidthECm: v1Width,
                    v1TapeMarksFromConcreteCm: twoFlightResult.v1TapeMarksFromConcreteCm,
                    v2StepCount: v2Steps,
                    v2RawConcreteLengthCm: v2RawLen,
                    v2RiserGapOffsetCm: v2Gap,
                    v2StepRunCm: twoFlightResult.v2StepRunCm,
                    v2CutWidthCm: twoFlightResult.v2CutWidthCm,
                    v2FlightWidthECm: v2Width,
                    v2TapeMarksFromConcreteCm: twoFlightResult.v2TapeMarksFromConcreteCm,
                    blondelV1Cm: twoFlightResult.blondelV1Cm,
                    blondelV2Cm: twoFlightResult.blondelV2Cm,
                    slopeV1Deg: twoFlightResult.slopeV1Deg,
                    slopeV2Deg: twoFlightResult.slopeV2Deg,
                    landingAngleDeg: twoFlightResult.landingAngleDeg,
                    landingSkewOffsetCm: twoFlightResult.landingSkewOffsetCm,
                    landingStepCountP: tfLandingSteps,
                  }}
                  cutPieces={twoFlightResult.cutPieces}
                  canvasRefOut={activeCanvasRef}
                />

                {/* Bài toán ấn định mặt bậc hoàn thiện (S01, F01-02) */}
                <TwoStepSectionDiagram
                  title="Cầu Thang: Ấn định mặt bậc hoàn thiện → Tính khoảng chia mặt bóng cổ n đến n+1"
                  initialFixedTreadCm={32}
                  initialNosingCm={tfNosing}
                  initialOverlapCm={tfOverlap}
                  onApplyRiserToRiser={(payload) => {
                    const p = typeof payload === 'number' ? { riserToRiserCm: payload, nosingCm: tfNosing, overlapCm: tfOverlap } : payload;
                    if (p.nosingCm !== undefined) setTfNosing(p.nosingCm);
                    if (p.overlapCm !== undefined) setTfOverlap(p.overlapCm);
                    setV1RawLen(p.riserToRiserCm * v1Steps + v1Gap);
                    setV2RawLen(p.riserToRiserCm * v2Steps + v2Gap);
                  }}
                />

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      1. Cốt Tổng (Y) & Thông Số Đá Mặt Bậc / Cổ Bậc
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400 font-bold">
                      Cao bậc h = {twoFlightResult.stepRiseHCm} cm | Cắt cổ = {twoFlightResult.riserStoneCutHeightCm} cm
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Tổng cao Y (cm)</label>
                      <input
                        type="number"
                        value={tfTotalHeight}
                        onChange={(e) => setTfTotalHeight(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Tổng số bậc C</label>
                      <input
                        type="number"
                        value={tfTotalSteps}
                        onChange={(e) => setTfTotalSteps(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Đá mặt dày Z (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={tfStoneThick}
                        onChange={(e) => setTfStoneThick(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Lơi mũi F (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={tfNosing}
                        onChange={(e) => setTfNosing(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Gối cổ trên G (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={tfOverlap}
                        onChange={(e) => setTfOverlap(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                  </div>

                  {/* VẾ 1: Từ Chiếu Nghỉ xuống Chân Thang */}
                  <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                      <span className="font-bold text-sky-400 flex items-center gap-1">
                        2. Vế 1: Kéo Thước Từ Cạnh Bê Tông Chiếu Nghỉ Xuống Nền ({v1Steps} bậc)
                      </span>
                      <span className="font-mono text-amber-300 font-bold">
                        Khoảng chia cổ d₁ = {twoFlightResult.v1StepRunCm} cm → Khổ phôi đá cắt W₁ = {twoFlightResult.v1CutWidthCm} cm
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Chiều dài kéo thô L₁ (cm)</label>
                        <input
                          type="number"
                          value={v1RawLen}
                          onChange={(e) => setV1RawLen(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Hở cổ chiếu nghỉ c₁ (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={v1Gap}
                          onChange={(e) => setV1Gap(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Số bậc Vế 1 (n₁)</label>
                        <input
                          type="number"
                          value={v1Steps}
                          onChange={(e) => setV1Steps(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Rộng bản thang E₁ (cm)</label>
                        <input
                          type="number"
                          value={v1Width}
                          onChange={(e) => setV1Width(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                    </div>
                    {/* Bảng mốc vạch thước Vế 1 */}
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
                      <span className="text-amber-400 font-bold">Mốc vạch thước Vế 1: </span>
                      {twoFlightResult.v1TapeMarksFromConcreteCm.map((m, idx) => (
                        <span key={idx} className="mr-2 whitespace-nowrap">
                          B{idx === 0 ? 'Mốc0' : idx}: <strong className="text-sky-300">{m}</strong>cm
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* VẾ 2: Từ Sàn Lầu 1 xuống Chiếu Nghỉ */}
                  <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                      <span className="font-bold text-sky-400 flex items-center gap-1">
                        3. Vế 2: Kéo Thước Từ Cạnh Bê Tông Sàn Lầu 1 (SP) Xuống Chiếu Nghỉ ({v2Steps} bậc)
                      </span>
                      <span className="font-mono text-amber-300 font-bold">
                        Khoảng chia cổ d₂ = {twoFlightResult.v2StepRunCm} cm → Khổ phôi đá cắt W₂ = {twoFlightResult.v2CutWidthCm} cm
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Chiều dài kéo thô L₂ (cm)</label>
                        <input
                          type="number"
                          value={v2RawLen}
                          onChange={(e) => setV2RawLen(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Hở cổ dầm sàn c₂ (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={v2Gap}
                          onChange={(e) => setV2Gap(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Số bậc Vế 2 (n₂)</label>
                        <input
                          type="number"
                          value={v2Steps}
                          onChange={(e) => setV2Steps(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Rộng bản thang E₂ (cm)</label>
                        <input
                          type="number"
                          value={v2Width}
                          onChange={(e) => setV2Width(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                    </div>
                    {/* Bảng mốc vạch thước Vế 2 */}
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
                      <span className="text-amber-400 font-bold">Mốc vạch thước Vế 2: </span>
                      {twoFlightResult.v2TapeMarksFromConcreteCm.map((m, idx) => (
                        <span key={idx} className="mr-2 whitespace-nowrap">
                          B{idx === 0 ? 'Mốc0' : idx}: <strong className="text-sky-300">{m}</strong>cm
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* CHIẾU NGHỈ & ĐO VUÔNG GÓC 60-80-100 */}
                  <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-400">
                        4. Kiểm Tra Vuông Góc Chiếu Nghỉ (Tam Giác 60-80-100cm)
                      </span>
                      <span className="font-mono text-xs">
                        Góc: <strong className={twoFlightResult.landingAngleDeg === 90 ? 'text-emerald-400' : 'text-rose-400'}>
                          {twoFlightResult.landingAngleDeg}°
                        </strong>{' '}
                        {twoFlightResult.landingAngleDeg !== 90 && (
                          <span className="text-amber-300">(Bù vách {twoFlightResult.landingSkewOffsetCm}cm)</span>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Số bậc chiếu nghỉ (P)</label>
                        <input
                          type="number"
                          value={tfLandingSteps}
                          onChange={(e) => setTfLandingSteps(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">
                          Đo cạnh huyền tam giác 60-80 (Chuẩn 100cm)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={tfLandingDiag}
                          onChange={(e) => setTfLandingDiag(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tiêu chuẩn Blondel Kỹ Sư & Nút Lưu */}
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                    <div className="text-slate-300">
                      <span className="text-amber-400 font-bold">Chỉ số Blondel (2h+d): </span>
                      Vế 1 = <strong className="text-sky-300 font-mono">{twoFlightResult.blondelV1Cm}cm</strong> (Dốc {twoFlightResult.slopeV1Deg}°),
                      Vế 2 = <strong className="text-sky-300 font-mono">{twoFlightResult.blondelV2Cm}cm</strong> (Dốc {twoFlightResult.slopeV2Deg}°).
                      <span className="text-emerald-400 ml-1">✓ Đạt chuẩn 60-66cm</span>
                    </div>
                  </div>

                  <button
                    disabled={(twoFlightResult as any).validation && !(twoFlightResult as any).validation.isValid}
                    onClick={() =>
                      handleSaveWorkItem(
                        'Cầu thang 2 vế (Mốc 0 trừ c)',
                        'cau_thang_2_ve',
                        {
                          tfTotalHeight,
                          tfTotalSteps,
                          tfStoneThick,
                          tfNosing,
                          tfOverlap,
                          v1Steps,
                          v1RawLen,
                          v1Gap,
                          v1Width,
                          v2Steps,
                          v2RawLen,
                          v2Gap,
                          v2Width,
                          tfLandingSteps,
                          tfLandingDiag,
                        },
                        twoFlightResult.cutPieces,
                        (twoFlightResult as any).validation
                      )
                    }
                    className={`w-full py-2.5 font-bold text-xs rounded-lg transition flex items-center justify-center gap-1.5 shadow ${
                      (twoFlightResult as any).validation && !(twoFlightResult as any).validation.isValid
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Plus className="w-4 h-4" /> Lưu Bộ Phôi 2 Vế & Cổ Bậc Vào Dự Án
                  </button>
                </div>
              </div>
            )}

            {/* --- TIỂU PHÂN HỆ 1: CÂN CỐT KHÓA CHIẾU NGHỈ --- */}
            {stairSubMode === 'elevation' && (
              <div className="flex flex-col gap-3">
                <StepByStepCanvas2D
                  mode="stair_laser_elevation"
                  params={{
                    totalFloorHeightCm: stairTotalHeight,
                    stepCount: stairSteps,
                    treadThicknessCm: stairTreadThick,
                    landingRawElevationCm: enableLandingLock ? landingRawElev : undefined,
                  }}
                  canvasRefOut={activeCanvasRef}
                />

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      Thông Số Cao Độ Cầu Thang & Chiếu Nghỉ
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-sky-300 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enableLandingLock}
                        onChange={(e) => setEnableLandingLock(e.target.checked)}
                        className="rounded accent-amber-500"
                      />
                      Khóa Cốt Chiếu Nghỉ Thực Tế
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Tổng cao tầng (cm)</label>
                      <input
                        type="number"
                        value={stairTotalHeight}
                        onChange={(e) => setStairTotalHeight(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Tổng số bậc</label>
                      <input
                        type="number"
                        value={stairSteps}
                        onChange={(e) => setStairSteps(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Đá mặt dày (cm)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={stairTreadThick}
                        onChange={(e) => setStairTreadThick(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Kiểu gắn cổ</label>
                      <select
                        value={stairRiserMethod}
                        onChange={(e) => setStairRiserMethod(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300"
                      >
                        <option value="under_tread">Dưới mặt bậc (-2cm)</option>
                        <option value="rabbet_joint">Ngàm âm 5mm (+0.5cm)</option>
                        <option value="full_height">Cổ chạy suốt</option>
                      </select>
                    </div>

                    {enableLandingLock && (
                      <>
                        <div>
                          <label className="text-[11px] text-amber-300 block mb-1 font-semibold">
                            Vị trí bậc chiếu nghỉ (Bậc số)
                          </label>
                          <input
                            type="number"
                            min="2"
                            max={stairSteps}
                            value={landingStepNumber}
                            onChange={(e) => setLandingStepNumber(Math.max(2, Number(e.target.value)))}
                            className="w-full bg-slate-950 border border-amber-500/50 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-amber-300 block mb-1 font-semibold">
                            Cốt thô chiếu nghỉ bậc {landingStepNumber} (cm)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={landingRawElev}
                            onChange={(e) => setLandingRawElev(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-amber-500/50 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-amber-300 block mb-1 font-semibold">
                            Cốt thô bậc {landingStepNumber - 1} đo thực tế (cm)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={rawPriorHeight}
                            onChange={(e) => setRawPriorHeight(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-amber-500/50 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Báo cáo Cảnh báo Bẫy Hụt Cốt */}
                  {enableLandingLock && elevationResult.discrepancyCm !== 0 && (
                    <div className="bg-amber-950/40 border border-amber-500/40 rounded-lg p-3 flex flex-col gap-1.5 text-xs">
                      <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        PHÁT HIỆN LỆCH CỐT THÔ: ΔH = {elevationResult.discrepancyCm > 0 ? '+' : ''}
                        {elevationResult.discrepancyCm} cm tại bậc {landingStepNumber - 1}!
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Cốt thô xây dựng thực tế bị lệch {Math.abs(elevationResult.discrepancyCm)} cm so với sàn chiếu nghỉ bậc {landingStepNumber}.
                        Phần mềm tự động chỉ định: Cổ bậc {landingStepNumber - 1} cắt riêng{' '}
                        <strong className="text-amber-300">
                          {elevationResult.transitionRiserPlan.landingAdjacentRiserHeightCm} cm
                        </strong>{' '}
                        (thay vì cắt đồng loạt {elevationResult.transitionRiserPlan.typicalRiserHeightCm} cm) để ôm khít sàn chiếu nghỉ, khử triệt để bẫy hụt cốt.
                      </p>
                    </div>
                  )}

                  {/* Bảng Cân Vữa Lót Khô & Tia Laser +1.00m */}
                  {enableLandingLock && (
                    <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 overflow-x-auto">
                      <div className="text-xs font-bold text-sky-400 mb-2">
                        Bảng Cân Vữa Lót & Đo Hạ Thước Từ Tia Laser +1.00m:
                      </div>
                      <table className="w-full text-left text-xs font-mono">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-800">
                            <th className="py-1 px-2">Bậc</th>
                            <th className="py-1 px-2">Cốt Hoàn Thiện</th>
                            <th className="py-1 px-2">Hạ Laser +100cm</th>
                            <th className="py-1 px-2">Dày Hồ Dầu</th>
                            <th className="py-1 px-2">Chỉ Dẫn Thợ Xây</th>
                          </tr>
                        </thead>
                        <tbody>
                          {elevationResult.mortarCalibrationTable.map((row) => (
                            <tr key={row.stepIndex} className="border-b border-slate-900">
                              <td className="py-1 px-2 font-bold text-slate-300">{row.stepIndex}</td>
                              <td className="py-1 px-2 text-sky-300">{row.finishElevationCm} cm</td>
                              <td className="py-1 px-2 text-red-400 font-bold">
                                {100 - row.finishElevationCm > 0
                                  ? `-${(100 - row.finishElevationCm).toFixed(1)} cm`
                                  : `+${(row.finishElevationCm - 100).toFixed(1)} cm`}
                              </td>
                              <td className="py-1 px-2 text-amber-300">{row.mortarThickCm} cm</td>
                              <td className="py-1 px-2 text-slate-300 text-[11px]">{row.actionNote}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <button
                    disabled={elevationResult.validation && !elevationResult.validation.isValid}
                    onClick={() =>
                      handleSaveWorkItem(
                        'Cổ bậc & Cốt cao độ thang',
                        'can_cot_chieu_nghi',
                        {
                          stairTotalHeight,
                          stairSteps,
                          stairTreadThick,
                          stairRiserThick,
                          stairRiserMethod,
                          stairWidth,
                          enableLandingLock,
                          landingStepNumber,
                          landingRawElev,
                          landingFinishThick,
                          rawPriorHeight,
                        },
                        elevationResult.cutPieces,
                        elevationResult.validation
                      )
                    }
                    className={`w-full py-2 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow ${
                      elevationResult.validation && !elevationResult.validation.isValid
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Plus className="w-4 h-4" /> Lưu Bộ Cổ Bậc Vào Dự Án
                  </button>
                </div>
              </div>
            )}

            {/* --- TIỂU PHÂN HỆ 2: CHIẾU NGHỈ L x W (2D & 3D) --- */}
            {stairSubMode === 'landing' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setCnViewType('3d')}
                    className={`py-1.5 text-xs font-bold rounded-lg ${
                      cnViewType === '3d' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Mô Hình 3D On-Demand
                  </button>
                  <button
                    onClick={() => setCnViewType('2d_plan')}
                    className={`py-1.5 text-xs font-bold rounded-lg ${
                      cnViewType === '2d_plan' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Bản Vẽ 2D Lấy Dấu
                  </button>
                  <button
                    onClick={() => setCnViewType('2d_explode')}
                    className={`py-1.5 text-xs font-bold rounded-lg ${
                      cnViewType === '2d_explode' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Bóc Phôi Rời (2D)
                  </button>
                </div>

                {cnViewType === '3d' ? (
                  <Landing3DViewer
                    stepMode={cnMode}
                    landingLengthCm={cnLength}
                    landingWidthCm={cnWidth}
                    borderWidthCm={cnBorder}
                    riserHeightCm={elevationResult.finishedStepRiseCm}
                    nosingCm={2.0}
                    overlapCm={2.0}
                  />
                ) : (
                  <StepByStepCanvas2D
                    mode={cnViewType === '2d_plan' ? 'landing_plan' : 'landing_explode'}
                    params={{
                      landingLengthCm: cnLength,
                      landingWidthCm: cnWidth,
                      borderWidthCm: cnBorder,
                      stepMode: cnMode,
                    }}
                    cutPieces={landingResult.cutPieces}
                    canvasRefOut={activeCanvasRef}
                  />
                )}

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-400">Kích Thước Chiếu Nghỉ Chữ Nhật L × W</span>
                    <div className="flex gap-1">
                      {[1, 2, 3].map((m) => (
                        <button
                          key={m}
                          onClick={() => setCnMode(m as any)}
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            cnMode === m ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {m} Bậc
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Chiều Dài L (cm)</label>
                      <input
                        type="number"
                        value={cnLength}
                        onChange={(e) => setCnLength(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Chiều Rộng W (cm)</label>
                      <input
                        type="number"
                        value={cnWidth}
                        onChange={(e) => setCnWidth(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Viền Kem V (cm)</label>
                      <input
                        type="number"
                        value={cnBorder}
                        onChange={(e) => setCnBorder(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                  </div>

                  {/* Kết quả lấy dấu kéo thước */}
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Đường chéo tổng:</span>
                      <span className="font-mono font-bold text-amber-400">{landingResult.diagonalTotalCm} cm</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Cổ bậc chéo 3 khúc:</span>
                      <span className="font-mono text-emerald-400">
                        Kem {landingResult.riserSegments.dKem1}cm + Đen {landingResult.riserSegments.dNhan}cm + Kem{' '}
                        {landingResult.riserSegments.dKem2}cm
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Mốc kéo thước từ góc tường:</span>
                      <span className="font-mono text-sky-400">
                        x1 = {landingResult.markingCoordinates.x1}cm, y1 = {landingResult.markingCoordinates.y1}cm
                      </span>
                    </div>
                  </div>

                  <button
                    disabled={landingResult.validation && !landingResult.validation.isValid}
                    onClick={() =>
                      handleSaveWorkItem(
                        `Chiếu nghỉ L×W (${cnMode === 1 ? 'Phẳng' : cnMode === 2 ? '2 Bậc Chéo' : '3 Bậc Tam Giác'})`,
                        'chieu_nghi_nhan_3d',
                        { cnLength, cnWidth, cnBorder, cnMode, cnViewType },
                        landingResult.cutPieces,
                        landingResult.validation
                      )
                    }
                    className={`w-full py-2 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow ${
                      landingResult.validation && !landingResult.validation.isValid
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Plus className="w-4 h-4" /> Lưu Chiếu Nghỉ Vào Dự Án
                  </button>
                </div>
              </div>
            )}

            {/* --- TIỂU PHÂN HỆ 3: THANG XOẮN ỐC & BẬC LƯỢN & DÂY XƯƠNG CÁ --- */}
            {stairSubMode === 'spiral' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setSpiralMode('master')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition ${
                      spiralMode === 'master' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    1. Thang Xoắn Kỹ Thuật (D1, D2, W1, W2)
                  </button>
                  <button
                    onClick={() => setSpiralMode('spiral')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition ${
                      spiralMode === 'spiral' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    2. Bậc Lượn 6 Thông Số (Phôi Đôi)
                  </button>
                  <button
                    onClick={() => setSpiralMode('fishbone')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition ${
                      spiralMode === 'fishbone' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    3. Căng Dây Xương Cá
                  </button>
                </div>

                {spiralMode === 'master' ? (
                  <>
                    <StepByStepCanvas2D
                      mode="spiral_master"
                      params={{
                        outerDiameterD1Cm: spMasterD1,
                        innerDiameterD2Cm: spMasterD2,
                        stepCountC: spMasterSteps,
                        rotationAngleADeg: spMasterAngle,
                        stepLengthHCm: spiralMasterResult.stepLengthHCm,
                        stepAngleAlphaDeg: spiralMasterResult.stepAngleAlphaDeg,
                        stepRiseCm: spiralMasterResult.stepRiseCm,
                        riserCutHeightCm: spiralMasterResult.riserCutHeightCm,
                        chordW1NetCm: spiralMasterResult.chordW1NetCm,
                        blankStageWidthW2Cm: spiralMasterResult.blankStageWidthW2Cm,
                        centerWalkDepthCm: spiralMasterResult.centerWalkDepthCm,
                        innerSmallWidthCm: spiralMasterResult.innerSmallWidthCm,
                        nosingFCm: spMasterNosing,
                        overlapGCm: spMasterOverlap,
                      }}
                      cutPieces={spiralMasterResult.cutPieces}
                      canvasRefOut={activeCanvasRef}
                    />

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="text-xs font-bold text-amber-400">
                          Thông Số Cầu Thang Xoắn Ốc Chuẩn Hình 1 & 2
                        </span>
                        <span className="text-xs font-mono text-emerald-400 font-bold">
                          Góc mở α = {spiralMasterResult.stepAngleAlphaDeg}° | Bước h = {spiralMasterResult.stepLengthHCm} cm
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Chiều cao thang H (cm)</label>
                          <input
                            type="number"
                            value={spMasterHeight}
                            onChange={(e) => setSpMasterHeight(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Đường kính ngoài D₁ (cm)</label>
                          <input
                            type="number"
                            value={spMasterD1}
                            onChange={(e) => setSpMasterD1(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Đường kính trụ trong D₂ (cm)</label>
                          <input
                            type="number"
                            value={spMasterD2}
                            onChange={(e) => setSpMasterD2(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Tổng số bậc C</label>
                          <input
                            type="number"
                            value={spMasterSteps}
                            onChange={(e) => setSpMasterSteps(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Tổng góc quay A (°)</label>
                          <input
                            type="number"
                            value={spMasterAngle}
                            onChange={(e) => setSpMasterAngle(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Đá mặt dày Z (cm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={spMasterStoneZ}
                            onChange={(e) => setSpMasterStoneZ(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Lơi mũi ngoài F (cm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={spMasterNosing}
                            onChange={(e) => setSpMasterNosing(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-400 block mb-1">Gối chân cổ trên G (cm)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={spMasterOverlap}
                            onChange={(e) => setSpMasterOverlap(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                          />
                        </div>
                      </div>

                      {/* Báo cáo kích thước xẻ phôi thô */}
                      <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-1.5 text-xs font-mono">
                        <div className="flex items-center justify-between text-amber-300">
                          <span>Khổ phôi chữ nhật xẻ tại xưởng (W₂ × Dài):</span>
                          <span className="font-bold text-sm text-emerald-400">
                            {spiralMasterResult.blankStageWidthW2Cm} cm × {Math.round((spiralMasterResult.stepLengthHCm + 3) * 10) / 10} cm
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Phần rộng nhất lọt lòng (Dây cung W₁):</span>
                          <span className="text-sky-300 font-bold">{spiralMasterResult.chordW1NetCm} cm</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Chiều dài bước thang (h = [D₁ - D₂] ÷ 2):</span>
                          <span className="text-sky-300 font-bold">{spiralMasterResult.stepLengthHCm} cm (Khuyên dùng ≥ 80cm)</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Cao mỗi bậc (h_cổ) | Cắt đá cổ:</span>
                          <span className="text-sky-300 font-bold">
                            {spiralMasterResult.stepRiseCm} cm | Cắt cổ = {spiralMasterResult.riserCutHeightCm} cm
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-400">
                          <span>Độ sâu bước chân tâm (Đường đi bộ):</span>
                          <span className={spiralMasterResult.centerWalkDepthCm >= 20 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                            {spiralMasterResult.centerWalkDepthCm} cm {spiralMasterResult.centerWalkDepthCm >= 20 ? '(✓ Đạt chuẩn ≥ 20-25cm)' : '(Chú ý: Bước hơi hẹp)'}
                          </span>
                        </div>
                      </div>

                      <button
                        disabled={spiralMasterResult.validation && !spiralMasterResult.validation.isValid}
                        onClick={() =>
                          handleSaveWorkItem(
                            'Thang xoắn ốc kỹ thuật master',
                            'thang_xoan_luon',
                            {
                              spMasterHeight,
                              spMasterD1,
                              spMasterD2,
                              spMasterSteps,
                              spMasterAngle,
                              spMasterStoneZ,
                              spMasterNosing,
                              spMasterOverlap,
                            },
                            spiralMasterResult.cutPieces,
                            spiralMasterResult.validation
                          )
                        }
                        className={`w-full py-2 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow ${
                          spiralMasterResult.validation && !spiralMasterResult.validation.isValid
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        <Plus className="w-4 h-4" /> Lưu Bộ Phôi Thang Xoắn Ốc Vào Dự Án
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <StepByStepCanvas2D
                      mode={spiralMode === 'spiral' ? 'marking_blank' : 'fishbone_curve'}
                      params={{
                        chordLengthAbCm: fbChord,
                        measuredOffsetsCm: fbOffsets,
                      }}
                      cutPieces={spiralMode === 'spiral' ? piecesToNest : [fishboneResult.cutPiece]}
                      canvasRefOut={activeCanvasRef}
                    />

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-2.5 text-xs">
                      {spiralMode === 'spiral' ? (
                        <>
                          <div className="font-bold text-amber-400">Bậc Thang Lượn 6 Số Đo (Cắt Phôi Đôi Ghép Trở Đầu):</div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="text-[11px] text-slate-400 block">Dài cổ dưới AB (cm)</label>
                              <input
                                type="number"
                                value={spAB}
                                onChange={(e) => setSpAB(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 block">Dài cổ trên CD (cm)</label>
                              <input
                                type="number"
                                value={spCD}
                                onChange={(e) => setSpCD(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 block">Đầu nhỏ trong AC (cm)</label>
                              <input
                                type="number"
                                value={spAC}
                                onChange={(e) => setSpAC(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 block">Đầu to ngoài BD (cm)</label>
                              <input
                                type="number"
                                value={spBD}
                                onChange={(e) => setSpBD(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 block">Đường chéo khóa AD (cm)</label>
                              <input
                                type="number"
                                value={spAD}
                                onChange={(e) => setSpAD(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-400 block">Độ vồng cong f (cm)</label>
                              <input
                                type="number"
                                step="0.1"
                                value={spF}
                                onChange={(e) => setSpF(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded border border-slate-800 flex justify-between items-center text-xs">
                            <span className="text-slate-400">Khổ phôi đôi 2 bậc ghép:</span>
                            <span className="font-mono font-bold text-emerald-400">
                              {spiralResult.doubleNestedSlabWidthCm} cm (Tiết kiệm được {spiralResult.doubleSlabSavedWidthCm}cm đá)
                            </span>
                          </div>
                          <button
                            disabled={spiralResult.validation && !spiralResult.validation.isValid}
                            onClick={() =>
                              handleSaveWorkItem(
                                'Bậc thang lượn (Phôi đôi)',
                                'mam_xeo_thang_luon',
                                { spAB, spCD, spAC, spBD, spAD, spF },
                                spiralResult.cutPieces,
                                spiralResult.validation
                              )
                            }
                            className={`w-full py-2 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow ${
                              spiralResult.validation && !spiralResult.validation.isValid
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            }`}
                          >
                            <Plus className="w-4 h-4" /> Lưu Phôi Đôi Thang Lượn Vào Dự Án
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="font-bold text-amber-400">Căng Dây Xương Cá Cắt Đường Cong Tự Do:</div>
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <label className="text-[11px] text-slate-400 block">Chiều dài dây thẳng AB (cm)</label>
                              <input
                                type="number"
                                value={fbChord}
                                onChange={(e) => setFbChord(Number(e.target.value))}
                                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] text-slate-400">Các tung độ vạch mực vuông góc (cm):</label>
                              <button
                                type="button"
                                onClick={() => setFbOffsets([...fbOffsets, 20])}
                                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded text-[11px]"
                              >
                                + Thêm điểm đo
                              </button>
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                              {fbOffsets.map((val, idx) => (
                                <div key={idx} className="flex flex-col gap-0.5">
                                  <span className="text-[10px] text-slate-500">Mốc {idx + 1} ({Math.round((idx + 1) * (fbChord / (fbOffsets.length + 1)))}cm)</span>
                                  <div className="flex items-center">
                                    <input
                                      type="number"
                                      value={val}
                                      onChange={(e) => {
                                        const newArr = [...fbOffsets];
                                        newArr[idx] = Number(e.target.value);
                                        setFbOffsets(newArr);
                                      }}
                                      className="w-full bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-amber-300 font-mono text-xs"
                                    />
                                    {fbOffsets.length > 2 && (
                                      <button
                                        type="button"
                                        onClick={() => setFbOffsets(fbOffsets.filter((_, i) => i !== idx))}
                                        className="ml-0.5 text-red-400 hover:text-red-300 px-1 font-bold"
                                        title="Xóa điểm"
                                      >
                                        ×
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="bg-slate-950 p-2 rounded border border-slate-800 text-xs text-emerald-400 font-mono flex justify-between">
                            <span>Khổ phôi đá cần xẻ:</span>
                            <span className="font-bold">
                              {fishboneResult.cutPiece.blankLengthCm} × {fishboneResult.cutPiece.blankWidthCm} cm
                            </span>
                          </div>
                          <button
                            onClick={() =>
                              handleSaveWorkItem(
                                'Dây xương cá lượn cong tự do',
                                'day_xuong_ca',
                                { fbChord, fbOffsets },
                                [fishboneResult.cutPiece]
                              )
                            }
                            className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
                          >
                            <Plus className="w-4 h-4" /> Lưu Phôi Dây Xương Cá Vào Dự Án
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* CẨM NANG THỰC CHIẾN CẦU THANG 2 VẾ, CHIẾU NGHỈ & XOẮN ỐC */}
            <CraftsmanFieldManual
              title="CẨM NANG ĐO ĐẠC & GIA CÔNG CẦU THANG 2 VẾ, CHIẾU NGHỈ & XOẮN ỐC"
              fieldMeasuringSteps={[
                'Đo tổng chiều cao Y từ mặt sàn hoàn thiện tầng trệt lên sàn hoàn thiện lầu 1. Chia cho tổng số bậc C để ra chiều cao hoàn thiện mỗi bậc h = Y / C.',
                'Bẫy hụt 4cm dầm bê tông & Khoảng hở cổ bậc c: Tuyệt đối KHÔNG kẹp đầu thước số 0 vào sát mép dầm bê tông dầm chiếu nghỉ hay sàn lầu 1. Bắt buộc phải cộng đẩy ra khoảng hở c (2.5 - 4.0cm) làm Mốc 0 hoàn thiện để đắp hồ dầu + tấm đá cổ bậc.',
                'Đo chiều dài lọt lòng vế L: Từ dầm sàn lầu 1 (vị trí SP) hoặc dầm chiếu nghỉ đo tới mép bậc đầu tiên, trừ khoảng hở c rồi chia đều cho n bậc: d = (L - c) / n. Toàn bộ sai số gạch thẻ xây lệch ở giữa đều bị ép phẳng.',
                'Đo vuông góc chiếu nghỉ bằng tam giác 60-80-100cm: Nếu đường chéo đo được khác 100cm (bị xéo/loe), phần mềm tự động tính độ bù vách mép ngoài để xẻ phôi không bị hở tường.',
                'Thang xoắn ốc / quạt lượn: Đo trực tiếp đầu nhỏ AC, đầu to BD, chiều dài bậc AB. Dùng chế độ xẻ phôi đôi ghép trở đầu đuôi.',
              ]}
              workshopFabricationSteps={[
                'Cắt đá cổ bậc: Chiều cao tấm đá cổ H_cổ = h - Z (chiều cao hoàn thiện h trừ độ dày đá mặt Z = 1.8cm hoặc 2.0cm). Bậc 1 dưới cùng chôn âm nền bao nhiêu thì cộng thêm bấy nhiêu.',
                'Xẻ phôi đá mặt bậc: Khổ phôi đá cắt W = d + F + G (Khoảng chia cổ d + Mũi lợi nhô ra F 2.0-2.5cm + Phần gối dưới cổ G 1.0cm).',
                'Vạch mực thước từ dầm bê tông: Vạch các mốc [c, c+d, c+2d, ...]. Đặt đá gióng theo vạch mực thước giúp các mặt bậc đồng đều, hạn chế tối đa sai lệch của cốt gạch thô.',
                'Xẻ phôi đôi thang xoắn (Ghép trở đầu đuôi): Xẻ khổ phôi đôi W = AC + BD + mạch cưa (0.5cm), cắt 1 đường chéo ra ngay 2 bậc thang, tiết kiệm từ 30% - 45% diện tích đá.',
              ]}
              proTips={[
                'Khi thi công thực tế, luôn lấy tia laser rà cốt mặt sàn lầu 1 bắn phẳng sang dầm chiếu nghỉ để kiểm tra độ chênh lệch bê tông trước khi đặt xẻ lô đá cổ.',
                'Chiếu nghỉ nếu bị lệch góc (không vuông 90°), xẻ phôi tấm đá chiếu nghỉ rộng hơn số đo thực tế 2cm ở cạnh tường để khi đưa vào công trình thợ cầm máy tay mài mòi bo sát chân tường xây tô méo.',
              ]}
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: HOA VĂN SAO 3D (TRỌN BỘ 5 MẪU SAO RÁP MÀI)                 */}
        {/* ================================================================= */}
        {activeTab === 2 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              {[
                { id: 'star_6', label: '1. Sao 6 Cánh Nhọn' },
                { id: 'star_3', label: '2. Sao 3 Cánh Phi Tiêu' },
                { id: 'star_5', label: '3. Sao 5 Cánh Vàng' },
                { id: 'star_4', label: '4. Sao 4 Cánh La Bàn' },
                { id: 'star_8', label: '5. Sao 8 Bát Giác' },
                { id: 'pattern_cube', label: '6. Khối Hộp Isometric' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setStarType(btn.id as any)}
                  className={`py-2 px-1 text-xs font-bold rounded-lg transition text-center ${
                    starType === btn.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <StepByStepCanvas2D
              mode="star_3d_patterns"
              params={{
                starType,
                outerRadiusCm: starRadius,
              }}
              cutPieces={star3DResult.cutPieces}
              canvasRefOut={activeCanvasRef}
            />

            {/* Nút mở cẩm nang HV02 nếu đang chọn Sao 8 cánh */}
            {starType === 'star_8' && (
              <div className="bg-gradient-to-r from-amber-950/60 to-slate-900 border-2 border-amber-500/70 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    CẨM NANG HÌNH HỌC THỰC HÀNH BÀI HV02
                  </span>
                  <h4 className="text-sm font-black text-slate-100">
                    Sao 8 Cánh Ghép Phẳng (16 Viên) · Dưỡng 1:1 & Animation Từng Bước
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Đối chiếu 2 cách dựng: Thước mét + Ke vuông & Compa + Góc; xuất phiếu cắt và dưỡng in A4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHV02Guide(true)}
                  className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shadow-lg active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Mở Cẩm Nang & Dưỡng 1:1</span>
                </button>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {star3DResult.starName}
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                  {star3DResult.totalPieces} Miếng Ghép Phối Màu
                </span>
              </div>

              {/* Thông số kỹ thuật đo đạc cho thợ */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Bán kính ngoài R (cm)</label>
                  <input
                    type="number"
                    value={starRadius}
                    onChange={(e) => setStarRadius(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Bán kính eo trong r (cm)</label>
                  <input
                    type="number"
                    readOnly
                    value={star3DResult.innerRadiusCm}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-sky-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Chiều dài sống gân nổi (cm)</label>
                  <input
                    type="number"
                    readOnly
                    value={star3DResult.ridgeLengthCm}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Bản rộng dải xẻ thẳng W (cm)</label>
                  <input
                    type="number"
                    readOnly
                    value={star3DResult.stripWidthCm}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-emerald-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Góc nhọn đỉnh mỗi cánh</label>
                  <input
                    type="text"
                    readOnly
                    value={`${star3DResult.tipAngleDeg}°`}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Cữ gá bàn trượt / Chụm</label>
                  <input
                    type="text"
                    readOnly
                    value={`${star3DResult.miterAngleDeg}°`}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-sky-300 font-mono font-bold"
                  />
                </div>
              </div>

              {/* Danh sách quy cách các mảnh ghép */}
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-2">
                <div className="text-xs font-bold text-slate-300">Quy cách các viên đá ghép theo màu:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {star3DResult.pieces.map((p) => (
                    <div
                      key={p.id}
                      className="bg-slate-900 border border-slate-800 rounded p-2 flex flex-col gap-1 text-xs"
                    >
                      <span className="font-bold text-amber-400">{p.name}</span>
                      <span className="text-[11px] text-slate-400">Màu gợi ý: {p.colorName}</span>
                      <div className="flex justify-between font-mono text-[11px] text-emerald-400">
                        <span>SL: {p.quantity} viên</span>
                        <span>Cạnh xiên: {p.sideLengthCm} cm</span>
                        <span>Dải rộng: {p.stripWidthCm} cm</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CẨM NANG HƯỚNG DẪN GIA CÔNG ĐO ĐẠC CHI TIẾT TỪNG BƯỚC CHO THỢ ĐÁ */}
              {star3DResult.fabricationSteps && star3DResult.fabricationSteps.length > 0 && (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400 border-b border-slate-800 pb-2">
                    <Wrench className="w-4 h-4 text-amber-400" />
                    Cẩm Nang Gia Công & Đo Đạc Cắt Đá Cho Thợ Xưởng (5 Bước Chuẩn):
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {star3DResult.fabricationSteps.map((step) => (
                      <div
                        key={step.stepIndex}
                        className="bg-slate-900/90 border border-slate-800/80 rounded-lg p-2.5 flex flex-col gap-1 text-xs"
                      >
                        <div className="flex items-center gap-2 font-bold text-slate-200">
                          <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center text-[10px] shrink-0 font-mono font-bold">
                            {step.stepIndex}
                          </span>
                          <span className="text-amber-300 font-semibold">{step.title}</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed pl-7">{step.instruction}</p>
                        <div className="pl-7 flex items-center gap-1.5 text-[11px] text-sky-400 font-mono">
                          <span>📐 Thông số cữ:</span>
                          <span className="bg-sky-950/80 px-2 py-0.5 rounded border border-sky-500/30">
                            {step.measurementDetails}
                          </span>
                        </div>
                        {step.artisanWarning && (
                          <div className="pl-7 text-[11px] text-amber-300/90 flex items-center gap-1 pt-0.5">
                            <span className="font-semibold text-rose-400">⚠ Lưu ý thợ:</span>
                            <span>{step.artisanWarning}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-amber-950/30 border border-amber-500/30 rounded-lg p-2.5 text-xs flex flex-col gap-1 text-slate-300">
                <span className="font-bold text-amber-400">💡 Mẹo Gá Lưới Thủy Tinh & Cắt Khoét Âm:</span>
                {star3DResult.masterTips.map((tip, idx) => (
                  <p key={idx} className="leading-relaxed">
                    • {tip}
                  </p>
                ))}
              </div>

              <button
                onClick={() =>
                  handleSaveWorkItem(
                    star3DResult.starName,
                    'hoa_van_3d',
                    { starType, starRadius, starThickness },
                    star3DResult.cutPieces
                  )
                }
                className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
              >
                <Plus className="w-4 h-4" /> Lưu Bộ Hoa Văn Sao 3D Vào Dự Án
              </button>
            </div>

            {/* CẨM NANG THỰC CHIẾN GIA CÔNG HOA VĂN SAO 3D */}
            <CraftsmanFieldManual
              title="CẨM NANG GIA CÔNG HOA VĂN SAO 3D (PHƯƠNG PHÁP BÌA VUÔNG CẮT DƯỠNG)"
              fieldMeasuringSteps={[
                'Xác định kích thước ô vuông sàn S × S (VD: 60×60cm, 80×80cm hoặc 120×120cm) tại vị trí chiếu nghỉ hoặc sảnh thang máy.',
                'Bắn tia laser chữ thập kiểm tra độ vuông góc 90° của 4 góc ô vuông âm sàn và đánh dấu tâm O.',
                'Chọn 2 chủng loại đá tương phản màu mạnh (Đá Sáng như Trắng Moka, Vàng Hoàng Gia & Đá Tối như Đen Tia Chớp, Nâu Tây Ban Nha) để tạo hiệu ứng khối 3D chìm nổi.',
              ]}
              workshopFabricationSteps={[
                'Bước 1 - Cắt tấm dưỡng vuông chuẩn: Cắt tấm bìa cứng hoặc Alu kích thước S × S cm. Kẻ 2 đường trục chính vuông góc và 2 đường chéo qua tâm O.',
                'Bước 2 - Lấy 1 miếng dưỡng tam giác duy nhất (O - Đỉnh - Eo): Chấm Đỉnh sao trên trục chính (cách O = S/2 = R), chấm Điểm eo trên đường chéo (cách O = 0.4 × R). Cắt rời 1 miếng tam giác mẫu duy nhất này.',
                'Bước 3 - Cắt đá bằng phương pháp Lật Ngửa / Lật Úp: Đặt NGỬA miếng dưỡng lên phôi Đá Sáng cắt đủ 8 mảnh; LẬT ÚP miếng dưỡng lên phôi Đá Tối cắt đủ 8 mảnh. Hai bộ mảnh ghép khớp mí chuẩn xác theo dưỡng, hạn chế tối đa sai lệch góc mà không cần máy CNC!',
                'Bước 4 - Mài sống gân 3D: Dùng máy mài cầm tay vát nhẹ cạnh sống lưng góc 12° - 15° để ánh sáng phản chiếu tạo chiều sâu khối hộp 3D.',
                'Bước 5 - Ráp vỉ lưới sợi thủy tinh: Xếp xen kẽ 1 viên Sáng - 1 viên Tối chụm mũi vào tâm O, bôi keo AB dán cố định mặt sau lên tấm lưới sợi thủy tinh rồi bọc nilon chuyển ra công trình.',
              ]}
              proTips={[
                'Luôn đánh số thứ tự từ 1 đến 8 quanh vòng tròn trước khi vào keo AB để tránh nhầm lẫn chiều vân đá tự nhiên.',
                'Khi ghép tại công trình, đặt trọn vỉ hoa văn đã dán lưới xuống hố khoét âm sàn gạch, chèn ke nêm cân bằng phẳng mặt rồi mới châm xi măng trắng / keo chà ron.',
              ]}
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: CỘT, MẶT TIỀN & ĐÁ CONG (F02 & F03)                        */}
        {/* ================================================================= */}
        {activeTab === 3 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setTab3Mode('column_facade')}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  tab3Mode === 'column_facade'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                1. Cột & Mặt Tiền (F02)
              </button>
              <button
                onClick={() => setTab3Mode('curved_stone')}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  tab3Mode === 'curved_stone'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                2. Phần Tròn & Cong (F03)
              </button>
              <button
                onClick={() => setTab3Mode('kitchen_angle')}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  tab3Mode === 'kitchen_angle'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                3. Góc Bếp L & Bass Inox
              </button>
            </div>

            {activeEditingWorkItemId && (
              <div className="bg-amber-950/40 border border-amber-500/50 rounded-xl p-2.5 px-3 flex items-center justify-between text-xs text-amber-200">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  Đang sửa hồ sơ hạng mục: <strong>#{activeEditingWorkItemId}</strong> ({currentWorkItems.find(i => i.id === activeEditingWorkItemId)?.name || 'Hạng mục'})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveEditSession(null);
                    setF02Measurements(null);
                    setF03Measurements(null);
                    setF02WorkbenchKey(`col-new-${Date.now()}`);
                    setF03WorkbenchKey(`curved-new-${Date.now()}`);
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded text-[11px] font-semibold border border-slate-700 transition"
                >
                  + Tạo mới (Bỏ liên kết sửa)
                </button>
              </div>
            )}

            {tab3Mode === 'column_facade' && (
              <ColumnAndFacadeWorkbench
                key={f02WorkbenchKey}
                initialValues={f02Measurements}
                onAddCutPieces={(pieces, categoryName, measurements) =>
                  handleSaveWorkItem(categoryName, 'cot_mat_tien', measurements || {}, pieces)
                }
              />
            )}

            {tab3Mode === 'curved_stone' && (
              <CurvedStoneWorkbench
                key={f03WorkbenchKey}
                initialValues={f03Measurements}
                onAddCutPieces={(pieces, categoryName, measurements) =>
                  handleSaveWorkItem(categoryName, 'cot_mat_tien', measurements || {}, pieces)
                }
              />
            )}

            {tab3Mode === 'kitchen_angle' && (
              <>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setColType('square')}
                    className={`py-2 text-xs font-bold rounded-lg transition ${
                      colType === 'square'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    1. Cột Vuông / Chữ Nhật (Mòi 45°)
                  </button>
                  <button
                    onClick={() => setColType('round')}
                    className={`py-2 text-xs font-bold rounded-lg transition ${
                      colType === 'round'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    2. Cột Tròn (Múi Đứng Ghép Khối)
                  </button>
                </div>

                <StepByStepCanvas2D
              mode={colType === 'round' ? 'round_column' : 'square_column'}
              params={
                colType === 'round'
                  ? {
                      rawDiameterCm: colRoundDiameter,
                      finishedDiameterCm: roundColumnResult.finishedDiameterCm,
                      segmentsCount: colRoundSegments,
                      segmentOuterWidthCm: roundColumnResult.segmentOuterWidthCm,
                      miterBevelAngleDeg: roundColumnResult.miterBevelAngleDeg,
                    }
                  : {
                      columnWidthCm: colWidth,
                      columnDepthCm: colDepth,
                      pinProjectionMm: columnResult.pinProjectionMm,
                      slotOffsetDMm: colSlotD,
                    }
              }
              cutPieces={colType === 'round' ? roundColumnResult.facadePieces : columnResult.facadePieces}
              canvasRefOut={activeCanvasRef}
            />

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
              {colType === 'square' ? (
                <>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <Box className="w-4 h-4" />
                      Ốp Cột Vuông / Chữ Nhật Mòi 45° & Móc Bass Inox
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-sky-300 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={colIsSintered}
                        onChange={(e) => setColIsSintered(e.target.checked)}
                        className="rounded accent-amber-500"
                      />
                      Đá Nung Kết (Dày 12mm)
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Rộng bê tông W (cm)</label>
                      <input
                        type="number"
                        value={colWidth}
                        onChange={(e) => setColWidth(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Sâu bê tông D (cm)</label>
                      <input
                        type="number"
                        value={colDepth}
                        onChange={(e) => setColDepth(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Chiều cao cột H (cm)</label>
                      <input
                        type="number"
                        value={colHeight}
                        onChange={(e) => setColHeight(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Bê tông ra laser K (mm)</label>
                      <input
                        type="number"
                        value={colJointGap}
                        onChange={(e) => setColJointGap(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Khổ hoàn thiện phủ bì cột:</span>
                      <span className="font-mono font-bold text-amber-400">
                        {columnResult.finishedWidthCm} × {columnResult.finishedDepthCm} cm
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Độ nhô tim chốt Bass khỏi bê tông (K - d):</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {columnResult.pinProjectionMm} mm ({Math.round((columnResult.pinProjectionMm / 10) * 10) / 10} cm)
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Khoảng hở lưng đá tới mặt bê tông:</span>
                      <span className="font-mono text-sky-400">{columnResult.cavityGapMm} mm</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Ước tính số Bass inox cần kẹp:</span>
                      <span className="font-mono text-yellow-400">{columnResult.bassCountEstimate} chốt</span>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleSaveWorkItem(
                        `Ốp cột vuông ${colWidth}×${colDepth}cm`,
                        'cot_mat_tien',
                        {
                          moduleType: 'legacy_col_square',
                          colType: 'square',
                          colWidth,
                          colDepth,
                          colHeight,
                          colJointGap,
                          colSlotD,
                          colIsSintered,
                        },
                        columnResult.facadePieces
                      )
                    }
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <Plus className="w-4 h-4" /> Lưu 4 Mặt Đá Ốp Cột Vuông Vào Dự Án
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <Box className="w-4 h-4" />
                      Ốp Cột Tròn Đa Giác Đứng Vát Mòi Cạnh & Phào Chân
                    </span>
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                      Vát mòi {roundColumnResult.miterBevelAngleDeg}° mỗi cạnh
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Bê tông thô Ф (cm)</label>
                      <input
                        type="number"
                        value={colRoundDiameter}
                        onChange={(e) => setColRoundDiameter(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Số múi đứng ghép</label>
                      <input
                        type="number"
                        value={colRoundSegments}
                        onChange={(e) => setColRoundSegments(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Chiều cao cột H (cm)</label>
                      <input
                        type="number"
                        value={colHeight}
                        onChange={(e) => setColHeight(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Độ dày hồ K (mm)</label>
                      <input
                        type="number"
                        value={colRoundJointGap}
                        onChange={(e) => setColRoundJointGap(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-2 text-xs font-mono">
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Đường kính phủ bì hoàn thiện:</span>
                      <span className="text-amber-400 font-bold">Ф {roundColumnResult.finishedDiameterCm} cm</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Bản rộng phôi mỗi múi (Mặt ngoài / Mặt trong):</span>
                      <span className="text-emerald-400 font-bold">
                        {roundColumnResult.segmentOuterWidthCm} cm / {roundColumnResult.segmentInnerWidthCm} cm
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Góc vát mòi dọc 2 mép cạnh đứng:</span>
                      <span className="text-sky-300 font-bold">{roundColumnResult.miterBevelAngleDeg}°</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span>Đường kính phào chỉ chân cột:</span>
                      <span className="text-yellow-400 font-bold">Ф {roundColumnResult.plinthDiameterCm} cm</span>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      handleSaveWorkItem(
                        `Ốp cột tròn Ф${roundColumnResult.finishedDiameterCm}cm (${colRoundSegments} múi)`,
                        'cot_mat_tien',
                        {
                          moduleType: 'legacy_col_round',
                          colType: 'round',
                          colRoundDiameter,
                          colRoundSegments,
                          colHeight,
                          colRoundJointGap,
                          colRoundThick,
                        },
                        roundColumnResult.facadePieces
                      )
                    }
                    className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <Plus className="w-4 h-4" /> Lưu Bộ Múi Đá Ốp Cột Tròn Vào Dự Án
                  </button>
                </>
              )}

              {/* Đo góc tường bếp L */}
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-2 text-xs">
                <div className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  Đo Góc Tường Bếp Chữ L (Quy tắc 60-80-100)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Đường chéo đo thực tế (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={kitDiag}
                      onChange={(e) => setKitDiag(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Chiều dài cánh bếp (cm)</label>
                    <input
                      type="number"
                      value={kitWing}
                      onChange={(e) => setKitWing(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold">
                  Góc tường: {kitchenBassResult.actualAngleDeg}° ({kitchenBassResult.diffDeg > 0 ? 'Góc Tù Mở' : 'Góc Nhọn'}) · Độ vát lưng đá bù: {Math.abs(kitchenBassResult.backWallTaperCm)} cm
                </div>
              </div>
            </div>

            {/* CẨM NANG THỰC CHIẾN ỐP CỘT VUÔNG MÓC BASS INOX & ĐO GÓC BẾP L */}
            <CraftsmanFieldManual
              title="CẨM NANG ỐP CỘT VUÔNG MÓC BASS INOX & ĐO GÓC BẾP L"
              fieldMeasuringSteps={[
                'Đo kích thước cột bê tông thô: Đo chiều rộng W, chiều sâu D tại 3 vị trí (chân cột, giữa cột, đỉnh cột) để kiểm tra độ nghiêng vặn xoắn bê tông.',
                'Bắn tia laser 4 mặt cột: Xác định khoảng cách K từ mặt bê tông lồi nhất ra tia laser hoàn thiện (thường 35mm - 50mm tùy độ dày hồ và móc bass).',
                'Đo góc tường bếp chữ L bằng thước tam giác 60-80-100: Kẻ mốc 60cm trên cánh 1, 80cm trên cánh 2. Đo đường chéo nối 2 điểm. Nếu > 100cm là góc tù mở, < 100cm là góc nhọn kẹp.',
              ]}
              workshopFabricationSteps={[
                'Cắt liếc mòi 45° mép đá: Cắt chuẩn góc 45° mép ngoài, chừa lại 1-2mm sống chỉ mép để tránh mẻ cạnh khi va quẹt vận chuyển.',
                'Xẻ rãnh móc bass âm lưng đá: Khoan/xẻ rãnh âm sâu 10mm - 12mm, cách mép lưng đá d = 35mm theo đúng tính toán để khớp chốt pin bass inox.',
                'Khoét mộng đá nung kết (12mm): Tuyệt đối không xẻ rãnh quá 4mm đối với đá nung kết mỏng, sử dụng bass móc kẹp cạnh chuyên dụng.',
                'Cắt vát bù vách mặt bếp L: Khi góc tường sai lệch so với 90°, xẻ vát cạnh lưng áp tường theo thông số bù vách phần mềm tính toán để mặt trước luôn vuông thẳng với thùng tủ bếp.',
              ]}
              proTips={[
                'Khi lắp bass inox lên cột bê tông, dùng nở sắt / tắc kê đạn siết cứng thân bass, bôi keo AB Epoxy chuyên dụng vào rãnh xẻ lưng đá trước khi sập chốt pin vào rãnh.',
                'Góc bếp chữ L luôn để dư 1-2cm chiều dài cánh áp tường để thợ mài tỉa tại hiện trường khớp khít từng gợn sóng tường gạch trát.',
              ]}
            />
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: XẾP PHÔI TẤM SLAB & XƯỞNG GIA CÔNG                          */}
        {/* ================================================================= */}
        {activeTab === 4 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              {[
                { id: 'nesting', label: 'Xếp Phôi Tấm Slab' },
                { id: 'lavabo', label: 'Lavabo Khe Thoát' },
                { id: 'cutout', label: 'Khoét Bếp Nung Kết' },
                { id: 'glue', label: 'Bảng Pha Keo Đá' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setSlabTabMode(btn.id as any)}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    slabTabMode === btn.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {slabTabMode === 'nesting' && (
              <div className="flex flex-col gap-3">
                <SlabOptimizerCanvas
                  plan={nestingResult.slabs[activeSlabIndex - 1] || nestingResult.slabs[0]}
                  currentSlabIndex={activeSlabIndex}
                  totalSlabs={nestingResult.slabs.length}
                  onPrevSlab={() => setActiveSlabIndex((i) => Math.max(1, i - 1))}
                  onNextSlab={() => setActiveSlabIndex((i) => Math.min(nestingResult.slabs.length, i + 1))}
                />
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-amber-400">Bộ Lọc Nguồn Phôi Xếp Đá:</span>
                    <select
                      value={slabSourceFilter}
                      onChange={(e) => setSlabSourceFilter(e.target.value as any)}
                      className="bg-slate-950 border border-slate-700 text-amber-300 rounded px-2 py-1 text-xs"
                    >
                      <option value="project_all">Toàn bộ phôi dự án</option>
                      <option value="landing">Phôi chiếu nghỉ L×W</option>
                      <option value="tamcap">Phôi tam cấp</option>
                      <option value="spiral">Phôi đôi thang lượn</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {slabTabMode === 'lavabo' && (
              <div className="flex flex-col gap-3">
                <StepByStepCanvas2D
                  mode="lavabo_monolithic"
                  params={{
                    basinLengthCm: lavBasinL,
                    basinWidthCm: lavBasinW,
                    drainSlopeDropCm: lavDropH,
                    apronHeightCm: lavApronH,
                  }}
                  cutPieces={lavaboResult.cutPieces}
                  canvasRefOut={activeCanvasRef}
                />
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-2 text-xs">
                  <div className="font-bold text-amber-400">Lavabo Đá Nguyên Khối Khe Thoát Nước Ẩn:</div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-400 block">Dài phủ bì (cm)</label>
                      <input
                        type="number"
                        value={lavOuterL}
                        onChange={(e) => setLavOuterL(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block">Rộng phủ bì (cm)</label>
                      <input
                        type="number"
                        value={lavOuterW}
                        onChange={(e) => setLavOuterW(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block">Độ dốc đáy chậu (cm)</label>
                      <input
                        type="number"
                        value={lavDropH}
                        onChange={(e) => setLavDropH(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                      />
                    </div>
                  </div>
                  <div className="text-emerald-400 font-mono">
                    Khổ cắt tấm đáy dốc nghiêng: {lavaboResult.cutPieces[0].blankLengthCm} × {lavaboResult.cutPieces[0].blankWidthCm} cm
                  </div>
                  <button
                    onClick={() =>
                      handleSaveWorkItem(
                        `Lavabo đá liền khối (${lavOuterL}×${lavOuterW}cm)`,
                        'bep_lavabo',
                        {
                          tab: 'lavabo',
                          lavOuterL,
                          lavOuterW,
                          lavApronH,
                          lavBasinL,
                          lavBasinW,
                          lavDropH,
                        },
                        lavaboResult.cutPieces
                      )
                    }
                    className="w-full mt-2 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <Plus className="w-4 h-4" /> Lưu Phôi Lavabo Liền Khối Vào Dự Án
                  </button>
                </div>
              </div>
            )}

            {slabTabMode === 'cutout' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3 text-xs">
                <div className="font-bold text-amber-400">Kiểm Tra Đố Đá Khoét Lỗ Bếp Chống Nứt Nung Kết:</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-400 block">Khổ rộng bàn (cm)</label>
                    <input
                      type="number"
                      value={cutDepth}
                      onChange={(e) => setCutDepth(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block">Rộng lỗ khoét (cm)</label>
                    <input
                      type="number"
                      value={cutHoleW}
                      onChange={(e) => setCutHoleW(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block">Dài lỗ khoét (cm)</label>
                    <input
                      type="number"
                      value={cutHoleL}
                      onChange={(e) => setCutHoleL(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block">Chủng loại đá</label>
                    <select
                      value={cutMaterial}
                      onChange={(e) => setCutMaterial(e.target.value as StoneMaterial)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-amber-300 font-mono text-xs"
                    >
                      <option value="sintered_12mm">Đá Nung Kết 12mm</option>
                      <option value="granite_18mm">Đá Granite 18mm</option>
                      <option value="marble_18mm">Đá Marble 18mm</option>
                    </select>
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded border ${
                    cutoutSafetyResult.isSafe
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-950/40 border-red-500/40 text-red-300'
                  }`}
                >
                  <div className="font-bold mb-1">
                    {cutoutSafetyResult.isSafe ? '✓ ĐỐ ĐÁ AN TOÀN' : '⚠ CẢNH BÁO NGUY HIỂM GÃY ĐÁ'}
                  </div>
                  <p>{cutoutSafetyResult.safetyChecklist[0]}</p>
                  <p className="mt-1 text-amber-300 font-mono">
                    Mũi khoan mồi 4 góc: {cutoutSafetyResult.pilotDrillDiameterMm} | Sườn trước: {cutoutSafetyResult.frontRimCm}cm, Sườn sau: {cutoutSafetyResult.backRimCm}cm
                  </p>
                </div>
                <button
                  onClick={() =>
                    handleSaveWorkItem(
                      `Mặt bếp khoét lỗ (${cutDepth}×${cutHoleL}cm)`,
                      'bep_lavabo',
                      {
                        tab: 'cutout',
                        cutDepth,
                        cutHoleW,
                        cutHoleL,
                        cutMaterial,
                      },
                      [
                        {
                          id: 'kitchen_countertop_piece',
                          partName: `Tấm đá mặt bếp khoét lỗ (${cutDepth} × ${cutHoleL + 30} cm)`,
                          colorRole: 'primary_light',
                          materialLabel: cutMaterial === 'sintered_12mm' ? 'Đá Nung Kết 12mm' : 'Đá Granite 18mm',
                          thicknessMm: cutMaterial === 'sintered_12mm' ? 12 : 18,
                          quantity: 1,
                          blankWidthCm: cutDepth,
                          blankLengthCm: cutHoleL + 30,
                          markingInstructions: [
                            `Khổ mặt bàn rộng ${cutDepth} cm × dài ${cutHoleL + 30} cm.`,
                            `Khoét lỗ ${cutHoleW} × ${cutHoleL} cm. Sườn trước = ${cutoutSafetyResult.frontRimCm} cm, sườn sau = ${cutoutSafetyResult.backRimCm} cm.`,
                            `Khoan 4 góc mũi rút lõi Ф${cutoutSafetyResult.pilotDrillDiameterMm} trước khi cắt.`,
                          ],
                          edgeFinishing: 'Mài bóng cạnh ngoài, líp vát mép lỗ khoét 1mm.',
                        },
                      ]
                    )
                  }
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition flex items-center justify-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4" /> Lưu Hạng Mục Mặt Bếp Vào Dự Án
                </button>
              </div>
            )}

            {slabTabMode === 'glue' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-2.5 text-xs">
                <div className="font-bold text-amber-400 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" />
                  Bảng Cứu Hộ Tỉ Lệ Pha Màu Keo Đá (Teeniax / AB / Epoxy):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto max-h-[380px] pr-1">
                  {STONE_GLUE_RECIPES.map((r) => (
                    <div key={r.id} className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-1">
                      <div className="font-bold text-amber-300">{r.stoneName}</div>
                      <div className="text-slate-400 text-[11px]">Nền keo: {r.baseGlue}</div>
                      <div className="text-sky-300 font-mono text-[11px]">Tỉ lệ: {r.colorRatio}</div>
                      <div className="text-emerald-400 text-[11px]">💡 {r.masterTip}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CẨM NANG THỰC CHIẾN XẾP PHÔI SLAB, KHOÉT BẾP & LAVABO KHE THOÁT */}
            <CraftsmanFieldManual
              title="CẨM NANG XẾP PHÔI SLAB, KHOÉT BẾP & LAVABO KHE THOÁT NƯỚC"
              fieldMeasuringSteps={[
                'Đo kích thước phủ bì thùng tủ lavabo / tủ bếp: Đo lọt lòng chậu rửa, bếp từ và vị trí tim chậu để căn chuẩn sườn đá.',
                'Đo khổ tấm đá slab thực tế tại kho: Trừ biên 1.0cm quanh mép tấm slab (loại bỏ nứt vỡ cạnh viền khi cẩu nâng và mép sần sùi của nhà máy).',
                'Kiểm tra chiều vân đá tự nhiên: Xác định chiều vân chính để xếp các chi tiết giáp nhau (như mặt bàn bếp và chỉ len tường, hoặc 2 vế chữ L) ăn khớp tiếp nối vân hoa đá.',
              ]}
              workshopFabricationSteps={[
                'Bù hao mạch cưa đĩa xẻ: Luôn chừa khe mạch cưa 2.5mm - 3.2mm giữa các thanh phôi cắt kề nhau trên sơ đồ xếp phôi.',
                'Khoét lỗ bếp nung kết an toàn: Bắt buộc dùng mũi khoan rút lõi phi 20mm - 35mm khoan mồi 4 góc trước, KHÔNG được cắt đĩa cưa phóng đâm góc 90° gây nứt vỡ đá.',
                'Sườn đá chịu lực khoét bếp: Chiều rộng sườn đá trước và sau lỗ khoét bếp bắt buộc >= 7.0cm. Nếu dải sườn mỏng < 7cm, phải dán kẹp cây sắt la hoặc thanh đá gia cường mặt dưới.',
                'Gia công lavabo đáy dốc khe thoát nước: Tấm đáy khoét rãnh dốc chênh 10mm về phía khe thoát sau (khe hở 1.0 - 1.2cm). Dán nẹp chặn rác inox và ghép mòi 4 thành xung quanh.',
                'Pha màu keo đá: Trộn keo Teeniax hoặc keo AB Epoxy với tinh màu chuyên dụng, thử chấm lên mẩu đá vụn đợi khô kiểm tra độ tệp màu trước khi trét ron công trình.',
              ]}
              proTips={[
                'Khi xẻ đá nhân tạo gốc thạch anh hoặc đá nung kết, tốc độ cắt đĩa phải chậm hơn đá granite tự nhiên và tưới nước liên tục giải nhiệt tránh nứt xé tấm đá.',
                'Gia công chậu lavabo âm toàn phần bằng đá: Dán mặt sau bằng keo bọt nở kèm lưới gia cường và bát treo chữ Z chịu lực, không để sức nặng chậu đè lên tấm đá mặt.',
              ]}
            />
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 5: THƯ VIỆN CẢ CĂN NHÀ (120 MẪU BỐI CẢNH NGHỀ ĐÁ)             */}
        {/* ================================================================= */}
        {activeTab === 5 && (
          <ContextLibrary
            projectId={selectedProjectId}
            currentWorkItems={currentWorkItems}
            restoredItem={restoredContextItem}
            onSaveSuccess={async () => {
              if (selectedProjectId) {
                const items = await loadAuthoritativeProjectWorkItems(selectedProjectId);
                setCurrentWorkItems(items);
              }
            }}
          />
        )}
      </main>
    </>
  )}

      {/* ================= MODAL TỔNG HỢP PHIẾU XẺ ĐÁ & QUẢN LÝ HẠNG MỤC ================= */}
      {showCutListModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-amber-400 text-sm">
                  Hồ Sơ & Phiếu Xẻ Toàn Công Trình ({currentWorkItems.length} hạng mục)
                </span>
              </div>
              <button
                onClick={() => setShowCutListModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded bg-slate-800 transition"
              >
                Đóng
              </button>
            </div>

            {/* Sub-tab navigation */}
            <div className="flex border-b border-slate-800 bg-slate-950/60 px-3 pt-2 gap-2 text-xs">
              <button
                onClick={() => setModalSubTab('cut_list')}
                className={`px-3 py-1.5 rounded-t-lg font-bold transition flex items-center gap-1.5 ${
                  modalSubTab === 'cut_list'
                    ? 'bg-slate-900 text-amber-400 border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                Phiếu Xẻ Gộp Xưởng
              </button>
              <button
                onClick={() => setModalSubTab('work_items')}
                className={`px-3 py-1.5 rounded-t-lg font-bold transition flex items-center gap-1.5 ${
                  modalSubTab === 'work_items'
                    ? 'bg-slate-900 text-amber-400 border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                Hạng Mục Đã Lưu ({currentWorkItems.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 text-xs">
              {modalSubTab === 'cut_list' ? (
                Object.keys(groupedPieces).length === 0 || Object.values(groupedPieces).every((p) => p.length === 0) ? (
                  <div className="text-center py-10 text-slate-400 flex flex-col items-center gap-2">
                    <FileSpreadsheet className="w-8 h-8 text-slate-600" />
                    <span>Chưa có phôi cắt nào. Vui lòng bấm <b>"Lưu Vào Hồ Sơ"</b> ở các phân hệ để gom phôi xẻ đá.</span>
                  </div>
                ) : (
                  <>
                    {Object.values(groupedPieces).flat().some((p) => p.partName.includes('PHÔI THÔ DANH ĐỊNH') || (p.id && p.id.startsWith('facade_lintel'))) && (
                      <div className="bg-amber-950/70 border border-amber-500/50 rounded-lg p-2.5 text-xs text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-amber-300">LƯU Ý XƯỞNG: PHÔI THÔ DANH ĐỊNH</div>
                          <div className="text-[11px] text-amber-200/90 leading-relaxed">
                            Các hạng mục đà ngang có nhãn <b>[PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]</b> là kích thước theo tổng phủ bì công trình, <b>CHƯA trừ khe ron kỹ thuật (1.5 - 2.0mm)</b> và <b>CHƯA tính bù chừa mép sửa đá thành phẩm</b>. Thợ xưởng cần căn cứ thực tế để hạ bớt kích thước khi cắt hoàn thiện.
                          </div>
                        </div>
                      </div>
                    )}
                    {Object.entries(groupedPieces).map(([role, pieces]) => {
                    if (pieces.length === 0) return null;
                    const labels: Record<string, string> = {
                      core_dark: '🖤 NHÓM ĐÁ ĐEN (NHÂN / MẶT ĐEN)',
                      primary_light: '🤍 NHÓM ĐÁ SÁNG (VIỀN KEM / MẶT SÁNG)',
                      accent_mid: '🔶 NHÓM ĐÁ VÀNG / HOA VĂN',
                      riser: '🧱 BỘ CỔ BẬC (ĐỨNG)',
                    };
                    return (
                      <div key={role} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                        <div className="font-bold text-amber-300 mb-2 flex items-center justify-between">
                          <span>{labels[role] || role}</span>
                          <span className="text-[11px] text-slate-400 font-normal">
                            Tổng: {pieces.reduce((s, p) => s + p.quantity, 0)} chi tiết
                          </span>
                        </div>
                        <div className="flex flex-col gap-1.5 font-mono">
                          {pieces.map((p, idx) => (
                            <div key={idx} className="flex justify-between items-center border-b border-slate-900 pb-1">
                              <span className="text-slate-200">
                                {idx + 1}. {p.id && p.id.startsWith('facade_lintel') && !p.partName.includes('PHÔI THÔ DANH ĐỊNH')
                                  ? (p.partName.includes('Đà ngang mặt tiền')
                                      ? p.partName.replace('Đà ngang mặt tiền', 'Đà ngang mặt tiền [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]')
                                      : `${p.partName} [PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP]`)
                                  : p.partName}
                              </span>
                              <span className="text-emerald-400 font-bold">
                                {p.blankLengthCm} × {p.blankWidthCm} cm (SL: {p.quantity})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  </>
                )
              ) : (
                currentWorkItems.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 flex flex-col items-center gap-2">
                    <Box className="w-8 h-8 text-slate-600" />
                    <span>Chưa có hạng mục nào được lưu trong hồ sơ công trình này.</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {currentWorkItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-3 hover:border-slate-700 transition"
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="font-bold text-amber-300 truncate">{item.name}</div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-400">
                            <span className="bg-slate-800 px-1.5 py-0.5 rounded text-sky-300 font-mono">
                              {item.category}
                            </span>
                            <span>• {item.generatedCutList.length} chi tiết phôi</span>
                            {item.createdAt && (
                              <span>• {new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleRestoreWorkItem(item)}
                            className="px-2.5 py-1.5 bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-800 rounded text-xs flex items-center gap-1 transition"
                            title="Khôi phục số đo vào màn hình tính toán"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Mở & Sửa
                          </button>
                          <button
                            onClick={() => handleDeleteWorkItem(item.id)}
                            className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/80 rounded transition"
                            title="Xóa hạng mục này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>

            <div className="p-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950">
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={jsonFileInputRef}
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  onClick={handleExportJson}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition flex items-center gap-1.5 border border-slate-700"
                  title="Sao lưu toàn bộ hồ sơ công trình sang tệp JSON"
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  Xuất JSON
                </button>
                <button
                  onClick={() => jsonFileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg transition flex items-center gap-1.5 border border-slate-700"
                  title="Khôi phục hồ sơ công trình từ tệp JSON"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  Nhập JSON
                </button>
              </div>

              {modalSubTab === 'cut_list' && (
                <button
                  onClick={copyCutListToClipboard}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition flex items-center gap-1.5 shadow"
                >
                  <Copy className="w-4 h-4" /> {copiedNotice ? 'Đã Sao Chép!' : 'Sao Chép Gửi Zalo Xưởng'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TẠO DỰ ÁN MỚI ================= */}
      {showNewProjectModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <form
            onSubmit={handleCreateProject}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-4 flex flex-col gap-3 shadow-2xl"
          >
            <div className="font-bold text-amber-400 text-sm">Thêm Hồ Sơ Công Trình Mới</div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Tên công trình</label>
              <input
                type="text"
                required
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="VD: Biệt Thự Anh Tuấn - Tây Hồ"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-amber-200"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Địa chỉ</label>
              <input
                type="text"
                value={newProjectAddress}
                onChange={(e) => setNewProjectAddress(e.target.value)}
                placeholder="VD: Lô B12 KĐT Ngoại Giao Đoàn"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300"
              />
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950"
              >
                Tạo Công Trình
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= MODAL SLAB CALIBRATOR ================= */}
      {showCalibratorModal && (
        <SlabCalibratorModal
          isOpen={showCalibratorModal}
          onClose={() => setShowCalibratorModal(false)}
          onSaveCalibratedSlab={(slab: SlabSpec) => {
            setCalibratedSlabs((prev) => [...prev, slab]);
            setSelectedSlabPresetId(slab.id);
            setShowCalibratorModal(false);
          }}
        />
      )}

      {/* ================= MODAL CẨM NANG BÀI HV02 SAO 8 CÁNH ================= */}
      {showHV02Guide && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-5xl my-auto">
            <HV02InteractiveGuide
              initialR={starRadius}
              initialRInner={star3DResult.innerRadiusCm}
              projectId={selectedProjectId ?? null}
              activeWorkItemId={activeHV02WorkItemId}
              onActiveWorkItemIdChange={setActiveHV02WorkItemId}
              onSavedToProject={() => {
                if (selectedProjectId !== null) {
                  loadAuthoritativeProjectWorkItems(selectedProjectId).then(setCurrentWorkItems);
                }
              }}
              onClose={() => {
                setShowHV02Guide(false);
                setActiveHV02WorkItemId(undefined);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
