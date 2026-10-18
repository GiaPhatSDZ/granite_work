// src/features/craftsmanWizard/VisualPieceCard.tsx
import React, { useState } from 'react';
import { Copy, Check, Sparkles, Zap, ArrowRightLeft } from 'lucide-react';
import type { Point2D, StoneCutPiece } from '../../types/stone';

interface VisualPieceCardProps {
  piece: StoneCutPiece;
  index: number;
  isDraft?: boolean;
}

export const VisualPieceCard: React.FC<VisualPieceCardProps> = ({ piece, index, isDraft = false }) => {
  const [copied, setCopied] = useState<boolean>(false);

  const blankL = piece.blankLengthCm;
  const blankW = piece.blankWidthCm;

  // Điểm đa giác đá thực tế
  const polygonPoints: Point2D[] =
    piece.polygon2D && piece.polygon2D.length >= 3
      ? piece.polygon2D
      : [
          { x: 0, y: 0 },
          { x: blankL, y: 0 },
          { x: blankL, y: blankW },
          { x: 0, y: blankW },
        ];

  // Tính hộp bao (bounding box)
  const allX = [...polygonPoints.map((p) => p.x), 0, blankL];
  const allY = [...polygonPoints.map((p) => p.y), 0, blankW];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

  const spanX = Math.max(maxX - minX, 10);
  const spanY = Math.max(maxY - minY, 10);

  // Tăng lề xung quanh để các nhãn đo và mũi tên thụt thước không bị cắt
  const marginX = Math.max(spanX * 0.18, 8);
  const marginY = Math.max(spanY * 0.18, 8);

  const vbX = minX - marginX;
  const vbY = minY - marginY;
  const vbW = spanX + marginX * 2;
  const vbH = spanY + marginY * 2;

  // Màu sắc theo vai trò đá
  const getPieceColors = () => {
    switch (piece.colorRole) {
      case 'core_dark':
        return {
          fill: '#1e293b',
          stroke: '#38bdf8',
          text: 'text-sky-300',
          bgBadge: 'bg-slate-800 text-sky-300 border-sky-700',
          label: 'Đá nhân / Tối màu',
        };
      case 'primary_light':
        return {
          fill: '#fef3c7',
          stroke: '#d97706',
          text: 'text-amber-300',
          bgBadge: 'bg-amber-950/80 text-amber-300 border-amber-600',
          label: 'Đá chính / Sáng màu',
        };
      case 'accent_mid':
        return {
          fill: '#e0f2fe',
          stroke: '#0284c7',
          text: 'text-sky-300',
          bgBadge: 'bg-sky-950/80 text-sky-300 border-sky-600',
          label: 'Đá viền / Điểm nhấn',
        };
      case 'riser':
        return {
          fill: '#cbd5e1',
          stroke: '#475569',
          text: 'text-slate-300',
          bgBadge: 'bg-slate-800 text-slate-300 border-slate-600',
          label: 'Đá cổ đứng',
        };
      default:
        return {
          fill: '#f1f5f9',
          stroke: '#64748b',
          text: 'text-slate-300',
          bgBadge: 'bg-slate-800 text-slate-300 border-slate-600',
          label: 'Đá hoàn thiện',
        };
    }
  };

  const styleConfig = getPieceColors();

  // Xác định các cạnh của đa giác
  const edges: { p1: Point2D; p2: Point2D; len: number; mid: Point2D; normal: Point2D }[] = [];
  for (let i = 0; i < polygonPoints.length; i++) {
    const p1 = polygonPoints[i];
    const p2 = polygonPoints[(i + 1) % polygonPoints.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      // Vector pháp tuyến hướng ra ngoài (giả định thứ tự đỉnh cùng chiều kim đồng hồ)
      const nx = -dy / len;
      const ny = dx / len;
      edges.push({ p1, p2, len, mid, normal: { x: nx, y: ny } });
    }
  }

  // Phát hiện góc thụt thước (nếu đỉnh bị vát vào so với hình chữ nhật bao ngoài)
  const setbacks: { from: Point2D; to: Point2D; dist: number; label: string }[] = [];
  polygonPoints.forEach((pt) => {
    // Thụt theo phương X từ cạnh trái (x=0)
    if (pt.x > 0.5 && (pt.y === 0 || pt.y === blankW)) {
      setbacks.push({
        from: { x: 0, y: pt.y },
        to: { x: pt.x, y: pt.y },
        dist: pt.x,
        label: `Thụt ${pt.x.toFixed(1).replace('.0', '')} cm`,
      });
    }
    // Thụt theo phương X từ cạnh phải (x=blankL)
    if (blankL - pt.x > 0.5 && pt.x > 0 && (pt.y === 0 || pt.y === blankW)) {
      setbacks.push({
        from: { x: pt.x, y: pt.y },
        to: { x: blankL, y: pt.y },
        dist: blankL - pt.x,
        label: `Thụt ${(blankL - pt.x).toFixed(1).replace('.0', '')} cm`,
      });
    }
  });

  // Sao chép văn bản gửi Zalo
  const handleCopyZalo = () => {
    const header = isDraft
      ? `⚠️ [BẢN NHÁP — CHƯA XÁC NHẬN DÙNG ĐỂ CẮT ĐÁ]\n📐 PHÔI: ${piece.partName.toUpperCase()}`
      : `📐 [THỢ ĐÁ CAD] PHÔI: ${piece.partName.toUpperCase()}`;
    const textLines = [
      header,
      `- Số lượng: ${piece.quantity} viên`,
      `- Khổ phôi xẻ thô: ${blankL} × ${blankW} cm`,
      `- Loại đá: ${styleConfig.label}`,
      `- Xử lý cạnh: ${piece.edgeFinishing}`,
      `- Hướng dẫn vạch mực:`,
      ...piece.markingInstructions.map((inst) => `  • ${inst}`),
      ...(isDraft ? [`- Lưu ý: Bản nháp sơ bộ, phải đo đạc đối chiếu tại công trình trước khi cắt!`] : []),
    ];
    const fullText = textLines.join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const hasMiterEdge = Boolean(piece.edges?.some((e) => e.finishType === 'miter'));
  const hasPolishEdge = Boolean(piece.edges?.some((e) => e.finishType === 'polish'));

  return (
    <div className="bg-slate-900 border-2 border-slate-800 hover:border-amber-500/50 rounded-2xl overflow-hidden shadow-xl transition flex flex-col">
      {/* ================= TIÊU ĐỀ THẺ ================= */}
      <div className="p-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center font-mono">
            #{index + 1}
          </span>
          <h3 className="text-sm font-black text-slate-100">{piece.partName}</h3>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-500 text-slate-950 shadow-sm font-mono">
            x{piece.quantity} viên
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${styleConfig.bgBadge}`}>
            {styleConfig.label}
          </span>
        </div>
      </div>

      {/* Banner Khổ phôi thô trên cùng khung bản vẽ */}
      <div className="px-3.5 py-1.5 bg-slate-950 border-b border-slate-800 text-center flex items-center justify-center gap-1.5 font-mono text-xs font-bold text-amber-300">
        <span className="text-slate-400 font-sans font-semibold text-[11px]">Khổ phôi xẻ thô:</span>
        <span>{blankL} × {blankW} cm</span>
      </div>

      {/* ================= BẢN VẼ HÌNH HỌC PHÔI SVG ================= */}
      <div className="p-3 bg-slate-950 flex flex-col items-center justify-center min-h-[220px]">
        <svg
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          className="w-full h-48 max-h-56 select-none"
        >
          {/* Lưới toạ độ nhẹ (CAD grid) */}
          <defs>
            <pattern id={`cadGrid-${index}`} width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#1e293b" strokeWidth="0.4" />
            </pattern>
            {/* Mũi tên thụt thước */}
            <marker
              id={`arrow-start-${index}`}
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="4"
              markerHeight="4"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
            <marker
              id={`arrow-end-${index}`}
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="4"
              markerHeight="4"
              orient="auto"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Nền CAD */}
          <rect x={vbX} y={vbY} width={vbW} height={vbH} fill={`url(#cadGrid-${index})`} />

          {/* 1. KHỔ PHÔI XẺ THÔ CHỮ NHẬT (Nét đứt xám) */}
          <rect
            x={0}
            y={0}
            width={blankL}
            height={blankW}
            fill="none"
            stroke="#64748b"
            strokeWidth="0.8"
            strokeDasharray="2.5 2.5"
          />

          {/* 2. ĐA GIÁC VIÊN ĐÁ CẮT TINH THỰC TẾ */}
          <polygon
            points={polygonPoints.map((p) => `${p.x},${p.y}`).join(' ')}
            fill={styleConfig.fill}
            stroke={styleConfig.stroke}
            strokeWidth="1.2"
          />

          {/* 3. CÁC CẠNH ĐÁ KÈM KÍCH THƯỚC (DIMENSION ANNOTATIONS) */}
          {edges.map((edge, i) => {
            const offsetDist = 3.2;
            const textX = edge.mid.x + edge.normal.x * offsetDist;
            const textY = edge.mid.y + edge.normal.y * offsetDist;

            return (
              <g key={i}>
                {/* Đường dẫn nét gióng nhỏ nếu cần */}
                <circle cx={edge.p1.x} cy={edge.p1.y} r="0.8" fill="#38bdf8" />

                {/* Nhãn kích thước số cạnh */}
                <rect
                  x={textX - 4.5}
                  y={textY - 2.2}
                  width="9"
                  height="4.2"
                  rx="1"
                  fill="#020617"
                  stroke="#334155"
                  strokeWidth="0.4"
                />
                <text
                  x={textX}
                  y={textY + 0.8}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize="2.6"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {edge.len.toFixed(1).replace('.0', '')}
                </text>
              </g>
            );
          })}

          {/* 4. CHỈ BÁO GIA CÔNG CẠNH DỰA TRÊN piece.edges (KHÔNG SUY ĐOÁN TOÀN BỘ ĐA GIÁC) */}
          {piece.edges && piece.edges.length > 0 &&
            piece.edges.map((edgeAttr, i) => {
              const targetEdge = edges[i];
              if (!targetEdge) return null;
              if (edgeAttr.finishType === 'miter') {
                return (
                  <line
                    key={`miter-${i}`}
                    x1={targetEdge.p1.x}
                    y1={targetEdge.p1.y}
                    x2={targetEdge.p2.x}
                    y2={targetEdge.p2.y}
                    stroke="#10b981"
                    strokeWidth="2.0"
                    strokeDasharray="4 2"
                    strokeLinecap="round"
                  />
                );
              }
              if (edgeAttr.finishType === 'polish') {
                return (
                  <line
                    key={`polish-${i}`}
                    x1={targetEdge.p1.x}
                    y1={targetEdge.p1.y}
                    x2={targetEdge.p2.x}
                    y2={targetEdge.p2.y}
                    stroke="#f59e0b"
                    strokeWidth="2.0"
                    strokeLinecap="round"
                  />
                );
              }
              return null;
            })}

          {/* 5. MŨI TÊN THỤT THƯỚC (SETBACK MEASUREMENT ARROWS) */}
          {setbacks.map((sb, idx) => {
            const arrowY = sb.from.y === 0 ? -1.2 : blankW + 1.2;
            return (
              <g key={`sb-${idx}`}>
                <line
                  x1={sb.from.x}
                  y1={arrowY}
                  x2={sb.to.x}
                  y2={arrowY}
                  stroke="#f59e0b"
                  strokeWidth="0.6"
                  markerStart={`url(#arrow-start-${index})`}
                  markerEnd={`url(#arrow-end-${index})`}
                />
                <text
                  x={(sb.from.x + sb.to.x) / 2}
                  y={arrowY + (sb.from.y === 0 ? -1.5 : 2.5)}
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="2.4"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {sb.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Chú giải ký hiệu dưới hình vẽ */}
        <div className="w-full mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 border-b border-dashed border-slate-400"></span>
              Phôi thô xẻ
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-amber-400"></span>
              Đường cắt tinh
            </span>
            {hasMiterEdge && (
              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                <Zap className="w-3 h-3 text-emerald-400" />
                Líp mòi 45°
              </span>
            )}
            {hasPolishEdge && (
              <span className="flex items-center gap-1 text-sky-400 font-semibold">
                <Sparkles className="w-3 h-3 text-sky-400" />
                Mài bóng mép
              </span>
            )}
          </div>
          <span className="font-mono text-slate-500">Đơn vị: cm</span>
        </div>
      </div>

      {/* ================= THÔNG SỐ GIA CÔNG & HƯỚNG DẪN VẠCH MỰC ================= */}
      <div className="p-3.5 space-y-2.5 flex-1 bg-slate-900/60">
        {/* Gia công cạnh */}
        <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-start gap-2">
          {hasMiterEdge ? (
            <Zap className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : hasPolishEdge ? (
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          ) : (
            <ArrowRightLeft className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide block">
              Gia công cạnh:
            </span>
            <p className="font-semibold text-slate-200">{piece.edgeFinishing}</p>
          </div>
        </div>

        {/* Hướng dẫn vạch mực thước */}
        {piece.markingInstructions && piece.markingInstructions.length > 0 && (
          <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide block">
              📐 Cách cầm thước vạch mực phôi:
            </span>
            <div className="space-y-1">
              {piece.markingInstructions.map((inst, i) => (
                <div key={i} className="text-xs font-mono text-slate-300 flex items-start gap-1.5">
                  <span className="text-amber-500 font-bold shrink-0">•</span>
                  <span>{inst}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= NÚT SAO CHÉP ZALO CHO VIÊN NÀY ================= */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="text-[11px] font-mono text-slate-400">
          Khổ: <strong className="text-amber-300">{blankL} × {blankW} cm</strong>
        </div>

        <button
          type="button"
          onClick={handleCopyZalo}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow ${
            copied
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Đã chép!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-amber-400" />
              <span>Chép cho Zalo xưởng</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
