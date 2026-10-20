# Control — Phúc tra P2 xưởng tại aa14c3b

Ngày kiểm: 20/10/2026. Nhánh `codex/craftsman-f01-f03`, HEAD `aa14c3b86c554f6edc6ac53ac169c3c11677ddfe`.

**Quyết định: CHƯA nghiệm thu đóng toàn bộ P2 xưởng; chưa đủ điều kiện phát hành toàn bộ.** Có phần đã đạt, nhưng kiểm độc lập phát hiện một lỗi P1 mất cấu hình cổ cong và các phần P2 chưa hoàn tất. G02-R2-01 tại c0da5d0 vẫn CLOSED; không yêu cầu thiết kế lại luồng đã nghiệm thu.

Control kiểm mã nguồn, chạy công cụ và thao tác trên production build qua origin QA riêng `http://127.0.0.1:4208/`. Không dùng dữ liệu công trình thật. Repo sạch đầu phiên; Control chỉ thêm test kiểm định, báo cáo và bằng chứng. Không sửa nguồn ứng dụng, commit, merge, push hay deploy.

## 1. Kết quả đã xác minh

| Phép kiểm | Kết quả thực chạy |
|---|---|
| Bộ test có sẵn, trước khi thêm ca Control vòng này | **213/213 đạt, 30 file**, exit 0; gồm hồi quy G02 |
| Build, gồm `tsc -b` | Exit 0; Vite 2.35s; PWA sinh thành công |
| Lint | Exit 0; **0 errors / 8 warnings** |
| Bảy ca nghiệm thu bổ sung của Control | **2 đạt / 5 trượt**, exit 1 |
| Browser | Đã tái hiện mất cổ cong sau lưu–mở–lưu, cao cổ 0, phôi âm, thiếu hướng dẫn cung lớn, hướng dẫn đà lệch tim và liên kết nắp/vai đế |

[Log baseline](./evidence-f01-f03/1020-r9-tests-baseline.txt), [build](./evidence-f01-f03/1020-r9-build.txt), [lint](./evidence-f01-f03/1020-r9-lint.txt), [test Control](./evidence-f01-f03/1020-r9-control-tests.txt), [mã test Control](./p2-workshop-control-aa14c3b.test.tsx).

Con số 213/213 là kết quả của bộ có sẵn, không bao gồm bảy ca mới. Sau khi thêm file Control, không được báo toàn bộ đang xanh: năm ca mới được giữ nguyên trạng thái trượt để kỹ thuật viên tái hiện. Control không chạy lại full suite lần nữa sau khi thêm file này.

Bundle JS `index-AuxQDK2m.js`: 1,452.43 kB, gzip 387.49 kB; cảnh báo >500 kB còn nguyên, không phải lý do phát sinh các lỗi dưới đây.

## 2. Phần được ghi nhận đạt

- **Hồ sơ Harness:** mô tả đã thu hẹp thành sổ kinh nghiệm và rào chắn bất biến/hồi quy, phù hợp khả năng đã chứng minh. Đóng yêu cầu chuẩn hóa mô tả; không suy rộng thành chứng nhận đã triển khai đầy đủ một framework nghiên cứu.
- **Bổ sung phôi vai dưới:** khi bật nắp trong cấu hình mặc định hai cấp, đã có hai cặp thanh vai. Ca cốt chữ nhật 30×80 cm cho bốn thanh, chiều dài trước/sau 49.6 cm, bên hông 99.6 cm, bản phôi 4.5 cm. Browser có hàng vai dưới trong bảng phôi. Đóng phần “thiếu danh mục phôi vai” cho cấu hình này, chưa đóng toàn bộ cấu tạo/tùy chọn đế (W05).
- **Cổ cong:** checkbox và hai ô chỉnh đã xuất hiện; nhập cao 16.5 cm, bù 6 cm tạo đúng phôi 16.5×227.2 cm cho cung 210/30. Bù 0 được giữ nguyên, không ép về 4 cm. Chưa đạt vòng đời hồ sơ và kiểm biên (W01–W02).
- **Hướng dẫn chia đà:** đã phân nhánh 1/2/3/K thay câu cố định ba tấm. Chưa đạt trường hợp hai cột không đều và hoàn thiện–ron–chừa xẻ (W03).

## 3. Điểm phải xử lý

### W01 — P1: mất lựa chọn cổ cong khi mở lại, lần lưu tiếp xóa phôi cổ

