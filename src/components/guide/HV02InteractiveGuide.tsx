// src/components/guide/HV02InteractiveGuide.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Ruler,
  Play,
  Pause,
  RotateCcw,
  Printer,
  Copy,
  Check,
  AlertTriangle,
  Sparkles,
  Layers,
  ArrowRight,
  ArrowLeft,
  X,
  Save,
} from 'lucide-react';
import {
  calcHV02Star8,
  type HV02Input,
  type HV02Result,
  type GuideStep,
  type GuideStepLine,
  type GuideStepPoint,
} from '../../engine/math/hv02Star8';
import { generateHV02PrintPages } from '../../engine/math/hv02PrintTiling';
import { VisualPieceCard } from '../../features/craftsmanWizard/VisualPieceCard';
import {
  saveHV02ToWorkItem,
  loadHV02WorkItem,
  type HV02WorkItemData,
} from '../../features/contextLibrary/contextStorage';

interface HV02InteractiveGuideProps {
  initialR?: number;
  initialRInner?: number;
  projectId?: number | null;
  activeWorkItemId?: number;
  onActiveWorkItemIdChange?: (id?: number) => void;
  onSavedToProject?: (id: number) => void;
  onClose?: () => void;
}

export const HV02InteractiveGuide: React.FC<HV02InteractiveGuideProps> = ({
  initialR = 30,
  initialRInner = 12,
  projectId,
  activeWorkItemId: propWorkItemId,
  onActiveWorkItemIdChange,
  onSavedToProject,
  onClose,
}) => {
  const [activeWorkItemId, setActiveWorkItemId] = useState<number | undefined>(propWorkItemId);
  const [saveStatusMsg, setSaveStatusMsg] = useState<string | null>(null);
  const [isPausedDuringPlay, setIsPausedDuringPlay] = useState<boolean>(false);
  const storageKey = `thoda_hv02_draft_${projectId ?? 'global'}`;

  // Đồng bộ khi propWorkItemId từ component cha thay đổi (I02)
  const [prevPropId, setPrevPropId] = useState(propWorkItemId);
  if (propWorkItemId !== prevPropId) {
    setPrevPropId(propWorkItemId);
    setActiveWorkItemId(propWorkItemId);
  }

  // Tải dữ liệu lưu trước đó nếu có (C11: Phục hồi công việc theo công trình)
  const savedState = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [storageKey]);

  // 4 ĐÍCH CÔNG VIỆC THỰC CHIẾN (THEO MỤC 7 ĐẶC TẢ)
  const [activeTab, setActiveTab] = useState<'site' | 'jig' | 'cut' | 'assemble'>(savedState?.activeTab ?? 'jig');

  // Thông số đo hiện trường
  const [outerR, setOuterR] = useState<number>(savedState?.outerR ?? initialR);
  const [innerR, setInnerR] = useState<number>(savedState?.innerR ?? initialRInner);
  const [rotationDeg, setRotationDeg] = useState<number>(savedState?.rotationDeg ?? 0);
  const [jointGapMm, setJointGapMm] = useState<number>(savedState?.jointGapMm ?? 0);
  const [stoneThicknessMm, setStoneThicknessMm] = useState<number>(savedState?.stoneThicknessMm ?? 18);
  const [lightMaterial, setLightMaterial] = useState<string>(savedState?.lightMaterial ?? 'Trắng Carrara (Sáng)');
  const [darkMaterial, setDarkMaterial] = useState<string>(savedState?.darkMaterial ?? 'Đen Kim Sa (Tối)');
  const [isConfirmed, setIsConfirmed] = useState<boolean>(savedState?.isConfirmed ?? false);

  // Chọn cánh đá trong sơ đồ ráp để soi chi tiết tiếp giáp cạnh (C10)
  const [selectedPetal, setSelectedPetal] = useState<string | null>(null);

  // Phương pháp dựng hình: 'ruler_square' (Thước mét + Ke vuông) hoặc 'compass_protractor' (Compa + Góc)
  const [method, setMethod] = useState<'ruler_square' | 'compass_protractor'>(savedState?.method ?? 'ruler_square');

  // Điều khiển hình động SVG
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(savedState?.currentStepIdx ?? 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0); // 0.25, 0.5, 1.0
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [copiedZalo, setCopiedZalo] = useState<boolean>(false);

  // Đồng bộ khi đổi công trình (C11, I02: Phục hồi từ IndexedDB workItems hoặc fallback localStorage)
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      // 1. Nếu có projectId, nạp từ IndexedDB workItems
      if (projectId) {
        try {
          const item = await loadHV02WorkItem(projectId, propWorkItemId);
          if (item && isMounted) {
            setActiveWorkItemId(item.workItemId);
            if (onActiveWorkItemIdChange) onActiveWorkItemIdChange(item.workItemId);
            setOuterR(item.data.outerR ?? initialR);
            setInnerR(item.data.innerR ?? initialRInner);
            setRotationDeg(item.data.rotationDeg ?? 0);
            setJointGapMm(item.data.jointGapMm ?? 0);
            setStoneThicknessMm(item.data.stoneThicknessMm ?? 18);
            setLightMaterial(item.data.lightMaterial ?? 'Trắng Carrara (Sáng)');
            setDarkMaterial(item.data.darkMaterial ?? 'Đen Kim Sa (Tối)');
            setMethod(item.data.method ?? 'ruler_square');
            setCurrentStepIdx(item.data.currentStepIdx ?? 0);
            setIsConfirmed(item.data.isConfirmed ?? false);
            setActiveTab(item.data.activeTab ?? 'jig');
            return;
          } else if (propWorkItemId != null && !item && isMounted) {
            // Khi chỉ định đích danh workItemId nhưng không tìm thấy hoặc sai công trình (I02): Không lấy trộm hạng mục khác
            setActiveWorkItemId(undefined);
            if (onActiveWorkItemIdChange) onActiveWorkItemIdChange(undefined);
            setSaveStatusMsg(`Không tìm thấy hạng mục #${propWorkItemId} trong công trình này.`);
            setTimeout(() => setSaveStatusMsg(null), 4000);
            return;
          }
        } catch {
          // ignore
        }
      }

      // 2. Fallback sang localStorage nếu không có trong DB
      if (typeof window === 'undefined') return;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw && isMounted) {
          const data = JSON.parse(raw);
          setOuterR(data.outerR ?? initialR);
          setInnerR(data.innerR ?? initialRInner);
          setRotationDeg(data.rotationDeg ?? 0);
          setJointGapMm(data.jointGapMm ?? 0);
          setStoneThicknessMm(data.stoneThicknessMm ?? 18);
          setLightMaterial(data.lightMaterial ?? 'Trắng Carrara (Sáng)');
          setDarkMaterial(data.darkMaterial ?? 'Đen Kim Sa (Tối)');
          setMethod(data.method ?? 'ruler_square');
          setCurrentStepIdx(data.currentStepIdx ?? 0);
          setIsConfirmed(data.isConfirmed ?? false);
          setActiveTab(data.activeTab ?? 'jig');
        } else if (isMounted) {
          setOuterR(initialR);
          setInnerR(initialRInner);
          setRotationDeg(0);
          setJointGapMm(0);
          setStoneThicknessMm(18);
          setLightMaterial('Trắng Carrara (Sáng)');
          setDarkMaterial('Đen Kim Sa (Tối)');
          setMethod('ruler_square');
          setCurrentStepIdx(0);
          setIsConfirmed(false);
          setActiveTab('jig');
        }
      } catch {
        // ignore
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [projectId, storageKey, initialR, initialRInner, propWorkItemId, onActiveWorkItemIdChange]);

  // Tự động lưu nháp theo công trình (C11)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload: HV02WorkItemData = {
      schemaVersion: 1,
      type: 'hv02_star_8',
      outerR,
      innerR,
      rotationDeg,
      jointGapMm,
      stoneThicknessMm,
      lightMaterial,
      darkMaterial,
      method,
      currentStepIdx,
      isConfirmed,
      activeTab,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [storageKey, outerR, innerR, rotationDeg, jointGapMm, stoneThicknessMm, lightMaterial, darkMaterial, method, currentStepIdx, isConfirmed, activeTab]);

  // Tính toán mô hình hình học toán học
  const modelInput: HV02Input = useMemo(
    () => ({
      outerRadiusCm: outerR,
      innerRadiusCm: innerR,
      rotationDeg,
      jointGapMm,
      stoneThicknessMm,
      lightColorMaterial: lightMaterial,
      darkColorMaterial: darkMaterial,
      method,
      isConfirmed,
    }),
    [outerR, innerR, rotationDeg, jointGapMm, stoneThicknessMm, lightMaterial, darkMaterial, method, isConfirmed]
  );

  const result: HV02Result = useMemo(() => calcHV02Star8(modelInput), [modelInput]);

  const activeSteps = method === 'ruler_square' ? result.stepsMethodA : result.stepsMethodB;

  const fallbackStep: GuideStep = {
    stepIndex: 0,
    title: 'Chưa có bước dựng hình',
    instruction: 'Vui lòng kiểm tra và nhập lại kích thước R và r hợp lệ ở tab "1. Tại công trình".',
    targetPoints: [],
    targetLines: [],
    checkDescription: 'Chưa có dữ liệu kiểm tra',
  };

  const currentStep: GuideStep =
    (activeSteps && activeSteps[currentStepIdx]) || (activeSteps && activeSteps[0]) || fallbackStep;

  // Thu thập các đường và điểm từ các bước trước để vẽ giữ nét (Progressive Construction - C10)
  const priorLines = useMemo(() => {
    if (!currentStep || !currentStep.targetLines) return [];
    const lines: typeof currentStep.targetLines = [];
    const lineIds = new Set<string>();
    const currentLineIds = new Set(currentStep.targetLines.map((l: GuideStepLine) => l.id));
    for (let i = 0; i < currentStepIdx; i++) {
      const step = activeSteps[i];
      if (!step || !step.targetLines) continue;
      for (const line of step.targetLines) {
        if (!lineIds.has(line.id) && !currentLineIds.has(line.id)) {
          lineIds.add(line.id);
          lines.push(line);
        }
      }
    }
    return lines;
  }, [activeSteps, currentStepIdx, currentStep]);

  const priorPoints = useMemo(() => {
    if (!currentStep || !currentStep.targetPoints) return [];
    const points: typeof currentStep.targetPoints = [];
    const pointIds = new Set<string>();
    const currentPointIds = new Set(currentStep.targetPoints.map((p: GuideStepPoint) => p.id));
    for (let i = 0; i < currentStepIdx; i++) {
      const step = activeSteps[i];
      if (!step || !step.targetPoints) continue;
      for (const pt of step.targetPoints) {
        if (!pointIds.has(pt.id) && !currentPointIds.has(pt.id)) {
          pointIds.add(pt.id);
          points.push(pt);
        }
      }
    }
    return points;
  }, [activeSteps, currentStepIdx, currentStep]);

  // Auto-play timer
  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    const intervalMs = 2800 / playbackSpeed;
    const timer = setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= activeSteps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, activeSteps.length, reducedMotion]);

  // ViewBox động cho hình động: Quy ước trục Y hướng lên 12h (I04)
  const toSvgY = (y: number) => -y;
  const vbSpan = Math.max(result.metrics.R * 1.5, 30);
  const vbX = -vbSpan * 0.45;
  const vbW = vbSpan * 1.35;
  const vbY = -result.metrics.R - 8;
  const vbH = result.metrics.R + 22;

  // Sao chép lệnh cắt hoặc thông số Zalo
  const handleCopyZalo = () => {
    const lines = [
      result.canExportConfirmedCutSheet
        ? `📦 [THỢ ĐÁ CAD] LỆNH CẮT ĐÃ XÁC NHẬN BÀI HV02: SAO 8 CÁNH GHÉP PHẲNG`
        : `⚠️ [BẢN NHÁP — CHƯA XÁC NHẬN DÙNG ĐỂ CẮT ĐÁ] BÀI HV02: SAO 8 CÁNH GHÉP PHẲNG`,
      `Trạng thái: ${result.canExportConfirmedCutSheet ? 'ĐÃ NGHIỆM THU ĐO ĐẠC' : 'CHƯA XÁC NHẬN SỐ ĐO HIỆN TRƯỜNG'}`,
      `Bán kính đỉnh R: ${result.metrics.R} cm | Bán kính eo r: ${result.metrics.r} cm`,
      `Khổ phôi xẻ thô 1 viên: ${result.metrics.blankLengthCm} × ${result.metrics.blankWidthCm} cm`,
      `Số lượng phôi: 16 viên (8 Sáng [${lightMaterial}] + 8 Tối [${darkMaterial}])`,
      `-----------------------------------------`,
      `THÔNG SỐ DƯỠNG NỬA CÁNH OAE:`,
      `• Cạnh sống OA = ${result.metrics.OA.toFixed(1)} cm (ghép đôi khít sống)`,
      `• Chân ke OH = ${result.metrics.OH.toFixed(2)} cm (áp ke vuông góc tại H)`,
      `• Độ giạt ngang HE = ${result.metrics.HE.toFixed(2)} cm (lấy điểm đáy eo E)`,
      `• Cạnh eo OE = ${result.metrics.OE.toFixed(1)} cm`,
      `• Cạnh vát ngoài AE = ${result.metrics.AE.toFixed(2)} cm (mài bóng sau khi ráp)`,
      `-----------------------------------------`,
      ...result.pieces.slice(0, 2).map((p) => `• ${p.partName}: Khổ ${p.blankLengthCm}×${p.blankWidthCm} cm`),
      `... và 14 viên còn lại theo mẫu đối xứng gương.`,
      `* Lưu ý xưởng: Ráp thử khô khép vòng 360° trước khi dán keo hoàn thiện!`,
    ];
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines.join('\n'));
      setCopiedZalo(true);
      setTimeout(() => setCopiedZalo(false), 2500);
    }
  };

  // Xuất file in A4 tỷ lệ 1:1 có chia trang (tiling), thước kiểm chuẩn X/Y và dấu nối ghép (C05)
  const handlePrint1To1 = () => {
    if (!result.isValid) {
      alert('Số đo hiện tại chưa hợp lệ, không thể xuất bản vẽ in 1:1!');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const { fullHtml } = generateHV02PrintPages(result);
    printWindow.document.write(fullHtml);
    printWindow.document.close();
  };

  // Tạo hạng mục HV02 mới không ghi đè hạng mục cũ trong cùng công trình (I02)
  const handleCreateNewHV02Item = () => {
    setActiveWorkItemId(undefined);
    if (onActiveWorkItemIdChange) onActiveWorkItemIdChange(undefined);
    setOuterR(initialR);
    setInnerR(initialRInner);
    setRotationDeg(0);
    setJointGapMm(0);
    setStoneThicknessMm(18);
    setLightMaterial('Trắng Carrara (Sáng)');
    setDarkMaterial('Đen Kim Sa (Tối)');
    setMethod('ruler_square');
    setCurrentStepIdx(0);
    setIsConfirmed(false);
    setActiveTab('site');
    setSaveStatusMsg('Đã chuyển sang chế độ tạo hạng mục HV02 mới!');
    setTimeout(() => setSaveStatusMsg(null), 3500);
  };

  // Lưu hồ sơ vào db.workItems của dự án (C11, I01, I02, I03)
  const handleSaveToProject = async (confirm = false) => {
    if (!projectId) {
      alert('Vui lòng chọn hoặc tạo một Công Trình trước khi lưu hồ sơ!');
      return;
    }
    if (confirm && !result.isValid) {
      alert('Số đo hiện tại chưa hợp lệ, không thể xác nhận lệnh cắt!');
      return;
    }
    if (confirm && jointGapMm > 0) {
      alert('Lưu ý: Khe ron > 0mm. Bài HV02 ghép phẳng khít sống yêu cầu ron = 0mm để xuất lệnh cắt chính thức.');
      return;
    }

    const payload: HV02WorkItemData = {
      schemaVersion: 1,
      type: 'hv02_star_8',
      outerR,
      innerR,
      rotationDeg,
      jointGapMm,
      stoneThicknessMm,
      lightMaterial,
      darkMaterial,
      method,
      currentStepIdx,
      isConfirmed: confirm,
      confirmationSignature: confirm
        ? `HV02-CONFIRMED-R${outerR}-r${innerR}-${Date.now().toString(36).toUpperCase()}`
        : undefined,
      activeTab,
      updatedAt: Date.now(),
    };

    try {
      const id = await saveHV02ToWorkItem(projectId, payload, activeWorkItemId, confirm ? result.pieces : []);
      setActiveWorkItemId(id);
      if (onActiveWorkItemIdChange) onActiveWorkItemIdChange(id);
      if (onSavedToProject) onSavedToProject(id);

      if (confirm) {
        setIsConfirmed(true);
        setSaveStatusMsg(`Đã xác nhận và lưu lệnh cắt HV02 (Hạng mục #${id}) vào công trình!`);
      } else {
        setIsConfirmed(false); // Hạ state xác nhận ngay lập tức khi lưu nháp hoặc bấm đo lại (I01)
        setSaveStatusMsg(`Đã lưu nháp hồ sơ HV02 (Hạng mục #${id}) vào công trình!`);
      }
      setTimeout(() => setSaveStatusMsg(null), 3500);
    } catch (err: any) {
      alert(`Lỗi khi lưu vào hồ sơ công trình: ${err.message}`);
    }
  };


  return (
    <div className="bg-slate-950 border-2 border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-w-5xl mx-auto w-full text-slate-100 animate-in fade-in duration-200">
      {/* ================= HEADER CẨM NANG ================= */}
      <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-lg shadow-lg">
            ⭐
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-600/40">
                BÀI HV02 (CHUẨN HÌNH HỌC)
              </span>
              <span className="text-xs text-slate-400 font-medium">16 Viên Ghép Phẳng Sáng/Tối</span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-100">
              Sao 8 Cánh Ghép Phẳng · Dưỡng Cắt & Hình Động Từng Bước
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {projectId && (
            <div className="flex items-center gap-1.5 mr-1">
              <span className="text-[11px] text-slate-300 font-mono bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800">
                {activeWorkItemId ? `Hạng mục #${activeWorkItemId}` : 'Hạng mục mới'}
              </span>
              {activeWorkItemId && (
                <button
                  type="button"
                  onClick={handleCreateNewHV02Item}
                  className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold border border-amber-500/40 transition shadow-sm"
                  title="Tạo thêm hoa văn mới trong cùng công trình"
                >
                  + Tạo mới
                </button>
              )}
            </div>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              title="Đóng cẩm nang"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* ================= THANH 4 ĐÍCH CÔNG VIỆC THỰC CHIẾN ================= */}
      <div className="bg-slate-900/90 border-b border-slate-800 p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5 backdrop-blur-md">
        {[
          { id: 'site', label: '1. Tại công trình', icon: Ruler, desc: 'Đo mốc R & r' },
          { id: 'jig', label: '2. Làm dưỡng vạch', icon: Compass, desc: 'Hình động & Dưỡng 1:1' },
          { id: 'cut', label: '3. Cắt tại xưởng', icon: Layers, desc: '16 Thẻ phôi đá' },
          { id: 'assemble', label: '4. Ráp thử & bàn giao', icon: Sparkles, desc: 'Khép vòng 360°' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`p-2.5 rounded-xl text-left transition flex items-center gap-2.5 ${
                isActive
                  ? 'bg-amber-500 text-slate-950 font-black shadow-md'
                  : 'bg-slate-950/60 hover:bg-slate-800 text-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
              <div className="truncate">
                <span className="text-xs block font-bold leading-tight truncate">{tab.label}</span>
                <span
                  className={`text-[10px] block leading-tight truncate ${
                    isActive ? 'text-slate-900 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {tab.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ================= NỘI DUNG THEO TỪNG CÔNG VIỆC ================= */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-4">
        {/* --- ĐÍCH 1: TÔI ĐANG Ở CÔNG TRÌNH --- */}
        {activeTab === 'site' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-black text-amber-400 flex items-center gap-2">
                <Ruler className="w-4 h-4" />
                Khai Báo Kích Thước Hiện Trường
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Bán kính đỉnh R (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={outerR}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setOuterR(Number.isNaN(v) ? 0 : v);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-amber-300 font-mono font-bold"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Từ tâm O tới mũi nhọn cánh</span>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Bán kính đáy eo r (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={innerR}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setInnerR(Number.isNaN(v) ? 0 : v);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-sky-300 font-mono font-bold"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    0 &lt; r &lt; {(outerR * Math.cos(Math.PI / 8)).toFixed(1)} cm
                  </span>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Khe ron lắp ráp (mm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={jointGapMm}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setJointGapMm(Number.isNaN(v) ? 0 : v);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-200 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Mặc định 0mm (ráp khít)</span>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Độ dày đá thật (mm)
                  </label>
                  <input
                    type="number"
                    value={stoneThicknessMm}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setStoneThicknessMm(Number.isNaN(v) ? 0 : v);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-200 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Thường 18mm hoặc 20mm</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Góc xoay trục chính (độ)
                  </label>
                  <input
                    type="number"
                    step="5"
                    value={rotationDeg}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setRotationDeg(Number.isNaN(v) ? 0 : v);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-slate-200 font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">0° = Đỉnh chính hướng 12h</span>
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Đá Sáng (Nhóm S: 8 viên)
                  </label>
                  <input
                    type="text"
                    value={lightMaterial}
                    onChange={(e) => {
                      setLightMaterial(e.target.value);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-amber-300"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-300 font-bold block mb-1">
                    Đá Tối (Nhóm T: 8 viên)
                  </label>
                  <input
                    type="text"
                    value={darkMaterial}
                    onChange={(e) => {
                      setDarkMaterial(e.target.value);
                      setIsConfirmed(false);
                    }}
                    className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-sky-300"
                  />
                </div>
              </div>

              {/* Thông báo kết quả lưu hồ sơ nếu có */}
              {saveStatusMsg && (
                <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{saveStatusMsg}</span>
                </div>
              )}

              {/* Nút hành động Xác nhận / Hủy xác nhận số đo thực địa (C02, C11) */}
              <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  <span className="font-bold block text-slate-200">Trạng thái phê duyệt đo đạc hiện trường:</span>
                  <span className={isConfirmed && result.canExportConfirmedCutSheet ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                    {isConfirmed && result.canExportConfirmedCutSheet
                      ? '✅ ĐÃ NGHIỆM THU: Đủ điều kiện xuất lệnh cắt chính thức tại xưởng'
                      : '⚠️ CHƯA XÁC NHẬN: Bản nháp — không dùng làm lệnh cắt xưởng'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {projectId && (
                    <button
                      type="button"
                      onClick={() => handleSaveToProject(false)}
                      className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1.5 border border-slate-700 shadow"
                    >
                      <Save className="w-4 h-4 text-amber-400" />
                      <span>Lưu nháp hồ sơ</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!result.isValid) {
                        alert('Không thể xác nhận: Kích thước hình học chưa hợp lệ!');
                        return;
                      }
                      if (jointGapMm > 0) {
                        alert('Lưu ý: Khe ron > 0mm. Bài HV02 ghép phẳng khít sống yêu cầu ron = 0mm để xuất lệnh cắt chính thức.');
                        return;
                      }
                      if (projectId) {
                        handleSaveToProject(!isConfirmed);
                      } else {
                        setIsConfirmed(!isConfirmed);
                      }
                    }}
                    className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow ${
                      isConfirmed && result.canExportConfirmedCutSheet
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                    }`}
                  >
                    {isConfirmed && result.canExportConfirmedCutSheet ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Đã xác nhận (Bấm để đo lại)</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Xác nhận số đo công trình</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Báo lỗi hoặc cảnh báo hình học thời gian thực */}
            {!result.isValid && (
              <div className="p-3.5 rounded-2xl bg-red-950/80 border border-red-500 text-red-200 text-xs space-y-1 shadow-lg">
                <span className="font-bold text-red-300 block">Lỗi hình học không thể tạo sao:</span>
                {result.validation.errors.map((err, i) => (
                  <p key={i}>• {err}</p>
                ))}
              </div>
            )}

            {result.validation.warnings.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-950/70 border border-amber-500 text-amber-200 text-xs space-y-1 shadow-lg">
                <span className="font-bold text-amber-300 block">Lưu ý thực tế từ chuyên gia nghề đá:</span>
                {result.validation.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {/* BẢNG ĐỐI CHIẾU SỐ ĐO THỰC ĐỊA */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                Bảng Kích Thước Đối Chứng Để Cầm Thước Đo Thực Tế:
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {result.crossChecks.map((item, idx) => (
                  <div key={idx} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">{item.name}</span>
                    <span className="text-sm font-mono font-black text-amber-400 block">
                      {item.expectedValue.toFixed(2)} {item.unit}
                    </span>
                    <span className="text-[10px] text-slate-500 block truncate" title={item.formula}>
                      {item.formula}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* --- ĐÍCH 2: TÔI ĐANG LÀM DƯỠNG / VẠCH ĐÁ (CORE ANIMATION & JIG) --- */}
        {activeTab === 'jig' && (
          <div className="space-y-4">
            {/* Thanh chuyển đổi 2 Phương pháp dựng hình */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-2.5 rounded-2xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMethod('ruler_square');
                    setCurrentStepIdx(0);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    method === 'ruler_square'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Cách A: Thước mét + Ke vuông</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMethod('compass_protractor');
                    setCurrentStepIdx(0);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    method === 'compass_protractor'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Cách B: Compa + Thước đo góc</span>
                </button>
              </div>

              {/* Nút xuất dưỡng in 1:1 */}
              <button
                type="button"
                onClick={handlePrint1To1}
                className="px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In Dưỡng A4 Tỷ Lệ 1:1</span>
              </button>
            </div>

            {/* ================= KHUNG HÌNH ĐỘNG SVG TƯƠNG TÁC TỪNG BƯỚC ================= */}
            <div className="bg-slate-950 border-2 border-slate-800 rounded-3xl p-4 flex flex-col gap-3 min-h-[380px] shadow-2xl relative">
              {/* Tiêu đề & Hướng dẫn thao tác của bước hiện tại */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                    BƯỚC {activeSteps.length > 0 ? currentStepIdx + 1 : 0} / {activeSteps.length}
                  </span>
                  <h4 className="text-sm font-black text-slate-100">{currentStep.title}</h4>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{currentStep.instruction}</p>
                </div>
                <div className="shrink-0 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-right">
                  <span className="text-[10px] text-slate-400 block font-semibold">Đo kiểm tra chéo:</span>
                  <span className="text-xs text-emerald-400 font-mono font-bold">
                    {currentStep.checkDescription}
                  </span>
                </div>
              </div>

              {/* BẢN VẼ HÌNH ĐỘNG SVG */}
              <div className="flex-1 flex items-center justify-center min-h-[260px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-900">
                {activeSteps.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 flex flex-col items-center justify-center">
                    <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
                    <span className="font-bold text-slate-200 text-sm">Chưa có bản vẽ hình động</span>
                    <p className="text-xs text-slate-400 mt-1 max-w-md">
                      Kích thước hiện trường chưa hợp lệ hoặc đang bỏ trống. Vui lòng chuyển sang tab "1. Tại công trình" để nhập số đo chính xác.
                    </p>
                  </div>
                ) : (
                <svg
                  viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
                  className="w-full h-64 sm:h-72 select-none"
                >
                  <defs>
                    <style>{`
                      @keyframes drawStepLine {
                        from { stroke-dashoffset: var(--line-len, 200); opacity: 0.3; }
                        to { stroke-dashoffset: 0; opacity: 1; }
                      }
                    `}</style>
                    <marker
                      id="guide-arrow"
                      viewBox="0 0 10 10"
                      refX="5"
                      refY="5"
                      markerWidth="4"
                      markerHeight="4"
                      orient="auto"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
                    </marker>
                  </defs>

                  {/* Lưới trục tọa độ */}
                  <line x1={vbX} y1={0} x2={vbX + vbW} y2={0} stroke="#1e293b" strokeWidth="0.5" />
                  <line x1={0} y1={vbY} x2={0} y2={vbY + vbH} stroke="#1e293b" strokeWidth="0.5" />

                  {/* Vòng tròn mờ đỉnh R và eo r nếu là Cách B */}
                  {method === 'compass_protractor' && (
                    <>
                      <circle cx="0" cy="0" r={result.metrics.R} fill="none" stroke="#334155" strokeWidth="0.6" strokeDasharray="3 3" />
                      <circle cx="0" cy="0" r={result.metrics.r} fill="none" stroke="#334155" strokeWidth="0.6" strokeDasharray="3 3" />
                    </>
                  )}

                  {/* 1. Các nét và điểm của các bước trước (Dựng hình tích lũy mờ - Progressive Drawing) */}
                  {priorLines.map((line: GuideStepLine) => (
                    <g key={`prior-line-${line.id}`} opacity="0.38">
                      <line
                        x1={line.p1.x}
                        y1={toSvgY(line.p1.y)}
                        x2={line.p2.x}
                        y2={toSvgY(line.p2.y)}
                        stroke="#64748b"
                        strokeWidth="0.8"
                        strokeDasharray="2 2"
                      />
                      <text
                        x={(line.p1.x + line.p2.x) / 2 + 1}
                        y={toSvgY((line.p1.y + line.p2.y) / 2) - 1}
                        fill="#64748b"
                        fontSize="2.1"
                        fontFamily="monospace"
                      >
                        {line.label}
                      </text>
                    </g>
                  ))}

                  {priorPoints.map((pt: GuideStepPoint) => (
                    <g key={`prior-pt-${pt.id}`} opacity="0.45">
                      <circle cx={pt.x} cy={toSvgY(pt.y)} r="0.9" fill="#94a3b8" />
                      <text
                        x={pt.x + 1.8}
                        y={toSvgY(pt.y) - 1}
                        fill="#94a3b8"
                        fontSize="2.2"
                        fontFamily="sans-serif"
                      >
                        {pt.label}
                      </text>
                    </g>
                  ))}

                  {/* 2. Các đường nét của bước hiện tại (Vạch tiến dần, có thể pause dừng giữa nét - C10, I04) */}
                  {currentStep.targetLines.map((line: GuideStepLine) => {
                    const isNew = line.style === 'finished' || line.style === 'highlight';
                    const strokeColor =
                      line.style === 'finished'
                        ? '#10b981'
                        : line.style === 'highlight'
                        ? '#f59e0b'
                        : line.style === 'dimension'
                        ? '#38bdf8'
                        : '#64748b';
                    const strokeW = isNew ? '1.8' : '1.0';
                    const lineLen = Math.ceil(Math.hypot(line.p2.x - line.p1.x, line.p2.y - line.p1.y) * 2) || 200;
                    const animDuration = (1.2 / playbackSpeed).toFixed(2);
                    const isAnimating = isNew && !reducedMotion && line.style !== 'construction';

                    return (
                      <g key={line.id}>
                        <line
                          x1={line.p1.x}
                          y1={toSvgY(line.p1.y)}
                          x2={line.p2.x}
                          y2={toSvgY(line.p2.y)}
                          stroke={strokeColor}
                          strokeWidth={strokeW}
                          strokeDasharray={
                            line.style === 'construction'
                              ? '2 2'
                              : isAnimating && (isPlaying || isPausedDuringPlay)
                              ? `${lineLen}`
                              : undefined
                          }
                          style={
                            isAnimating && isPlaying
                              ? ({
                                  '--line-len': `${lineLen}`,
                                  animation: `drawStepLine ${animDuration}s ease-out forwards`,
                                  animationPlayState: 'running',
                                } as React.CSSProperties)
                              : isAnimating && isPausedDuringPlay
                              ? ({
                                  '--line-len': `${lineLen}`,
                                  animation: `drawStepLine ${animDuration}s ease-out forwards`,
                                  animationPlayState: 'paused',
                                } as React.CSSProperties)
                              : undefined
                          }
                        />
                        {/* Nhãn trên đường */}
                        <text
                          x={(line.p1.x + line.p2.x) / 2 + 1}
                          y={toSvgY((line.p1.y + line.p2.y) / 2) - 1}
                          fill={strokeColor}
                          fontSize="2.4"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          {line.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* 3. Các điểm mốc của bước hiện tại */}
                  {currentStep.targetPoints.map((pt) => (
                    <g key={pt.id}>
                      <circle cx={pt.x} cy={toSvgY(pt.y)} r="1.5" fill="#f59e0b" stroke="#020617" strokeWidth="0.4" />
                      <text
                        x={pt.x + 2}
                        y={toSvgY(pt.y) - 1}
                        fill="#f8fafc"
                        fontSize="2.8"
                        fontWeight="black"
                        fontFamily="sans-serif"
                      >
                        {pt.label}
                      </text>
                    </g>
                  ))}
                </svg>
                )}
              </div>

              {/* Chú thích thống nhất hệ trục toạ độ (C10, I04) */}
              <div className="text-[11px] text-slate-400 bg-slate-900/80 px-3 py-2 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-amber-400">Quy ước trục:</strong> Cạnh sống OA đặt dọc trục Y hướng lên 12h. Chân ke H nằm trên OA; từ H giạt vuông góc khoảng HE sang phải (trục X) để xác định đáy eo E.
                </span>
                <span className="font-mono text-slate-500 shrink-0">Hệ phẳng chuẩn XOY</span>
              </div>

              {/* THANH ĐIỀU KHIỂN HÌNH ĐỘNG (PLAYBACK CONTROLS) */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setIsPausedDuringPlay(false);
                      setCurrentStepIdx(0);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title="Về bước đầu"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setIsPausedDuringPlay(false);
                      setCurrentStepIdx((prev) => Math.max(0, prev - 1));
                    }}
                    disabled={currentStepIdx === 0}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
                    title="Bước trước"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying) {
                        setIsPlaying(false);
                        setIsPausedDuringPlay(true);
                      } else {
                        setIsPlaying(true);
                        setIsPausedDuringPlay(false);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition shadow"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{isPlaying ? 'Tạm dừng' : 'Tự động phát'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setIsPausedDuringPlay(false);
                      setCurrentStepIdx((prev) => Math.min(activeSteps.length - 1, prev + 1));
                    }}
                    disabled={currentStepIdx === activeSteps.length - 1}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 transition"
                    title="Bước sau"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Tốc độ phát */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[11px] text-slate-400 font-semibold">Tốc độ:</span>
                  {[0.25, 0.5, 1.0].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2 py-1 rounded-lg font-mono font-bold transition ${
                        playbackSpeed === spd
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {spd}×
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className={`ml-1 px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                      reducedMotion
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                    title="Bật/tắt giảm chuyển động (tiết kiệm pin hoặc tránh rung mắt)"
                  >
                    {reducedMotion ? 'Tĩnh' : 'Động'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ĐÍCH 3: TÔI ĐANG CẮT TẠI XƯỞNG (16 CUT CARDS) --- */}
        {activeTab === 'cut' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow">
              <div>
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
                  XƯỞNG CẮT PHÔI ĐÁ BÀI HV02
                </span>
                <h3 className="text-sm font-black text-slate-100">
                  Tổng 16 Phôi Cắt · Khổ Thô Mỗi Viên: {result.metrics.blankLengthCm} × {result.metrics.blankWidthCm} cm
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {projectId && (
                  <button
                    type="button"
                    onClick={() => handleSaveToProject(false)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition border border-slate-700 shadow"
                  >
                    <Save className="w-4 h-4 text-amber-400" />
                    <span>Lưu nháp</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (projectId) {
                      handleSaveToProject(!isConfirmed);
                    } else {
                      setIsConfirmed(!isConfirmed);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow ${
                    isConfirmed && result.canExportConfirmedCutSheet
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                  }`}
                >
                  {isConfirmed && result.canExportConfirmedCutSheet ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã xác nhận</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Xác nhận lệnh cắt</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyZalo}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition shadow ${
                    copiedZalo
                      ? 'bg-emerald-600 text-white'
                      : result.canExportConfirmedCutSheet
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white font-black'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                  }`}
                >
                  {copiedZalo ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>
                    {copiedZalo
                      ? 'Đã sao chép gửi Zalo!'
                      : result.canExportConfirmedCutSheet
                      ? '📋 Sao chép LỆNH CẮT gửi Zalo'
                      : '📋 Sao chép BẢN NHÁP gửi Zalo'}
                  </span>
                </button>
              </div>
            </div>

            {saveStatusMsg && (
              <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500 text-emerald-300 text-xs font-bold flex items-center gap-2 shadow">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{saveStatusMsg}</span>
              </div>
            )}

            {/* Cảnh báo bản nháp nếu jointGapMm > 0 */}
            {!result.canExportConfirmedCutSheet && (
              <div className="p-3.5 rounded-2xl bg-amber-950/70 border border-amber-500 text-amber-200 text-xs flex items-start gap-2 shadow">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  [BẢN NHÁP — CHƯA XÁC NHẬN DÙNG ĐỂ CẮT ĐÁ]: {result.nominalOnlyReason}
                </span>
              </div>
            )}

            {/* LƯỚI 16 THẺ PHÔI ĐÁ SVG */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {result.pieces.map((piece, idx) => (
                <VisualPieceCard
                  key={piece.id || idx}
                  piece={piece}
                  index={idx}
                  isDraft={!result.canExportConfirmedCutSheet}
                />
              ))}
            </div>
          </div>
        )}

        {/* --- ĐÍCH 4: TÔI ĐANG RÁP THỬ & BÀN GIAO (360° CLOSED LOOP) --- */}
        {activeTab === 'assemble' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow">
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider block">
                  KIỂM TRA ĐỘ KÍN KHÍT VÒNG QUANH TÂM O (360°)
                </span>
                <h3 className="text-sm font-black text-slate-100">
                  Sơ Đồ Ráp Thử 16 Viên Đá Xen Kẽ Sáng / Tối (Chạm vào từng viên để soi cạnh)
                </h3>
              </div>
              <div className="text-right font-mono text-xs text-slate-400">
                <span>Tổng diện tích đá thành phẩm: </span>
                <strong className="text-emerald-400">
                  {(result.metrics.totalStarAreaCm2 / 10000).toFixed(3)} m²
                </strong>
              </div>
            </div>

            {/* BẢN VẼ TỔNG THỂ BÔNG SAO 8 CÁNH (SVG TOÀN THỂ CÓ GẮN NHÃN S1..S8, T1..T8 - C10) */}
            <div className="bg-slate-950 border-2 border-slate-800 rounded-3xl p-4 flex flex-col items-center justify-center min-h-[380px] shadow-2xl relative">
              {(() => {
                const assembleVb = Math.max(result.metrics.R * 1.35, 42);
                return (
                  <svg
                    viewBox={`-${assembleVb} -${assembleVb} ${assembleVb * 2} ${assembleVb * 2}`}
                    className="w-full h-80 sm:h-96 select-none"
                  >
                    {/* Vòng ngoài tham chiếu */}
                    <circle cx="0" cy="0" r={result.metrics.R} fill="none" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />
                    <circle cx="0" cy="0" r={result.metrics.r} fill="none" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />

                    {/* 8 Tam giác Sáng (S1..S8) */}
                    {result.fullStarPolygons.lightTriangles.map((poly, i) => {
                      const petalId = `S${i + 1}`;
                      const isSelected = selectedPetal === petalId;
                      const cx = (poly[0].x + poly[1].x + poly[2].x) / 3;
                      const cy = -(poly[0].y + poly[1].y + poly[2].y) / 3;

                      return (
                        <g
                          key={`light-${i}`}
                          onClick={() => setSelectedPetal(isSelected ? null : petalId)}
                          className="cursor-pointer"
                        >
                          <polygon
                            points={poly.map((p) => `${p.x},${-p.y}`).join(' ')}
                            fill={isSelected ? '#fbbf24' : '#fef3c7'}
                            stroke={isSelected ? '#ef4444' : '#d97706'}
                            strokeWidth={isSelected ? '1.2' : '0.6'}
                            className="transition duration-150"
                          />
                          <text
                            x={cx}
                            y={cy}
                            fontSize="2.4"
                            fontWeight="900"
                            fill={isSelected ? '#78350f' : '#92400e'}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontFamily="sans-serif"
                          >
                            {petalId}
                          </text>
                        </g>
                      );
                    })}

                    {/* 8 Tam giác Tối (T1..T8) */}
                    {result.fullStarPolygons.darkTriangles.map((poly, i) => {
                      const petalId = `T${i + 1}`;
                      const isSelected = selectedPetal === petalId;
                      const cx = (poly[0].x + poly[1].x + poly[2].x) / 3;
                      const cy = -(poly[0].y + poly[1].y + poly[2].y) / 3;

                      return (
                        <g
                          key={`dark-${i}`}
                          onClick={() => setSelectedPetal(isSelected ? null : petalId)}
                          className="cursor-pointer"
                        >
                          <polygon
                            points={poly.map((p) => `${p.x},${-p.y}`).join(' ')}
                            fill={isSelected ? '#38bdf8' : '#1e293b'}
                            stroke={isSelected ? '#ef4444' : '#0284c7'}
                            strokeWidth={isSelected ? '1.2' : '0.6'}
                            className="transition duration-150"
                          />
                          <text
                            x={cx}
                            y={cy}
                            fontSize="2.4"
                            fontWeight="900"
                            fill={isSelected ? '#082f49' : '#bae6fd'}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontFamily="sans-serif"
                          >
                            {petalId}
                          </text>
                        </g>
                      );
                    })}

                    {/* Tâm O */}
                    <circle cx="0" cy="0" r="1.3" fill="#ef4444" />
                    <text x="1.8" y="1.8" fill="#f8fafc" fontSize="2.2" fontWeight="bold">
                      Tâm O
                    </text>
                  </svg>
                );
              })()}
            </div>

            {/* Bảng soi chi tiết cạnh tiếp giáp khi thợ chạm vào một viên (C10) */}
            {selectedPetal && (
              <div className="bg-slate-900 border border-amber-500/50 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-lg animate-in fade-in duration-150">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-amber-400 text-sm">
                      CHI TIẾT VIÊN: {selectedPetal}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded">
                      {selectedPetal.startsWith('S') ? lightMaterial : darkMaterial}
                    </span>
                  </div>
                  <div className="text-slate-300 text-xs mt-1.5 space-y-0.5">
                    <p>
                      • <strong>Cạnh sống OA ({result.metrics.OA.toFixed(1)} cm):</strong> Ghép sống khít với viên{' '}
                      <strong className="text-amber-300">
                        {selectedPetal.startsWith('S') ? `T${selectedPetal.slice(1)}` : `S${selectedPetal.slice(1)}`}
                      </strong>{' '}
                      tạo thành 1 mũi cánh nguyên vẹn.
                    </p>
                    <p>
                      • <strong>Cạnh eo OE ({result.metrics.OE.toFixed(1)} cm):</strong> Ghép eo khép vòng với viên{' '}
                      <strong className="text-sky-300">
                        {selectedPetal.startsWith('S')
                          ? `T${parseInt(selectedPetal.slice(1), 10) === 1 ? 8 : parseInt(selectedPetal.slice(1), 10) - 1}`
                          : `S${(parseInt(selectedPetal.slice(1), 10) % 8) + 1}`}
                      </strong>.
                    </p>
                    <p>
                      • <strong>Cạnh vát ngoài AE ({result.metrics.AE.toFixed(2)} cm):</strong> Đường viền sao lộ ngoài, mài bóng vát sau khi dán cố định.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPetal(null)}
                  className="shrink-0 text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  Bỏ chọn
                </button>
              </div>
            )}

            {/* CẨM NANG 4 BƯỚC RÁP THỬ TẠI CÔNG TRÌNH */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                Quy Trình Ráp Thử Thực Tế Tránh Lệch Cánh & Hở Tâm:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-amber-300 block mb-1">1. Vạch mực 8 trục đỉnh:</strong>
                  Vạch dấu tâm O và bắn laser 8 trục 45° lên mặt phẳng sàn trước khi đặt viên đá đầu tiên.
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-amber-300 block mb-1">2. Ghép từng cặp S + T:</strong>
                  Ghép cặp viên S1 và T1 dọc theo sống cánh OA trước, kiểm tra khe sống khép đều, không lệch mặt bóng.
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-amber-300 block mb-1">3. Khép vòng quanh tâm O:</strong>
                  Lần lượt xếp 8 cặp quanh O. Nếu hở tâm hoặc hở cánh, kiểm tra cạnh ráp eo OE và dung sai mộng ghép thực tế.
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <strong className="text-amber-300 block mb-1">4. Đánh dấu mặt bóng:</strong>
                  Luôn đặt mặt bóng A hướng lên trên, tuyệt đối không lật úp viên đá để đảo chiều.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
