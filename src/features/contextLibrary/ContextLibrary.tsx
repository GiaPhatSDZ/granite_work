// src/features/contextLibrary/ContextLibrary.tsx
import React, { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle,
  AlertCircle,
  Save,
  BookOpen,
  Layers,
  Compass,
  Scissors,
  Check,
} from 'lucide-react';
import { contextTemplates, contextGroups, findTemplates } from './catalog';
import {
  createContextDraft,
  updateContextDraft,
  confirmContextDraft,
} from './draft';
import { evaluateContextDraft } from './models';
import { ContextDrawing } from './ContextDrawing';
import { ContextFields } from './ContextFields';
import {
  saveContextDraftToWorkItem,
  recordToContextDraft,
} from './contextStorage';
import type {
  ContextDraft,
  ContextDraftPatch,
  ContextGroupId,
  ContextTemplate,
} from './types';
import type { WorkItemRecord } from '../../types/stone';

interface ContextLibraryProps {
  projectId: number | null;
  currentWorkItems: WorkItemRecord[];
  restoredItem?: WorkItemRecord | null;
  onSaveSuccess?: () => void;
}

export const ContextLibrary: React.FC<ContextLibraryProps> = ({
  projectId,
  currentWorkItems: _currentWorkItems,
  restoredItem,
  onSaveSuccess,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<ContextGroupId | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('CN02');

  // Bản nháp đang thao tác
  const [draft, setDraft] = useState<ContextDraft>(() => createContextDraft('CN02'));
  const [existingWorkItemId, setExistingWorkItemId] = useState<number | undefined>(undefined);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Khôi phục hồ sơ khi người dùng chọn từ danh sách hạng mục
  const [lastRestoredId, setLastRestoredId] = useState<number | undefined>(undefined);
  if (restoredItem && restoredItem.id !== lastRestoredId && restoredItem.category === 'boi_canh_mau') {
    setLastRestoredId(restoredItem.id);
    const restoredDraft = recordToContextDraft(restoredItem);
    if (restoredDraft) {
      setSelectedTemplateId(restoredDraft.templateId);
      setDraft(restoredDraft);
      setExistingWorkItemId(restoredItem.id);
      setHasUnsavedChanges(false);
    }
  }

  // Danh sách mẫu sau khi lọc và tìm kiếm không dấu
  const filteredTemplates = useMemo(() => {
    return findTemplates(
      searchQuery,
      selectedGroup === 'ALL' ? undefined : selectedGroup
    );
  }, [searchQuery, selectedGroup]);

  const activeTemplate = useMemo(() => {
    return contextTemplates.find((t) => t.id === selectedTemplateId) || contextTemplates[0];
  }, [selectedTemplateId]);

  // Đánh giá hình học & tính toán phôi thời gian thực
  const evalResult = useMemo(() => {
    return evaluateContextDraft(draft);
  }, [draft]);

  // Chuyển sang mẫu khác
  const handleSelectTemplate = (template: ContextTemplate) => {
    if (template.id === selectedTemplateId) return;
    if (hasUnsavedChanges) {
      const proceed = window.confirm(
        'Bạn có thay đổi số đo chưa lưu trên mẫu hiện tại. Bạn có chắc muốn chuyển sang mẫu khác?'
      );
      if (!proceed) return;
    }
    setSelectedTemplateId(template.id);
    setDraft(createContextDraft(template.id));
    setExistingWorkItemId(undefined);
    setHasUnsavedChanges(false);
  };

  const handleChangeDraft = (patch: ContextDraftPatch) => {
    setDraft((prev) => updateContextDraft(prev, patch));
    setHasUnsavedChanges(true);
  };

  const handleUpdateFullDraft = (newDraft: ContextDraft) => {
    setDraft(newDraft);
    setHasUnsavedChanges(true);
  };

  const handleConfirm = () => {
    if (!evalResult.fabricationReady || !evalResult.validation.isValid) return;
    const confirmed = confirmContextDraft(draft);
    setDraft(confirmed);
    setHasUnsavedChanges(true);
  };

  const handleSaveToProject = async () => {
    if (!projectId) {
      alert('Vui lòng tạo hoặc chọn một Công Trình trước khi lưu!');
      return;
    }
    try {
      const savedId = await saveContextDraftToWorkItem(projectId, draft, existingWorkItemId);
      setExistingWorkItemId(savedId);
      setHasUnsavedChanges(false);
      setSaveSuccessMsg('Đã lưu hồ sơ mẫu thành công vào dự án!');
      setTimeout(() => setSaveSuccessMsg(null), 3000);
      if (onSaveSuccess) onSaveSuccess();
    } catch (err: any) {
      alert(`Lỗi khi lưu: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ================= BỘ LỌC NHÓM & THANH TÌM KIẾM 120 MẪU ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm trong 120 mẫu theo mã, tên, vị trí ráp (vd: TH01, CN02, vát mòi, bếp L, chữ U...)"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <span className="text-xs font-mono text-amber-400 font-bold self-end sm:self-center shrink-0">
            {filteredTemplates.length} / 120 Mẫu
          </span>
        </div>

        {/* Nhóm phân hệ 8 nhóm */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedGroup('ALL')}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition ${
              selectedGroup === 'ALL'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Tất cả (120)
          </button>
          {contextGroups.map((g) => {
            const count = contextTemplates.filter((t) => t.group === g.id).length;
            const isActive = selectedGroup === g.id;
            return (
              <button
                key={g.id}
                onClick={() => setSelectedGroup(g.id)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition flex items-center gap-1 ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>{g.name}</span>
                <span className="text-[10px] opacity-75 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Danh sách thẻ mẫu thu gọn theo bộ lọc */}
        <div className="max-h-48 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {filteredTemplates.map((t) => {
            const isSelected = t.id === selectedTemplateId;
            return (
              <button
                key={t.id}
                onClick={() => handleSelectTemplate(t)}
                className={`text-left p-2 rounded-lg border transition flex flex-col justify-between ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="font-mono font-black text-xs text-amber-400">{t.id}</span>
                  {t.supported ? (
                    <span className="text-[9px] bg-emerald-950 text-emerald-400 px-1 py-0.5 rounded font-semibold border border-emerald-800">
                      CAD/Phôi
                    </span>
                  ) : (
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.5 rounded font-semibold">
                      Chỉ dẫn
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-medium line-clamp-1 leading-snug">{t.name}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= THÔNG TIN MẪU HIỆN HÀNH ================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black font-mono text-sm">
              {activeTemplate.id}
            </span>
            <h2 className="text-base font-black text-slate-100">{activeTemplate.name}</h2>
          </div>

          <div className="flex items-center gap-2">
            {activeTemplate.supported ? (
              draft.confirmed ? (
                <span className="flex items-center gap-1 text-xs bg-emerald-950 text-emerald-300 border border-emerald-600 px-2.5 py-1 rounded-full font-bold">
                  <Check className="w-3.5 h-3.5" />
                  Đã xác nhận lệnh cắt
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs bg-amber-950/70 text-amber-300 border border-amber-600/60 px-2.5 py-1 rounded-full font-bold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Bản nháp đo đạc (chưa khóa phôi)
                </span>
              )
            ) : (
              <span className="flex items-center gap-1 text-xs bg-slate-800 text-slate-300 border border-slate-700 px-2.5 py-1 rounded-full font-semibold">
                <BookOpen className="w-3.5 h-3.5" />
                Cẩm nang thực địa & Hồ sơ hiện trạng
              </span>
            )}
          </div>
        </div>

        {/* Hướng dẫn đo mốc & Thích ứng */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
            <p className="font-bold text-amber-400 mb-1 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" />
              Chỉ dẫn mốc đo thực tế:
            </p>
            <p className="text-slate-300 leading-relaxed">{activeTemplate.measurementGuidance}</p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
            <p className="font-bold text-sky-400 mb-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              Quy cách thích ứng & lắp ghép:
            </p>
            <p className="text-slate-300 leading-relaxed">{activeTemplate.adaptation}</p>
          </div>
        </div>
      </div>

      {/* ================= KHÔNG GIAN LÀM VIỆC CHÍNH (2 CỘT) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* CỘT TRÁI: CÁC Ô NHẬP SỐ ĐO & CẤU HÌNH (5/12) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <ContextFields
            draft={draft}
            evalResult={evalResult}
            onChangeDraft={handleChangeDraft}
            onUpdateFullDraft={handleUpdateFullDraft}
          />
        </div>

        {/* CỘT PHẢI: BẢN VẼ HÌNH HỌC, ĐÁNH GIÁ & DANH SÁCH PHÔI (7/12) */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {activeTemplate.supported ? (
            <>
              {/* Bản vẽ SVG trực quan */}
              <ContextDrawing views={evalResult.views} />

              {/* Bảng thông số hình học tính toán (Metrics) */}
              {Object.keys(evalResult.metrics).length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
                  <h4 className="font-bold text-amber-400 text-xs uppercase tracking-wider mb-2">
                    Thông số hình học & Kiểm định
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                    {Object.entries(evalResult.metrics).map(([k, val]) => (
                      <div key={k} className="bg-slate-950 border border-slate-800 rounded p-1.5">
                        <span className="text-slate-400 text-[10px] block font-sans">{k}:</span>
                        <span className="text-amber-200 font-bold">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Danh sách lỗi kiểm định hình học nếu có */}
              {!evalResult.validation.isValid && evalResult.validation.errors.length > 0 && (
                <div className="bg-red-950/80 border border-red-500 rounded-xl p-3 text-xs text-red-200 space-y-1">
                  <p className="font-bold flex items-center gap-1 text-red-300">
                    <AlertCircle className="w-4 h-4" />
                    Số đo hình học chưa hợp lệ:
                  </p>
                  {evalResult.validation.errors.map((err, i) => (
                    <p key={i} className="pl-5">• {err}</p>
                  ))}
                </div>
              )}

              {/* Bảng phôi đá xưởng */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-amber-400 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" />
                    Danh sách phôi đá xưởng (
                    {evalResult.fabricationReady && draft.confirmed
                      ? evalResult.pieces.length
                      : evalResult.preliminaryPieces.length}{' '}
                    tấm)
                  </h4>
                  {evalResult.scopeNote && (
                    <span className="text-[11px] text-slate-400 italic max-w-xs truncate">
                      {evalResult.scopeNote}
                    </span>
                  )}
                </div>

                {evalResult.preliminaryPieces.length > 0 ? (
                  <div className="space-y-2">
                    {evalResult.preliminaryPieces.map((p, idx) => (
                      <div
                        key={p.id || idx}
                        className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-200">
                            {idx + 1}. {p.partName}
                          </span>
                          <span className="font-mono text-amber-300 font-bold">
                            {p.blankLengthCm} × {p.blankWidthCm} cm
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          - Gia công cạnh: <span className="text-slate-300">{p.edgeFinishing}</span>
                        </p>
                        {p.markingInstructions && p.markingInstructions.length > 0 && (
                          <div className="text-[10px] text-amber-400/90 font-mono bg-slate-900/60 p-1.5 rounded">
                            {p.markingInstructions.map((inst, i) => (
                              <p key={i}>• {inst}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic p-2 bg-slate-950 rounded border border-slate-800">
                    Chưa có danh sách phôi (vui lòng nhập đầy đủ các số đo hoặc xem cẩm nang).
                  </p>
                )}
              </div>
            </>
          ) : (
            /* Khung hướng dẫn thực chiến cho 105 mẫu cẩm nang */
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-lg">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
                <BookOpen className="w-7 h-7" />
              </div>

              <div className="max-w-md space-y-2">
                <h3 className="text-base font-black text-slate-100">
                  Chế độ Cẩm nang Hiện trường & Đo đạc
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Mẫu <strong className="text-amber-400">{activeTemplate.id} — {activeTemplate.name}</strong>{' '}
                  được thiết kế để lưu trữ số đo hiện trạng và hỗ trợ người thợ lấy mốc chuẩn xác tại công trình.
                </p>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-left text-xs space-y-2 text-slate-300">
                  <p>
                    <strong className="text-amber-400">Cách đo:</strong> {activeTemplate.measurementGuidance}
                  </p>
                  <p>
                    <strong className="text-sky-400">Phương án lắp ráp:</strong> {activeTemplate.adaptation}
                  </p>
                  <p className="text-slate-400 italic text-[11px] pt-1 border-t border-slate-800/80">
                    * Mẫu này chưa xuất phôi tự động. Mọi số liệu đo và ghi chú của bạn vẫn được lưu trữ nguyên vẹn trong hồ sơ công trình để tra cứu khi thi công.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================= THANH TÁC VỤ DƯỚI (SAVE / CONFIRM) ================= */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveToProject}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg border border-slate-700 text-xs transition shadow"
              >
                <Save className="w-4 h-4 text-amber-400" />
                Lưu vào hồ sơ công trình
              </button>

              {saveSuccessMsg && (
                <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  {saveSuccessMsg}
                </span>
              )}
            </div>

            {activeTemplate.supported && (
              <button
                onClick={handleConfirm}
                disabled={
                  !evalResult.fabricationReady ||
                  !evalResult.validation.isValid ||
                  draft.measurementSource === 'sample'
                }
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-black text-xs transition shadow ${
                  evalResult.fabricationReady &&
                  evalResult.validation.isValid &&
                  draft.measurementSource === 'measured'
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'
                }`}
                title={
                  draft.measurementSource === 'sample'
                    ? 'Vui lòng nhập số đo thực tế trước khi xác nhận phôi'
                    : !evalResult.fabricationReady || !evalResult.validation.isValid
                    ? 'Dữ liệu đo chưa hợp lệ hoặc thiếu thông số'
                    : 'Khóa số đo và đẩy danh sách phôi vào phiếu cắt'
                }
              >
                <Scissors className="w-4 h-4" />
                {draft.confirmed ? 'ĐÃ KHÓA LỆNH CẮT (BẤM ĐỂ CẬP NHẬT)' : 'XÁC NHẬN SỐ ĐO & XUẤT PHÔI'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
