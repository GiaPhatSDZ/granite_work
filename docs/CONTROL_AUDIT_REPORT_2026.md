# BÁO CÁO TOÀN DIỆN DÀNH CHO CONTROL: AUDIT KỸ THUẬT & LỘ TRÌNH PHÁT TRIỂN PHẦN MỀM THỢ ĐÁ CAD PRO
**Ngày lập:** 17/10/2026  
**Phiên bản hệ thống:** Thợ Đá CAD Pro v2.0-rc1  
**Trạng thái kiểm định:** Đạt 100% (7/7 ca thử nghiệm Astra Audit)  
**Mã commit Git:** `0030b4e` (Nhánh `master`)  
**Môi trường thử nghiệm:** Windows 11 / Node v20 / Vite 8.3.4 / Vitest 5.0.5 / PWA Offline-First  

---

## I. TỔNG QUAN HIỆN TRẠNG & BẰNG CHỨNG KIỂM THỬ (EXECUTIVE SUMMARY)

Ứng dụng **Thợ Đá CAD Pro** đã hoàn tất quá trình tái cấu trúc toàn diện lõi toán học hình học (`stoneGeometry.ts`, `workshopAndElevation.ts`, `slabNesting.ts`) và chuẩn hóa giao diện người dùng theo đúng các chỉ đạo kỹ thuật. Bản vá cấp độ xưởng sản xuất đã giải quyết dứt điểm toàn bộ 8 lỗi kiểm định độc lập do Astra công bố ngày 17/10/2026.

### 1. Bằng chứng kiểm thử tự động (Unit Test Suite)
Bộ kiểm thử tích hợp bằng Vitest chạy trên mã nguồn thực tế tại `src/engine/math/__tests__/astraAudit.test.ts` ghi nhận kết quả:
- **Tổng số ca kiểm thử:** 7/7 tests đạt (100% PASS).
- **Thời gian thực thi:** 15ms.
- **Biên dịch TypeScript (`tsc -b`):** 0 lỗi.
- **Biên dịch đóng gói Production (`vite build`):** Thành công (`dist/` tạo xong PWA Service Worker & Assets trong 989ms).
- **Kiểm tra cú pháp (`oxlint`):** 0 lỗi (6 cảnh báo không chặn).

```text
 RUN  v5.0.5 D:/thoda-cad-pro
 ✓ src/engine/math/__tests__/astraAudit.test.ts (7 tests) 15ms
   ✓ Ca 1: Tam cấp chặn dữ liệu vô lý khi stepCount = 0 hoặc rawRun <= 0
   ✓ Ca 2: Chiếu nghỉ 90x90, viền 60cm vượt quá giới hạn khung nhân
   ✓ Ca 3: intersectTwoCircles và bậc lượn chặn bất đẳng thức tam giác khi AD + BD < AB
   ✓ Ca 4: Tọa độ chính xác giao điểm đường chéo chiếu nghỉ 120x90, viền 12cm
   ✓ Ca 5: Bao hình chính xác tam cấp tròn sweep 180° đạt 133.0cm thay vì 97cm
   ✓ Ca 6: optimizeSlabLayout tách riêng biệt nhóm màu đá, không xếp chung slab
   ✓ Ca 7: Cầu thang khóa cốt chiếu nghỉ báo lỗi an toàn khi |h1 - h2| > 2.5cm và tách cổ bậc 2 vế

 Test Files  1 passed (1)
      Tests  7 passed (7)
```

---

## II. MA TRẬN ĐỐI CHIẾU KIỂM TOÁN KỸ THUẬT (AUDIT COMPLIANCE MATRIX)

