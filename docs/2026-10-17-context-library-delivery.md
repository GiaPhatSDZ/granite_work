# Báo Cáo Bàn Giao: Thư Viện 120 Bối Cảnh Nghề Đá Cả Căn Nhà

**Dự án:** Thợ Đá CAD Pro (`D:\thoda-cad-pro`)  
**Nhánh Git:** `codex/context-library` (Local, chưa push/merge)  
**Thời gian hoàn thành:** 17/10/2026  
**Đơn vị thực hiện:** Antigravity (kế thừa và hoàn tất toàn bộ chỉ thị từ Control & Astra)  

---

## 1. Tổng Quan Hạng Mục Đã Triển Khai

Đáp ứng chỉ đạo của Thợ Cả và Tổng công trình sư Control: Thay vì tính toán từng chi tiết rời rạc, phần mềm đã được trang bị **"Thư viện 120 bối cảnh cho cả căn nhà"** (`src/features/contextLibrary`), tích hợp trực tiếp vào quy trình quản lý hồ sơ công trình của thợ đá.

- **120 mã bối cảnh** chuẩn hóa theo đúng tài liệu thiết kế `docs/2026-10-17-thu-vien-120-boi-canh-nghe-da.md`, chia thành **8 phân nhóm**:
  1. `TH` (18 mẫu): Cầu thang (thẳng, L, U, quạt, xoắn, lượn, thang méo...)
  2. `CN` (12 mẫu): Chiếu nghỉ, mâm xéo và bố cục nhân viền
  3. `TC` (18 mẫu): Tam cấp, cấp cong compa, lơi cánh cung, ôm chân cột...
  4. `CO` (12 mẫu): Cột không tròn (vuông, chữ nhật, áp tường, vát góc, bát giác...)
  5. `CC` (16 mẫu): Chân cột và cụm đế (phẳng, hộp nhô, 2-3 tầng, chuyển vát, chỉ phào...)
  6. `CH` (18 mẫu): Chỉ ghép và tiết diện cạnh (phẳng, giật cấp, vát mòi, bo lồi, rãnh V/U...)
  7. `BE` (14 mẫu): Bếp và mặt bàn (I, L, U, G, đảo, yếm sàn, khoét chậu/bếp...)
  8. `MT` (12 mẫu): Mặt tiền, cửa và các mảng ốp (khung cửa, vòm, chân tường, trụ cổng...)

---

## 2. Ma Trận Trạng Thái Khả Dụng (Readiness Matrix)

