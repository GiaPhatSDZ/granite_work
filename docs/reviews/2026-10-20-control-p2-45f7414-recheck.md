# Control — Phúc tra checkpoint 45f7414

Ngày kiểm: **20/10/2026**. Nhánh `codex/craftsman-f01-f03`; HEAD `45f7414ba28514d634ecb34ef1a361a392b1a720`.

**Quyết định: CLOSED W05-R1, W05-R2 và W04.** W01–W02 cùng các kết quả đã nghiệm thu trước được giữ nguyên. **Chưa phê duyệt phát hành toàn bộ:** W03 còn mất thông tin giới hạn khi chuyển sang phiếu xưởng; W06 vẫn chờ bằng chứng xưởng hoặc giới hạn sử dụng đã thống nhất. Không phát sinh yêu cầu thêm mẫu, framework hoặc tính ron tự động trong lượt này.

## 1. Kết quả chạy độc lập

| Kiểm tra | Kết quả |
|---|---|
| Full Vitest | **224/224 đạt, 32 file**, exit 0; 17.93s |
| Control aa14c3b và 293c08a | **7/7 + 4/4 đạt** trong full suite, giữ nguyên nội dung |
| Build, gồm `tsc -b` | Exit 0; Vite 2.00s; PWA thành công |
| Lint | Exit 0; **0 errors / 8 warnings** |
| Kiểm browser | Production build `index-CUfWu3z5.js`, origin QA riêng `127.0.0.1:4210` |

[Log test](./evidence-f01-f03/1020-r11-tests.txt), [build](./evidence-f01-f03/1020-r11-build.txt), [lint](./evidence-f01-f03/1020-r11-lint.txt), [đối chiếu hash hai bộ Control](./evidence-f01-f03/1020-r11-control-integrity.json).

Control không thêm hoặc sửa test vòng này. Không có ca tự động trượt được ghi nhận; phần W03 chưa đạt được xác minh bằng thao tác lưu/copy thực tế và đọc nội dung phiếu, không suy từ số test xanh.

Bundle JS 1,456.74 kB, gzip 389.20 kB; cảnh báo >500 kB còn, là ghi chú hiệu năng cũ, không phải lý do giữ W03 mở.

## 2. Nghiệm thu phần sửa đã đạt

### W05-R1 — P1 vòng đời F02: CLOSED

`ColumnAndFacadeWorkbench.tsx:188–189` đã đưa `hasTier1Shoulder` và `baseCapMarginCm` vào snapshot. Kiểm qua **App và IndexedDB thật**, không chỉ callback mock:

1. Tạo công trình QA `CONTROL P2 45f7414`; cột cốt 30×80, hở 2, đá 18 mm, đế hai cấp 5/2.5; có nắp trên, **bỏ vai dưới**, bù **0**.
2. Lưu #1: tám danh mục phôi, nắp trước/sau **2.5×42.6**, nắp hông **2.5×92.6**.
3. Mở & Sửa #1: checkbox vai vẫn bỏ chọn, bù vẫn 0; bảng phôi giống trước lưu, không thêm vai hoặc đổi khổ nắp.
4. Lưu tiếp: vẫn cùng #1, công trình vẫn một hạng mục, **tám danh mục phôi**.

[Trước lưu](./evidence-f01-f03/1020-r11-base-before-save.json), [mở lại đạt](./evidence-f01-f03/1020-r11-base-reopened-pass.json), [ảnh mở lại](./evidence-f01-f03/1020-r11-base-reopened-pass.png), [sau lưu tiếp](./evidence-f01-f03/1020-r11-base-second-save-portfolio.txt).

Không cần sửa tiếp key/session hoặc mở lại các lỗi lưu đã đóng.

### W05-R2 — kiểm miền phôi nắp/vai: CLOSED

Engine đã kiểm bù hữu hạn và kích thước tính ra lớn hơn 0; handler lưu có guard theo kết quả tính. Kiểm UI trên cấu hình chữ nhật trên:

- Bỏ vai, có nắp, bù **-2.5** làm bản nắp bằng 0: báo lỗi, không có nút xuất.
- Bỏ vai, bù **-100**: nhánh nắp báo lỗi, không xuất.
- Bật vai, bù **-100**: nhánh vai báo lỗi, không xuất.
- Trả bù về **0**: phục hồi đầu ra hợp lệ và lưu được; không ép về 2.

[Nắp bằng 0](./evidence-f01-f03/1020-r11-cap-zero-blocked.json), [nắp âm](./evidence-f01-f03/1020-r11-cap-negative-blocked.json), [vai âm](./evidence-f01-f03/1020-r11-shoulder-negative-blocked.json). Các ca không hợp lệ không được lưu vào DB QA.

### W04 — phạm vi bản sao dưỡng cung lớn: CLOSED

Đã bấm **Sao Chép Bảng** thật cho C=100, h=80, W=25 và đọc clipboard do app tạo. Nội dung có `[PHẠM VI ÁP DỤNG]`, R, R_trong, W, cảnh báo chỉ lấy dấu mép ngoài/không nối theo thứ tự dòng/chưa đủ cắt cả viên; có `[HƯỚNG DẪN DỰNG DƯỠNG]` và hai cách dựng đã thống nhất.

[Bản sao dưỡng thực tế](./evidence-f01-f03/1020-r11-major-arc-copied-pass.txt). Nguồn tại `CurvedStoneWorkbench.tsx:187–192`. Đây là nghiệm thu phạm vi thông tin của đầu ra phần mềm; không đồng nghĩa đã thử cắt/ráp vật liệu thật.

## 3. Phần còn mở, giữ đúng phạm vi cũ

### W03 — P2: cảnh báo phôi thô chưa đi cùng phiếu xưởng

**Chấp nhận lựa chọn chỉ tính phôi thô danh định cho đà trong đợt này.** Bước 6 tại `columnAndFacade.ts:611` đã bỏ câu sai “đã chừa mép xẻ”, nói rõ chưa trừ ron và chưa tính bù sửa mép. Phần sửa câu trên màn hình đạt.

Tuy nhiên khi chuyển phôi vào công trình, `installationSteps` không đi theo các viên đá. Tên phôi, `markingInstructions` và phiếu gộp chưa thể hiện giới hạn đó. `App.tsx:1065–1091` sao chép tên/khổ/gia công/lấy dấu của từng phôi, không lấy bước 6. Đầu ra xưởng vẫn được trình bày chung dưới “BẢNG TỔNG HỢP PHÔI ĐÁ CẮT”, có chỉ dẫn gia công, không nói số đà chưa xử lý ron/chừa sửa.

**Đã tái hiện:**

1. Tạo mới mặt tiền trong cùng công trình QA: cửa 260, cột trái 20/phải 80, slab 220; hai tấm đà 180 cm.
2. Màn hình có cảnh báo mới ở bước 6; lưu thành #2.
3. Mở **Phiếu Xẻ Gộp Xưởng**: hiển thị đà dài 180×60, SL 2; không có nhãn phôi thô hoặc giới hạn ron/chừa.
4. Bấm **Sao Chép Gửi Zalo Xưởng**, chỉ sao chép, không gửi tin: nội dung cũng mất cảnh báo.

Trích đúng nội dung app tạo:

> Đà ngang mặt tiền (2 tấm đối xứng): Dài 180cm × Rộng 60cm (SL: 2)
> Gia công: Líp mòi 45° mép trên và mép dưới, mài phẳng mép nối
> Lấy dấu: Mỗi tấm đà: Dài 180cm × Cao 60cm. Nối tại vị trí 180cm từ mép trái (lệch 30.0cm so với tim cửa do 2 cột không đều).