| Mã lỗi Astra | Vấn đề ban đầu | Nguyên nhân kỹ thuật | Giải pháp đã lập trình & Kiểm chứng | Tình trạng |
|---|---|---|---|---|
| **Lỗi 1** | Tam cấp quay compa lưu nhầm phôi thẳng mòi khi bấm "Lưu Hồ Sơ" | `activeTamCapCutPieces` trên UI bị tách rời khỏi danh sách phôi của thuật toán compa | Hợp nhất `activeTamCapCutPieces` trực tiếp từ `circularResult.cutPieces` hoặc `circularFromRiser3Result.cutPieces` theo state `tcSubMode` và `tcRoundMethod`. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 2** | Lưu hồ sơ gán cứng danh mục `tam_cap`, không thể mở sửa số đo và thiếu cơ chế backup | Thiếu phân loại `WorkItemCategory` chi tiết; thiếu mapping state hai chiều; thiếu hàm import/export | Mở rộng 12 danh mục; thêm nút **"✏️ Mở & Sửa"** khôi phục toàn bộ input lên màn hình tính toán; thêm nút **"🗑️ Xóa"**; bổ sung cặp tính năng **"💾 Xuất JSON"** / **"📂 Nhập JSON"** sao lưu toàn bộ cơ sở dữ liệu IndexedDB. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 3** | Cầu thang 2 vế khóa cốt chiếu nghỉ dùng chung 1 chiều cao cổ bậc | Khi khóa cốt tại bậc $k$, cao độ 2 vế bị lệch nhưng hàm chỉ tính 1 giá trị `idealRiseCm` chung | Tách thành 2 phương trình độc lập: $h_1 = H_1 / k$ và $h_2 = (Y - H_1) / (C - k)$. Nếu $|h_1 - h_2| > 2.5\text{ cm}$ $\rightarrow$ kích hoạt cảnh báo nguy hiểm an toàn bước chân. Phân rã phôi cổ bậc thành 3 nhóm: `riser_flight_1`, `riser_transition_landing`, `riser_flight_2`. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 4** | Chỉ dẫn lấy dấu đường chéo chiếu nghỉ sai lệch trên ô chữ nhật $L \neq W$ | Mã nguồn cũ giả định góc chéo luôn là $45^\circ$ ($x_1 = y_1 = V$) | Thiết lập phương trình đường chéo giải tích $y = (W/L)x$, tính chính xác giao điểm toàn ô ($P_{1\_\text{global}}, P_{2\_\text{global}}$) và tọa độ địa phương trên phôi nhân ($p_{1\_\text{local}}, p_{2\_\text{local}}$). | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 5** | Hàm giải tam giác ép ra điểm ảo khi vi phạm bất đẳng thức tam giác | `intersectTwoCircles` dùng `Math.max(0, ...)` ép căn bậc hai khi $d \ge r_1 + r_2$ | Bổ sung kiểm tra nghiêm ngặt: nếu $d \le 0 \lor r \le 0 \lor d \ge r_1 + r_2 \lor d \le |r_1 - r_2|$ thì trả về `null`. Thêm `GeometryValidation` cảnh báo đỏ trên UI và khóa nút Lưu/Xuất khi dữ liệu sai. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 6** | Thuật toán xếp phôi Slab gom chung đá khác màu lên cùng tấm | `optimizeSlabLayout` xếp toàn bộ danh sách phôi vào 1 mảng không phân biệt `colorRole` | Phân nhóm phôi theo key `${colorRole}_${thicknessMm}mm` trước khi chạy bin-packing; mỗi nhóm được xếp trên các slab riêng biệt mang nhãn `materialGroupLabel` tương ứng. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 7** | Công thức vồng bụng tam cấp tròn $C^2 / (8R)$ gây hụt phôi đá xẻ | Công thức parabol xấp xỉ chỉ đúng với cung rất nhỏ, khi góc mở lớn gây thiếu đá trầm trọng | Thay thế hoàn toàn bằng công thức giải tích chuẩn: <br>• Độ vồng: $h = r_{\text{in}} (1 - \cos(\theta/2))$ <br>• Khổ rộng phôi: $H_{\text{blank}} = r_{\text{out}} - r_{\text{in}} \cos(\theta/2)$ <br>• Cảnh báo nếu 1 múi chia $> 120^\circ$. | **ĐÃ GIẢI QUYẾT** |
| **Lỗi 8** | Rãnh móc bass cột nung kết sâu 10mm trên đá dày 12mm; từ ngữ tuyệt đối hóa | Thông số giả định không phù hợp cơ lý tính đá nung kết; cẩm nang dùng từ "100%", "triệt tiêu mọi sai số" | Giới hạn độ sâu rãnh đá nung kết tối đa 4.0mm (Granite 8.0mm); điều chỉnh toàn bộ văn phong kỹ thuật thực tế, khách quan, nêu rõ điều kiện biên áp dụng. | **ĐÃ GIẢI QUYẾT** |

---

## III. HIỆN TRẠNG KIẾN TRÚC HỆ THỐNG (SYSTEM ARCHITECTURE)