Nguồn: `src/components/cad/CurvedStoneWorkbench.tsx:143–153`. Payload `measurements` lấy C/h/W/dày/bù mép từ `arcResult`, nhưng bỏ sót `hasRiser`, `riserHeightCm`, `riserMarginCm`, dù engine đã trả ba trường đó. State mở lại tại dòng 48–50 vì vậy mặc định về không có cổ.

**Đã chạy qua App và IndexedDB thật:**

1. Công trình QA `CONTROL P2 aa14c3b`; nhập C=210, h=30, W=30; chọn cổ cao 16.5, bù 6.
2. Lưu #1: phiếu công trình có hai phôi, gồm cổ **16.5×227.2 cm**.
3. Chọn **Mở & Sửa** #1: C/h vẫn 210/30, nhưng checkbox cổ tự bỏ chọn, hai ô cổ biến mất và bảng chỉ còn phôi mặt.
4. Bấm lưu lại không đổi số: vẫn #1, phiếu gộp chỉ còn **một phôi**, mất phôi cổ.

[Trước lưu](./evidence-f01-f03/1020-r9-riser-before-save.json), [phiếu lần đầu](./evidence-f01-f03/1020-r9-riser-first-save-portfolio.txt), [mở lại](./evidence-f01-f03/1020-r9-riser-reopened.json), [ảnh mở lại bị mất tùy chọn](./evidence-f01-f03/1020-r9-riser-reopened-lost.png), [phiếu sau lưu tiếp](./evidence-f01-f03/1020-r9-riser-second-save-portfolio.txt).

**Đạt khi:** lưu và khôi phục đủ cấu hình cổ từ cùng kết quả tính; chọn → lưu → mở → lưu tiếp vẫn cùng ID, cùng hai phôi và số tùy chỉnh. Test round-trip component hiện trượt; bổ sung bằng chứng App/DB cho bản sửa. Không cần thay lại cơ chế key hay xác nhận C/h đã đạt ở G02.

### W02 — P2: tùy chọn cổ cong chưa kiểm miền giá trị trước xuất

Nguồn: `src/engine/math/curvedStoneGeometry.ts:235–247` và hai ô nhập mới của workbench.

- **Đã chọn cổ, cao=0:** engine bỏ qua phôi cổ, không báo lỗi; UI vẫn bật nút thêm phôi. Test gọi callback được với riêng phôi mặt. Xóa ô cao cũng bị `Number('')` đổi thành 0.
- **C=210, h=30, cao=15, bù=-500:** UI hiện phôi cổ **15×-278.8 cm**, nút xuất vẫn bật. Không lưu ca này vào DB QA.

[DOM cao bằng 0](./evidence-f01-f03/1020-r9-riser-zero-height.json), [DOM phôi âm](./evidence-f01-f03/1020-r9-riser-negative-stock.json).

**Đạt khi:** nếu đã chọn cổ thì chiều cao và mọi kích thước phôi phải hữu hạn, dương; số đang nhập dở/không hợp lệ phải báo rõ và chặn handler xuất tương ứng. Không được âm thầm bỏ món đã chọn. Giữ quyền chỉnh bù, gồm bù 0; không sửa bằng clamp hay ép lại về 4 cm. Không yêu cầu cấm mọi hiệu chỉnh âm nếu kết quả/cấu tạo vẫn có ý nghĩa; ca hiện tại trượt vì phát sinh chiều dài phôi âm.

### W03 — P2: hướng dẫn đà không khớp vị trí mạch; ron/chừa vẫn chỉ là câu chữ

Nguồn: `src/engine/math/columnAndFacade.ts:507–523, 564, 578`; `FacadeParams` tại dòng 312 chưa có tham số ron/phần chừa hay kích thước hoàn thiện từng tấm.

**Ca tái hiện:** cửa 260 cm, cột trái 20, phải 80, slab tối đa 220. Phủ bì=360. Hai phôi đà dài 180 cm; đường chia ở x=180, nhưng tim cửa ở x=20+260/2=150. Phần ghi chú từng phôi đã phân biệt đúng độ lệch 30 cm; bước 5 mới lại chỉ thợ “giáp tim cửa”, “ron tim cửa”. Browser hiện đồng thời bảng 2×180 và chỉ dẫn sai này.

