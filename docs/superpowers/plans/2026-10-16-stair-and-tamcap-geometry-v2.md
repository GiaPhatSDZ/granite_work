# Kế Hoạch Triển Khai: Chuẩn Hóa Hình Học Mặt Bậc Cầu Thang, Tam Cấp & Sao 3D (Thợ Đá CAD Pro v2.0)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Triển khai triệt để các quy tắc hình học nghề đá thực chiến: Chia mặt bậc Cầu thang và Tam cấp (Thẳng, Tròn, Lơi); Chiếu nghỉ hình chữ nhật $L \times W$ không bị lệch nhân; Cân cốt cầu thang khóa chiếu nghỉ khử bẫy hụt 4cm; Khôi phục trọn bộ 5 mẫu Sao 3D ráp mài; và Loại bỏ hoàn toàn cột tròn, chỉ giữ cột vuông.

**Architecture:** Nâng cấp nhân toán pure TypeScript (`stoneGeometry.ts`, `workshopAndElevation.ts`, `fieldModules.ts`), đồng bộ mô hình Three.js on-demand (`Landing3DViewer.tsx`) và Canvas 2D Retina (`StepByStepCanvas2D.tsx`), sắp xếp lại giao diện `src/App.tsx` thành 5 phân hệ chuyên sâu nghề đá.

**Tech Stack:** React 19, TypeScript 6, Vite 8, Tailwind CSS v4, Three.js, Dexie.js, Lucide Icons, VitePWA.

## Global Constraints
- Độ dày đá chuẩn mặc định: $2.0\text{ cm}$ (Granite / Nung kết).
- Lớp hồ dầu kết dính: $0.5\text{ cm} - 1.0\text{ cm}$ (Mặc định $0.8\text{ cm}$).
- Độ lơi mũi chuẩn: $2.0\text{ cm}$ (Cầu thang) / $2.0\text{ cm}$ (Tam cấp).
- Độ gối cổ chuẩn: $2.0\text{ cm}$ (Cầu thang) / $0.5\text{ cm}$ (Tam cấp).
- Tuyệt đối loại bỏ Cột tròn, chỉ làm Cột vuông/chữ nhật.
- Three.js viewer phải giữ nguyên cơ chế on-demand rendering (`frameloop="demand"`), không chạy requestAnimationFrame vô tận.
- Mọi bài toán đều xuất ra `StoneCutPiece` với kích thước xẻ phôi và tọa độ lấy dấu đo thước thực tế.
- Kiểm tra toàn diện sau mỗi Task: `npm run build` (`tsc -b && vite build`) phải đạt 0 lỗi.

---

### Task 1: Nâng Cấp Nhân Toán Hình Học `src/engine/math/stoneGeometry.ts`

**Files:**
- Modify: `D:\thoda-cad-pro\src\engine\math\stoneGeometry.ts`
- Modify: `D:\thoda-cad-pro\src\types\stone.ts`

**Interfaces:**
- Produces:
  - `calcLandingWithCore(params: { landingLengthCm: number, landingWidthCm: number, borderWidthCm: number, nosingCm: number, overlapCm: number, stepMode: 1 | 2 | 3 })`
  - `calcTamCapSteps(params: { rawRunCm: number, stepCount: number, mortarOffsetCm: number, nosingCm: number, overlapCm: number, lengthL3Cm: number, miterCorners: 0 | 1 | 2, shapeType?: 'straight' | 'flared', flareOffsetCm?: number })`

- [ ] **Step 1: Cập nhật Interface trong `src/types/stone.ts`**
  Thêm các trường `landingLengthCm`, `landingWidthCm` và hỗ trợ hình thái lơi tam cấp.

