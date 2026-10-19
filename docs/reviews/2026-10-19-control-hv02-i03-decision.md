# Control: nghiệm thu phần sửa dữ liệu I03 và kiểm tra tích hợp

Ngày 19/10/2026 · Dự án `D:\thoda-cad-pro` · Nhánh `codex/hv02-r2-verified`.

**Quyết định: ghi nhận đạt các ca hạ nháp, làm sạch DB, kiểm schema/type và tái tạo phôi HV02 của I03-R1. Chưa cho phát hành bản tích hợp: còn hai lỗi đầu ra được tái hiện dưới đây. Không yêu cầu làm lại các phần I03 đã đạt.**

Mốc kiểm tra là **working tree trên `99f5454`**, gồm thay đổi chưa commit ở `src/App.tsx` và `src/features/contextLibrary/contextStorage.ts`. Artifact nói “working tree sạch” chưa đúng tại thời điểm Control kiểm tra. Control không sửa hai file ứng dụng, không commit/push/deploy.

## 1. Bằng chứng kiểm chứng mới

- `npm test -- --reporter=dot`: **113/113 đạt**, 14 files, gồm đủ 5 ca `hv02-confirmation-invalidation.test.ts`.
- Sau thêm một ca tương thích của Control: **113 đạt, 1 không đạt / 114 ca**, 15 files. [Log đầy đủ](./evidence-hv02/1019-i03-final-review-tests.txt).
- `npm run build`: TypeScript, Vite, PWA đạt; còn cảnh báo bundle >500 kB.
- `npm run lint`: 0 errors, 11 warnings.
- Đã thử bản production bằng công trình QA riêng `CONTROL-I03-EMPTY`, không sửa công trình thật.

Các phần đã sửa đúng:

1. Snapshot lệch hoặc chữ ký checkpoint cũ: hàm tải ghi lại cùng ID, hạ nháp, xóa chữ ký và `generatedCutList`. Không còn chỉ sửa object đọc ra từ Dexie.
2. Schema không hỗ trợ bị hạ xác nhận; runtime có kiểm `schemaVersion` và `type`.
3. Bộ đọc phôi HV02 tái tạo từ engine khi hợp lệ, trả rỗng khi không hợp lệ. Ca hợp lệ có 16 viên, ca hạ nháp có 0 viên.
4. Đường tải danh sách công trình quét các hồ sơ HV02, làm sạch DB mà không cần mở từng bài. Hai điểm gom phôi trong App đã gọi hàm nghiệp vụ.

Đây là ghi nhận các ca storage/nghiệp vụ và đường mã đã kiểm tra. Chưa giả lập lỗi đĩa/IndexedDB, chưa thực hiện toàn bộ kiểm tra điện thoại/offline trong lượt này.

## 2. G01 — P1: “Toàn bộ phôi dự án” tự lấy mẫu chiếu nghỉ khi danh sách hợp lệ rỗng

**Vị trí:** `src/App.tsx:606–616`, đặc biệt `return landingResult.cutPieces` sau khi gom phôi công trình.

Tái hiện UI:

1. Tạo công trình `CONTROL-I03-EMPTY`, chưa lưu hạng mục nào.
2. Vào chế độ kỹ thuật → “5. Xếp Phôi Slab & Xưởng”. Nguồn đang chọn **“Toàn bộ phôi dự án”**.
3. App vẫn xếp **3 tấm**, gồm “Phôi Nhân Đen … 56.8×56.8cm”, dù hồ sơ công trình có **0 hạng mục** và phiếu gộp báo không có phôi.

Bằng chứng: [nguồn dự án nhưng hiện phôi mẫu](./evidence-hv02/1019-i03-empty-project-nesting.jpg), [hồ sơ thực có 0 hạng mục](./evidence-hv02/1019-i03-zero-workitems.jpg).

Nhánh fallback này có từ trước bản vá I03, không phải lỗi mới do Gemini thêm trong lượt này. Tuy nhiên khi I03 vừa hạ nháp toàn bộ phôi HV02, `allProjPieces=[]` cũng rơi vào đúng nhánh đó. Vì vậy “hồ sơ không hợp lệ không có phôi để xếp” chưa đúng ở đầu ra màn hình. Người thợ có thể xuất CAD của một mẫu không thuộc công trình.

**Yêu cầu:** nguồn `project_all` phải trả đúng danh sách đã kiểm, kể cả `[]`. Mẫu chiếu nghỉ chỉ dùng khi thợ chọn nguồn chiếu nghỉ. Hiển thị trạng thái không có phôi hợp lệ và ngăn xuất CAD/lệnh cắt từ mẫu tự chèn khi nguồn dự án rỗng; không tạo dữ liệu thay thế.