[DOM/SVG trường hợp lệch cột](./evidence-f01-f03/1020-r9-facade-asymmetric.json), [ảnh bảng phôi và bước 5](./evidence-f01-f03/1020-r9-facade-asymmetric.png).

Bước 6 nói “phôi đà đã chừa mép xẻ” nhưng chưa có phép tính/phần nhập chừa tương ứng. Hai tấm 180 cộng khe nối 2 mm sẽ thành 360.2 cm **nếu coi 180 là chiều dài thành phẩm**. Phôi thô 180 có thể cắt sửa xuống phù hợp; Control không kết luận phôi thô bị hụt. Phần thiếu là mục tiêu hoàn thiện và lượng sửa mép chưa được chỉ ra, trong khi cẩm nang nói đã xử lý.

**Đạt khi:** bước lắp dùng cùng vị trí mạch thực của phương án; tách rõ kích thước thô và hoàn thiện, có ron/phần chừa do thợ chỉnh theo mối nối thực tế. Ví dụ chỉ tính một ron giữa rộng 2 mm, không có ron biên: tổng hai tấm hoàn thiện phải là 359.8 cm. Nếu chưa hỗ trợ phần hoàn thiện, ghi rõ phạm vi phôi thô, bỏ khẳng định đã tính chừa/ron và khóa đầu ra được trình bày như lệnh cắt hoàn thiện. Không biến 1.5–2 mm thành ràng buộc cố định cho mọi công trình.

### W04 — P2: hướng dẫn cung lớn/mép trong mới chưa tới được người thợ

Nguồn: `src/engine/math/curvedStoneGeometry.ts:213` có `templateAdvice` mới, nhưng `CurvedStoneWorkbench.tsx:409` chỉ render `compassAdvice`. Không có chỗ render `templateAdvice` trong workbench.

Browser C=100, h=80, W=25 cho R=55.625, góc 231.978°. Màn hình chỉ có lời chung “đóng đinh tâm/quay compa”, chưa có vị trí tâm, hai cách dựng mới hoặc trình tự lấy mép trong. Bảng vẫn sắp tăng x: **(-5.625,24.4) → (0,0) → (10,63) → … → (100,0) → (105.625,24.4)**. Đây không phải thứ tự đi dọc toàn cung; lời “chấm điểm rồi nối dưỡng” chưa phân biệt việc đó. Việc engine chứa chuỗi hướng dẫn không chứng minh UI đã hướng dẫn được.

[DOM bảng và lời hướng dẫn thực](./evidence-f01-f03/1020-r9-major-arc-ui.json), [ảnh browser](./evidence-f01-f03/1020-r9-major-arc-ui.png).

**Đạt khi:** đưa hướng dẫn tâm thực/chu vi và mép trong ra màn hình, cũng như đầu ra hướng dẫn được dùng để gia công; phân biệt rõ thứ tự vạch đường với bảng tra x. Chứng minh thợ dựng được cả hai nhánh ngoài và đường trong ở cung lớn. Có thể trình bày đường đi riêng hoặc sửa thứ tự điểm phù hợp, không bắt buộc một cấu trúc dữ liệu cụ thể. Nếu chưa làm đủ, khóa rõ đầu ra gia công cung lớn thay vì coi dòng engine mới là hoàn tất P2.

### W05 — P2: vai dưới đang phụ thuộc ô nắp trên, phần chừa vẫn cố định

Nguồn: `src/engine/math/columnAndFacade.ts:214–237`; nhãn checkbox tại `ColumnAndFacadeWorkbench.tsx:433–437`.

Browser bỏ chọn **“Có nắp đậy mặt trên đế cột”** làm mất luôn hai hàng **vai ngang cấp 1**, dù đế vẫn hai cấp với độ giật 5/2.5. Nhãn chỉ nói nắp trên, chưa thể hiện rằng toàn bộ vai dưới cũng bị bỏ. Chưa có lựa chọn/cấu tạo thay thế được giải thích cho mặt vai lộ. [Bằng chứng](./evidence-f01-f03/1020-r9-base-top-cap-off.json).

Đồng thời phôi vai đang cộng cố định 2 cm vào chiều dài và bản rộng; không có ô chỉnh phần chừa hoặc chỉ dẫn tách kích thước thành phẩm và khổ thô. Phôi dư không tự nó là lỗi hình học; phần chưa đạt là lựa chọn/cấu tạo/phần chừa chưa đủ rõ theo yêu cầu cũ.

