// src/components/cad/SlabCalibratorModal.tsx
import React, { useState, useRef, useEffect } from 'react';
import type { Point2D, SlabSpec } from '../../types/stone';
import { homographyDestToSource, mapH, sampleBilinearRGBA, isConvexQuad } from '../../engine/math/homographyCalibration';
import { X, Check, RotateCcw, Camera, Sparkles } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaveCalibratedSlab: (slab: SlabSpec) => void;
}

export const SlabCalibratorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSaveCalibratedSlab,
}) => {
  const [points, setPoints] = useState<Point2D[]>([]);
  const [slabLength, setSlabLength] = useState<number>(280);
  const [slabWidth, setSlabWidth] = useState<number>(80);
  const [statusMsg, setStatusMsg] = useState<string>('Bấm vào 4 góc A ➔ B ➔ C ➔ D của tấm đá');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [rectifiedDataUrl, setRectifiedDataUrl] = useState<string | null>(null);

  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPoints([]);
      setRectifiedDataUrl(null);
      return;
    }

    // Load ảnh mẫu tham chiếu mặc định từ public/textures/slab-reference.jpg
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/textures/slab-reference.jpg';
    img.onload = () => {
      sourceImgRef.current = img;
      redrawRawCanvas(img, []);
    };
  }, [isOpen]);

  const redrawRawCanvas = (img: HTMLImageElement, currentPoints: Point2D[]) => {
    const canvas = rawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Giữ kích thước hiển thị cân đối
    const maxW = 560;
    const aspect = img.naturalHeight / (img.naturalWidth || 1);
    canvas.width = maxW;
    canvas.height = Math.round(maxW * aspect);

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Vẽ đa giác nối các điểm A, B, C, D
    if (currentPoints.length > 0) {
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      currentPoints.forEach((p, idx) => {
        const x = (p.x / img.naturalWidth) * canvas.width;
        const y = (p.y / img.naturalHeight) * canvas.height;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      if (currentPoints.length === 4) {
        ctx.closePath();
      }
      ctx.stroke();

      // Vẽ vòng tròn và nhãn A, B, C, D
      const labels = ['A', 'B', 'C', 'D'];
      currentPoints.forEach((p, idx) => {
        const x = (p.x / img.naturalWidth) * canvas.width;
        const y = (p.y / img.naturalHeight) * canvas.height;

        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels[idx], x, y);
      });
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = rawCanvasRef.current;
    const img = sourceImgRef.current;
    if (!canvas || !img || points.length >= 4) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * img.naturalWidth;
    const clickY = ((e.clientY - rect.top) / rect.height) * img.naturalHeight;

    const nextPoints = [...points, { x: clickX, y: clickY }];
    setPoints(nextPoints);
    redrawRawCanvas(img, nextPoints);

    const labels = ['B', 'C', 'D'];
    if (nextPoints.length < 4) {
      setStatusMsg(`Đã chọn góc ${['A', 'B', 'C'][nextPoints.length - 1]}. Tiếp tục chọn góc ${labels[nextPoints.length - 1]}...`);
    } else {
      setStatusMsg('Đã chọn đủ 4 góc A-B-C-D! Bấm "Nắn Phẳng Tấm Đá"');
    }
  };

  const handleResetPoints = () => {
    setPoints([]);
    setRectifiedDataUrl(null);
    setStatusMsg('Bấm vào 4 góc A ➔ B ➔ C ➔ D của tấm đá');
    if (sourceImgRef.current) {
      redrawRawCanvas(sourceImgRef.current, []);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        sourceImgRef.current = img;
        setPoints([]);
        setRectifiedDataUrl(null);
        redrawRawCanvas(img, []);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRectify = () => {
    const img = sourceImgRef.current;
    if (!img || points.length !== 4) return;

    if (!isConvexQuad(points)) {
      alert('4 điểm chọn phải đi theo chu vi tấm đá (không cắt chéo nhau)!');
      return;
    }

    setIsProcessing(true);
    setTimeout(() => {
      try {
        // Tạo canvas off-screen để lấy pixel nguồn
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.naturalWidth;
        srcCanvas.height = img.naturalHeight;
        const srcCtx = srcCanvas.getContext('2d');
        if (!srcCtx) throw new Error('Không tạo được context 2D');
        srcCtx.drawImage(img, 0, 0);
        const srcData = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);

        // Kích thước ảnh nắn phẳng theo tỉ lệ dài x rộng thực tế
        const outW = 800;
        const outH = Math.max(100, Math.round((outW * slabWidth) / slabLength));

        const destCorners: Point2D[] = [
          { x: 0, y: 0 },
          { x: outW - 1, y: 0 },
          { x: outW - 1, y: outH - 1 },
          { x: 0, y: outH - 1 },
        ];

        const H = homographyDestToSource(destCorners, points);

        // Tạo canvas đích
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) throw new Error('Không tạo được output canvas');

        const outData = outCtx.createImageData(outW, outH);

        for (let y = 0; y < outH; y++) {
          for (let x = 0; x < outW; x++) {
            const [sx, sy] = mapH(H, x, y);
            const rgba = sampleBilinearRGBA(srcData.data, srcCanvas.width, srcCanvas.height, sx, sy);
            const idx = (y * outW + x) * 4;
            outData.data[idx] = rgba[0];
            outData.data[idx + 1] = rgba[1];
            outData.data[idx + 2] = rgba[2];
            outData.data[idx + 3] = rgba[3] || 255;
          }
        }

        outCtx.putImageData(outData, 0, 0);
        const dataUrl = outCanvas.toDataURL('image/jpeg', 0.9);
        setRectifiedDataUrl(dataUrl);
        setStatusMsg('Đã nắn phẳng thành công! Tấm đá số hóa 100% chuẩn tỷ lệ.');
      } catch (err: any) {
        alert('Lỗi nắn phẳng: ' + err.message);
      } finally {
        setIsProcessing(false);
      }
    }, 50);
  };

  const handleSave = () => {
    const calibratedSpec: SlabSpec = {
      id: `custom_slab_${Date.now()}`,
      name: `Tấm Đá Số Hóa (${slabLength} × ${slabWidth} cm)`,
      lengthCm: slabLength,
      widthCm: slabWidth,
      thicknessMm: 18,
      usableMarginCm: 1.0,
      bladeKerfMm: 2.5,
      veinDirection: 'random',
      photoUrl: rectifiedDataUrl || undefined,
    };
    onSaveCalibratedSlab(calibratedSpec);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">
              Số Hóa Tấm Đá Kho (Homography Perspective Calibration)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col gap-4 overflow-y-auto">
          {/* Hướng dẫn thao tác */}
          <div className="bg-amber-950/40 border border-amber-800/60 p-2.5 rounded-lg text-xs text-amber-300">
            {statusMsg}
          </div>

          {/* Canvas chọn 4 góc ảnh gốc */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400 font-medium">
                Ảnh Chụp Tấm Đá (Chấm 4 góc theo chiều kim đồng hồ):
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Chọn ảnh khác</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  onClick={handleResetPoints}
                  className="text-xs text-gray-400 hover:text-white flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Chấm lại</span>
                </button>
              </div>
            </div>

            <div className="relative bg-black rounded-lg overflow-hidden flex justify-center border border-gray-800">
              <canvas
                ref={rawCanvasRef}
                onClick={handleCanvasClick}
                className="max-w-full block cursor-crosshair"
              />
            </div>
          </div>

          {/* Nhập kích thước thực tế của tấm đá */}
          <div className="grid grid-cols-2 gap-3 bg-gray-950 p-3 rounded-lg border border-gray-800">
            <div>
              <label className="text-xs text-gray-400">Chiều dài thực tế (cm):</label>
              <input
                type="number"
                value={slabLength}
                onChange={e => setSlabLength(Number(e.target.value))}
                className="w-full mt-1 bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400">Chiều rộng thực tế (cm):</label>
              <input
                type="number"
                value={slabWidth}
                onChange={e => setSlabWidth(Number(e.target.value))}
                className="w-full mt-1 bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-white text-sm"
              />
            </div>
          </div>

          {/* Nút thực hiện nắn phẳng */}
          <button
            onClick={handleRectify}
            disabled={points.length !== 4 || isProcessing}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {isProcessing ? 'Đang nắn phẳng ảnh...' : 'Nắn Phẳng Tấm Đá (De-skew)'}
            </span>
          </button>

          {/* Kết quả sau khi nắn phẳng */}
          {rectifiedDataUrl && (
            <div className="flex flex-col gap-2 border-t border-gray-800 pt-3">
              <span className="text-xs text-emerald-400 font-bold">
                ✓ Kết Quả Tấm Đá Số Hóa (100% tỷ lệ hình chữ nhật):
              </span>
              <div className="bg-black p-2 rounded-lg border border-emerald-900/50 flex justify-center">
                <img
                  src={rectifiedDataUrl}
                  alt="Rectified Slab"
                  className="max-h-48 object-contain rounded"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 flex justify-end gap-2 bg-gray-950">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            disabled={!rectifiedDataUrl}
            className="px-5 py-2 text-sm bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-lg font-bold flex items-center gap-1.5 transition"
          >
            <Check className="w-4 h-4" />
            <span>Lưu Tấm Đá & Xếp Phôi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