- [ ] **Step 2: Viết lại hàm `calcLandingWithCore` cho Chiếu nghỉ $L \times W$**
  Tính tọa độ giao cắt đường chéo:
  $$x_1 = V \cdot \frac{L}{W}, \quad y_1 = V \cdot \frac{W}{L}, \quad x_2 = L - V \cdot \frac{L}{W}, \quad y_2 = W - V \cdot \frac{W}{L}$$
  Tính bộ cổ bậc 3 khúc: Khúc 1 Kem $= \sqrt{x_1^2 + V^2}$, Khúc 2 Đen $= \sqrt{L^2 + W^2} - 2\sqrt{x_1^2 + V^2}$, Khúc 3 Kem $= \sqrt{x_1^2 + V^2}$.
  Vectơ pháp tuyến bù dãn nở bậc trên: $\vec{n} = \left(-\frac{W}{\sqrt{L^2+W^2}}, \frac{L}{\sqrt{L^2+W^2}}\right)$ với lơi mũi $+2\text{cm}$ và gối cổ $+2\text{cm}$.

- [ ] **Step 3: Cập nhật hàm `calcTamCapSteps` với Mốc Cốt 0.00 & Dạng Lơi Xòe Cánh Cung**
  Tính cốt hoàn thiện từng bậc từ Mốc 0.00. Với dạng lơi xòe (flared): tính chiều rộng đầu trong $L_3$, đầu xòe ngoài $L_3 + 2 \times \text{flareOffset}$, tính góc vát xòe và cữ kéo thước.

- [ ] **Step 4: Kiểm tra build TypeScript**
  Chạy: `npx tsc -b`
  Kỳ vọng: 0 lỗi.

- [ ] **Step 5: Commit**
  `git add src/types/stone.ts src/engine/math/stoneGeometry.ts`  
  `git commit -m "feat(math): update stoneGeometry for rectangular landing L*W and flared tam cap"`

---

### Task 2: Nhân Toán Cân Cốt Cầu Thang Khóa Chiếu Nghỉ & Tránh Bẫy Hụt 4cm

**Files:**
- Modify: `D:\thoda-cad-pro\src\engine\math\workshopAndElevation.ts`

**Interfaces:**
- Produces:
  - `calcStairElevationAndRiserSection(params: { totalFloorHeightCm: number, stepCount: number, treadThicknessCm: number, riserThicknessCm: number, riserInstallMethod: 'under_tread' | 'full_height' | 'rabbet_joint', stairWidthCm: number, landingRawElevationCm?: number, landingFinishThickCm?: number, existingRawStepHeights?: number[] })`
  - Output bao gồm: `riserCutHeightCm`, `idealRiseCm`, `landingFinishElevationCm`, `discrepancyCm`, `mortarCalibrationTable: Array<{ stepIndex: number, finishElevationCm: number, rawElevationCm: number, mortarThickCm: number, actionNote: string }>`, `laserBenchmarkLine100Cm: Array<{ stepIndex: number, dropFromLaserCm: number }>`.

- [ ] **Step 1: Bổ sung logic tính toán Cốt Chiếu Nghỉ thực tế**
  Tính:
  $$H_{\text{landing\_finish}} = H_{\text{landing\_rough}} + t_{\text{đá\_chiếu\_nghỉ}} + t_{\text{hồ\_chiếu\_nghỉ}}$$
  $$h_{\text{ideal}} = \frac{H_{\text{landing\_finish}}}{N_{\text{steps}} + 1}$$
  So sánh với cốt xây thô thực tế để phát hiện hụt/dương cốt (VD: hụt $4\text{ cm}$).

- [ ] **Step 2: Xây dựng Bảng Cân Vữa Lót Khô & Tia Laser `+1.00m`**
  Tính độ dày hồ từng bậc: $t_{\text{mortar\_i}} = (i \times h_{\text{ideal}}) - H_{\text{raw\_i}} - t_{\text{stone}}$.
  Gắn nhãn:
  - Nếu $t_{\text{mortar}} < 0.5\text{ cm}$: `⚠ Đục bớt bê tông (Dương cốt)`
  - Nếu $0.5 \le t_{\text{mortar}} \le 2.0\text{ cm}$: `✓ Hồ chuẩn (0.8 - 1.5 cm)`
  - Nếu $t_{\text{mortar}} > 2.0\text{ cm}$: `⚠ Chêm thêm vữa/gạch (Trũng cốt)`
  Bảng tia laser: Khoảng cách từ tia laser `+100cm` đo hạ xuống mặt bậc đá hoàn thiện $= 100 - (i \times h_{\text{ideal}})$.

