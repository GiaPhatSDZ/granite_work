# Control kiểm định checkpoint HV02 — tích hợp hồ sơ và thao tác

Ngày 19/10/2026. Kiểm tra nhánh `codex/hv02-r2-verified`, commit `9aeeed7`, đối chiếu báo cáo tiến độ đính kèm và [quyết định R2](./2026-10-18-control-hv02-r2-acceptance.md).

**Kết luận: giữ nguyên mốc đã đạt của các bản vá R2; ghi nhận checkpoint và việc giữ số OA=30.31 cm. Chưa nghiệm thu hoàn tất C10/C11 hoặc quyền xuất lệnh cắt chính thức. Có lỗi thao tác lưu nháp/xác nhận và mở lại hạng mục cần sửa trước phát hành.**

Control chỉ bổ sung tài liệu, bằng chứng và ca kiểm tra; không sửa mã ứng dụng, không commit/push/deploy.

## 1. Bằng chứng đã xác minh

- Nhánh hiện tại và hai commit `bc98bdb`, `9aeeed7` đúng như báo cáo. Working tree sạch tại thời điểm bắt đầu phúc tra, trước khi Control thêm tài liệu/test.
- `npm test`: **87/87 tests đạt, 10 test files**, gồm 17 ca Control cũ. Commit tích hợp không thêm test mới cho các hàm lưu/tải HV02 hoặc luồng UI vừa bổ sung.
- Sau khi thêm hai ca hợp đồng lưu/tải của Control, chạy toàn bộ `npm test -- --reporter=dot`: **87 đạt, 2 không đạt, tổng 89 tests / 11 files**. Hai lỗi đúng các ca ở mục 3, bộ 87 ca cũ vẫn đạt.
- `npm run build`: TypeScript, Vite và PWA đạt; vẫn có cảnh báo bundle lớn hơn 500 kB.
- `npm run lint`: không có errors, có **11 warnings**. Một lệnh ghép đọc mã sau lint có exit 1 do mẫu đường dẫn `rg` không hợp lệ trên Windows; không quy exit đó cho linter.
- Đã có phân tách `finishedRidge = R` và `blankLength = ceil(R*10)/10`, nhãn gia công phân biệt ghép phẳng với nổi. Ghi nhận sửa vấn đề số hoàn thiện 30.31 bị đổi thành 30.4 trước đây.
- Đã có hai HTML dưỡng 30/12 và 60/50, nhãn mặt A, mã bài, bảng đối chứng. Chưa có biên bản thợ đo bản giấy và ráp dưỡng tại xưởng.

Đã tạo công trình QA cục bộ `CONTROL-QA-HV02-2026-10-19` trên origin localhost riêng, lưu hạng mục HV02 R=40/r=12 để thử. Không chỉnh hồ sơ công trình thực của người dùng. Hạng mục thử được giữ lại để đối chiếu nếu cần.

## 2. Các lỗi cần sửa

### I01 — P1: Lưu nháp/hủy xác nhận không hạ trạng thái trên màn hình

**Vị trí:** `src/components/guide/HV02InteractiveGuide.tsx:329–377`, nút xác nhận ở dòng 618–649.

Tái hiện trên bản production:

1. Chọn công trình QA, mở HV02, nhập R=40/r=12.
2. Bấm “Xác nhận số đo công trình”: lưu hạng mục #1 và giao diện chuyển thành “ĐÃ NGHIỆM THU”.
3. Bấm “Đã xác nhận (Bấm để đo lại)”.
4. Giao diện báo **“Đã lưu nháp hồ sơ HV02”**, nhưng vẫn hiện **“ĐÃ NGHIỆM THU: Đủ điều kiện xuất lệnh cắt chính thức tại xưởng”** và nút vẫn là “Đã xác nhận”.

Nguyên nhân: `handleSaveToProject(false)` lưu payload `isConfirmed:false` và không có cut list, nhưng chỉ cập nhật state `isConfirmed` trong nhánh `if (confirm)`. Không có nhánh hạ state khi lưu nháp. Cờ này tiếp tục điều khiển nhãn và tiêu đề lệnh cắt trong màn hình hiện tại.

Bằng chứng: [ảnh sau thao tác đo lại](./evidence-hv02/1019-confirm-draft-mismatch.jpg). Dòng thông báo nháp tồn tại ngắn; chuỗi thao tác và trạng thái đã được đọc trực tiếp từ accessibility tree sau mỗi lần bấm.

**Điều kiện đóng:** lưu nháp hoặc bấm đo lại phải hủy xác nhận nhất quán trên state, DB, localStorage, thẻ viên, in và sao chép. Kiểm tra cả lưu thành công và lỗi lưu; chỉ báo thành công sau khi ghi thành công. Có integration/browser test xác nhận → lưu nháp → xuất bản nháp → xác nhận lại.

