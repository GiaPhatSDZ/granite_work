# Control phúc tra HV02 — vòng 2

Ngày 18/10/2026. **Kết luận: ghi nhận các sửa lỗi đã đạt kiểm tra; chưa nghiệm thu bản hiện tại để phát hành hoặc dùng phiếu làm lệnh cắt.**

Nguồn: báo cáo Antigravity `BAO_CAO_NGHIEM_THU_LAI_CONTROL_C01_C11.md`, mã đang nằm trong working tree tại `D:\thoda-cad-pro`, [kiểm định vòng 1](./2026-10-18-control-hv02-review.md) và đặc tả đã giao. Control chỉ bổ sung kiểm tra/bằng chứng/tài liệu, không sửa mã ứng dụng, không commit/push/deploy.

## 1. Kết quả đã xác minh lại

- `npm test` trước khi thêm các ca vòng 2: **83/83 tests đạt, 9 test files**. Bộ 13 ca Control cũ vẫn có trong lần chạy này và đều đạt.
- `npm run build`: đạt TypeScript, Vite và sinh PWA Service Worker. Vite vẫn cảnh báo bundle lớn hơn 500 kB.
- `npm run lint`: exit 0, **12 warnings**, không có errors. Công cụ thực chạy là oxlint. Một phần warnings thuộc mã cũ; không coi tất cả là lỗi của đợt sửa này.
- Đã thử bản production trên localhost: mở HV02 → tab Tại công trình → nhập R=0. **Ứng dụng mất toàn bộ giao diện**, có TypeError trong console.
- Đã xuất HTML in trực tiếp từ module hiện tại với R=60/r=50; kiểm tra cả khai báo SVG và kích thước hiển thị thật trên trình duyệt. **Hình dưỡng chỉ còn 64.7124% tỷ lệ so với thước kiểm trên cùng trang.**
- Bổ sung [hv02-control-round2.test.tsx](./hv02-control-round2.test.tsx): **4 ca mới đều thất bại**, thuộc 3 nhóm lỗi dưới đây. Không sửa 13 ca cũ.
- Lần chạy toàn bộ cuối cùng `npm test -- --reporter=dot`: **83 đạt, 4 không đạt, tổng 87 tests / 10 files**. Các lỗi đều đúng ba nhóm đã tái hiện, không có lỗi mới trong bộ 83 ca trước đó.

Sau khi có file kiểm tra vòng 2, `npm test` toàn bộ sẽ chạy thêm các ca mới. Kết quả 83/83 là của thời điểm trước khi thêm file; không dùng số đó để mô tả bộ kiểm tra mở rộng hiện tại.

## 2. Ba vấn đề chặn nghiệm thu

### R2-01 — P1: Nhập số không hợp lệ làm trắng toàn bộ ứng dụng

**Liên quan C03. Vị trí:** `src/components/guide/HV02InteractiveGuide.tsx:153–177` và phần nội dung bước tại dòng 614, 691.

Module toán đã đúng khi trả `stepsMethodA=[]`, `stepsMethodB=[]` cho dữ liệu sai. Tuy nhiên giao diện vẫn lấy `activeSteps[0]`, rồi gọi `currentStep.targetLines` trong useMemo. Khi R=0, r vượt ngưỡng sao lõm, hoặc thợ xóa một ô để gõ lại, `currentStep` không tồn tại và React ngừng render.

**Tái hiện đã làm trên bản production:**

1. Mở app, mở Cẩm nang HV02.
2. Chọn “1. Tại công trình”.
3. Đổi R từ 30 thành 0.
4. Trang trắng; console: `TypeError: Cannot read properties of undefined (reading 'targetLines')`.

Bằng chứng: [console JSON](./evidence-hv02/round2-r0-error.json), [ảnh sau lỗi](./evidence-hv02/round2-r0-crash.jpg). Hai ca render của Control với R=0/r=12 và R=30/r=28 cũng tái hiện được lỗi.

**Yêu cầu sửa:** xử lý trạng thái không có hình/bước trong mọi useMemo và mọi nhánh JSX; vẫn giữ các ô nhập và thông báo để thợ sửa lại. Đầu vào đang trống cần có trạng thái nhập dở thay vì phá màn hình. Đổi từ không hợp lệ về hợp lệ phải phục hồi ngay, không cần reload. Kiểm tra thật trên trình duyệt cả xóa ô, gõ từng ký tự, số âm, eo vượt ngưỡng và đổi phương pháp khi không có hình.

### R2-02 — P1: In ghép trang vẫn làm sai tỷ lệ 1:1 với eo sao rộng

**Liên quan C05. Vị trí:** `src/engine/math/hv02PrintTiling.ts:115–119`, phần chia trang ở đầu hàm và thước kiểm tại dòng 215–241.

