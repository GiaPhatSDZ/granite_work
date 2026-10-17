// src/features/craftsmanWizard/WorkshopCutCardsView.tsx
import React, { useState } from 'react';
import {
  Copy,
  Check,
  Save,
  ArrowLeft,
  CheckCircle,
} from 'lucide-react';
import type { CraftsmanCoreTemplate } from './types';
import type { ContextDraft, EvaluatedContextResult } from '../contextLibrary/types';
import { VisualPieceCard } from './VisualPieceCard';
import { saveContextDraftToWorkItem } from '../contextLibrary/contextStorage';
import { confirmContextDraft } from '../contextLibrary/draft';

interface WorkshopCutCardsViewProps {
  template: CraftsmanCoreTemplate;
  draft: ContextDraft;
  evalResult: EvaluatedContextResult;
  projectId: number | null;
  onGoBackToSketchpad: () => void;
  onSavedToProject?: (savedWorkItemId: number) => void;
}

export const WorkshopCutCardsView: React.FC<WorkshopCutCardsViewProps> = ({
  template,
  draft,
  evalResult,
  projectId,
  onGoBackToSketchpad,
  onSavedToProject,
}) => {
  const [copyAllSuccess, setCopyAllSuccess] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [savedItemId, setSavedItemId] = useState<number | undefined>(undefined);

  // Danh sách phôi: Ưu tiên phôi đã xác nhận (pieces), nếu chưa thì lấy phôi sơ bộ (preliminaryPieces)
  const pieceList = evalResult.pieces.length > 0 ? evalResult.pieces : evalResult.preliminaryPieces;

  const totalPieces = pieceList.reduce((sum, p) => sum + p.quantity, 0);
  const totalAreaM2 = (
    pieceList.reduce((sum, p) => sum + (p.blankLengthCm * p.blankWidthCm * p.quantity) / 10000, 0)
  ).toFixed(2);

  // Các nhóm đá trong danh sách phôi
  const colorRoles = Array.from(new Set(pieceList.map((p) => p.colorRole)));

  // Lọc phôi theo nhóm
  const filteredPieces =
    activeFilter === 'ALL' ? pieceList : pieceList.filter((p) => p.colorRole === activeFilter);

  // Sao chép toàn bộ danh sách gửi Zalo xưởng
  const handleCopyAllToZalo = () => {
    const lines = [
      `📦 [THỢ ĐÁ CAD] LỆNH CẮT PHÔI XƯỞNG`,
      `Mẫu: ${template.name.toUpperCase()}`,
      `Tổng số phôi: ${totalPieces} viên | Diện tích thô ước tính: ${totalAreaM2} m²`,
      `-----------------------------------------`,
      ...pieceList.map((p, idx) => {
        return [
          `[Viên #${idx + 1}] ${p.partName} (x${p.quantity} viên)`,
          `- Khổ phôi xẻ thô: ${p.blankLengthCm} × ${p.blankWidthCm} cm`,
          `- Gia công cạnh: ${p.edgeFinishing}`,
          `- Vạch mực thước:`,
          ...p.markingInstructions.map((inst) => `  • ${inst}`),
          `-----------------------------------------`,
        ].join('\n');
      }),
      `* Xuất từ Thợ Đá CAD Pro (Chế độ Thợ Đá Thực Chiến)`,
    ];

    const fullText = lines.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullText);
      setCopyAllSuccess(true);
      setTimeout(() => setCopyAllSuccess(false), 2500);
    }
  };

  // Lưu hồ sơ vào CSDL công trình
  const handleSaveToProject = async () => {
    if (!projectId) {
      alert('Vui lòng chọn hoặc tạo một Công Trình trước khi lưu!');
      return;
    }

    try {
      // Đảm bảo draft đã được xác nhận để lưu đầy đủ phôi
      const draftToSave = draft.confirmed ? draft : confirmContextDraft(draft);
      const id = await saveContextDraftToWorkItem(projectId, draftToSave, savedItemId);
      setSavedItemId(id);
      setSaveSuccessMsg('Đã lưu thành công lệnh cắt vào hồ sơ công trình!');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
      if (onSavedToProject) {
        onSavedToProject(id);
      }
    } catch (err: any) {
      alert(`Lỗi khi lưu vào hồ sơ: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ================= THANH ĐIỀU HƯỚNG TRÊN BƯỚC 3 ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-lg">
        <div>
          <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider block">
            BƯỚC 3: THẺ CẮT PHÔI TỪNG VIÊN
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-100 flex items-center gap-2">
            <span>{template.name}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 font-mono">
              {totalPieces} phôi ({totalAreaM2} m²)
            </span>
          </h2>
        </div>

        {/* Nút hành động chính */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoBackToSketchpad}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-bold transition shadow active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Sửa lại số đo</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAllToZalo}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow active:scale-95 ${
              copyAllSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
            }`}
          >
            {copyAllSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Đã sao chép gửi Zalo!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>📋 Sao chép gửi Zalo xưởng</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveToProject}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition shadow active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>Lưu công trình</span>
          </button>
        </div>
      </div>

      {/* Thông báo đã lưu thành công */}
      {saveSuccessMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500 text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-lg animate-fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* ================= THANH TỔNG HỢP VẬT TƯ & BỘ LỌC PHÔI ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow">
        {/* Bộ lọc nhóm đá */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              activeFilter === 'ALL'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Tất cả ({pieceList.length})
          </button>

          {colorRoles.map((role) => {
            const count = pieceList.filter((p) => p.colorRole === role).length;
            const label =
              role === 'primary_light'
                ? 'Đá chính'
                : role === 'core_dark'
                ? 'Đá nhân'
                : role === 'accent_mid'
                ? 'Đá viền'
                : 'Cổ đứng';
            return (
              <button
                key={role}
                type="button"
                onClick={() => setActiveFilter(role)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeFilter === role
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* Tổng diện tích & số viên */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-slate-400">
            Tổng phôi: <strong className="text-amber-400">{totalPieces} viên</strong>
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400">
            Diện tích thô: <strong className="text-emerald-400">{totalAreaM2} m²</strong>
          </span>
        </div>
      </div>

      {/* ================= DANH SÁCH CÁC THẺ PHÔI ĐÁ SVG ================= */}
      {filteredPieces.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPieces.map((piece, idx) => (
            <VisualPieceCard key={piece.id || idx} piece={piece} index={idx} />
          ))}
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 space-y-2">
          <p className="text-sm font-semibold">Chưa có phôi đá nào phù hợp với bộ lọc hiện tại.</p>
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className="text-xs text-amber-400 underline font-bold"
          >
            Xem lại tất cả các viên phôi
          </button>
        </div>
      )}
    </div>
  );
};
