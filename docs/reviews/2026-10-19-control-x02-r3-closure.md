# Control — Đóng X02-R3-01 và X02-R3-02

Ngày 19/10/2026. Nhánh `codex/craftsman-f01-f03`.

## 1. Quyết định

**NGHIỆM THU PHẦN SỬA HAI WORKFLOW X02-R3-01/02: ĐẠT.**

- **X02-R3-01 — CLOSED:** cung và cột cũ tạo hồ sơ riêng, không ghi đè nhau; đã kiểm cả hai chiều.
- **X02-R3-02 — CLOSED:** mở lại cùng ID nạp đúng snapshot đã lưu; lưu tiếp không reset form.
- Các ca giữ ID, cách ly công trình A/B và số lẻ F01 đã kiểm hồi quy và đạt.

**Chưa mở khóa phát hành toàn bộ F01–F03.** Các P2 xưởng còn mở được liệt kê ở mục 3; không dùng chúng để phủ nhận kết quả đóng hai lỗi hồ sơ ở trên.

### Định danh bản đã kiểm

HEAD vẫn là **`0646e20`**, nhưng bản sửa được kiểm nằm trong **working tree chưa commit**, gồm thay đổi `App.tsx`, DB, F01 và thư mục mới `src/features/cotMatTien/`. Không gọi đây là nghiệm thu một commit mới chưa tồn tại.

Control đã ghi [SHA-256 của 5 file nguồn được kiểm](./evidence-f01-f03/1019-r4-source-hashes.json). Hash trước và sau toàn bộ thử nghiệm giống nhau. Biên bản áp dụng cho bản working tree đó; khi tạo checkpoint cần đưa cả module mới vào Git, không chỉ các file đã được theo dõi.

## 2. Bằng chứng kiểm định

### 2.1. Công cụ xây dựng và kiểm thử

| Phép kiểm | Kết quả chạy độc lập |
|---|---|
| Toàn bộ Vitest | **195/195 đạt**, **26 file**, exit 0 |
| Lint | Exit 0, **11 warnings** |
| Build production, gồm `tsc -b` | Exit 0; Vite **4.44s**, PWA tạo thành công |
| Bundle của bản build đã thử | `index-DgFrKdTt.js`; còn cảnh báo chunk lớn |
| Tác động của Control | Chỉ thêm biên bản và bằng chứng; không sửa mã ứng dụng hoặc test của kỹ thuật viên |

[Log test](./evidence-f01-f03/1019-r4-tests.txt), [log lint](./evidence-f01-f03/1019-r4-lint.txt). Không chạy merge/push/deploy.

### 2.2. Kiểm trực tiếp trên bản production build

Browser dùng origin localhost riêng và hồ sơ QA `CONTROL X02 FINAL A/B`, không dùng công trình thật.

| Ca thực tế | Quan sát | Kết luận |
|---|---|---|
| Lưu 210/30 hai lần | Ô nhập giữ 210/30; cùng #1, không sinh bản ghi thứ hai | Đạt |
| Tạo thêm cung 215/35 rồi lưu cột cũ 40×40 | Cung #2 được giữ; cột tạo #3; A có 3 hạng mục gồm cả cung 210/30, cung 215/35 và cột | Đạt P1 |
| Từ phiên cột cũ chuyển sang cung 225/45 và lưu | Tạo #4, cột #3 và các cung trước còn nguyên; A có 4 hạng mục | Đạt chiều ngược |
| Mở #1 210/30, nhập 220/40 chưa lưu, mở lại #1 | Ô nhập và phôi trở về đúng 210/30 | Đạt P2 |
| Sau mở lại, sửa #1 thành 212/32 rồi lưu | Vẫn #1, giữ 212/32 trên form; số hạng mục A vẫn 4 | Đạt |
| Tạo B, lưu 230/40 rồi chọn lại A | B có một hạng mục riêng; A vẫn giữ đủ 4 hạng mục và #1 là 212/32 | Đạt cách ly A/B |
| F01: mặt gạch 28.54cm, N=5, cổ đầu 2.5, cổ cuối 3, lợi 2, gối 1 | Phôi hiển thị 31.44cm; bảng mốc 0 / 28.44 / 56.88 / 85.32 / 113.76 / 142.2cm; áp dụng vẫn khớp đầu ra | Đạt hồi quy |

Bằng chứng:

