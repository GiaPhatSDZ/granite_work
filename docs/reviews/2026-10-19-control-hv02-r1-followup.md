# Control phúc tra bản sửa I02-R1, I03-R1, I05-R1

Ngày 19/10/2026 · Nhánh `codex/hv02-r2-verified` · Commit **`99f5454`**.

**Kết luận: ghi nhận đóng lỗi ghi đè khi tạo mới (I02-R1) trong chuỗi UI đã thử và lỗi phương thước in (I05-R1). I03-R1 chưa hoàn tất: việc hạ xác nhận chưa làm sạch bản ghi/phôi cũ; schema chưa được kiểm. Chưa nghiệm thu toàn bộ HV02, chưa gộp master/push master/deploy.**

Đối chiếu [chỉ thị trước](./2026-10-19-control-hv02-integration-recheck.md) và artifact Gemini `BAO_CAO_PHUC_TRA_I01_I05_VA_SUA_LOI_I02_I03_I05_R1.md`. Control chỉ thêm tài liệu, bằng chứng và kiểm thử, không sửa mã ứng dụng.

## 1. Kết quả kiểm chứng

| Kiểm tra | Kết quả |
| --- | --- |
| Git ban đầu | Đúng commit `99f5454`; working tree sạch |
| Bộ được bàn giao | **108/108 tests đạt**, 13 files; 8 ca chữ ký gồm 4 ca Control trước vẫn đạt |
| Sau thêm 3 ca Control | **108 đạt, 3 không đạt / 111 tests**, 14 files |
| `npm run build` | Đạt TypeScript + Vite + PWA; còn cảnh báo bundle >500 kB |
| `npm run lint` | 0 errors, 11 warnings |

Log: [1019-r1-invalidation-tests.txt](./evidence-hv02/1019-r1-invalidation-tests.txt).

Không xóa, sửa điều kiện hoặc skip các ca Control cũ. Các ca mới kiểm trạng thái lưu trữ với mock mô phỏng việc Dexie trả về đối tượng tách rời; không phải tuyên bố đã sửa ngầm DB của người dùng qua browser.

## 2. I02-R1: lỗi ghi đè đã hết trong luồng đã thử

Trên bản production localhost riêng, tạo công trình QA `CONTROL-R1-99f5454`:

1. Từ Gallery mở HV02, xác nhận R=30/r=12, tạo **#1** với 16 phôi.
2. Bấm **“+ Tạo mới”**: header giữ **“Hạng mục mới”**, không nạp lại #1.
3. Nhập R=45/r=18, bấm lưu nháp: nhận **#2**, không ghi vào #1.
4. Đóng cẩm nang, mở hồ sơ ngay: có **hai mẫu**. #1 R=30 còn 16 phôi; #2 R=45 là nháp, 0 phôi.

[Ảnh hai hạng mục](./evidence-hv02/1019-r1-two-items.jpg).

Giải pháp dùng cờ tạo mới và chặn nạp gần nhất đã sửa được lỗi tái hiện trước. Tuy nhiên hai ca bổ sung được gọi là UI/workflow trong báo cáo vẫn chỉ là SSR kiểm header và gọi hàm lưu trực tiếp, chưa có thao tác click/hook thật. Bằng chứng browser ở trên bổ sung cho thiếu hụt đó.

**Giới hạn lượt này:** Sau khi chọn “Mở & Sửa” #2, app bật alert khôi phục. Kênh điều khiển browser bị timeout khi đóng alert; tab mới cùng origin cũng không phản hồi các lần bấm tiếp theo. Không dùng hiện tượng kênh kiểm thử này để kết luận app lỗi, và không tuyên bố đã hoàn tất vòng sửa #2 → mở #1 trong browser. Các ca storage mở đúng hai ID vẫn đạt. Cần test tự động có tương tác thật và giữ việc mở đúng ID khi sửa tiếp.

## 3. I05-R1: thước dọc và bố cục đạt trong bản HTML

Đã kiểm hai bộ mới: **4 trang** R30/r12 và **12 trang** R60/r50.

- Thước X là dải ngang 100mm; thước Y là dải dọc 100mm trong cột bên phải, tick chạy theo Y.
- Khổ trang DOM ~297×210mm; khung vẽ ~240×135mm; đáy footer nằm cách đáy trang ~5mm trên cả 16 trang.
- SVG dưỡng có width/height vật lý 240mm/135mm và viewBox rộng/cao 240/135: hệ số 1mm/đơn vị giữ nguyên.
- Thước Y đo theo chuẩn X trên browser ~99.988mm; sai khác ~0.012mm là mức làm tròn bố cục pixel. Cột thước không tràn trang.

Bằng chứng: [ảnh dưỡng với hai thước](./evidence-hv02/1019-r1-rulers-30-12.jpg), [số đo bộ 30/12](./evidence-hv02/1019-r1-print-30-12.json), [số đo bộ 60/50](./evidence-hv02/1019-r1-print-60-50.json).

Đóng lỗi phương thước của I05-R1 trong phạm vi HTML/CSS. Chưa có PDF qua driver máy in hoặc biên bản thợ đo bản giấy/ráp dưỡng; giữ bước thử giấy/bìa, kiểm cả hai chiều trước khi lấy dấu lên đá.

## 4. I03-R1 còn chặn: hạ nháp ở kết quả trả về, DB vẫn giữ phôi chính thức cũ

**Vị trí:** `src/features/contextLibrary/contextStorage.ts:398–402`, `:415–419`; đường dùng phôi tại `src/App.tsx:607–615`, `:902–910`.

Đã ghi nhận phần đúng: chữ ký hiện bao phủ R/r, góc, ron, dày và hai vật liệu; engine tải nhận đủ thông số. Tám ca hiện có phát hiện thay đổi dữ liệu và trả về `isConfirmed:false` đúng.

