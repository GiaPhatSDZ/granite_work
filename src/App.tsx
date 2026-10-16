// src/App.tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Copy,
  Check,
  Plus,
  Printer,
  Compass,
  Layers,
  Ruler,
  TrendingUp,
  Box,
  Flame,
  FileSpreadsheet,
  Camera,
  Wrench,
  ShieldAlert,
  Scissors,
} from 'lucide-react';
import { db, createNewProject, addWorkItem } from './db/stoneDb';
import type { ProjectRecord, WorkItemRecord, StoneCutPiece, StoneMaterial, SlabSpec, VeinDirection } from './types/stone';
import {
  calcTamCapSteps,
  calcCircularTamCap,
  calcLandingWithCore,
  calcCurvedStairTread6Params,
} from './engine/math/stoneGeometry';
import {
  calcFishboneCurveSlab,
  calc3DPatternAndJig,
  calcKitchenAndColumnBass,
} from './engine/math/fieldModules';
import {
  calcStairElevationAndRiserSection,
  calcMonolithicLavabo,
  checkKitchenCutoutSafety,
  STONE_GLUE_RECIPES,
} from './engine/math/workshopAndElevation';
import { optimizeSlabLayout, STANDARD_SLAB_PRESETS } from './engine/math/slabNesting';
import { Landing3DViewer } from './components/cad/Landing3DViewer';
import { StepByStepCanvas2D } from './components/cad/StepByStepCanvas2D';
import { SlabOptimizerCanvas } from './components/cad/SlabOptimizerCanvas';
import { SlabCalibratorModal } from './components/cad/SlabCalibratorModal';