Ca **R=60 cm, r=50 cm** hợp lệ vì 50 < 60 cos22.5°. HE=191.341716 mm. Module sinh SVG của hình với `height="140mm"`, nhưng chiều cao viewBox là **216.341716** đơn vị. Chiều rộng là 240 mm cho 240 đơn vị. Với cách fit mặc định của SVG, hình bị thu nhỏ đều theo hệ số nhỏ hơn:

`min(240/240, 140/216.341716…) = 0.6471243848406507`.

Trong khi đó, hai thước kiểm là SVG riêng nên vẫn giữ kích thước đúng. Thợ có thể kiểm thước 10 cm thấy đúng nhưng dưỡng đang bị thu nhỏ. Đường OA ghi 60 cm được vẽ tương đương khoảng **38.8275 cm** khi xuất ở 100%; đây không phải sai số vài phần mười mm.

**Đo trên trình duyệt của chính HTML xuất từ module:** thước 100 mm rộng 377.9464 px; đường bao rộng 1467.4701 px cho nhịp danh nghĩa 600 mm. Tỷ lệ giữa chúng là **0.647124359**, khớp phép tính. Xem [số đo DOM](./evidence-hv02/round2-print-scale.json), [ảnh bản in](./evidence-hv02/round2-print.jpg), [HTML kiểm định](./evidence-hv02/round2-print-r60-r50.html).

Script [generate-hv02-print-evidence.mjs](./generate-hv02-print-evidence.mjs) lấy đúng hai module TypeScript hiện tại để xuất bằng chứng; chỉ bỏ script tự gọi hộp thoại in, giữ nguyên hình và CSS. Đây là kiểm tra đầu ra HTML/SVG, chưa phải đo một bản giấy từ máy in vật lý.

**Yêu cầu sửa:** giữ 1 đơn vị hình học in bằng 1 mm ở mọi trang. Chia thêm hàng theo chiều cao khi cần; không thu nhỏ hình để vừa giấy. Clip mỗi ô in và bố trí dấu ghép, lề, nhãn theo cùng phép biến đổi. Thước kiểm phải kiểm được tỷ lệ của chính hình dưỡng. Test không chỉ đếm trang hoặc tìm chuỗi “thước kiểm”: cần đo ma trận/tỷ lệ hình thật và bao phủ đầy đủ đường bao cho R/r khác nhau, ví dụ 60/50, 100/80, hai tay S/T.

### R2-03 — P1: Nhánh sao 8 cánh cũ vẫn có thể xuất phôi thiếu rộng

**Liên quan C04 và C06. Vị trí:** `src/engine/math/fieldModules.ts:640–646` và hai phôi đá trong cùng nhánh.

Đã sửa eo từ 0.54R thành 0.4R và đạt ca R=30/r=12. Tuy nhiên nhánh cũ vẫn tính độc lập, dùng `round1` cho eo, cạnh sống và chiều rộng dải. Với **R=30.3 cm**, chính nhánh này xác định eo=12.1 cm, cần bề rộng **4.6304695316 cm**, nhưng xuất phôi rộng **4.6 cm**, thiếu khoảng **0.3047 mm**. Ca mới tái hiện trực tiếp trên các `cutPieces` được trả về.

Ngoài ra, nhánh vẫn có hướng dẫn mài sống 12–15° và canvas riêng; chưa thực hiện yêu cầu dùng cùng nguồn hình học cho sao ghép phẳng. Đổi một hệ số cho khớp ví dụ mặc định không bảo đảm các số lẻ khác đúng.

**Yêu cầu sửa:** đưa đường xuất sao 8 cánh phẳng cũ về cùng mô hình HV02 đã kiểm định hoặc chặn xuất gia công từ nhánh cũ và dẫn rõ sang bài mới. Nếu giữ nhánh nổi vật lý, phải đặt tên/phạm vi riêng và có cấu tạo phù hợp; không dùng hướng dẫn nổi để chứng nhận bài ghép phẳng. Phôi bao phải chứa hình với mọi số hợp lệ được cho xuất.

## 3. Đối chiếu C01–C11