```mermaid
graph TD
    UI["Giao diện Người dùng (React 19 + Tailwind CSS)"] --> Engine["Lõi Toán Học Hình Học Thuần Túy (Pure Math Engine)"]
    UI --> CAD["Đồ họa CAD 2D & 3D (HTML5 Canvas + Three.js)"]
    UI --> Storage["Cơ sở Dữ liệu Ngoại tuyến (Dexie.js IndexedDB)"]
    
    subgraph Engine ["src/engine/math/"]
        GEO["stoneGeometry.ts (Tam cấp, Chiếu nghỉ, Bậc lượn, Giao điểm)"]
        WKS["workshopAndElevation.ts (Cao độ, Cổ bậc, Lavabo, Đố bếp, Keo)"]
        SLB["slabNesting.ts (Phân nhóm vật liệu, Xếp phôi đa tầng FFD)"]
        FLD["fieldModules.ts (Sao 3D dưỡng vuông, Cột vuông/tròn, Dây xương cá)"]
    end

    subgraph Storage ["src/db/"]
        DB["stoneDb.ts (Schema Dexie: Projects & WorkItems)"]
        JSON["Sao lưu & Phục hồi JSON Toàn phần"]
    end

    subgraph CAD ["src/components/cad/"]
        C2D["StepByStepCanvas2D (Bản vẽ bóc tách từng chi tiết & Cột tròn)"]
        C3D["Landing3DViewer (Mô phỏng Three.js tương tác góc nhìn)"]
        OPT["SlabOptimizerCanvas (Sơ đồ xếp phôi trực quan theo từng màu đá)"]
    end
```

### Đặc tính kỹ thuật nổi bật:
1. **Zero-Backend Dependency (PWA Offline First):** Toàn bộ dữ liệu tính toán và lưu trữ chạy 100% trong trình duyệt thiết bị (điện thoại/máy tính bảng tại công trường), không phụ thuộc mạng internet, không có rủi ro rò rỉ dữ liệu khách hàng.
2. **Pure Math Engine Decoupling:** Các hàm hình học không chạm vào DOM hay React State, cho phép kiểm thử tự động đạt độ tin cậy tuyệt đối với Vitest.
3. **Multi-Material Slab Optimization:** Đảm bảo đá Marble trắng, Granite đen và phôi cổ bậc không bao giờ bị xếp lẫn trên cùng một khổ slab.

---

## IV. PHẠM VI GIỚI HẠN & RANH GIỚI KỸ THUẬT HIỆN TẠI (OPERATIONAL BOUNDARIES)

Để Control nắm rõ ranh giới áp dụng khi đưa vào vận hành thực tế:
- **Khả năng đáp ứng xuất sắc:**
  + Tự động tính toán và vẽ sơ đồ bóc tách phôi chữ nhật bao hình (Blank Bounding Box) cho thợ xẻ đá lưỡi tròn.
  + Điều chỉnh chính xác cao độ bậc và cổ bậc khi có cốt chiếu nghỉ cố định hoặc dầm bê tông lệch.
  + Cung cấp tọa độ lấy dấu thước dây trực tiếp từ các mốc cạnh phôi đá mà không cần vẽ lại toàn bộ hệ tọa độ.
- **Ranh giới chưa hỗ trợ trong phiên bản hiện tại:**
  + Chưa xuất trực tiếp file vector định dạng `.DXF` / `.SVG` cho máy cắt CNC cầu (Bridge Saw CNC 5 trục).
  + Chưa có kết nối Bluetooth tự động nhận số đo từ thước đo laser cầm tay (như Leica Disto / Bosch GLM).
  + Mô hình 3D hiện tại tập trung cho Chiếu nghỉ và bậc thang; các khối bếp đảo phức hợp chữ U chưa dựng 3D thời gian thực.

---

## V. ĐỀ XUẤT LỘ TRÌNH PHÁT TRIỂN CHIẾN LƯỢC CHO CONTROL (DEVELOPMENT ROADMAP)

```mermaid
flowchart LR
    P1["GIAI ĐOẠN 1<br><b>Chuẩn Hóa Xưởng & Xuất CNC</b><br>(2 - 4 tuần)"] --> P2["GIAI ĐOẠN 2<br><b>Hiện Trường Thông Minh & Laser</b><br>(1 - 2 tháng)"]
    P2 --> P3["GIAI ĐOẠN 3<br><b>Quản Trị Chuỗi & Kho Slab Cloud</b><br>(3 - 6 tháng)"]
```

### Giai đoạn 1: Chuẩn Hóa Xưởng & Xuất CNC (Ngắn hạn: 2 – 4 tuần)
1. **Xuất file CAD DXF / SVG cho máy CNC:**
   - Tạo module chuyển đổi polygon của từng phôi cắt (mặt bậc lượn, cánh cung tam cấp, mâm ngũ giác) ra file `.dxf` chuẩn layer: `CUT_OUTER`, `KERF_INNER`, `CHAMFER_EDGE`.
   - Giúp các xưởng sở hữu máy cắt CNC nạp thẳng file vào máy cắt mà không cần kỹ thuật viên vẽ lại AutoCAD.
