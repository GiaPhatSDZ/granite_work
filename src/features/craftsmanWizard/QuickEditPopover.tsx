// src/features/craftsmanWizard/QuickEditPopover.tsx
import React, { useState, useEffect } from 'react';
import { X, Check, Sparkles, Layers } from 'lucide-react';
import type { DimensionPillSpec, EdgeAttribute } from './types';
import type { BorderSuggestion } from '../contextLibrary/types';

interface QuickEditPopoverProps {
  isOpen: boolean;
  pill: DimensionPillSpec | null;
  currentValue: number | null;
  currentEdgeAttr?: EdgeAttribute;
  borderSuggestions?: BorderSuggestion[];
  onApplyValue: (newVal: number) => void;
  onApplyEdgeAttr?: (attr: EdgeAttribute) => void;
  onClose: () => void;
}

export const QuickEditPopover: React.FC<QuickEditPopoverProps> = ({
  isOpen,
  pill,
  currentValue,
  currentEdgeAttr = 'exposed_nosing',
  borderSuggestions = [],
  onApplyValue,
  onApplyEdgeAttr,
  onClose,
}) => {
  const [valStr, setValStr] = useState<string>('');
  const [selectedAttr, setSelectedAttr] = useState<EdgeAttribute>(currentEdgeAttr);

  useEffect(() => {
    if (pill) {
      const initVal = currentValue ?? pill.defaultSample;
      setValStr(String(initVal));
      setSelectedAttr(currentEdgeAttr);
    }
  }, [pill, currentValue, currentEdgeAttr]);

  if (!isOpen || !pill) return null;

  const currentNum = parseFloat(valStr) || 0;

  const handleAdjust = (delta: number) => {
    const nextVal = Math.max(0, Math.round((currentNum + delta) * 100) / 100);
    setValStr(String(nextVal));
  };

  const handleSave = () => {
    const num = parseFloat(valStr);
    if (!Number.isNaN(num) && num >= 0) {
      onApplyValue(num);
      if (onApplyEdgeAttr) onApplyEdgeAttr(selectedAttr);
      onClose();
    }
  };

  const edgeOptions: { id: EdgeAttribute; label: string; icon: string; desc: string }[] = [
    { id: 'exposed_nosing', label: 'Cạnh lộ mũi', icon: '✨', desc: 'Mặt lộ hoàn thiện, mài bóng cạnh' },
    { id: 'miter_45', label: 'Líp mòi 45°', icon: '⚡', desc: 'Vát mép ghép mòi hoàn thiện' },
    { id: 'wall_rough', label: 'Áp tường', icon: '🧱', desc: 'Cắt thô thẳng, gối vào tường' },
    { id: 'overlap_riser', label: 'Giáp cổ bậc', icon: '📐', desc: 'Cạnh tiếp giáp đỡ cổ bậc' },
    { id: 'unconfirmed', label: 'Chưa xác nhận', icon: '❓', desc: 'Chưa chốt cấu tạo cạnh này' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-3">
      <div className="bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom duration-200">
        {/* Header Popover */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div>
            <span className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">
              CHỈNH SỐ ĐO CẠNH
            </span>
            <h3 className="font-bold text-sm text-slate-100">{pill.label}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Ô nhập số lớn cho thợ bấm ngón tay */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs text-slate-300 font-bold">Kích thước hoàn thiện ({pill.unit})</label>
              <span className="text-[11px] text-amber-400 font-semibold">{pill.guideTip}</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                step={pill.step || (pill.isInteger ? '1' : '0.1')}
                value={valStr}
                onChange={(e) => setValStr(e.target.value)}
                autoFocus
                className="flex-1 bg-slate-950 border-2 border-amber-500/80 rounded-xl px-3 py-2.5 text-slate-100 font-mono text-xl font-bold focus:outline-none focus:border-amber-400 shadow-inner"
              />
              <span className="text-base font-bold text-amber-400 font-mono px-2">{pill.unit}</span>
            </div>

            {/* Các nút bấm cộng trừ nhanh */}
            <div className="grid grid-cols-6 gap-1.5 pt-1">
              {[-10, -5, -1, 1, 5, 10].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => handleAdjust(delta)}
                  className={`py-1.5 rounded-lg text-xs font-bold font-mono transition border ${
                    delta > 0
                      ? 'bg-amber-500/10 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>

          {/* Nếu là Viền chiếu nghỉ -> Hiển thị 3 nút Tỷ lệ vàng */}
          {pill.isBorder && borderSuggestions.length > 0 && (
            <div className="bg-slate-950 border border-amber-500/30 rounded-xl p-3 space-y-2">
              <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Gợi ý bản viền theo tỷ lệ vàng cạnh ngắn:
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {borderSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setValStr(String(s.borderCm))}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-left transition"
                  >
                    <span className="text-[10px] text-slate-400 block font-medium line-clamp-1">
                      {s.label}
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-300">
                      {s.borderCm} cm
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chọn tính chất cạnh thực tế */}
          <div className="space-y-1.5">
            <label className="text-xs text-slate-300 font-bold flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              Tính chất gia công cạnh này:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {edgeOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedAttr(opt.id)}
                  className={`p-2 rounded-xl border text-left transition flex items-start gap-2 ${
                    selectedAttr === opt.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base">{opt.icon}</span>
                  <div>
                    <span className="font-bold text-xs block text-slate-200">{opt.label}</span>
                    <span className="text-[10px] text-slate-400 leading-tight block">
                      {opt.desc}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Nút hoàn tất */}
        <div className="p-3.5 border-t border-slate-800 bg-slate-950 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow"
          >
            <Check className="w-4 h-4" />
            <span>Áp dụng số đo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
