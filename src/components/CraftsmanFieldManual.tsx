// src/components/CraftsmanFieldManual.tsx
import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Ruler, Wrench, CheckCircle2 } from 'lucide-react';

export interface CraftsmanFieldManualProps {
  title?: string;
  fieldMeasuringSteps: string[];
  workshopFabricationSteps: string[];
  proTips?: string[];
  defaultOpen?: boolean;
}

export const CraftsmanFieldManual: React.FC<CraftsmanFieldManualProps> = ({
  title = 'CẨM NANG ĐO CÔNG TRÌNH & GIA CÔNG TẠI XƯỞNG',
  fieldMeasuringSteps,
  workshopFabricationSteps,
  proTips = [],
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/40 rounded-xl overflow-hidden shadow-lg transition-all">
      {/* Header bar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between bg-slate-900/90 hover:bg-slate-850 text-left transition select-none"
      >
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-black text-amber-300 tracking-wide uppercase flex items-center gap-1.5">
              📖 {title}
            </span>
            <p className="text-[10px] text-slate-400 leading-none mt-0.5">
              Quy trình thợ cả cầm tay chỉ việc — Đo chuẩn xác, xẻ phôi không lo đền đá
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs text-amber-400/80 font-mono">
          <span className="text-[11px] hidden sm:inline">{isOpen ? 'Thu gọn' : 'Xem cẩm nang'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Content */}
      {isOpen && (
        <div className="p-3.5 border-t border-slate-800 flex flex-col gap-3 text-xs leading-relaxed">
          {/* 1. Đo Ngoài Công Trình */}
          <div className="bg-slate-950/70 border border-sky-900/40 rounded-lg p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-sky-400 font-bold text-xs uppercase tracking-wide">
              <Ruler className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              (1) Cách Đo Đạc Ngoài Công Trình
            </div>
            <ul className="flex flex-col gap-1.5 text-slate-300 text-[11.5px] pl-1">
              {fieldMeasuringSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-sky-950 text-sky-300 border border-sky-600/50 flex items-center justify-center shrink-0 font-mono text-[10px] font-bold mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="flex-1">{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 2. Vạch Mực & Gia Công Tại Xưởng */}
          <div className="bg-slate-950/70 border border-amber-900/40 rounded-lg p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs uppercase tracking-wide">
              <Wrench className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              (2) Cách Vạch Mực & Gia Công Cắt Xẻ Tại Xưởng
            </div>
            <ul className="flex flex-col gap-1.5 text-slate-300 text-[11.5px] pl-1">
              {workshopFabricationSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-950 text-amber-300 border border-amber-600/50 flex items-center justify-center shrink-0 font-mono text-[10px] font-bold mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="flex-1">{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Mẹo Thợ Cả / Cảnh Báo Tránh Đền Đá */}
          {proTips.length > 0 && (
            <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-2.5 flex flex-col gap-1 text-[11px] text-emerald-300">
              <div className="flex items-center gap-1 font-bold text-emerald-400 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Mẹo Thợ Cả & Bí Quyết Tránh Đền Đá:
              </div>
              <ul className="flex flex-col gap-1 pl-1">
                {proTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-slate-300">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
