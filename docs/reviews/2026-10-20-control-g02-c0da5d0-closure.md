# Control — Đóng G02-R2-01 tại c0da5d0

Ngày 20/10/2026. Nhánh `codex/craftsman-f01-f03`, HEAD `c0da5d0`.

## 1. Quyết định nghiệm thu

**G02-R2-01 (P1): CLOSED — ĐẠT.**

Chuỗi gây lỗi tại `88d12f6` đã được chạy lại trên production build: mở hồ sơ mơ hồ → nhập/xác nhận 210/30 → sửa C/h → đầu ra bị khóa → xác nhận lại 220/40 → lưu cùng #1 → xuất JSON → mở lại. Số đo, tên phôi và danh sách phôi cùng là **220/40, khổ 72×224cm**.

- **G02-R1: giữ CLOSED**, xác nhận lại đầu vào trống và đầu ra gia công chưa được cấp khi hồ sơ mơ hồ chưa xác nhận.
- **G02-R2: CLOSED** cho luồng khôi phục mơ hồ và chỉnh sửa/xác nhận lại được kiểm dưới đây.
- Giữ kết quả G01, H01, I03-R1 và X02 đã đạt. Không phát sinh điểm chặn mới trong phạm vi G02 của biên bản này.

**Đây là nghiệm thu phần sửa G02 tại checkpoint này; chưa mở khóa merge/push master hoặc deploy toàn bộ.** Các P2 xưởng trước đây giữ nguyên trạng thái, xem mục 5.

## 2. Kết quả công cụ chạy độc lập

| Phép kiểm | Kết quả |
|---|---|
| Full Vitest | **210/210 đạt, 30 file**, exit 0 |
| `npm run build`, gồm `tsc -b` | Exit 0; Vite **4.50s**, PWA thành công |
| `npm run lint` | Exit 0; **0 errors / 11 warnings** |
| Bundle | JS 1,447.00 kB, gzip 385.84 kB; cảnh báo >500 kB còn nguyên |
| Bundle đã kiểm trên browser | `index-BaCPCvyz.js`, production preview tại origin QA riêng `127.0.0.1:4207` |

[Log test](./evidence-f01-f03/1020-r8-tests.txt), [build](./evidence-f01-f03/1020-r8-build.txt), [lint](./evidence-f01-f03/1020-r8-lint.txt).

Repo sạch ở đầu phiên. Control chỉ thêm tài liệu/fixture/log/bằng chứng, không sửa mã ứng dụng hoặc test. [SHA-256 của ba file nguồn và test vòng đời](./evidence-f01-f03/1020-r8-source-hashes.json) khớp sau toàn bộ kiểm tra. Không commit/merge/push/deploy.

## 3. Bằng chứng browser và lưu trữ thực

Nhập [fixture QA](./evidence-f01-f03/1020-r8-f03-fixtures.json) qua chức năng JSON của app. Công trình `CONTROL G02 c0da5d0`, #1 là hồ sơ thiếu C/h, #2 là hồ sơ đối chứng F03 chuẩn 210/30; không dùng công trình thật.

| Chuỗi thao tác | Quan sát thực tế | Kết luận |
|---|---|---|
| Mở #1 thiếu C/h | Hai ô trống; không SVG/bảng tọa độ/phôi/copy/lưu | Đạt R1 |
| Nhập 210/30 chưa xác nhận | Chỉ có nút xác nhận; chưa có đầu ra dùng để cắt | Đạt |
| Xác nhận 210/30 | R=198.75; phôi 62×214; SVG 210/30; copy/lưu xuất hiện | Đạt |
| Sửa C thành 220 | Hạ xác nhận; SVG/bảng/phôi/copy/lưu biến mất | Đạt, không còn dùng hình học cũ |
| C=0, rồi xóa C | C=0: xác nhận bị disabled; ô trống: chưa có xác nhận/đầu ra để bấm | Đạt |
| Nhập và xác nhận 220/40 | R=171.25; phôi 72×224; SVG và đầu ra đúng 220/40 | Đạt |
| Sửa riêng h=41, rồi xóa h | Cũng khóa toàn bộ đầu ra gia công | Đạt nhánh đổi h |
| Nhập h=40 trở lại | Vẫn chờ xác nhận; không tự khôi phục xác nhận cũ | Đạt |
| Xác nhận lại và lưu | Cùng ID **#1**; ô nhập giữ 220/40; công trình vẫn 2 hạng mục | Đạt |
| Xuất JSON từ app | #1 chứa C=220, h=40, W=30, dày=18, bù=2; phôi tên 220/40, khổ **72×224**; #2 giữ nguyên | Đạt lưu trữ |
| Mở lại #1 qua Mở & Sửa | Vẫn C=220/h=40, R=171.25, phôi **72×224**; không đổi kết quả sau mở lại | Đạt, đóng lỗi P1 |

