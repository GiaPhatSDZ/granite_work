import React, { useState } from 'react';
import { Ruler, Check, Info, AlertTriangle, Layers, ArrowRight } from 'lucide-react';
import {
  calcFixedTreadStepDivision,
  calcRawBrickStepDivision,
  calcBrickOffsetComparison,
  type StepConvention,
} from '../../engine/math/stepDivision';

export interface ApplyStepDivisionPayload {
  riserToRiserCm: number;
  nosingCm: number;
  overlapCm: number;
  stepCount: number;
  cutWidthCm: number;
  exposedWidthCm: number;
  fixedTreadCm: number;
  convention: StepConvention;
  calculationMode: 'fixed_tread' | 'from_brick';
  rawBrickRunCm?: number;
  firstRiserOffsetCm?: number;
  lastRiserOffsetCm?: number;
}

interface Props {
  initialFixedTreadCm?: number;
  initialNosingCm?: number;
  initialOverlapCm?: number;
  initialConvention?: StepConvention;
  onApplyRiserToRiser?: (payload: ApplyStepDivisionPayload) => void;
  title?: string;
}

export const TwoStepSectionDiagram: React.FC<Props> = ({
  initialFixedTreadCm = 32,
  initialNosingCm = 2.0,
  initialOverlapCm = 1.0,
  initialConvention = 'exposed_nosing_only',
  onApplyRiserToRiser,
  title = 'Bài toán Thợ đá: Ấn định mặt bậc hoàn thiện → Tính khoảng chia cổ bậc',
}) => {
  // Chế độ tính: 'fixed_tread' (Ấn định mặt hoàn thiện & đối chiếu cốt gạch) | 'from_brick' (Từ cốt gạch ra hoàn thiện)
  const [calculationMode, setCalculationMode] = useState<'fixed_tread' | 'from_brick'>('fixed_tread');

  // Thông số chung
  const [fixedTreadCm, setFixedTreadCm] = useState<number>(initialFixedTreadCm);
  const [nosingCm, setNosingCm] = useState<number>(initialNosingCm);
  const [overlapCm, setOverlapCm] = useState<number>(initialOverlapCm);
  const [convention, setConvention] = useState<StepConvention>(initialConvention);

  // Thông số Cốt xây gạch hiện trạng (F01)
  const [rawBrickRunCm, setRawBrickRunCm] = useState<number>(28.5);
  const [stepCount, setStepCount] = useState<number>(5);
  const [firstRiserOffsetCm, setFirstRiserOffsetCm] = useState<number>(2.5);
  const [lastRiserOffsetCm, setLastRiserOffsetCm] = useState<number>(3.0);

  // Kết quả Chế độ B: Ấn định mặt hoàn thiện + đối chiếu cốt gạch
  const fixedResult = calcFixedTreadStepDivision({
    fixedTreadCm,
    nosingCm,
    overlapCm,
    convention,
  });

  const comparisonResult = calcBrickOffsetComparison({
    fixedTreadCm,
    rawBrickRunCm,
    stepCount,
    nosingCm,
    overlapCm,
    convention,
    firstRiserOffsetCm,
  });

  // Kết quả Chế độ A: Từ cốt gạch ra mặt hoàn thiện
  const fromBrickResult = calcRawBrickStepDivision({
    stepCount,
    rawBrickRunCm,
    firstRiserOffsetCm,
    lastRiserOffsetCm,
    nosingCm,
    overlapCm,
  });

  // Chọn bộ kết quả hiển thị chính
  const activeRiserToRiser =
    calculationMode === 'fixed_tread'
      ? fixedResult.active.riserToRiserCm
      : fromBrickResult.riserToRiserCm;

  const activeCutWidth =
    calculationMode === 'fixed_tread'
      ? fixedResult.active.cutWidthCm
      : fromBrickResult.cutWidthCm;

  const activeExposedWidth =
    calculationMode === 'fixed_tread'
      ? fixedResult.active.exposedWidthCm
      : fromBrickResult.exposedWidthCm;

  const formatDisplayCm = (val: number) => {
    const rounded = Number(val.toFixed(2));
    return Number.isFinite(rounded) ? rounded : val;
  };

  const displayRiserToRiser = formatDisplayCm(activeRiserToRiser);
  const displayCutWidth = formatDisplayCm(activeCutWidth);
  const displayExposedWidth = formatDisplayCm(activeExposedWidth);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-4 text-slate-100 shadow-xl">
      {/* Tiêu đề & Chọn Phương Pháp Tính (F01) */}
      <div className="flex flex-col gap-2.5 border-b border-slate-800 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400">
              <Ruler className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-400">{title}</h3>
              <p className="text-[11px] text-slate-400">
                Phân rã chuẩn 3 đoạn: [Gối cổ {overlapCm}cm] + [Khoảng chia cổ] + [Mũi lợi {nosingCm}cm]
              </p>
            </div>
          </div>

          {/* Chọn 2 Hướng Nghiệp Vụ F01 */}
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setCalculationMode('fixed_tread')}
              className={`px-3 py-1.5 rounded font-bold transition flex items-center gap-1.5 ${
                calculationMode === 'fixed_tread'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              Cách B: Chủ nhà ấn định mặt hoàn thiện & Đối chiếu Cốt Gạch
            </button>
            <button
              type="button"
              onClick={() => setCalculationMode('from_brick')}
              className={`px-3 py-1.5 rounded font-bold transition flex items-center gap-1.5 ${
                calculationMode === 'from_brick'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Cách A: Tính từ Cốt Xây Gạch hiện trạng
            </button>
          </div>
        </div>

        {/* Nút chuyển đổi Mốc 1 và Mốc 2 (chỉ khi ở Chế độ B) */}
        {calculationMode === 'fixed_tread' && (
          <div className="flex flex-wrap gap-2 items-center text-xs bg-slate-950/70 p-2 rounded-lg border border-slate-800">
            <span className="text-[11px] text-slate-400 font-semibold">Quy ước con số ấn định:</span>
            <button
              type="button"
              onClick={() => setConvention('exposed_nosing_only')}
              className={`px-2.5 py-1 rounded transition text-[11px] font-bold ${
                convention === 'exposed_nosing_only'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mốc 2: Đo từ mặt bóng cổ ra đầu lợi (Khuyên dùng)
            </button>
            <button
              type="button"
              onClick={() => setConvention('include_nosing_and_overlap')}
              className={`px-2.5 py-1 rounded transition text-[11px] font-bold ${
                convention === 'include_nosing_and_overlap'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mốc 1: Khổ phôi đá gồm cả Lợi + Gối
            </button>
          </div>
        )}
      </div>

      {/* Hàng Nhập Thông Số */}
      {calculationMode === 'fixed_tread' ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
          <div>
            <label className="text-[11px] text-amber-300 font-semibold block mb-1">
              Mặt bậc ấn định (cm):
            </label>
            <input
              type="number"
              step="0.5"
              value={fixedTreadCm}
              onChange={(e) => setFixedTreadCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-amber-500/40 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-300 font-semibold block mb-1">
              Cốt gạch hiện có (cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={rawBrickRunCm}
              onChange={(e) => setRawBrickRunCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-sky-300 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Số bậc (N bậc):
            </label>
            <input
              type="number"
              value={stepCount}
              onChange={(e) => setStepCount(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Mũi lợi (cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={nosingCm}
              onChange={(e) => setNosingCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Gối cổ (cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={overlapCm}
              onChange={(e) => setOverlapCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
          <div>
            <label className="text-[11px] text-amber-300 font-semibold block mb-1">
              Mặt cốt gạch mỗi bậc (cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={rawBrickRunCm}
              onChange={(e) => setRawBrickRunCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-amber-500/40 rounded px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Số bậc (N bậc):
            </label>
            <input
              type="number"
              value={stepCount}
              onChange={(e) => setStepCount(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Đá + hồ cổ 1 (+cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={firstRiserOffsetCm}
              onChange={(e) => setFirstRiserOffsetCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Đá + hồ cổ cuối (-cm):
            </label>
            <input
              type="number"
              step="0.1"
              value={lastRiserOffsetCm}
              onChange={(e) => setLastRiserOffsetCm(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">
              Lợi / Gối (cm):
            </label>
            <div className="flex gap-1">
              <input
                type="number"
                step="0.1"
                value={nosingCm}
                onChange={(e) => setNosingCm(Number(e.target.value))}
                className="w-1/2 bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 font-mono"
                placeholder="Lợi"
              />
              <input
                type="number"
                step="0.1"
                value={overlapCm}
                onChange={(e) => setOverlapCm(Number(e.target.value))}
                className="w-1/2 bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 font-mono"
                placeholder="Gối"
              />
            </div>
          </div>
        </div>
      )}

      {/* BANNER NỔI BẬT NHẤT: KHOẢNG CHIA CỔ VÀ KHỔ PHÔI CẮT */}
      <div className="bg-gradient-to-r from-amber-950/80 via-slate-950 to-slate-900 border-2 border-amber-500/60 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div className="flex flex-col gap-1">
          <span className="text-xs uppercase tracking-wider font-extrabold text-amber-400">
            ★ KHOẢNG CHIA TỪ MẶT BÓNG CỔ n ĐẾN MẶT BÓNG CỔ n+1:
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-mono font-black text-amber-300 drop-shadow">
              {displayRiserToRiser}
            </span>
            <span className="text-base font-bold text-amber-400">cm</span>
            <span className="text-xs text-slate-400 italic ml-2">
              (Thợ căng dây vạch mực chia bậc trên hiện trường)
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {calculationMode === 'fixed_tread' ? (
              <>Công thức: <code className="bg-slate-900 text-amber-300 px-1.5 py-0.5 rounded font-mono font-semibold">{fixedResult.active.formulaDescription}</code></>
            ) : (
              <span className="text-slate-300">{fromBrickResult.craftsmanNote}</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap gap-3 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-5">
          <div className="bg-slate-950/90 border border-emerald-500/30 p-2.5 rounded-lg text-center min-w-[130px]">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Khổ phôi đá cắt</span>
            <span className="text-xl font-mono font-bold text-emerald-400">{displayCutWidth} cm</span>
            <span className="text-[10px] text-slate-500 block">Xẻ tại xưởng</span>
          </div>
          <div className="bg-slate-950/90 border border-sky-500/30 p-2.5 rounded-lg text-center min-w-[130px]">
            <span className="text-[10px] text-slate-400 block uppercase font-bold">Mặt bước chân lộ</span>
            <span className="text-xl font-mono font-bold text-sky-400">{displayExposedWidth} cm</span>
            <span className="text-[10px] text-slate-500 block">Từ cổ ra đầu lợi</span>
          </div>
          {onApplyRiserToRiser && (
            <button
              type="button"
              onClick={() =>
                onApplyRiserToRiser({
                  riserToRiserCm: activeRiserToRiser,
                  nosingCm,
                  overlapCm,
                  stepCount,
                  cutWidthCm: activeCutWidth,
                  exposedWidthCm: activeExposedWidth,
                  fixedTreadCm,
                  convention,
                  calculationMode,
                  rawBrickRunCm,
                  firstRiserOffsetCm,
                  lastRiserOffsetCm,
                })
              }
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition self-center whitespace-nowrap shadow flex items-center gap-1"
            >
              <span>Áp dụng {displayRiserToRiser}cm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* CẢNH BÁO ĐỐI CHIẾU CỐT GẠCH (CHẾ ĐỘ B - F01) */}
      {calculationMode === 'fixed_tread' && (
        <div className={`p-3 rounded-lg border flex items-start gap-2.5 text-xs ${
          comparisonResult.status === 'hụt_cốt'
            ? 'bg-amber-950/30 border-amber-500/50 text-amber-200'
            : comparisonResult.status === 'dư_cốt'
            ? 'bg-rose-950/30 border-rose-500/50 text-rose-200'
            : 'bg-emerald-950/30 border-emerald-500/50 text-emerald-200'
        }`}>
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div className="flex flex-col gap-1">
            <span className="font-bold text-amber-300 uppercase">Đối chiếu cốt gạch hiện trường:</span>
            <p>{comparisonResult.craftsmanAdvice}</p>
          </div>
        </div>
      )}

      {/* HÌNH VẼ MẶT CẮT NGANG 2 BẬC LIÊN TIẾP (SVG) */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-sky-400" />
            Bản vẽ mặt cắt ngang 2 bậc liên tiếp: Phân rã kích thước thực chiến
          </span>
          <span className="font-mono text-[11px] text-amber-400">
            Tỷ lệ minh họa trực quan
          </span>
        </div>

        <div className="w-full overflow-x-auto bg-slate-900/60 rounded-lg p-2 flex justify-center">
          <svg
            viewBox="0 0 760 300"
            className="w-full max-w-[760px] h-auto select-none"
            style={{ minWidth: '600px' }}
          >
            <defs>
              <marker id="arrowAmber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f59e0b" />
              </marker>
              <marker id="arrowEmerald" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#10b981" />
              </marker>
              <marker id="arrowSky" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8" />
              </marker>
              <marker id="arrowOrange" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f97316" />
              </marker>
            </defs>

            {/* Khối bê tông / gạch thô */}
            <path
              d="M 60 270 L 60 190 L 260 190 L 260 90 L 460 90 L 460 30 L 690 30 L 690 270 Z"
              fill="#1e293b"
              stroke="#334155"
              strokeWidth="1.5"
            />
            <text x="350" y="230" fill="#475569" fontSize="13" fontWeight="bold">BÊ TÔNG / GẠCH THÔ CÔNG TRÌNH</text>

            {/* CỔ BẬC n (Bên dưới) */}
            <rect x="236" y="190" width="20" height="75" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
            {/* Đường mặt bóng cổ bậc n */}
            <line x1="256" y1="190" x2="256" y2="280" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="5 3" />
            <text x="256" y="292" fill="#f59e0b" fontSize="11" fontWeight="bold" textAnchor="middle">
              Mặt bóng cổ n
            </text>

            {/* MẶT BẬC n (Tấm đá chính) */}
            <g>
              {/* Đoạn 1: Gối cổ dưới chân cổ n+1 */}
              <rect x="460" y="70" width="30" height="20" fill="#06b6d4" stroke="#0891b2" strokeWidth="1" />
              {/* Đoạn 2: Khoảng từ cổ n đến cổ n+1 */}
              <rect x="256" y="170" width="234" height="20" fill="#38bdf8" stroke="#0284c7" strokeWidth="1" />
              {/* Đoạn 3: Mũi lợi nhô ra ngoài */}
              <path
                d="M 216 170 L 256 170 L 256 190 L 222 190 Q 216 190 216 184 L 216 170 Z"
                fill="#f97316"
                stroke="#ea580c"
                strokeWidth="1"
              />
            </g>

            {/* CỔ BẬC n+1 (Bên trên, ngồi lên mặt bậc n) */}
            <rect x="470" y="70" width="20" height="95" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" />
            {/* Đường mặt bóng cổ bậc n+1 */}
            <line x1="490" y1="50" x2="490" y2="185" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="5 3" />
            <text x="490" y="42" fill="#f59e0b" fontSize="11" fontWeight="bold" textAnchor="middle">
              Mặt bóng cổ n+1
            </text>

            {/* MẶT BẬC n+1 (Mặt bậc trên) */}
            <rect x="450" y="50" width="220" height="20" fill="#38bdf8" stroke="#0284c7" strokeWidth="1" />

            {/* KÍCH THƯỚC ĐOẠN 1: GỐI CỔ */}
            <line x1="460" y1="105" x2="490" y2="105" stroke="#06b6d4" strokeWidth="2" markerStart="url(#arrowSky)" markerEnd="url(#arrowSky)" />
            <text x="475" y="125" fill="#22d3ee" fontSize="11" fontWeight="bold" textAnchor="middle">
              [1] Gối: {overlapCm}cm
            </text>

            {/* KÍCH THƯỚC ĐOẠN 2: KHOẢNG CHIA CỔ */}
            <line x1="256" y1="140" x2="490" y2="140" stroke="#f59e0b" strokeWidth="3" markerStart="url(#arrowAmber)" markerEnd="url(#arrowAmber)" />
            <rect x="300" y="123" width="150" height="22" rx="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
            <text x="375" y="138" fill="#fbbf24" fontSize="12" fontWeight="black" textAnchor="middle">
              [2] CỔ n → CỔ n+1: {activeRiserToRiser} cm
            </text>

            {/* KÍCH THƯỚC ĐOẠN 3: MŨI LỢI */}
            <line x1="216" y1="140" x2="256" y2="140" stroke="#f97316" strokeWidth="2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="236" y="128" fill="#fb923c" fontSize="11" fontWeight="bold" textAnchor="middle">
              [3] Lợi: {nosingCm}cm
            </text>

            {/* ĐƯỜNG GIÓNG TRÊN CÙNG: KHỔ PHÔI ĐÁ CẮT */}
            <line x1="216" y1="15" x2="490" y2="15" stroke="#10b981" strokeWidth="2" markerStart="url(#arrowEmerald)" markerEnd="url(#arrowEmerald)" />
            <line x1="216" y1="12" x2="216" y2="168" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
            <line x1="490" y1="12" x2="490" y2="68" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
            <rect x="290" y="3" width="190" height="22" rx="4" fill="#064e3b" stroke="#10b981" strokeWidth="1" />
            <text x="385" y="18" fill="#34d399" fontSize="12" fontWeight="bold" textAnchor="middle">
              Khổ phôi đá cắt: {displayCutWidth} cm
            </text>

            {/* ĐƯỜNG GIÓNG DƯỚI: MẶT BƯỚC LỘ THỰC TẾ */}
            <line x1="216" y1="215" x2="490" y2="215" stroke="#38bdf8" strokeWidth="2" markerStart="url(#arrowSky)" markerEnd="url(#arrowSky)" />
            <line x1="490" y1="190" x2="490" y2="225" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3" />
            <rect x="280" y="204" width="190" height="20" rx="4" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1" />
            <text x="375" y="218" fill="#7dd3fc" fontSize="11" fontWeight="bold" textAnchor="middle">
              Mặt bước chân lộ ra: {displayExposedWidth} cm
            </text>
          </svg>
        </div>

        {/* Chú thích nghề đá */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-400 bg-slate-950 p-2.5 rounded-lg border border-slate-800/80">
          <div className="flex items-start gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0"></span>
            <span>
              <b>Mốc căng dây thợ:</b> Căng dây thẳng từ mặt bóng cổ trên xuống mặt bóng cổ dưới, lấy cữ đúng <b>{displayRiserToRiser} cm</b>. Toàn bộ sai lệch xây thô ở giữa đều bị triệt tiêu!
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 mt-1 shrink-0"></span>
            <span>
              <b>Khổ phôi đá xẻ ({displayCutWidth} cm):</b> Đã cộng đủ <b>{overlapCm} cm gối cổ</b> và <b>{nosingCm} cm mũi lợi</b>. Thợ cưa xẻ theo khổ này; mức khít khi lắp ráp còn phụ thuộc dung sai cắt và hồ dán thực tế.
            </span>
          </div>
        </div>
        {/* Bảng mốc kéo thước vạch mực chia bậc (Cách A - F01) */}
        {calculationMode === 'from_brick' && fromBrickResult.tapeMarksFromRiser1Cm && fromBrickResult.tapeMarksFromRiser1Cm.length > 0 && (
          <div className="bg-slate-950 p-3 rounded-lg border border-amber-500/30 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Ruler className="w-4 h-4 text-amber-400" />
                Bảng mốc kéo thước thép vạch mực thực tế (Mốc 0 từ Cổ 1)
              </span>
              <span className="text-[11px] font-mono text-emerald-400">
                Tổng hoàn thiện: {fromBrickResult.totalFinishLengthCm} cm
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-1 px-2 text-left">Vị trí cổ bậc</th>
                    {fromBrickResult.tapeMarksFromRiser1Cm.map((_, idx) => (
                      <th key={idx} className="py-1 px-2 font-mono">
                        {idx === 0 ? 'Cổ 1 (Gốc)' : idx === fromBrickResult.stepCount ? `Cổ ${idx + 1} (Kết)` : `Cổ ${idx + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-mono text-amber-300 font-bold">
                    <td className="py-1.5 px-2 text-left text-slate-300 font-sans font-semibold text-[11px]">
                      Vạch thước (cm)
                    </td>
                    {fromBrickResult.tapeMarksFromRiser1Cm.map((mark, idx) => (
                      <td key={idx} className="py-1.5 px-2 bg-slate-900/60 rounded">
                        {Math.round(mark * 100) / 100}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-400 italic">
              * Kéo thẳng đầu thước thép 0cm áp vào mặt bóng Cổ 1, vạch mực lần lượt các mốc trên. Khoảng chia mỗi bậc: {formatDisplayCm(fromBrickResult.riserToRiserCm)} cm (mốc cuối khép đúng tổng chiều dài, không cộng dồn số đã làm tròn).
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
