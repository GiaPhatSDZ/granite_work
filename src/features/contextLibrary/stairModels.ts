// src/features/contextLibrary/stairModels.ts
import type { ContextDraft, EvaluatedContextResult, Point2D } from './types';
import { dimension, fail, polygon, rect, view } from './modelHelpers';

export function stairFlightModel(_d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const { rise, run, riserCount, treadCount, width } = n;
  const h = rise / riserCount;
  const dStep = run / treadCount;
  const blondel = 2 * h + dStep;
  const slopeRad = Math.atan2(h, dStep);
  const slopeDegrees = (slopeRad * 180) / Math.PI;

  r.metrics = {
    h: Math.round(h * 100) / 100,
    d: Math.round(dStep * 100) / 100,
    blondel: Math.round(blondel * 10) / 10,
    slopeDegrees,
    riserCount,
    treadCount,
    width,
  };

  const planPolygons = [];
  for (let i = 0; i < treadCount; i++) {
    planPolygons.push(
      polygon(`tread-${i + 1}`, `Bậc ${i + 1}: ${width} × ${dStep} cm`, rect(0, i * dStep, width, dStep), 'tread')
    );
  }
  const planView = view('plan', 'Mặt bằng các bậc thang', 'plan', planPolygons, [
    `Số mặt bậc: ${treadCount}, số cổ bậc: ${riserCount}.`,
    `Chiều rộng vế thang: ${width} cm.`,
  ]);
  dimension(planView, 0, 0, width, 0, `Rộng ${width} cm`);
  dimension(planView, 0, 0, 0, run, `Chạy ${run} cm`);

  const elevPolygons = [
    polygon('elevation-profile', `Trắc dọc: Cao ${rise} cm, chạy ${run} cm`, [
      { x: 0, y: 0 },
      { x: run, y: 0 },
      { x: run, y: rise },
      { x: 0, y: rise },
    ], 'section'),
  ];
  const elevView = view('elevation', 'Trắc dọc vế thang', 'elevation', elevPolygons, [
    `Chiều cao hoàn thiện H = ${rise} cm, chiều dài chạy L = ${run} cm.`,
  ]);
  dimension(elevView, 0, 0, run, 0, `Chạy ${run} cm`);
  dimension(elevView, run, 0, 0, rise, `Cao ${rise} cm`);

  r.views = [planView, elevView];
  r.fabricationReady = false;
  r.preliminaryPieces = [];
  r.scopeNote = 'Chỉ tính toán bước chân lọt lòng và nhịp bước; chưa có cấu tạo liên kết tấm/cổ để xuất phôi.';
}

export function stairLandingLModel(d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const {
    rise, run, riserCount, treadCount, width,
    rise2, run2, riserCount2, treadCount2, width2,
    landingLength, landingWidth,
  } = n;

  if (landingLength < width2) {
    fail(r, `Ô nghỉ theo trục X (${landingLength} cm) nhỏ hơn bề rộng vế 2 (${width2} cm).`);
    return;
  }
  if (landingWidth < width) {
    fail(r, `Ô nghỉ theo trục Y (${landingWidth} cm) nhỏ hơn bề rộng vế 1 (${width} cm).`);
    return;
  }

  const h1 = rise / riserCount;
  const d1 = run / treadCount;
  const h2 = rise2 / riserCount2;
  const d2 = run2 / treadCount2;

  r.metrics = {
    h1: Math.round(h1 * 100) / 100,
    d1: Math.round(d1 * 100) / 100,
    h2: Math.round(h2 * 100) / 100,
    d2: Math.round(d2 * 100) / 100,
    landingLength,
    landingWidth,
  };

  const isLeft = d.choices.turn === 'left';
  const planPolygons = [];

  // Vế 1: dọc trục Y từ 0 đến run
  for (let i = 0; i < treadCount; i++) {
    planPolygons.push(
      polygon(`f1-tread-${i + 1}`, `Vế 1 - Bậc ${i + 1}`, rect(0, i * d1, width, d1), 'tread')
    );
  }

  // Chiếu nghỉ
  const landingY = run;
  const landingX = isLeft ? -(landingLength - width) : 0;
  planPolygons.push(
    polygon('landing', `Chiếu nghỉ ${landingLength} × ${landingWidth} cm`, rect(landingX, landingY, landingLength, landingWidth), 'platform')
  );

  // Vế 2: rẽ trái hoặc rẽ phải
  for (let j = 0; j < treadCount2; j++) {
    const f2X = isLeft ? landingX - (j + 1) * d2 : landingLength + j * d2;
    planPolygons.push(
      polygon(`f2-tread-${j + 1}`, `Vế 2 - Bậc ${j + 1}`, rect(f2X, landingY, d2, width2), 'tread')
    );
  }

  const planView = view('plan', `Mặt bằng thang chữ L (quay ${isLeft ? 'trái' : 'phải'})`, 'plan', planPolygons);
  r.views = [planView];
  r.fabricationReady = false;
  r.preliminaryPieces = [];
  r.scopeNote = 'Mô hình bước chân lọt lòng 2 vế chữ L; chưa gồm chi tiết liên kết tấm và gối đỡ.';
}