Bằng chứng chính:

- [Ô trống ban đầu](./evidence-f01-f03/1020-r8-01-restore.json), [chưa xác nhận](./evidence-f01-f03/1020-r8-02-before-confirm.json).
- [Xác nhận 210/30](./evidence-f01-f03/1020-r8-03-confirmed-210-30.json), [sửa C → khóa](./evidence-f01-f03/1020-r8-04-edit-220-locked.json), [C=0](./evidence-f01-f03/1020-r8-05-zero-locked.json), [xóa C](./evidence-f01-f03/1020-r8-06-empty-locked.json).
- [Xác nhận 220/40](./evidence-f01-f03/1020-r8-08-confirmed-220-40.json), [sửa h](./evidence-f01-f03/1020-r8-09-h-edit-locked.json), [xóa h](./evidence-f01-f03/1020-r8-10-h-empty-locked.json), [nhập lại vẫn chờ xác nhận](./evidence-f01-f03/1020-r8-11-h-restored-await-confirm.json).
- [Form sau lưu](./evidence-f01-f03/1020-r8-13-saved-form.json), [JSON xuất từ DB qua giao diện](./evidence-f01-f03/1020-r8-saved-project.json), [DOM mở lại](./evidence-f01-f03/1020-r8-14-reopened-pass.json), [ảnh browser sau mở lại](./evidence-f01-f03/1020-r8-reopened-pass.png).

## 4. Đối chiếu triển khai và chất lượng test

`arcCalc` hiện tính từ C/h đang nhập. Hai handler thay đổi C/h xóa xác nhận cũ; điều kiện mở đầu ra kiểm số hiện tại khớp snapshot xác nhận trong luồng mơ hồ. Handler copy/lưu kiểm trạng thái khóa và kết quả hình học. Payload lưu lấy C/h, W, dày và bù mép từ `arcResult`; danh sách phôi truyền cùng kết quả tính. Engine đã trả lại `cutMarginCm` để payload không lấy rời từ state khác.

`g02-r2-lifecycle.test.tsx` dùng React Testing Library/JSDOM chạy component sản xuất, đổi input và bấm nút thật trong DOM test. Ca chính kiểm đầu ra 210/30, khóa sau sửa, số 0/ô trống, xác nhận 220/40 và callback lưu cùng phôi 72×224. Đây là cải thiện phù hợp so với test chỉ kiểm object spread.

Giới hạn được phân biệt rõ: callback lưu trong test được mock và bước mở lại là remount component với payload, chưa chạy App/Dexie. Ca thứ hai chủ yếu kiểm các nút không xuất hiện khi khóa, không trực tiếp gọi handler nội bộ. Control dùng thêm **lưu qua App, xuất JSON và mở lại trên production build** để xác minh phần tích hợp. Không yêu cầu mở lại lỗi đã đóng chỉ để đổi tên hoặc mở rộng các test đó.

## 5. Bàn giao và trạng thái phát hành

**Không còn yêu cầu sửa tiếp G02-R2-01 trong vòng này.** Giữ nguyên checkpoint và các test đã đạt; nếu thay đổi nguồn sau hash đã ghi thì kiểm lại phần ảnh hưởng.

Việc tiếp theo là xử lý hoặc khóa đầu ra tương ứng của các P2 xưởng đã thống nhất trong [biên bản X02-R3, mục 3](./2026-10-19-control-x02-r3-closure.md): cấu tạo/nắp vai đế hai cấp; hoàn thiện–ron/phần chừa và hướng dẫn chia đà; dưỡng cung lớn; cổ cong; neo/lắp và thử dưỡng/ráp khô. Không thêm mẫu mới hoặc yêu cầu thiết kế lại G02 trong quyết định này.

Chỉ mở quyết định phát hành theo phạm vi được bật cho sử dụng sau khi các P1/P2 trong phạm vi đó đã đóng hoặc đầu ra chưa hỗ trợ được khóa rõ. Kết quả **G02 CLOSED** không phải lệnh tự động merge/push/deploy toàn bộ. Tab QA và preview của Control được đóng/dừng sau kiểm tra; không có thao tác phát hành.