- [ ] **Step 3: Thêm tùy chọn Ngàm Khóa Âm Dương (Rabbet Joint chuẩn xưởng)**
  Khi chọn `rabbet_joint`: Tấm mặt phay rãnh âm $5\text{mm}$, chiều cao cổ bậc cộng thêm $0.5\text{cm}$ để ngậm vào gầm mặt bậc trên.

- [ ] **Step 4: Kiểm tra build TypeScript**
  Chạy: `npx tsc -b`
  Kỳ vọng: 0 lỗi.

- [ ] **Step 5: Commit**
  `git add src/engine/math/workshopAndElevation.ts`  
  `git commit -m "feat(math): add landing elevation lock and laser benchmark calibration"`

---

### Task 3: Trọn Bộ Hoa Văn Sao 3D Ráp Mài & Cột Vuông

**Files:**
- Modify: `D:\thoda-cad-pro\src\engine\math\fieldModules.ts`

**Interfaces:**
- Produces:
  - `calc3DStarPatternAndJig(params: { starType: 'star_6' | 'star_4' | 'star_8' | 'star_3' | 'star_5', outerRadiusCm: number, stoneThicknessMm: number })`
  - `calcSquareColumnCover(params: { columnWidthCm: number, columnDepthCm: number, columnHeightCm: number, stoneThicknessMm: number, pinOffsetMm: number, grooveDepthMm: number })`

- [ ] **Step 1: Viết lại hàm tạo mẫu cho trọn bộ 5 Sao 3D**
  - **Sao 6 cánh 3D**: 6 viên thoi góc $60^\circ - 120^\circ$. Băng xẻ rộng $W = R \cdot \sin 60^\circ \approx 0.866 R$. Cữ mài $60^\circ$.
  - **Sao 4 cánh 3D**: 4 thoi $45^\circ - 135^\circ$ hoặc 8 tam giác phối màu la bàn. Cữ mài $45^\circ$.
  - **Sao 8 cánh 3D**: 8 thoi $45^\circ$ phối màu bát giác phong thủy.
  - **Sao 3 cánh 3D**: 3 thoi $120^\circ$ ghép hình khối hộp lập phương 3D cho cột hoặc nhân nhỏ.
  - **Sao 5 cánh 3D**: 5 cánh thoi $72^\circ$ / 10 tam giác mài vát sống lưng tạo gân 3D.
  Xuất danh sách phôi từng viên thoi với màu sắc (Sáng, Trung, Tối) và kích thước khoét âm tấm nền.

- [ ] **Step 2: Viết hàm Ốp Cột Vuông / Chữ Nhật & Móc Bass (Loại bỏ Cột tròn)**
  Tính 4 tấm đá ốp cột mòi $45^\circ$: 2 tấm mặt tiền rộng $W + 2 \times t_{\text{đá}}$, 2 tấm hông rộng $D$.
  Tính cữ soi rãnh móc bass inox $12\text{mm} / 18\text{mm}$ và độ nhô chốt ($K - d$).

- [ ] **Step 3: Kiểm tra build TypeScript**
  Chạy: `npx tsc -b`
  Kỳ vọng: 0 lỗi.

- [ ] **Step 4: Commit**
  `git add src/engine/math/fieldModules.ts`  
  `git commit -m "feat(math): add 5 star 3d patterns and square column cover, drop round column"`

---

### Task 4: Nâng Cấp Three.js 3D Viewer Chiếu Nghỉ Hình Chữ Nhật `Landing3DViewer.tsx`

**Files:**
- Modify: `D:\thoda-cad-pro\src\components\cad\Landing3DViewer.tsx`

