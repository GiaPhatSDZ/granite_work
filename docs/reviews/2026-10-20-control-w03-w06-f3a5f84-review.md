# Control — Phúc tra W03/W06 tại f3a5f84

**Biên bản lịch sử, đã được cập nhật bởi [quyết định tại 1169023 ngày 21/10/2026](./2026-10-21-control-w03-1169023-closure.md). W03-R1 nêu dưới đây đã được sửa và CLOSED tại checkpoint mới; không dùng trạng thái cũ để yêu cầu sửa lặp lại.**

Ngày kiểm: **20/10/2026**. Nhánh `codex/craftsman-f01-f03`; HEAD `f3a5f84ce3d62a5d819f364c679c36a18b5f8bf1`.

**Quyết định:** ghi nhận W03 đạt với phôi được tạo/tái tạo bằng engine hiện tại. **Chưa đóng W03 cho toàn bộ hồ sơ đã lưu**, vì phiếu cũ không có nhãn vẫn được xuất trực tiếp mà không có cảnh báo. **W06 chưa được nghiệm thu thực địa**; báo cáo mô tả trách nhiệm hiện trường không thay thế bằng chứng thử hoặc giới hạn đầu ra. Chưa có lệnh merge/push/deploy toàn bộ.

Giữ nguyên các mục đã đóng: W01, W02, W04, W05-R1, W05-R2, G01/G02/H01/X02 và các kết luận trước. Lượt này không yêu cầu đổi toán học, thêm mẫu, tính ron tự động hoặc thiết kế lại luồng lưu.

## 1. Kiểm tra độc lập

| Phép kiểm | Kết quả |
|---|---|
| Full Vitest | **224/224 đạt, 32 file**, exit 0; 18.23s |
| Hai bộ Control cũ | 7/7 và 4/4 đạt trong full suite; hash giữ nguyên |
| TypeScript/build | `npm run build`, exit 0; Vite 3.07s; PWA thành công |
| Lint | Exit 0; **0 errors / 8 warnings** |
| Quét nhánh engine | Năm dạng `facade_lintel_*` có nhãn và ghi chú phạm vi qua các phương án 1/2/3/K |
| Browser | Production bundle `index-C21DZyVn.js`, origin QA riêng `127.0.0.1:4211` |

[Test](./evidence-f01-f03/1020-r12-tests.txt), [build](./evidence-f01-f03/1020-r12-build.txt), [lint](./evidence-f01-f03/1020-r12-lint.txt), [hash hai bộ Control](./evidence-f01-f03/1020-r12-control-integrity.json).

Không thêm/sửa test vòng này; không có ca tự động trượt được ghi nhận. Kết luận còn mở đến từ đường xuất hồ sơ cũ trên browser, không suy luận từ số test. Bundle vẫn cảnh báo >500 kB: JS 1,458.96 kB, gzip 389.82 kB; không đưa cảnh báo cũ này thành điểm chặn mới.

## 2. W03 — phần triển khai đã đạt

Engine đã gắn nhãn **PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP** vào tên phôi và ghi chú chưa phải khổ cắt hoàn thiện. Kiểm trực tiếp engine qua bốn cấu hình, không thêm vào số lượng Vitest:

| Phương án | Phôi trán đà được kiểm | Kết quả nhãn/ghi chú |
|---|---|---|
| 1 tấm | `facade_lintel_full`, 1×180×60 | Đạt |
| 2 tấm | `facade_lintel_halves`, 2×180×60 | Đạt |
| 3 tấm | `facade_lintel_center` 1×182×60; `facade_lintel_sides` 2×79×60 | Đạt |
| K=5 | `facade_lintel_sections`, 5×220×60 | Đạt |

Đơn vị bảng: số lượng × dài cm × rộng cm. Cấu hình 1 tấm: cửa 120, hai cột 30; 2 tấm: cửa 260, cột 20/80; 3 tấm: cửa 260, cột 40/40; K=5: cửa 1000, cột 20/80. Slab 220, cao đà 60 cho cả bốn.

