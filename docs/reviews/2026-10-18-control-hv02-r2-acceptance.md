# Control xác nhận các bản vá R2 và phạm vi nghiệm thu

Ngày 18/10/2026. Đối chiếu mã tại `D:\thoda-cad-pro`, báo cáo Gemini `BAO_CAO_PHUC_TRA_VONG_2_CONTROL_R2_01_R2_03.md`, [kiểm định vòng 2](./2026-10-18-control-hv02-round2-review.md) và đặc tả gốc.

## Quyết định

**Ghi nhận đạt ba ca sửa R2 trong phạm vi bằng chứng bên dưới. Cho phép Gemini lưu checkpoint trên nhánh kiểm thử riêng và chuẩn bị bộ dưỡng để thợ thử trên giấy/bìa. Chưa nghiệm thu toàn bộ HV02 hoặc C01–C11 để xuất lệnh cắt chính thức, gộp master hoặc deploy Vercel.**

Các phần còn lại trong bảng C01–C11 của vòng trước vẫn còn hiệu lực. Việc đạt 4 ca R2 không tự đóng các mục hồ sơ, bù gia công, phiên bản và hướng dẫn thao tác chưa hoàn thiện.

Control không sửa mã ứng dụng trong lượt này, không commit/push/deploy. HEAD khi kiểm tra vẫn là `53df165`; các thay đổi triển khai nằm trong working tree.

## Bằng chứng kiểm tra lại

| Kiểm tra | Kết quả thực chạy |
|---|---|
| `npm test` | **87/87 tests đạt; 10 files đạt** |
| 13 ca Control vòng 1 | Có trong lần chạy trên, đều đạt |
| 4 ca Control vòng 2 | Có trong lần chạy trên, đều đạt |
| `npm run build` | Đạt `tsc -b`, Vite, PWA Service Worker; bundle JS khoảng 1,334 MB trước gzip, vẫn có cảnh báo chunk >500 kB |
| `npm run lint` | Exit 0, không có errors, còn 12 warnings |
| Bản production tại localhost | Đã thử R=30 → R=0 → R=30, phục hồi không cần reload, không có lỗi console |
| HTML in từ module hiện tại, R=60/r=50 | 12 trang; tỷ lệ hình so với thước kiểm trên cả 12 trang xấp xỉ 1:1 |

Lượt build đầu tiên hết thời gian xét quyền tự động nên chưa thực thi. Thử lại một lần đã chạy và thành công; không coi lượt chưa chạy là bằng chứng build hoặc lỗi mã nguồn.

## Xác nhận từng bản vá

### R2-01 — Đạt ca nhập sai rồi phục hồi

`fallbackStep` và các chốt bảo vệ đã loại bỏ lỗi truy cập `targetLines` khi danh sách bước rỗng. Hai ca render sai số đã đạt. Trên bản production, nhập R=0 vẫn giữ được ô nhập và báo lỗi; nhập lại R=30 phục hồi bảng OA/OH/HE/OE/AE ngay. Console không có errors trong phiên thử.

Bằng chứng giao diện: [sau khi sửa lại số hợp lệ](./evidence-hv02/round3-recovered.jpg).

Chưa coi đây là bằng chứng cho toàn bộ mọi cách nhập bằng bàn phím điện thoại hoặc mọi loại dữ liệu lưu cũ; những phần đó cần tiếp tục nằm trong kiểm tra tích hợp.

### R2-02 — Đạt ca tỷ lệ SVG và phủ vùng của bộ dưỡng 60/50

Mỗi ô hình dùng 240 × 135 mm với viewBox có cùng kích thước; đã chia theo hai chiều, chồng lấn 25 mm. Ca R=60/r=50 sinh 3 cột × 2 hàng cho mỗi tay, tổng 12 trang. S/T có tọa độ phản chiếu tương ứng.

Control đo kích thước DOM của chính hình dưỡng và thước kiểm trên từng trang. Tỷ lệ tương đối đo được khoảng **1.00000735**, sai khác khoảng 0.000735% ở mức lượng tử hóa pixel của phép đo trình duyệt; không còn hệ số thu nhỏ 0.647124 của bản trước. Khai báo kích thước SVG/viewBox có hệ số 1 mm/đơn vị.

Đã lấy 861 điểm phân bố trên cả biên và trong mỗi tam giác S/T, đối chiếu hợp các vùng nhìn thấy sau clip của các trang: không thấy điểm mẫu nào bị mất ở cả hai tay. Đây là kiểm tra lấy mẫu trên bản render, không phải chứng minh mọi sai số của mọi máy in.

Bằng chứng:

- [HTML được xuất từ module hiện tại](./evidence-hv02/round3-print-r60-r50.html).
- [Số đo tỷ lệ và kiểm tra phủ vùng](./evidence-hv02/round3-print-proof.json).
- [Ảnh trang in](./evidence-hv02/round3-print.jpg).

