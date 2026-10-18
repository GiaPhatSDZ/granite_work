// src/features/craftsmanWizard/CraftsmanWizard.tsx
import React, { useState, useMemo } from 'react';
import {
  LayoutGrid,
  Pencil,
  Scissors,
} from 'lucide-react';
import type { CraftsmanCoreTemplate, EdgeAttribute, WizardStep } from './types';
import { coreTemplates, createCraftsmanDraft, evaluateCraftsmanDraft } from './coreTemplates';
import type { ContextDraft, ContextDraftPatch } from '../contextLibrary/types';
import { VisualTemplateGallery } from './VisualTemplateGallery';
import { TouchSketchpad } from './TouchSketchpad';
import { WorkshopCutCardsView } from './WorkshopCutCardsView';
import { HV02InteractiveGuide } from '../../components/guide/HV02InteractiveGuide';

export interface CraftsmanWizardProps {
  projectId: number | null;
  onSavedToProject?: (workItemId: number) => void;
  onOpenEngineerMode?: () => void;
}

export const CraftsmanWizard: React.FC<CraftsmanWizardProps> = ({
  projectId,
  onSavedToProject,
  onOpenEngineerMode: _onOpenEngineerMode,
}) => {
  // Bước hiện tại: 1 (Chọn mẫu) -> 2 (Đo trên hình) -> 3 (Thẻ cắt xưởng)
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);

  // Mẫu cốt lõi được chọn (mặc định: Chiếu nghỉ nhân vuông)
  const [selectedTemplate, setSelectedTemplate] = useState<CraftsmanCoreTemplate>(
    () => coreTemplates.find((t) => t.id === 'chieu_nghi_nhan_vien') || coreTemplates[0]
  );

  // Bản nháp đo đạc
  const [draft, setDraft] = useState<ContextDraft>(() =>
    createCraftsmanDraft(selectedTemplate.id)
  );

  // ID hạng mục đã lưu trong CSDL công trình (được giữ ổn định khi chuyển qua lại giữa các bước)
  const [activeWorkItemId, setActiveWorkItemId] = useState<number | undefined>(undefined);

  // Hiển thị modal Cẩm nang hình học thực hành Bài HV02 (Sao 8 cánh)
  const [showHV02Guide, setShowHV02Guide] = useState<boolean>(false);
  const [activeHV02WorkItemId, setActiveHV02WorkItemId] = useState<number | undefined>(undefined);

  // Đổi công trình thì reset activeWorkItemId và draft để tránh mang số đo công trình cũ sang công trình mới (C11)
  React.useEffect(() => {
    setActiveWorkItemId(undefined);
    setDraft(createCraftsmanDraft(selectedTemplate.id));
    setEdgeAttributes({});
  }, [projectId, selectedTemplate.id]);

  // Trạng thái các cạnh thực tế ngoài công trình (áp tường, lộ mũi, líp mòi...)
  const [edgeAttributes, setEdgeAttributes] = useState<Record<string, EdgeAttribute>>({});

  // Đánh giá hình học và tính toán phôi đá theo engine toán học
  const evalResult = useMemo(() => {
    return evaluateCraftsmanDraft(selectedTemplate.id, draft);
  }, [selectedTemplate.id, draft]);

  // Xử lý khi thợ đá chọn một mẫu ở Bước 1
  const handleSelectTemplate = (template: CraftsmanCoreTemplate) => {
    setSelectedTemplate(template);
    const newDraft = createCraftsmanDraft(template.id);
    setDraft(newDraft);
    setEdgeAttributes({});
    setActiveWorkItemId(undefined); // Reset ID hạng mục khi đổi sang mẫu mới
    setCurrentStep(2); // Chuyển thẳng sang Bước 2 để đo
  };

  // Cập nhật từng thông số đo trong nháp: Chỉ đánh dấu trường được sửa thành 'measured'
  const handleChangeDraft = (patch: ContextDraftPatch) => {
    setDraft((prev) => {
      const nextNumbers = patch.numbers ? { ...prev.numbers, ...patch.numbers } : prev.numbers;
      const nextEdges = patch.edges ? { ...prev.edges, ...patch.edges } : prev.edges;
      const nextChoices = patch.choices ? { ...prev.choices, ...patch.choices } : prev.choices;

      const nextFieldSources = { ...(prev.fieldSources || {}) };
      if (patch.numbers) {
        for (const k of Object.keys(patch.numbers)) {
          nextFieldSources[k] = 'measured';
        }
      }

      const hasDefaultField = Object.values(nextFieldSources).some((src) => src === 'template_default');
      const measurementSource = hasDefaultField ? 'sample' : 'measured';

      return {
        ...prev,
        ...patch,
        numbers: nextNumbers,
        edges: nextEdges,
        choices: nextChoices,
        fieldSources: nextFieldSources,
        measurementSource,
        confirmed: false,
        confirmationSignature: undefined,
      };
    });
  };

  // Cập nhật toàn bộ draft (ví dụ khi nạp số mẫu)
  const handleUpdateFullDraft = (newDraft: ContextDraft) => {
    setDraft(newDraft);
  };

  // Cập nhật trạng thái cạnh thực tế
  const handleUpdateEdgeAttribute = (key: string, attr: EdgeAttribute) => {
    setEdgeAttributes((prev) => ({ ...prev, [key]: attr }));

    // Cập nhật cả edges trong draft nếu khớp
    const edgeMapping: Partial<Record<EdgeAttribute, 'wall' | 'exposed' | 'joined'>> = {
      wall_rough: 'wall',
      exposed_nosing: 'exposed',
      overlap_riser: 'joined',
      miter_45: 'exposed',
    };

    if (edgeMapping[attr]) {
      handleChangeDraft({
        edges: { [key]: edgeMapping[attr] },
      });
    }
  };

  return (
    <div className="flex flex-col gap-4 max-w-7xl mx-auto w-full pb-12">
      {/* ================= THANH TIẾN TRÌNH 3 BƯỚC THỢ ĐÁ THỰC CHIẾN ================= */}
      <div className="bg-slate-900 border-2 border-slate-800 rounded-2xl p-2.5 sm:p-3 shadow-xl">
        <div className="grid grid-cols-3 gap-2">
          {/* BƯỚC 1: CHỌN MẪU */}
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-black text-xs transition shadow-sm ${
              currentStep === 1
                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/40'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span className="truncate">1. Chọn Kiểu Mẫu</span>
          </button>

          {/* BƯỚC 2: CHẠM ĐO TRÊN HÌNH */}
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-black text-xs transition shadow-sm ${
              currentStep === 2
                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/40'
                : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Pencil className="w-4 h-4 shrink-0" />
            <span className="truncate">2. Chạm Đo Trên Hình</span>
          </button>

          {/* BƯỚC 3: THẺ CẮT PHÔI XƯỞNG */}
          <button
            type="button"
            onClick={() => {
              if (evalResult.validation.isValid) {
                setCurrentStep(3);
              }
            }}
            disabled={!evalResult.validation.isValid}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-black text-xs transition shadow-sm ${
              currentStep === 3
                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/40'
                : evalResult.validation.isValid
                ? 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                : 'bg-slate-950/50 text-slate-600 border border-slate-800 cursor-not-allowed'
            }`}
          >
            <Scissors className="w-4 h-4 shrink-0" />
            <span className="truncate">
              3. Thẻ Cắt Xưởng
              {evalResult.fabricationReady && ` (${evalResult.preliminaryPieces.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* ================= NỘI DUNG TỪNG BƯỚC ================= */}
      {currentStep === 1 && (
        <VisualTemplateGallery
          selectedTemplateId={selectedTemplate.id}
          onSelectTemplate={handleSelectTemplate}
          onOpenHV02Guide={() => setShowHV02Guide(true)}
        />
      )}

      {currentStep === 2 && (
        <TouchSketchpad
          template={selectedTemplate}
          draft={draft}
          evalResult={evalResult}
          edgeAttributes={edgeAttributes}
          onChangeDraft={handleChangeDraft}
          onUpdateFullDraft={handleUpdateFullDraft}
          onUpdateEdgeAttribute={handleUpdateEdgeAttribute}
          onGoBack={() => setCurrentStep(1)}
          onProceedToStep3={() => setCurrentStep(3)}
        />
      )}

      {currentStep === 3 && (
        <WorkshopCutCardsView
          template={selectedTemplate}
          draft={draft}
          evalResult={evalResult}
          projectId={projectId}
          activeWorkItemId={activeWorkItemId}
          onActiveWorkItemIdChange={setActiveWorkItemId}
          onDraftChange={setDraft}
          onGoBackToSketchpad={() => setCurrentStep(2)}
          onSavedToProject={(id) => {
            setActiveWorkItemId(id);
            if (onSavedToProject) onSavedToProject(id);
          }}
        />
      )}

      {/* Modal Cẩm nang hình học thực hành Bài HV02 */}
      {showHV02Guide && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-5xl my-auto">
            <HV02InteractiveGuide
              projectId={projectId}
              activeWorkItemId={activeHV02WorkItemId}
              onActiveWorkItemIdChange={setActiveHV02WorkItemId}
              onSavedToProject={(id) => {
                if (onSavedToProject) onSavedToProject(id);
              }}
              onClose={() => {
                setShowHV02Guide(false);
                setActiveHV02WorkItemId(undefined);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
