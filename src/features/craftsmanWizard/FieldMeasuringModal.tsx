// src/features/craftsmanWizard/FieldMeasuringModal.tsx
import React from 'react';
import { X, Compass, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';
import type { CraftsmanCoreTemplate } from './types';

interface FieldMeasuringModalProps {
  isOpen: boolean;
  template: CraftsmanCoreTemplate;
  onClose: () => void;
}

export const FieldMeasuringModal: React.FC<FieldMeasuringModalProps> = ({
  isOpen,
  template,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Modal */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm text-slate-100">
              Cẩm Nang Thực Chiến: {template.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung cẩm nang ngắn gọn */}
        <div className="p-4 overflow-y-auto space-y-3.5 text-xs text-slate-300">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5">
            <h4 className="font-bold text-amber-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Cách đo lấy mốc ngoài công trình:
            </h4>
            <p className="leading-relaxed text-slate-200">
              {template.measurementGuideSummary}
            </p>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
            <h4 className="font-bold text-sky-400 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              Mẹo thợ cả khi đo đạc:
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              <li>Luôn bắn laser kiểm tra độ chênh cốt nền thô trước khi chốt chiều cao.</li>
              <li>Với các góc tường bị xéo/lệch ke 90°, đo thêm 1 đường chéo để tính độ vát bù cạnh.</li>
              <li>Cạnh giáp tường luôn để dư 1-2cm cho thợ mài tỉa khớp khít sống tường gạch.</li>
            </ul>
          </div>

          <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 flex items-start gap-2 text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Lưu ý:</strong> Chạm trực tiếp vào từng cạnh trên bản vẽ để chỉnh số đo hoặc đổi trạng thái (Líp mòi 45°, Lộ mũi, Áp tường).
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition shadow"
          >
            Đã hiểu, quay lại đo ➡️
          </button>
        </div>
      </div>
    </div>
  );
};
