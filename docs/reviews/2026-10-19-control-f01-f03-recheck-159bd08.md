# Control — Phúc tra checkpoint 159bd08

Ngày 19/10/2026; nhánh `codex/craftsman-f01-f03`. Báo cáo này nối tiếp [phúc tra 8668782](./2026-10-19-control-f01-f03-recheck-8668782.md).

## 1. Quyết định

**[YÊU CẦU SỬA ĐỔI / CHƯA NGHIỆM THU]**

**Xác nhận đã đóng 14 ca test trượt của lượt trước:** bộ phúc tra 16/16 đạt, không sửa yếu các assertion. Tuy nhiên, đóng 14 ca này chưa đồng nghĩa đóng toàn bộ các mục nghiệm thu của báo cáo. Đường lưu mới có hai lỗi P1 đã tái hiện trên browser: ghi nhầm sang công trình khác và tự reset số đo về mẫu rồi ghi đè lên cùng ID. F01 vẫn lệch số lẻ ở engine sinh phôi phía sau.

Chưa mở khóa merge/push master hoặc deploy Vercel. Control không sửa mã ứng dụng, không commit hay phát hành trong lượt này.

### Bằng chứng chạy thực tế

| Phép kiểm | Kết quả |
|---|---|
| Suite bàn giao trước khi thêm ca mới | **176/176 đạt**, 22 file |
| Control phúc tra cũ | **16/16 đạt** |
| Control boundary cũ | **19/19 đạt** |
| Harness trong full suite | **9/9 đạt**, probe INV-01 đã dùng đúng input và expected |
| 4 ca đối chứng bổ sung | **4 trượt** |
| Full suite sau bổ sung | **176 đạt / 4 trượt**, 23 file, tổng 180 ca; exit 1 |
| `npm run build` gồm `tsc -b` | Exit 0; Vite 2.28s, PWA tạo thành công; còn cảnh báo chunk lớn |
| Lint sau khi thêm test | Exit 0, **11 warnings** |
| `git grep` hai từ cũ trong `src` | Không có kết quả |

[Test bổ sung](./f01-f03-control-round3.test.ts), [log full suite](./evidence-f01-f03/1019-r2-full-suite.txt), [log lint](./evidence-f01-f03/1019-r2-lint.txt).

Thời gian build tùy lượt chạy; Control không dùng chênh lệch 2.28s/6.45s làm tiêu chí nghiệm thu. Các suite cũ vẫn xanh; 4 ca đỏ được bổ sung để kiểm đường tính nối tiếp và những ràng buộc đã nêu ở báo cáo trước.

## 2. Đánh giá chi tiết

### 2.1. X02-R2-01 — P1: lưu ở công trình B ghi đè hồ sơ của A

**Đã tái hiện trực tiếp bằng giao diện trên bản production build**, localhost mới, chỉ dùng hồ sơ QA:

1. Tạo `CONTROL 159 A`, lưu cung **210/30**, hệ thống cấp ID **#1**.
2. Tạo/chọn `CONTROL 159 B`. ID đang sửa vẫn là **#1**, dù danh sách của B chưa có hạng mục này.
3. Tại B nhập cung **230/40**, bấm thêm phôi. App báo cập nhật #1.
4. Mở phiếu B: **0 hạng mục**.
5. Chọn lại A: phiếu có cung **230/40**, thay cho **210/30** trước đó.

