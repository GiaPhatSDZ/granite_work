// src/components/cad/Landing3DViewer.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';

interface Landing3DViewerProps {
  stepMode: 1 | 2 | 3; // 1 = 1 Bậc phẳng, 2 = 2 Bậc tam giác, 3 = 3 Bậc tam giác
  landingWidthCm?: number;
  borderWidthCm?: number;
  riserHeightCm?: number;
}

export const Landing3DViewer: React.FC<Landing3DViewerProps> = ({
  stepMode,
  landingWidthCm = 90,
  borderWidthCm = 18,
  riserHeightCm = 16,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stairGroupRef = useRef<THREE.Group | null>(null);

  // Trạng thái tương tác xoay 3D
  const [liftPct, setLiftPct] = useState<number>(0);
  const [pitchDeg, setPitchDeg] = useState<number>(45); // 45° = 3D; 88° = Nhìn thẳng từ đỉnh
  const [yawDeg, setYawDeg] = useState<number>(-35);

  const isDraggingRef = useRef<boolean>(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Hàm render on-demand (chỉ vẽ khi có thay đổi, không chạy rAF liên tục để tiết kiệm pin)
  const renderScene = useCallback(() => {
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  }, []);

  // Cập nhật vị trí camera dựa trên pitch & yaw
  const updateCamera = useCallback(() => {
    if (!cameraRef.current) return;
    const distance = 160;
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const yawRad = (yawDeg * Math.PI) / 180;

    const x = distance * Math.cos(pitchRad) * Math.sin(yawRad);
    const y = distance * Math.sin(pitchRad);
    const z = distance * Math.cos(pitchRad) * Math.cos(yawRad);

    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(0, stepMode > 1 ? riserHeightCm / 2 : 0, 0);
    renderScene();
  }, [pitchDeg, yawDeg, stepMode, riserHeightCm, renderScene]);

  // Dựng hình học bậc cầu thang
  const buildStairGeometry = useCallback(() => {
    if (!sceneRef.current) return;

    if (stairGroupRef.current) {
      sceneRef.current.remove(stairGroupRef.current);
      // Giải phóng bộ nhớ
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

    const W = landingWidthCm / 2; // Tọa độ từ -W đến +W
    const V = borderWidthCm;
    const C = W - V; // Tọa độ nhân trong: từ -C đến +C
    const stoneThick = 2.0; // Độ dày đá mặt 2cm
    const liftOffset = (liftPct / 100) * (riserHeightCm * 1.5 + 10);
    const ov = 2.0; // Độ lơi mũi và gối cổ

    // Vật liệu đá
    const matCream = new THREE.MeshStandardMaterial({
      color: 0xe6d5b8,
      roughness: 0.35,
      metalness: 0.1,
    });
    const matBlack = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.25,
      metalness: 0.2,
    });
    const matOverlapOrange = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.1,
    });

    if (stepMode === 1) {
      // ================= 1 BẬC PHẲNG =================
      // Khung viền kem
      const borderShape = new THREE.Shape();
      borderShape.moveTo(-W, -W);
      borderShape.lineTo(W, -W);
      borderShape.lineTo(W, W);
      borderShape.lineTo(-W, W);
      borderShape.closePath();

      const hole = new THREE.Path();
      hole.moveTo(-C, -C);
      hole.lineTo(C, -C);
      hole.lineTo(C, C);
      hole.lineTo(-C, C);
      hole.closePath();
      borderShape.holes.push(hole);

      const borderGeo = new THREE.ExtrudeGeometry(borderShape, { depth: stoneThick, bevelEnabled: false });
      borderGeo.rotateX(-Math.PI / 2);
      const borderMesh = new THREE.Mesh(borderGeo, matCream);
      group.add(borderMesh);

      // Tấm nhân đen giữa
      const coreShape = new THREE.Shape();
      coreShape.moveTo(-C, -C);
      coreShape.lineTo(C, -C);
      coreShape.lineTo(C, C);
      coreShape.lineTo(-C, C);
      coreShape.closePath();

      const coreGeo = new THREE.ExtrudeGeometry(coreShape, { depth: stoneThick, bevelEnabled: false });
      coreGeo.rotateX(-Math.PI / 2);
      const coreMesh = new THREE.Mesh(coreGeo, matBlack);
      coreMesh.position.y = 0.05; // Cao hơn xíu tránh z-fighting
      group.add(coreMesh);
    } else if (stepMode === 2) {
      // ================= MÂM 2 BẬC TAM GIÁC (Có Nhân Vuông Vắt Qua Cổ Chéo) =================
      // BẬC DƯỚI (Y = 0)
      // Nửa viền kem dưới
      const btmBorder = new THREE.Shape();
      btmBorder.moveTo(-W, -W);
      btmBorder.lineTo(-W, W);
      btmBorder.lineTo(W + ov, W - ov);
      btmBorder.lineTo(-W + ov, -W - ov);
      btmBorder.closePath();

      const btmGeo = new THREE.ExtrudeGeometry(btmBorder, { depth: stoneThick, bevelEnabled: false });
      btmGeo.rotateX(-Math.PI / 2);
      const btmMesh = new THREE.Mesh(btmGeo, matCream);
      group.add(btmMesh);

      // Nhân đen bậc dưới
      const btmCore = new THREE.Shape();
      btmCore.moveTo(-C, -C);
      btmCore.lineTo(-C, C);
      btmCore.lineTo(C + ov, C - ov);
      btmCore.lineTo(-C + ov, -C - ov);
      btmCore.closePath();

      const btmCoreGeo = new THREE.ExtrudeGeometry(btmCore, { depth: stoneThick, bevelEnabled: false });
      btmCoreGeo.rotateX(-Math.PI / 2);
      const btmCoreMesh = new THREE.Mesh(btmCoreGeo, matBlack);
      btmCoreMesh.position.y = 0.05;
      group.add(btmCoreMesh);

      // Dải gối cổ màu cam nổi bật khi nhấc bậc
      if (liftPct > 0) {
        const overlapShape = new THREE.Shape();
        overlapShape.moveTo(-W, -W);
        overlapShape.lineTo(W, W);
        overlapShape.lineTo(W + ov, W - ov);
        overlapShape.lineTo(-W + ov, -W - ov);
        overlapShape.closePath();

        const ovGeo = new THREE.ExtrudeGeometry(overlapShape, { depth: stoneThick + 0.1, bevelEnabled: false });
        ovGeo.rotateX(-Math.PI / 2);
        const ovMesh = new THREE.Mesh(ovGeo, matOverlapOrange);
        ovMesh.position.y = 0.1;
        group.add(ovMesh);
      }

      // CỔ BẬC CHÉO 3 KHÚC (Kem - Đen - Kem)
      const riserY0 = 0;
      const riserY1 = riserHeightCm + liftOffset * 0.5;

      // Khúc kem 1
      const rk1Shape = new THREE.Shape();
      rk1Shape.moveTo(-W, riserY0);
      rk1Shape.lineTo(-C, riserY0);
      rk1Shape.lineTo(-C, riserY1);
      rk1Shape.lineTo(-W, riserY1);
      rk1Shape.closePath();
      const rk1Geo = new THREE.ExtrudeGeometry(rk1Shape, { depth: stoneThick, bevelEnabled: false });
      const rk1Mesh = new THREE.Mesh(rk1Geo, matCream);
      rk1Mesh.rotation.y = Math.PI / 4;
      group.add(rk1Mesh);

      // Khúc đen giữa
      const rk2Shape = new THREE.Shape();
      rk2Shape.moveTo(-C, riserY0);
      rk2Shape.lineTo(C, riserY0);
      rk2Shape.lineTo(C, riserY1);
      rk2Shape.lineTo(-C, riserY1);
      rk2Shape.closePath();
      const rk2Geo = new THREE.ExtrudeGeometry(rk2Shape, { depth: stoneThick, bevelEnabled: false });
      const rk2Mesh = new THREE.Mesh(rk2Geo, matBlack);
      rk2Mesh.rotation.y = Math.PI / 4;
      group.add(rk2Mesh);

      // Khúc kem 2
      const rk3Shape = new THREE.Shape();
      rk3Shape.moveTo(C, riserY0);
      rk3Shape.lineTo(W, riserY0);
      rk3Shape.lineTo(W, riserY1);
      rk3Shape.lineTo(C, riserY1);
      rk3Shape.closePath();
      const rk3Geo = new THREE.ExtrudeGeometry(rk3Shape, { depth: stoneThick, bevelEnabled: false });
      const rk3Mesh = new THREE.Mesh(rk3Geo, matCream);
      rk3Mesh.rotation.y = Math.PI / 4;
      group.add(rk3Mesh);

      // BẬC TRÊN (Y = riserHeightCm + liftOffset)
      const topY = riserHeightCm + liftOffset;

      const topBorder = new THREE.Shape();
      topBorder.moveTo(-W - ov, -W + ov);
      topBorder.lineTo(W, -W);
      topBorder.lineTo(W, W);
      topBorder.lineTo(W - ov, W + ov);
      topBorder.closePath();

      const topGeo = new THREE.ExtrudeGeometry(topBorder, { depth: stoneThick, bevelEnabled: false });
      topGeo.rotateX(-Math.PI / 2);
      const topMesh = new THREE.Mesh(topGeo, matCream);
      topMesh.position.y = topY;
      group.add(topMesh);

      // Nhân đen bậc trên
      const topCore = new THREE.Shape();
      topCore.moveTo(-C - ov, -C + ov);
      topCore.lineTo(C, -C);
      topCore.lineTo(C, C);
      topCore.lineTo(C - ov, C + ov);
      topCore.closePath();

      const topCoreGeo = new THREE.ExtrudeGeometry(topCore, { depth: stoneThick, bevelEnabled: false });
      topCoreGeo.rotateX(-Math.PI / 2);
      const topCoreMesh = new THREE.Mesh(topCoreGeo, matBlack);
      topCoreMesh.position.y = topY + 0.05;
      group.add(topCoreMesh);
    } else {
      // ================= MÂM 3 BẬC TAM GIÁC / MÂM XÉO =================
      const a = W * 0.16; // Phân giác góc 30°
      const h1 = 0;
      const h2 = riserHeightCm * 0.7 + liftOffset * 0.5;
      const h3 = riserHeightCm * 1.4 + liftOffset;

      // Bậc 1
      const s1 = new THREE.Shape();
      s1.moveTo(W, W);
      s1.lineTo(-W, W);
      s1.lineTo(-W, a);
      s1.closePath();
      const g1 = new THREE.ExtrudeGeometry(s1, { depth: stoneThick, bevelEnabled: false });
      g1.rotateX(-Math.PI / 2);
      const m1 = new THREE.Mesh(g1, matCream);
      m1.position.y = h1;
      group.add(m1);

      // Bậc 2 (ngũ giác giữa)
      const s2 = new THREE.Shape();
      s2.moveTo(W, W);
      s2.lineTo(-W, a);
      s2.lineTo(-W, -W);
      s2.lineTo(a, -W);
      s2.closePath();
      const g2 = new THREE.ExtrudeGeometry(s2, { depth: stoneThick, bevelEnabled: false });
      g2.rotateX(-Math.PI / 2);
      const m2 = new THREE.Mesh(g2, matCream);
      m2.position.y = h2;
      group.add(m2);

      // Bậc 3
      const s3 = new THREE.Shape();
      s3.moveTo(W, W);
      s3.lineTo(a, -W);
      s3.lineTo(W, -W);
      s3.closePath();
      const g3 = new THREE.ExtrudeGeometry(s3, { depth: stoneThick, bevelEnabled: false });
      g3.rotateX(-Math.PI / 2);
      const m3 = new THREE.Mesh(g3, matCream);
      m3.position.y = h3;
      group.add(m3);
    }

    sceneRef.current.add(group);
    renderScene();
  }, [stepMode, landingWidthCm, borderWidthCm, riserHeightCm, liftPct, renderScene]);

  // Khởi tạo Scene Three.js
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b14);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 1, 1000);
    cameraRef.current = camera;

    // Ánh sáng đổ bóng khối
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight1.position.set(80, 150, 100);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.35);
    dirLight2.position.set(-80, -50, -100);
    scene.add(dirLight2);

    // Lưới mặt bằng chuẩn
    const grid = new THREE.GridHelper(200, 20, 0x1e293b, 0x0f172a);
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
      const h = containerRef.current.clientHeight || 340;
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

  // Khi thông số thay đổi -> vẽ lại
  useEffect(() => {
    updateCamera();
    buildStairGeometry();
  }, [updateCamera, buildStairGeometry]);

  // Xử lý chạm vuốt cảm ứng xoay 3D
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
          <span>Góc nghiêng: {Math.round(pitchDeg)}°</span>
        </div>

        <div className="absolute top-2 right-2 z-10 flex gap-1">
          <button
            onClick={() => {
              setPitchDeg(88);
              setYawDeg(0);
            }}
            className="px-2 py-1 bg-sky-950 hover:bg-sky-800 border border-sky-500/50 text-sky-200 rounded text-xs font-bold transition shadow"
            title="Khóa góc nhìn vuông góc từ đỉnh"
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
          <span>Góc nhìn mắt thợ:</span>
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