**Interfaces:**
- Consumes: `landingLengthCm`, `landingWidthCm`, `borderWidthCm`, `nosingCm`, `overlapCm`, `stepMode`.
- Produces: Three.js 3D model khớp 100% hình học chữ nhật, không lệch nhân, lộ gối đỡ màu cam và cổ bậc chéo 3 khúc khi tách nhấc bậc.

- [ ] **Step 1: Cập nhật Props của `Landing3DViewer.tsx`**
  Thay thế `landingWidthCm` đơn lẻ thành `landingLengthCm` ($L$) và `landingWidthCm` ($W$).

- [ ] **Step 2: Dựng lại hình học ExtrudeGeometry cho Viền Kem & Nhân Đen**
  - Bậc dưới: Viền kem hình chữ L cắt chéo + Nửa nhân đen hình tam giác đúng tọa độ $(x_1, y_1)$ đến $(x_2, y_2)$.
  - Bậc trên: Viền kem đối diện + Nửa nhân đen đối diện được tịnh tiến theo $\vec{n}$ bù dãn phôi $+2\text{cm}$ lơi mũi $+2\text{cm}$ gối cổ.
  - Cổ bậc chéo 3 khúc: 2 khúc đầu Kem + 1 khúc giữa Đen đặt đúng dưới gầm mũi bậc trên.
  - Gối đỡ màu cam lộ ra dưới gầm bậc trên khi kéo thanh trượt "Tách Nhấc Bậc".

- [ ] **Step 3: Giữ vững On-Demand Rendering**
  Chỉ render cảnh khi có tương tác vuốt chuột/chạm cảm ứng hoặc kéo thanh trượt nhấc bậc.

- [ ] **Step 4: Kiểm tra build TypeScript**
  Chạy: `npx tsc -b`
  Kỳ vọng: 0 lỗi.

- [ ] **Step 5: Commit**
  `git add src/components/cad/Landing3DViewer.tsx`  
  `git commit -m "feat(3d): overhaul Landing3DViewer with rectangular L*W geometry and seamless core"`

---

### Task 5: Nâng Cấp 2D Canvas Engine `StepByStepCanvas2D.tsx`

**Files:**
- Modify: `D:\thoda-cad-pro\src\components\cad\StepByStepCanvas2D.tsx`

**Interfaces:**
- Produces: 6 chế độ hiển thị CAD 2D trực quan:
  1. `tam_cap_straight`: Mốc 0.00, cắt mòi $45^\circ$, giọt nước.
  2. `tam_cap_flared`: Tam cấp lơi cánh cung xòe 2 bên với mốc tim và cữ kéo thước.
  3. `tam_cap_circular`: Cung tròn compa, phân đoạn và độ vồng $h$.
  4. `landing_rect_with_core`: Chiếu nghỉ $L \times W$ chia 2 hoặc 3 bậc với số đo kéo thước từ góc tường.
  5. `stair_laser_elevation`: Mặt cắt cầu thang với tia laser `+100cm`, cữ hồ dầu từng bậc và mặt chiếu nghỉ.
  6. `star_3d_patterns`: Bố cục ghép 5 mẫu sao 3D với 3 dải màu sáng/trung/tối và cữ dưỡng mài.

- [ ] **Step 1: Viết hàm vẽ Tam Cấp Lơi Cánh Cung (`tam_cap_flared`)**
  Vẽ đường xòe nở rộng 2 bên, vạch mực khoảng giọt nước, đường nối cữ kéo thước.

- [ ] **Step 2: Viết hàm vẽ Chiếu Nghỉ Chữ Nhật $L \times W$ (`landing_rect_with_core`)**
  Vẽ khung $L \times W$, viền $V$, nhân $(L - 2V) \times (W - 2V)$, đường chéo cắt và các đường kích thước kéo thước $x_1, y_1$.

- [ ] **Step 3: Viết hàm vẽ Mặt Cắt Cầu Thang Khóa Chiếu Nghỉ & Tia Laser (`stair_laser_elevation`)**
  Vẽ các bậc với màu xanh lá cho đá, màu xám cho hồ dầu, màu đỏ cho tia laser `+1.00m`, ghi chú rõ ràng các bậc cần bù hồ hay đục bê tông.