### A. 15 Mẫu Parametric Đợt 1 (Đã hoàn thiện đầy đủ Bản vẽ CAD SVG + Thuật toán Phôi Xưởng):
| Mã | Nhóm | Tên Mẫu | Tính Năng Đo Đạc & Hình Học | Trạng Thái Phôi Xưởng |
|---|---|---|---|---|
| **TH01** | Cầu thang | Thang thẳng một vế | Cốt cao, chiều dài chạy, số cổ/mặt độc lập; tính dốc, Blondel, mặt bằng + trắc dọc | Nháp đo & hình học; khóa phôi cho đến khi nhập cấu tạo gối |
| **TH03** | Cầu thang | Thang L có chiếu nghỉ | Hai vế độc lập, ô nghỉ, cua Trái/Phải; kiểm tra khớp nối không tự ép bằng bề rộng | Nháp đo & bản vẽ chuyển tiếp |
| **CN02** | Chiếu nghỉ | Chiếu nghỉ nhân viền | 4 bản rộng viền độc lập (trước, sau, trái, phải), khe ron; 3 thẻ gợi ý tỷ lệ cạnh ngắn (16%, 19.1%, 23%) + nút Undo | **Xuất 5 phôi hoàn chỉnh** (2 thanh dài trước/sau, 2 thanh giữa trái/phải, 1 nhân) |
| **TC01** | Tam cấp | Tam cấp thẳng mòi 45° | Số bậc, bề rộng, chiều sâu mặt bậc, tổng chiều cao | **Xuất đủ bộ phôi mặt bậc + cổ bậc** |
| **TC04** | Tam cấp | Tam cấp chữ U ôm cửa | Cánh hồi trái/phải độc lập và mặt tiền lộ; tách biệt mâm chiếu với bậc thang | Khóa phôi tự động (yêu cầu kiểm chứng gối mũi) |
| **CO02** | Cột | Cột vuông/chữ nhật 4 mặt | Rộng, sâu, cao; tùy chọn ghép mòi vát 45° các cạnh đứng | **Xuất 4 tấm phôi mặt ngoài chữ nhật** |
| **CO03** | Cột | Cột vuông áp tường 3 mặt | Rộng, sâu, cao; 1 mặt trước + 2 mặt hông, **tuyệt đối không có tấm sau** | **Xuất 3 tấm phôi mặt lộ ngoài** |
| **CC02** | Chân cột | Chân cột 1 tầng đế | Thân cột W × D, 4 độ nhô độc lập (trái, phải, trước, sau), chiều cao, chỉ phẳng/vát | Bản vẽ mặt bằng + mặt cắt; khóa phôi xưởng |
| **CC03** | Chân cột | Chân cột 2 tầng đế | Quản lý tầng dạng module (thêm/bớt/đổi thứ tự tầng), giữ nguyên độ nhô khi đổi thân | Bản vẽ mặt bằng + mặt cắt phân tầng |
| **CH01** | Chỉ ghép | Chỉ phẳng / Nẹp đá | Chiều dài, chiều cao, chiều sâu tiết diện | **Xuất phôi thanh chữ nhật nguyên khối** |
| **CH05** | Chỉ ghép | Chỉ vát mòi (Chamfer) | Chiều dài, cao, sâu, kích thước vát; chặn vát vượt quá tiết diện | **Xuất phôi thanh kèm hướng dẫn vạch mòi 45°** |
| **BE01** | Bếp | Mặt bếp thẳng 1 vế | Dài, sâu, thêm nhiều ô khoét chậu/bếp với tọa độ X, Y, W, H; kiểm tra sườn chịu lực | **Xuất phôi mặt bàn kèm tọa độ vạch dấu khoét** |
| **BE02** | Bếp | Mặt bếp chữ L | Cánh chính + cánh phụ ghép đối đầu; tính diện tích phủ bì/lọt lòng, kiểm tra va chạm lỗ khoét | **Xuất 2 phôi cánh bếp + tọa độ khoét từng cánh** |
| **MT02** | Mặt tiền | Mảng ốp chia lưới ô | Chiều rộng, cao, số hàng, số cột, khoảng cách mạch ron | **Xuất lưới phôi đá đồng đều trừ chính xác ron** |
| **MT05** | Mặt tiền | Khung ốp cửa phẳng | Lọt lòng cửa, bản rộng đố đứng, đố ngang; tùy chọn ngạch cửa chân | **Xuất đố ngang phủ bì + đố đứng dừng dưới đầu** |

### B. 105 Mẫu Cẩm Nang Thực Địa & Hồ Sơ Đo Hiện Trạng:
- Hiển thị thẻ **Cẩm nang hiện trường**: Chỉ dẫn mốc đo thực tế (`measurementGuidance`) và quy cách thích ứng/lắp ghép (`adaptation`).
- Cho phép lưu trữ số đo, ghi chú thợ cả và lưu an toàn vào hồ sơ công trình mà không sinh phôi giả làm hỏng đá.

---

## 3. Các Quy Tắc An Toàn Xưởng Đã Tuân Thủ Tuyệt Đối

1. **Khóa Lệnh Cắt (Fabrication Gating):**
   - Chỉ khi bản vẽ hợp lệ (`isValid === true`), mô hình đã sẵn sàng gia công (`fabricationReady === true`) và người thợ đã bấm **"XÁC NHẬN SỐ ĐO & XUẤT PHÔI"** (`confirmed === true`) thì danh sách phôi mới được đưa vào phiếu cắt và bộ xếp đá tấm Slab.
   - Bất kỳ thay đổi nào đối với số đo hoặc vật liệu đều **tự động hủy xác nhận** (`confirmed = false`), bảo vệ thợ xưởng không cắt nhầm bản nháp cũ.
2. **Không Rơi Rớt Hướng Dẫn Vạch Mực:**
   - Hàm `copyCutListToClipboard` đã được nâng cấp để sao chép **toàn bộ các dòng trong `markingInstructions`**, không chỉ lấy dòng đầu tiên, đảm bảo tọa độ khoét bếp và góc mòi không bị thất lạc khi gửi Zalo xưởng.
3. **Phân Tách Đá Theo Tên Vật Liệu (Slab Nesting Grouping):**
   - Thuật toán xếp phôi trong `src/engine/math/slabNesting.ts` phân nhóm theo `${piece.colorRole}_${piece.materialLabel}_${piece.thicknessMm}mm`, ngăn chặn việc xếp chung các loại đá khác tên (ví dụ: Đá Trắng Hy Lạp và Đá Vàng Hoàng Gia) lên cùng một tấm slab.