Chưa có bản giấy từ máy in vật lý do thợ đo và ráp. Trước khi dùng dưỡng lấy dấu, vẫn cần kiểm thước X/Y trên giấy và đo các cạnh OA/OE/AE sau khi ghép trang.

Lưu ý bố trí: container hình bị flex thu chiều cao thực từ 135 mm xuống khoảng 129.85 mm trong bản render đã kiểm. Hình SVG giữ tỷ lệ, và ca lấy mẫu trên vẫn được phủ đủ nhờ lề/chồng trang. Cần dành đúng chỗ cho header/thước/footer và tránh shrink container để kiểm soát vùng in ổn định trên các trình duyệt, thay vì chỉ dựa vào khoảng chồng.

### R2-03 — Đạt ca khổ phôi rộng R=30.3, còn yêu cầu thống nhất số hoàn thiện

Nhánh cũ hiện xuất chiều rộng phôi **4.7 cm**, đủ chứa bề rộng 4.6304695316 cm theo chính eo 12.1 cm của ca này. Ca Control tương ứng đã đạt.

Tuy nhiên đây chỉ là xác nhận khổ phôi của ca đã nêu. Nhánh cũ vẫn tính riêng và đang dùng `ridgeLen = Math.ceil(R * 10) / 10` vừa cho phôi thô vừa cho số cạnh sống hoàn thiện/hướng dẫn dưỡng. Control đã gọi hàm hiện tại với R=30.31 và nhận:

```json
{"inputRadiusCm":30.31,"returnedRadiusCm":30.31,"finishedRidgeCm":30.4,"blankLengthCm":30.4}
```

Phôi thô có thể làm tròn ra ngoài; cạnh hoàn thiện OA phải giữ 30.31 cm. Không dùng cùng biến đã làm tròn phôi để thay số cạnh hoàn thiện trong hướng dẫn. Nhánh cũng còn nội dung mài sống 12–15° và canvas độc lập. Những phần này thuộc C06 đã nêu từ trước và chưa được đóng bằng ca kiểm khổ phôi 30.3.

## Phần việc tiếp theo giao Gemini

Không mở rộng thêm mẫu trong đợt hoàn thiện này. Giữ nguyên 17 ca Control đang đạt; kiểm tra hồi quy cùng bộ test toàn dự án sau mỗi thay đổi có liên quan.

1. **Đóng C02/C04/C06/C07 — nguồn số đo và đầu ra:** thống nhất đường xuất sao 8 phẳng theo một mô hình; giữ nguyên số hoàn thiện và tách khổ phôi thô; mô tả đúng phần chưa bù ron/chừa gia công. Phân biệt dữ liệu mẫu, số đo, xác nhận số đo và đủ điều kiện gia công. Kiểm chữ ký/phiên bản khi dùng phôi đã chốt; sửa số phải hủy hiệu lực cũ. Nếu chưa đủ thuật toán thì chỉ xuất bảng/dưỡng danh nghĩa có nhãn phù hợp.
2. **Hoàn thành C11 — hồ sơ công trình/hạng mục:** HV02 phải có workItemId, dữ liệu phiên bản, lưu vào hồ sơ chung và đi qua export/import; phục hồi cả phương pháp, bước đang làm và hạng mục tương ứng. Một key localStorage theo projectId chưa thay thế phần này. Không làm mất nháp của công trình trước khi đổi công trình.
3. **Hoàn thành C10 — thao tác dựng hình:** nét vạch tiến dần, pause dừng được giữa nét, mốc cũ được giữ; thống nhất hệ trục/mặt nhìn trong hình và lời hướng dẫn. Kiểm tra hai phương pháp cùng dựng một E và hai dưỡng đúng tay trên màn hình 360/390 px.
4. **Bộ kiểm thử tại xưởng:** xuất dưỡng giấy của 30/12 và 60/50, có nhãn phiên bản, O/A/E, mặt A/B, mã hai tay, vạch ghép và số đối chứng. Thợ đo lại, cắt dưỡng và ráp thử trước khi xét trạng thái “đã đối chiếu tại xưởng”.

Các hạng mục này đã nằm trong đặc tả và bảng vòng 2; không phải mở rộng sang danh mục 80 bài. Gemini cần báo rõ từng phần đã làm, chưa hỗ trợ, và bằng chứng thực chạy; không ghi toàn bộ HV02 hoàn tất khi mới đạt các ca toán.

## Lưu checkpoint và phát hành

- Gemini có thể tạo nhánh `codex/hv02-r2-verified` trong checkout hiện tại để giữ toàn bộ sửa đổi, kiểm tra lại diff rồi commit checkpoint. Không bỏ hay reset thay đổi đang có của người khác.
- Commit checkpoint không cấp quyền gộp `master`, push `master` hoặc deploy. Quyết định phát hành cần gắn với phạm vi sản phẩm thực tế sau khi hoàn tất các mục trên.
- Control chưa có kênh gửi lệnh trực tiếp vào Antigravity. Chủ dự án chuyển đường dẫn báo cáo này cho Gemini.
