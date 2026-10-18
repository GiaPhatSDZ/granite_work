// src/engine/math/hv02PrintTiling.ts
import type { HV02Result } from './hv02Star8';

export interface TiledPageInfo {
  pageNumber: number;
  totalPages: number;
  hand: 'S' | 'T';
  handTitle: string;
  handDesc: string;
  xStartMm: number;
  xEndMm: number;
  yMinMm: number;
  yMaxMm: number;
  row?: number;
  col?: number;
  numRows?: number;
  numCols?: number;
  hasCutLineLeft: boolean;
  hasCutLineRight: boolean;
  hasCutLineTop?: boolean;
  hasCutLineBottom?: boolean;
  cutLineLeftX?: number;
  cutLineRightX?: number;
  cutLineTopY?: number;
  cutLineBottomY?: number;
  svgContent: string;
}

export interface HV02PrintPagesResult {
  pages: TiledPageInfo[];
  fullHtml: string;
  totalPages: number;
}

// Khổ in chuẩn tỷ lệ 1:1 cho từng ô tile trên giấy A4 Landscape (297mm × 210mm)
// Đảm bảo 1 đơn vị toạ độ SVG luôn bằng chính xác 1 mm vật lý thực tế (R2-02)
const PAGE_USABLE_WIDTH_MM = 240;
const PAGE_USABLE_HEIGHT_MM = 135;
const TILE_OVERLAP_MM = 25;
const TILE_STEP_X_MM = PAGE_USABLE_WIDTH_MM - TILE_OVERLAP_MM; // 215 mm
const TILE_STEP_Y_MM = PAGE_USABLE_HEIGHT_MM - TILE_OVERLAP_MM; // 110 mm

/**
 * Sinh danh sách các trang in A4 tỷ lệ 1:1 cho bài HV02 (Sao 8 cánh)
 * Hỗ trợ tự động chia trang 2 chiều (tiling X và Y) khi bán kính R lớn hoặc eo r rộng (ví dụ R=60cm, r=50cm)
 * Đảm bảo 1 đơn vị hình học SVG luôn bằng đúng 1 mm ở mọi trang in ra giấy.
 */