export function entranceStepsModel(_d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const { count, width, depth, rise } = n;
  const h = rise / count;
  r.metrics = { count, width, depth, rise, h: Math.round(h * 100) / 100 };

  const planPolygons = [];
  for (let i = 0; i < count; i++) {
    planPolygons.push(
      polygon(`step-${i + 1}`, `Bậc ${i + 1}: ${width} × ${depth} cm`, rect(0, i * depth, width, depth), 'tread')
    );
  }
  const planView = view('plan', 'Mặt bằng tam cấp thẳng', 'plan', planPolygons);
  dimension(planView, 0, 0, width, 0, `Rộng ${width} cm`);
  dimension(planView, 0, 0, 0, count * depth, `Tổng sâu ${count * depth} cm`);

  r.views = [planView];
  r.fabricationReady = false;
  r.preliminaryPieces = [];
  r.scopeNote = 'Bậc tam cấp thẳng; chưa gồm cấu tạo mũi bậc và chỉ chân.';
}

export function entranceUStepsModel(_d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const { count, width, depth, rise, leftReturn, rightReturn, platformDepth } = n;
  const h = rise / count;
  r.metrics = { count, width, depth, rise, leftReturn, rightReturn, platformDepth, h: Math.round(h * 100) / 100 };

  const polygons = [];
  // Sân trên (Platform)
  polygons.push(
    polygon('platform', `Sân trên: ${width} × ${platformDepth} cm`, rect(0, 0, width, platformDepth), 'platform')
  );

  // Các bậc chữ U bao quanh 3 phía
  for (let k = 1; k <= count; k++) {
    const inL = -(k - 1) * depth;
    const inR = width + (k - 1) * depth;
    const inFront = platformDepth + (k - 1) * depth;
    const inBackLeft = -leftReturn + (count - (k - 1)) * depth;
    const inBackRight = -rightReturn + (count - (k - 1)) * depth;

    const outL = -k * depth;
    const outR = width + k * depth;
    const outFront = platformDepth + k * depth;
    const outBackLeft = -leftReturn + (count - k) * depth;
    const outBackRight = -rightReturn + (count - k) * depth;

    const points: Point2D[] = [
      { x: outL, y: outBackLeft },
      { x: outL, y: outFront },
      { x: outR, y: outFront },
      { x: outR, y: outBackRight },
      { x: inR, y: inBackRight },
      { x: inR, y: inFront },
      { x: inL, y: inFront },
      { x: inL, y: inBackLeft },
    ];

    polygons.push(
      polygon(`u-tread-${k}`, `Bậc chữ U thứ ${k} (từ trên xuống)`, points, 'tread')
    );
  }

  const planView = view('plan', 'Mặt bằng tam cấp chữ U hồi độc lập', 'plan', polygons);
  r.views = [planView];
  r.fabricationReady = false;
  r.preliminaryPieces = [];
  r.scopeNote = 'Các dải bậc chữ U độc lập và sân trên; chưa phân mảnh phôi cắt.';
}
