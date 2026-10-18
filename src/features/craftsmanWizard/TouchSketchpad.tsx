// src/features/craftsmanWizard/TouchSketchpad.tsx
import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Scissors,
  AlertTriangle,
  Pencil,
  Link2,
  Unlink,
} from 'lucide-react';
import type { CraftsmanCoreTemplate, DimensionPillSpec, EdgeAttribute } from './types';
import type { ContextDraft, ContextDraftPatch, EvaluatedContextResult } from '../contextLibrary/types';
import { ContextDrawing } from '../contextLibrary/ContextDrawing';
import { QuickEditPopover } from './QuickEditPopover';
import { FieldMeasuringModal } from './FieldMeasuringModal';
import { loadContextSamples } from '../contextLibrary/draft';

interface TouchSketchpadProps {
  template: CraftsmanCoreTemplate;
  draft: ContextDraft;
  evalResult: EvaluatedContextResult;
  edgeAttributes: Record<string, EdgeAttribute>;
  onChangeDraft: (patch: ContextDraftPatch) => void;
  onUpdateFullDraft: (newDraft: ContextDraft) => void;
  onUpdateEdgeAttribute: (key: string, attr: EdgeAttribute) => void;
  onGoBack: () => void;
  onProceedToStep3: () => void;
}

export const TouchSketchpad: React.FC<TouchSketchpadProps> = ({
  template,
  draft,
  evalResult,
  edgeAttributes,
  onChangeDraft,
  onUpdateFullDraft,
  onUpdateEdgeAttribute,
  onGoBack,
  onProceedToStep3,
}) => {
  const [activeEditingPill, setActiveEditingPill] = useState<DimensionPillSpec | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [syncBorders, setSyncBorders] = useState<boolean>(() => {
    if (template.id !== 'chieu_nghi_nhan_vien') return true;
    const n = draft.numbers;
    if (n.backBorder != null && n.frontBorder != null && n.backBorder !== n.frontBorder) return false;
    if (n.leftBorder != null && n.frontBorder != null && n.leftBorder !== n.frontBorder) return false;
    if (n.rightBorder != null && n.frontBorder != null && n.rightBorder !== n.frontBorder) return false;
    return true;
  });

  const isBorderKey = (k: string) =>
    k === 'frontBorder' || k === 'backBorder' || k === 'leftBorder' || k === 'rightBorder';

  const handleApplyValue = (key: string, val: number) => {
    // Nếu là viền chiếu nghỉ và đang bật chế độ liên kết 4 viền
    if (template.id === 'chieu_nghi_nhan_vien' && isBorderKey(key) && syncBorders) {
      onChangeDraft({
        numbers: {
          frontBorder: val,
          backBorder: val,
          leftBorder: val,
          rightBorder: val,
        },
      });
    } else {
      // Khi tắt liên kết hoặc các cạnh khác: chỉ sửa đúng cạnh đó
      onChangeDraft({
        numbers: { [key]: val },
      });
    }
  };

  const handleApplyEdgeAttr = (key: string, attr: EdgeAttribute) => {
    onUpdateEdgeAttribute(key, attr);
  };

  const activePills: DimensionPillSpec[] = useMemo(() => {
    if (template.id === 'chieu_nghi_nhan_vien' && !syncBorders) {
      const res: DimensionPillSpec[] = [];
      for (const p of template.pills) {
        if (p.key === 'frontBorder') {
          res.push(
            {
              key: 'frontBorder',
              label: 'Bản rộng viền trước',
              shortLabel: 'Viền trước',
              unit: 'cm',
              defaultSample: 17.25,
              placement: 'center',
              posXPercent: 50,
              posYPercent: 82,
              isBorder: true,
              guideTip: 'Bản rộng viền cạnh trước chiếu nghỉ',
            },
            {
              key: 'backBorder',
              label: 'Bản rộng viền sau',
              shortLabel: 'Viền sau',
              unit: 'cm',
              defaultSample: 17.25,
              placement: 'center',
              posXPercent: 50,
              posYPercent: 20,
              isBorder: true,
              guideTip: 'Bản rộng viền cạnh sau áp tường',
            },
            {
              key: 'leftBorder',
              label: 'Bản rộng viền trái',
              shortLabel: 'Viền trái',
              unit: 'cm',
              defaultSample: 17.25,
              placement: 'center',
              posXPercent: 20,
              posYPercent: 50,
              isBorder: true,
              guideTip: 'Bản rộng viền cạnh bên trái',
            },
            {
              key: 'rightBorder',
              label: 'Bản rộng viền phải',
              shortLabel: 'Viền phải',
              unit: 'cm',
              defaultSample: 17.25,
              placement: 'center',
              posXPercent: 80,
              posYPercent: 50,
              isBorder: true,
              guideTip: 'Bản rộng viền cạnh bên phải',
            }
          );
        } else {
          res.push(p);
        }
      }
      return res;
    }
    return template.pills;
  }, [template, syncBorders]);

  return (
    <div className="flex flex-col gap-3">
      {/* ================= THANH ĐIỀU HƯỚNG TRÊN BƯỚC 2 ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div>
          <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
            BƯỚC 2: CHẠM CẠNH ĐỂ NHẬP SỐ ĐO
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-100 flex items-center gap-2">
            <span>{template.name}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-mono">
              {evalResult.fabricationReady ? `${evalResult.preliminaryPieces.length} phôi` : 'Đo hiện trạng'}
            </span>
          </h2>
        </div>

        {/* Nút tác vụ nhanh */}
        <div className="flex items-center gap-2">
          {template.id === 'chieu_nghi_nhan_vien' && (
            <button
              type="button"
              onClick={() => setSyncBorders(!syncBorders)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition shadow ${
                syncBorders
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
              title={syncBorders ? 'Đang bật đồng bộ 4 viền bằng nhau' : 'Đang cho phép chỉnh từng viền độc lập'}
            >
              {syncBorders ? <Link2 className="w-3.5 h-3.5" /> : <Unlink className="w-3.5 h-3.5" />}
              <span className="text-xs font-bold">
                {syncBorders ? '🔗 Liên kết 4 viền' : '🔓 Viền độc lập'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onUpdateFullDraft(loadContextSamples(draft))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold transition shadow"
            title="Nạp số đo mẫu ví dụ để xem trước"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Nạp số mẫu</span>
          </button>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-950/80 hover:bg-sky-900 text-sky-300 border border-sky-700 text-xs font-bold transition shadow"
          >
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <span>? Cách đo & Mốc</span>
          </button>
        </div>
      </div>

      {/* ================= VÙNG BẢN VẼ CHÍNH 70% MÀN HÌNH + NHÃN KÍCH THƯỚC ================= */}
      <div className="relative bg-slate-950 border-2 border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col min-h-[360px] sm:min-h-[460px]">
        {/* Bản vẽ SVG CAD 2D */}
        <div className="flex-1 w-full h-full">
          <ContextDrawing views={evalResult.views} />
        </div>

        {/* ================= THANH CÁC NHÃN KÍCH THƯỚC TƯƠNG TÁC (ON-CANVAS PILLS) ================= */}
        <div className="p-3 bg-slate-900/90 border-t border-slate-800 backdrop-blur-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Pencil className="w-3.5 h-3.5" />
              Chạm ngón tay vào cạnh bên dưới để sửa số đo:
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Đơn vị: {template.pills[0]?.unit || 'cm'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activePills.map((pill) => {
              const currentVal = draft.numbers[pill.key] ?? pill.defaultSample;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setActiveEditingPill(pill)}
                  className="group flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-950 border-2 border-amber-500/70 hover:border-amber-400 hover:bg-amber-500/10 text-slate-100 transition shadow-lg active:scale-95"
                >
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-amber-300">
                    {pill.shortLabel}:
                  </span>
                  <span className="text-sm font-black font-mono text-amber-300">
                    {currentVal}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">{pill.unit}</span>
                  <span className="text-xs ml-0.5 text-amber-400 opacity-70 group-hover:opacity-100">
                    ✏️
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cảnh báo nếu hình học chưa khép hoặc có lỗi */}
        {!evalResult.validation.isValid && evalResult.validation.errors.length > 0 && (
          <div className="m-3 p-3 rounded-xl bg-red-950/90 border border-red-500 text-xs text-red-200 flex items-start gap-2 shadow-xl">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold text-red-300">Số đo chưa hợp lệ:</span>
              {evalResult.validation.errors.map((err, i) => (
                <p key={i}>• {err}</p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= THANH TÁC VỤ DƯỚI ĐÁY BƯỚC 2 ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 shadow-lg">
        <button
          type="button"
          onClick={onGoBack}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Đổi kiểu mẫu</span>
        </button>

        <button
          type="button"
          onClick={onProceedToStep3}
          disabled={!evalResult.validation.isValid}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition shadow-lg ${
            evalResult.validation.isValid
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-95'
              : 'bg-slate-800 text-slate-600 border border-slate-700 cursor-not-allowed'
          }`}
        >
          <Scissors className="w-4 h-4" />
          <span>Tiếp tục: Xem thẻ cắt xưởng ({evalResult.preliminaryPieces.length} phôi)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Popover chỉnh số đo trực tiếp */}
      <QuickEditPopover
        isOpen={Boolean(activeEditingPill)}
        pill={activeEditingPill}
        currentValue={activeEditingPill ? (draft.numbers[activeEditingPill.key] ?? null) : null}
        currentEdgeAttr={activeEditingPill ? edgeAttributes[activeEditingPill.key] : undefined}
        borderSuggestions={evalResult.borderSuggestions}
        onApplyValue={(val) => {
          if (activeEditingPill) {
            handleApplyValue(activeEditingPill.key, val);
          }
        }}
        onApplyEdgeAttr={(attr) => {
          if (activeEditingPill) {
            handleApplyEdgeAttr(activeEditingPill.key, attr);
          }
        }}
        onClose={() => setActiveEditingPill(null)}
      />

      {/* Modal cẩm nang thực chiến */}
      <FieldMeasuringModal
        isOpen={isHelpOpen}
        template={template}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
};
