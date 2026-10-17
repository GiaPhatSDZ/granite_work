// src/features/contextLibrary/baseKitchenModels.ts
import type { ContextDraft, EvaluatedContextResult } from './types';
import { dimension, fail, piece, polygon, rect, view } from './modelHelpers';

export function columnBaseModel(d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const { shaftWidth, shaftDepth } = n;
  const layers = d.layers;
  const metrics: Record<string, number> = { shaftWidth, shaftDepth };

  const planPolygons = [];
  planPolygons.push(
    polygon('shaft', `Thân cột: ${shaftWidth} × ${shaftDepth} cm`, rect(0, 0, shaftWidth, shaftDepth))
  );

  let totalBaseHeight = 0;
  const sectionPolygons = [];

  for (let i = 0; i < layers.length; i++) {
    const l = layers[i];
    const left = l.left ?? 0;
    const right = l.right ?? 0;
    const front = l.front ?? 0;
    const back = l.back ?? 0;
    const height = l.height ?? 0;
    const w = shaftWidth + left + right;
    const depth = shaftDepth + front + back;

    metrics[`layer${i + 1}Width`] = w;
    metrics[`layer${i + 1}Depth`] = depth;
    metrics[`layer${i + 1}Height`] = height;

    planPolygons.push(
      polygon(l.id, `${l.name}: ${w} × ${depth} cm`, rect(-left, -front, w, depth), 'layer')
    );

    sectionPolygons.push(
      polygon(`${l.id}-sec`, `${l.name} (${w} × ${height} cm)`, rect(-left, totalBaseHeight, w, height), 'section')
    );
    totalBaseHeight += height;
  }

  metrics.totalBaseHeight = totalBaseHeight;
  r.metrics = metrics;

  const planView = view('plan', 'Mặt bằng các tầng chân cột', 'plan', planPolygons);
  dimension(planView, 0, 0, shaftWidth, 0, `Thân ${shaftWidth} cm`);
  dimension(planView, 0, 0, 0, shaftDepth, `Sâu ${shaftDepth} cm`);

  const secView = view('section', 'Mặt cắt đứng các tầng chân cột', 'section', sectionPolygons);
  dimension(secView, 0, 0, 0, totalBaseHeight, `Tổng cao ${totalBaseHeight} cm`);

  r.views = [planView, secView];
  r.fabricationReady = false;
  r.preliminaryPieces = [];
  r.scopeNote = 'Chân cột phân tầng theo module; chưa gồm chi tiết liên kết mòi góc và chêm neo.';
}