- [ ] **Step 4: Viết hàm vẽ 5 Mẫu Sao 3D (`star_3d_patterns`)**
  Vẽ trực quan Sao 6 cánh, Sao 4 cánh, Sao 8 cánh, Sao 3 cánh, Sao 5 cánh với các viên thoi đổ bóng 3D.

- [ ] **Step 5: Kiểm tra build TypeScript**
  Chạy: `npx tsc -b`
  Kỳ vọng: 0 lỗi.

- [ ] **Step 6: Commit**
  `git add src/components/cad/StepByStepCanvas2D.tsx`  
  `git commit -m "feat(cad2d): add flared tam cap, rectangular landing, laser elevation, and 5 star 3d patterns"`

---

### Task 6: Tái Cấu Trúc Giao Diện 5 Phân Hệ Trọng Tâm `src/App.tsx` & Kiểm Thử Toàn Diện

**Files:**
- Modify: `D:\thoda-cad-pro\src\App.tsx`

**Interfaces:**
- Thu gọn thanh menu từ 10 tab rải rác thành **5 Phân Hệ Trọng Tâm**:
  1. Tab 0: **Tam Cấp (Thẳng 45° · Tròn Compa · Lơi Xòe)**
  2. Tab 1: **Cầu Thang & Chiếu Nghỉ (Khóa Cốt Tránh Bẫy 4cm · Chiếu Nghỉ $L \times W$ 2D/3D · Bậc Lượn)**
  3. Tab 2: **Hoa Văn Sao 3D (Sao 6, 4, 8, 3, 5 Cánh Ráp Mài)**
  4. Tab 3: **Ốp Cột Vuông & Móc Bass (Bỏ Cột Tròn)**
  5. Tab 4: **Xếp Phôi Tấm Slab & Xuất Phiếu Xưởng**

- [ ] **Step 1: Tái cấu trúc thanh Menu Navigation thành 5 Tab chính**
  Cập nhật mảng tab và biểu tượng Lucide tương ứng.

- [ ] **Step 2: Hoàn thiện giao diện Tab 1 (Tam Cấp)**
  Tích hợp chuyển đổi 3 chế độ: Thẳng mòi $45^\circ$, Tròn compa, Lơi xòe cánh cung; ô nhập Mốc 0.00, đá $2.0\text{cm}$, hồ dầu $0.5 - 1.0\text{cm}$.

- [ ] **Step 3: Hoàn thiện giao diện Tab 2 (Cầu Thang & Chiếu Nghỉ)**
  Tích hợp bộ cân cốt khóa chiếu nghỉ thực tế (ô nhập cốt thô chiếu nghỉ $190\text{cm}$, độ dày hoàn thiện $3\text{cm}$, cốt thô các bậc) $\rightarrow$ hiển thị bảng tia laser `+1.00m` và bảng cữ hồ dầu.
  Tích hợp điều khiển Chiếu nghỉ $L \times W$ cho cả Canvas 2D và Three.js 3D viewer.

- [ ] **Step 4: Hoàn thiện giao diện Tab 3 (Hoa Văn Sao 3D) & Tab 4 (Cột Vuông)**
  Tab 3: Bộ chọn 5 mẫu sao 3D (Sao 6, 4, 8, 3, 5 cánh), hiển thị cữ mài và khổ băng xẻ dài.
  Tab 4: Nhập kích thước cột vuông $W \times D \times H$, tính phôi 4 mặt líp mòi $45^\circ$ và cữ rãnh móc bass.

- [ ] **Step 5: Kiểm tra toàn bộ mã nguồn và Build Production**
  Chạy: `npm run build` (`tsc -b && vite build`)
  Kỳ vọng: PASS 100% với 0 lỗi, bundle thành công PWA Service Worker.

- [ ] **Step 6: Commit**
  `git add src/App.tsx`  
  `git commit -m "feat(app): consolidate app into 5 core field masonry modules and verify build"`