**Đạt khi:** biểu đạt đúng phạm vi bật/tắt nắp và vai, hoặc tách chúng; mỗi mặt vai lộ có cách xử lý rõ hay cảnh báo/khóa tương ứng. Ghi rõ phôi thô, mục tiêu hoàn thiện/mí ghép và phần chừa có thể chỉnh. Giữ thành quả đã thêm đủ bốn thanh, không cần thêm mẫu chân cột mới.

### W06 — P2 cũ còn mở: neo/lắp, khía uốn và bằng chứng xưởng

Việc thêm chữ “tham khảo” vào cự ly neo là cải thiện, chưa đủ để đóng toàn bộ dòng cũ:

- `columnAndFacade.ts:573` vẫn ghi **“bắt buộc dùng bát inox dày 3mm”**.
- `curvedStoneGeometry.ts:247` vẫn đưa công thức khía rãnh cách **1.5–2 cm, sâu 2/3 bề dày** cho phôi cổ, chưa gắn vật liệu/cấu tạo được chọn.
- `curvedStoneGeometry.ts:412` vẫn bảo **sau 24h tháo đai**; dòng này chưa đổi theo điều kiện đóng rắn của sản phẩm thực dùng.

Không có hồ sơ thử vật liệu/keo/neo, thử giấy/Alu/ráp khô mới được cung cấp để Control kiểm. Đây là ghi nhận thiếu bằng chứng cho yêu cầu đã tồn tại, không phải kết luận rằng mọi thông số trên đều sai, cũng không phải Control đưa ra thiết kế neo thay thế.

**Đạt khi:** hướng dẫn số cụ thể được ràng buộc với cấu tạo/vật liệu và tài liệu sản phẩm đã chọn; nêu nguồn/phạm vi, phần thợ được chỉnh và điều kiện kiểm tại công trình. Nhánh chưa có cơ sở cần ghi giới hạn và khóa đầu ra tương ứng. Bằng chứng dưỡng/ráp khô thực tế phải do xưởng cung cấp; test phần mềm không thay được bước đó. Không yêu cầu xây framework hay thêm mẫu để giải quyết mục này.

## 4. Chỉ thị cho lượt sửa tiếp theo

1. Sửa **W01 trước**, thêm ba trường cổ vào snapshot và chứng minh lưu–mở–lưu không mất món trong App/DB.
2. Đóng W02–W05 bằng tình huống trên và giữ các số tùy chỉnh của thợ; không clamp ngầm. Giữ nguyên test Control cũ và bảy ca mới. Nếu thay cách trình bày hướng dẫn, có thể điều chỉnh matcher để kiểm đúng nội dung tương đương, không bỏ điều kiện nghiệm thu.
3. W06: cung cấp bằng chứng theo phạm vi đang bật, hoặc khóa nhánh chưa hỗ trợ và đề xuất phạm vi phát hành hẹp, rõ ràng. Không tuyên bố đã thử dưỡng/ráp khô khi chỉ chạy test.
4. Sau sửa: chạy test liên quan rồi full regression/typecheck/lint/build; gửi kết quả mới kèm bằng chứng workflow. Không yêu cầu kiểm lại toàn bộ các lỗi đã đóng nếu nguồn/luồng tương ứng không thay đổi.

**Không merge/push master/deploy trong quyết định này.** Giữ nguyên các thành quả đã nghiệm thu, đặc biệt G01, H01, X02 và G02. Chỉ mở phát hành khi các P1/P2 thuộc phạm vi cho sử dụng đã đóng hoặc đầu ra chưa hỗ trợ đã được khóa rõ.

## 5. Tính toàn vẹn bằng chứng

[Manifest SHA-256](./evidence-f01-f03/1020-r9-source-hashes.json) ghi nguồn đã xem và test mới. Sau kiểm tra, `git diff --exit-code HEAD -- src harness` trả exit 0: nguồn ứng dụng/Harness vẫn đúng aa14c3b. Các file phát sinh chỉ thuộc `docs/reviews`.

QA chỉ tạo công trình cục bộ trong origin riêng, không sửa công trình thật. Tab QA 32 và preview 4208 đã được đóng/dừng. Không có thao tác phát hành hay gửi tin sang Antigravity; tài liệu này là hồ sơ để Chủ dự án chuyển cho kỹ thuật viên.
