import React, { useState, useMemo } from 'react';
import { CircleDot, Wrench, Plus, CheckCircle2, Copy, AlertTriangle } from 'lucide-react';
import {
  calcArcFromChordAndCamber,
  calcCircularColumnStaves,
} from '../../engine/math/curvedStoneGeometry';
import type { StoneCutPiece } from '../../types/stone';

interface Props {
  initialValues?: any;
  onAddCutPieces?: (pieces: StoneCutPiece[], categoryName: string, measurements?: any) => void;
}

export const CurvedStoneWorkbench: React.FC<Props> = ({ initialValues, onAddCutPieces }) => {
  const [activeSubTab, setActiveSubTab] = useState<'arc' | 'column'>(
    initialValues?.subTab === 'column' ? 'column' : 'arc'
  );
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  // Số đo cung tròn mà người thợ đã nhập lại và xác nhận có chủ định (không phải mặc định mẫu).
  // Bắt đầu null khi khôi phục hồ sơ mơ hồ (chỉ có tc* fields, thiếu C/h).
  const [confirmedArc, setConfirmedArc] = useState<{
    chordC: number;
    camberH: number;
  } | null>(null);

  const storedModuleType = initialValues?.moduleType;
  const hasArcMeasurements =
    initialValues?.chordC != null && initialValues?.camberH != null;

  // --- STATE ĐO CUNG TRÒN ---
  // Khi khôi phục hồ sơ mơ hồ (chỉ có tc* fields, thiếu C/h), không điền mặc định 200/20
  // vào ô nhập. Ô bắt đầu trống cho đến khi thợ nhập lại và xác nhận.
  const arcRestoreAmbiguous =
    activeSubTab === 'arc' &&
    Boolean(storedModuleType?.startsWith('curved_stone_arc')) &&
    !hasArcMeasurements;
  const [chordC, setChordC] = useState<number | null>(
    arcRestoreAmbiguous ? null : (initialValues?.chordC ?? null)
  );
  const [camberH, setCamberH] = useState<number | null>(
    arcRestoreAmbiguous ? null : (initialValues?.camberH ?? null)
  );
  const [stoneWidthW, setStoneWidthW] = useState<number>(initialValues?.stoneWidthW ?? 30);
  const [stoneThickMm, setStoneThickMm] = useState<number>(initialValues?.stoneThickMm ?? 18);
  const [cutMargin, setCutMargin] = useState<number>(initialValues?.cutMargin ?? 2.0);
  const [hasRiser, setHasRiser] = useState<boolean>(initialValues?.hasRiser ?? false);
  const [riserHeightCm, setRiserHeightCm] = useState<number>(initialValues?.riserHeightCm ?? 15);
  const [riserMarginCm, setRiserMarginCm] = useState<number>(initialValues?.riserMarginCm ?? 4.0);

  // --- STATE CỘT TRÒN CHIA MÚI ---
  const [rawDiameter, setRawDiameter] = useState<number>(initialValues?.rawDiameter ?? 36);
  const [colClearance, setColClearance] = useState<number>(initialValues?.colClearance ?? 2.0);
  const [colStoneThickMm, setColStoneThickMm] = useState<number>(initialValues?.colStoneThickMm ?? 20);
  const [colHeight, setColHeight] = useState<number>(initialValues?.colHeight ?? 300);
  const [facetCount, setFacetCount] = useState<number>(initialValues?.facetCount ?? 12);

  // Khi thay đổi C hoặc h: hạ xác nhận của bộ số cũ (G02-R2-01)
  const handleChordChange = (val: number | null) => {
    setChordC(val);
    if (confirmedArc !== null && (val === null || val !== confirmedArc.chordC)) {
      setConfirmedArc(null);
    }
  };

  const handleCamberChange = (val: number | null) => {
    setCamberH(val);
    if (confirmedArc !== null && (val === null || val !== confirmedArc.camberH)) {
      setConfirmedArc(null);
    }
  };

  // --- TÍNH TOÁN KẾT QUẢ ---
  // Luôn tính theo bộ số đang hiển thị trong ô nhập (không dùng confirmedArc cũ thay thế).
  // Khi ambiguous và chưa xác nhận, ô C/h bắt đầu trống nên không có đầu ra gia công.
  const arcCalc = useMemo(() => {
    if (chordC == null || camberH == null) {
      return { success: false as const, result: null, error: null };
    }
    try {
      const res = calcArcFromChordAndCamber({
        chordLengthCm: chordC,
        camberCm: camberH,
        stoneWidthCm: stoneWidthW,
        stoneThickMm,
        cutMarginCm: cutMargin,
        hasRiser,
        riserHeightCm: hasRiser ? riserHeightCm : undefined,
        riserMarginCm: hasRiser ? riserMarginCm : undefined,
      });
      return { success: true as const, result: res, error: null };
    } catch (err: any) {
      return { success: false as const, result: null, error: err.message || 'Lỗi tính toán cung tròn' };
    }
  }, [chordC, camberH, stoneWidthW, stoneThickMm, cutMargin, hasRiser, riserHeightCm, riserMarginCm]);

  // Khớp xác nhận: số đo hiện tại phải khớp chính xác snapshot đã xác nhận
  const arcMatchesConfirmed =
    chordC != null &&
    camberH != null &&
    confirmedArc != null &&
    confirmedArc.chordC === chordC &&
    confirmedArc.camberH === camberH;

  // Đầu ra arc bị khóa khi:
  // - Không ở tab arc, HOẶC
  // - Ô C hoặc h chưa nhập / null, HOẶC
  // - Là bản khôi phục mơ hồ nhưng chưa được xác nhận khớp với số đo hiện tại (G02-R2-01)
  const arcOutputsLocked =
    activeSubTab !== 'arc' ||
    chordC == null ||
    camberH == null ||
    (arcRestoreAmbiguous && !arcMatchesConfirmed);

  const columnCalc = useMemo(() => {
    try {
      const res = calcCircularColumnStaves({
        rawDiameterCm: rawDiameter,
        clearanceCm: colClearance,
        stoneThickMm: colStoneThickMm,
        heightCm: colHeight,
        facetCount,
      });
      return { success: true as const, result: res, error: null };
    } catch (err: any) {
      return { success: false as const, result: null, error: err.message || 'Lỗi tính toán cột tròn' };
    }
  }, [rawDiameter, colClearance, colStoneThickMm, colHeight, facetCount]);

  const arcResult = arcCalc.result;
  const columnResult = columnCalc.result;

  const handleApplyPieces = (pieces: StoneCutPiece[], categoryName: string) => {
    // Chặn lưu phôi khi đầu ra đang bị khóa hoặc kết quả tính chưa hợp lệ (G02-R2-01)
    if (activeSubTab === 'arc') {
      if (arcOutputsLocked || !arcResult || !arcCalc.success) return;
      if (arcRestoreAmbiguous && !arcMatchesConfirmed) return;
    }
    if (onAddCutPieces) {
      // Đảm bảo measurements và pieces xuất phát từ CÙNG MỘT SNAPSHOT arcResult duy nhất
      const measurements =
        activeSubTab === 'arc' && arcResult
          ? {
              moduleType: 'curved_stone_arc',
              tab3Mode: 'curved_stone',
              subTab: 'arc',
              chordC: arcResult.chordLengthCm,
              camberH: arcResult.camberCm,
              stoneWidthW: arcResult.stoneWidthCm,
              stoneThickMm: arcResult.stoneThickMm,
              cutMargin: arcResult.cutMarginCm,
              hasRiser: Boolean(arcResult.hasRiser ?? hasRiser),
              riserHeightCm: arcResult.riserHeightCm ?? (hasRiser ? riserHeightCm : undefined),
              riserMarginCm: arcResult.riserMarginCm ?? (hasRiser ? riserMarginCm : undefined),
            }
          : {
              moduleType: 'curved_stone_column',
              tab3Mode: 'curved_stone',
              subTab: 'column',
              rawDiameter,
              colClearance,
              colStoneThickMm,
              colHeight,
              facetCount,
            };
      onAddCutPieces(pieces, categoryName, measurements);
      setAddedNotice(`Đã chuyển ${pieces.length} hạng mục phôi vào danh sách cắt xẻ!`);
      setTimeout(() => setAddedNotice(null), 3500);
    }
  };

  const handleConfirmArcMeasurements = () => {
    if (chordC == null || camberH == null) return;
    // Chỉ mở khóa khi số đo vừa nhập vượt qua kiểm miền hình học.
    if (!arcCalc.success || !arcCalc.result) return;
    setConfirmedArc({ chordC, camberH });
  };

  const handleCopyCoordinateTable = () => {
    // Chặn sao chép khi snapshot chưa hiệu lực (mơ hồ/chưa xác nhận/không khớp) — chặn trong handler, không chỉ CSS.
    if (arcOutputsLocked || !arcResult || !arcCalc.success) return;
    if (arcRestoreAmbiguous && !arcMatchesConfirmed) return;
    const text = arcResult.templatePoints
      .map((p) => `Vạch ${p.xCm}cm -> Vồng lên ${p.yCm}cm ${p.note ? `(${p.note})` : ''}`)
      .join('\n');
    const scopeNote = `[PHẠM VI ÁP DỤNG]: Bảng tọa độ chỉ lấy dấu đường cong mép ngoài (bán kính R = ${arcResult.radiusCm}cm, R_trong = ${arcResult.innerRadiusCm}cm, bản rộng W = ${arcResult.stoneWidthCm}cm). Bảng không nối theo thứ tự dòng và chưa đủ để cắt cả viên hoàn thiện (cần kết hợp vạch mép trong và bù mòi 2 đầu).`;
    const templateGuide = arcResult.craftsmanGuide?.templateAdvice ? `\n[HƯỚNG DẪN DỰNG DƯỠNG]: ${arcResult.craftsmanGuide.templateAdvice}` : '';
    navigator.clipboard.writeText(
      `BẢNG TỌA ĐỘ DƯỠNG CONG 1:1 (Dây C = ${arcResult.chordLengthCm}cm, Vồng h = ${arcResult.camberCm}cm, Bán kính R = ${arcResult.radiusCm}cm, R_trong = ${arcResult.innerRadiusCm}cm)\n` +
        `${scopeNote}${templateGuide}\n` +
        text
    );
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 3000);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Thanh chọn chế độ: Đo cung tròn vs Cột tròn chia múi */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
        <button
          onClick={() => setActiveSubTab('arc')}
          className={`py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 ${
            activeSubTab === 'arc'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <CircleDot className="w-4 h-4" />
          <span>1. Đo 2 Số Ra Cung Tròn & Dưỡng 1:1</span>
        </button>
        <button
          onClick={() => setActiveSubTab('column')}
          className={`py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-2 ${
            activeSubTab === 'column'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <CircleDot className="w-4 h-4" />
          <span>2. Chia Múi Ốp Cột Tròn & Góc Vát Cưa</span>
        </button>
      </div>

      {addedNotice && (
        <div className="bg-emerald-950 border border-emerald-500/50 rounded-xl p-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{addedNotice}</span>
        </div>
      )}

      {/* ================= 1. ĐO 2 SỐ RA CUNG TRÒN & DƯỠNG 1:1 ================= */}
      {activeSubTab === 'arc' && (
        <div className="flex flex-col gap-3">
          {/* Nhập số đo hiện trạng ngoài công trình */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <CircleDot className="w-4 h-4" />
                Đo Dây Cung C & Độ Vồng h (Bụng Cung) Ngoài Công Trình
              </span>
              <span className="text-[11px] text-emerald-400 font-mono font-bold">
                {arcResult && !arcOutputsLocked
                  ? `Bán Kính R = ${arcResult.radiusCm} cm (${Math.round((arcResult.radiusCm / 100) * 100) / 100} m)`
                  : arcRestoreAmbiguous && chordC != null && camberH != null && !arcMatchesConfirmed
                  ? 'Đang chờ xác nhận số đo'
                  : 'Đang chờ số đo hợp lệ'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Dây cung C (cm)</label>
                <input
                  type="number"
                  value={chordC ?? ''}
                  onChange={(e) => handleChordChange(e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Chưa đo"
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Độ vồng bụng h (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={camberH ?? ''}
                  onChange={(e) => handleCamberChange(e.target.value === '' ? null : Number(e.target.value))}
                  placeholder="Chưa đo"
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Bản rộng mặt W (cm)</label>
                <input
                  type="number"
                  value={stoneWidthW}
                  onChange={(e) => setStoneWidthW(Number(e.target.value))}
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
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Bù mép xẻ (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={cutMargin}
                  onChange={(e) => setCutMargin(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
            </div>

            {/* Tùy chọn phôi chỉ đứng cổ bậc uốn cong */}
            <div className="flex flex-wrap items-center gap-3 bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-medium">
                <input
                  type="checkbox"
                  checked={hasRiser}
                  onChange={(e) => setHasRiser(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                />
                <span>Kèm phôi chỉ cổ bậc cong (Ốp cổ bậc)</span>
              </label>
              {hasRiser && (
                <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 text-[11px]">Cao cổ (cm):</span>
                    <input
                      type="number"
                      step="0.5"
                      value={riserHeightCm}
                      onChange={(e) => setRiserHeightCm(Number(e.target.value))}
                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 text-[11px]">Bù mòi nối (cm):</span>
                    <input
                      type="number"
                      step="0.5"
                      value={riserMarginCm}
                      onChange={(e) => setRiserMarginCm(Number(e.target.value))}
                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-mono"
                    />
                  </div>
                </div>
              )}
            </div>

            {!arcCalc.success && arcCalc.error && (
              <div className="bg-rose-950/60 border border-rose-500/50 rounded-xl p-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>⚠️ {arcCalc.error}</span>
              </div>
            )}

            {arcRestoreAmbiguous && !arcMatchesConfirmed && (
              <div className="bg-rose-950/60 border border-rose-500/50 rounded-xl p-3 flex flex-col gap-2 text-xs text-rose-200">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    ⚠️ Bản lưu cung tròn không rõ dây cung C và độ vồng h (chỉ có dữ liệu tam cấp).
                    Chưa cho xuất lệnh cắt; vui lòng nhập lại hai số đo trên.
                  </span>
                </div>
                {chordC != null && camberH != null && (
                  <>
                    <button
                      type="button"
                      onClick={handleConfirmArcMeasurements}
                      disabled={!arcCalc.success}
                      className="bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-xs px-2.5 py-1.5 rounded flex items-center gap-1.5 self-start"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Xác nhận số đo đã đo lại</span>
                    </button>
                    {!arcCalc.success && (
                      <span className="text-[11px] text-rose-300">
                        Số đo chưa hợp lệ (dây cung và độ vồng phải là số dương; bản rộng phải nhỏ hơn bán kính).
                        Vui lòng nhập lại.
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
            {arcResult && !arcOutputsLocked && (
              <>
                {/* Bảng tóm tắt kết quả hình học */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-xs">
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Bán Kính Ngoài / Trong</div>
                    <div className="text-amber-400 font-bold">
                      {arcResult.outerRadiusCm} / {arcResult.innerRadiusCm} cm
                    </div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Dài Cung L (Cắt cổ bậc)</div>
                    <div className="text-sky-300 font-bold">{arcResult.arcLengthCm} cm</div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Góc Ở Tâm θ</div>
                    <div className="text-slate-200 font-bold">{arcResult.centralAngleDeg}°</div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Khổ Phôi Bao Chữ Nhật</div>
                    <div className="text-emerald-400 font-bold">
                      {arcResult.blank.widthCm} × {arcResult.blank.lengthCm} cm
                    </div>
                  </div>
                </div>

                {/* Cảnh báo & Chỉ dẫn compa */}
                <div
                  className={`p-2.5 rounded-lg border flex items-start gap-2 text-xs ${
                    arcResult.craftsmanGuide.canUseCompass
                      ? 'bg-sky-950/40 border-sky-600/60 text-sky-200'
                      : 'bg-amber-950/40 border-amber-600/60 text-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <div className="flex flex-col gap-1.5 w-full">
                    <div>
                      <span className="font-bold">Chỉ dẫn lấy dưỡng: </span>
                      {arcResult.craftsmanGuide.compassAdvice}
                    </div>
                    {arcResult.craftsmanGuide.templateAdvice && (
                      <div className="text-[11px] leading-relaxed whitespace-pre-line text-slate-300 border-t border-slate-800/60 pt-1.5">
                        <span className="font-semibold text-amber-300">Quy trình vạch dưỡng 1:1: </span>
                        {arcResult.craftsmanGuide.templateAdvice}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {arcResult && !arcOutputsLocked && (
            <>
              {/* SVG Sơ Đồ Cung Tròn, Dây Cung & Phôi Bao */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Sơ Đồ Dây Cung, Độ Vồng & Khổ Phôi Bao Cắt Lọng
                </span>
                <svg
                  viewBox="0 0 420 200"
                  className="w-full max-w-lg h-52 bg-slate-900 rounded-lg border border-slate-800 shadow-inner"
                >
                  {(() => {
                    const drawChordC = arcResult.chordLengthCm;
                    const drawCamberH = arcResult.camberCm;
                    const spanX = drawCamberH > arcResult.radiusCm ? 2 * arcResult.radiusCm : drawChordC;
                    const spanY = Math.max(drawCamberH, 1);
                    const scaleX = 320 / Math.max(spanX, 1);
                    const scaleY = 110 / spanY;
                    const scale = Math.min(scaleX, scaleY);
                    const x1 = 210 - (drawChordC / 2) * scale;
                    const x2 = 210 + (drawChordC / 2) * scale;
                    const yBase = 150;
                    const rSvg = arcResult.radiusCm * scale;
                    const largeArc = arcResult.centralAngleDeg > 180 ? 1 : 0;
                    const apexY = yBase - drawCamberH * scale;

                    return (
                      <>
                        {/* Phôi bao chữ nhật ôm trọn viên đá */}
                        <rect
                          x={210 - (spanX / 2) * scale - 10}
                          y={apexY - 10}
                          width={spanX * scale + 20}
                          height={drawCamberH * scale + 20}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                        />
                        <text x="210" y={Math.max(16, apexY - 14)} textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="bold">
                          Phôi bao: {arcResult.blank.widthCm} × {arcResult.blank.lengthCm} cm
                        </text>

                        {/* Đường cung ngoài thực tế */}
                        <path
                          d={`M ${x1} ${yBase} A ${rSvg} ${rSvg} 0 ${largeArc} 1 ${x2} ${yBase}`}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="3"
                        />

                        {/* Dây cung C (đường thẳng nối 2 đầu mút) */}
                        <line x1={x1} y1={yBase} x2={x2} y2={yBase} stroke="#64748b" strokeWidth="2" />
                        <text x="210" y={yBase + 15} textAnchor="middle" fill="#94a3b8" fontSize="10">
                          DÂY CUNG C = {drawChordC} cm
                        </text>

                        {/* Mũi tên độ vồng h ở bụng cung */}
                        <line x1="210" y1={yBase} x2="210" y2={apexY} stroke="#ef4444" strokeWidth="2" />
                        <polygon points={`206,${apexY + 8} 210,${apexY} 214,${apexY + 8}`} fill="#ef4444" />
                        <text x="215" y={apexY + 18} fill="#ef4444" fontSize="10" fontWeight="bold">
                          h = {drawCamberH}cm ({arcResult.centralAngleDeg}°)
                        </text>

                        {/* Điểm chấm tọa độ mốc */}
                        <circle cx={x1} cy={yBase} r="3.5" fill="#ef4444" />
                        <circle cx="210" cy={apexY} r="4" fill="#ef4444" />
                        <circle cx={x2} cy={yBase} r="3.5" fill="#ef4444" />
                      </>
                    );
                  })()}
                </svg>
              </div>

              {/* Bảng tọa độ lấy dấu dưỡng cong 1:1 theo mốc 10cm */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-xs font-bold text-amber-400 block">
                      Bảng Tọa Độ Lấy Dấu Dưỡng Cong 1:1 (Cách 10cm đo vồng lên y)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Dùng khi R lớn không thể quay compa. Thợ đo thước dây, chấm điểm theo bảng tọa độ rồi nối dưỡng.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCoordinateTable}
                    disabled={arcOutputsLocked || !arcResult}
                    className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-200 border border-slate-700 px-2.5 py-1 rounded text-xs flex items-center gap-1.5 transition font-medium"
                  >
                    <Copy className="w-3.5 h-3.5 text-amber-400" />
                    <span>{copiedNotice ? 'Đã Sao Chép!' : 'Sao Chép Bảng'}</span>
                  </button>
                </div>

                <div className="overflow-x-auto max-h-56 overflow-y-auto border border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-950 border-b border-slate-800 text-slate-400 text-[11px]">
                      <tr>
                        <th className="py-1.5 px-3">Vạch trên Dây Cung x (cm)</th>
                        <th className="py-1.5 px-3 text-right">Đo Vồng Lên y (cm)</th>
                        <th className="py-1.5 px-3">Ghi Chú Vị Trí</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {arcResult.templatePoints.map((pt, i) => (
                        <tr
                          key={i}
                          className={
                            pt.yCm === arcResult.camberCm
                              ? 'bg-amber-500/15 font-bold text-amber-300'
                              : 'hover:bg-slate-800/40 text-slate-300'
                          }
                        >
                          <td className="py-1.5 px-3">{pt.xCm} cm</td>
                          <td className="py-1.5 px-3 text-right text-emerald-400 font-bold">{pt.yCm} cm</td>
                          <td className="py-1.5 px-3 text-[11px] font-sans text-slate-400">{pt.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Danh sách phôi cắt xẻ */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-amber-400">
                    Phôi Cắt Xẻ Chi Tiết ({arcResult.cutPieces.length} hạng mục)
                  </span>
                  <button
                    type="button"
                    disabled={arcOutputsLocked || !arcResult}
                    onClick={() =>
                      handleApplyPieces(
                        arcResult.cutPieces,
                        `Đá cong Dây ${arcResult.chordLengthCm}cm - Vồng ${arcResult.camberCm}cm`
                      )
                    }
                    className={`bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1 rounded text-xs flex items-center gap-1.5 shadow ${
                      arcOutputsLocked || !arcResult
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:bg-amber-400'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm vào Danh Sách Cắt Phôi</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {arcResult.cutPieces.map((p) => (
                    <div key={p.id} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-200">{p.partName}</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {p.blankWidthCm} × {p.blankLengthCm} cm
                        </span>
                      </div>
                      <ul className="text-[11px] text-slate-400 list-disc list-inside">
                        {p.markingInstructions.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================= 2. CHIA MÚI ỐP CỘT TRÒN ================= */}
      {activeSubTab === 'column' && (
        <div className="flex flex-col gap-3">
          {/* Nhập thông số cột tròn */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <CircleDot className="w-4 h-4" />
                Thông Số Cột Bê Tông Tròn & Số Múi Ghép Khối
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {columnResult ? `Cột Hoàn Thiện: D = ${columnResult.finishDiameterCm} cm` : 'Đang chờ số đo hợp lệ'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cốt thô D (cm)</label>
                <input
                  type="number"
                  value={rawDiameter}
                  onChange={(e) => setRawDiameter(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Hở keo chèn (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={colClearance}
                  onChange={(e) => setColClearance(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Dày đá (mm)</label>
                <input
                  type="number"
                  value={colStoneThickMm}
                  onChange={(e) => setColStoneThickMm(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Chiều cao H (cm)</label>
                <input
                  type="number"
                  value={colHeight}
                  onChange={(e) => setColHeight(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Số múi nan (n)</label>
                <select
                  value={facetCount}
                  onChange={(e) => setFacetCount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                >
                  <option value={8}>8 Múi (Cột nhỏ)</option>
                  <option value={10}>10 Múi</option>
                  <option value={12}>12 Múi (Phổ thông)</option>
                  <option value={14}>14 Múi</option>
                  <option value={16}>16 Múi (Cột lớn)</option>
                </select>
              </div>
            </div>

            {!columnCalc.success && (
              <div className="bg-rose-950/60 border border-rose-500/50 rounded-xl p-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>⚠️ {columnCalc.error}</span>
              </div>
            )}

            {columnResult && (
              <>
                {/* Thông số then chốt cho thợ máy cưa */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-xs">
                  <div className="bg-amber-500/15 border border-amber-500/60 p-2.5 rounded flex flex-col items-center justify-center">
                    <span className="text-[11px] font-sans font-bold text-amber-400">GÓC VÁT LƯỠI CƯA (α)</span>
                    <span className="text-xl font-bold text-amber-300">{columnResult.bladeTiltAngleDeg}°</span>
                    <span className="text-[10px] text-slate-400 font-sans">α = 180° / {facetCount}</span>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Bề Rộng Ngoài Nan Đá</div>
                    <div className="text-emerald-400 font-bold">{columnResult.staveOuterWidthCm} cm</div>
                    <div className="text-[10px] text-slate-400 font-sans">Bề rộng trong: {columnResult.staveInnerWidthCm} cm</div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Phôi Xẻ An Toàn</div>
                    <div className="text-sky-300 font-bold">
                      {columnResult.blankWidthCm} × {colHeight} cm
                    </div>
                    <div className="text-[10px] text-slate-400 font-sans">Đủ thịt mài tròn</div>
                  </div>
                  <div className="bg-slate-950 p-2 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Tổng Số Nan Cần Xẻ</div>
                    <div className="text-amber-400 font-bold">{columnResult.facetCount} thanh phôi</div>
                    <div className="text-[10px] text-slate-400 font-sans">Khép kín 360°</div>
                  </div>
                </div>
              </>
            )}
          </div>

          {columnResult && (
            <>
              {/* SVG Sơ Đồ Cắt Ngang Cột Tròn Ghép Múi */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col items-center">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Sơ Đồ Ghép Khối {facetCount} Múi & Đường Bo Tròn Hoàn Thiện
                </span>
                <svg
                  viewBox="0 0 300 240"
                  className="w-full max-w-sm h-56 bg-slate-900 rounded-lg border border-slate-800 shadow-inner"
                >
                  {/* Vòng tròn hoàn thiện */}
                  <circle cx="150" cy="120" r="85" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 2" />

                  {/* Vòng tròn cốt bê tông */}
                  <circle cx="150" cy="120" r="55" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                  <text x="150" y="118" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="bold">
                    CỐT BÊ TÔNG
                  </text>
                  <text x="150" y="132" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                    D = {rawDiameter} cm
                  </text>

                  {/* Các tia vát mòi 360° / n */}
                  {Array.from({ length: facetCount }).map((_, idx) => {
                    const angle = (idx * 360) / facetCount;
                    const rad = (angle * Math.PI) / 180;
                    const x1 = 150 + 55 * Math.cos(rad);
                    const y1 = 120 + 55 * Math.sin(rad);
                    const x2 = 150 + 88 * Math.cos(rad);
                    const y2 = 120 + 88 * Math.sin(rad);
                    return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ef4444" strokeWidth="1.5" />;
                  })}

                  <text x="150" y="225" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="bold">
                    Đường Kính Hoàn Thiện: D = {columnResult.finishDiameterCm} cm ({facetCount} Múi Líp Vát {columnResult.bladeTiltAngleDeg}°)
                  </text>
                </svg>
              </div>

              {/* Danh mục phôi cắt */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-amber-400">
                    Phôi Cắt Xẻ Nan Đá ({columnResult.cutPieces.length} hạng mục)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyPieces(
                        columnResult.cutPieces,
                        `Cột tròn D=${columnResult.finishDiameterCm}cm (${facetCount} múi)`
                      )
                    }
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1 rounded text-xs flex items-center gap-1.5 shadow"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm vào Danh Sách Cắt Phôi</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {columnResult.cutPieces.map((p) => (
                    <div key={p.id} className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs flex flex-col gap-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-200">{p.partName}</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {p.blankWidthCm} × {p.blankLengthCm} cm (SL: {p.quantity})
                        </span>
                      </div>
                      <ul className="text-[11px] text-slate-400 list-disc list-inside">
                        {p.markingInstructions.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quy trình thợ đá gia công & siết đai cột tròn */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" />
                  Quy Trình Gia Công Nan & Bo Tròn Thân Cột Thực Chiến
                </span>
                <div className="space-y-1.5">
                  {columnResult.craftsmanSteps.map((step, i) => (
                    <div key={i} className="text-xs text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-800/80">
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