export function kitchenModel(d: ContextDraft, r: EvaluatedContextResult, n: Record<string, number>) {
  const { length: L, depth: D } = n;
  const isL = d.templateId === 'BE02';
  const rL = isL ? n.returnLength : 0;
  const rD = isL ? n.returnDepth : 0;

  if (isL) {
    if (rL <= D) {
      fail(r, `Chiều dài hồi (${rL} cm) phải lớn hơn chiều sâu cánh chính (${D} cm).`);
      return;
    }
    if (rD <= 0) {
      fail(r, 'Chiều sâu cánh hồi phải lớn hơn 0.');
      return;
    }
  }

  const returnNetLen = isL ? rL - D : 0;
  const primaryArea = L * D;
  const returnArea = isL ? returnNetLen * rD : 0;
  const grossArea = primaryArea + returnArea;

  let totalOpeningArea = 0;
  for (let i = 0; i < d.openings.length; i++) {
    const op = d.openings[i];
    const ox = op.x ?? 0;
    const oy = op.y ?? 0;
    const ow = op.width ?? 0;
    const oh = op.height ?? 0;

    if (ow <= 0 || oh <= 0) {
      fail(r, `Lỗ khoét ${op.name} có kích thước không hợp lệ.`);
      return;
    }

    const wingW = op.wing === 'return' && isL ? returnNetLen : L;
    const wingH = op.wing === 'return' && isL ? rD : D;

    if (ox <= 0 || oy <= 0 || ox + ow >= wingW || oy + oh >= wingH) {
      fail(r, `Lỗ khoét ${op.name} phải nằm lọt lòng trong cánh bàn, cách mép tối thiểu.`);
      return;
    }

    totalOpeningArea += ow * oh;

    for (let j = i + 1; j < d.openings.length; j++) {
      const op2 = d.openings[j];
      if (op2.wing === op.wing) {
        const o2x = op2.x ?? 0, o2y = op2.y ?? 0, o2w = op2.width ?? 0, o2h = op2.height ?? 0;
        const overlapX = Math.max(0, Math.min(ox + ow, o2x + o2w) - Math.max(ox, o2x));
        const overlapY = Math.max(0, Math.min(oy + oh, o2y + o2h) - Math.max(oy, o2y));
        if (overlapX > 0 && overlapY > 0) {
          fail(r, `Các lỗ khoét (${op.name} và ${op2.name}) bị đè lên nhau.`);
          return;
        }
      }
    }
  }

  const netArea = grossArea - totalOpeningArea;
  r.metrics = {
    grossAreaCm2: grossArea,
    netAreaCm2: netArea,
    primaryLength: L,
    primaryDepth: D,
    ...(isL ? { returnLength: rL, returnDepth: rD, returnNetLength: returnNetLen } : {}),
  };

  const polygons = [];
  polygons.push(polygon('primary-wing', `Cánh chính: ${L} × ${D} cm`, rect(0, 0, L, D), 'surface'));

  if (isL) {
    polygons.push(polygon('return-wing', `Cánh hồi: ${returnNetLen} × ${rD} cm`, rect(0, D, rD, returnNetLen), 'surface'));
  }

  for (const op of d.openings) {
    const ox = op.x ?? 0;
    const oy = op.y ?? 0;
    const ow = op.width ?? 0;
    const oh = op.height ?? 0;
    const posX = op.wing === 'return' ? 0 + ox : ox;
    const posY = op.wing === 'return' ? D + oy : oy;
    polygons.push(polygon(`opening-${op.id}`, `Lỗ khoét ${op.name}: ${ow} × ${oh} cm`, rect(posX, posY, ow, oh), 'opening'));
  }

  const planView = view('plan', 'Mặt bằng bếp và vị trí lỗ khoét', 'plan', polygons, [
    `Cánh chính ${L} × ${D} cm${isL ? `, cánh hồi dài phủ bì ${rL} cm (ghép đối đầu).` : '.'}`,
    d.openings.length ? `Gồm ${d.openings.length} lỗ khoét thiết bị.` : 'Chưa có lỗ khoét thiết bị.',
  ]);
  dimension(planView, 0, 0, L, 0, `Dài chính ${L} cm`);
  dimension(planView, 0, 0, 0, D, `Sâu chính ${D} cm`);
  if (isL) {
    dimension(planView, 0, D, 0, returnNetLen, `Hồi nối ${returnNetLen} cm`);
  }

  r.views = [planView];
  r.fabricationReady = true;

  const primaryInstructions = [
    `Cắt tấm đá cánh chính: ${L} × ${D} cm.`,
    ...d.openings.filter(o => o.wing === 'primary').map(o => `Khoét ${o.name} (${o.width} × ${o.height} cm) tại tọa độ x=${o.x} cm, y=${o.y} cm. Khoan mồi 4 góc trước khi cắt.`),
  ];
  r.preliminaryPieces = [
    piece(d, 'primary', 'Mặt bàn cánh chính', L, D, primaryInstructions),
  ];

  if (isL) {
    const returnInstructions = [
      `Cắt tấm đá cánh hồi: ${returnNetLen} × ${rD} cm (chiều dài ngoài ${rL} cm giáp mộng cánh chính).`,
      ...d.openings.filter(o => o.wing === 'return').map(o => `Khoét ${o.name} (${o.width} × ${o.height} cm) tại tọa độ x=${o.x} cm, y=${o.y} cm.`),
    ];
    r.preliminaryPieces.push(
      piece(d, 'return', 'Mặt bàn cánh hồi', returnNetLen, rD, returnInstructions)
    );
  }

  r.scopeNote = 'Mặt bếp phẳng và vị trí khoét lỗ thiết bị; ghép đối đầu phẳng không gồm yếm vát mòi 45°.';
}
