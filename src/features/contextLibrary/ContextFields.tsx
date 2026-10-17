// src/features/contextLibrary/ContextFields.tsx
import React from 'react';
import {
  Sparkles,
  RotateCcw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Info,
  AlertTriangle,
} from 'lucide-react';
import type {
  ContextDraft,
  ContextDraftPatch,
  ContextLayer,
  ContextOpening,
  EvaluatedContextResult,
  ContextEdge,
} from './types';
import { getContextFields } from './fields';
import { createContextLayer, loadContextSamples, applyBorderSuggestion, undoBorderSuggestion } from './draft';

interface ContextFieldsProps {
  draft: ContextDraft;
  evalResult: EvaluatedContextResult;
  onChangeDraft: (patch: ContextDraftPatch) => void;
  onUpdateFullDraft: (newDraft: ContextDraft) => void;
}

export const ContextFields: React.FC<ContextFieldsProps> = ({
  draft,
  evalResult,
  onChangeDraft,
  onUpdateFullDraft,
}) => {
  const fields = getContextFields(draft.templateId);

  // Xử lý thay đổi ô số đo
  const handleNumberChange = (key: string, rawVal: string, isInteger: boolean) => {
    const trimmed = rawVal.trim();
    if (trimmed === '') {
      onChangeDraft({ numbers: { [key]: null } });
      return;
    }
    const parsed = isInteger ? parseInt(trimmed, 10) : parseFloat(trimmed);
    if (!Number.isNaN(parsed)) {
      onChangeDraft({ numbers: { [key]: parsed } });
    }
  };

  // Quản lý tầng chân cột (CC02/CC03)
  const handleAddLayer = () => {
    const nextIdx = draft.layers.length + 1;
    const newLayer = createContextLayer(`layer-${Date.now()}`, `Tầng ${nextIdx}`);
    onChangeDraft({ layers: [...draft.layers, newLayer] });
  };

  const handleUpdateLayer = (idx: number, patch: Partial<ContextLayer>) => {
    const nextLayers = draft.layers.map((l, i) => (i === idx ? { ...l, ...patch } : l));
    onChangeDraft({ layers: nextLayers });
  };

  const handleRemoveLayer = (idx: number) => {
    const nextLayers = draft.layers.filter((_, i) => i !== idx);
    onChangeDraft({ layers: nextLayers });
  };

  const handleMoveLayer = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= draft.layers.length) return;
    const nextLayers = [...draft.layers];
    const temp = nextLayers[idx];
    nextLayers[idx] = nextLayers[targetIdx];
    nextLayers[targetIdx] = temp;
    onChangeDraft({ layers: nextLayers });
  };

  // Quản lý ô khoét bếp / chậu (BE01/BE02)
  const handleAddOpening = () => {
    const nextIdx = draft.openings.length + 1;
    const newOpening: ContextOpening = {
      id: `opening-${Date.now()}`,
      name: `Khoét chậu/bếp ${nextIdx}`,
      wing: 'primary',
      x: 20,
      y: 10,
      width: 50,
      height: 40,
    };
    onChangeDraft({ openings: [...draft.openings, newOpening] });
  };

  const handleUpdateOpening = (idx: number, patch: Partial<ContextOpening>) => {
    const nextOpenings = draft.openings.map((o, i) => (i === idx ? { ...o, ...patch } : o));
    onChangeDraft({ openings: nextOpenings });
  };

  const handleRemoveOpening = (idx: number) => {
    const nextOpenings = draft.openings.filter((_, i) => i !== idx);
    onChangeDraft({ openings: nextOpenings });
  };

  const edgeLabels: Record<string, string> = {
    front: 'Mặt trước (lộ/mũi)',
    back: 'Mặt sau (áp tường/nền)',
    left: 'Cạnh trái',
    right: 'Cạnh phải',
    rearWall: 'Mặt sau áp tường',
  };

  return (
    <div className="flex flex-col gap-4 text-xs">
      {/* Banner cảnh báo nếu đang dùng số đo mẫu ví dụ */}
      {draft.measurementSource === 'sample' && (
        <div className="bg-amber-950/70 border border-amber-500/80 rounded-xl p-3 flex items-start justify-between gap-2 text-amber-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">ĐANG DÙNG SỐ ĐO MẪU ĐỂ THAM KHẢO</p>
              <p className="text-[11px] text-amber-300/80">
                Hãy nhập số đo thực tế tại công trình để kích hoạt lệnh cắt đá.
              </p>
            </div>
          </div>
          <button
            onClick={() =>
              onUpdateFullDraft({
                ...draft,
                measurementSource: 'measured',
                numbers: Object.fromEntries(fields.map((f) => [f.key, null])),
                materialLabel: '',
              })
            }
            className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded text-[11px] shrink-0"
          >
            Nhập số thật
          </button>
        </div>
      )}

      {/* Thông tin hồ sơ & Vị trí thực tế */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
        <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          1. Định vị & Vật liệu đá
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="text-slate-400 font-semibold mb-1 block">Vị trí lắp đặt</label>
            <input
              type="text"
              value={draft.location}
              onChange={(e) => onChangeDraft({ location: e.target.value })}
              placeholder="VD: Sảnh chính tầng trệt, Bếp biệt thự..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-semibold mb-1 block">Chủng loại đá</label>
            <input
              type="text"
              value={draft.materialLabel}
              onChange={(e) => onChangeDraft({ materialLabel: e.target.value })}
              placeholder="VD: Granite Đen Kim Sa Trung, Trắng Sứ..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-semibold mb-1 block">Độ dày phôi (mm)</label>
            <input
              type="number"
              value={draft.thicknessMm ?? ''}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onChangeDraft({ thicknessMm: Number.isNaN(val) ? null : val });
              }}
              placeholder="VD: 18 (Granite) hoặc 12 (Nung kết)"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => onUpdateFullDraft(loadContextSamples(draft))}
              className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Nạp số đo mẫu ví dụ
            </button>
          </div>
        </div>
      </div>

      {/* Tùy chọn hình học (Cua Trái/Phải, Mòi vát, Ngạch cửa) */}
      {(draft.templateId === 'TH03' ||
        draft.templateId === 'TC04' ||
        draft.templateId === 'BE02' ||
        draft.templateId === 'CO02' ||
        draft.templateId === 'CO03' ||
        draft.templateId === 'MT05' ||
        draft.templateId === 'CH05') && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">
            2. Tùy chọn hướng & kết cấu góc
          </h3>

          <div className="flex flex-wrap gap-3">
            {/* Hướng cua L */}
            {(draft.templateId === 'TH03' || draft.templateId === 'TC04' || draft.templateId === 'BE02') && (
              <div className="space-y-1">
                <span className="text-slate-400 font-semibold block">Hướng quay/nhánh:</span>
                <div className="flex gap-1.5">
                  {(['right', 'left'] as const).map((dir) => (
                    <button
                      key={dir}
                      onClick={() =>
                        onChangeDraft({
                          choices: {
                            turn: dir,
                            orientation: dir,
                          },
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                        draft.choices.turn === dir || draft.choices.orientation === dir
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {dir === 'right' ? 'Cua Phải' : 'Cua Trái'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ghép mòi 45 độ cột */}
            {(draft.templateId === 'CO02' || draft.templateId === 'CO03') && (
              <div className="space-y-1">
                <span className="text-slate-400 font-semibold block">Phương pháp ghép cạnh góc:</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() =>
                      onChangeDraft({
                        choices: {
                          construction:
                            draft.choices.construction === 'mitered-outer-faces'
                              ? 'unspecified'
                              : 'mitered-outer-faces',
                        },
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                      draft.choices.construction === 'mitered-outer-faces'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {draft.choices.construction === 'mitered-outer-faces'
                      ? '✓ Ghép mòi vát 45° các mặt lộ'
                      : 'Ghép chồng mép / Chưa chỉ định'}
                  </button>
                </div>
              </div>
            )}

            {/* Cửa có ngạch */}
            {draft.templateId === 'MT05' && (
              <div className="space-y-1">
                <span className="text-slate-400 font-semibold block">Ngạch cửa chân (Threshold):</span>
                <button
                  onClick={() =>
                    onChangeDraft({
                      choices: {
                        threshold: !draft.choices.threshold,
                      },
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg font-bold border transition ${
                    draft.choices.threshold
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {draft.choices.threshold ? '✓ Có ngạch cửa chân' : 'Không có ngạch chân'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Gợi ý tỷ lệ vàng viền chiếu nghỉ CN02 */}
      {draft.templateId === 'CN02' && evalResult.borderSuggestions.length > 0 && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Gợi ý tỷ lệ bản rộng viền theo cạnh ngắn
            </h3>
            {draft.borderUndo && (
              <button
                onClick={() => onUpdateFullDraft(undoBorderSuggestion(draft))}
                className="flex items-center gap-1 text-[11px] text-amber-300 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Hoàn tác (Undo)
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {evalResult.borderSuggestions.map((s) => (
              <div
                key={s.id}
                className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between"
              >
                <div>
                  <p className="font-bold text-slate-200 text-xs">{s.label}</p>
                  <p className="text-amber-400 font-mono text-sm font-black my-1">
                    {s.borderCm} <span className="text-xs font-normal text-slate-400">cm</span>
                  </p>
                </div>
                <button
                  onClick={() => onUpdateFullDraft(applyBorderSuggestion(draft, s.id))}
                  className="mt-2 py-1 px-2 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 font-bold rounded text-[11px] border border-amber-500/40 transition"
                >
                  Áp dụng viền này
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Các ô nhập số đo hoàn thiện thực tế */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
        <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">
          3. Số đo hoàn thiện thực tế
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fields.map((f) => {
            const rawVal = draft.numbers[f.key];
            const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal);
            return (
              <div key={f.key} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-semibold">{f.label}</label>
                  <span className="text-slate-500 font-mono text-[11px]">({f.unit})</span>
                </div>
                <input
                  type="number"
                  step={f.integer ? '1' : '0.1'}
                  value={strVal}
                  onChange={(e) => handleNumberChange(f.key, e.target.value, f.integer)}
                  placeholder={`Ví dụ: ${f.sample}`}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 font-mono text-sm"
                />
                <p className="text-[10px] text-slate-400">{f.datum}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trình quản lý tầng chân cột CC02 / CC03 */}
      {(draft.templateId === 'CC02' || draft.templateId === 'CC03') && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">
              4. Cấu hình các tầng chỉ chân đế
            </h3>
            <button
              onClick={handleAddLayer}
              className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm tầng
            </button>
          </div>

          <div className="space-y-2.5">
            {draft.layers.map((layer, idx) => (
              <div
                key={layer.id}
                className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300">{layer.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMoveLayer(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveLayer(idx, 1)}
                      disabled={idx === draft.layers.length - 1}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleRemoveLayer(idx)}
                      className="p-1 hover:bg-red-900/50 rounded text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block">Cao (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.height ?? ''}
                      onChange={(e) =>
                        handleUpdateLayer(idx, {
                          height: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Nhô Trái (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.left ?? ''}
                      onChange={(e) =>
                        handleUpdateLayer(idx, {
                          left: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Nhô Phải (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.right ?? ''}
                      onChange={(e) =>
                        handleUpdateLayer(idx, {
                          right: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Nhô Trước (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.front ?? ''}
                      onChange={(e) =>
                        handleUpdateLayer(idx, {
                          front: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Nhô Sau (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={layer.back ?? ''}
                      onChange={(e) =>
                        handleUpdateLayer(idx, {
                          back: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trình quản lý ô khoét bếp BE01 / BE02 */}
      {(draft.templateId === 'BE01' || draft.templateId === 'BE02') && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">
              4. Các ô khoét âm (Bếp từ / Chậu rửa)
            </h3>
            <button
              onClick={handleAddOpening}
              className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm ô khoét
            </button>
          </div>

          <div className="space-y-2.5">
            {draft.openings.map((op, idx) => (
              <div
                key={op.id}
                className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={op.name}
                    onChange={(e) => handleUpdateOpening(idx, { name: e.target.value })}
                    className="bg-transparent font-bold text-amber-300 border-b border-transparent hover:border-slate-700 focus:border-amber-500 focus:outline-none"
                  />
                  <button
                    onClick={() => handleRemoveOpening(idx)}
                    className="p-1 hover:bg-red-900/50 rounded text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {draft.templateId === 'BE02' && (
                    <div>
                      <label className="text-[10px] text-slate-400 block">Cánh lắp</label>
                      <select
                        value={op.wing}
                        onChange={(e) =>
                          handleUpdateOpening(idx, {
                            wing: e.target.value as 'primary' | 'return',
                          })
                        }
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs"
                      >
                        <option value="primary">Cánh chính</option>
                        <option value="return">Cánh phụ (góc)</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-[10px] text-slate-400 block">Cách mép trái X (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={op.x ?? ''}
                      onChange={(e) =>
                        handleUpdateOpening(idx, {
                          x: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Cách mép ngoài Y (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={op.y ?? ''}
                      onChange={(e) =>
                        handleUpdateOpening(idx, {
                          y: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Rộng khoét (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={op.width ?? ''}
                      onChange={(e) =>
                        handleUpdateOpening(idx, {
                          width: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Dài khoét (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={op.height ?? ''}
                      onChange={(e) =>
                        handleUpdateOpening(idx, {
                          height: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cạnh tiếp giáp */}
      {Object.keys(draft.edges).length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <h3 className="font-bold text-amber-400 uppercase tracking-wider text-[11px]">
            5. Tình trạng các cạnh tiếp giáp
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Object.entries(draft.edges).map(([edgeKey, edgeVal]) => (
              <div key={edgeKey} className="flex items-center justify-between">
                <span className="text-slate-300 font-medium">
                  {edgeLabels[edgeKey] || edgeKey}
                </span>
                <select
                  value={edgeVal}
                  onChange={(e) =>
                    onChangeDraft({
                      edges: { [edgeKey]: e.target.value as ContextEdge },
                    })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                >
                  <option value="unknown">Chưa xác định</option>
                  <option value="wall">Áp tường</option>
                  <option value="exposed">Cạnh lộ (Mài bóng/Líp)</option>
                  <option value="joined">Tiếp giáp vế khác</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ghi chú thực địa */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
        <label className="text-slate-400 font-semibold block">Ghi chú thực địa của thợ</label>
        <textarea
          rows={2}
          value={draft.notes}
          onChange={(e) => onChangeDraft({ notes: e.target.value })}
          placeholder="VD: Cốt nền chênh 5mm, tường sau bị chéo 1cm, chờ dán dưỡng..."
          className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
        />
      </div>
    </div>
  );
};