[Màn hình có giới hạn](./evidence-f01-f03/1020-r11-facade-rough-notice-ui.json), [phiếu gộp](./evidence-f01-f03/1020-r11-facade-grouped-ticket.json), [ảnh phiếu](./evidence-f01-f03/1020-r11-facade-grouped-ticket.png), [toàn văn clipboard phiếu xưởng](./evidence-f01-f03/1020-r11-facade-copied-ticket.txt).

**Việc sửa còn lại, hữu hạn:** giữ nhãn **PHÔI THÔ DANH ĐỊNH — CHƯA TRỪ RON/CHƯA TÍNH CHỪA SỬA MÉP** cùng hạng mục/phôi đà khi lưu, hiển thị phiếu và sao chép cho xưởng; ghi số này chưa phải kích thước cắt hoàn thiện. Đầu ra không được trình bày như lệnh cắt hoàn thiện đã tính đủ. Người nhận phiếu phải thấy giới hạn mà không cần mở lại cẩm nang. Có thể dùng tên/nhãn và ghi chú theo phôi hoặc cách tương đương, không bắt buộc thêm một API cụ thể.

**Không yêu cầu viết engine trừ ron tự động hoặc thêm mẫu trong vòng này.** Không kết luận phôi thô 180 bị hụt; phần chưa đạt là phạm vi của số đo bị mất khi chuyển tới người làm ở xưởng. Đây là phần tích hợp của W03 đã nêu ở hai biên bản trước, không phải lỗi P1 mới.

### W06 — điều kiện kiểm thực địa vẫn còn

Checkpoint và báo cáo mới không cung cấp bằng chứng thử giấy/Alu/ráp khô hoặc cấu tạo vật liệu–keo/neo cụ thể để nghiệm thu xưởng. Giữ trạng thái còn mở từ biên bản trước; không yêu cầu kỹ thuật viên khai đã thử bằng việc chạy thêm test phần mềm.

Để phát hành phạm vi tương ứng: cung cấp bằng chứng thực tế gắn với phạm vi cho dùng, **hoặc** khóa/giới hạn rõ nhánh chưa xác nhận và bàn giao phạm vi hẹp. Không đòi thêm tính năng/framework để đóng điều kiện này, không đưa công thức neo thay thế.

## 4. Quyết định bàn giao tiếp theo

1. **Giữ CLOSED W05-R1, W05-R2, W04**, cùng W01–W02 và các thành quả trước. Không kiểm lại phần không đổi chỉ vì đổi checkpoint.
2. Lượt mã tiếp theo chỉ cần khép **W03 ở đường phiếu xưởng**, theo phương án phôi thô đã chọn. Kiểm bằng lưu #2 → phiếu gộp → clipboard; cảnh báo phải còn đủ, số/phôi không bị đổi ngoài ý muốn. Chạy hồi quy phù hợp và các kiểm tra bắt buộc sau sửa.
3. W06 là hồ sơ kiểm xưởng/phạm vi sử dụng, xử lý riêng bằng bằng chứng hoặc giới hạn rõ. Không đánh đồng với lỗi TypeScript hay kết quả unit test.

**Chưa có lệnh merge/push master/deploy toàn bộ.** Phúc tra này không yêu cầu mở rộng thiết kế hoặc thêm danh sách lỗi ngoài phạm vi trên.

## 5. Dấu vết và kỷ luật kiểm định

[Manifest SHA-256](./evidence-f01-f03/1020-r11-source-hashes.json) ghi nguồn đã kiểm. Hai bộ Control 7+4 ca có hash khớp vòng trước, không bị sửa để xanh. Repo sạch đầu phiên; sau QA, diff so với HEAD của `src`, `harness` và hai file test Control bằng 0.

Control chỉ thêm tài liệu/log/ảnh trong `docs/reviews`, không sửa mã ứng dụng, thêm test mới, commit, merge, push hay deploy. Công trình QA thuộc origin riêng, không phải dữ liệu thật. Tab 34 và preview 4210 đã được đóng/dừng. Không gửi tin trực tiếp sang Antigravity hoặc Zalo; Chủ dự án có thể chuyển biên bản này cho kỹ thuật viên.