### I02 — P1: Hạng mục HV02 đã lưu chưa mở lại qua đúng luồng công trình

**Vị trí:** `src/App.tsx:794–798`, chỗ dựng modal ở dòng 3733–3741; `CraftsmanWizard.tsx:229`; `HV02InteractiveGuide.tsx:99–166`; `contextStorage.ts:295–314`.

Hai vấn đề đã quan sát trên UI:

- Lưu HV02 thành công, đóng cẩm nang rồi mở “Hồ Sơ & Phiếu Cắt”: danh sách vẫn **0 hạng mục**. Reload app mới thấy hạng mục R=40 vừa lưu. Chưa có callback/luồng làm mới danh sách công trình sau khi HV02 lưu.
- Trong danh sách đã tải lại, chọn hạng mục “Hoa văn sao 8 cánh HV02 (R=40 cm)” và bấm “Mở & Sửa”: app báo đã khôi phục thành công nhưng vẫn ở **màn hình chọn mẫu**, không mở bài HV02 với số đo và bước tương ứng. Handler `hoa_van_3d` chỉ đọc `starType/starRadius` kiểu cũ; không đọc `hv02Draft`. Cả hai nơi dựng modal chưa truyền ID hạng mục cần mở.

Hàm `loadHV02WorkItem` có tham số ID nhưng khi ID chỉ định không tồn tại/sai công trình, nó lại tự lấy hạng mục HV02 mới nhất. Ca Control yêu cầu ID=999 nhưng nhận ID=22 với số đo khác. Không được thay hạng mục người thợ chọn bằng một hạng mục khác rồi báo khôi phục thành công.

Bằng chứng UI: [màn hình sau “Mở & Sửa”](./evidence-hv02/1019-restore-wrong-route.jpg). Ca API được cung cấp trong file test bên dưới.

**Điều kiện đóng:**

- Từ danh sách mở đúng modal HV02 bằng projectId + workItemId; phục hồi R/r, phương pháp, bước, trạng thái và phiên bản đúng hạng mục đó.
- Lưu xong danh sách/cut sheet được làm mới ngay, không yêu cầu reload.
- Khi ID được chỉ định bị mất hoặc sai chủ sở hữu, trả lỗi/không tìm thấy; chỉ dùng lựa chọn “gần nhất” khi người dùng thực sự yêu cầu và không chỉ định ID.
- Có “Tạo hạng mục HV02 mới” để tạo hai hoa văn khác nhau trong cùng công trình mà không ghi đè nhau. Test hai hạng mục và hai công trình, không chỉ một key theo projectId.

### I03 — P1: Lớp lưu hồ sơ tin cờ xác nhận và danh sách phôi truyền vào

**Vị trí:** `src/features/contextLibrary/contextStorage.ts:246–288`.

`saveHV02ToWorkItem` hiện dùng `generatedCutList: data.isConfirmed ? cutPieces : []`. Hàm không đánh giá hình học, điều kiện ron, nguồn số đo, chữ ký hoặc mối liên hệ giữa phôi và đầu vào.

Ca độc lập đã tái hiện ở lớp hàm: R=30/r=12, ron=2 mm, `isConfirmed:true`. Engine báo không được xuất phiếu xác nhận, nhưng hàm lưu vẫn ghi **16 viên** vào `generatedCutList` nếu nhận các viên danh nghĩa. Giao diện hiện có chốt chặn ron trước nút xác nhận; đây là lỗi hợp đồng lớp lưu được tái hiện bằng test, không phải khẳng định đã bấm vượt chốt đó trên UI.

`confirmationSignature` hiện được ghép từ R/r và thời gian trong component. Nó không bao phủ toàn bộ các tham số và không được xác minh khi dùng/tải phôi. Chữ ký hiển thị chỉ là nhãn nếu chưa có quy tắc kiểm tra sự khớp dữ liệu.

**Điều kiện đóng:** hàm lưu/tải dùng dữ liệu chuẩn hóa, tự đánh giá lại và tạo lại phôi từ đúng đầu vào. Chỉ có cut list chính thức khi đủ điều kiện mô hình và xác nhận còn hiệu lực cho toàn bộ số đo/cấu tạo/vật liệu; không tin danh sách phôi hoặc boolean độc lập. Dữ liệu nhập JSON được hạ xác nhận là một bước đúng, cần thêm kiểm tra schema/giá trị và đường mở lại đúng hạng mục.

### I04 — P2: Hướng dẫn động đã thêm hiệu ứng nhưng chưa hoàn thành hợp đồng thao tác

**Vị trí:** `HV02InteractiveGuide.tsx:263–277`, `:784–787`, `:865–881`.