| Mục | Kết quả vòng 2 | Phần còn cần hoàn thiện/kiểm chứng |
|---|---|---|
| C01 | Đạt các ca hình học đã kiểm | S/T đã phản chiếu thực; chỉ ghi nhận phạm vi tính hình, chưa thay nghiệm thu dưỡng thật tại xưởng |
| C02 | Đã thêm trạng thái xác nhận, hủy khi sửa số | Vẫn dùng một boolean để bật nhãn lệnh cắt; phải tách phạm vi hình danh nghĩa với thuật toán gia công đã đủ điều kiện, có phiên bản/nguồn số đo |
| C03 | Module từ chối dữ liệu sai đã đạt | Giao diện crash: R2-01, chặn nghiệm thu |
| C04 | Khổ HV02 làm tròn ra ngoài đã đạt ca cũ | Nhánh cũ vẫn hụt: R2-03. Kerf/chừa mài vẫn cộng chung vào hộp và dùng mặc định 3/1 mm; chưa mô tả phần chừa theo cạnh hoặc cho chỉnh trên màn hình HV02 |
| C05 | Đã thêm hai tay, trang ghép và dấu nối | R2-02: sai tỷ lệ với eo rộng; kiểm thử hiện tại chỉ đếm trang/chuỗi và giới hạn X, chưa kiểm tỷ lệ hình |
| C06 | Đã thống nhất eo ở ví dụ mặc định | Còn engine riêng, làm tròn sớm, hướng dẫn nổi; R2-03 |
| C07 | Chữ ký bản trả về và cập nhật draft cha đã sửa | Chưa có kiểm signature khi sử dụng phôi; nháp Wizard mới vẫn nạp số mẫu với aggregate measured. Cần test đường tạo mới → xác nhận ngay và đường nạp số mẫu → sửa một ô → xác nhận qua UI |
| C08 | Đã thêm bốn nhãn và bỏ tự điền cạnh thiếu | Ghi nhận sửa ở mã; chưa có browser test đầy đủ cho đổi bước/đổi hạng mục/khôi phục lựa chọn liên kết |
| C09 | Đạt: không làm tròn tọa độ hình ráp | Giữ ca tính diện tích từ polygon; bổ sung giao cạnh/phủ vùng khi mở rộng mẫu |
| C10 | Đã giữ nét cũ, thêm mã viên và chạm chọn | Vẫn chuyển bước bằng timer; chưa có nét được vạch dần hoặc pause giữa nét. Chú thích mới nói OA theo X nhưng hình bước vẫn dùng OA theo Y; cần thống nhất mặt nhìn |
| C11 | Đã thêm lưu localStorage theo projectId | Chưa có workItemId, phiên bản hoặc tích hợp hồ sơ Dexie/export/import. Không lưu currentStepIdx; mở lại luôn bước 0. Effect đổi project không nạp lại method. Không được báo đã phục hồi đầy đủ công việc theo công trình/hạng mục |

Một số vấn đề còn lại là phần chưa hoàn thiện phạm vi, không nằm trong 4 ca mới. Không nên dùng “4 tests đỏ” làm toàn bộ danh sách việc còn lại.

## 4. Chỉ đạo cho Gemini ở lượt sửa tiếp

1. Sửa R2-01 trước để người thợ luôn sửa được số nhập dở. Giữ 13 ca gốc; dùng 2 ca render bổ sung và thêm thao tác browser từ hợp lệ → sai → hợp lệ.
2. Sửa in R2-02 bằng chia trang theo hai chiều ở tỷ lệ vật lý cố định. Nộp SVG/HTML/PDF của 60/50, đo được tỷ lệ chính hình so với thước kiểm. Không giải quyết bằng cách ép r nhỏ đi hoặc giới hạn mẫu theo một ví dụ.
3. Đóng đường xuất sai của nhánh cũ R2-03. Kiểm thử cả màn hình thợ và kỹ thuật để không còn một cửa xuất khác cho cùng hình nhưng khác kích thước.
4. Hoàn thiện các phần còn lại trong bảng C02/C04/C07/C10/C11, hoặc đánh dấu rõ chưa hỗ trợ và giữ đầu ra ở dạng dưỡng/bảng danh nghĩa. Muốn báo “hoàn thành C01–C11” phải đáp ứng cả phần tích hợp, không chỉ ca toán.
5. Nộp báo cáo đúng bằng chứng: tên ca test phải trùng nội dung test thực; 13 ca gốc không chứa test UI in hoặc mã viên. Phân biệt 0 errors và warnings, không mô tả linter oxlint thành Biome/ESLint.

Lệnh chạy riêng các ca vòng 2:

```powershell
npm test -- docs/reviews/hv02-control-round2.test.tsx --reporter=verbose
```

Sau khi sửa, chạy toàn bộ tests và build, kiểm tra trình duyệt, lưu/khôi phục, in và bản dưỡng giấy. Không xóa/skip các kiểm tra để lấy kết quả xanh. Nếu refactor API, cập nhật cách gọi nhưng giữ nguyên điều kiện hành vi/hình học.

**Chưa push master hoặc deploy Vercel cho bản đang được phúc tra.** Có thể lưu checkpoint trên nhánh riêng; checkpoint không phải quyết định nghiệm thu. Control chưa gửi trực tiếp báo cáo vào Antigravity; chủ dự án chuyển đường dẫn file này cho Gemini.