Bằng chứng: [B đang chọn nhưng vẫn sửa #1](./evidence-f01-f03/1019-r2-cross-project-before.jpg), [B rỗng sau lưu](./evidence-f01-f03/1019-r2-project-B-empty.jpg), [phiếu A đã bị thay](./evidence-f01-f03/1019-r2-project-A-overwritten.jpg).

**Nguyên nhân:** `src/App.tsx:104`, `:127–139`, `:687–696`, `:1040`. `activeEditingWorkItemId` dùng chung nhưng không được hủy/ràng buộc lại khi đổi công trình. Nhánh cập nhật chỉ gửi ID cũ; `src/db/stoneDb.ts:72–81` cập nhật theo ID, không kiểm bản ghi thuộc công trình đang lưu.

Handler chung còn được dùng cho nhiều phân hệ, trong khi banner và nút bỏ liên kết sửa chỉ nằm ở khu F02/F03. Vì thế phải ràng buộc cả loại bài/ý định tạo-sửa; không để một lần lưu ở phân hệ khác âm thầm đổi loại hạng mục cũ. Đây là phạm vi kiểm mã; ca browser trên đã đủ chứng minh việc ghi nhầm dự án.

**Yêu cầu sửa:** phiên sửa phải giữ đúng `{projectId, workItemId, moduleType}` và chỉ cập nhật khi người dùng đang sửa đúng hồ sơ đó. Khi đổi công trình, không giữ liên kết cập nhật sang dự án cũ. Lớp DB phải kiểm quyền sở hữu bản ghi và sự tồn tại trong cùng giao dịch cập nhật; ID sai/khác dự án không được báo thành công. Không chỉ sửa dòng banner.

### 2.2. X02-R2-02 — P1: lưu mới làm mất bộ số đo trên màn hình, lần lưu tiếp ghi đè bằng mẫu

Tái hiện độc lập ngay trên A:

1. Bấm `+ Tạo mới`, nhập **210/30**, lưu thành **#2**.
2. Banner ghi hạng mục #2 tên cung **210/30**, nhưng ô nhập và phôi đang hiển thị trở về **200/20**.
3. Không thay số, bấm lưu thêm lần nữa. App cập nhật **#2 thành 200/20**; phiếu gộp không còn phôi 210/30 của hạng mục này.

[Ảnh sau lần lưu đầu](./evidence-f01-f03/1019-r2-save-reset-header.jpg), [DOM sau lưu đầu](./evidence-f01-f03/1019-r2-save-reset-dom.json), [DOM xác nhận lần lưu tiếp đã ghi 200/20 vào #2](./evidence-f01-f03/1019-r2-save-default-overwrite.json), [phiếu sau ghi đè](./evidence-f01-f03/1019-r2-save-default-overwrite.jpg).

**Nguyên nhân:** lưu mới gọi `setActiveEditingWorkItemId(newId)` tại `src/App.tsx:707`. `key` của workbench đổi từ `default-curved` thành `edit-ID` tại `:3049`, khiến component được dựng lại. `f03Measurements` vẫn null nên `useState(initialValues ?? mặc định)` lấy 200/20. Cột có cơ chế tương tự tại `:3039`. Không thể coi việc DB đã lưu đúng lần đầu là đủ nếu màn hình đang sửa cùng ID lại đổi số ngầm.

**Yêu cầu sửa:** giữ nguyên bộ số đo hiện hành khi chuyển từ tạo sang sửa; có một nguồn dữ liệu rõ ràng cho phiên đo. Đổi ID sau lưu không được làm màn hình lấy mẫu mới. Lưu thành công phải đồng bộ tên, số đo, phôi và ID. Chỉ hành động tạo mẫu mới được chủ động nạp mặc định.

### 2.3. F01-01-R2 — P1: engine chia bậc đã đúng, nhưng engine sinh phôi vẫn làm tròn sớm

**Phần đạt:** `calcRawBrickStepDivision` hiện trả khoảng **28.44cm**, phôi **31.44cm**, tổng **142.2cm** cho ca chuẩn. Probe INV-01 đã kiểm đúng các số này.

**Phần chưa đạt:** `calcTamCapSteps` tại `src/engine/math/stoneGeometry.ts:150–160` vẫn làm tròn khoảng chia và phôi còn một chữ số lẻ, rồi nhân khoảng đó để sinh mốc.

Browser đã kiểm: Cách A, mặt gạch mỗi bậc **28.54cm**, N=5, cổ đầu 2.5, cổ cuối 3, lợi 2, gối 1. Khung F01 báo phôi **31.44cm**; sau áp dụng, tổng cha đúng **142.2cm**, nhưng khu “Khổ đá xẻ chuẩn” là **31.4cm**. Mốc của engine sau chỉ khép **142.0cm**. [Ảnh toàn màn hình F01](./evidence-f01-f03/1019-r2-f01-decimal-mismatch.jpg).

Ca test bổ sung nối trực tiếp hai engine cũng trượt. Đây là kiểm tiếp đường tính đã tồn tại, không phải yêu cầu mở thêm một mẫu mới. Ngoài ra, các callback tại `App.tsx:1279`, `:1707` vẫn làm tròn tổng trước khi truyền xuống ở những trường hợp tổng có nhiều số lẻ hơn.

**Yêu cầu sửa:** một bộ số danh nghĩa xuyên suốt chia bậc → áp dụng → CAD → mốc thước → phôi → lưu/mở. Chỉ định dạng ở UI. Phôi thô có thể làm tròn ra ngoài riêng nhưng phải giữ kích thước hoàn thiện và phần chừa rõ ràng. Không đổi expected thành 31.4 để khớp engine sau. `stepDetails`/`tapeMarks` vẫn chưa có bảng cho thợ đọc như yêu cầu trước.

### 2.4. X01-R2 — P1: đã hết sập ở các ca cũ, còn tự thay số đo ở các trường khác

**Đã kiểm trên browser:** C=0 giữ các ô nhập, hiện cảnh báo, không còn phôi/nút thêm phôi. Nhập lại 210/30 tự phục hồi, không reload. [Ảnh trạng thái chặn](./evidence-f01-f03/1019-r2-zero-guard.jpg). Các ca W≤0, dày đá=0, mép chừa âm của cung đều đã bị từ chối; kiểm số hữu hạn của C/h đã bổ sung.

**Còn hai ca đối chứng trượt:**

- Cột tròn cốt **8cm**, hở **0**, đá **8mm**, 16 múi: `curvedStoneGeometry.ts:311–315` vẫn đổi thành cốt 10/hở 0.5/đá10, ra phủ bì **13cm** thay vì giữ số đo 9.6cm hoặc báo không hỗ trợ. Bài kiểm cho phép từ chối rõ nếu không làm được; không bắt app phải chấp nhận cấu tạo ngoài khả năng.
- Cột vuông cao **0** khi xóa ô nhập: `columnAndFacade.ts:78` đổi ngầm thành **300cm**, vẫn xuất 2 nhóm phôi thân cột. Banner try/catch không ngăn được việc này vì engine không báo sai.

`isNaN` ở đầu hàm cột vuông cũng chưa thay bằng kiểm hữu hạn cho toàn bộ trường; clamp/fallback giật cấp và F01 vẫn còn. Đây là các mục đã ghi trong X01-R1, không được coi là đóng chỉ vì C=0 đã sửa.

**Yêu cầu sửa:** kiểm từng số đo dùng trong lệnh cắt, gồm cao cột/dày đá/hở/giật cấp; không biến ô xóa trống thành mẫu cắt hợp lệ. Tách số mặc định lúc chọn mẫu khỏi số đang nhập tại công trình.

### 2.5. H01-R2 — P2: định dạng mới đã phân biệt vật liệu; nhánh cũ vẫn giữ xác nhận cho dữ liệu không phân biệt được

**Đã đạt:** `JSON.stringify([light,dark])` phân biệt đúng hai cặp vật liệu có dấu `::`. Chữ ký có tiền tố tùy tiện/hậu tố đúng không còn được nhận. Hai ca đối chứng `node:crypto` vẫn đạt.

**Còn mở:** `src/features/contextLibrary/contextStorage.ts:404–411` vẫn chấp nhận vô điều kiện `legacyRaw/legacySha` dùng cách nối cũ.

Test mới dựng một chữ ký cũ của cặp **sáng=A::B, tối=C**, rồi kiểm với snapshot đã đổi thành **sáng=A, tối=B::C**. `verifyHV02Confirmation` vẫn trả **true**. Thuật toán băm không sai; nhánh tương thích lại cho phép chính tình huống mất ranh giới dữ liệu vừa sửa lọt qua.

**Yêu cầu sửa:** quy định phiên bản dấu nhận dạng và đường di trú. Bản cũ không đủ chứng minh snapshot phải hạ nháp/yêu cầu xác nhận lại; không được tạo dấu mới cho một bản cũ chưa xác định nguyên vẹn rồi coi như đã xác nhận. Có thể giữ tương thích có điều kiện, nhưng cần test rõ trường hợp tên chứa dấu phân cách. Mục này đã yêu cầu ở H01-R1.

### 2.6. F02/F03 và hồ sơ Harness — đóng phần đã có bằng chứng, giữ rõ phần chưa đủ

| Mục từ báo cáo trước | Kết luận hiện tại |
|---|---|
| Khổ slab 80cm bị nâng thành 100cm | **Đã sửa**, ca cũ đạt |
| Phôi đà/đáy đà hụt do làm tròn xuống | Đã làm tròn phôi ra ngoài; ca “không hụt” đạt. Chưa có mô hình kích thước hoàn thiện/ron/phần chừa riêng để nghiệm thu toàn bộ cách ráp |
| Phiếu hai tấm đà ghi sai tim cửa khi cột lệch | Đã ghi vị trí nối và độ lệch trong nhánh hai tấm; bước lắp chung vẫn cố định “tấm giữa + hai biên” dù phương án khác |
| Nắp chữ nhật W/D | Tiếp tục đạt ca một cấp; mặt vai ngang giữa hai cấp vẫn chưa có phôi/cấu tạo thay thế được chỉ rõ |
| Hình cung ngoài cố định | **Đã sửa thành SVG Arc động**, cờ cung lớn thay đổi đúng theo số đo quan sát |
| Dưỡng đủ hai nhánh cung lớn, mép ngoài/trong | **Chưa nghiệm thu đầy đủ**. Mới thêm hai cực trị rồi sắp theo x; chưa có đường đi theo góc, bảng/vạch cung trong hoặc cách nối hai nhánh rõ cho thợ |
| Cổ bậc cong do thợ chọn và đo | Engine có option; UI vẫn chưa chọn/nhập hai trường đó, chừa đầu vẫn +4cm |
| Hướng dẫn neo/lắp dùng số cố định cho mọi cấu tạo | Chưa được sửa/đính kèm bằng chứng cấu tạo theo công trình |
| Probe INV-01 sai tên input, nhận định đã thử giấy thật | **Đã sửa** probe và hạ mức bằng chứng in giấy về test/layout |
| Tuyên bố tích hợp đệ quy Google Harness² đầy đủ | Chưa có bằng chứng thực thi hai tầng đệ quy; tiêu đề tài liệu vẫn gọi định dạng “chuẩn Google”. Có thể đóng bằng cách mô tả đúng phạm vi probe/sổ kinh nghiệm; không yêu cầu cài thêm framework |

Với cung lớn 100/80, bảng hiện là `(-5.625,24.4) → (0,0) → (10,63) → ... → (100,0) → (105.625,24.4)` theo thứ tự dòng. Không thể dùng thứ tự x này làm thứ tự uốn nẹp theo đường tròn. Nhập các cực trị giúp ca min/max đạt, nhưng chưa chứng minh đã cung cấp cách vạch toàn bộ đường cắt. Không kết luận các điểm cực trị sai; kết luận phần hướng dẫn dựng dưỡng còn thiếu. [Ảnh cung mới](./evidence-f01-f03/1019-r2-major-arc.jpg), [DOM path/bảng](./evidence-f01-f03/1019-r2-major-dom.json).

Các giới hạn xưởng ở hàng chưa đạt là các mục P2 còn mở từ báo cáo trước, không phải tính năng phát sinh để mở rộng vô hạn vòng kiểm định. Chưa có biên bản giấy/Alu/ráp khô hoặc cấu tạo neo thực tế; không gắn nhãn nghiệm thu xưởng từ kết quả Vitest.

## 3. Chỉ đạo kỹ thuật tiếp theo cho Gemini trong Antigravity

1. **Ưu tiên X02-R2-01/02:** sửa phiên tạo/sửa và ràng buộc công trình tại UI lẫn DB. Giữ nguyên số đo sau lưu; lỗi DB phải được phản hồi đúng, không báo chuyển phôi thành công trước khi lưu xong.
2. **Đóng F01-01-R2/X01-R2:** nối đúng các engine hiện có, bỏ việc tự sửa các số đo đang nhập. Giữ các ca cũ đã đạt.
3. **Đóng H01-R2 và các P2 còn mở:** di trú chữ ký cũ có kiểm; bảng dưỡng/cấu tạo đế/hướng dẫn lắp phải có phạm vi sử dụng rõ. Trường hợp chưa hỗ trợ cần khóa đúng đầu ra đó và thông báo trung thực, thay vì xuất lệnh có thể gây cắt sai.
4. **Bằng chứng workflow bắt buộc, không thay bằng test chuỗi nguồn:**
   - Tạo 210/30 → lưu → ô nhập vẫn 210/30 → lưu tiếp vẫn cùng ID, cùng số đo.
   - Mở ID A, sửa 215/35 → lưu chỉ cập nhật A; tạo B độc lập không đổi A.
   - Đang sửa hồ sơ công trình A → chọn công trình B → lưu ở B không thể thay dữ liệu A.
   - Chuyển từ cung sang cột/Tam cấp và lưu món mới không âm thầm đổi loại hồ sơ cũ.
   - Bộ số lẻ F01 trên phải khớp từ màn hình đến phôi và mốc cuối; xóa/nhập lại chiều cao cột không phát sinh phôi mẫu 300cm.
5. **Bàn giao checkpoint tiếp theo trên nhánh tính năng:** chạy cả 176 ca đang đạt và 4 ca bổ sung, kèm workflow browser. Giữ nguyên điều kiện nghiệp vụ; nếu thay API/biểu diễn dữ liệu, được đổi adapter test tương đương, không skip/xóa ca lỗi. Chưa merge/push master/deploy khi còn P1/P2.

Các ca browser dùng `CONTROL 159 A/B` tại origin localhost riêng, không dùng dữ liệu công trình thật. Control đã đóng tab và dừng preview. Báo cáo, test và bằng chứng được thêm vào working tree; mã ứng dụng giữ nguyên so với `159bd08`. Chủ dự án chuyển file này cho Gemini trong Antigravity; chưa có kênh gửi trực tiếp tới IDE từ phiên kiểm định này.
