// src/components/cad/Landing3DViewer.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';

export interface Landing3DViewerProps {
  stepMode: 1 | 2 | 3;           // 1 = 1 Bậc phẳng, 2 = 2 Bậc tam giác, 3 = 3 Bậc tam giác
  landingLengthCm?: number;      // Chiều dài L (cm)
  landingWidthCm?: number;       // Chiều rộng W (cm)
  borderWidthCm?: number;        // Chiều rộng viền kem V (cm)
  riserHeightCm?: number;        // Chiều cao cổ bậc (cm)
  nosingCm?: number;             // Độ lơi mũi (cm, mặc định 2.0)
  overlapCm?: number;            // Độ gối cổ (cm, mặc định 2.0)
}

export const Landing3DViewer: React.FC<Landing3DViewerProps> = ({
  stepMode,
  landingLengthCm,
  landingWidthCm = 90,
  borderWidthCm = 18,
  riserHeightCm = 16,
  nosingCm = 2.0,
  overlapCm = 2.0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stairGroupRef = useRef<THREE.Group | null>(null);

  // Chuẩn hóa kích thước hình chữ nhật L x W
  const L = landingLengthCm ?? landingWidthCm ?? 90;
  const W = landingWidthCm ?? 90;
  const V = Math.min(borderWidthCm, Math.min(L, W) / 2 - 2);

  // Trạng thái tương tác xoay 3D & nhấc bậc
  const [liftPct, setLiftPct] = useState<number>(0);
  const [pitchDeg, setPitchDeg] = useState<number>(45); // 45° = 3D; 88° = Nhìn thẳng từ đỉnh
  const [yawDeg, setYawDeg] = useState<number>(-35);

  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // On-demand render: chỉ gọi render khi có thay đổi tham số hoặc sự kiện chuột/cảm ứng
  const renderScene = useCallback(() => {
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  }, []);

  // Cập nhật vị trí camera dựa trên góc pitch & yaw
  const updateCamera = useCallback(() => {
    if (!cameraRef.current) return;
    const maxDim = Math.max(L, W, 100);
    const distance = maxDim * 1.6;
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const yawRad = (yawDeg * Math.PI) / 180;

    const x = distance * Math.cos(pitchRad) * Math.sin(yawRad);
    const y = distance * Math.sin(pitchRad);
    const z = distance * Math.cos(pitchRad) * Math.cos(yawRad);

    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(0, stepMode > 1 ? riserHeightCm / 2 : 0, 0);
    renderScene();
  }, [pitchDeg, yawDeg, stepMode, riserHeightCm, L, W, renderScene]);

  // Dựng hình học 3D chuẩn xác 100% hình học thực tế
  const buildStairGeometry = useCallback(() => {
    if (!sceneRef.current) return;

    if (stairGroupRef.current) {
      sceneRef.current.remove(stairGroupRef.current);
      stairGroupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }

    const group = new THREE.Group();
    stairGroupRef.current = group;

    const stoneThick = 2.0; // Độ dày đá mặt 2.0cm
    const liftOffset = (liftPct / 100) * (riserHeightCm * 1.5 + 12);

    // Vật liệu đá
    const matCream = new THREE.MeshStandardMaterial({
      color: 0xe8dcbe,
      roughness: 0.35,
      metalness: 0.08,
    });
    const matBlack = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.22,
      metalness: 0.15,
    });
    const matOverlapOrange = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.1,
    });
    const matRiserBlack = new THREE.MeshStandardMaterial({
      color: 0x1e1e24,
      roughness: 0.3,
    });
    const matRiserCream = new THREE.MeshStandardMaterial({
      color: 0xd9cca9,
      roughness: 0.4,
    });

    // Helper chuyển đổi tọa độ từ [0, L] x [0, W] sang hệ tâm (0, 0)
    const toCenter = (x: number, y: number): [number, number] => [x - L / 2, y - W / 2];

    // Helper tạo Extruded Mesh nằm ngang trên mặt sàn X-Z
    const createHorizontalMesh = (
      shape: THREE.Shape,
      material: THREE.Material,
      yElevation: number
    ): THREE.Mesh => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: stoneThick, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.y = yElevation;
      return mesh;
    };

    if (stepMode === 1) {
      // ======================================================================
      // 1 BẬC PHẲNG: Viền Kem bao quanh + Nhân Đen ở giữa
      // ======================================================================
      const [c0x, c0y] = toCenter(0, 0);
      const [cLx, c0y2] = toCenter(L, 0);
      const [cLx2, cWy] = toCenter(L, W);
      const [c0x2, cWy2] = toCenter(0, W);

      const [i0x, i0y] = toCenter(V, V);
      const [iLx, i0y2] = toCenter(L - V, V);
      const [iLx2, iWy] = toCenter(L - V, W - V);
      const [i0x2, iWy2] = toCenter(V, W - V);

      // Khung viền kem có lỗ khoét ở giữa
      const borderShape = new THREE.Shape();
      borderShape.moveTo(c0x, c0y);
      borderShape.lineTo(cLx, c0y2);
      borderShape.lineTo(cLx2, cWy);
      borderShape.lineTo(c0x2, cWy2);
      borderShape.closePath();

      const hole = new THREE.Path();
      hole.moveTo(i0x, i0y);
      hole.lineTo(iLx, i0y2);
      hole.lineTo(iLx2, iWy);
      hole.lineTo(i0x2, iWy2);
      hole.closePath();
      borderShape.holes.push(hole);

      group.add(createHorizontalMesh(borderShape, matCream, 0));

      // Tấm nhân đen giữa
      const coreShape = new THREE.Shape();
      coreShape.moveTo(i0x, i0y);
      coreShape.lineTo(iLx, i0y2);
      coreShape.lineTo(iLx2, iWy);
      coreShape.lineTo(i0x2, iWy2);
      coreShape.closePath();

      group.add(createHorizontalMesh(coreShape, matBlack, 0.05));
    } else if (stepMode === 2) {
      // ======================================================================
      // MÂM 2 BẬC TAM GIÁC: Đường chéo (0,0) -> (L, W)
      // Tọa độ giao điểm chuẩn xác với nhân: (x1, y1) & (x2, y2)
      // ======================================================================
      const k = W / L;
      const x1 = V / k;
      const y1 = V;
      const x2 = L - V / k;
      const y2 = W - V;

      const diagLen = Math.sqrt(L * L + W * W);
      // Vectơ pháp tuyến đơn vị hướng sang nửa bậc trên
      const nx = -W / diagLen;
      const ny = L / diagLen;

      // Độ dãn phôi bậc trên: nosing + overlap
      const totalShift = nosingCm + overlapCm;
      const shiftX = nx * totalShift;
      const shiftY = ny * totalShift;

      // --- BẬC DƯỚI (Cao độ Y = 0) ---
      // Viền kem bậc dưới: (0,0) -> (L,0) -> (L,W) -> (x2, y2) -> (L-V, y2) -> (L-V, V) -> (x1, y1) -> (0,0)
      const btmBorderShape = new THREE.Shape();
      const [p0x, p0y] = toCenter(0, 0);
      const [pLx, p0y_] = toCenter(L, 0);
      const [pLx_, pWy] = toCenter(L, W);
      const [px2, py2] = toCenter(x2, y2);
      const [pcRx, pcRy] = toCenter(L - V, y2);
      const [pcBRx, pcBRy] = toCenter(L - V, V);
      const [px1, py1] = toCenter(x1, y1);

      btmBorderShape.moveTo(p0x, p0y);
      btmBorderShape.lineTo(pLx, p0y_);
      btmBorderShape.lineTo(pLx_, pWy);
      btmBorderShape.lineTo(px2, py2);
      btmBorderShape.lineTo(pcRx, pcRy);
      btmBorderShape.lineTo(pcBRx, pcBRy);
      btmBorderShape.lineTo(px1, py1);
      btmBorderShape.closePath();

      group.add(createHorizontalMesh(btmBorderShape, matCream, 0));

      // Nửa nhân đen bậc dưới: (x1, y1) -> (L-V, V) -> (L-V, W-V) -> (x2, y2) -> (x1, y1)
      const btmCoreShape = new THREE.Shape();
      btmCoreShape.moveTo(px1, py1);
      btmCoreShape.lineTo(pcBRx, pcBRy);
      btmCoreShape.lineTo(pcRx, pcRy);
      btmCoreShape.lineTo(px2, py2);
      btmCoreShape.closePath();

      group.add(createHorizontalMesh(btmCoreShape, matBlack, 0.05));

      // Dải gối cổ màu cam của bậc dưới (chui dưới gầm cổ bậc trên)
      // Rộng đúng bằng overlapCm dọc theo đường chéo
      if (liftPct > 0) {
        const ovShape = new THREE.Shape();
        const [ov0x, ov0y] = toCenter(0, 0);
        const [ovLx, ovWy] = toCenter(L, W);
        const [ovLxn, ovWyn] = toCenter(L + nx * overlapCm, W + ny * overlapCm);
        const [ov0xn, ov0yn] = toCenter(nx * overlapCm, ny * overlapCm);

        ovShape.moveTo(ov0x, ov0y);
        ovShape.lineTo(ovLx, ovWy);
        ovShape.lineTo(ovLxn, ovWyn);
        ovShape.lineTo(ov0xn, ov0yn);
        ovShape.closePath();

        group.add(createHorizontalMesh(ovShape, matOverlapOrange, 0.1));
      }

      // --- CỔ BẬC CHÉO 3 KHÚC (Kem 1 - Đen Giữa - Kem 2) ---
      // CHỈ XUẤT HIỆN KHI liftPct > 0; khi liftPct === 0, hai bậc ghép phẳng 100% không chồi cổ bậc
      const liftFactor = liftPct / 100;
      if (liftPct > 0) {
        const riserH = liftFactor * riserHeightCm;
        const riserRulerAngle = Math.atan2(W, L); // Góc xoay đường chéo

        // 3 phân đoạn chiều dài dọc đường chéo:
        const dKem1 = Math.sqrt(x1 * x1 + y1 * y1);
        const dNhan = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
        const dKem2 = Math.sqrt((L - x2) * (L - x2) + (W - y2) * (W - y2));

        // Helper dựng khúc cổ bậc đứng nghiêng theo đường chéo
        const createRiserSegment = (
          startDist: number,
          segLen: number,
          mat: THREE.Material
        ) => {
          const segGeo = new THREE.BoxGeometry(segLen, riserH, 1.8);
          const segMesh = new THREE.Mesh(segGeo, mat);
          // Tọa độ tâm khúc đá dọc theo đường chéo
          const midDist = startDist + segLen / 2;
          const midX = (midDist / diagLen) * L - L / 2;
          const midZ = (midDist / diagLen) * W - W / 2;
          segMesh.position.set(midX, riserH / 2, midZ);
          segMesh.rotation.y = -riserRulerAngle;
          return segMesh;
        };

        group.add(createRiserSegment(0, dKem1, matRiserCream));
        group.add(createRiserSegment(dKem1, dNhan, matRiserBlack));
        group.add(createRiserSegment(dKem1 + dNhan, dKem2, matRiserCream));
      }

      // --- BẬC TRÊN (Khi liftPct === 0 thì nằm phẳng Y = 0 cùng bậc dưới) ---
      // Được tịnh tiến theo vectơ pháp tuyến (shiftX, shiftY) bù dãn phôi lơi mũi + gối cổ khi nhấc
      const topY = liftFactor * riserHeightCm + liftOffset;

      // Khi liftPct == 0, bậc trên đóng khít 100% với bậc dưới thành đúng hình chữ nhật phẳng
      const actualShiftX = liftFactor * shiftX;
      const actualShiftY = liftFactor * shiftY;

      // Viền kem bậc trên: (0,0) -> (0, W) -> (L, W) -> (x2, y2) -> (V, y2) -> (V, V) -> (x1, y1) -> (0,0)
      const topBorderShape = new THREE.Shape();
      const [tp0x, tp0y] = toCenter(0 + actualShiftX, 0 + actualShiftY);
      const [tp0W_x, tp0W_y] = toCenter(0, W);
      const [tpLW_x, tpLW_y] = toCenter(L, W);
      const [tpx2, tpy2] = toCenter(x2 + actualShiftX, y2 + actualShiftY);
      const [tpTLx, tpTLy] = toCenter(V, y2);
      const [tpBLx, tpBLy] = toCenter(V, y1);
      const [tpx1, tpy1] = toCenter(x1 + actualShiftX, y1 + actualShiftY);

      topBorderShape.moveTo(tp0x, tp0y);
      topBorderShape.lineTo(tp0W_x, tp0W_y);
      topBorderShape.lineTo(tpLW_x, tpLW_y);
      topBorderShape.lineTo(tpx2, tpy2);
      topBorderShape.lineTo(tpTLx, tpTLy);
      topBorderShape.lineTo(tpBLx, tpBLy);
      topBorderShape.lineTo(tpx1, tpy1);
      topBorderShape.closePath();

      group.add(createHorizontalMesh(topBorderShape, matCream, topY));

      // Nửa nhân đen bậc trên: (x1, y1) -> (V, y1) -> (V, y2) -> (x2, y2) -> (x1, y1)
      const topCoreShape = new THREE.Shape();
      topCoreShape.moveTo(tpx1, tpy1);
      topCoreShape.lineTo(tpBLx, tpBLy);
      topCoreShape.lineTo(tpTLx, tpTLy);
      topCoreShape.lineTo(tpx2, tpy2);
      topCoreShape.closePath();

      group.add(createHorizontalMesh(topCoreShape, matBlack, topY + 0.05));
    } else {
      // ======================================================================
      // MÂM 3 BẬC TAM GIÁC (3 BẬC HỘI TỤ TÂM VÀ GẮN NHÂN ĐEN)
      // Khi liftPct === 0: cả 3 bậc nằm trên cùng mặt phẳng Y = 0
      // Khi liftPct > 0: tách nâng dần cao độ
      // ======================================================================
      const liftFactor = liftPct / 100;
      const h1 = 0;
      const h2 = liftFactor * riserHeightCm * 0.6 + liftOffset * 0.5;
      const h3 = liftFactor * riserHeightCm * 1.2 + liftOffset;

      // 3 quạt góc chia đều từ đỉnh góc tường (L, W)
      const pCorner = toCenter(L, W);
      const pBottomRight = toCenter(L, 0);
      const pTopLeft = toCenter(0, W);
      const pOrigin = toCenter(0, 0);
      const pMidX = toCenter(L * 0.35, 0);
      const pMidY = toCenter(0, W * 0.35);

      // Bậc 1 (dưới)
      const s1 = new THREE.Shape();
      s1.moveTo(pCorner[0], pCorner[1]);
      s1.lineTo(pBottomRight[0], pBottomRight[1]);
      s1.lineTo(pMidX[0], pMidX[1]);
      s1.closePath();
      group.add(createHorizontalMesh(s1, matCream, h1));

      // Bậc 2 (giữa - mâm xéo)
      const s2 = new THREE.Shape();
      s2.moveTo(pCorner[0], pCorner[1]);
      s2.lineTo(pMidX[0], pMidX[1]);
      s2.lineTo(pOrigin[0], pOrigin[1]);
      s2.lineTo(pMidY[0], pMidY[1]);
      s2.closePath();
      group.add(createHorizontalMesh(s2, matCream, h2));

      // Bậc 3 (trên)
      const s3 = new THREE.Shape();
      s3.moveTo(pCorner[0], pCorner[1]);
      s3.lineTo(pMidY[0], pMidY[1]);
      s3.lineTo(pTopLeft[0], pTopLeft[1]);
      s3.closePath();
      group.add(createHorizontalMesh(s3, matCream, h3));

      // Nhân đen điểm nhấn ở tâm
      const [icx, icy] = toCenter(L / 2, W / 2);
      const diamondSide = Math.min(L, W) * 0.22;
      const centerDiamond = new THREE.Shape();
      centerDiamond.moveTo(icx, icy - diamondSide);
      centerDiamond.lineTo(icx + diamondSide, icy);
      centerDiamond.lineTo(icx, icy + diamondSide);
      centerDiamond.lineTo(icx - diamondSide, icy);
      centerDiamond.closePath();
      group.add(createHorizontalMesh(centerDiamond, matBlack, h2 + 0.05));
    }

    sceneRef.current.add(group);
    renderScene();
  }, [stepMode, L, W, V, riserHeightCm, nosingCm, overlapCm, liftPct, renderScene]);

  // Khởi tạo Canvas và Scene Three.js
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040812);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 1, 1200);
    cameraRef.current = camera;

    // Hệ thống chiếu sáng
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight1.position.set(100, 180, 120);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.4);
    dirLight2.position.set(-100, -60, -120);
    scene.add(dirLight2);

    // Lưới mặt bằng tham chiếu
    const gridDim = Math.max(L, W, 100) * 2;
    const grid = new THREE.GridHelper(gridDim, 20, 0x1e293b, 0x0f172a);
    grid.position.y = -0.5;
    scene.add(grid);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    containerRef.current.appendChild(renderer.domElement);

    updateCamera();
    buildStairGeometry();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight || 360;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
      renderScene();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current && rendererRef.current.domElement) {
        rendererRef.current.domElement.remove();
        rendererRef.current.dispose();
      }
    };
  }, []); // Run once on mount

  // Render on-demand khi có thay đổi thông số hoặc góc nhìn
  useEffect(() => {
    updateCamera();
    buildStairGeometry();
  }, [updateCamera, buildStairGeometry]);

  // Xử lý vuốt cảm ứng xoay 3D (chỉ render trong lúc kéo/di chuyển)
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    setYawDeg((prev) => (prev + dx * 0.4) % 360);
    setPitchDeg((prev) => Math.max(15, Math.min(88, prev + dy * 0.3)));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  return (
    <div className="flex flex-col bg-slate-900 border border-slate-700/60 rounded-xl overflow-hidden shadow-2xl">
      {/* Vùng Render 3D */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="w-full h-80 sm:h-96 relative cursor-grab active:cursor-grabbing touch-none select-none bg-slate-950"
      >
        <div className="absolute top-2 left-2 z-10 flex gap-1.5 bg-slate-900/80 backdrop-blur px-2.5 py-1.5 rounded-lg border border-slate-700/60 text-xs text-amber-400 font-semibold shadow">
          <span>👆 Vuốt để xoay</span>
          <span className="text-slate-500">|</span>
          <span>Khổ: {L} × {W} cm</span>
          <span className="text-slate-500">|</span>
          <span>Nghiêng: {Math.round(pitchDeg)}°</span>
        </div>

        <div className="absolute top-2 right-2 z-10 flex gap-1">
          <button
            onClick={() => {
              setPitchDeg(88);
              setYawDeg(0);
            }}
            className="px-2 py-1 bg-sky-950 hover:bg-sky-800 border border-sky-500/50 text-sky-200 rounded text-xs font-bold transition shadow"
            title="Khóa góc nhìn vuông góc từ đỉnh (Mặt bằng 2D)"
          >
            Nhìn Đỉnh 88° (2D)
          </button>
          <button
            onClick={() => {
              setPitchDeg(45);
              setYawDeg(-35);
            }}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 rounded text-xs font-bold transition shadow"
          >
            Góc Xéo 3D
          </button>
        </div>
      </div>

      {/* Thanh Điều Khiển Tương Tác: Tách Nhấc Bậc & Góc Nhìn */}
      <div className="p-3 bg-slate-900/90 border-t border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-amber-400 flex items-center gap-1">
            🚀 Tách Nhấc Bậc (Xem Gối Cổ & Lơi Mũi):
          </span>
          <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
            {liftPct === 0 ? 'Đóng khít 0%' : `Nhấc cao +${liftPct}%`}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="2"
          value={liftPct}
          onChange={(e) => setLiftPct(Number(e.target.value))}
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
        />

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span className="text-slate-400">
            {liftPct === 0
              ? '✓ Hai nửa nhân đen khít 100% hình vuông/chữ nhật phẳng'
              : '⚡ Lộ gối cổ màu cam & cổ bậc chéo 3 khúc dưới gầm'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setLiftPct(liftPct === 0 ? 60 : 0)}
              className="text-xs px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded hover:bg-amber-500/30 font-medium"
            >
              {liftPct === 0 ? 'Mở tách gối cổ' : 'Đóng khít lại'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
