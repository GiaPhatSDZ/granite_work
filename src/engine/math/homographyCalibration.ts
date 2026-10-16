// src/engine/math/homographyCalibration.ts
import type { Point2D } from '../../types/stone';

/**
 * Giải hệ phương trình tuyến tính A * x = b bằng khử Gauss
 */
export function solveLinear(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => r.slice().concat([b[i]]));

  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    }
    if (Math.abs(M[p][c]) < 1e-12) {
      throw new Error('Ma trận suy biến (Homography singular)');
    }
    [M[c], M[p]] = [M[p], M[c]];

    const d = M[c][c];
    for (let j = c; j <= n; j++) M[c][j] /= d;

    for (let r = 0; r < n; r++) {
      if (r !== c) {
        const f = M[r][c];
        for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
      }
    }
  }

  return M.map(r => r[n]);
}

/**
 * Tính ma trận Homography 3x3 biến đổi từ ảnh đích (phẳng) sang ảnh nguồn (xiên)
 */
export function homographyDestToSource(dst: Point2D[], src: Point2D[]): number[] {
  if (dst.length !== 4 || src.length !== 4) {
    throw new Error('Cần đúng 4 điểm góc tương ứng');
  }

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const x = dst[i].x;
    const y = dst[i].y;
    const u = src[i].x;
    const v = src[i].y;

    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);

    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const h = solveLinear(A, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

/**
 * Chiếu điểm (x, y) qua ma trận Homography
 */
export function mapH(H: number[], x: number, y: number): [number, number] {
  const d = H[6] * x + H[7] * y + H[8];
  return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d];
}

/**
 * Kiểm tra 4 điểm có tạo thành tứ giác lồi không
 */
export function isConvexQuad(pts: Point2D[]): boolean {
  if (pts.length !== 4) return false;
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 4];
    const c = pts[(i + 2) % 4];
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-8) continue;
    const s = Math.sign(z);
    if (sign && s !== sign) return false;
    sign = s;
  }
  return sign !== 0;
}

/**
 * Nội suy song tuyến tính (Bilinear Interpolation) từ mảng pixel RGBA
 */
export function sampleBilinearRGBA(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number
): [number, number, number, number] {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > w - 1 || y > h - 1) {
    return [0, 0, 0, 0];
  }

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = x - x0;
  const ty = y - y0;

  const idx = (xx: number, yy: number) => (yy * w + xx) * 4;
  const out: [number, number, number, number] = [0, 0, 0, 0];

  const weights: [number, number, number][] = [
    [(1 - tx) * (1 - ty), x0, y0],
    [tx * (1 - ty), x1, y0],
    [(1 - tx) * ty, x0, y1],
    [tx * ty, x1, y1],
  ];

  for (const [ww, xx, yy] of weights) {
    const k = idx(xx, yy);
    out[0] += data[k] * ww;
    out[1] += data[k + 1] * ww;
    out[2] += data[k + 2] * ww;
    out[3] += (data[k + 3] ?? 255) * ww;
  }

  return [Math.round(out[0]), Math.round(out[1]), Math.round(out[2]), Math.round(out[3])];
}