**Phần chưa làm:** Khi kiểm thất bại, `loadHV02WorkItem` chỉ đổi hai thuộc tính trên biến `data` rồi return. Không ghi lại DB, không xóa `generatedCutList`. Dexie không tự lưu khi sửa một object đã đọc ra. App tải danh sách công trình trực tiếp từ DB và đưa phôi `hoa_van_3d` vào phiếu gộp/nesting mà không gọi `verifyHV02Confirmation`.

Do đó kết quả đọc bài có thể là nháp trong khi DB/phiếu gộp vẫn còn 16 phôi đã chốt. Đặc biệt, hồ sơ xác nhận từ checkpoint trước sử dụng chữ ký cũ sẽ bị validator mới hạ nháp, nhưng 16 phôi cũ vẫn còn. Đây là đường dữ liệu cũ có thực giữa hai phiên bản, không cần giả định người dùng sửa DB.

File [hv02-confirmation-invalidation.test.ts](./hv02-confirmation-invalidation.test.ts) tạo hồ sơ bằng hàm lưu thật, sau đó cho mỗi lần đọc trả bản sao như Dexie:

| Ca | Kết quả |
| --- | --- |
| Snapshot R bị lệch: load trả nháp, bản ghi lưu phải hạ nháp và hết phôi | **Không đạt:** DB còn 16 phôi |
| Chữ ký kiểu checkpoint cũ: load trả nháp, không còn phôi chính thức | **Không đạt:** DB còn 16 phôi |
| `schemaVersion=999`, số đo và fingerprint còn khớp | **Không đạt:** load vẫn trả đã xác nhận |

Hai ca đầu đã xác minh phần trả về nháp là đúng trước khi kiểm DB. Các ca trước không phát hiện vì chỉ kiểm `loaded.data`, không đọc lại trạng thái lưu trữ/cut list.

### Phần phiên bản/schema còn thiếu

`verifyHV02Confirmation` chưa kiểm `schemaVersion` hoặc `type`. Fingerprint hiện là chuỗi `HV02-CONFIRMED-R…-MAT:…`, không có token phiên bản `v1` như bảng đầu artifact mô tả. Việc gắn `schemaVersion:1` trên TypeScript interface không kiểm dữ liệu runtime.

Không yêu cầu chữ ký mật mã. Cần schema/phiên bản được hỗ trợ, một snapshot có định dạng rõ ràng và quy tắc hạ nháp/migrate dữ liệu cũ nhất quán.

### Yêu cầu Gemini hoàn tất I03-R1

1. Khi xác nhận không còn hiệu lực, cập nhật **cùng bản ghi**: `isConfirmed:false`, bỏ chữ ký, `generatedCutList:[]`, trạng thái/notes tương ứng. Dùng transaction hoặc một lần ghi nhất quán, có xử lý lỗi; không báo sạch khi ghi thất bại.
2. Kiểm ở đường tải danh sách công trình/phiếu gộp/nesting, không chờ người thợ mở từng bài. Phôi chính thức chỉ đi ra qua hàm nghiệp vụ đã kiểm; xác nhận hợp lệ thì tạo lại phôi từ snapshot, không hợp lệ thì không xuất. Refresh state cha sau khi hạ nháp để không giữ bản phôi cũ trong bộ nhớ.
3. Kiểm `schemaVersion`, `type` và toàn bộ dữ liệu runtime trước xác nhận. Schema không hỗ trợ không được dùng như hồ sơ đã chốt. Áp dụng cho cả `open(id)` và tải gần nhất, bao gồm hồ sơ checkpoint cũ.
4. Giữ ba ca mới, bổ sung kiểm phiếu gộp/nesting không có phôi sau hạ nháp; kiểm hồ sơ hợp lệ còn đủ 16 viên. Nếu sửa API, được điều chỉnh adapter test theo API nhưng không giảm điều kiện nghiệp vụ.

Các điều kiện này đã có trong mục 4 của chỉ thị trước: “không để hồ sơ đã bị hạ nháp vẫn được danh sách gộp xuất phôi cũ”, cùng yêu cầu kiểm schema.

## 5. Ghi chú phạm vi và tiếp tục làm

- `lineLen` đã bỏ nhân 2; ghi nhận cải thiện. Vẫn còn hai test I04 tự khai báo phép tính thay vì kiểm renderer; chưa coi đó là bằng chứng UI hoặc điện thoại thật.
- C11 phục hồi nháp vẫn cần kiểm tiếp: mã mới bỏ đọc localStorage khi không có ID ở cả khởi tạo và effect, trong khi autosave vẫn ghi nháp vào đó. Phân biệt rõ **“Tiếp tục nháp”**, **“Tạo mới”** và **“Mở ID”**; không dùng việc chống ghi đè để bỏ cơ chế tiếp tục nháp sau reload. Lượt này chưa tái hiện trọn chuỗi browser vì giới hạn hộp thoại nêu ở mục 2; đây là ghi chú mã/điều kiện C11 còn tồn tại, không cộng thành ca lỗi UI đã chứng minh.
- Chỉ tiếp tục hoàn tất I03 và bằng chứng vòng đời. Không mở rộng mẫu, không sửa lại hình học đã được nghiệm thu nếu không có lỗi mới.
- Cho phép checkpoint trên nhánh hiện tại; **chưa merge/push master/deploy**. Sau khi sửa, chạy toàn bộ test, typecheck, lint, build và nộp bằng chứng phôi cũ bị loại khỏi phiếu gộp.

Control không có kênh gửi trực tiếp vào Antigravity; chủ dự án chuyển báo cáo này cho Gemini. Các bằng chứng và test mới chưa commit; mã ứng dụng giữ nguyên `99f5454` trong lượt Control.