- Hiệu ứng nét luôn dài 1.2 giây, dù chọn 0.25×/0.5×/1×; lựa chọn tốc độ mới đổi thời gian chuyển bước.
- Keyframe dùng dashoffset cố định 400 trong khi dash length tính riêng theo từng đoạn. Chưa có tiến trình vạch chuẩn hóa theo chiều dài thực.
- Khi chuyển bước thủ công lúc đang dừng, nét mới có animation ở trạng thái paused ngay đầu. Cần phân biệt xem tĩnh một bước hoàn chỉnh với pause giữa nét đang chạy, để người thợ không phải bấm play mới nhìn được đầy đủ đoạn cần vạch.
- Lời mô tả nói Y hướng lên; tọa độ các đường/điểm vẫn đưa Y dương trực tiếp vào SVG (đi xuống). Cần cùng hệ trục/mặt nhìn hoặc phép chuyển hệ nhất quán cho hình và nhãn.

Các điểm này được xác định từ mã hiện tại, chưa có ca browser điều khiển từng khung hình cho pause trong lượt này. Gemini cần nộp test tốc độ/tiến trình/tiếp tục đúng vị trí và ca xem từng bước không phát.

### I05 — P2: Khung in đã giữ 135 mm, footer đang vượt trang A4

Đã đo HTML `workshop-jig-30-12.html` trên trình duyệt: chiều cao trang khoảng 210 mm, khung vẽ khoảng 135 mm, nhưng đáy footer vượt đáy trang khoảng **0.525 mm** ở cả 4 trang. Việc khóa shrink đã giữ khung, nhưng tổng header + thước + hình + footer + lề chưa vừa trang.

Đây là lỗi bố trí phần chữ, khác lỗi co tỷ lệ hình đã được đóng ở R2. Chưa khẳng định máy in nào sẽ cắt chữ hay đẩy sang trang sau; cần kiểm tra PDF/print preview thực và dành đủ vùng nội dung trong A4. Không được khắc phục bằng việc thu nhỏ dưỡng.

## 3. Ca kiểm tra Control bổ sung

File [hv02-storage-control.test.ts](./hv02-storage-control.test.ts) dùng mock bảng Dexie để kiểm hợp đồng lưu/tải, không ghi dữ liệu thực:

1. Ron dương chưa được hỗ trợ không được tạo cut list đã xác nhận: **không đạt**, đang lưu 16 viên.
2. Yêu cầu một ID cụ thể không được tự thay bằng ID mới nhất: **không đạt**, đang trả hạng mục khác.

Lệnh:

```powershell
npm test -- docs/reviews/hv02-storage-control.test.ts --reporter=verbose
```

Bộ 87 ca trước đó vẫn đạt khi chạy lúc bắt đầu. Các ca mới được thêm sau; không dùng báo cáo 87/87 để mô tả độ bao phủ các đường lưu/tải mới. Nếu sửa API, có thể điều chỉnh cách gọi test nhưng phải giữ nguyên điều kiện nghiệp vụ; không skip/xóa để lấy màu xanh.

## 4. Lệnh giao Gemini tiếp theo

Tiếp tục trên nhánh `codex/hv02-r2-verified`; không mở rộng mẫu và không gộp master/deploy trong lượt này.

1. Sửa I01–I03 thành một luồng dữ liệu thống nhất: tạo mới, nhập số, lưu nháp, xác nhận, hủy, mở lại đúng ID. Dùng đầu ra chuẩn từ lớp nghiệp vụ cho cả state và DB. Gắn các callback/cập nhật danh sách ở App/Wizard đầy đủ.
2. Bổ sung kiểm tra tích hợp cho vòng đời thật: hai hạng mục khác nhau trong một nhà, hai nhà, lưu và mở lại từ danh sách, hủy xác nhận rồi sao chép/in, export/import rồi xác nhận lại. Test helper toán riêng không bao phủ những thao tác này.
3. Hoàn thiện I04 và sửa bố trí I05. Nộp bản in/PDF có số trang thực, vùng chữ nằm trong A4 và tỷ lệ hình giữ nguyên; nộp bằng chứng pause/tốc độ thật trên màn hình điện thoại.
4. Báo lại từng I01–I05 đã sửa ở đâu, ca kiểm tra nào chứng minh, phần nào còn giới hạn. Không gọi toàn bộ C10/C11 hoàn tất chỉ vì đã có hàm lưu và CSS animation.

Hai bộ dưỡng 30/12 và 60/50 có thể dùng để **thử trên giấy/bìa**, kiểm bằng thước thật và ráp thử theo nhãn hai tay. Chưa dùng trạng thái “ĐÃ NGHIỆM THU” của bản hiện tại để phát lệnh cắt đá. Việc thử dưỡng không đồng nghĩa nghiệm thu luồng hồ sơ.

Control chưa có kênh gửi trực tiếp vào Antigravity. Chủ dự án chuyển file báo cáo này cho Gemini để thực hiện.
