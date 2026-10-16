// src/components/cad/StepByStepCanvas2D.tsx
import React, { useEffect, useRef } from 'react';
import type { StoneCutPiece } from '../../types/stone';

export type Canvas2DMode =
  | 'tam_cap_section'
  | 'tam_cap_miter45'
  | 'tam_cap_flared'
  | 'circular_compa'
  | 'circular_from_riser3'
  | 'landing_plan'
  | 'landing_explode'
  | 'stair_riser_section'
  | 'stair_laser_elevation'
  | 'two_flight_stair'
  | 'spiral_master'
  | 'lavabo_monolithic'
  | 'winder_3steps'
  | 'spiral_6params'
  | 'fishbone_curve'
  | 'marking_blank'
  | 'pattern_3d_cube'
  | 'star_3d_patterns'
  | 'kitchen_corner'
  | 'column_bass'
  | 'square_column'
  | 'round_column';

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
      // 1. TAM CẤP: MẶT CẮT ĐỨNG (Mốc 0.00, Đá 2.0cm, Hồ 0.5-1.0cm)
      // =======================================================================
      case 'tam_cap_section': {
        const rawRun = params.rawRunCm || 56;
        const mortar = params.mortarOffsetCm || 0.8;
        const stoneThick = params.stoneThickCm || 2.0;
        const nosing = params.nosingCm || 2.0;
        const overlap = params.overlapCm || 0.5;
        const stepCount = params.stepCount || 3;
        const stepRun = rawRun / stepCount;

        const startX = 60;
        const baseY = 270;
        const stepHeightPx = 60;
        const scaleX = (width - 150) / rawRun;

        // Bậc gạch thô bê tông
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX, baseY);
        ctx.lineTo(startX, baseY - stepCount * stepHeightPx);
        ctx.lineTo(startX + 60, baseY - stepCount * stepHeightPx);
        for (let i = stepCount - 1; i >= 0; i--) {
          const stepX = startX + 60 + (stepCount - i) * stepRun * scaleX * 0.7;
          ctx.lineTo(stepX, baseY - (i + 1) * stepHeightPx);
          ctx.lineTo(stepX, baseY - i * stepHeightPx);
        }
        ctx.lineTo(startX + (rawRun + 30) * scaleX, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lớp Hồ dầu kết dính (0.8cm)
        const mPx = Math.max(4, mortar * 6);
        ctx.fillStyle = '#f59e0b';
        for (let i = 0; i <= stepCount; i++) {
          const rx = startX + 55 + i * stepRun * scaleX * 0.7;
          const ry = baseY - (stepCount - i) * stepHeightPx;
          ctx.fillRect(rx, ry, mPx, stepHeightPx);
        }

        // Tấm đá mặt bậc (Granite 2cm - Màu Xanh Ngọc)
        const sPx = stoneThick * 4.5;
        ctx.fillStyle = '#38bdf8';
        for (let i = 0; i < stepCount; i++) {
          const mx = startX + 55 + i * stepRun * scaleX * 0.7 - overlap * 4;
          const my = baseY - (stepCount - i - 1) * stepHeightPx - sPx;
          const mw = stepRun * scaleX * 0.7 + (nosing + overlap) * 4;
          ctx.fillRect(mx, my, mw, sPx);
        }

        // Căng dây mốc chuẩn Mốc 0.00
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(30, baseY - stepCount * stepHeightPx - sPx);
        ctx.lineTo(width - 30, baseY - stepCount * stepHeightPx - sPx);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`Mốc 0.00 (Mặt Sàn Sảnh Hoàn Thiện)`, 35, baseY - stepCount * stepHeightPx - sPx - 8);

        ctx.fillStyle = '#fde047';
        ctx.fillText(`Đá dày ${stoneThick} cm | Hồ dầu ${mortar} cm | Lơi ${nosing} cm`, 35, 30);
        break;
      }

      // =======================================================================
      // 2. TAM CẤP ĐỘ PHÌNH BỤNG CUNG (HÌNH TRÁI CHUỐI) / XÒE SẢNH (tam_cap_flared)
      // =======================================================================
      case 'tam_cap_flared': {
        const topLen = params.topStepLengthCm || 200;
        const flareOffset = params.flareOffsetCm || 15;
        const stepCount = params.stepCount || 3;
        const stepRun = params.stepRunCm || 30;

        const sc = Math.min((width - 120) / (topLen + stepCount * flareOffset * 2), (height - 120) / (stepCount * stepRun * 1.5));
        const baseY = height - 60;

        // Vẽ từng bậc từ bậc dưới cùng lên bậc trên
        for (let i = 1; i <= stepCount; i++) {
          const curLen = topLen + (stepCount - i) * flareOffset * 2;
          const wPx = curLen * sc;
          const hPx = stepRun * sc;
          const x0 = cx - wPx / 2;
          const y0 = baseY - (stepCount - i + 1) * hPx;

          // Màu bậc
          ctx.fillStyle = i === 1 ? '#0284c7' : i === 2 ? '#0369a1' : '#075985';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;

          ctx.beginPath();
          ctx.moveTo(x0, y0 + hPx);
          ctx.lineTo(x0 + flareOffset * sc * 0.8, y0);
          ctx.lineTo(x0 + wPx - flareOffset * sc * 0.8, y0);
          ctx.lineTo(x0 + wPx, y0 + hPx);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Chú thích chiều dài bậc
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Bậc ${i}: Dài ${curLen} cm (Xòe +${flareOffset}cm/bên)`, cx, y0 + hPx / 2 + 4);
        }

        // Tim sảnh (Trục đối xứng đỏ)
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(cx, 40);
        ctx.lineTo(cx, height - 30);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`TIM SẢNH CHUẨN (Kéo thước đều 2 bên)`, cx, 28);
        break;
      }

      // =======================================================================
      // 3. TAM CẤP: CẮT MÒI 45 ĐỘ CHỮ U / L
      // =======================================================================
      case 'tam_cap_miter45': {
        const cutWidth = params.cutWidthCm || 30.5;
        const outerLen = params.outerLenCm || 260;
        const innerLen = params.innerLenCm || (outerLen - 2 * cutWidth);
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
        ctx.fillText(`Chiều dài mũi ngoài = ${outerLen} cm`, cx, y0 + hPx + 25);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`Cạnh lưng trong ốp tường = ${innerLen} cm`, cx, y0 - 28);
        ctx.fillStyle = '#f87171';
        ctx.fillText(`Lưỡi cắt mòi 45° = ${(cutWidth * Math.SQRT2).toFixed(1)} cm`, cx, y0 + hPx / 2);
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
      // 4B. TAM CẤP TRÒN: ĐO THỰC TẾ TỪ CỔ BẬC 3 (DÙNG THƯỚC KE 90° - KHÔNG CẦN TÂM O)
      // =======================================================================
      case 'circular_from_riser3': {
        const l3 = params.chordInnerL3Cm || 100;
        const l2 = params.chordOuterL2Cm || 118;
        const l1 = params.chordOuterL1Cm || 136;
        const hBelly = params.archBellyHCm || 6.0;
        const p2 = params.miterPullbackStep2Cm || 9.0;
        const p1 = params.miterPullbackStep1Cm || 9.0;
        const blankW = params.blankWidthCm || 36.5;
        const blankL2 = params.blankLengthStep2Cm || 120;

        // Tiêu đề & Thông số
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`TAM CẤP TRÒN: ĐO TỪ CỔ BẬC 3 (THƯỚC KE 90° — KHÔNG CẦN TÂM O)`, 20, 24);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(
          `Cổ 3 = ${l3}cm | Cổ 2 = ${l2}cm (phóng 28cm) | Cổ 1 = ${l1}cm (phóng 56cm) | Phình bụng h = ${hBelly}cm`,
          20,
          40
        );

        const scale = Math.min((width - 120) / l1, (height - 150) / 75);
        const yBase3 = 68;
        const yBase2 = yBase3 + 28 * scale;
        const yBase1 = yBase2 + 28 * scale;

        const w3Px = l3 * scale;
        const w2Px = l2 * scale;
        const w1Px = l1 * scale;

        const x3Left = cx - w3Px / 2;
        const x3Right = cx + w3Px / 2;
        const x2Left = cx - w2Px / 2;
        const x2Right = cx + w2Px / 2;
        const x1Left = cx - w1Px / 2;
        const x1Right = cx + w1Px / 2;

        const bellyPx = hBelly * scale * 1.4;

        // 1. CỔ BẬC 3 (Chuẩn gốc công trình)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x3Left, yBase3);
        ctx.lineTo(x3Right, yBase3);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CỔ BẬC 3 GỐC: L₃ = ${l3} cm (Vạch 2 đường ron)`, cx, yBase3 - 8);

        // 2. HAI THƯỚC KE 90° PHÓNG TIA TỪ RON CỔ 3 RA NGOÀI
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x3Left, yBase3);
        ctx.lineTo(x2Left, yBase2);
        ctx.lineTo(x1Left, yBase1);
        ctx.moveTo(x3Right, yBase3);
        ctx.lineTo(x2Right, yBase2);
        ctx.lineTo(x1Right, yBase1);
        ctx.stroke();
        ctx.setLineDash([]);

        // Biểu tượng thước vuông ke góc 90° tại 2 đầu vạch ron Cổ 3
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        const sqSize = 10;
        ctx.strokeRect(x3Left, yBase3, sqSize, sqSize);
        ctx.strokeRect(x3Right - sqSize, yBase3, sqSize, sqSize);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`Ke 90° phóng 28cm`, x3Left - 6, yBase3 + 14);
        ctx.textAlign = 'left';
        ctx.fillText(`Ke 90° phóng 28cm`, x3Right + 6, yBase3 + 14);

        // 3. MẶT BẬC 2 (Tấm đá uốn cong + Vát 2 đầu)
        ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x3Left, yBase3);
        ctx.lineTo(x3Right, yBase3);
        ctx.lineTo(x2Right, yBase2);
        ctx.quadraticCurveTo(cx, yBase2 + bellyPx, x2Left, yBase2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dây căng thẳng giữa 2 vạch ron Bậc 2
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x2Left, yBase2);
        ctx.lineTo(x2Right, yBase2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Dây căng thẳng = ${l2} cm`, cx, yBase2 - 4);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`↓ Độ phình bụng cung (Hình trái chuối) h = ${hBelly} cm`, cx, yBase2 + bellyPx + 13);

        // Mũi tên chỉ thụt thước 2 đầu Bậc 2
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Thụt ${p2}cm`, x2Left + (x3Left - x2Left) / 2, yBase2 - 8);
        ctx.fillText(`Thụt ${p2}cm`, x2Right - (x2Right - x3Right) / 2, yBase2 - 8);

        // 4. MẶT BẬC 1 (Cung ngoài cùng)
        ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x2Left, yBase2);
        ctx.quadraticCurveTo(cx, yBase2 + bellyPx, x2Right, yBase2);
        ctx.lineTo(x1Right, yBase1);
        ctx.quadraticCurveTo(cx, yBase1 + bellyPx, x1Left, yBase1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`BẬC 1 NGOÀI CÙNG: L₁ = ${l1} cm (Thụt mỗi đầu = [${l1}-${l2}]÷2 = ${p1}cm)`, cx, yBase1 + bellyPx + 14);

        // 5. KHUNG PHÔI CHỮ NHẬT XẺ TẠI XƯỞNG (Dashed Box)
        const boxPadX = 12;
        const boxPadY = 10;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x2Left - boxPadX, yBase3 - 4, w2Px + boxPadX * 2, (yBase2 - yBase3) + bellyPx + boxPadY);
        ctx.setLineDash([]);

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9.5px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          `Khổ phôi chữ nhật xẻ: ${blankW} cm × ${blankL2} cm`,
          x2Right + boxPadX,
          yBase3 + 12
        );

        // Ruy băng thông điệp chân trang
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.fillRect(10, height - 28, width - 20, 22);
        ctx.strokeRect(10, height - 28, width - 20, 22);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `CÔNG THỨC THỢ CẢ: Thụt 2 đầu = (L_ngoài - L_trong) ÷ 2 cm nối chéo vạch ron | Phôi xẻ R = 28 + Lơi 2 + Gối 0.5 + Bụng ${hBelly} = ${blankW} cm`,
          14,
          height - 14
        );
        break;
      }

      // =======================================================================
      // 5. CHIẾU NGHỈ CHỮ NHẬT L x W VỚI NHÂN ĐEN & KÉO THƯỚC x1, y1
      // =======================================================================
      case 'landing_plan':
      case 'landing_explode': {
        const L = params.landingLengthCm || params.landingWidthCm || 90;
        const W = params.landingWidthCm || 90;
        const V = params.borderWidthCm || 18;
        const stepMode = params.stepMode || 2;
        const isExplode = mode === 'landing_explode';

        const sc = Math.min((width - 120) / L, (height - 120) / W);
        const sL = L * sc;
        const sW = W * sc;
        const sV = V * sc;
        const x0 = cx - sL / 2;
        const y0 = cy - sW / 2;

        const k = W / L;
        const x1 = V / k;
        const y1 = V;
        const x2 = L - V / k;
        const y2 = W - V;

        const sx1 = x1 * sc;
        const sy1 = y1 * sc;
        const sx2 = x2 * sc;
        const sy2 = y2 * sc;

        if (!isExplode) {
          // Viền kem
          ctx.fillStyle = '#e8dcbe';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.fillRect(x0, y0, sL, sW);
          ctx.strokeRect(x0, y0, sL, sW);

          // Nhân đen giữa
          ctx.fillStyle = '#141416';
          ctx.fillRect(x0 + sV, y0 + sV, sL - 2 * sV, sW - 2 * sV);

          // 4 đường mòi góc 45° của viền
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x0, y0); ctx.lineTo(x0 + sV, y0 + sV);
          ctx.moveTo(x0 + sL, y0); ctx.lineTo(x0 + sL - sV, y0 + sV);
          ctx.moveTo(x0, y0 + sW); ctx.lineTo(x0 + sV, y0 + sW - sV);
          ctx.moveTo(x0 + sL, y0 + sW); ctx.lineTo(x0 + sL - sV, y0 + sW - sV);
          ctx.stroke();

          // Đường cổ bậc xéo
          if (stepMode === 2) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0 + sL, y0 + sW);
            ctx.stroke();

            // Điểm giao cắt x1, y1 và x2, y2
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(x0 + sx1, y0 + sy1, 5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(x0 + sx2, y0 + sy2, 5, 0, Math.PI * 2); ctx.fill();

            // Chỉ dẫn kéo thước từ góc tường
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`Mốc 1: x1=${x1.toFixed(1)}cm, y1=${y1}cm`, x0 + sx1 + 8, y0 + sy1 + 15);
            ctx.fillText(`Mốc 2: x2=${x2.toFixed(1)}cm, y2=${y2}cm`, x0 + sx2 - 130, y0 + sy2 - 8);
          } else if (stepMode === 3) {
            // 2 đường cắt 30° và 60°
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.5;
            const a3 = sW * 0.58;
            ctx.beginPath();
            ctx.moveTo(x0 + sL, y0 + sW); ctx.lineTo(x0, y0 + sW - a3);
            ctx.moveTo(x0 + sL, y0 + sW); ctx.lineTo(x0 + sL - a3, y0);
            ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 11px sans-serif';
            ctx.fillText('Đo góc trong ra: 13.2 cm', x0 + sV + 15, y0 + sW - sV - 10);
            ctx.fillText('Đo góc tường ra: 30.4 cm', x0 + sV + 15, y0 + sV + 20);
          }

          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Chiếu nghỉ ${L} × ${W} cm | Viền ${V} cm | Nhân ${(L - 2 * V).toFixed(1)} × ${(W - 2 * V).toFixed(1)} cm`, cx, y0 - 15);
        } else {
          // Bóc phôi 2D (Explode)
          const shift = 18;
          ctx.save();
          ctx.translate(-shift, -shift);
          ctx.fillStyle = '#e8dcbe';
          ctx.fillRect(x0, y0, sL / 2, sW / 2);
          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 11px sans-serif';
          ctx.fillText('+2.0cm Lơi Mũi Chéo', x0 + sL / 4, y0 + sW / 4);
          ctx.restore();

          ctx.save();
          ctx.translate(shift, shift);
          ctx.fillStyle = '#e8dcbe';
          ctx.fillRect(x0 + sL / 2, y0 + sW / 2, sL / 2, sW / 2);
          ctx.fillStyle = '#f59e0b';
          ctx.fillText('+2.0cm Gối Cổ Cam', x0 + sL * 0.75, y0 + sW * 0.75);
          ctx.restore();
        }
        break;
      }

      // =======================================================================
      // 6. CÂN CỐT CẦU THANG KHÓA CHIẾU NGHỈ & TIA LASER +1.00M (stair_laser_elevation)
      // =======================================================================
      case 'stair_laser_elevation':
      case 'stair_riser_section': {
        const totalHeight = params.totalFloorHeightCm || 360;
        const steps = params.stepCount || 21;
        const landingRaw = params.landingRawElevationCm;
        const hasLock = landingRaw !== undefined;

        // Vẽ 5 bậc đại diện kèm chiếu nghỉ
        const sx = 60;
        const sy = height - 50;
        const runW = 75;
        const riseH = 45;

        // Bậc 1 đến 4
        for (let i = 0; i < 4; i++) {
          const bx = sx + i * runW;
          const by = sy - i * riseH;

          // Bê tông
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(bx, by, runW + 10, riseH + 15);

          // Lớp hồ dầu (xám nhạt)
          ctx.fillStyle = '#475569';
          ctx.fillRect(bx, by - 6, runW + 10, 6);

          // Cổ bậc đứng (vàng hổ phách)
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(bx + runW - 8, by - riseH, 8, riseH);

          // Mặt bậc đá (xanh ngọc)
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(bx - 8, by - riseH - 8, runW + 16, 8);
        }

        // Bậc 5 (Chiếu nghỉ sàn rộng)
        const lx = sx + 4 * runW;
        const ly = sy - 4 * riseH;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx, ly, 160, riseH + 15);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(lx - 8, ly - riseH - 8, 168, 8);

        // Tia Laser Tham Chiếu Đỏ +1.00m
        const laserY = sy - 2.5 * riseH;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(30, laserY);
        ctx.lineTo(width - 30, laserY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('TIA LASER THAM CHIẾU +1.00M', 35, laserY - 6);

        // Chú thích hạ thước
        ctx.fillStyle = '#fde047';
        ctx.font = '11px sans-serif';
        ctx.fillText('↓ Hạ thước đo cốt từng bậc', 240, laserY + 18);

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(
          hasLock
            ? `Cốt Chiếu Nghỉ Thô: ${landingRaw} cm → Khóa Cốt Chuẩn (Khử bẫy hụt 4cm)`
            : `Tổng Chiều Cao: ${totalHeight} cm ÷ ${steps} Bậc`,
          35,
          30
        );
        break;
      }

      // =======================================================================
      // 7. TRỌN BỘ 5 MẪU SAO 3D RÁP MÀI & KHỐI HỘP ISOMETRIC CUBE
      // =======================================================================
      case 'star_3d_patterns':
      case 'pattern_3d_cube': {
        const starType = params.starType || (mode === 'pattern_3d_cube' ? 'pattern_cube' : 'star_6');
        const R = Math.min(115, (params.outerRadiusCm || 40) * 2.2);

        ctx.textAlign = 'center';
        ctx.font = 'bold 13px sans-serif';

        if (starType === 'star_6') {
          // SAO 6 CÁNH NHỌN 3D: 6 Cánh Nhọn Vát Gân Sống Trâu (12 Tam Giác)
          const r = R * 0.42;
          const outerPts: [number, number][] = [];
          const innerPts: [number, number][] = [];

          for (let i = 0; i < 6; i++) {
            const angOut = -Math.PI / 2 + (i * Math.PI) / 3;
            const angIn = angOut + Math.PI / 6;
            outerPts.push([cx + R * Math.cos(angOut), cy + R * Math.sin(angOut)]);
            innerPts.push([cx + r * Math.cos(angIn), cy + r * Math.sin(angIn)]);
          }

          // Vẽ 12 tam giác phối màu sáng / tối
          for (let i = 0; i < 6; i++) {
            const tip = outerPts[i];
            const inRight = innerPts[i];
            const inLeft = innerPts[(i + 5) % 6];

            // Nửa cánh trái (Đón Sáng: Trắng / Vàng)
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(inLeft[0], inLeft[1]);
            ctx.lineTo(tip[0], tip[1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Nửa cánh phải (Hút Tối: Đen / Nâu Đậm)
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip[0], tip[1]);
            ctx.lineTo(inRight[0], inRight[1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Sống gân giữa cánh (Vàng nổi bật)
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip[0], tip[1]);
            ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Sao 6 Cánh Nhọn 3D: 12 Tam Giác Vát Sống Gân (Góc 60°)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`R ngoài = ${Math.round(R / 2.2)} cm | r eo = ${Math.round((R * 0.42) / 2.2)} cm | 6 Gân Sống Trâu Nổi`, cx, height - 15);
        } else if (starType === 'star_3') {
          // SAO 3 CÁNH NHỌN 3D: Phi Tiêu Nhọn 120° (6 Tam Giác Ghép Sống Gân)
          const r = R * 0.28;
          const outerPts: [number, number][] = [];
          const innerPts: [number, number][] = [];

          for (let i = 0; i < 3; i++) {
            const angOut = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
            const angIn = angOut + Math.PI / 3;
            outerPts.push([cx + R * Math.cos(angOut), cy + R * Math.sin(angOut)]);
            innerPts.push([cx + r * Math.cos(angIn), cy + r * Math.sin(angIn)]);
          }

          // Vẽ 6 tam giác phối sáng / tối
          for (let i = 0; i < 3; i++) {
            const tip = outerPts[i];
            const inRight = innerPts[i];
            const inLeft = innerPts[(i + 2) % 3];

            // Nửa cánh trái (Trắng Sáng)
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(inLeft[0], inLeft[1]);
            ctx.lineTo(tip[0], tip[1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Nửa cánh phải (Đen Tối)
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip[0], tip[1]);
            ctx.lineTo(inRight[0], inRight[1]);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Sống gân giữa cánh
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip[0], tip[1]);
            ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Sao 3 Cánh Nhọn 3D: Phi Tiêu Sống Nổi 120° (6 Tam Giác)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`R ngoài = ${Math.round(R / 2.2)} cm | r eo = ${Math.round((R * 0.28) / 2.2)} cm | 3 Sống Gân Nhọn Hoắt`, cx, height - 15);
        } else if (starType === 'star_4') {
          // SAO 4 CÁNH 3D: La Bàn Hải Trình (8 tam giác phối sáng tối)
          const innerR = R * 0.414;
          for (let i = 0; i < 4; i++) {
            const angOut = -Math.PI / 2 + (i * Math.PI) / 2;
            const angIn1 = angOut - Math.PI / 4;
            const angIn2 = angOut + Math.PI / 4;

            const tipX = cx + R * Math.cos(angOut);
            const tipY = cy + R * Math.sin(angOut);
            const in1X = cx + innerR * Math.cos(angIn1);
            const in1Y = cy + innerR * Math.sin(angIn1);
            const in2X = cx + innerR * Math.cos(angIn2);
            const in2Y = cy + innerR * Math.sin(angIn2);

            // Nửa sáng bên trái
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(in1X, in1Y); ctx.lineTo(tipX, tipY); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Nửa tối bên phải
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.lineTo(in2X, in2Y); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Sống gân la bàn
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Sao 4 Cánh 3D: La Bàn Hải Trình 4 Phương (8 Tam Giác)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`R ngoài = ${Math.round(R / 2.2)} cm | r eo = ${Math.round(innerR / 2.2)} cm`, cx, height - 15);
        } else if (starType === 'star_5') {
          // SAO 5 CÁNH 3D: Dập Sống Gân Tỉ Lệ Vàng (10 tam giác)
          const innerR = R * 0.382;
          for (let i = 0; i < 5; i++) {
            const angOut = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
            const angIn1 = angOut - Math.PI / 5;
            const angIn2 = angOut + Math.PI / 5;

            const tipX = cx + R * Math.cos(angOut);
            const tipY = cy + R * Math.sin(angOut);
            const in1X = cx + innerR * Math.cos(angIn1);
            const in1Y = cy + innerR * Math.sin(angIn1);
            const in2X = cx + innerR * Math.cos(angIn2);
            const in2Y = cy + innerR * Math.sin(angIn2);

            // Nửa sáng
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(in1X, in1Y); ctx.lineTo(tipX, tipY); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Nửa tối
            ctx.fillStyle = '#991b1b';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.lineTo(in2X, in2Y); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Sống gân vàng
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Sao 5 Cánh 3D: Ngôi Sao Vàng Tỉ Lệ Vàng (10 Tam Giác)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`R ngoài = ${Math.round(R / 2.2)} cm | r eo = ${Math.round(innerR / 2.2)} cm`, cx, height - 15);
        } else if (starType === 'star_8') {
          // SAO 8 CÁNH 3D: Bát Giác Phong Thủy (16 Tam Giác Ghép Sống Gân)
          const innerR = R * 0.54;
          for (let i = 0; i < 8; i++) {
            const angOut = (i * Math.PI) / 4;
            const angIn1 = angOut - Math.PI / 8;
            const angIn2 = angOut + Math.PI / 8;

            const tipX = cx + R * Math.cos(angOut);
            const tipY = cy + R * Math.sin(angOut);
            const in1X = cx + innerR * Math.cos(angIn1);
            const in1Y = cy + innerR * Math.sin(angIn1);
            const in2X = cx + innerR * Math.cos(angIn2);
            const in2Y = cy + innerR * Math.sin(angIn2);

            // Nửa sáng
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(in1X, in1Y); ctx.lineTo(tipX, tipY); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Nửa tối
            ctx.fillStyle = '#1e1b4b';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.lineTo(in2X, in2Y); ctx.closePath(); ctx.fill(); ctx.stroke();

            // Sống gân
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tipX, tipY); ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Sao 8 Cánh 3D: Bát Giác Phong Thủy Khí Thịnh (16 Tam Giác)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`R ngoài = ${Math.round(R / 2.2)} cm | r eo = ${Math.round(innerR / 2.2)} cm`, cx, height - 15);
        } else {
          // KHỐI HỘP LẬP PHƯƠNG 3D: Isometric Cube (3 Viên Thoi Ảo Giác Không Gian)
          for (let i = 0; i < 3; i++) {
            const ang = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
            const tipX = cx + R * Math.cos(ang);
            const tipY = cy + R * Math.sin(ang);
            const nextAng = ang + (2 * Math.PI) / 3;
            const nextTipX = cx + R * Math.cos(nextAng);
            const nextTipY = cy + R * Math.sin(nextAng);

            ctx.fillStyle = i === 0 ? '#f8fafc' : i === 1 ? '#d97706' : '#18181b';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tipX, tipY);
            ctx.lineTo(tipX + nextTipX - cx, tipY + nextTipY - cy);
            ctx.lineTo(nextTipX, nextTipY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          ctx.fillStyle = '#38bdf8';
          ctx.fillText('Khối Hộp Lập Phương 3D (Isometric Cube - Ảo Giác Quang Học)', cx, 25);
          ctx.fillStyle = '#fde047';
          ctx.font = '11px sans-serif';
          ctx.fillText(`Cạnh thoi a = ${Math.round(R / 2.2)} cm | 3 Viên Thoi Ghép Chụm Tâm 120°`, cx, height - 15);
        }
        break;
      }

      // =======================================================================
      // 8. ỐP CỘT VUÔNG MÒI 45° & MÓC BASS INOX (BỎ CỘT TRÒN)
      // =======================================================================
      case 'square_column':
      case 'column_bass': {
        const colW = params.columnWidthCm || 40;
        const colD = params.columnDepthCm || 40;
        const pinProj = params.pinProjectionMm || 35;
        const slotD = params.slotOffsetDMm || 10;

        const sc = Math.min((width - 160) / colW, (height - 140) / colD);
        const sW = colW * sc;
        const sD = colD * sc;
        const x0 = cx - sW / 2;
        const y0 = cy - sD / 2;

        // Cốt bê tông thô bên trong
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.fillRect(x0, y0, sW, sD);
        ctx.strokeRect(x0, y0, sW, sD);

        // 4 Tấm đá ốp ngoài líp mòi 45°
        const stonePx = 14;
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;

        // Mặt tiền (trên)
        ctx.beginPath();
        ctx.moveTo(x0 - stonePx, y0 - stonePx);
        ctx.lineTo(x0 + sW + stonePx, y0 - stonePx);
        ctx.lineTo(x0 + sW, y0);
        ctx.lineTo(x0, y0);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Mặt hậu (dưới)
        ctx.beginPath();
        ctx.moveTo(x0, y0 + sD);
        ctx.lineTo(x0 + sW, y0 + sD);
        ctx.lineTo(x0 + sW + stonePx, y0 + sD + stonePx);
        ctx.lineTo(x0 - stonePx, y0 + sD + stonePx);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Mặt hông trái
        ctx.beginPath();
        ctx.moveTo(x0 - stonePx, y0 - stonePx);
        ctx.lineTo(x0, y0);
        ctx.lineTo(x0, y0 + sD);
        ctx.lineTo(x0 - stonePx, y0 + sD + stonePx);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Mặt hông phải
        ctx.beginPath();
        ctx.moveTo(x0 + sW, y0);
        ctx.lineTo(x0 + sW + stonePx, y0 - stonePx);
        ctx.lineTo(x0 + sW + stonePx, y0 + sD + stonePx);
        ctx.lineTo(x0 + sW, y0 + sD);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Móc Bass Inox chốt ghim lưng đá
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x0 + sW / 2 - 4, y0 - stonePx + 3, 8, stonePx + 6);
        ctx.fillRect(x0 + sW / 2 - 4, y0 + sD - 9, 8, stonePx + 6);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CỘT VUÔNG: Bê tông ${colW}×${colD} cm | Mòi 45° 4 Cạnh Khít Mí`, cx, 25);
        ctx.fillStyle = '#34d399';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Chốt Bass nhô: ${pinProj} mm | Tim rãnh xẻ d = ${slotD} mm`, cx, height - 15);
        break;
      }

      case 'round_column': {
        const rawD = params.rawDiameterCm || 40;
        const finishD = params.finishedDiameterCm || 46;
        const segments = params.segmentsCount || 12;
        const outerW = params.segmentOuterWidthCm || 11.9;
        const miterAngle = params.miterBevelAngleDeg || 15;

        const maxD = finishD + 10;
        const sc = Math.min((width - 120) / maxD, (height - 120) / maxD);
        const rRawPx = (rawD / 2) * sc;
        const rFinPx = (finishD / 2) * sc;

        // Bê tông trụ tròn thô
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rRawPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Vẽ các múi đứng ốp xung quanh
        const angleStep = (Math.PI * 2) / segments;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'rgba(2, 132, 199, 0.4)';

        for (let i = 0; i < segments; i++) {
          const a1 = i * angleStep;
          const a2 = (i + 1) * angleStep;
          const p1x = cx + rFinPx * Math.cos(a1);
          const p1y = cy + rFinPx * Math.sin(a1);
          const p2x = cx + rFinPx * Math.cos(a2);
          const p2y = cy + rFinPx * Math.sin(a2);

          const innerR = rFinPx - (1.8 * sc);
          const p3x = cx + innerR * Math.cos(a2);
          const p3y = cy + innerR * Math.sin(a2);
          const p4x = cx + innerR * Math.cos(a1);
          const p4y = cy + innerR * Math.sin(a1);

          ctx.beginPath();
          ctx.moveTo(p1x, p1y);
          ctx.lineTo(p2x, p2y);
          ctx.lineTo(p3x, p3y);
          ctx.lineTo(p4x, p4y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Tia phân giác vát mòi
          ctx.setLineDash([2, 2]);
          ctx.strokeStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(cx + innerR * Math.cos(a1), cy + innerR * Math.sin(a1));
          ctx.lineTo(p1x, p1y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CỘT TRÒN: Bê tông thô Ф${rawD} cm → Hoàn thiện phủ bì Ф${finishD} cm`, cx, 25);
        ctx.fillStyle = '#34d399';
        ctx.font = '11px sans-serif';
        ctx.fillText(`${segments} Múi Đứng | Bản rộng ngoài ${outerW} cm | Vát mòi 2 mép ${miterAngle}°`, cx, height - 15);
        break;
      }

      // =======================================================================
      // 9. DÂY CĂNG XƯƠNG CÁ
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
      // 10. BÀN VẠCH MỰC TRÊN PHÔI CHỮ NHẬT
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
      // 11. BẾP CHỮ L 60-80-100 (kitchen_corner)
      // =======================================================================
      case 'kitchen_corner': {
        const measuredDiag = params.measuredDiagCm || 101.5;
        const wingLen = params.wingLengthCm || 200;
        const actualAngle = params.actualAngleDeg || 91.8;
        const diff = params.diffDeg || 1.8;
        const taper = params.backWallTaperCm || 6.3;

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;

        // Vẽ 2 cánh bếp góc L
        const kx = 100;
        const ky = height - 70;
        const armX = width - 180;
        const armY = height - 140;

        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + armX, ky);
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx, ky - armY);
        ctx.stroke();

        // Đường chéo đo 60-80-100
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(kx + 120, ky);
        ctx.lineTo(kx, ky - 90);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`Đo mốc chéo = ${measuredDiag} cm (Chuẩn 90° = 100 cm)`, kx + 40, ky - 55);

        ctx.fillStyle = diff > 0 ? '#f87171' : '#34d399';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(
          `Góc thực tế = ${actualAngle}° (${diff > 0 ? 'GÓC TÙ / MỞ' : 'GÓC NHỌN / BÓNG'})`,
          kx + 20,
          35
        );
        ctx.fillStyle = '#38bdf8';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Cánh dài ${wingLen} cm: Lưng vách vát bù ${Math.abs(taper)} cm`, kx + 20, 55);
        break;
      }

      // =======================================================================
      // 12. LAVABO NGUYÊN KHỐI ĐÁY DỐC (lavabo_monolithic)
      // =======================================================================
      case 'lavabo_monolithic': {
        const bL = params.basinLengthCm || 50;
        const bW = params.basinWidthCm || 35;
        const dropH = params.drainSlopeDropCm || 10;
        const apronH = params.apronHeightCm || 15;

        const lx0 = 70;
        const ly0 = 90;
        const lScale = (width - 140) / bL;

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx0, ly0, bL * lScale, 8);

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(lx0, ly0 + 8, 12, apronH * 5);

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx0 + 12, ly0 + 8);
        ctx.lineTo(lx0 + bL * lScale - 15, ly0 + 8 + dropH * 7);
        ctx.stroke();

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
      // 13. CẦU THANG 2 VẾ THỰC CHIẾN (two_flight_stair)
      // MỐC 0 + KHOẢNG HỞ CỔ BẬC c (cm) KHỬ LỖI BÊ TÔNG LỆCH
      // =======================================================================
      case 'two_flight_stair': {
        const totalY = params.totalHeightYCm || 340;
        const totalC = params.totalStepsC || 21;
        const hRise = params.stepRiseHCm || 16.19;
        const hCutRiser = params.riserStoneCutHeightCm || 14.19;

        const v1Steps = params.v1StepCount || 9;
        const v1Gap = params.v1RiserGapOffsetCm || 3.0;
        const v1Run = params.v1StepRunCm || 26.33;
        const v1CutW = params.v1CutWidthCm || 30.33;
        const v1Width = params.v1FlightWidthECm || 90;
        const v1Marks: number[] = params.v1TapeMarksFromConcreteCm || [];

        const v2Steps = params.v2StepCount || 9;
        const v2Gap = params.v2RiserGapOffsetCm || 3.0;
        const v2Run = params.v2StepRunCm || 26.33;
        const v2CutW = params.v2CutWidthCm || 30.33;
        const v2Width = params.v2FlightWidthECm || 90;
        const v2Marks: number[] = params.v2TapeMarksFromConcreteCm || [];

        const blondel1 = params.blondelV1Cm || 58.7;
        const blondel2 = params.blondelV2Cm || 58.7;
        const slope1 = params.slopeV1Deg || 31.6;
        const slope2 = params.slopeV2Deg || 31.6;
        const lAngle = params.landingAngleDeg || 90;
        const lSkew = params.landingSkewOffsetCm || 0;
        const pLandingSteps = params.landingStepCountP || 3;

        // Tiêu đề & Cốt tổng
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`CHIA 2 VẾ THỰC CHIẾN: MỐC 0 + KHOẢNG HỞ CỔ BẬC c (KHỬ LỆCH BÊ TÔNG)`, 20, 24);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(
          `Tổng Cốt Y: ${totalY}cm ÷ ${totalC} bậc → Cao bậc h = ${hRise}cm | Cắt Đá Cổ H = ${hCutRiser}cm (Đá 2cm)`,
          20,
          40
        );

        const groundY = height - 50;
        const landingY = groundY - 100;
        const topSlabY = landingY - 90;

        const v1StartX = 35;
        const v1EndX = width * 0.38;
        const landingStartX = v1EndX;
        const landingEndX = landingStartX + 72;
        const v2StartX = landingEndX;
        const v2EndX = width - 40;

        // 1. SÀN LẦU 1 (Dầm bê tông SP)
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.fillRect(v2EndX, topSlabY - 20, 32, 20);
        ctx.strokeRect(v2EndX, topSlabY - 20, 32, 20);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`DẦM SÀN`, v2EndX + 16, topSlabY - 11);
        ctx.fillText(`LẦU 1 (SP)`, v2EndX + 16, topSlabY - 2);

        // Mốc 0 Vế 2 (Trừ khoảng hở c2)
        const v2OffsetPx = 16;
        ctx.strokeStyle = '#f59e0b';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(v2EndX, topSlabY - 26);
        ctx.lineTo(v2EndX, topSlabY + 12);
        ctx.moveTo(v2EndX - v2OffsetPx, topSlabY - 26);
        ctx.lineTo(v2EndX - v2OffsetPx, topSlabY + 12);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`c₂=${v2Gap}cm`, v2EndX - 2, topSlabY - 20);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`MỐC 0 VẾ 2`, v2EndX - v2OffsetPx - 3, topSlabY - 8);

        // VẾ 2 STEPS (từ sàn lầu 1 xuống chiếu nghỉ)
        const v2StepCountDisp = Math.min(v2Steps, 5);
        const v2Dx = (v2EndX - v2OffsetPx - v2StartX) / v2StepCountDisp;
        const v2Dy = (landingY - topSlabY) / v2StepCountDisp;

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(v2EndX - v2OffsetPx, topSlabY);
        for (let i = 1; i <= v2StepCountDisp; i++) {
          const sx = v2EndX - v2OffsetPx - i * v2Dx;
          const syPrev = topSlabY + (i - 1) * v2Dy;
          const syCur = topSlabY + i * v2Dy;
          ctx.lineTo(sx, syPrev);
          ctx.lineTo(sx, syCur);
        }
        ctx.stroke();

        // Vế 2 badge
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`VẾ 2: ${v2Steps} bậc × d₂ = ${v2Run} cm`, (v2StartX + v2EndX) / 2, topSlabY + 30);
        ctx.fillStyle = '#34d399';
        ctx.font = '9px sans-serif';
        ctx.fillText(`Khổ cắt W₂ = ${v2CutW} cm | Dốc ${slope2}°`, (v2StartX + v2EndX) / 2, topSlabY + 44);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`Blondel: 2h + d₂ = ${blondel2} cm`, (v2StartX + v2EndX) / 2, topSlabY + 58);

        // 2. CHIẾU NGHỈ (P / CP)
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.fillRect(landingStartX, landingY - 8, landingEndX - landingStartX, 8);
        ctx.strokeRect(landingStartX, landingY - 8, landingEndX - landingStartX, 8);

        ctx.fillStyle = '#334155';
        ctx.fillRect(landingStartX, landingY, landingEndX - landingStartX, 14);
        ctx.strokeRect(landingStartX, landingY, landingEndX - landingStartX, 14);

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`CHIẾU NGHỈ (${pLandingSteps} bậc)`, (landingStartX + landingEndX) / 2, landingY - 12);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '8.5px sans-serif';
        ctx.fillText(`Bản thang E: ${v1Width}×${v2Width}cm`, (landingStartX + landingEndX) / 2, landingY + 10);

        ctx.fillStyle = lAngle === 90 ? '#34d399' : '#f87171';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.fillText(
          `Góc ${lAngle}° ${lAngle === 90 ? '(VUÔNG 90°)' : `(Lệch ${lSkew}cm)`}`,
          (landingStartX + landingEndX) / 2,
          landingY + 22
        );

        // Mốc 0 Vế 1 (Trừ khoảng hở c1 tại cạnh bê tông chiếu nghỉ)
        const v1OffsetPx = 16;
        ctx.strokeStyle = '#f59e0b';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(landingStartX, landingY - 20);
        ctx.lineTo(landingStartX, landingY + 14);
        ctx.moveTo(landingStartX - v1OffsetPx, landingY - 20);
        ctx.lineTo(landingStartX - v1OffsetPx, landingY + 14);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`c₁=${v1Gap}cm`, landingStartX - v1OffsetPx + 1, landingY - 14);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`MỐC 0 VẾ 1`, landingStartX - v1OffsetPx - 56, landingY - 4);

        // 3. VẾ 1 STEPS (từ chiếu nghỉ xuống nền tầng trệt)
        const v1StepCountDisp = Math.min(v1Steps, 5);
        const v1Dx = (landingStartX - v1OffsetPx - v1StartX) / v1StepCountDisp;
        const v1Dy = (groundY - landingY) / v1StepCountDisp;

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(landingStartX - v1OffsetPx, landingY);
        for (let i = 1; i <= v1StepCountDisp; i++) {
          const sx = landingStartX - v1OffsetPx - i * v1Dx;
          const syPrev = landingY + (i - 1) * v1Dy;
          const syCur = landingY + i * v1Dy;
          ctx.lineTo(sx, syPrev);
          ctx.lineTo(sx, syCur);
        }
        ctx.stroke();

        // Vế 1 badge
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`VẾ 1: ${v1Steps} bậc × d₁ = ${v1Run} cm`, (v1StartX + landingStartX) / 2, landingY + 30);
        ctx.fillStyle = '#34d399';
        ctx.font = '9px sans-serif';
        ctx.fillText(`Khổ cắt W₁ = ${v1CutW} cm | Dốc ${slope1}°`, (v1StartX + landingStartX) / 2, landingY + 44);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`Blondel: 2h + d₁ = ${blondel1} cm`, (v1StartX + landingStartX) / 2, landingY + 58);

        // Nền tầng trệt
        ctx.fillStyle = '#334155';
        ctx.fillRect(8, groundY, v1StartX + 10, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`NỀN TRỆT (Cổ 1)`, 10, groundY + 12);

        // Ruy băng vạch thước dưới đáy
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#334155';
        ctx.fillRect(10, height - 30, width - 20, 24);
        ctx.strokeRect(10, height - 30, width - 20, 24);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'left';
        const v1Summary = v1Marks.slice(0, 5).join(' → ') + (v1Marks.length > 5 ? '...' : '');
        const v2Summary = v2Marks.slice(0, 5).join(' → ') + (v2Marks.length > 5 ? '...' : '');
        ctx.fillText(
          `Vạch thước V1 (kẹp bê tông chiếu nghỉ): [${v1Summary}] cm | Vạch V2 (kẹp dầm SP): [${v2Summary}] cm`,
          14,
          height - 14
        );
        break;
      }

      // =======================================================================
      // 14. CẦU THANG XOẮN ỐC KỸ THUẬT MASTER (spiral_master)
      // D1, D2, H, C, A, alpha, h, W1, W2
      // =======================================================================
      case 'spiral_master': {
        const d1 = params.outerDiameterD1Cm || 200;
        const d2 = params.innerDiameterD2Cm || 20;
        const cSteps = params.stepCountC || 16;
        const aAngle = params.rotationAngleADeg || 270;
        const hRise = params.stepRiseCm || 17.5;
        const riserH = params.riserCutHeightCm || 15.5;
        const hStep = params.stepLengthHCm || 90;
        const alpha = params.stepAngleAlphaDeg || 16.88;
        const w1 = params.chordW1NetCm || 29.3;
        const w2 = params.blankStageWidthW2Cm || 34.4;
        const dCenter = params.centerWalkDepthCm || 16.2;
        const nosing = params.nosingFCm || 2.0;
        const overlap = params.overlapGCm || 2.0;

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`THANG XOẮN ỐC KỸ THUẬT: ĐƯỜNG KÍNH D1, D2 & PHÔI XẺ W1, W2`, 20, 24);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText(
          `D₁=${d1}cm, D₂=${d2}cm | ${cSteps} bậc (α=${alpha}°) | Cổ bậc h=${hRise}cm (Đá cổ cắt=${riserH}cm)`,
          20,
          40
        );

        const planCenterX = width * 0.32;
        const planCenterY = height * 0.55;
        const planRadiusOuter = Math.min(width * 0.23, height * 0.34);
        const planRadiusInner = Math.max(14, planRadiusOuter * (d2 / d1));

        // 1. Mặt bằng xoắn ốc
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(planCenterX, planCenterY, planRadiusOuter, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(planCenterX, planCenterY, planRadiusInner, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const planRadiusMid = (planRadiusOuter + planRadiusInner) / 2;
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(planCenterX, planCenterY, planRadiusMid, -Math.PI / 2, -Math.PI / 2 + (aAngle * Math.PI) / 180);
        ctx.stroke();
        ctx.setLineDash([]);

        const alphaRad = (alpha * Math.PI) / 180;
        const numDrawn = Math.min(cSteps, Math.round(aAngle / Math.max(1, alpha)));
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        for (let i = 0; i <= numDrawn; i++) {
          const ang = -Math.PI / 2 + i * alphaRad;
          ctx.beginPath();
          ctx.moveTo(planCenterX + planRadiusInner * Math.cos(ang), planCenterY + planRadiusInner * Math.sin(ang));
          ctx.lineTo(planCenterX + planRadiusOuter * Math.cos(ang), planCenterY + planRadiusOuter * Math.sin(ang));
          ctx.stroke();
        }

        // Bậc chuẩn được tô sáng
        const ang0 = -Math.PI / 2;
        const ang1 = ang0 + alphaRad;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(planCenterX, planCenterY, planRadiusOuter, ang0, ang1);
        ctx.lineTo(planCenterX + planRadiusInner * Math.cos(ang1), planCenterY + planRadiusInner * Math.sin(ang1));
        ctx.arc(planCenterX, planCenterY, planRadiusInner, ang1, ang0, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ký hiệu h
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        const midRayX = planCenterX + ((planRadiusInner + planRadiusOuter) / 2) * Math.cos(ang0);
        const midRayY = planCenterY + ((planRadiusInner + planRadiusOuter) / 2) * Math.sin(ang0);
        ctx.fillText(`h = ${hStep} cm`, midRayX - 16, midRayY + 11);

        // Ký hiệu W1
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 9px sans-serif';
        const chordMidX = planCenterX + planRadiusOuter * Math.cos((ang0 + ang1) / 2);
        const chordMidY = planCenterY + planRadiusOuter * Math.sin((ang0 + ang1) / 2);
        ctx.fillText(`W₁=${w1}cm`, chordMidX + 16, chordMidY);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '8px sans-serif';
        ctx.fillText(`Trụ D₂=${d2}`, planCenterX, planCenterY + 3);

        // 2. KHUNG PHÔI ĐÁ CHỮ NHẬT XẺ TẠI XƯỞNG (W2)
        const boxX = width * 0.62;
        const boxY = height * 0.26;
        const boxW = width * 0.35;
        const boxH = height * 0.56;

        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`PHÔI CHỮ NHẬT XẺ TẠI XƯỞNG`, boxX + 8, boxY + 16);

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`W₂ = ${w2} cm  ×  ${hStep + 3} cm`, boxX + 8, boxY + 34);

        const padX = boxX + 14;
        const padY = boxY + 48;
        const padW = boxW - 28;
        const padH = boxH - 64;

        ctx.strokeStyle = '#64748b';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(padX, padY, padW, padH);
        ctx.setLineDash([]);

        const topWedgeW = padW * 0.88;
        const btmWedgeW = Math.max(16, padW * 0.25);
        const wx0 = padX + (padW - topWedgeW) / 2;
        const wx1 = wx0 + topWedgeW;
        const bx0 = padX + (padW - btmWedgeW) / 2;
        const bx1 = bx0 + btmWedgeW;

        ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx0, padY + 8);
        ctx.quadraticCurveTo((wx0 + wx1) / 2, padY - 2, wx1, padY + 8);
        ctx.lineTo(bx1, padY + padH);
        ctx.lineTo(bx0, padY + padH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Mũi lượn (+Lơi ${nosing}cm)`, (wx0 + wx1) / 2, padY + 16);
        ctx.fillText(`Đầu sát trụ (+Gối ${overlap}cm)`, (bx0 + bx1) / 2, padY + padH - 6);

        // Chú thích dưới cùng
        ctx.fillStyle = '#94a3b8';
        ctx.font = '9.5px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `Độ sâu bước chân tâm: ${dCenter} cm ${dCenter >= 20 ? '(✓ ĐẠT BLONDEL)' : '(CẢNH BÁO: BƯỚC HƠI HẸP)'}`,
          20,
          height - 12
        );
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