export function App() {
  // ================= Quản lý Dự án & Hồ sơ (Dexie.js) =================
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [showNewProjectModal, setShowNewProjectModal] = useState<boolean>(false);
  const [newProjectName, setNewProjectName] = useState<string>('');
  const [newProjectAddress, setNewProjectAddress] = useState<string>('');
  const [newProjectDate, setNewProjectDate] = useState<string>(new Date().toISOString().slice(0, 10));

  // Modal Tổng hợp phiếu xẻ đá toàn công trình
  const [showCutListModal, setShowCutListModal] = useState<boolean>(false);
  const [currentWorkItems, setCurrentWorkItems] = useState<WorkItemRecord[]>([]);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Điều hướng 8 Phân hệ
  const [activeTab, setActiveTab] = useState<number>(0);
  const activeCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
      db.workItems.where('projectId').equals(selectedProjectId).toArray().then(setCurrentWorkItems);
    }
  }, [selectedProjectId]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const newId = await createNewProject(newProjectName, newProjectDate, newProjectAddress);
    setNewProjectName('');
    setNewProjectAddress('');
    setShowNewProjectModal(false);
    await loadProjects();
    setSelectedProjectId(newId);
  };

  // ================= STATE CHO CÁC PHÂN HỆ TÍNH TOÁN =================
  // 1. Chiếu nghỉ 2D & 3D
  const [cnMode, setCnMode] = useState<1 | 2 | 3>(2);
  const [cnWidth, setCnWidth] = useState<number>(90);
  const [cnBorder, setCnBorder] = useState<number>(18);
  const [hasCoreIn3Steps, setHasCoreIn3Steps] = useState<boolean>(true);
  const [cnViewType, setCnViewType] = useState<'3d' | '2d_plan' | '2d_explode'>('3d');

  // 2. Tam cấp thẳng & Cắt mòi 45°
  const [tcRawRun, setTcRawRun] = useState<number>(56);
  const [tcStepCount, setTcStepCount] = useState<number>(2);
  const [tcMortar, setTcMortar] = useState<number>(3.0);
  const [tcNosing, setTcNosing] = useState<number>(2.0);
  const [tcOverlap, setTcOverlap] = useState<number>(0.5);
  const [tcLength, setTcLength] = useState<number>(200);
  const [tcMiter, setTcMiter] = useState<0 | 1 | 2>(2);
  const [tcViewMode, setTcViewMode] = useState<'section' | 'miter45'>('section');

  // 3. Cao độ cầu thang & Mặt cắt đứng Cổ bậc
  const [stairTotalHeight, setStairTotalHeight] = useState<number>(360);
  const [stairSteps, setStairSteps] = useState<number>(21);
  const [stairTreadThick, setStairTreadThick] = useState<number>(2.0);
  const [stairRiserThick, setStairRiserThick] = useState<number>(1.8);
  const [stairRiserMethod, setStairRiserMethod] = useState<'under_tread' | 'full_height'>('under_tread');
  const [stairWidth, setStairWidth] = useState<number>(90);

  // 4. Tam cấp tròn
  const [tcRadiusRaw, setTcRadiusRaw] = useState<number>(100);
  const [tcRoundRun, setTcRoundRun] = useState<number>(28);
  const [tcRoundSegments, setTcRoundSegments] = useState<number>(4);

  // 5. Mâm xéo & Thang lượn
  const [mxType, setMxType] = useState<'winder' | 'spiral'>('winder');
  const [mxW, setMxW] = useState<number>(90);
  const [spAB, setSpAB] = useState<number>(95);
  const [spCD, setSpCD] = useState<number>(96);
  const [spAC, setSpAC] = useState<number>(15);
  const [spBD, setSpBD] = useState<number>(36);
  const [spAD, setSpAD] = useState<number>(105);
  const [spF, setSpF] = useState<number>(2.5);

  // 6. Dây xương cá
  const [fbChord, setFbChord] = useState<number>(150);
  const [fbOffsets, setFbOffsets] = useState<number[]>([16, 24, 31, 29, 21, 18]);

  // 7. Hoa văn 3D
  const [d3Type, setD3Type] = useState<'hex_cube_3d' | 'nested_diamond_2d'>('hex_cube_3d');
  const [d3Size, setD3Size] = useState<number>(20);

  // 8. Bếp L & Bass cột
  const [kitDiag, setKitDiag] = useState<number>(101.5);
  const [kitWing, setKitWing] = useState<number>(200);
  const [colLaserK, setColLaserK] = useState<number>(45);
  const [colSlotD, setColSlotD] = useState<number>(10);
  const [isSintered, setIsSintered] = useState<boolean>(true);

  // 9. Xưởng gia công: Lavabo & Khoét Bếp
  const [wsMode, setWsMode] = useState<'lavabo' | 'cutout' | 'glue'>('lavabo');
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

  // 10. Tối ưu xếp tấm đá (Slab Nesting & Homography Calibrator)
  const [selectedSlabPresetId, setSelectedSlabPresetId] = useState<string>('granite_280x60');
  const [customSlabL, setCustomSlabL] = useState<number>(280);
  const [customSlabW, setCustomSlabW] = useState<number>(60);
  const [customMargin, setCustomMargin] = useState<number>(1.0);
  const [customKerf, setCustomKerf] = useState<number>(2.5);
  const [slabVeinPolicy, setSlabVeinPolicy] = useState<VeinDirection>('random');
  const [activeSlabIndex, setActiveSlabIndex] = useState<number>(1);
  const [showCalibratorModal, setShowCalibratorModal] = useState<boolean>(false);
  const [calibratedSlabs, setCalibratedSlabs] = useState<SlabSpec[]>([]);
  const [slabSourceFilter, setSlabSourceFilter] = useState<'project_all' | 'landing' | 'tamcap' | 'spiral'>('project_all');

  // ================= TÍNH TOÁN KẾT QUẢ CHO TỪNG PHÂN HỆ =================
  const landingResult = useMemo(
    () =>
      calcLandingWithCore({
        landingWidthCm: cnWidth,
        borderWidthCm: cnBorder,
        nosingCm: 2.0,
        overlapCm: 2.0,
        stepMode: cnMode,
      }),
    [cnWidth, cnBorder, cnMode]
  );

  const tamCapResult = useMemo(
    () =>
      calcTamCapSteps({
        rawRunCm: tcRawRun,
        stepCount: tcStepCount,
        mortarOffsetCm: tcMortar,
        nosingCm: tcNosing,
        overlapCm: tcOverlap,
        lengthL3Cm: tcLength,
        miterCorners: tcMiter,
      }),
    [tcRawRun, tcStepCount, tcMortar, tcNosing, tcOverlap, tcLength, tcMiter]
  );

  const elevationResult = useMemo(
    () =>
      calcStairElevationAndRiserSection({
        totalFloorHeightCm: stairTotalHeight,
        stepCount: stairSteps,
        treadThicknessCm: stairTreadThick,
        riserThicknessCm: stairRiserThick,
        riserInstallMethod: stairRiserMethod,
        stairWidthCm: stairWidth,
      }),
    [stairTotalHeight, stairSteps, stairTreadThick, stairRiserThick, stairRiserMethod, stairWidth]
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

  const spiralResult = useMemo(
    () =>
      calcCurvedStairTread6Params({
        lenFrontAB: spAB,
        lenBackCD: spCD,
        innerSmallAC: spAC,
        outerBigBD: spBD,
        diagAD: spAD,
        camberFCm: spF,
        nosingCm: 2.0,
        overlapCm: 2.0,
      }),
    [spAB, spCD, spAC, spBD, spAD, spF]
  );

  const fishboneResult = useMemo(
    () =>
      calcFishboneCurveSlab({
        chordLengthAbCm: fbChord,
        measuredOffsetsCm: fbOffsets,
        addMarginCm: 2.0,
      }),
    [fbChord, fbOffsets]
  );

  const patternResult = useMemo(
    () => calc3DPatternAndJig({ patternType: d3Type, sizeCm: d3Size }),
    [d3Type, d3Size]
  );

  const kitchenBassResult = useMemo(
    () =>
      calcKitchenAndColumnBass({
        measuredDiagCm: kitDiag,
        wingLengthCm: kitWing,
        laserDistKMm: colLaserK,
        slotOffsetDMm: colSlotD,
        isSinteredStone: isSintered,
      }),
    [kitDiag, kitWing, colLaserK, colSlotD, isSintered]
  );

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

  // Cấu hình tấm đá được chọn
  const currentSlabSpec: SlabSpec = useMemo(() => {
    const foundCalibrated = calibratedSlabs.find((s) => s.id === selectedSlabPresetId);
    if (foundCalibrated) return foundCalibrated;

    const foundPreset = STANDARD_SLAB_PRESETS.find((s) => s.id === selectedSlabPresetId);
    if (foundPreset) {
      return {
        ...foundPreset,
        veinDirection: slabVeinPolicy,
      };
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

  // Danh sách phôi đưa vào máy xếp đá
  const piecesToNest: StoneCutPiece[] = useMemo(() => {
    if (slabSourceFilter === 'landing') return landingResult.cutPieces;
    if (slabSourceFilter === 'tamcap') return tamCapResult.cutPieces;
    if (slabSourceFilter === 'spiral') {
      return [
        {
          id: 'spiral_tread_nested',
          partName: 'Phôi đôi bậc thang lượn (2 bậc)',
          colorRole: 'primary_light',
          quantity: 1,
          blankWidthCm: spiralResult.doubleNestedSlabWidthCm,
          blankLengthCm: spiralResult.slabLengthCm,
          markingInstructions: [
            `Đầu nhỏ AC: ${spiralResult.cutSmallCm}cm, Đầu to BD: ${spiralResult.cutBigCm}cm`,
          ],
          edgeFinishing: 'Mài bóng cạnh mũi cung ngoài, giật gối cổ trong',
        },
      ];
    }

    // project_all: gom hết từ currentWorkItems
    const allProjPieces: StoneCutPiece[] = [];
    currentWorkItems.forEach((it) => {
      allProjPieces.push(...it.generatedCutList);
    });

    if (allProjPieces.length > 0) return allProjPieces;

    // Nếu công trình chưa lưu mục nào: lấy phôi của Chiếu nghỉ làm mẫu trực quan
    return landingResult.cutPieces;
  }, [slabSourceFilter, currentWorkItems, landingResult, tamCapResult, spiralResult]);

  // Kết quả tối ưu xếp phôi tấm đá (chạy 3 chiến lược song song)
  const nestingResult = useMemo(() => {
    return optimizeSlabLayout(piecesToNest, currentSlabSpec);
  }, [piecesToNest, currentSlabSpec]);

  // Lưu hạng mục hiện tại vào dự án
  const handleSaveCurrentItem = async (categoryName: string, cutList: StoneCutPiece[]) => {
    if (!selectedProjectId) {
      alert('Vui lòng tạo hoặc chọn một Công Trình trước khi lưu!');
      return;
    }
    await addWorkItem({
      projectId: selectedProjectId,
      name: `${categoryName} (${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`,
      category: 'chieu_nghi_nhan_3d',
      inputMeasurements: { cnWidth, cnBorder, cnMode },
      generatedCutList: cutList,
    });
    const items = await db.workItems.where('projectId').equals(selectedProjectId).toArray();
    setCurrentWorkItems(items);
    alert(`Đã lưu "${categoryName}" vào hồ sơ công trình thành công!`);
  };

  // Tổng hợp toàn bộ phôi đá trong công trình gom theo màu
  const groupedPieces = useMemo(() => {
    const list: StoneCutPiece[] = [];
    currentWorkItems.forEach((it) => {
      list.push(...it.generatedCutList);
    });

    const groups: Record<string, StoneCutPiece[]> = {
      core_dark: [],
      primary_light: [],
      accent_mid: [],
      riser: [],
    };

    list.forEach((p) => {
      if (groups[p.colorRole]) {
        groups[p.colorRole].push(p);
      } else {
        groups.primary_light.push(p);
      }
    });

    return groups;
  }, [currentWorkItems]);

  const copyCutListToClipboard = () => {
    let text = `📋 BẢNG TỔNG HỢP PHÔI ĐÁ CẮT - CÔNG TRÌNH: ${projects.find((p) => p.id === selectedProjectId)?.name || 'Chưa đặt tên'}\n`;
    text += `Ngày xuất phiếu: ${new Date().toLocaleDateString('vi-VN')}\n`;
    text += `==============================================\n\n`;

    const labels: Record<string, string> = {
      core_dark: '🖤 NHÓM ĐÁ ĐEN (NHÂN / MẶT ĐEN)',
      primary_light: '🤍 NHÓM ĐÁ SÁNG (VIỀN KEM / MẶT BẬC SÁNG)',
      accent_mid: '🔶 NHÓM ĐÁ VÀNG / TRUNG GIAN',
      riser: '🧱 BỘ CỔ BẬC (ĐỨNG)',
    };

    Object.entries(groupedPieces).forEach(([role, pieces]) => {
      if (pieces.length === 0) return;
      text += `[${labels[role] || role}]\n`;
      pieces.forEach((p, idx) => {
        text += `${idx + 1}. ${p.partName}: Dài ${p.blankLengthCm}cm × Rộng ${p.blankWidthCm}cm (SL: ${p.quantity})\n`;
        text += `   - Gia công: ${p.edgeFinishing}\n`;
        if (p.markingInstructions?.length) {
          text += `   - Lấy dấu: ${p.markingInstructions[0]}\n`;
        }
      });
      text += '\n';
    });

    navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  // 📸 Chức năng xuất ảnh bản vẽ + phiếu cắt đá (PNG) gửi Zalo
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
    outCtx.drawImage(srcCanvas, 0, 0);

    outCtx.fillStyle = '#111827';
    outCtx.fillRect(0, srcCanvas.height, w, bannerH);
    outCtx.strokeStyle = '#f59e0b';
    outCtx.lineWidth = 4;
    outCtx.strokeRect(4, srcCanvas.height + 4, w - 8, bannerH - 8);

    outCtx.fillStyle = '#f59e0b';
    outCtx.font = 'bold 24px sans-serif';
    outCtx.fillText('📐 THỢ ĐÁ CAD PRO — PHIẾU XẺ ĐÁ GỬI XƯỞNG', 20, srcCanvas.height + 38);

    outCtx.fillStyle = '#38bdf8';
    outCtx.font = '18px sans-serif';
    const projName = projects.find((p) => p.id === selectedProjectId)?.name || 'Công Trình Thực Chiến';
    outCtx.fillText(`Công trình: ${projName} | Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`, 20, srcCanvas.height + 70);

    outCtx.fillStyle = '#34d399';
    outCtx.font = 'bold 18px monospace';
    outCtx.fillText('✓ Chuẩn xác từng milimet • Đã cộng lơi mũi, gối cổ & trừ hao lưỡi cắt', 20, srcCanvas.height + 105);

    const link = document.createElement('a');
    link.download = `Phieu_Cat_Da_${Date.now()}.png`;
    link.href = outCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans pb-16">
      {/* ================= HEADER CÔNG TRÌNH ================= */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-3 py-2.5 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-black text-slate-950 text-base shadow">
            CAD
          </div>
          <div>
            <h1 className="text-sm font-black tracking-wide text-amber-400 uppercase leading-none">
              Thợ Đá CAD Pro
            </h1>
            <p className="text-[10px] text-slate-400 mt-0.5">Hệ Thống Thiết Kế & Xẻ Phôi Thực Chiến (PWA Offline)</p>
          </div>
        </div>

        {/* Thanh chọn hồ sơ công trình & Xuất ảnh Zalo */}
        <div className="flex items-center gap-1.5">
          <select
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(Number(e.target.value))}
            className="bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-400 max-w-[140px] truncate"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowNewProjectModal(true)}
            className="p-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold transition shadow"
            title="Tạo Công Trình Mới"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            onClick={exportCanvasWithTicketPng}
            className="p-1.5 bg-sky-600 hover:bg-sky-500 text-slate-950 rounded-lg font-bold transition shadow"
            title="Xuất Ảnh Bản Vẽ + Phiếu Cắt Đá Gửi Zalo"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowCutListModal(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 rounded-lg text-xs font-black transition shadow"
            title="Phiếu Cắt Toàn Công Trình"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Phiếu Xẻ Đá</span>
          </button>
        </div>
      </header>

      {/* ================= THANH MENU 8 PHÂN HỆ ================= */}
      <div className="bg-slate-900 border-b border-slate-800 px-2 py-1.5 overflow-x-auto flex gap-1.5 scrollbar-none sticky top-[49px] z-40">
        {[
          { label: 'Chiếu Nghỉ 2D/3D', icon: Box },
          { label: 'Tam Cấp & Mòi 45°', icon: Ruler },
          { label: 'Cao Độ & Cổ Bậc', icon: TrendingUp },
          { label: 'Tam Cấp Tròn', icon: Compass },
          { label: 'Mâm Xéo & Lượn', icon: Compass },
          { label: 'Dây Xương Cá', icon: Layers },
          { label: 'Hoa Văn 3D', icon: Compass },
          { label: 'Bếp L & Bass Cột', icon: Flame },
          { label: 'Xưởng Gia Công', icon: Wrench },
          { label: 'Xếp Phôi Tấm Slab', icon: Scissors },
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
        {/* ================= TAB 0: CHIẾU NGHỈ 2D & 3D INTERACTIVE ================= */}
        {activeTab === 0 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setCnMode(1)}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  cnMode === 1 ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                1 Bậc Phẳng
              </button>
              <button
                onClick={() => setCnMode(2)}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  cnMode === 2 ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                2 Bậc Tam Giác
              </button>
              <button
                onClick={() => setCnMode(3)}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  cnMode === 3 ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                3 Bậc Mâm Xéo
              </button>
            </div>

            {cnMode === 3 && (
              <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-300 font-bold">Mâm 3 bậc: Có gắn Nhân Đen ở giữa?</span>
                <button
                  onClick={() => setHasCoreIn3Steps(!hasCoreIn3Steps)}
                  className={`px-3 py-1 rounded-lg font-bold border transition ${
                    hasCoreIn3Steps
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {hasCoreIn3Steps ? '✓ Có Nhân Đen (Lệch 13.2 / 30.4cm)' : 'Trơn (Không nhân)'}
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setCnViewType('3d')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition ${
                  cnViewType === '3d'
                    ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                🧊 Mô Hình 3D Nhấc Bậc
              </button>
              <button
                onClick={() => setCnViewType('2d_plan')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition ${
                  cnViewType === '2d_plan'
                    ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                📐 Mặt Bằng 2D Ráp Xong
              </button>
              <button
                onClick={() => setCnViewType('2d_explode')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition ${
                  cnViewType === '2d_explode'
                    ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                ✂️ Bóc Phôi 2D (Lơi/Gối)
              </button>
            </div>

            {cnViewType === '3d' ? (
              <Landing3DViewer
                stepMode={cnMode}
                landingWidthCm={cnWidth}
                borderWidthCm={cnBorder}
                riserHeightCm={16}
              />
            ) : (
              <StepByStepCanvas2D
                mode={cnViewType === '2d_plan' ? 'landing_plan' : 'landing_explode'}
                params={{
                  landingWidthCm: cnWidth,
                  borderWidthCm: cnBorder,
                  stepMode: cnMode,
                  hasCoreIn3Steps,
                }}
                cutPieces={landingResult.cutPieces}
                canvasRefOut={activeCanvasRef}
              />
            )}

            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-slate-300">Rộng ô chiếu nghỉ vuông (W):</span>
                  <span className="text-amber-400 font-mono text-sm">{cnWidth} cm</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="140"
                  value={cnWidth}
                  onChange={(e) => setCnWidth(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-slate-300">Bản rộng viền đá kem (V):</span>
                  <span className="text-amber-400 font-mono text-sm">{cnBorder} cm</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="30"
                  value={cnBorder}
                  onChange={(e) => setCnBorder(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <button
                onClick={() => handleSaveCurrentItem(`Chiếu nghỉ ${cnMode} bậc`, landingResult.cutPieces)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 1: TAM CẤP & MÒI 45° ================= */}
        {activeTab === 1 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setTcViewMode('section')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  tcViewMode === 'section' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                📏 Mặt Cắt Chia Bậc (56 vs 59cm)
              </button>
              <button
                onClick={() => setTcViewMode('miter45')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  tcViewMode === 'miter45' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                📐 Mặt Bằng Góc Mòi 45° L/U
              </button>
            </div>

            <StepByStepCanvas2D
              mode={tcViewMode === 'section' ? 'tam_cap_section' : 'tam_cap_miter45'}
              params={{
                rawRunCm: tcRawRun,
                stepCount: tcStepCount,
                mortarOffsetCm: tcMortar,
                nosingCm: tcNosing,
                overlapCm: tcOverlap,
                cutWidthCm: tamCapResult.cutWidthCm,
                outerLenCm: tamCapResult.cutPieces[0]?.blankLengthCm || 260,
              }}
              cutPieces={tamCapResult.cutPieces}
              canvasRefOut={activeCanvasRef}
            />

            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Khoảng gạch thô (cm):
                  </label>
                  <input
                    type="number"
                    value={tcRawRun}
                    onChange={(e) => setTcRawRun(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Số bậc chia:
                  </label>
                  <input
                    type="number"
                    value={tcStepCount}
                    onChange={(e) => setTcStepCount(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">Hồ dầu (cm):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={tcMortar}
                    onChange={(e) => setTcMortar(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">Lơi mũi (cm):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={tcNosing}
                    onChange={(e) => setTcNosing(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">Gối cổ (cm):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={tcOverlap}
                    onChange={(e) => setTcOverlap(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">Dài Cổ 3 (cm):</label>
                  <input
                    type="number"
                    value={tcLength}
                    onChange={(e) => setTcLength(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">Kiểu góc mòi:</label>
                  <select
                    value={tcMiter}
                    onChange={(e) => setTcMiter(Number(e.target.value) as 0 | 1 | 2)}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-300 font-bold px-2 py-1 rounded text-xs"
                  >
                    <option value={0}>Bậc Thẳng (0 góc xéo)</option>
                    <option value={1}>Chữ L (1 đầu xéo 45°)</option>
                    <option value={2}>Chữ U (2 đầu xéo 45°)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
                <span className="text-slate-400">Khổ đá cắt mặt bậc (R):</span>
                <span className="font-mono text-emerald-400 font-black text-sm">
                  {tamCapResult.cutWidthCm} cm
                </span>
              </div>

              <button
                onClick={() => handleSaveCurrentItem('Tam cấp thẳng / Mòi 45°', tamCapResult.cutPieces)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 2: CAO ĐỘ CẦU THANG & MẶT CẮT CỔ BẬC ================= */}
        {activeTab === 2 && (
          <div className="flex flex-col gap-3">
            <StepByStepCanvas2D
              mode="stair_riser_section"
              params={{
                totalFloorHeightCm: stairTotalHeight,
                stepCount: stairSteps,
                treadThicknessCm: stairTreadThick,
                riserThicknessCm: stairRiserThick,
                riserInstallMethod: stairRiserMethod,
              }}
              cutPieces={[elevationResult.riserPiece]}
              canvasRefOut={activeCanvasRef}
            />

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Tổng chiều cao sàn (cm):
                  </label>
                  <input
                    type="number"
                    value={stairTotalHeight}
                    onChange={(e) => setStairTotalHeight(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Tổng số bậc ($N$ bậc):
                  </label>
                  <input
                    type="number"
                    value={stairSteps}
                    onChange={(e) => setStairSteps(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">
                    Độ dày đá mặt (cm):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={stairTreadThick}
                    onChange={(e) => setStairTreadThick(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">
                    Độ dày đá cổ (cm):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={stairRiserThick}
                    onChange={(e) => setStairRiserThick(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block mb-1">
                    Rộng vế thang (cm):
                  </label>
                  <input
                    type="number"
                    value={stairWidth}
                    onChange={(e) => setStairWidth(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  Kiểu lắp cổ bậc:
                </label>
                <select
                  value={stairRiserMethod}
                  onChange={(e) => setStairRiserMethod(e.target.value as 'under_tread' | 'full_height')}
                  className="w-full bg-slate-950 border border-slate-700 text-amber-300 font-bold px-2 py-1.5 rounded-lg text-xs"
                >
                  <option value="under_tread">Cổ nằm dưới mặt bậc (Trừ độ dày đá)</option>
                  <option value="full_height">Cổ chạy suốt chiều cao bậc</option>
                </select>
              </div>

              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-xs">
                <span>Chiều cao đá cổ bậc thực cắt:</span>
                <span className="font-mono text-emerald-400 font-black text-sm">
                  {elevationResult.riserCutHeightCm} cm
                </span>
              </div>

              <button
                onClick={() => handleSaveCurrentItem('Cổ bậc đứng cầu thang', [elevationResult.riserPiece])}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: TAM CẤP TRÒN ================= */}
        {activeTab === 3 && (
          <div className="flex flex-col gap-3">
            <StepByStepCanvas2D
              mode="circular_compa"
              params={{
                R3: circularResult.compassRadiiCm.R3,
                R2: circularResult.compassRadiiCm.R2,
                R1: circularResult.compassRadiiCm.R1,
                segments: tcRoundSegments,
              }}
              cutPieces={circularResult.cutPieces}
              canvasRefOut={activeCanvasRef}
            />

            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Bán kính thô Cổ 3 (cm):
                  </label>
                  <input
                    type="number"
                    value={tcRadiusRaw}
                    onChange={(e) => setTcRadiusRaw(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Khoảng chia 1 bậc (cm):
                  </label>
                  <input
                    type="number"
                    value={tcRoundRun}
                    onChange={(e) => setTcRoundRun(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Số tấm chia múi:
                  </label>
                  <input
                    type="number"
                    value={tcRoundSegments}
                    onChange={(e) => setTcRoundSegments(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
              </div>

              <button
                onClick={() => handleSaveCurrentItem('Tam cấp tròn', circularResult.cutPieces)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 4: MÂM XÉO & THANG LƯỢN ================= */}
        {activeTab === 4 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setMxType('winder')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  mxType === 'winder' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                📐 Mâm Xéo 3 Bậc (Tỉ lệ 58-42%)
              </button>
              <button
                onClick={() => setMxType('spiral')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  mxType === 'spiral' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                🌀 Thang Lượn (6 Số Đo Khóa Chéo)
              </button>
            </div>

            <StepByStepCanvas2D
              mode="winder_3steps"
              params={{ W: mxW, A3: 52.0, B3: 38.0 }}
              canvasRefOut={activeCanvasRef}
            />

            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              {mxType === 'winder' ? (
                <div>
                  <label className="text-[11px] text-slate-400 font-bold block mb-1">
                    Chiều rộng vế thang vuông (W - cm):
                  </label>
                  <input
                    type="number"
                    value={mxW}
                    onChange={(e) => setMxW(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                  <div className="mt-2 text-xs text-slate-400 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    ⭐ <b className="text-amber-400">Bí quyết mỏ vịt:</b> Tại trụ O luôn cắt mở đầu chùa 5cm để đỡ chắc chắn chân cổ bậc trên, không cắt nhọn 0cm!
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Dài Cổ Dưới (AB):</label>
                      <input
                        type="number"
                        value={spAB}
                        onChange={(e) => setSpAB(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Dài Cổ Trên (CD):</label>
                      <input
                        type="number"
                        value={spCD}
                        onChange={(e) => setSpCD(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Đầu Nhỏ (AC):</label>
                      <input
                        type="number"
                        value={spAC}
                        onChange={(e) => setSpAC(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Đầu To (BD):</label>
                      <input
                        type="number"
                        value={spBD}
                        onChange={(e) => setSpBD(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Chéo Khóa 1 (AD):</label>
                      <input
                        type="number"
                        value={spAD}
                        onChange={(e) => setSpAD(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Độ Vồng Tường (f):</label>
                      <input
                        type="number"
                        step="0.5"
                        value={spF}
                        onChange={(e) => setSpF(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                  </div>
                  <div className="text-xs bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300">
                    Khổ Phôi Đôi Trở Đầu Đuôi: Dài <b className="text-amber-400">{spiralResult.slabLengthCm} cm</b> × Rộng{' '}
                    <b className="text-emerald-400">{spiralResult.doubleNestedSlabWidthCm} cm</b> (Tiết kiệm 25% đá)!
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 5: DÂY CĂNG XƯƠNG CÁ ================= */}
        {activeTab === 5 && (
          <div className="flex flex-col gap-3">
            <StepByStepCanvas2D
              mode="fishbone_curve"
              params={{ chordLengthAbCm: fbChord, measuredOffsetsCm: fbOffsets }}
              cutPieces={[fishboneResult.cutPiece]}
              canvasRefOut={activeCanvasRef}
            />
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  Chiều dài dây thẳng AB (cm):
                </label>
                <input
                  type="number"
                  value={fbChord}
                  onChange={(e) => setFbChord(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  6 Mốc đo vuông góc từ dây vào tường cong (cm):
                </label>
                <div className="grid grid-cols-6 gap-1.5">
                  {fbOffsets.map((val, idx) => (
                    <input
                      key={idx}
                      type="number"
                      value={val}
                      onChange={(e) => {
                        const next = [...fbOffsets];
                        next[idx] = Number(e.target.value);
                        setFbOffsets(next);
                      }}
                      className="bg-slate-950 border border-slate-700 text-center text-sky-400 font-mono font-bold py-1 rounded text-xs"
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleSaveCurrentItem('Bậc uốn dây xương cá', [fishboneResult.cutPiece])}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 6: HOA VĂN 3D ================= */}
        {activeTab === 6 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setD3Type('hex_cube_3d')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  d3Type === 'hex_cube_3d' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                Khối Hộp 3D (3 Màu Thoi 60°)
              </button>
              <button
                onClick={() => setD3Type('nested_diamond_2d')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  d3Type === 'nested_diamond_2d' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                Thoi Lồng (2 Màu Vuông 45°)
              </button>
            </div>

            <StepByStepCanvas2D
              mode="pattern_3d_cube"
              params={{ sizeCm: d3Size }}
              cutPieces={patternResult.cutPieces}
              canvasRefOut={activeCanvasRef}
            />
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col gap-3">
              <div>
                <label className="text-[11px] text-slate-400 font-bold block mb-1">
                  {d3Type === 'hex_cube_3d' ? 'Cạnh viên đá hình thoi a (cm):' : 'Kích thước ô vuông hoa văn S (cm):'}
                </label>
                <input
                  type="number"
                  value={d3Size}
                  onChange={(e) => setD3Size(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                />
              </div>
              <button
                onClick={() => handleSaveCurrentItem('Hoa văn khối 3D', patternResult.cutPieces)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
              >
                💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 7: BẾP L & BASS CỘT ================= */}
        {activeTab === 7 && (
          <div className="flex flex-col gap-3">
            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
              <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider">
                🍳 Đo Góc Tường Bếp Chữ L (Tam giác 60 - 80 - Chéo)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-bold">
                    Đường chéo đo thực tế (cm):
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={kitDiag}
                    onChange={(e) => setKitDiag(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-bold">
                    Chiều dài cánh bếp L (cm):
                  </label>
                  <input
                    type="number"
                    value={kitWing}
                    onChange={(e) => setKitWing(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs leading-relaxed">
                <span className="text-slate-400">Góc tường thực tế: </span>
                <b className="text-sky-400 font-mono text-sm">{kitchenBassResult.actualAngleDeg}°</b> (
                {kitchenBassResult.diffDeg >= 0 ? `+${kitchenBassResult.diffDeg}°` : `${kitchenBassResult.diffDeg}°`} so với 90°)
                <div className="mt-1 text-emerald-400 font-medium">
                  👉 Độ vát xéo cạnh lưng ở cuối cánh bếp {kitWing}cm: <b>{Math.abs(kitchenBassResult.backWallTaperCm)} cm</b>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider">
                  🔩 Đo Chốt Bass Cột (Lấy Tia Laser Ngoài Cùng Làm Chuẩn)
                </h3>
                <button
                  onClick={() => setIsSintered(!isSintered)}
                  className={`text-[10px] px-2 py-1 rounded font-bold border transition ${
                    isSintered
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {isSintered ? 'Đá Nung Kết (12mm)' : 'Granite (18mm)'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-bold">
                    Bê tông ra tia Laser K (mm):
                  </label>
                  <input
                    type="number"
                    value={colLaserK}
                    onChange={(e) => setColLaserK(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1 font-bold">
                    Mặt bóng vào tim rãnh d (mm):
                  </label>
                  <input
                    type="number"
                    value={colSlotD}
                    onChange={(e) => setColSlotD(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1.5 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs leading-relaxed">
                <div>
                  Chốt Bass nhô ra khỏi bê tông đúng:{' '}
                  <b className="text-emerald-400 font-mono text-sm">{kitchenBassResult.pinProjectionMm} mm</b> ({' '}
                  {(kitchenBassResult.pinProjectionMm / 10).toFixed(1)} cm)
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 8: XƯỞNG GIA CÔNG (LAVABO, KHOÉT BẾP, PHA KEO) ================= */}
        {activeTab === 8 && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setWsMode('lavabo')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  wsMode === 'lavabo' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                🚰 Lavabo Đáy Dốc
              </button>
              <button
                onClick={() => setWsMode('cutout')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  wsMode === 'cutout' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                🔥 Khoét Lỗ Bếp
              </button>
              <button
                onClick={() => setWsMode('glue')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  wsMode === 'glue' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                🎨 Sổ Pha Màu Keo
              </button>
            </div>

            {wsMode === 'lavabo' && (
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
                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Dài phủ bì (cm):</label>
                      <input
                        type="number"
                        value={lavOuterL}
                        onChange={(e) => setLavOuterL(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Rộng phủ bì (cm):</label>
                      <input
                        type="number"
                        value={lavOuterW}
                        onChange={(e) => setLavOuterW(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Cao lợi mòi (cm):</label>
                      <input
                        type="number"
                        value={lavApronH}
                        onChange={(e) => setLavApronH(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Dài lòng chậu (cm):</label>
                      <input
                        type="number"
                        value={lavBasinL}
                        onChange={(e) => setLavBasinL(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Rộng lòng chậu (cm):</label>
                      <input
                        type="number"
                        value={lavBasinW}
                        onChange={(e) => setLavBasinW(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Độ dốc đáy (cm):</label>
                      <input
                        type="number"
                        value={lavDropH}
                        onChange={(e) => setLavDropH(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-700 text-amber-400 font-bold px-2 py-1 rounded text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs leading-relaxed">
                    Độ dốc đáy chậu nghiêng: <b className="text-sky-400">{lavaboResult.slopeAngleDeg}°</b> | Tấm đáy thực cắt dài{' '}
                    <b className="text-emerald-400 font-mono">{(lavaboResult.slopedBottomLengthCm - 1.2).toFixed(1)} cm</b> (chừa 1.2cm khe giấu thoát nước)!
                  </div>

                  <button
                    onClick={() => handleSaveCurrentItem('Lavabo đá dốc nước', lavaboResult.cutPieces)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wide transition shadow"
                  >
                    💾 Lưu Vào Hồ Sơ Công Trình Hiện Tại
                  </button>
                </div>
              </div>
            )}

            {wsMode === 'cutout' && (
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-black uppercase text-amber-400">
                    🔥 Kiểm Tra Đố Đá Khoét Lỗ Chống Nứt Nổ
                  </h3>
                  <button
                    onClick={() => setCutMaterial(cutMaterial === 'sintered_12mm' ? 'granite_18mm' : 'sintered_12mm')}
                    className="text-[10px] px-2 py-1 bg-slate-800 border border-slate-700 rounded font-bold text-slate-200"
                  >
                    {cutMaterial === 'sintered_12mm' ? 'Đá Nung Kết (12mm)' : 'Granite (18mm)'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Sâu mặt bếp (cm):</label>
                    <input
                      type="number"
                      value={cutDepth}
                      onChange={(e) => setCutDepth(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Rộng lỗ khoét (cm):</label>
                    <input
                      type="number"
                      value={cutHoleW}
                      onChange={(e) => setCutHoleW(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-0.5">Dài lỗ khoét (cm):</label>
                    <input
                      type="number"
                      value={cutHoleL}
                      onChange={(e) => setCutHoleL(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1 rounded text-xs"
                    />
                  </div>
                </div>

                <div
                  className={`p-3 rounded-lg border text-xs leading-relaxed flex items-start gap-2 ${
                    cutoutSafetyResult.isSafe
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">
                      {cutoutSafetyResult.isSafe ? '✓ ĐỐ ĐÁ AN TOÀN ĐẠT CHUẨN' : '⚠️ CẢNH BÁO NGUY HIỂM: ĐỐ ĐÁ QUÁ MỎNG!'}
                    </div>
                    <div>
                      Đố đá còn lại mỗi bên: <b>{cutoutSafetyResult.eachRailWidthCm} cm</b> (Yêu cầu tối thiểu ≥{' '}
                      {cutoutSafetyResult.minSafeRailCm} cm).
                    </div>
                    <div className="text-[11px] opacity-90 mt-1">
                      Mũi khoan rút lõi mồi 4 góc: <b>{cutoutSafetyResult.pilotDrillDiameterMm}</b>.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {wsMode === 'glue' && (
              <div className="flex flex-col gap-2.5">
                <div className="text-xs text-amber-400 font-bold px-1">
                  🎨 BẢNG TRA CỨU CÔNG THỨC PHA MÀU KEO (8 DÒNG ĐÁ PHỔ BIẾN):
                </div>
                <div className="flex flex-col gap-2 max-h-[500px] overflow-y-auto">
                  {STONE_GLUE_RECIPES.map((r) => (
                    <div key={r.id} className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-xs flex flex-col gap-1">
                      <div className="font-bold text-amber-300 text-sm">{r.stoneName}</div>
                      <div className="text-sky-300">
                        • Cốt keo nền: <b>{r.baseGlue}</b>
                      </div>
                      <div className="text-emerald-300">
                        • Tỉ lệ màu: <b>{r.colorRatio}</b>
                      </div>
                      <div className="text-slate-400 bg-slate-950 p-2 rounded-lg border border-slate-850 mt-1 text-[11px]">
                        💡 <b>Mẹo nghề:</b> {r.masterTip}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 9: TỐI ƯU XẾP PHÔI TẤM SLAB (SLAB OPTIMIZER) ================= */}
        {activeTab === 9 && (
          <div className="flex flex-col gap-4">
            {/* Thanh điều khiển nguồn phôi & khổ đá */}
            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-black uppercase text-amber-400">
                    📐 Máy Xếp Phôi Tấm Đá Tự Động (Slab Bin Packing Optimizer)
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowCalibratorModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 rounded-lg text-xs font-bold transition shadow"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Số Hóa Ảnh Đá Kho (Homography)</span>
                  </button>
                </div>
              </div>

              {/* Nguồn phôi và Khổ đá */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Nguồn phôi đá:</label>
                  <select
                    value={slabSourceFilter}
                    onChange={(e: any) => setSlabSourceFilter(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1.5 rounded-lg text-xs"
                  >
                    <option value="project_all">Toàn bộ công trình ({currentWorkItems.length} mục)</option>
                    <option value="landing">Chiếu nghỉ 2D/3D ({landingResult.cutPieces.length} phôi)</option>
                    <option value="tamcap">Tam cấp mòi 45° ({tamCapResult.cutPieces.length} phôi)</option>
                    <option value="spiral">Cầu thang lượn (1 phôi đôi 2 bậc)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Khổ đá xưởng:</label>
                  <select
                    value={selectedSlabPresetId}
                    onChange={(e) => setSelectedSlabPresetId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1.5 rounded-lg text-xs"
                  >
                    <optgroup label="Khổ Đá Chuẩn Thị Trường">
                      {STANDARD_SLAB_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    {calibratedSlabs.length > 0 && (
                      <optgroup label="Tấm Đá Đã Số Hóa Bằng Camera">
                        {calibratedSlabs.map((s) => (
                          <option key={s.id} value={s.id}>
                            📸 {s.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <option value="custom">Kích thước lẻ tự do...</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Quy tắc chiều vân đá:</label>
                  <select
                    value={slabVeinPolicy}
                    onChange={(e: any) => setSlabVeinPolicy(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-2 py-1.5 rounded-lg text-xs font-semibold text-amber-300"
                  >
                    <option value="random">Tự do xoay 0° / 90° (Tiết kiệm nhất)</option>
                    <option value="longitudinal">Khóa vân dọc 0° (Đá Trắng Ý/Calacatta)</option>
                    <option value="transverse">Khóa vân ngang 90°</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Lưỡi cắt (mm) & Lề biên (cm):</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      step="0.5"
                      value={customKerf}
                      onChange={(e) => setCustomKerf(Number(e.target.value))}
                      className="bg-slate-950 border border-slate-700 text-slate-200 px-1.5 py-1 rounded text-xs text-center"
                      title="Mạch lưỡi xẻ phôi (mm)"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={customMargin}
                      onChange={(e) => setCustomMargin(Number(e.target.value))}
                      className="bg-slate-950 border border-slate-700 text-slate-200 px-1.5 py-1 rounded text-xs text-center"
                      title="Lề cắt mép biên (cm)"
                    />
                  </div>
                </div>
              </div>

              {/* Nếu chọn khổ tự do */}
              {selectedSlabPresetId === 'custom' && (
                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <div>
                    <label className="text-[10px] text-slate-400">Chiều dài tấm lẻ (cm):</label>
                    <input
                      type="number"
                      value={customSlabL}
                      onChange={(e) => setCustomSlabL(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 text-amber-400 font-bold px-2 py-1 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Chiều rộng tấm lẻ (cm):</label>
                    <input
                      type="number"
                      value={customSlabW}
                      onChange={(e) => setCustomSlabW(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 text-amber-400 font-bold px-2 py-1 rounded text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Thống kê kết quả tối ưu 3 chiến lược */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Số Tấm Cần Xẻ</span>
                <span className="text-xl font-black text-amber-400 font-mono">
                  {nestingResult.slabs.length} <span className="text-xs text-slate-400">tấm</span>
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  Tổng {nestingResult.totalSlabAreaM2} m² đá
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Tỉ Lệ Hao Hụt</span>
                <span
                  className={`text-xl font-black font-mono ${
                    nestingResult.overallWastePercentage > 25
                      ? 'text-red-400'
                      : nestingResult.overallWastePercentage > 15
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {nestingResult.overallWastePercentage}%
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  Thừa {nestingResult.totalWasteM2} m²
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Diện Tích Dùng Thực</span>
                <span className="text-xl font-black text-emerald-400 font-mono">
                  {nestingResult.totalPieceAreaM2} <span className="text-xs text-slate-400">m²</span>
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  {piecesToNest.length} phôi chi tiết
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Chiến Lược Thắng</span>
                <span className="text-xs font-bold text-sky-400 truncate mt-1">
                  {nestingResult.strategyName.split(':')[0]}
                </span>
                <span className="text-[10px] text-emerald-400 mt-0.5">
                  ✓ Xếp tối ưu nhất
                </span>
              </div>
            </div>

            {/* Bản vẽ CAD xếp phôi trên tấm đá */}
            {nestingResult.slabs.length > 0 && (
              <SlabOptimizerCanvas
                plan={
                  nestingResult.slabs[
                    Math.min(activeSlabIndex - 1, nestingResult.slabs.length - 1)
                  ]
                }
                currentSlabIndex={Math.min(activeSlabIndex, nestingResult.slabs.length)}
                totalSlabs={nestingResult.slabs.length}
                onPrevSlab={() => setActiveSlabIndex((prev) => Math.max(1, prev - 1))}
                onNextSlab={() =>
                  setActiveSlabIndex((prev) =>
                    Math.min(nestingResult.slabs.length, prev + 1)
                  )
                }
              />
            )}
          </div>
        )}
      </main>

      {/* ================= MODAL TỔNG HỢP PHIẾU XẺ ĐÁ ================= */}
      {showCutListModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-3.5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <div>
                <h2 className="text-sm font-black text-amber-400 uppercase tracking-wide">
                  📋 Phiếu Xẻ Đá Toàn Công Trình
                </h2>
                <p className="text-xs text-slate-400">
                  {projects.find((p) => p.id === selectedProjectId)?.name || 'Chưa chọn dự án'} •{' '}
                  {currentWorkItems.length} hạng mục đã lưu
                </p>
              </div>
              <button
                onClick={() => setShowCutListModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 text-xs">
              {currentWorkItems.length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                  Chưa có hạng mục nào được lưu vào công trình này. Hãy vào từng mục tính toán rồi bấm "Lưu Vào Hồ Sơ Công Trình"!
                </div>
              ) : (
                Object.entries(groupedPieces).map(([role, pieces]) => {
                  if (pieces.length === 0) return null;
                  const titles: Record<string, string> = {
                    core_dark: '🖤 NHÓM ĐÁ ĐEN (NHÂN / MẶT ĐEN)',
                    primary_light: '🤍 NHÓM ĐÁ SÁNG (VIỀN KEM / MẶT BẬC SÁNG)',
                    accent_mid: '🔶 NHÓM ĐÁ VÀNG / HOA VĂN',
                    riser: '🧱 CỔ BẬC ĐỨNG',
                  };
                  return (
                    <div key={role} className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                      <div className="bg-slate-800/80 px-3 py-1.5 font-bold text-amber-300 border-b border-slate-800">
                        {titles[role] || role} ({pieces.length} phôi)
                      </div>
                      <div className="divide-y divide-slate-850">
                        {pieces.map((p, idx) => (
                          <div key={idx} className="p-2.5 flex flex-col gap-1">
                            <div className="flex justify-between items-center font-bold">
                              <span className="text-slate-200">{p.partName}</span>
                              <span className="font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/20">
                                {p.blankLengthCm} × {p.blankWidthCm} cm
                              </span>
                            </div>
                            <div className="text-slate-400 text-[11px] leading-tight">
                              ✂️ {p.edgeFinishing}
                            </div>
                            {p.markingInstructions?.[0] && (
                              <div className="text-sky-400 text-[11px] font-mono">
                                📐 {p.markingInstructions[0]}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-slate-800 bg-slate-950 flex justify-between items-center gap-2">
              <button
                onClick={copyCutListToClipboard}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs uppercase flex items-center justify-center gap-1.5 transition shadow"
              >
                {copiedNotice ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedNotice ? 'Đã Sao Chép Gửi Zalo!' : 'Sao Chép Gửi Zalo'}</span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>In Phiếu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL TẠO CÔNG TRÌNH MỚI ================= */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <form
            onSubmit={handleCreateProject}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-4 flex flex-col gap-3 shadow-2xl"
          >
            <h2 className="text-sm font-black text-amber-400 uppercase tracking-wide">
              ➕ Tạo Hồ Sơ Công Trình Mới
            </h2>
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Tên công trình / Chủ nhà:</label>
              <input
                type="text"
                required
                placeholder="VD: Biệt thự Chú Ba - Q.7"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 rounded-xl text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Địa chỉ thi công:</label>
              <input
                type="text"
                placeholder="VD: 124 Nguyễn Văn Linh"
                value={newProjectAddress}
                onChange={(e) => setNewProjectAddress(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 rounded-xl text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-slate-300 font-bold block mb-1">Ngày đo đạc:</label>
              <input
                type="date"
                value={newProjectDate}
                onChange={(e) => setNewProjectDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-3 py-2 rounded-xl text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="flex-1 py-2 bg-slate-800 text-slate-400 rounded-xl text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase shadow"
              >
                Tạo Dự Án
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= MODAL SỐ HÓA TẤM ĐÁ KHO (HOMOGRAPHY) ================= */}
      <SlabCalibratorModal
        isOpen={showCalibratorModal}
        onClose={() => setShowCalibratorModal(false)}
        onSaveCalibratedSlab={(newSlab) => {
          setCalibratedSlabs((prev) => [...prev, newSlab]);
          setSelectedSlabPresetId(newSlab.id);
        }}
      />
    </div>
  );
}

export default App;
