import React, { useState, useMemo } from 'react';
import { Box, Wrench, Plus, CheckCircle2, Ruler } from 'lucide-react';
import {
  calcSquareColumnAndBase,
  calcFacadeLayout,
  type CornerJointType,
} from '../../engine/math/columnAndFacade';
import type { StoneCutPiece } from '../../types/stone';

interface Props {
  initialValues?: any;
  onAddCutPieces?: (pieces: StoneCutPiece[], categoryName: string, measurements?: any) => void;
}

export const ColumnAndFacadeWorkbench: React.FC<Props> = ({ initialValues, onAddCutPieces }) => {
  const [activeSubTab, setActiveSubTab] = useState<'column' | 'facade'>(
    initialValues?.subTab === 'facade' ? 'facade' : 'column'
  );
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // --- STATE CỘT VUÔNG & CHÂN CỘT ---
  const [rawWidth, setRawWidth] = useState<number>(initialValues?.rawWidth ?? 30);
  const [rawDepth, setRawDepth] = useState<number>(initialValues?.rawDepth ?? 30);
  const [clearance, setClearance] = useState<number>(initialValues?.clearance ?? 2.0);
  const [stoneThickMm, setStoneThickMm] = useState<number>(initialValues?.stoneThickMm ?? 18);
  const [height, setHeight] = useState<number>(initialValues?.height ?? 300);
  const [cornerJoint, setCornerJoint] = useState<CornerJointType>(initialValues?.cornerJoint ?? 'miter_45');
  const [miterPullbackMm, setMiterPullbackMm] = useState<number>(initialValues?.miterPullbackMm ?? 1.0);

  const [hasBase, setHasBase] = useState<boolean>(initialValues?.hasBase ?? true);
  const [baseTierCount, setBaseTierCount] = useState<1 | 2>(initialValues?.baseTierCount ?? 2);
  const [t1Height, setT1Height] = useState<number>(initialValues?.t1Height ?? 15);
  const [t1Flare, setT1Flare] = useState<number>(initialValues?.t1Flare ?? 5.0);
  const [t2Height, setT2Height] = useState<number>(initialValues?.t2Height ?? 10);
  const [t2Flare, setT2Flare] = useState<number>(initialValues?.t2Flare ?? 2.5);
  const [hasBaseCap, setHasBaseCap] = useState<boolean>(initialValues?.hasBaseCap ?? true);

  // --- STATE MẶT TIỀN ---
  const [clearSpan, setClearSpan] = useState<number>(initialValues?.clearSpan ?? 260);
  const [leftColW, setLeftColW] = useState<number>(initialValues?.leftColW ?? 40);
  const [rightColW, setRightColW] = useState<number>(initialValues?.rightColW ?? 40);
  const [colH, setColH] = useState<number>(initialValues?.colH ?? 320);
  const [lintelH, setLintelH] = useState<number>(initialValues?.lintelH ?? 60);
  const [soffitD, setSoffitD] = useState<number>(initialValues?.soffitD ?? 25);
  const [colReturnD, setColReturnD] = useState<number>(initialValues?.colReturnD ?? 20);
  const [maxSlab, setMaxSlab] = useState<number>(initialValues?.maxSlab ?? 220);

  React.useEffect(() => {
    if (!initialValues) return;
    if (initialValues.subTab) setActiveSubTab(initialValues.subTab);
    if (initialValues.rawWidth !== undefined) setRawWidth(initialValues.rawWidth);
    if (initialValues.rawDepth !== undefined) setRawDepth(initialValues.rawDepth);
    if (initialValues.clearance !== undefined) setClearance(initialValues.clearance);
    if (initialValues.stoneThickMm !== undefined) setStoneThickMm(initialValues.stoneThickMm);
    if (initialValues.height !== undefined) setHeight(initialValues.height);
    if (initialValues.cornerJoint !== undefined) setCornerJoint(initialValues.cornerJoint);
    if (initialValues.miterPullbackMm !== undefined) setMiterPullbackMm(initialValues.miterPullbackMm);
    if (initialValues.hasBase !== undefined) setHasBase(initialValues.hasBase);
    if (initialValues.baseTierCount !== undefined) setBaseTierCount(initialValues.baseTierCount);
    if (initialValues.t1Height !== undefined) setT1Height(initialValues.t1Height);
    if (initialValues.t1Flare !== undefined) setT1Flare(initialValues.t1Flare);
    if (initialValues.t2Height !== undefined) setT2Height(initialValues.t2Height);
    if (initialValues.t2Flare !== undefined) setT2Flare(initialValues.t2Flare);
    if (initialValues.hasBaseCap !== undefined) setHasBaseCap(initialValues.hasBaseCap);
    if (initialValues.clearSpan !== undefined) setClearSpan(initialValues.clearSpan);
    if (initialValues.leftColW !== undefined) setLeftColW(initialValues.leftColW);
    if (initialValues.rightColW !== undefined) setRightColW(initialValues.rightColW);
    if (initialValues.colH !== undefined) setColH(initialValues.colH);
    if (initialValues.lintelH !== undefined) setLintelH(initialValues.lintelH);
    if (initialValues.soffitD !== undefined) setSoffitD(initialValues.soffitD);
    if (initialValues.colReturnD !== undefined) setColReturnD(initialValues.colReturnD);
    if (initialValues.maxSlab !== undefined) setMaxSlab(initialValues.maxSlab);
  }, [initialValues]);

  // --- TÍNH TOÁN KẾT QUẢ ---
  const columnResult = useMemo(() => {
    return calcSquareColumnAndBase({
      rawWidthCm: rawWidth,
      rawDepthCm: rawDepth,
      clearanceCm: clearance,
      stoneThickMm,
      heightCm: height,
      cornerJoint,
      miterPullbackMm,
      hasBase,
      baseTierCount,
      baseTier1HeightCm: t1Height,
      baseTier1FlareCm: t1Flare,
      baseTier2HeightCm: t2Height,
      baseTier2FlareCm: t2Flare,
      hasBaseCap,
    });
  }, [
    rawWidth,
    rawDepth,
    clearance,
    stoneThickMm,
    height,
    cornerJoint,
    miterPullbackMm,
    hasBase,
    baseTierCount,
    t1Height,
    t1Flare,
    t2Height,
    t2Flare,
    hasBaseCap,
  ]);

  const facadeResult = useMemo(() => {
    return calcFacadeLayout({
      clearSpanWidthCm: clearSpan,
      leftColumnWidthCm: leftColW,
      rightColumnWidthCm: rightColW,
      columnHeightCm: colH,
      lintelHeightCm: lintelH,
      soffitDepthCm: soffitD,
      columnReturnDepthCm: colReturnD,
      maxSlabLengthCm: maxSlab,
      stoneThickMm,
    });
  }, [
    clearSpan,
    leftColW,
    rightColW,
    colH,
    lintelH,
    soffitD,
    colReturnD,
    maxSlab,
    stoneThickMm,
  ]);

  const handleApplyPieces = (pieces: StoneCutPiece[], categoryName: string) => {
    if (onAddCutPieces) {
      const measurements =
        activeSubTab === 'column'
          ? {
              moduleType: 'column_facade_column',
              tab3Mode: 'column_facade',
              subTab: 'column',
              rawWidth,
              rawDepth,
              clearance,
              stoneThickMm,
              height,
              cornerJoint,
              miterPullbackMm,
              hasBase,
              baseTierCount,
              t1Height,
              t1Flare,
              t2Height,
              t2Flare,
              hasBaseCap,
            }
          : {
              moduleType: 'column_facade_facade',
              tab3Mode: 'column_facade',
              subTab: 'facade',
              clearSpan,
              leftColW,
              rightColW,
              colH,
              lintelH,
              soffitD,
              colReturnD,
              maxSlab,
              stoneThickMm,
            };
      onAddCutPieces(pieces, categoryName, measurements);
      setAddedNotice(`Đã chuyển ${pieces.length} hạng mục phôi vào danh sách cắt xẻ!`);
      setTimeout(() => setAddedNotice(null), 3500);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Thanh chọn phân hệ: Cột vuông & Chân cột vs Mặt tiền đá */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
        <button
          onClick={() => setActiveSubTab('column')}
          className={`py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 ${
            activeSubTab === 'column'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Box className="w-4 h-4" />
          <span>1. Cột Vuông & Chân Cột Giật Cấp</span>
        </button>
        <button
          onClick={() => setActiveSubTab('facade')}
          className={`py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 ${
            activeSubTab === 'facade'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Ruler className="w-4 h-4" />
          <span>2. Mặt Tiền Đá Hoa Cương & Trán Cửa</span>
        </button>
      </div>

      {addedNotice && (
        <div className="bg-emerald-950 border border-emerald-500/50 rounded-xl p-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{addedNotice}</span>
        </div>
      )}

      {/* ================= 1. CỘT VUÔNG & CHÂN CỘT ================= */}
      {activeSubTab === 'column' && (
        <div className="flex flex-col gap-3">
          {/* Bảng nhập thông số */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Box className="w-4 h-4" />
                Thông Số Cột Bê Tông Thô & Cách Ghép Cạnh
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Hoàn thiện: {columnResult.finishWidthCm} × {columnResult.finishDepthCm} cm
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Rộng cốt thô (cm)</label>
                <input
                  type="number"
                  value={rawWidth}
                  onChange={(e) => setRawWidth(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Sâu cốt thô (cm)</label>
                <input
                  type="number"
                  value={rawDepth}
                  onChange={(e) => setRawDepth(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Hở keo/bát râu (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={clearance}
                  onChange={(e) => setClearance(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Dày đá (mm)</label>
                <input
                  type="number"
                  value={stoneThickMm}
                  onChange={(e) => setStoneThickMm(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Chiều cao thân cột (cm)</label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-400 block mb-1">Kiểu ghép góc thân cột</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCornerJoint('miter_45')}
                    className={`py-1.5 px-2 rounded text-xs font-semibold border transition text-left ${
                      cornerJoint === 'miter_45'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>Líp mòi 45° (Giấu mí)</div>
                    <div className="text-[10px] text-slate-400 font-normal">Trừ lùi 1mm chống mẻ</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCornerJoint('butt_overlap')}
                    className={`py-1.5 px-2 rounded text-xs font-semibold border transition text-left ${
                      cornerJoint === 'butt_overlap'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>Ghép chồng mí (Bắt cạnh)</div>
                    <div className="text-[10px] text-slate-400 font-normal">Mặt tiền phủ bì, hông lọt lòng</div>
                  </button>
                </div>
              </div>
            </div>

            {cornerJoint === 'miter_45' && (
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">Trừ lùi mũi líp 45° chống mẻ khi mài vát:</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    value={miterPullbackMm}
                    onChange={(e) => setMiterPullbackMm(Number(e.target.value))}
                    className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-amber-300 font-mono text-right"
                  />
                  <span className="text-slate-400">mm</span>
                </div>
              </div>
            )}

            {/* Cấu hình chân cột giật cấp */}
            <div className="border-t border-slate-800 pt-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold text-sky-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasBase}
                    onChange={(e) => setHasBase(e.target.checked)}
                    className="rounded accent-sky-500"
                  />
                  Gia công Chân Cột (Đế cột giật cấp)
                </label>
                {hasBase && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">Số cấp đế:</span>
                    <button
                      type="button"
                      onClick={() => setBaseTierCount(1)}
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        baseTierCount === 1 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      1 Cấp
                    </button>
                    <button
                      type="button"
                      onClick={() => setBaseTierCount(2)}
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        baseTierCount === 2 ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      2 Cấp
                    </button>
                  </div>
                )}
              </div>

              {hasBase && (
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Cấp 1: Cao (cm)</label>
                    <input
                      type="number"
                      value={t1Height}
                      onChange={(e) => setT1Height(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-sky-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Cấp 1: Nhô ra (cm)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={t1Flare}
                      onChange={(e) => setT1Flare(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-sky-300 font-mono"
                    />
                  </div>
                  {baseTierCount === 2 && (
                    <>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Cấp 2: Cao (cm)</label>
                        <input
                          type="number"
                          value={t2Height}
                          onChange={(e) => setT2Height(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-sky-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Cấp 2: Nhô ra (cm)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={t2Flare}
                          onChange={(e) => setT2Flare(Number(e.target.value))}
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-sky-300 font-mono"
                        />
                      </div>
                    </>
                  )}
                  <div className="col-span-2 sm:col-span-4 flex items-center gap-2 pt-1">
                    <label className="flex items-center gap-2 text-slate-300 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasBaseCap}
                        onChange={(e) => setHasBaseCap(e.target.checked)}
                        className="rounded accent-sky-500"
                      />
                      Có nắp đậy mặt trên đế cột (khung 4 thanh vát mòi ôm thân cột)
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SVG Minh Họa Mặt Cắt Ngang Thân & Đế Cột */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Sơ Đồ Mặt Cắt Ngang & Khung Lớp Gia Công Cột
            </span>
            <svg
              viewBox="0 0 400 240"
              className="w-full max-w-md h-52 bg-slate-900 rounded-lg border border-slate-800 shadow-inner"
            >
              {/* Vùng cấp 1 (Đế ngoài cùng) nếu có */}
              {hasBase && (
                <rect
                  x="70"
                  y="20"
                  width="260"
                  height="200"
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}
              {/* Vùng cấp 2 nếu có */}
              {hasBase && baseTierCount === 2 && (
                <rect
                  x="85"
                  y="35"
                  width="230"
                  height="170"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              )}

              {/* 4 tấm đá thân cột hoàn thiện */}
              <rect
                x="100"
                y="50"
                width="200"
                height="140"
                fill="#f59e0b"
                fillOpacity="0.15"
                stroke="#f59e0b"
                strokeWidth="2.5"
                rx="2"
              />

              {/* Khoảng hở keo / bắt bát */}
              <rect
                x="115"
                y="65"
                width="170"
                height="110"
                fill="#334155"
                fillOpacity="0.3"
                stroke="#64748b"
                strokeWidth="1"
                strokeDasharray="2 2"
              />

              {/* Cốt bê tông thô bên trong */}
              <rect
                x="125"
                y="75"
                width="150"
                height="90"
                fill="#1e293b"
                stroke="#475569"
                strokeWidth="1.5"
              />

              {/* Nhãn cốt bê tông thô */}
              <text x="200" y="115" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">
                CỐT BÊ TÔNG THÔ
              </text>
              <text x="200" y="130" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                {rawWidth} × {rawDepth} cm
              </text>

              {/* Kích thước phủ bì hoàn thiện */}
              <text x="200" y="44" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="bold">
                Phủ bì hoàn thiện: {columnResult.finishWidthCm} × {columnResult.finishDepthCm} cm
              </text>

              {/* Kiểu líp mòi 45 độ ở góc */}
              {cornerJoint === 'miter_45' ? (
                <>
                  <line x1="97" y1="47" x2="108" y2="58" stroke="#ef4444" strokeWidth="2" />
                  <line x1="303" y1="47" x2="292" y2="58" stroke="#ef4444" strokeWidth="2" />
                  <text x="200" y="210" textAnchor="middle" fill="#ef4444" fontSize="10">
                    Líp mòi 45° cả 4 góc (Trừ lùi {miterPullbackMm}mm chống mẻ)
                  </text>
                </>
              ) : (
                <text x="200" y="210" textAnchor="middle" fill="#38bdf8" fontSize="10">
                  Ghép chồng mí (Mặt trước {columnResult.frontBackPieceWidthCm}cm, Hông {columnResult.sidePieceWidthCm}cm)
                </text>
              )}
            </svg>
          </div>

          {/* Danh sách phôi xẻ tại xưởng */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">
                Bóc Tách Phôi Cắt Xẻ Tại Xưởng ({columnResult.cutPieces.length} hạng mục)
              </span>
              <button
                type="button"
                onClick={() =>
                  handleApplyPieces(
                    columnResult.cutPieces,
                    `Cột vuông ${columnResult.finishWidthCm}x${columnResult.finishDepthCm}cm`
                  )
                }
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1 rounded text-xs flex items-center gap-1.5 shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm vào Danh Sách Cắt Phôi</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-1.5 px-2">Tên Hạng Mục</th>
                    <th className="py-1.5 px-2 text-center">SL</th>
                    <th className="py-1.5 px-2 text-right">Khổ Cắt (Rộng × Dài)</th>
                    <th className="py-1.5 px-2">Quy Cách Cạnh / Líp Mòi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {columnResult.cutPieces.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="py-2 px-2 font-sans font-medium text-slate-200">{p.partName}</td>
                      <td className="py-2 px-2 text-center text-amber-400 font-bold">{p.quantity}</td>
                      <td className="py-2 px-2 text-right text-emerald-400 font-bold">
                        {p.blankWidthCm} × {p.blankLengthCm} cm
                      </td>
                      <td className="py-2 px-2 text-[11px] font-sans text-slate-400">{p.edgeFinishing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Hướng dẫn thi công thực chiến 5 bước */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
            <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
              <Wrench className="w-4 h-4" />
              Quy Trình Thi Công Cột & Chân Cột Chuẩn Nghề Thợ Đá
            </span>
            <div className="space-y-1.5">
              {columnResult.craftsmanGuidelines.map((step, i) => (
                <div key={i} className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-800/80">
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. MẶT TIỀN ĐÁ HOA CƯƠNG ================= */}
      {activeSubTab === 'facade' && (
        <div className="flex flex-col gap-3">
          {/* Nhập thông số mặt tiền */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Ruler className="w-4 h-4" />
                Kích Thước Cửa, Cột Biên & Trán Cửa (Đà Ngang)
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Tổng Mặt Tiền: {facadeResult.totalWidthCm} × {facadeResult.totalHeightCm} cm
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Lọt lòng cửa (cm)</label>
                <input
                  type="number"
                  value={clearSpan}
                  onChange={(e) => setClearSpan(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cột biên trái (cm)</label>
                <input
                  type="number"
                  value={leftColW}
                  onChange={(e) => setLeftColW(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cột biên phải (cm)</label>
                <input
                  type="number"
                  value={rightColW}
                  onChange={(e) => setRightColW(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Chiều cao cột (cm)</label>
                <input
                  type="number"
                  value={colH}
                  onChange={(e) => setColH(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cao trán đà (cm)</label>
                <input
                  type="number"
                  value={lintelH}
                  onChange={(e) => setLintelH(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Sâu đáy đà (cm)</label>
                <input
                  type="number"
                  value={soffitD}
                  onChange={(e) => setSoffitD(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Sâu hồi cột hông (cm)</label>
                <input
                  type="number"
                  value={colReturnD}
                  onChange={(e) => setColReturnD(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Khổ slab tối đa (cm)</label>
                <input
                  type="number"
                  value={maxSlab}
                  onChange={(e) => setMaxSlab(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
            </div>

            {/* Banner phân bổ mạch đà đối xứng */}
            <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex flex-col gap-1 text-xs">
              <span className="font-bold text-amber-400">Phương Án Chia Mạch Trán Đà Ngang:</span>
              <p className="text-slate-300">{facadeResult.lintelJointLayout.layoutDescription}</p>
            </div>
          </div>

          {/* SVG Phối Cảnh Mặt Trước Mặt Tiền */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Sơ Đồ Lắp Ghép & Chia Mạch Đối Xứng Mặt Tiền
            </span>
            <svg
              viewBox="0 0 440 260"
              className="w-full max-w-lg h-56 bg-slate-900 rounded-lg border border-slate-800 shadow-inner"
            >
              {/* Lọt lòng cửa */}
              <rect x="110" y="70" width="220" height="180" fill="#0f172a" stroke="#334155" strokeWidth="1" />
              <text x="220" y="160" textAnchor="middle" fill="#64748b" fontSize="11" fontWeight="bold">
                LỌT LÒNG CỬA ({clearSpan}cm)
              </text>

              {/* Cột trái */}
              <rect
                x="50"
                y="70"
                width="60"
                height="180"
                fill="#f59e0b"
                fillOpacity="0.2"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              <text x="80" y="160" textAnchor="middle" fill="#fbbf24" fontSize="10" transform="rotate(-90 80 160)">
                CỘT TRÁI ({leftColW}cm)
              </text>

              {/* Cột phải */}
              <rect
                x="330"
                y="70"
                width="60"
                height="180"
                fill="#f59e0b"
                fillOpacity="0.2"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              <text x="360" y="160" textAnchor="middle" fill="#fbbf24" fontSize="10" transform="rotate(-90 360 160)">
                CỘT PHẢI ({rightColW}cm)
              </text>

              {/* Đà ngang trán cửa */}
              {facadeResult.lintelJointLayout.pieceCount === 1 ? (
                <rect
                  x="50"
                  y="20"
                  width="340"
                  height="50"
                  fill="#0284c7"
                  fillOpacity="0.25"
                  stroke="#0284c7"
                  strokeWidth="2"
                />
              ) : facadeResult.lintelJointLayout.pieceCount === 2 ? (
                <>
                  <rect
                    x="50"
                    y="20"
                    width="170"
                    height="50"
                    fill="#0284c7"
                    fillOpacity="0.25"
                    stroke="#0284c7"
                    strokeWidth="2"
                  />
                  <rect
                    x="220"
                    y="20"
                    width="170"
                    height="50"
                    fill="#0284c7"
                    fillOpacity="0.25"
                    stroke="#0284c7"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <>
                  {/* 3 tấm: bên trái, giữa, bên phải */}
                  <rect
                    x="50"
                    y="20"
                    width="70"
                    height="50"
                    fill="#0284c7"
                    fillOpacity="0.25"
                    stroke="#0284c7"
                    strokeWidth="2"
                  />
                  <rect
                    x="120"
                    y="20"
                    width="200"
                    height="50"
                    fill="#38bdf8"
                    fillOpacity="0.3"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />
                  <rect
                    x="320"
                    y="20"
                    width="70"
                    height="50"
                    fill="#0284c7"
                    fillOpacity="0.25"
                    stroke="#0284c7"
                    strokeWidth="2"
                  />
                </>
              )}

              {/* Tim đối xứng cửa */}
              <line x1="220" y1="10" x2="220" y2="250" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 2" />
              <text x="220" y="16" textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="bold">
                TIM CỬA ĐỐI XỨNG
              </text>

              {/* Chú thích đà */}
              <text x="220" y="48" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold">
                TRÁN ĐÀ NGANG ({facadeResult.totalWidthCm} × {lintelH}cm)
              </text>
            </svg>
          </div>

          {/* Bảng phôi cắt xẻ mặt tiền */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">
                Bóc Tách Phôi Cắt Mặt Tiền ({facadeResult.cutPieces.length} hạng mục)
              </span>
              <button
                type="button"
                onClick={() =>
                  handleApplyPieces(facadeResult.cutPieces, `Mặt tiền ${facadeResult.totalWidthCm}x${facadeResult.totalHeightCm}cm`)
                }
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1 rounded text-xs flex items-center gap-1.5 shadow"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm vào Danh Sách Cắt Phôi</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-1.5 px-2">Tên Hạng Mục</th>
                    <th className="py-1.5 px-2 text-center">SL</th>
                    <th className="py-1.5 px-2 text-right">Khổ Cắt (Rộng × Dài)</th>
                    <th className="py-1.5 px-2">Quy Cách Cạnh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {facadeResult.cutPieces.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="py-2 px-2 font-sans font-medium text-slate-200">{p.partName}</td>
                      <td className="py-2 px-2 text-center text-amber-400 font-bold">{p.quantity}</td>
                      <td className="py-2 px-2 text-right text-emerald-400 font-bold">
                        {p.blankWidthCm} × {p.blankLengthCm} cm
                      </td>
                      <td className="py-2 px-2 text-[11px] font-sans text-slate-400">{p.edgeFinishing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quy trình lắp dựng mặt tiền 5 bước */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
            <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
              <Wrench className="w-4 h-4" />
              Quy Trình Lắp Dựng Mặt Tiền Chuẩn Kỹ Thuật (Chịu Gió & Rung Chấn)
            </span>
            <div className="space-y-1.5">
              {facadeResult.installationSteps.map((step, i) => (
                <div key={i} className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-800/80">
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