export function generateHV02PrintPages(result: HV02Result): HV02PrintPagesResult {
  if (!result.isValid) {
    return {
      pages: [],
      fullHtml: '',
      totalPages: 0,
    };
  }

  const R = result.metrics.R;
  const r = result.metrics.r;
  const OH = result.metrics.OH;
  const HE = result.metrics.HE;
  const OA = result.metrics.OA;
  const OE = result.metrics.OE;
  const AE = result.metrics.AE;

  const R_mm = R * 10;
  const OH_mm = OH * 10;
  const HE_mm = HE * 10;

  // Giới hạn hình học cần in theo phương ngang: X từ -15mm đến (R_mm + 15mm)
  const xMinTotal = -15;
  const xMaxTotal = R_mm + 15;
  const totalSpanX = xMaxTotal - xMinTotal;

  // Số cột theo phương X
  const cols =
    totalSpanX <= PAGE_USABLE_WIDTH_MM
      ? 1
      : Math.ceil((totalSpanX - PAGE_USABLE_WIDTH_MM) / TILE_STEP_X_MM) + 1;

  // Chiều cao cần bao phủ: HE_mm + khoảng đệm trên/dưới
  const totalSpanY = HE_mm + 27;

  // Số hàng theo phương Y
  const rows =
    totalSpanY <= PAGE_USABLE_HEIGHT_MM
      ? 1
      : Math.ceil((totalSpanY - PAGE_USABLE_HEIGHT_MM) / TILE_STEP_Y_MM) + 1;

  const tilesPerHand = cols * rows;
  const totalPages = tilesPerHand * 2; // Cả tay S và tay T
  const pages: TiledPageInfo[] = [];

  let globalPageNum = 1;

  const lightMaterial =
    result.pieces.find((p) => p.partName.includes('S'))?.materialLabel || 'Đá Sáng';
  const darkMaterial =
    result.pieces.find((p) => p.partName.includes('T'))?.materialLabel || 'Đá Tối';

  const hands: Array<{
    hand: 'S' | 'T';
    handTitle: string;
    handDesc: string;
  }> = [
    {
      hand: 'S',
      handTitle: 'DƯỠNG S (TAY PHẢI - CÁNH SÁNG)',
      handDesc: `Áp dưỡng S lên ${lightMaterial} · Cạnh sống OA ghép với viên T`,
    },
    {
      hand: 'T',
      handTitle: 'DƯỠNG T (TAY TRÁI - CÁNH TỐI ĐỐI XỨNG GƯƠNG)',
      handDesc: `Áp dưỡng T lên ${darkMaterial} · Đối xứng gương qua trục sống OA`,
    },
  ];

  for (const handInfo of hands) {
    const isHandS = handInfo.hand === 'S';
    const Ey = isHandS ? HE_mm : -HE_mm;

    // Toạ độ Y cơ sở:
    // Dưỡng S: Y nằm trong [0, HE_mm], lấy lề trên -12mm
    // Dưỡng T: Y nằm trong [-HE_mm, 0], lấy lề trên +12mm
    const baseTileYStart = isHandS ? -12 : 12 - PAGE_USABLE_HEIGHT_MM;

    for (let rIdx = 0; rIdx < rows; rIdx++) {
      const tileYStart = isHandS
        ? baseTileYStart + rIdx * TILE_STEP_Y_MM
        : baseTileYStart - rIdx * TILE_STEP_Y_MM;
      const tileYEnd = tileYStart + PAGE_USABLE_HEIGHT_MM;

      const hasCutLineTop = isHandS ? rIdx > 0 : rIdx < rows - 1;
      const hasCutLineBottom = isHandS ? rIdx < rows - 1 : rIdx > 0;

      const cutLineTopY = hasCutLineTop ? tileYStart + TILE_OVERLAP_MM / 2 : undefined;
      const cutLineBottomY = hasCutLineBottom ? tileYEnd - TILE_OVERLAP_MM / 2 : undefined;

      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const tileXStart = xMinTotal + cIdx * TILE_STEP_X_MM;
        const tileXEnd = tileXStart + PAGE_USABLE_WIDTH_MM;

        const hasCutLineLeft = cIdx > 0;
        const hasCutLineRight = cIdx < cols - 1;

        const cutLineLeftX = hasCutLineLeft ? tileXStart + TILE_OVERLAP_MM / 2 : undefined;
        const cutLineRightX = hasCutLineRight ? tileXEnd - TILE_OVERLAP_MM / 2 : undefined;

        // SVG có chiều rộng và chiều cao tính bằng mm EXACTLY bằng kích thước viewBox
        // Đảm bảo actualMmPerUnit = min(240/240, 135/135) = 1.00000000000 (R2-02)
        const svgContent = `
          <svg width="${PAGE_USABLE_WIDTH_MM}mm" height="${PAGE_USABLE_HEIGHT_MM}mm" viewBox="${tileXStart} ${tileYStart} ${PAGE_USABLE_WIDTH_MM} ${PAGE_USABLE_HEIGHT_MM}" style="overflow: hidden;">
            <!-- Lưới toạ độ phụ mờ -->
            <line x1="${tileXStart}" y1="0" x2="${tileXEnd}" y2="0" stroke="#e2e8f0" stroke-width="0.3" stroke-dasharray="2 2" />

            <!-- Vùng chồng lấn và vạch ghép trang theo phương ngang (X) -->
            ${
              hasCutLineLeft
                ? `
                <rect x="${tileXStart}" y="${tileYStart}" width="${TILE_OVERLAP_MM}" height="${PAGE_USABLE_HEIGHT_MM}" fill="#f1f5f9" opacity="0.6" />
                <line x1="${cutLineLeftX}" y1="${tileYStart}" x2="${cutLineLeftX}" y2="${tileYEnd}" stroke="#dc2626" stroke-width="0.5" stroke-dasharray="2 2" />
                <text x="${cutLineLeftX! + 1}" y="${tileYStart + 10}" font-size="2.6" fill="#dc2626" font-family="sans-serif" font-weight="bold">✂️ VẠCH GHÉP TRANG (CỘT TRƯỚC)</text>
                <line x1="${cutLineLeftX! - 3}" y1="${tileYStart + 22}" x2="${cutLineLeftX! + 3}" y2="${tileYStart + 22}" stroke="#dc2626" stroke-width="0.4" />
                <line x1="${cutLineLeftX}" y1="${tileYStart + 19}" x2="${cutLineLeftX}" y2="${tileYStart + 25}" stroke="#dc2626" stroke-width="0.4" />
              `
                : ''
            }
            ${
              hasCutLineRight
                ? `
                <rect x="${tileXEnd - TILE_OVERLAP_MM}" y="${tileYStart}" width="${TILE_OVERLAP_MM}" height="${PAGE_USABLE_HEIGHT_MM}" fill="#f1f5f9" opacity="0.6" />
                <line x1="${cutLineRightX}" y1="${tileYStart}" x2="${cutLineRightX}" y2="${tileYEnd}" stroke="#dc2626" stroke-width="0.5" stroke-dasharray="2 2" />
                <text x="${cutLineRightX! - 30}" y="${tileYStart + 10}" font-size="2.6" fill="#dc2626" font-family="sans-serif" font-weight="bold">✂️ VẠCH GHÉP TRANG (CỘT SAU)</text>
                <line x1="${cutLineRightX! - 3}" y1="${tileYStart + 22}" x2="${cutLineRightX! + 3}" y2="${tileYStart + 22}" stroke="#dc2626" stroke-width="0.4" />
                <line x1="${cutLineRightX}" y1="${tileYStart + 19}" x2="${cutLineRightX}" y2="${tileYStart + 25}" stroke="#dc2626" stroke-width="0.4" />
              `
                : ''
            }

            <!-- Vùng chồng lấn và vạch ghép trang theo phương dọc (Y) -->
            ${
              hasCutLineTop
                ? `
                <rect x="${tileXStart}" y="${tileYStart}" width="${PAGE_USABLE_WIDTH_MM}" height="${TILE_OVERLAP_MM}" fill="#f1f5f9" opacity="0.5" />
                <line x1="${tileXStart}" y1="${cutLineTopY}" x2="${tileXEnd}" y2="${cutLineTopY}" stroke="#dc2626" stroke-width="0.5" stroke-dasharray="2 2" />
                <text x="${tileXStart + 10}" y="${cutLineTopY! - 1.5}" font-size="2.6" fill="#dc2626" font-family="sans-serif" font-weight="bold">✂️ VẠCH GHÉP TRANG (HÀNG TRÊN)</text>
              `
                : ''
            }
            ${
              hasCutLineBottom
                ? `
                <rect x="${tileXStart}" y="${tileYEnd - TILE_OVERLAP_MM}" width="${PAGE_USABLE_WIDTH_MM}" height="${TILE_OVERLAP_MM}" fill="#f1f5f9" opacity="0.5" />
                <line x1="${tileXStart}" y1="${cutLineBottomY}" x2="${tileXEnd}" y2="${cutLineBottomY}" stroke="#dc2626" stroke-width="0.5" stroke-dasharray="2 2" />
                <text x="${tileXStart + 10}" y="${cutLineBottomY! + 4}" font-size="2.6" fill="#dc2626" font-family="sans-serif" font-weight="bold">✂️ VẠCH GHÉP TRANG (HÀNG DƯỚI)</text>
              `
                : ''
            }

            <!-- Hình tam giác dưỡng 1:1 -->
            <polygon points="0,0 ${R_mm},0 ${OH_mm},${Ey}" fill="#fef2f2" stroke="#dc2626" stroke-width="0.6" />

            <!-- Cạnh sống OA (nét đậm màu xanh) -->
            <line x1="0" y1="0" x2="${R_mm}" y2="0" stroke="#0284c7" stroke-width="0.9" />

            <!-- Đường hạ ke vuông góc OH và giạt HE -->
            <line x1="${OH_mm}" y1="0" x2="${OH_mm}" y2="${Ey}" stroke="#64748b" stroke-width="0.35" stroke-dasharray="1 1" />
            <rect x="${OH_mm - 2}" y="${isHandS ? 0 : -2}" width="2" height="2" fill="none" stroke="#64748b" stroke-width="0.25" />

            <!-- Các điểm mốc và chữ nhãn -->
            <g font-family="sans-serif" font-weight="bold">
              <!-- Điểm O -->
              <circle cx="0" cy="0" r="1.3" fill="#0f172a" />
              <text x="-9" y="3" font-size="3.2" fill="#0f172a">Tâm O</text>

              <!-- Điểm A -->
              <circle cx="${R_mm}" cy="0" r="1.3" fill="#0f172a" />
              <text x="${R_mm + 2}" y="3" font-size="3.2" fill="#0f172a">Đỉnh A</text>

              <!-- Điểm E -->
              <circle cx="${OH_mm}" cy="${Ey}" r="1.3" fill="#0f172a" />
              <text x="${OH_mm + 2}" y="${isHandS ? Ey + 4 : Ey - 2}" font-size="3.2" fill="#0f172a">
                Eo E (${isHandS ? 'Phải' : 'Trái'})
              </text>

              <!-- Điểm chân ke H -->
              <circle cx="${OH_mm}" cy="0" r="0.8" fill="#64748b" />
              <text x="${OH_mm - 2}" y="${isHandS ? -3 : 4}" font-size="2.4" fill="#64748b">H</text>
            </g>

            <!-- Kích thước số đo trực quan -->
            <g font-family="monospace" font-weight="bold" font-size="2.6" fill="#0f172a">
              <text x="${R_mm / 2}" y="${isHandS ? -3.5 : 4.5}" text-anchor="middle">
                Sống OA = ${OA.toFixed(1)} cm (Ráp khít sống)
              </text>
              <text x="${OH_mm / 2}" y="${isHandS ? Ey / 2 + 5 : Ey / 2 - 2}" text-anchor="middle">
                Eo OE = ${OE.toFixed(1)} cm
              </text>
              <text x="${(R_mm + OH_mm) / 2 + 3}" y="${Ey / 2}">
                Vát AE = ${AE.toFixed(2)} cm (Mài bóng)
              </text>
              <text x="${OH_mm + 1.5}" y="${Ey / 2}">
                HE = ${HE.toFixed(2)} cm
              </text>
            </g>
          </svg>
        `;

        pages.push({
          pageNumber: globalPageNum++,
          totalPages,
          hand: handInfo.hand,
          handTitle: handInfo.handTitle,
          handDesc: handInfo.handDesc,
          xStartMm: tileXStart,
          xEndMm: tileXEnd,
          yMinMm: tileYStart,
          yMaxMm: tileYEnd,
          row: rIdx,
          col: cIdx,
          numRows: rows,
          numCols: cols,
          hasCutLineLeft,
          hasCutLineRight,
          hasCutLineTop,
          hasCutLineBottom,
          cutLineLeftX,
          cutLineRightX,
          cutLineTopY,
          cutLineBottomY,
          svgContent,
        });
      }
    }
  }

  // Thước kiểm chuẩn ngang X 100mm (I05, I05-R1: Chuẩn kiểm tỷ lệ 1:1 theo trục ngang)
  const renderRulerHtml = () => `
    <div style="display: flex; gap: 8mm; margin-bottom: 2mm; align-items: center; flex-shrink: 0;">
      <div>
        <svg width="105mm" height="9mm" viewBox="0 0 105 9">
          <rect x="0" y="0" width="100" height="6" fill="#f8fafc" stroke="#000" stroke-width="0.3" />
          <text x="2" y="4.5" font-size="2.2" font-family="monospace" font-weight="bold">THƯỚC KIỂM X: 100 MM (10.0 CM) CHUẨN</text>
          ${Array.from({ length: 101 }, (_, i) => i)
            .map(
              (mm) =>
                `<line x1="${mm}" y1="0" x2="${mm}" y2="${mm % 10 === 0 ? 5 : mm % 5 === 0 ? 3.5 : 2}" stroke="#000" stroke-width="0.25" />`
            )
            .join('')}
        </svg>
      </div>
      <div style="font-size: 6.5pt; color: #b91c1c; font-weight: bold; line-height: 1.2; max-width: 140mm;">
        * BẮT BUỘC: Đặt thước thép kiểm tra vạch 10.0 cm trên cả trục ngang X và trục dọc Y trước khi cắt dưỡng!<br/>
        Nếu sai lệch: Hãy chọn <strong>"Scale: 100%"</strong> hoặc <strong>"Actual Size"</strong> trong hộp thoại máy in.
      </div>
    </div>
  `;

  const pagesHtml = pages
    .map(
      (p) => `
      <div class="page">
        <div class="header">
          <div style="display: flex; justify-content: space-between; align-items: baseline;">
            <h1 class="title">THỢ ĐÁ CAD PRO - DƯỠNG CẮT TỶ LỆ 1:1 BÀI HV02</h1>
            <span class="badge ${result.canExportConfirmedCutSheet ? 'badge-confirmed' : 'badge-draft'}">
              ${result.canExportConfirmedCutSheet ? 'LỆNH CẮT ĐÃ XÁC NHẬN' : '⚠️ BẢN NHÁP — CHƯA XÁC NHẬN'}
            </span>
          </div>
          <div class="subtitle">
            <strong>${p.handTitle}</strong> · <strong>Trang ${p.pageNumber}/${p.totalPages}</strong> ${
              p.numRows && p.numRows > 1
                ? `(Hàng ${p.row! + 1}/${p.numRows}, Cột ${p.col! + 1}/${p.numCols})`
                : `(Độ mở X: ${p.xStartMm.toFixed(0)}mm → ${p.xEndMm.toFixed(0)}mm)`
            } · R = ${R} cm, r = ${r} cm · Tỷ lệ vật lý 1:1 (1 đơn vị = 1 mm) · <span style="color:#0284c7; font-weight:bold;">MẶT A (MẶT BÓNG ĐÁ HƯỚNG LÊN)</span> · Bản: HV02-2026.10
          </div>
        </div>

        ${renderRulerHtml()}

        <div style="display: flex; gap: 4mm; align-items: center; justify-content: flex-start; flex-shrink: 0;">
          <div class="drawing-box">
            ${p.svgContent}
          </div>

          <!-- Thước kiểm dọc Y: 100 mm (I05-R1: Chuẩn kiểm tỷ lệ 1:1 theo trục dọc, đặt ở cột phụ bên phải khung vẽ không làm tăng chiều cao trang) -->
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: 24mm; height: 135mm; flex-shrink: 0; border: 1px dashed #cbd5e1; background: #fafafa; border-radius: 1mm; box-sizing: border-box; padding: 2mm 0;">
            <div style="font-size: 5.5pt; color: #0f172a; font-family: monospace; font-weight: bold; text-align: center; margin-bottom: 1.5mm; line-height: 1.1;">
              THƯỚC DỌC Y<br/>100 MM
            </div>
            <svg width="14mm" height="105mm" viewBox="0 0 14 105">
              <rect x="0" y="0" width="6" height="100" fill="#f8fafc" stroke="#000" stroke-width="0.3" />
              ${Array.from({ length: 101 }, (_, i) => i)
                .map(
                  (mm) =>
                    `<line x1="0" y1="${mm}" x2="${mm % 10 === 0 ? 5 : mm % 5 === 0 ? 3.5 : 2}" y2="${mm}" stroke="#000" stroke-width="0.25" />`
                )
                .join('')}
              <text x="7.5" y="4" font-size="2.4" font-family="monospace" font-weight="bold" fill="#0f172a">0</text>
              <text x="7.5" y="52" font-size="2.4" font-family="monospace" font-weight="bold" fill="#0f172a">50</text>
              <text x="7.5" y="100" font-size="2.4" font-family="monospace" font-weight="bold" fill="#0f172a">100</text>
            </svg>
            <div style="font-size: 5.5pt; color: #334155; font-family: monospace; font-weight: bold; text-align: center; margin-top: 1.5mm; line-height: 1.1;">
              Thước dọc Y:<br/>100mm chuẩn
            </div>
          </div>
        </div>

        <div class="footer">
          <div style="font-size: 6.8pt; color: #334155; line-height: 1.25;">
            <strong>• BẢNG SỐ ĐỐI CHỨNG DƯỠNG (ĐO LẠI SAU KHI CẮT/GHÉP):</strong> Sống OA = <strong>${OA.toFixed(1)} cm</strong> · Eo OE = <strong>${OE.toFixed(1)} cm</strong> · Vát ngoài AE = <strong>${AE.toFixed(2)} cm</strong> · Hạ ke OH = <strong>${OH.toFixed(2)} cm</strong> · Giạt ke HE = <strong>${HE.toFixed(2)} cm</strong>.<br/>
            • ${p.handDesc}. Cắt theo viền đỏ ngoài cùng. Cạnh sống màu xanh lam (OA) phải thẳng tuyệt đối để ráp khít cặp sống lưng.<br/>
            ${
              p.totalPages > 2
                ? `• Dưỡng ghép nhiều trang: Cắt sát mép vạch đỏ nét đứt (✂️) và dán chồng khít lên vạch đối ứng của trang kế tiếp theo đúng hàng/cột.<br/>`
                : ''
            }
            • Bắt buộc ráp thử 16 viên trên sàn phẳng kiểm tra độ khép vòng 360° trước khi pha keo AB dán cố định.
          </div>
        </div>
      </div>
    `
    )
    .join('\n');

  const fullHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Dưỡng in 1:1 - Bài HV02 Sao 8 Cánh</title>
        <style>
          @page { size: A4 landscape; margin: 0; }
          body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; }
          .page { width: 297mm; height: 210mm; box-sizing: border-box; page-break-after: always; padding: 5mm 10mm; display: flex; flex-direction: column; position: relative; justify-content: space-between; overflow: hidden; }
          .header { flex-shrink: 0; border-bottom: 1.5px solid #0f172a; padding-bottom: 1mm; margin-bottom: 1.5mm; }
          .title { font-size: 11pt; font-weight: 900; margin: 0; color: #0f172a; }
          .subtitle { font-size: 7.5pt; color: #334155; margin-top: 0.8mm; }
          .badge { display: inline-block; padding: 0.6mm 2mm; font-size: 7pt; font-weight: bold; border-radius: 1mm; }
          .badge-confirmed { background: #dcfce7; color: #166534; border: 1px solid #16a34a; }
          .badge-draft { background: #fef3c7; color: #92400e; border: 1px solid #d97706; }
          .ruler-container { flex-shrink: 0; }
          .drawing-box { width: 240mm; height: 135mm; min-height: 135mm; max-height: 135mm; flex-shrink: 0; border: 1px dashed #cbd5e1; position: relative; display: flex; align-items: center; justify-content: flex-start; overflow: hidden; box-sizing: border-box; }
          .footer { flex-shrink: 0; border-top: 1px solid #e2e8f0; padding-top: 1mm; margin-top: 1.5mm; }
        </style>
      </head>
      <body>
        ${pagesHtml}
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
    </html>
  `;

  return {
    pages,
    fullHtml,
    totalPages,
  };
}
