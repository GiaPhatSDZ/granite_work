// src/features/contextLibrary/ContextDrawing.tsx
import React, { useState } from 'react';
import type { ContextDrawingView, ContextDrawingPolygon, Point2D } from './types';

interface ContextDrawingProps {
  views: ContextDrawingView[];
  className?: string;
}

export const ContextDrawing: React.FC<ContextDrawingProps> = ({ views, className = '' }) => {
  const [activeViewIndex, setActiveViewIndex] = useState<number>(0);

  if (!views || views.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-8 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-sm ${className}`}>
        <p>Chưa có dữ liệu bản vẽ hình học cho mẫu này.</p>
      </div>
    );
  }

  const safeIndex = Math.min(activeViewIndex, views.length - 1);
  const currentView = views[safeIndex];

  // Thu thập toàn bộ tọa độ để tính bounding box chung
  const allPoints: Point2D[] = [];
  currentView.polygons.forEach((poly) => allPoints.push(...poly.points));
  currentView.dimensions.forEach((dim) => {
    allPoints.push(dim.from, dim.to);
  });

  if (allPoints.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center p-8 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 text-sm ${className}`}>
        <p>Bản vẽ không có đối tượng hiển thị.</p>
      </div>
    );
  }

  let minX = Math.min(...allPoints.map((p) => p.x));
  let maxX = Math.max(...allPoints.map((p) => p.x));
  let minY = Math.min(...allPoints.map((p) => p.y));
  let maxY = Math.max(...allPoints.map((p) => p.y));

  const rawWidth = Math.max(1, maxX - minX);
  const rawHeight = Math.max(1, maxY - minY);

  // Tạo lề đệm rộng rãi (ít nhất 15cm hoặc 15% kích thước) để các đường ghi kích thước và nhãn không bị cắt
  const padX = Math.max(12, rawWidth * 0.15);
  const padY = Math.max(12, rawHeight * 0.15);

  const viewBoxMinX = minX - padX;
  const viewBoxMinY = minY - padY;
  const viewBoxW = rawWidth + 2 * padX;
  const viewBoxH = rawHeight + 2 * padY;

  // Cỡ chữ tỷ lệ thuận với kích thước bản vẽ (cm)
  const maxSpan = Math.max(viewBoxW, viewBoxH);
  const fontSize = Math.max(3.5, Math.min(12, maxSpan / 32));
  const tickSize = Math.max(1.5, fontSize * 0.4);

  const getPolygonStyle = (role: ContextDrawingPolygon['role']) => {
    switch (role) {
      case 'platform':
        return { fill: '#1e293b', stroke: '#38bdf8', strokeWidth: 2 };
      case 'tread':
        return { fill: '#1e293b', stroke: '#94a3b8', strokeWidth: 1.5 };
      case 'opening':
        return { fill: '#450a0a', stroke: '#ef4444', strokeWidth: 1.8, strokeDasharray: '4 3' };
      case 'section':
        return { fill: '#292524', stroke: '#f59e0b', strokeWidth: 2 };
      case 'layer':
        return { fill: '#2e1065', stroke: '#c084fc', strokeWidth: 1.8 };
      case 'surface':
      default:
        return { fill: '#1e293b', stroke: '#cbd5e1', strokeWidth: 1.5 };
    }
  };

  return (
    <div className={`flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg ${className}`}>
      {/* Thanh chuyển chế độ nhìn (Plan / Elevation / Section) */}
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 bg-slate-950/60">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {views.map((v, idx) => (
            <button
              key={v.id || idx}
              onClick={() => setActiveViewIndex(idx)}
              className={`px-2.5 py-1 text-xs font-bold rounded-md transition ${
                idx === safeIndex
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider ml-2 shrink-0">
          {currentView.kind} view
        </span>
      </div>

      {/* Vùng vẽ SVG trực quan tỉ lệ thực */}
      <div className="w-full h-72 sm:h-96 bg-slate-950 flex items-center justify-center p-2 relative">
        <svg
          viewBox={`${viewBoxMinX} ${viewBoxMinY} ${viewBoxW} ${viewBoxH}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full select-none"
        >
          {/* Lưới tọa độ ngầm hoặc trục mốc */}
          <defs>
            <marker
              id="dim-arrow-start"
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
              id="dim-arrow-end"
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

          {/* Vẽ các đa giác chi tiết */}
          {currentView.polygons.map((poly) => {
            const style = getPolygonStyle(poly.role);
            const pointsStr = poly.points.map((p) => `${p.x},${p.y}`).join(' ');

            // Tọa độ trung tâm để đặt nhãn tên bộ phận
            let cx = 0;
            let cy = 0;
            poly.points.forEach((p) => {
              cx += p.x;
              cy += p.y;
            });
            cx /= Math.max(1, poly.points.length);
            cy /= Math.max(1, poly.points.length);

            return (
              <g key={poly.id}>
                <polygon
                  points={pointsStr}
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={style.strokeDasharray}
                  vectorEffect="non-scaling-stroke"
                />
                {poly.label && (
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#f1f5f9"
                    fontSize={fontSize * 0.9}
                    fontWeight="600"
                    className="pointer-events-none"
                    style={{ textShadow: '0 0 4px #020617' }}
                  >
                    {poly.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Vẽ các đường kích thước & nhãn số đo (Dimensions) */}
          {currentView.dimensions.map((dim, idx) => {
            const { from, to, label } = dim;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2;

            // Góc nghiêng để vẽ tick gạch chéo 45 độ
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy);

            // Vector pháp tuyến vuông góc với đường đo
            const nx = len > 0 ? -dy / len : 0;
            const ny = len > 0 ? dx / len : 0;

            const textX = mx + nx * (fontSize * 0.85);
            const textY = my + ny * (fontSize * 0.85);

            return (
              <g key={`dim-${idx}`}>
                {/* Đường kích thước nối 2 điểm */}
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />

                {/* Vạch chặn ở 2 đầu */}
                <line
                  x1={from.x - nx * tickSize}
                  y1={from.y - ny * tickSize}
                  x2={from.x + nx * tickSize}
                  y2={from.y + ny * tickSize}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={to.x - nx * tickSize}
                  y1={to.y - ny * tickSize}
                  x2={to.x + nx * tickSize}
                  y2={to.y + ny * tickSize}
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />

                {/* Nhãn chữ kích thước */}
                <text
                  x={textX}
                  y={textY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fbbf24"
                  fontSize={fontSize}
                  fontWeight="700"
                  fontFamily="monospace"
                  className="pointer-events-none"
                  style={{ textShadow: '0 0 4px #020617' }}
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Ghi chú mặt vẽ */}
      {currentView.notes && currentView.notes.length > 0 && (
        <div className="bg-slate-900 border-t border-slate-800 p-2.5 text-xs text-slate-300 space-y-1">
          {currentView.notes.map((note, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <span className="text-amber-400 font-bold">•</span>
              <span>{note}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
