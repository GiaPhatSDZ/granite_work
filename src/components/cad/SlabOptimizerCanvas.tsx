// src/components/cad/SlabOptimizerCanvas.tsx
import React, { useRef, useEffect } from 'react';
import type { SingleSlabPlan } from '../../types/stone';
import { Download, Layers, Scissors } from 'lucide-react';

interface Props {
  plan: SingleSlabPlan;
  currentSlabIndex: number;
  totalSlabs: number;
  onPrevSlab?: () => void;
  onNextSlab?: () => void;
}

export const SlabOptimizerCanvas: React.FC<Props> = ({
  plan,
  currentSlabIndex,
  totalSlabs,
  onPrevSlab,
  onNextSlab,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!plan || totalSlabs === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const displayWidth = rect.width || 800;
    const displayHeight = rect.height || 420;

    canvas.width = displayWidth * dpr;
    canvas.height = displayHeight * dpr;
    ctx.scale(dpr, dpr);

    // Xóa nền - CAD Dark Mode
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, displayWidth, displayHeight);

    const slab = plan.slabSpec;
    const slabL = slab.lengthCm;
    const slabW = slab.widthCm;

    // Tính tỉ lệ co giãn fit canvas với padding
    const padding = 50;
    const availW = displayWidth - padding * 2;
    const availH = displayHeight - padding * 2;
    const scale = Math.min(availW / slabL, availH / slabW);

    const drawW = slabL * scale;
    const drawH = slabW * scale;
    const ox = (displayWidth - drawW) / 2;
    const oy = (displayHeight - drawH) / 2;

    // 1. Vẽ Tấm đá thô (Raw Slab Boundary)
    ctx.fillStyle = '#111827';
    ctx.fillRect(ox, oy, drawW, drawH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, drawW, drawH);

    // Kích thước tổng thể tấm đá
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `TẤM ĐÁ NGUYÊN: ${slabL} × ${slabW} cm (Dày ${slab.thicknessMm}mm)${plan.materialGroupLabel ? ` — [${plan.materialGroupLabel}]` : ''}`,
      ox + drawW / 2,
      oy - 12
    );

    // 2. Vẽ Lề cắt mép (Usable Margin)
    const marginPx = slab.usableMarginCm * scale;
    ctx.strokeStyle = '#334155';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(ox + marginPx, oy + marginPx, drawW - 2 * marginPx, drawH - 2 * marginPx);
    ctx.setLineDash([]);

    // 3. Vẽ Mảnh phôi thừa an toàn (Safe Remnants)
    for (const rem of plan.remnants) {
      const rx = ox + rem.xCm * scale;
      const ry = oy + rem.yCm * scale;
      const rw = rem.lengthCm * scale;
      const rh = rem.widthCm * scale;

      ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      // Nhãn mẩu phôi thừa
      if (rw > 40 && rh > 25) {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PHÔI THỪA TẬN DỤNG', rx + rw / 2, ry + rh / 2 - 6);
        ctx.font = '10px sans-serif';
        ctx.fillText(`${rem.lengthCm} × ${rem.widthCm} cm`, rx + rw / 2, ry + rh / 2 + 8);
      }
    }

    // 4. Vẽ các mảnh phôi cần cắt (Placed Pieces)
    const colors: Record<string, { fill: string; stroke: string; text: string }> = {
      primary_light: { fill: 'rgba(245, 158, 11, 0.25)', stroke: '#f59e0b', text: '#fbbf24' },
      core_dark: { fill: 'rgba(59, 130, 246, 0.3)', stroke: '#3b82f6', text: '#93c5fd' },
      accent_mid: { fill: 'rgba(168, 85, 247, 0.3)', stroke: '#a855f7', text: '#d8b4fe' },
      riser: { fill: 'rgba(236, 72, 153, 0.25)', stroke: '#ec4899', text: '#f472b6' },
    };

    plan.placedPieces.forEach((p, idx) => {
      const px = ox + p.xCm * scale;
      const py = oy + p.yCm * scale;
      const pw = p.lengthCm * scale;
      const ph = p.widthCm * scale;

      const style = colors[p.piece.colorRole] || colors.primary_light;

      // Đổ nền mảnh phôi
      ctx.fillStyle = style.fill;
      ctx.fillRect(px, py, pw, ph);

      // Viền nét cắt xẻ
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(px, py, pw, ph);

      // Số thứ tự phôi + Tên
      if (pw >= 30 && ph >= 20) {
        ctx.fillStyle = style.text;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`#${idx + 1}. ${p.piece.partName}`, px + pw / 2, py + ph / 2 - 5);

        // Kích thước phôi (L x W)
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px monospace';
        const rotTag = p.isRotated ? ' ⤾90°' : '';
        ctx.fillText(`${p.lengthCm} × ${p.widthCm} cm${rotTag}`, px + pw / 2, py + ph / 2 + 9);
      }
    });

    // 5. Thước đo chiều dài (Length Dimension Line)
    const dimY = oy + drawH + 20;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ox, dimY);
    ctx.lineTo(ox + drawW, dimY);
    ctx.moveTo(ox, dimY - 4);
    ctx.lineTo(ox, dimY + 4);
    ctx.moveTo(ox + drawW, dimY - 4);
    ctx.lineTo(ox + drawW, dimY + 4);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${slabL} cm`, ox + drawW / 2, dimY + 14);

    // 6. Thước đo chiều rộng (Width Dimension Line)
    const dimX = ox - 20;
    ctx.beginPath();
    ctx.moveTo(dimX, oy);
    ctx.lineTo(dimX, oy + drawH);
    ctx.moveTo(dimX - 4, oy);
    ctx.lineTo(dimX + 4, oy);
    ctx.moveTo(dimX - 4, oy + drawH);
    ctx.lineTo(dimX + 4, oy + drawH);
    ctx.stroke();

    ctx.save();
    ctx.translate(dimX - 12, oy + drawH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${slabW} cm`, 0, 0);
    ctx.restore();

    // 7. Nhãn quy tắc vân đá
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    const veinText =
      slab.veinDirection === 'longitudinal'
        ? 'VÂN DỌC TẤM (0°)'
        : slab.veinDirection === 'transverse'
        ? 'VÂN NGANG TẤM (90°)'
        : 'VÂN TỰ DO (0° / 90°)';
    ctx.fillText(`Quy tắc vân: ${veinText}`, displayWidth - 16, displayHeight - 12);
  }, [plan, totalSlabs]);

  const handleExportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `Phieu-Xe-Da-Tam-${currentSlabIndex}.png`;
    a.click();
  };

  if (!plan || totalSlabs === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center text-center gap-3">
        <Scissors className="w-10 h-10 text-slate-600" />
        <div className="text-amber-400 font-bold text-sm">Chưa có phôi hợp lệ để xếp lên tấm đá</div>
        <p className="text-slate-400 text-xs max-w-md">
          Hồ sơ công trình hiện tại chưa có hạng mục nào được nghiệm thu hoặc danh sách phôi đã lưu đang rỗng.
          Vui lòng bấm <b>"Lưu Vào Hồ Sơ"</b> sau khi xác nhận số đo ở các phân hệ, hoặc chọn nguồn phôi khác.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col gap-3">
      {/* Thanh công cụ và điều hướng tấm đá */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold text-sm">
            <Layers className="w-4 h-4" />
            <span>
              Tấm {currentSlabIndex} / {totalSlabs} {plan.materialGroupLabel ? `— ${plan.materialGroupLabel}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onPrevSlab}
              disabled={currentSlabIndex <= 1}
              className="px-2 py-0.5 text-xs bg-gray-800 hover:bg-gray-700 disabled:opacity-40 rounded text-gray-300 transition"
            >
              ◀ Tấm trước
            </button>
            <button
              onClick={onNextSlab}
              disabled={currentSlabIndex >= totalSlabs}
              className="px-2 py-0.5 text-xs bg-gray-800 hover:bg-gray-700 disabled:opacity-40 rounded text-gray-300 transition"
            >
              Tấm sau ▶
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">
            Hao hụt:{' '}
            <b
              className={
                plan.wastePercentage > 25
                  ? 'text-red-400'
                  : plan.wastePercentage > 15
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }
            >
              {plan.wastePercentage}%
            </b>{' '}
            ({plan.wasteAreaM2} m²)
          </span>

          <button
            onClick={handleExportPNG}
            className="flex items-center gap-1 px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Ảnh CAD</span>
          </button>
        </div>
      </div>

      {/* Canvas Bản vẽ */}
      <div className="relative w-full overflow-hidden rounded-lg bg-black flex justify-center items-center">
        <canvas
          ref={canvasRef}
          className="w-full max-w-full h-80 sm:h-96 block cursor-crosshair"
        />
      </div>

      {/* Bảng chú giải danh sách phôi đã xếp trên tấm này */}
      <div className="bg-gray-950 p-2.5 rounded-lg border border-gray-800 text-xs flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-gray-400 font-medium">
          <span className="flex items-center gap-1 text-gray-300">
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            {plan.placedPieces.length} Phôi xếp trên Tấm #{currentSlabIndex}:
          </span>
          <span>
            Diện tích đá dùng: <b>{plan.usedAreaM2} m²</b>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-1">
          {plan.placedPieces.map((p, idx) => (
            <div
              key={idx}
              className="p-1.5 bg-gray-900 border border-gray-800 rounded flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-amber-300">#{idx + 1}. </span>
                <span className="text-gray-200">{p.piece.partName}</span>
              </div>
              <span className="text-gray-400 font-mono">
                {p.lengthCm}×{p.widthCm}cm
                {p.isRotated && <span className="text-cyan-400 ml-1">⤾90°</span>}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