4. **An Toàn Khôi Phục & Nhập File JSON:**
   - Khi nhập file JSON dự án từ bên ngoài, mọi bản ghi thư viện mẫu đều được phục hồi ở trạng thái **Bản nháp chưa xác nhận** (`confirmed = false`) với danh sách phôi trống, bắt buộc người thợ tại xưởng phải kiểm tra và xác nhận lại trước khi cắt.
5. **Khóa Nút Chụp Ảnh Canvas Header:**
   - Nút chụp ảnh canvas 2D trên thanh header tự động vô hiệu hóa khi ở Tab Thư viện bối cảnh (do Tab bối cảnh sử dụng bản vẽ vector SVG độc lập, tránh chụp nhầm màn hình cũ).

---

## 4. Bằng Chứng Kiểm Định Chất Lượng (Verification Evidence)

1. **Kiểm thử tự động (Vitest):**
   - Lệnh: `npm test`
   - Kết quả: **52/52 tests PASS** (100%) qua 5 file test suites:
     - `src/engine/math/__tests__/goldenProportions.test.ts` (11 tests)
     - `src/engine/math/__tests__/astraAudit.test.ts` (7 tests)
     - `src/features/contextLibrary/__tests__/domain.test.ts` (23 tests)
     - `src/features/contextLibrary/__tests__/storage.test.ts` (5 tests)
     - `src/features/contextLibrary/__tests__/e2eIntegration.test.ts` (6 tests)
2. **Kiểm tra kiểu dữ liệu tĩnh (TypeScript):**
   - Lệnh: `npx tsc -b`
   - Kết quả: **Exit code 0, 0 lỗi biên dịch**.
3. **Kiểm tra chuẩn mã nguồn (ESLint / Oxlint):**
   - Lệnh: `npm run lint`
   - Kết quả: **0 lỗi** trên toàn bộ 36 file mã nguồn. Toàn bộ mã nguồn thư viện mới không có bất kỳ warning nào.
4. **Đóng gói ứng dụng PWA (Production Build):**
   - Lệnh: `npm run build`
   - Kết quả: **Exit code 0, build thành công trong 2.29s**, service worker PWA tạo hoàn chỉnh tại `dist/`.

---

## 5. Hướng Dẫn Sử Dụng Nhanh Dành Cho Thợ Cả

1. **Mở thư viện:**
   - Trên thanh menu chính, bấm vào tab số 6: **"6. Thư Viện Cả Căn Nhà (120 Mẫu)"**.
2. **Tìm và chọn mẫu:**
   - Gõ từ khóa tìm kiếm (không cần dấu, vd: `bep l`, `chieu nghi`, `thang l`, `cot`, `chan de`...) hoặc bấm các nút lọc nhóm (`TH`, `CN`, `TC`, `CO`, `CC`, `CH`, `BE`, `MT`).
   - Bấm vào thẻ mẫu để mở không gian làm việc.
3. **Nhập số đo hiện trường:**
   - Cột trái: Nhập vị trí lắp đặt, chủng loại đá, độ dày và các số đo thực tế hoàn thiện.
   - Nếu muốn xem nhanh mẫu minh họa, bấm nút **"Nạp số đo mẫu ví dụ"**.
   - Đối với chiếu nghỉ `CN02`: Bấm **"Áp dụng viền này"** tại các thẻ tỷ lệ vàng (16%, 19.1%, 23%) hoặc bấm **"Hoàn tác (Undo)"** để quay lại số đo ban đầu.
4. **Quan sát bản vẽ & Xác nhận phôi:**
   - Cột phải: Xem bản vẽ hình học trực quan tỷ lệ thực, chuyển đổi các góc nhìn Mặt bằng (Plan), Mặt đứng (Elevation), Mặt cắt (Section).
   - Kiểm tra bảng thông số và danh sách phôi dự kiến.
   - Bấm **"XÁC NHẬN SỐ ĐO & XUẤT PHÔI"** để chốt số liệu.
   - Bấm **"Lưu vào hồ sơ công trình"** để lưu vĩnh viễn vào CSDL máy tính/điện thoại.
5. **Gửi phiếu cắt xưởng:**
   - Bấm nút **"Hồ Sơ & Phiếu Cắt"** trên góc phải header -> Bấm **"Sao Chép Gửi Zalo Xưởng"** để nhận toàn bộ phiếu cắt chi tiết kèm hướng dẫn vạch dấu.