**Điều kiện đóng:** công trình trống, công trình chỉ có HV02 nháp và công trình vừa bị hạ xác nhận đều có 0 phôi/0 tấm ở nguồn dự án. Nguồn chiếu nghỉ chọn riêng vẫn hoạt động. Test phải kiểm đường dùng của App hoặc thao tác UI, không chỉ kiểm helper trả `[]`.

## 3. G02 — P2: Bộ lọc HV02 loại nhầm các mẫu sao khác cùng category

**Vị trí:** `src/features/contextLibrary/contextStorage.ts:508–528`; nút lưu luồng cũ tại `src/App.tsx:2877–2883`.

Điều kiện `item.category === 'hoa_van_3d' || Boolean(hv02Draft)` đưa mọi mẫu sao vào kiểm HV02. Trong khi luồng kỹ thuật sao 3/4/5/6 cánh đang lưu cùng category với đầu vào `{starType, starRadius, starThickness}`, không có `hv02Draft`. Helper trả `[]` cho các mẫu đó.

Tái hiện UI sau bước G01:

1. Chọn “Hoa Văn Sao 3D” → “Sao 4 Cánh La Bàn”, R=40.
2. Bấm “Lưu Bộ Hoa Văn Sao 3D Vào Dự Án”; app báo lưu thành công.
3. “Hạng Mục Đã Lưu” có một mẫu sao 4 cánh, **2 chi tiết phôi**.
4. “Phiếu Xẻ Gộp Xưởng” lại báo **“Chưa có phôi cắt nào”**.

Bằng chứng: [hồ sơ có 2 phôi](./evidence-hv02/1019-i03-legacy-stored-pieces.jpg), [phiếu gộp trống](./evidence-hv02/1019-i03-legacy-combined-empty.jpg).

Ca [hv02-legacy-cutlist-compatibility.test.ts](./hv02-legacy-cutlist-compatibility.test.ts) dùng chính engine sao 4 cánh để tạo bản ghi giống luồng UI: **không đạt**, hai phôi đã lưu thành mảng rỗng qua helper mới. Đây là lỗi tương thích do mở rộng bộ lọc trong bản vá lần này; không phải quay lại lỗi chữ ký HV02.

**Yêu cầu:** phân loại đúng loại hồ sơ/bài trước khi kiểm. Áp hợp đồng HV02 cho hồ sơ HV02; không coi mọi `hoa_van_3d` là HV02. Với mẫu khác, giữ đường nghiệp vụ phù hợp. Nếu một nhánh chưa được hỗ trợ/kiểm định, phải khóa rõ thao tác xuất/lưu lệnh cắt và nêu lý do, không báo lưu phôi thành công rồi âm thầm bỏ khỏi phiếu gộp.

Ca tương thích không phải chứng nhận hình học hoặc mài nổi của sao 4 cánh. Nếu chọn ngừng hỗ trợ có chủ đích, có thể đổi ca sang kiểm trạng thái chặn rõ ràng của API/UI mới; giữ điều kiện không làm mất phôi âm thầm, không đơn thuần sửa expected thành `[]`.

## 4. Chỉ thị giao Gemini tiếp theo

Chỉ xử lý **G01 và G02**, giữ thành quả của I03-R1 và các ca cũ:

1. Loại bỏ fallback mẫu ở nguồn toàn công trình; bổ sung ca trống/nháp/hạ xác nhận trên đường App dùng thật.
2. Tách kiểm HV02 khỏi các mẫu sao khác hoặc nêu trạng thái không hỗ trợ rõ ràng. Đối chiếu số phôi giữa hồ sơ, phiếu gộp và xếp phôi.
3. Kiểm bộ hồ sơ hỗn hợp gồm HV02 hợp lệ, HV02 nháp, sao khác và một hạng mục không phải hoa văn; số phôi/nguồn không được lẫn nhau.
4. Chạy toàn bộ test, typecheck, lint, build; checkpoint trên nhánh hiện tại. Không push master/deploy trước khi Control đóng hai điểm tích hợp này.

Control đã thêm báo cáo, ảnh, log và một ca kiểm tra tương thích. Chưa có kênh chuyển trực tiếp vào Antigravity; chủ dự án chuyển file này cho Gemini. Quyết định nghiệm thu dữ liệu I03 không thay thế bước thử dưỡng giấy/bìa và đo kiểm tại xưởng.