Sau khi mở và lưu lại hồ sơ bằng engine f3a5f84, **Phiếu Xẻ Gộp Xưởng** có banner, tên phôi mang nhãn và bản sao Zalo có cảnh báo đầu phiếu lẫn ghi chú từng phôi. Số đo 180×60, SL 2 không bị đổi chỉ vì thêm nhãn. Đây là phần khắc phục tích hợp đúng cho đầu ra mới.

[Phiếu sau tái tạo](./evidence-f01-f03/1020-r12-regenerated-ticket-pass.json), [ảnh đạt](./evidence-f01-f03/1020-r12-regenerated-ticket-pass.png), [clipboard đạt](./evidence-f01-f03/1020-r12-regenerated-copied-pass.txt).

## 3. W03-R1 — P2 còn lại: phiếu cũ không nhãn vẫn lọt qua đường xuất

### Nguyên nhân đối chiếu nguồn

- `App.tsx:1071` bật cảnh báo clipboard bằng cách kiểm **chuỗi tên phôi** có `PHÔI THÔ DANH ĐỊNH`.
- `App.tsx:3823` dùng cùng điều kiện cho banner phiếu gộp.
- `contextStorage.ts:634` trả lại `generatedCutList` đã lưu cho các hạng mục F02 này; dữ liệu trước bản sửa chưa tự có nhãn.
- Nhãn mới được engine sinh khi tính lại, không được bổ sung chỉ từ thao tác tải/khôi phục/xuất hồ sơ cũ.

Vì vậy, một danh sách phôi trán đà cũ vẫn được coi là không cần cảnh báo chỉ vì tên chưa có tiền tố. Người thợ có thể xuất lại mà không mở workbench trước.

### Tái hiện thực tế qua UI

Nhập [fixture QA mô phỏng hồ sơ trước bản sửa](./evidence-f01-f03/1020-r12-legacy-facade-fixture.json) bằng **Nhập JSON** của app. Đây là dữ liệu tổng hợp để kiểm định, không phải hồ sơ công trình thật. Snapshot có module F02 mặt tiền, cửa 260, cột 20/80, slab 220 và năm danh mục phôi theo định dạng cũ; phôi trán đà `facade_lintel_halves`, 180×60, SL 2, tên chưa có tiền tố.

| Thao tác | Quan sát |
|---|---|
| Nhập và mở phiếu gộp | Có đủ năm danh mục; không banner, phôi đà chưa có nhãn phạm vi |
| Bấm Sao Chép Gửi Zalo Xưởng | Clipboard cũ chưa được thu tin cậy ở lần này, không dùng làm bằng chứng trực tiếp; điều kiện kiểm tên trong nguồn f3a5f84 cho thấy đường copy cũng chưa nhận diện phôi cũ |
| Mở & Sửa #1 ở chế độ kỹ thuật | Workbench tính lại và có tên phôi gắn nhãn |
| Lưu lại cùng #1 | Vẫn một hạng mục, năm danh mục phôi; kích thước giữ nguyên |
| Mở phiếu gộp và sao chép lần nữa | Banner và giới hạn hiện đầy đủ |

[Phiếu cũ](./evidence-f01-f03/1020-r12-legacy-ticket.json), [ảnh không cảnh báo](./evidence-f01-f03/1020-r12-legacy-ticket.png), [workbench đã tính lại](./evidence-f01-f03/1020-r12-restored-engine-view.json), [clipboard sau lưu lại](./evidence-f01-f03/1020-r12-regenerated-copied-pass.txt). Không có file clipboard cũ hợp lệ; kết luận browser ban đầu dựa trên phiếu gộp, phần copy cũ là đối chiếu nguồn.

**Yêu cầu đóng hữu hạn:** nhận diện cả phôi trán đà cũ từ ngữ cảnh hạng mục/ID phù hợp và bảo toàn giới hạn tại đường tải/xuất; hoặc chặn xuất bản cũ chưa được cập nhật, chỉ rõ thao tác mở–lưu lại để tái tạo. Không dựa hoàn toàn vào việc tên đã có chuỗi cảnh báo. Không tự đổi số đo hay tính lại hình học ngầm chỉ để gắn nhãn, không yêu cầu xây hệ thống migration lớn.