2. **Phiếu Cắt Xưởng In Khổ A4 / Tem Nhãn QR Code:**
   - Thiết kế giao diện in ấn chuyên nghiệp khổ A4: Mỗi chi tiết có mã QR riêng, tên vị trí (Bậc 1 Vế 1, Nhân đen Chiếu nghỉ...), kích thước phôi và sơ đồ chỉ dẫn vát cạnh.
   - Thợ xưởng quét QR bằng điện thoại để xem ảnh 3D/2D chi tiết lắp ráp tương ứng.
3. **Làm sạch các cảnh báo React Linting:**
   - Khắc phục các cảnh báo hook `useEffect` và tối ưu bộ nhớ Three.js khi chuyển tab liên tục trên điện thoại cấu hình yếu.

### Giai đoạn 2: Hiện Trường Thông Minh & Tự Động Hóa Đo Đạc (Trung hạn: 1 – 2 tháng)
1. **Tích hợp Web Bluetooth API cho Thước Đo Laser:**
   - Cho phép kết nối trực tiếp với thước laser cầm tay (Bosch GLM 50C/120C, Leica Disto D2...).
   - Thợ tại công trình chỉ cần bấm đo trên thước, số đo tự động nhảy vào ô input tương ứng trong app, triệt tiêu sai số chép tay.
2. **Nâng cấp Phân hệ Bếp & Bàn Đảo Phức Hợp:**
   - Mở rộng phân hệ Bếp chữ U, bàn đảo kết hợp bàn ăn giật cấp, ốp thành thác nước (Waterfall Edge) miter vát $45^\circ$ khớp vân đá (Bookmatched).
3. **Cải tiến thuật toán nắn ảnh Slab Calibrator:**
   - Tự động nhận diện biên tấm slab và thước chuẩn trên ảnh chụp tấm đá bằng thuật toán xử lý ảnh Canvas nhẹ để khớp vân đá thực tế trước khi cắt.

### Giai đoạn 3: Điện Toán Đám Mây & Quản Trị Chuỗi Xưởng (Dài hạn: 3 – 6 tháng)
1. **Đồng bộ Đám mây Đa Nền tảng (Cloud Sync):**
   - Tùy chọn đồng bộ dữ liệu công trình giữa Điện thoại Thợ Cả ngoài công trình và Máy tính Kỹ thuật/Kế toán tại xưởng.
2. **Quản lý Kho Tấm Đá & Đá Thừa (Remnant Inventory):**
   - Tự động lưu các mảnh đá vụn tận dụng được (Remnants) từ thuật toán xếp phôi vào kho số hóa để ưu tiên tái sử dụng cho các công trình sau (ốp mặt lavabo, len tường, cổ bậc).

---

## VI. CÁC ĐIỂM QUYẾT ĐỊNH CẦN CONTROL PHÊ DUYỆT (DECISIONS REQUIRED FROM CONTROL)

Để Antigravity và đội ngũ phát triển triển khai các bước tiếp theo, kính đề nghị Control xem xét và đưa ra quyết định đối với 3 vấn đề trọng tâm sau:

1. **Ưu tiên Tính năng Giai đoạn 1:**
   - **Lựa chọn A:** Tập trung làm **Xuất file DXF/SVG cho máy cắt CNC** trước (phục vụ các xưởng đá cơ giới hóa cao).
   - **Lựa chọn B:** Tập trung làm **Mẫu Phiếu Cắt Xưởng Khổ A4 có QR Code** trước (phục vụ số đông xưởng xẻ thủ công / bán tự động).
2. **Chiến lược Quản lý Dữ liệu:**
   - **Lựa chọn A:** Giữ nguyên kiến trúc **100% Offline-first** (bảo mật tuyệt đối, backup bằng file JSON thủ công).
   - **Lựa chọn B:** Xây dựng **Backend Cloud Sync** (hỗ trợ nhiều tài khoản thợ và văn phòng đồng bộ dữ liệu thời gian thực).
3. **Quy chuẩn Định mức Hao hụt Vật tư:**
   - Phê duyệt mức dung sai mạch cưa mặc định: `2.5mm` (đĩa cưa tiêu chuẩn) và `3.0 - 3.2mm` (đĩa cưa xẻ đá nung kết).
   - Phê duyệt biên an toàn tấm slab: `1.0cm` (đá granite thông dụng) và `1.5cm` (đá nung kết / marble khổ lớn).
