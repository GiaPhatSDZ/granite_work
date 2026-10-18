# Control phúc tra I01–I05 tại commit f71bb1e

Ngày 19/10/2026 · Nhánh `codex/hv02-r2-verified` · Đối chiếu [yêu cầu tích hợp](./2026-10-19-control-hv02-integration-review.md) và báo cáo Gemini `BAO_CAO_NGHIEM_THU_INTEGRATION_CONTROL_I01_I05.md`.

**Quyết định: chưa nghiệm thu toàn bộ I01–I05; chưa cho gộp master hoặc triển khai Vercel. Đã sửa được nhiều hành vi, nhưng “Tạo mới” vẫn ghi đè hồ sơ cũ, xác nhận chưa được ràng buộc với dữ liệu tải lại, và thước kiểm Y của dưỡng đang đo chiều ngang.**

Control chỉ thêm báo cáo, bằng chứng và ca kiểm tra; không sửa mã ứng dụng, không commit/push/deploy.

## 1. Kết quả xác minh độc lập

| Nội dung | Kết quả thực tế |
| --- | --- |
| Git lúc bắt đầu | Đúng `f71bb1e`, nhánh `codex/hv02-r2-verified`, working tree sạch |
| Bộ test được bàn giao | `npm test`: **98/98 đạt**, 12 files |
| Sau thêm 4 ca Control | **99 đạt, 3 không đạt / 102 ca**, 13 files; cả 98 ca cũ vẫn đạt |
| Production build | `npm run build` đạt, gồm `tsc -b`, Vite, PWA; còn cảnh báo bundle >500 kB |
| Linter | `npm run lint`: 0 errors, 11 warnings |
| Browser | Bản production tại localhost origin riêng; công trình thử `CONTROL-I01-I05-2026-10-19`, không sửa hồ sơ công trình thật |

Log toàn bộ test: [1019-integration-recheck-tests.txt](./evidence-hv02/1019-integration-recheck-tests.txt). Ba ca mới không đạt kiểm hợp đồng tải hồ sơ bằng mock bảng DB; không phải tuyên bố đã vượt chốt xác nhận bằng giao diện.

## 2. Phần đã đạt, giữ nguyên thành quả

- **I01:** Sau xác nhận hạng mục #1 R=30/r=12, bấm “Đã xác nhận (Bấm để đo lại)” làm nhãn chuyển sang “CHƯA XÁC NHẬN”, nút trở về “Xác nhận số đo công trình”. Đóng và mở lại vẫn là nháp. Danh sách công trình không có phôi chính thức của hạng mục nháp. Màn hình thẻ cắt và nút sao chép hiển thị cảnh báo bản nháp. Ca lưu/tải cũ và ca vòng đời Gemini đều đạt. Lượt này chưa giả lập lỗi ghi DB hoặc xác minh nội dung clipboard hệ điều hành.
- **I02, một phần:** Danh sách xuất hiện ngay sau lưu, không reload. “Mở & Sửa” mở đúng cẩm nang HV02 và R=45 của ID #1. Lớp API trả `null` khi yêu cầu ID không tồn tại; không còn thay bằng hạng mục mới nhất. Việc tạo nhiều hạng mục trên UI chưa đạt, xem mục 3.
- **I03, một phần:** Lớp lưu đã tự gọi engine, bỏ qua phôi bên ngoài truyền vào; ca ron >0 không còn lưu cut list chính thức, ca hợp lệ tự sinh 16 viên đạt. Phần kiểm xác nhận khi tải lại chưa đạt, xem mục 4.
- **I04, hành vi chính:** Trên UI thật, A có tọa độ SVG `(0,-45)`, nằm phía trên O, nằm trong viewBox. Bước thủ công hiển thị đủ ba cạnh O–E–A, không dash/animation ẩn nét. Thời lượng CSS thực là 1.2s / 2.4s / 4.8s cho 1× / 0.5× / 0.25×. Khi pause, ba dashoffset giữ nguyên qua hai lần đọc; phát tiếp rồi pause làm offset tiếp tục giảm, không quay về đầu. Đã xử lý các vấn đề tốc độ, hướng trục, tĩnh và pause quan sát được trên bản desktop. Chưa có bằng chứng trên điện thoại thật.
- **I05, lỗi tràn footer cũ:** Đã hết. Đo cả 4 trang 30/12 và 12 trang 60/50: trang ~210mm, khung ~240×135mm, đáy footer cách đáy trang ~5.0mm. Kích thước vật lý SVG khớp kích thước viewBox. Đây là đo DOM/CSS trên browser, chưa phải PDF do trình điều khiển máy in hay bản giấy đo bằng thước thật.

## 3. I02-R1 — P1: “+ Tạo mới” vẫn nạp lại và ghi đè hạng mục cũ

**Vị trí:** `src/components/guide/HV02InteractiveGuide.tsx:116`, `:183`, `:348`.