Có thể giữ luồng đã đạt cho phôi mới. Kiểm lại bằng đúng fixture: **Nhập JSON → Phiếu gộp → Sao chép**, không bắt người kiểm tự mở/lưu trước để né ca lỗi. Nếu chọn chặn bản cũ, phải có hướng dẫn và đường mở/lưu phục hồi rõ ràng.

## 4. W06 — chưa có quyết định nghiệm thu hiện trường

Phần phân định trách nhiệm trong báo cáo được ghi nhận: hình học/số phôi khác với thử vật liệu, keo và neo tại công trình. Tuy nhiên commit này chỉ thay `App.tsx` và `columnAndFacade.ts` cho nhãn W03; không có hồ sơ thử dưỡng/ráp khô hoặc xác nhận vật liệu–keo/neo mới để Control kiểm. Những câu nhắc thử hiện trường đã có từ trước không chứng minh phép thử đã diễn ra.

Không ghi **W06 CLOSED toàn bộ** từ 224 test hoặc từ lời yêu cầu thợ phải thử. Giữ lựa chọn đã thống nhất:

1. Cung cấp biên bản thử mẫu giấy/Alu/ráp khô và đối chiếu số đo, vật liệu/phạm vi được xác nhận ở xưởng/công trình; **hoặc**
2. Bàn giao phạm vi sử dụng hẹp có giới hạn/khóa rõ đầu ra chưa được xác nhận, phân biệt dự thảo/lấy dấu với hướng dẫn thi công đã được chấp thuận.

Control chưa xác nhận tải neo, thời gian tháo đai hoặc độ bền lắp đặt. Không yêu cầu bổ sung một công thức neo mới, thêm framework hay chạy lặp test để thay kiểm thực tế. Cũng không yêu cầu kỹ thuật viên tự lập bằng chứng thử mà xưởng chưa làm.

## 5. Quyết định tiếp theo và bảo toàn phần đã đạt

- **W03: đạt cho phôi được engine hiện tại tạo/tái tạo; giữ P2 cho bản lưu cũ chưa có nhãn.** Sửa đúng đường nhận diện/giới hạn khi xuất, không thêm mẫu hoặc engine trừ ron.
- **W06: chờ bằng chứng/phạm vi sử dụng**, không phải lỗi build; xử lý riêng với người thử xưởng.
- Các mục đã CLOSED trước giữ nguyên. Chỉ kiểm lại nguồn/luồng bị sửa và hồi quy liên quan.
- **Chưa cho merge/push master/deploy toàn bộ.** Không dùng bản lưu cũ chưa được cập nhật như phiếu cắt hoàn thiện. Phôi mới có nhãn vẫn chỉ là phôi thô danh định theo phạm vi đã nêu.

[Manifest SHA-256 chụp trong phiên](./evidence-f01-f03/1020-r12-source-hashes.json). Repo sạch đầu phiên f3a5f84, nhưng lúc chốt đã có thay đổi từ bên triển khai ở App/lớp lưu trữ và test hồ sơ cũ, sau đó thành commit 1169023. Vì vậy manifest này không được coi là ảnh chụp toàn bộ nguồn f3a5f84 hay bằng chứng working tree giữ nguyên suốt phiên. Đối chiếu chính thức của bản sửa tiếp theo nằm trong biên bản 1169023 liên kết đầu tài liệu. Control không chạy lệnh sửa mã ứng dụng, commit/merge/push/deploy.

Origin QA riêng chỉ chứa fixture tổng hợp. Tab 35 và preview 4211 đã đóng/dừng. Không gửi tin sang Zalo/Antigravity; chỉ đọc clipboard do app vừa tạo. Chủ dự án có thể chuyển biên bản này cho kỹ thuật viên và người phụ trách thử xưởng.