- [Phiếu giữ cung 215/35 và cột thành các hạng mục riêng](./evidence-f01-f03/1019-r4-cross-module.jpg), [DOM](./evidence-f01-f03/1019-r4-cross-module.json).
- [Chiều cột → cung](./evidence-f01-f03/1019-r4-reverse-module.json).
- [Ảnh mở lại cùng ID đã về 210/30](./evidence-f01-f03/1019-r4-reopen-pass.jpg), [DOM](./evidence-f01-f03/1019-r4-reopen-pass.json).
- [Lưu #1 thành 212/32](./evidence-f01-f03/1019-r4-same-id-save.json).
- [B riêng](./evidence-f01-f03/1019-r4-project-B.json), [A được giữ nguyên](./evidence-f01-f03/1019-r4-project-A.json).
- [F01 và bảng mốc](./evidence-f01-f03/1019-r4-f01-format.json).

### 2.3. Đối chiếu mã và giới hạn bằng chứng

`isMatchingEditSession` hiện yêu cầu định danh loại bài ở cả hai phía và so khớp tuyệt đối. Hai đường lưu cột cũ đã có `legacy_col_square/legacy_col_round`. Lệnh mở dùng bộ đếm revision mới cho mỗi lần mở; lệnh lưu giữ nguyên key. Các quan sát browser phù hợp với đường mã này.

Tầng DB đã có `rw transaction` trong môi trường browser và kiểm `updatedCount === 0` để từ chối cập nhật hụt. Các test DB cũ vẫn đạt. Không suy rộng từ đây thành chứng nhận mọi tình huống cạnh tranh DB hoặc mọi hồ sơ nhập từ bên ngoài.

**Chất lượng test cần cải thiện, không mở lại hai lỗi đã kiểm đạt:**

- Những test helper nhập trực tiếp `session.ts` kiểm được quy tắc phân loại/khớp phiên thật.
- Hai test P2 trong `session.test.ts` mới kiểm bản sao snapshot và bộ đếm key do test tự khai báo, chưa gọi luồng React thực tế.
- `docs/reviews/f01-f03-workflow-recheck.test.ts` có matcher và dispatcher mô phỏng lại, cùng các key hardcode. Những ca này có thể vẫn xanh dù App bị sửa sai.

Control dùng bằng chứng browser độc lập để đóng P1/P2; không lấy các phép mô phỏng đó làm chứng cứ đã chạy giao diện. Khi bổ sung tự động hóa sau này, ưu tiên test thao tác trên App hoặc controller sản xuất thật, không nhân bản logic trong test.

Một nhãn SVG F01 `[2] CỔ n → CỔ n+1` vẫn in `28.439999999999998` trong ca số lẻ; các khung số chính/phôi/nút áp dụng đã là 28.44/31.44. Đây là ghi chú trình bày mức P3, không làm thay đổi kết luận toán học hay mở lại lỗi đã đóng. Chỉ định dạng nhãn còn sót, giữ số chính xác nội bộ.

## 3. Trạng thái phát hành và việc tiếp theo

1. **Có thể tạo checkpoint cho phần sửa đã đạt** trên nhánh hiện tại, đưa đủ các file mới vào Git. Control không tự commit phần triển khai của kỹ thuật viên. Nếu nội dung nguồn thay đổi sau các hash đã ghi, kiểm lại đúng phần thay đổi và regression liên quan.
2. **Đóng hoặc khóa đầu ra các P2 xưởng còn mở từ trước**, theo [biên bản 0646e20](./2026-10-19-control-f01-f03-recheck-0646e20.md): cấu tạo/nắp vai đế hai cấp; kích thước hoàn thiện–ron–phần chừa và hướng dẫn đúng phương án chia đà; dưỡng đủ hai nhánh/mép trong của cung lớn; lựa chọn cổ bậc cong; hướng dẫn neo/lắp gắn với cấu tạo/vật liệu và bằng chứng thực địa. Phần chưa hỗ trợ phải ghi rõ và không phát lệnh cắt tương ứng.
3. **Chuẩn hóa phạm vi hồ sơ Harness** theo khả năng đã chứng minh. Việc sửa mô tả không đòi hỏi cài thêm framework; các probe đã đạt được giữ nguyên.
4. **Chỉ mở khóa merge/push master/deploy toàn bộ khi các P1/P2 trong phạm vi được cho sử dụng đã đóng.** Kết quả 195/195 và việc đóng X02 không tự thay thế nghiệm thu các nhánh xưởng khác.

Không bổ sung mẫu mới hoặc yêu cầu thay thiết kế X02 trong vòng này. X02-R3-01 và X02-R3-02 được ghi nhận **CLOSED** cho bản nguồn có hash đính kèm. Tab QA và preview đã đóng/dừng; không có thao tác phát hành.
