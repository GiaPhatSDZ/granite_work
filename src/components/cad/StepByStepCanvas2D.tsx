// src/components/cad/StepByStepCanvas2D.tsx
import React, { useEffect, useRef } from 'react';
import type { StoneCutPiece } from '../../types/stone';

export type Canvas2DMode =
  | 'tam_cap_section'
  | 'tam_cap_miter45'
  | 'circular_compa'
  | 'landing_plan'
  | 'landing_explode'
  | 'stair_riser_section'
  | 'lavabo_monolithic'
  | 'winder_3steps'
  | 'spiral_6params'
  | 'fishbone_curve'
  | 'marking_blank'
  | 'pattern_3d_cube'
  | 'kitchen_corner'
  | 'column_bass';

export interface StepByStepCanvas2DProps {
  mode: Canvas2DMode;
  currentStep?: number; // 1, 2, 3, 4 cho chế độ cầm tay chỉ việc
  params: Record<string, any>;
  cutPieces?: StoneCutPiece[];
  selectedPieceIndex?: number;
  onSelectPiece?: (index: number) => void;
  canvasRefOut?: React.RefObject<HTMLCanvasElement | null>;
}

export const StepByStepCanvas2D: React.FC<StepByStepCanvas2DProps> = ({
  mode,
  params,
  cutPieces = [],
  selectedPieceIndex = 0,
  canvasRefOut,
}) => {
  const localCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = canvasRefOut || localCanvasRef;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Retina display scaling
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 540;
    const height = rect.height || 340;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Xóa nền - Màu tối kỹ thuật công trường
    ctx.fillStyle = '#060b14';
    ctx.fillRect(0, 0, width, height);

    // Lưới tọa độ phụ
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 25) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += 25) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    const cx = width / 2;
    const cy = height / 2;

    switch (mode) {
      // =======================================================================
      // 1. TAM CẤP: MẶT CẮT ĐỨNG (56 vs 59 cm)
      // =======================================================================
      case 'tam_cap_section': {
        const rawRun = params.rawRunCm || 56;
        const mortar = params.mortarOffsetCm || 3.0;
        const nosing = params.nosingCm || 2.0;
        const overlap = params.overlapCm || 0.5;
        const stepCount = params.stepCount || 2;
        const stepRun = rawRun / stepCount;
        const totalRaw = rawRun + mortar;

        const startX = 60;
        const baseY = 270;
        const stepHeightPx = 65;
        const scaleX = (width - 140) / rawRun;

        // Bậc gạch thô bê tông
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX, baseY);
        ctx.lineTo(startX, baseY - stepCount * stepHeightPx);
        ctx.lineTo(startX + 80, baseY - stepCount * stepHeightPx);
        for (let i = stepCount - 1; i >= 0; i--) {
          const stepX = startX + 80 + (stepCount - i) * stepRun * scaleX * 0.7;
          ctx.lineTo(stepX, baseY - (i + 1) * stepHeightPx);
          ctx.lineTo(stepX, baseY - i * stepHeightPx);
        }
        ctx.lineTo(startX + (rawRun + 40) * scaleX, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lớp Hồ dầu + Cổ bậc
        const mPx = mortar * 4.5;
        ctx.fillStyle = '#f59e0b';
        for (let i = 0; i <= stepCount; i++) {
          const rx = startX + 75 + i * stepRun * scaleX * 0.7;
          const ry = baseY - (stepCount - i) * stepHeightPx;
          ctx.fillRect(rx, ry, mPx, stepHeightPx);
        }

        // Tấm đá mặt bậc (Xanh ngọc)
        ctx.fillStyle = '#38bdf8';
        for (let i = 0; i < stepCount; i++) {
          const mx = startX + 75 + i * stepRun * scaleX * 0.7 - overlap * 4;
          const my = baseY - (stepCount - i - 1) * stepHeightPx - 10;
          const mw = stepRun * scaleX * 0.7 + (nosing + overlap) * 4;
          ctx.fillRect(mx, my, mw, 12);
        }

        // Dây căng mốc thước vàng
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startX + 75 + mPx, 45);
        ctx.lineTo(startX + 75 + (rawRun * scaleX * 0.7) + mPx, 45);
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`Mốc 0 (Sợi dây Cổ trên)`, startX + 30, 35);
        ctx.fillText(`Mốc ${stepRun}cm (Cổ 2)`, startX + 75 + stepRun * scaleX * 0.35, 35);
        ctx.fillText(`Mốc ${rawRun}cm (Cổ 1)`, startX + 75 + rawRun * scaleX * 0.7, 35);

        ctx.fillStyle = '#ef4444';
        ctx.fillText(`Gạch thô đụng đầu thước = ${totalRaw} cm (+3cm hồ)`, startX + 60, height - 15);
        break;
      }

      // =======================================================================
      // 2. MẶT CẮT ĐỨNG CỔ BẬC & CHIA CAO ĐỘ (BUG-01 & BUG-02)
      // =======================================================================
      case 'stair_riser_section': {
        const totalHeight = params.totalFloorHeightCm || 360;
        const steps = params.stepCount || 21;
        const treadT = params.treadThicknessCm || 2.0;
        const riserT = params.riserThicknessCm || 1.8;
        const method = params.riserInstallMethod || 'under_tread';

        const stepRise = totalHeight / steps;
        const riserCut = method === 'under_tread' ? stepRise - treadT : stepRise;

        // Vẽ mặt cắt đứng 3 bậc thang phóng to
        const sx = 80;
        const sy = height - 60;
        const runW = 100;
        const riseH = 65;

        for (let i = 0; i < 3; i++) {
          const bx = sx + i * runW;
          const by = sy - i * riseH;

          // Bê tông thô
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(bx, by, runW + 15, riseH + 20);

          // Cổ bậc đứng
          ctx.fillStyle = '#f59e0b';
          const rx = bx + runW - riserT * 4;
          const ry = method === 'under_tread' ? by - riseH + treadT * 4 : by - riseH;
          const rh = method === 'under_tread' ? riseH - treadT * 4 : riseH;
          ctx.fillRect(rx, ry, riserT * 4, rh);

          // Mặt bậc nằm
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(bx - 10, by - riseH, runW + 15, treadT * 4);
        }

        // Chú thích kỹ thuật
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`TỔNG CAO ĐỘ = ${totalHeight} cm ÷ ${steps} BẬC = ${stepRise.toFixed(2)} cm/bậc`, 30, 30);

        ctx.fillStyle = '#34d399';
        ctx.fillText(
          method === 'under_tread'
            ? `Kiểu: Cổ nằm dưới mặt bậc (Khổ cổ cắt = ${stepRise.toFixed(2)} - ${treadT} = ${riserCut.toFixed(1)} cm)`
            : `Kiểu: Cổ chạy suốt (Khổ cổ cắt = ${riserCut.toFixed(1)} cm)`,
          30,
          52
        );

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Mặt đá dày: ${treadT} cm | Cổ đá dày: ${riserT} cm | Gối chân: 2.0 cm`, 30, 72);
        break;
      }

      // =======================================================================
      // 3. TAM CẤP: CẮT MÒI 45 ĐỘ
      // =======================================================================
      case 'tam_cap_miter45': {
        const cutWidth = params.cutWidthCm || 30.5;
        const outerLen = params.outerLenCm || 260;
        const x0 = 50;
        const y0 = 90;
        const wPx = width - 100;
        const hPx = Math.min(130, cutWidth * 3.5);

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + hPx);
        ctx.lineTo(x0 + hPx, y0);
        ctx.lineTo(x0 + wPx - hPx, y0);
        ctx.lineTo(x0 + wPx, y0 + hPx);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0 + hPx, y0); ctx.lineTo(x0 + hPx, y0 + hPx);
        ctx.moveTo(x0 + wPx - hPx, y0); ctx.lineTo(x0 + wPx - hPx, y0 + hPx);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Thụt vào đúng Khổ R = ${cutWidth} cm`, x0 + hPx / 2, y0 - 12);
        ctx.fillText(`Thụt vào đúng Khổ R = ${cutWidth} cm`, x0 + wPx - hPx / 2, y0 - 12);

        ctx.fillStyle = '#10b981';
        ctx.fillText(`Chiều dài mũi lộ thiên ngoài = ${outerLen} cm`, cx, y0 + hPx + 25);
        ctx.fillStyle = '#f87171';
        ctx.fillText(`Đường lưỡi cắt mòi 45° = ${(cutWidth * Math.SQRT2).toFixed(1)} cm`, cx, y0 + hPx / 2);
        break;
      }

      // =======================================================================
      // 4. TAM CẤP TRÒN (COMPA ĐỒNG TÂM + ĐỘ VỒNG h)
      // =======================================================================
      case 'circular_compa': {
        const R3 = params.R3 || 103;
        const R2 = params.R2 || 131;
        const R1 = params.R1 || 159;
        const N = params.segments || 4;
        const ox = cx;
        const oy = height - 40;
        const sc = (height - 80) / R1;

        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.fillText('Đinh Tâm O', ox, oy + 22);

        const radii = [
          { r: R3, c: '#f59e0b', lbl: `Cổ 3 (${R3}cm)` },
          { r: R2, c: '#38bdf8', lbl: `Cổ 2 (${R2}cm)` },
          { r: R1, c: '#10b981', lbl: `Cổ 1 (${R1}cm)` },
        ];

        radii.forEach((item) => {
          ctx.strokeStyle = item.c;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ox, oy, item.r * sc, Math.PI, 0);
          ctx.stroke();

          ctx.fillStyle = item.c;
          ctx.fillText(item.lbl, ox, oy - item.r * sc - 6);
        });

        const theta = Math.PI / N;
        for (let i = 0; i <= N; i++) {
          const ang = -Math.PI + i * theta;
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + (R1 + 10) * sc * Math.cos(ang), oy + (R1 + 10) * sc * Math.sin(ang));
          ctx.stroke();
        }

        ctx.fillStyle = '#fde047';
        ctx.fillText(`💡 Chia ${N} múi: Mọi đường ron bắt buộc căng dây hướng về Tâm O!`, cx, 25);
        break;
      }

      // =======================================================================
      // 5. CHIẾU NGHỈ MẶT BẰNG 2D & TỌA ĐỘ CẮT LỆCH 13.2 / 30.4 CM
      // =======================================================================
      case 'landing_plan':
      case 'landing_explode': {
        const W = params.landingWidthCm || 90;
        const V = params.borderWidthCm || 18;
        const stepMode = params.stepMode || 2;
        const hasCore3Steps = params.hasCoreIn3Steps ?? true;
        const isExplode = mode === 'landing_explode';
        const sc = Math.min((width - 100) / W, (height - 100) / W);
        const sW = W * sc;
        const sV = V * sc;
        const x0 = cx - sW / 2;
        const y0 = cy - sW / 2;

        if (!isExplode) {
          ctx.fillStyle = '#e6d5b8';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.fillRect(x0, y0, sW, sW);
          ctx.strokeRect(x0, y0, sW, sW);

          // 4 đường mòi 45°
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0 + sV, y0 + sV);
          ctx.moveTo(x0 + sW, y0); ctx.lineTo(x0 + sW - sV, y0 + sV);
          ctx.moveTo(x0, y0 + sW); ctx.lineTo(x0 + sV, y0 + sW - sV);
          ctx.moveTo(x0 + sW, y0 + sW); ctx.lineTo(x0 + sW - sV, y0 + sW - sV);
          ctx.stroke();

          // Nhân đen
          if (stepMode !== 3 || hasCore3Steps) {
            ctx.fillStyle = '#18181b';
            ctx.fillRect(x0 + sV, y0 + sV, sW - 2 * sV, sW - 2 * sV);
          }

          // Đường cổ bậc xéo
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          if (stepMode === 2) {
            ctx.beginPath();
            ctx.moveTo(x0 + sW, y0 + sW);
            ctx.lineTo(x0, y0);
            ctx.stroke();
          } else if (stepMode === 3) {
            const a3 = sW * Math.tan(Math.PI / 6);
            ctx.beginPath();
            ctx.moveTo(x0 + sW, y0 + sW); ctx.lineTo(x0, y0 + sW - a3);
            ctx.moveTo(x0 + sW, y0 + sW); ctx.lineTo(x0 + sW - a3, y0);
            ctx.stroke();

            // Nếu mâm 3 bậc có nhân -> hiển thị mốc đo thực tế 13.2cm và 30.4cm
            if (hasCore3Steps) {
              ctx.fillStyle = '#fde047';
              ctx.font = 'bold 11px sans-serif';
              ctx.fillText('Đo góc trong ra: 13.2 cm', x0 + sV + 15, y0 + sW - sV - 10);
              ctx.fillText('Đo góc tường ra: 30.4 cm', x0 + sV + 15, y0 + sV + 20);
            }
          }

          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Rộng ô chiếu nghỉ = ${W} cm | Viền = ${V} cm`, cx, y0 - 12);
        } else {
          // Bóc phôi 2D
          const shift = 16;
          ctx.save();
          ctx.translate(shift, -shift);
          ctx.fillStyle = '#e6d5b8';
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0 + sW, y0); ctx.lineTo(x0 + sW, y0 + sW);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.moveTo(x0 + sV, y0 + sV); ctx.lineTo(x0 + sW - sV, y0 + sV); ctx.lineTo(x0 + sW - sV, y0 + sW - sV);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0 + sW, y0 + sW);
          ctx.stroke();
          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('+2.0cm Lơi Mũi Chéo', cx + 60, cy - 35);
          ctx.restore();

          ctx.save();
          ctx.translate(-shift, shift);
          ctx.fillStyle = '#e6d5b8';
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + sW); ctx.lineTo(x0 + sW, y0 + sW);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.moveTo(x0 + sV, y0 + sV); ctx.lineTo(x0 + sV, y0 + sW - sV); ctx.lineTo(x0 + sW - sV, y0 + sW - sV);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0 + sW, y0 + sW);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('+2.0cm Gối Cổ Chéo', cx - 80, cy + 35);
          ctx.restore();
        }
        break;
      }

      // =======================================================================
      // 6. LAVABO NGUYÊN KHỐI ĐÁY DỐC (KHOÉT KHE THOÁT NƯỚC ẨN)
      // =======================================================================
      case 'lavabo_monolithic': {
        const bL = params.basinLengthCm || 50;
        const bW = params.basinWidthCm || 35;
        const dropH = params.drainSlopeDropCm || 10;
        const apronH = params.apronHeightCm || 15;

        // Vẽ mặt cắt dọc đáy chậu nghiêng
        const lx0 = 70;
        const ly0 = 90;
        const lScale = (width - 140) / bL;

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        // Thành chậu
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx0, ly0, bL * lScale, 8);

        // Lợi trước 45°
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(lx0, ly0 + 8, 12, apronH * 5);

        // Đáy dốc dán nghiêng
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx0 + 12, ly0 + 8);
        ctx.lineTo(lx0 + bL * lScale - 15, ly0 + 8 + dropH * 7); // Để hở 1.2cm khe thoát nước
        ctx.stroke();

        // Chú thích
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`LAVABO ĐÁY DỐC: Dài ${bL}cm, Rộng ${bW}cm, Dốc chênh ${dropH}cm`, 30, 35);
        ctx.fillStyle = '#34d399';
        ctx.fillText(
          `Chiều dài nghiêng cắt phôi: ${(Math.hypot(bL, dropH) - 1.2).toFixed(1)} cm (Đã trừ 1.2cm khe thoát ẩn)`,
          30,
          55
        );
        break;
      }

      // =======================================================================
      // 7. MÂM XÉO 3 BẬC
      // =======================================================================
      case 'winder_3steps': {
        const W = params.W || 90;
        const A3 = params.A3 || 52.0;
        const B3 = params.B3 || 38.0;
        const ox = 70;
        const oy = height - 50;
        const sc = (height - 90) / W;
        const sW = W * sc;
        const sA = A3 * sc;

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(ox, oy - sW, sW, sW);

        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy); ctx.lineTo(ox + sW, oy - sA);
        ctx.moveTo(ox, oy); ctx.lineTo(ox + sA, oy - sW);
        ctx.stroke();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(ox, oy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Trụ O (Mở đầu chùa 5cm)', ox + 12, oy + 5);

        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`Bậc 1 bìa: ${A3} cm (58% W)`, ox + sW - 90, oy - sA / 2);
        ctx.fillText(`Bậc 2 góc: ${B3}×${B3} cm`, ox + sW - 90, oy - sW + 25);
        break;
      }

      // =======================================================================
      // 8. DÂY CĂNG XƯƠNG CÁ
      // =======================================================================
      case 'fishbone_curve': {
        const L = params.chordLengthAbCm || 150;
        const offsets = params.measuredOffsetsCm || [16, 24, 31, 29, 21, 18];
        const stepX = L / (offsets.length - 1);
        const bx = 50;
        const by = height - 70;
        const bw = width - 100;
        const scY = 3.5;

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`A (Mốc 0)`, bx - 30, by + 5);
        ctx.fillText(`B (${L}cm)`, bx + bw + 10, by + 5);

        const pts: [number, number][] = offsets.map((y: number, i: number) => [
          bx + i * (bw / (offsets.length - 1)),
          by - (y + 2) * scY,
        ]);

        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 1.5;
        pts.forEach(([px, py]: [number, number], i: number) => {
          ctx.beginPath(); ctx.moveTo(px, by); ctx.lineTo(px, py); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillText(`+${offsets[i] + 2}cm`, px - 15, py - 8);
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(`${Math.round(i * stepX)}`, px - 8, by + 18);
        });
        ctx.setLineDash([]);

        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length - 1; i++) {
          const xc = (pts[i][0] + pts[i + 1][0]) / 2;
          const yc = (pts[i][1] + pts[i + 1][1]) / 2;
          ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
        }
        ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        ctx.stroke();
        break;
      }

      // =======================================================================
      // 9. BÀN VẠCH MỰC TRÊN PHÔI CHỮ NHẬT
      // =======================================================================
      case 'marking_blank': {
        const piece = cutPieces[selectedPieceIndex] || {
          blankWidthCm: 30.5,
          blankLengthCm: 260,
          partName: 'Phôi đá chữ nhật',
          markingInstructions: ['Đo từ góc 0,0'],
        };

        const bx = 50;
        const by = 80;
        const bw = width - 100;
        const bh = Math.min(160, bw * (piece.blankWidthCm / piece.blankLengthCm) * 2.2);

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `KHỔ PHÔI CẦN XẺ: Dài ${piece.blankLengthCm} cm × Rộng ${piece.blankWidthCm} cm`,
          cx,
          by - 15
        );

        ctx.fillStyle = '#38bdf8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        let lineY = by + bh + 30;
        piece.markingInstructions.forEach((inst, idx) => {
          ctx.fillText(`👉 ${inst}`, 30, lineY + idx * 20);
        });
        break;
      }

      // =======================================================================
      // 10. HOA VĂN 3D KHỐI HỘP
      // =======================================================================
      case 'pattern_3d_cube': {
        const a = params.sizeCm || 20;
        const R = Math.min(90, a * 3.5);

        const p: [number, number][] = [];
        for (let i = 0; i < 6; i++) {
          const ang = -Math.PI / 2 + (i * Math.PI) / 3;
          p.push([cx + R * Math.cos(ang), cy + R * Math.sin(ang)]);
        }

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.lineTo(p[5][0], p[5][1]); ctx.lineTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][0]);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.lineTo(p[3][0], p[3][1]); ctx.lineTo(p[4][0], p[4][1]); ctx.lineTo(p[5][0], p[5][1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.lineTo(p[3][0], p[3][1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`3 Viên Hình Thoi góc 60° - 120° ghép chụm tâm Y`, cx, 25);
        ctx.fillText(`Bản rộng dải xẻ thẳng W = ${(a * Math.sin(Math.PI / 3)).toFixed(1)} cm`, cx, height - 15);
        break;
      }

      default:
        break;
    }
  }, [mode, params, cutPieces, selectedPieceIndex, canvasRef]);

  return (
    <div className="w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-inner flex flex-col">
      <canvas
        ref={canvasRef}
        className="w-full h-80 sm:h-96 block touch-manipulation cursor-crosshair select-none"
      />
    </div>
  );
};