Chuỗi tái hiện bằng thao tác UI, trên công trình QA mới:

1. Mở HV02, R=30/r=12; xác nhận để tạo hạng mục #1.
2. Bấm “Đo lại”: #1 trở về nháp.
3. Bấm **“+ Tạo mới”**. App hiện thông báo đã tạo mới, nhưng header vẫn trở lại **“Hạng mục #1”**.
4. Nhập R=45, giữ r=12, bấm “Lưu nháp hồ sơ”. Thông báo ghi rõ **lưu hạng mục #1**.
5. Đóng cẩm nang, vào “Hạng Mục Đã Lưu”: chỉ có **1 hạng mục R=45**, mẫu R=30 đã bị ghi đè.

Bằng chứng: [sau lưu vào #1](./evidence-hv02/1019-i02-create-new-overwrites.jpg), [danh sách chỉ còn 1 mẫu R=45](./evidence-hv02/1019-i02-only-one-item.jpg).

**Nguyên nhân:** handler đặt ID con và ID cha về `undefined`; thay đổi prop kích hoạt effect tải dữ liệu. `loadHV02WorkItem(projectId, undefined)` lại lấy hạng mục gần nhất, đặt ID #1 trở lại. Hành động tạo mới bị diễn giải thành mở gần nhất.

**Yêu cầu sửa:** Phân biệt rõ ý định `create` và `open(id)`; tạo mới không được đi qua nhánh khôi phục gần nhất hoặc localStorage cũ. Hoàn tất khởi tạo một lần cho đúng ý định; ngăn kết quả tải bất đồng bộ cũ ghi vào phiên mới. Lần lưu đầu của phiên tạo mới phải dùng thao tác thêm, chỉ sau khi thêm thành công mới gắn ID mới.

**Điều kiện đóng:** Có test component/browser bấm đúng nút “+ Tạo mới”, tạo R=30 và R=45 trong cùng công trình, nhận hai ID; mở từng ID từ danh sách, sửa mẫu thứ hai và xác nhận mẫu thứ nhất vẫn nguyên. Lặp ở cả cửa vào từ Gallery và từ danh sách hồ sơ. Test gọi riêng `saveHV02ToWorkItem` hai lần không chứng minh nút này hoạt động.

## 4. I03-R1 — P1: Chưa kiểm chữ ký và toàn bộ thông số khi tải lại

**Vị trí:** `contextStorage.ts:245`, `:290`, `:344–383`; `HV02InteractiveGuide.tsx:394`.

Các điểm được xác nhận từ mã và ca độc lập:

- Khi lưu, `data.confirmationSignature` có sẵn được giữ nguyên. UI vẫn tự ghép chuỗi chỉ có R/r/thời gian, nên không dùng định dạng đủ ROT/GAP/THK vừa bổ sung.
- Hàm sinh chữ ký nhận vật liệu nhưng không đưa hai mã vật liệu vào định danh.
- Cả hai nhánh tải chỉ chạy engine với R/r/ron/boolean. Không truyền độ dày/góc xoay, không đối chiếu chữ ký với dữ liệu. Báo cáo Gemini nói “tự động thẩm định lại chữ ký” chưa đúng mã hiện tại.

File [hv02-integration-recheck.test.ts](./hv02-integration-recheck.test.ts) tạo hồ sơ xác nhận bằng chính hàm lưu rồi kiểm hàm tải:

| Ca | Mong đợi | Hiện tại |
| --- | --- | --- |
| Dữ liệu không đổi | Giữ xác nhận | Đạt |
| Đổi R từ 30 thành 45, giữ xác nhận cũ | Hạ nháp, bỏ chữ ký | Không đạt: vẫn `true` |
| Đổi đá sáng, giữ xác nhận cũ | Hạ nháp, bỏ chữ ký | Không đạt: vẫn `true` |
| Độ dày thật thành 0mm | Hạ nháp | Không đạt: vẫn `true`, vì engine tải dùng mặc định 18mm |

Đây là kiểm tra hợp đồng dữ liệu, không khẳng định người dùng đã tạo các hồ sơ lệch này bằng UI thông thường. Chốt hạ xác nhận lúc sửa ô nhập và hạ nháp khi import JSON vẫn cần giữ.

**Yêu cầu sửa:** Có một snapshot/fingerprint có phiên bản cho toàn bộ tham số chi phối viên đá (R/r, góc xoay, ron, độ dày, hai vật liệu và các tham số gia công/hướng vân khi hỗ trợ). Dùng duy nhất lớp nghiệp vụ để tạo và kiểm nó; thời điểm xác nhận là trường riêng, không thay cho dấu vân tay dữ liệu. Không cần chữ ký mật mã hay cơ chế chống giả từ máy chủ cho app offline này.

Khi tải: kiểm schema/giá trị đầy đủ, truyền cùng bộ đầu vào vào engine như khi lưu, đối chiếu snapshot xác nhận; mismatch hoặc không đủ bằng chứng thì hạ nháp. Cut list chính thức phải được tạo lại hoặc loại bỏ nhất quán, không để hồ sơ đã bị hạ nháp vẫn được danh sách gộp xuất phôi cũ. UI nhận trạng thái chuẩn hóa từ lớp nghiệp vụ, không tự báo “đã xác nhận” chỉ dựa vào boolean yêu cầu.

**Điều kiện đóng:** Bốn ca trên đạt; bổ sung đổi góc/ron, sai schema và cả đường tải gần nhất. Giữ các ca cũ về ron, hai công trình và phôi không tin đầu vào.

## 5. I05-R1 — P2: “Thước Y” đang đo trục X

**Vị trí:** `src/engine/math/hv02PrintTiling.ts:292–301`.

Thước mới có `width=35mm`, `height=9mm`, dải chuẩn `30×6`, các tick chạy `x=0…30` và `y1=0`. Đây là một thước ngang 30mm. Thước X 100mm cũng nằm ngang, nên không còn chuẩn kiểm theo chiều dọc. Đổi nhãn thành Y không đổi phương đo.

Bằng chứng: [hai thước đều ngang](./evidence-hv02/1019-i05-horizontal-y-ruler.jpg). Yêu cầu kiểm cả X/Y nằm ở mục 8 và quyết định phạm vi của [đặc tả đã duyệt](../superpowers/specs/2026-10-18-cam-nang-hinh-hoc-thuc-hanh-design.md).

**Yêu cầu sửa:** Giữ một vạch chuẩn dọc thật, ví dụ đặt dải Y ở khoảng trống bên phải khung vẽ, hoặc dùng ô chuẩn có hai cạnh vuông góc ghi rõ kích thước. Giữ khung vật lý 240×135mm và footer trong A4; không thu nhỏ dưỡng để lấy chỗ. Không yêu cầu cố định thiết kế thước bằng một loại SVG cụ thể.

**Điều kiện đóng:** Đo được chuẩn theo hai phương vuông góc; nộp lại hai bộ 30/12, 60/50, số trang thực, kiểm vùng chữ và tỷ lệ hình. Thợ kiểm cả hai chiều bằng thước thép trên giấy trước khi cắt dưỡng.

## 6. Ghi chú chất lượng, không thêm điểm chặn riêng

- `lineLen` hiện là `ceil(2 × hypot(...))`, chưa phải chiều dài thực như báo cáo. Ví dụ OE=12 có dash=24. Dùng chiều dài thực hoặc `pathLength` chuẩn hóa để nét bắt đầu vạch ngay, tránh khoảng chờ đầu nét. Các nút tốc độ/pause đã được ghi nhận đạt ở trên.
- Hai ca I04 mới của Gemini tự khai báo phép chia và `toSvgY` trong test; chúng vẫn xanh nếu renderer sai. Chuyển sang kiểm DOM/renderer thật. Ca I05 kiểm có chuỗi CSS không thay cho đo bố cục browser/PDF.
- Test thường đang ghi đè hai HTML bằng chứng. Nên chuyển việc tái sinh sang script rõ tên hoặc thư mục tạm; lượt chạy này không phát sinh diff ở hai file vì nội dung trùng bản đã commit.
- Không dùng “98/98 xanh” làm bằng chứng đủ cho nhiều mẫu/công trình, điện thoại thật hay độ chính xác máy in. Những mốc đã đạt R2 vẫn giữ nguyên.

## 7. Lệnh giao lại Gemini trong Antigravity

Tiếp tục tại `D:\thoda-cad-pro`, nhánh hiện tại; **chỉ sửa I02-R1, I03-R1, I05-R1 và thêm kiểm thử chứng minh trực tiếp**. Không mở rộng mẫu hoặc thay kiến trúc ngoài phạm vi cần thiết.

1. Ưu tiên ngăn ghi đè khi tạo mới; nộp bằng chứng hai hoa văn cùng công trình qua UI.
2. Hoàn thiện xác nhận gắn với snapshot và kiểm đầy đủ dữ liệu tải lại; giữ nguyên bốn ca Control mới, không skip/xóa để báo xanh.
3. Khôi phục chuẩn in theo hai chiều, giữ bố cục đã hết tràn; bổ sung test renderer cho animation và kiểm trên điện thoại.
4. Chạy toàn bộ test, typecheck, lint, build; nêu chính xác số đạt/không đạt, giới hạn còn lại. Có thể tạo checkpoint trên nhánh hiện tại, nhưng **chưa merge/push master và chưa deploy Vercel** trước khi Control phúc tra lại.

Control chưa có kênh gửi trực tiếp vào Antigravity; chủ dự án chuyển file này cho Gemini. Dưỡng vẫn dùng thử giấy/bìa và ráp khô có kiểm thước; bản phúc tra này chưa cho phép dùng nhãn xác nhận hiện tại làm căn cứ phát lệnh cắt đá.
