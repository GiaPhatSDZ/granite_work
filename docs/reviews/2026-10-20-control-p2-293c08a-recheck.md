# Control — Phúc tra checkpoint 293c08a

Ngày kiểm: **20/10/2026**. Nhánh `codex/craftsman-f01-f03`; HEAD `293c08ad1eb5af7f86f36dfd26045e0bcddf8c24`.

**Quyết định: đóng W01 và W02; chưa nghiệm thu toàn bộ W03–W06, chưa cho merge/push/deploy toàn bộ.** Phần sửa cổ cong đã đạt vòng đời lưu–mở–lưu. Tuy nhiên cấu hình mới của vai/nắp F02 lại thiếu trong snapshot, làm thay đổi danh sách cắt sau mở lại. Đây là **W05-R1, P1**, cần ưu tiên sửa. Không mở lại G02 hay những lỗi cũ đã nghiệm thu.

## 1. Công cụ và tính toàn vẹn

| Kiểm tra độc lập | Kết quả |
|---|---|
| Full suite có sẵn tại checkpoint | **220/220 đạt, 31 file**, exit 0, 64.10s |
| Bảy ca Control vòng aa14c3b | Đạt trong full suite; nội dung giữ nguyên |
| Typecheck/build | `npm run build`, gồm `tsc -b`, exit 0; Vite 4.88s; PWA thành công |
| Lint | Exit 0, **0 errors / 8 warnings** |
| Bốn ca Control bổ sung vòng này | **1 đạt / 3 trượt**, exit 1 |
| Browser production | Bundle `index-CSOJ3qFR.js`, origin QA riêng `127.0.0.1:4209` |

[Test baseline](./evidence-f01-f03/1020-r10-tests-baseline.txt), [build](./evidence-f01-f03/1020-r10-build.txt), [lint](./evidence-f01-f03/1020-r10-lint.txt), [test mới](./evidence-f01-f03/1020-r10-control-tests.txt), [mã test mới](./p2-workshop-control-293c08a.test.tsx).

Con số 220/220 là bộ có sẵn, chạy trước khi bổ sung bốn ca vòng này. Sau đó ba ca mới trượt; không được báo toàn bộ hiện xanh. Control không chạy lại full suite lần nữa sau khi thêm chúng. Bảy ca Control cũ không bị nới điều kiện: [đối chiếu SHA-256](./evidence-f01-f03/1020-r10-old-control-integrity.json) khớp manifest vòng trước.

Lượt test/build đầu trong sandbox gặp `EPERM` khi tạo tiến trình phụ/ghi tsbuildinfo, chưa phải kết quả kiểm ứng dụng. Đã chạy lại với quyền phù hợp và thu đủ kết quả thành công bên trên. Cảnh báo bundle >500 kB còn: JS 1,455.38 kB, gzip 388.73 kB; không phải lý do các ca nghiệp vụ trượt.

## 2. Các phần được đóng hoặc ghi nhận đạt

| Mục | Kết luận trong lượt này |
|---|---|
| **W01 — cổ cong mất sau mở lại** | **CLOSED**. Đã lưu #2, mở lại, lưu tiếp cùng ID; giữ checkbox, cao 16.5, bù 6, hai phôi gồm cổ 16.5×227.2 cm |
| **W02 — cổ cao 0/phôi âm** | **CLOSED**. Cao 0 và bù -500 gây phôi âm đều báo lỗi, không có nút xuất; bù 0 được giữ và vẫn có cổ đúng kích thước |
| **W03 — câu nối tim cửa sai ở ca lệch cột 20/80** | Đóng lỗi câu hướng dẫn của ca này: đã ghi mạch x=180 cm, lệch tim cửa 30 cm. Phần ron/thô–hoàn thiện vẫn mở |
| **W04 — không hiển thị templateAdvice** | Đóng phần UI. Cung 100/80 có hướng dẫn tâm thực, thứ tự chu vi và mép trong. Đầu ra sao chép còn giới hạn chưa nêu rõ |
| **W05 — nắp trên kéo theo vai dưới; phần chừa cố định** | Tùy chọn đã tách và bù đã chỉnh được. Test giữ vai dưới khi bỏ nắp trên, bù 0, đạt. Vòng đời lưu và kiểm miền giá trị chưa đạt |
| **W06 — văn phong cẩm nang** | Có cải thiện: bỏ câu tháo đai đúng 24h, thêm điều kiện theo nhà sản xuất/thử mẫu/hồ sơ tải. Chưa có bằng chứng thử thực tế để đóng toàn bộ |

Không yêu cầu kiểm lại Harness, H01, G01, X02, G02 nếu nguồn/luồng đã nghiệm thu không thay đổi.

### Bằng chứng đóng W01–W02 trên App/DB thật

Công trình QA `CONTROL P2 293c08a`; #1 là đế F02, #2 là cung F03. Không sử dụng công trình thật.

- [Cao cổ 0 bị chặn](./evidence-f01-f03/1020-r10-riser-zero-blocked.json), [bù làm phôi âm bị chặn](./evidence-f01-f03/1020-r10-riser-negative-blocked.json), [bù 0 vẫn được giữ](./evidence-f01-f03/1020-r10-riser-zero-margin.txt).
- [Trước lưu F03](./evidence-f01-f03/1020-r10-riser-before-save.json), [mở lại giữ đủ cấu hình](./evidence-f01-f03/1020-r10-riser-reopened.json), [ảnh mở lại đạt](./evidence-f01-f03/1020-r10-riser-reopened-pass.png).
- [Danh sách sau lưu tiếp vẫn #2/hai phôi](./evidence-f01-f03/1020-r10-riser-second-save-portfolio.txt), [phiếu gộp vẫn có cổ 16.5×227.2](./evidence-f01-f03/1020-r10-riser-grouped-after-resave.txt).

## 3. Các điểm còn phải xử lý

### W05-R1 — P1: snapshot F02 không lưu hai tham số mới

Nguồn: `src/components/cad/ColumnAndFacadeWorkbench.tsx:166–186`. State và phép tính nhận `hasTier1Shoulder`, `baseCapMarginCm`, nhưng object `measurements` gửi lưu vẫn dừng ở `hasBaseCap`, thiếu hai trường mới. Mở lại mặc định vai=true, bù=2.

**Đã tái hiện trên production build, lưu qua App và mở từ IndexedDB:**

1. Đế hai cấp trên cốt 30×80, hở 2, đá 18 mm; chọn có nắp trên, **bỏ vai dưới**, bù nắp **0**.
2. Lưu #1: 8 danh mục phôi; nắp trước/sau **2.5×42.6**, nắp hông **2.5×92.6**; không có vai dưới.
3. Mở & Sửa #1: vai dưới tự bật, bù tự thành **2**. Nắp đổi thành **4.5×44.6** và **4.5×94.6**; xuất hiện hai cặp phôi vai.
4. Lưu lại không chủ động đổi số: vẫn #1 nhưng danh mục lưu tăng **8 → 10**, tức thêm bốn thanh vai và đổi khổ nắp.

[Trước lưu](./evidence-f01-f03/1020-r10-base-before-save.json), [phiếu lần đầu](./evidence-f01-f03/1020-r10-base-first-save-portfolio.txt), [mở lại sai](./evidence-f01-f03/1020-r10-base-reopened.json), [ảnh reset cấu hình](./evidence-f01-f03/1020-r10-base-reopened-reset.png), [sau lưu tiếp](./evidence-f01-f03/1020-r10-base-second-save-portfolio.txt).

**Đạt khi:** lưu/khôi phục đủ hai tham số, giữ đúng cả `false` lẫn `0`; lưu–mở–lưu cùng ID không thêm món hoặc đổi khổ. Kiểm bằng ca component đã cung cấp và một vòng App/DB thật. Không cần thay lại cơ chế key/session đã đạt trước đây.

### W05-R2 — P2: phần bù mới có thể phát sinh phôi nắp/vai âm

Nguồn: `src/engine/math/columnAndFacade.ts:218–276`. `capMargin` được đổi sang Number và cộng thẳng vào phôi, chưa kiểm hữu hạn/kích thước đầu ra.

Ca đế như trên, bật cả vai và nắp, nhập bù **-100**: UI có vai **-97.5×-52.4 cm**, nắp trước/sau **-97.5×-57.4 cm**; nút thêm danh sách cắt vẫn bật. Không lưu ca phôi âm vào DB. [DOM/bảng/nút xuất](./evidence-f01-f03/1020-r10-base-negative-stock.json).

**Đạt khi:** kiểm miền giá trị trước phát phôi và chặn handler xuất tương ứng; mọi kích thước phôi phải hữu hạn, dương. Giữ bù 0, không clamp hay ép về 2 cm. Không cần cấm mọi hiệu chỉnh âm một cách máy móc; ca hiện tại sai vì phát phôi âm.

### W03 còn mở — ron/phần chừa của đà chưa được tính hoặc giới hạn rõ

`FacadeParams` tại `columnAndFacade.ts:318` vẫn không có tham số ron/phần chừa hoặc số hoàn thiện từng tấm. Bước 6 tại dòng 592 vẫn nói **“Kích thước phôi đà đã chừa mép xẻ chống mẻ góc”**. Bản sửa mới chỉ đổi vị trí mạch trong câu bước 5; không thay phần tính này.

[Browser đã sửa câu lệch tim nhưng vẫn giữ bước 6](./evidence-f01-f03/1020-r10-facade-asymmetric.json), [ảnh](./evidence-f01-f03/1020-r10-facade-asymmetric-guide.png). Vẫn hai tấm 180 cho phủ bì 360. Nếu chỉ có một ron giữa 2 mm, không ron biên, tổng chiều dài thành phẩm cần **359.8 cm**. Phôi thô 180 có thể sửa xuống phù hợp; Control không kết luận phôi thô bị hụt. Thiếu mục tiêu thành phẩm/độ sửa mép, không thể tuyên bố đã giải quyết toàn bộ ron/chừa.

**Giữ nguyên lựa chọn ở biên bản trước:** hoặc tính/tách thô–hoàn thiện–ron–chừa theo số thợ nhập; hoặc giới hạn rõ chỉ tính phôi thô, bỏ khẳng định đã tính chừa/ron và khóa đầu ra được trình bày như lệnh cắt hoàn thiện chưa được hỗ trợ. Không cần thêm mẫu mặt tiền để đóng mục này.

### W04 còn mở — nội dung sao chép chưa nêu phạm vi cung ngoài

Nguồn: `CurvedStoneWorkbench.tsx:180–194`. UI mới đã hiển thị đủ hướng dẫn, nhưng **Sao Chép Bảng** vẫn chỉ đưa header C/h/R và các dòng điểm sắp theo x; không có W, mép trong, vị trí tâm/thứ tự chu vi, cũng chưa nói đây chỉ là bảng tra mép ngoài.

Đã bấm nút thật và đọc nội dung clipboard do app vừa tạo: [nội dung sao chép](./evidence-f01-f03/1020-r10-major-arc-copied.txt). Dòng đầu là cực trái (-5.625,24.4), rồi (0,0), (10,63)…; không được hiểu là đường nối tuần tự quanh cung lớn. [UI đã có hướng dẫn](./evidence-f01-f03/1020-r10-major-arc-ui.json).

**Có hai cách đóng hữu hạn:** kèm hướng dẫn cần thiết cho việc dựng toàn bộ dưỡng vào nội dung gửi xưởng; hoặc giữ nút chỉ sao chép bảng ngoài nhưng ghi rõ **chỉ mép ngoài, không nối theo thứ tự dòng, chưa đủ để cắt cả viên** và trỏ người thợ tới hướng dẫn đầy đủ. Không yêu cầu đổi cấu trúc tọa độ nếu bảng đã được ghi phạm vi đúng. Ca Control chấp nhận đầu ra chỉ mép ngoài khi giới hạn này được nêu rõ.

### W06 còn mở — viết lời yêu cầu thử không phải bằng chứng đã thử

Việc điều kiện hóa keo/neo và nhắc bó ráp khô là cải thiện nội dung, được ghi nhận. Tuy nhiên checkpoint và thông tin bàn giao chưa có biên bản thử dưỡng giấy/Alu/ráp khô, mẫu vật liệu–keo/neo cụ thể hoặc kết quả đối chiếu thực tế để Control kiểm. Không thể đổi trạng thái thành đã nghiệm thu thực địa chỉ từ câu hướng dẫn mới hoặc 220 test phần mềm.

**Giữ điều kiện đã thống nhất:** cung cấp bằng chứng xưởng gắn với phạm vi cho sử dụng, hoặc khóa/ghi giới hạn nhánh chưa được xác nhận và đề xuất phạm vi phát hành hẹp. Đây không phải yêu cầu thêm framework, thêm mẫu hay Control đưa ra một công thức neo thay thế. Không khẳng định các số tham khảo đang có đều sai; phần còn thiếu là cơ sở và bằng chứng theo cấu tạo được dùng.

## 4. Phạm vi bàn giao tiếp theo

1. Ưu tiên **W05-R1**: sửa payload lưu và vòng đời hai tham số mới. Kiểm lại đúng ca bỏ vai/bù 0, cùng ID, danh sách cắt không đổi.
2. Đóng W05-R2 bằng kiểm miền giá trị, giữ tùy chỉnh hợp lệ. Bảo toàn các ca W01–W02 đã đạt; không sao chép lỗi thiếu trường lưu sang mẫu khác.
3. W03 và W04: thực hiện phần hỗ trợ còn thiếu **hoặc** chọn phương án giới hạn/khóa đầu ra đã nêu; không chỉ đổi báo cáo thành “đã xử lý toàn bộ”.
4. W06 cần hồ sơ từ xưởng hoặc giới hạn sử dụng rõ. Không tạo biên bản thử giả bằng phần mềm. Khi có bản sửa, chạy test liên quan và full regression/typecheck/lint/build, kèm bằng chứng workflow cho phần thay đổi.

**Không có lệnh merge/push master/deploy trong biên bản này.** W01, W02 được đóng, các phần đạt được giữ nguyên. Chỉ phát hành theo phạm vi không còn P1/P2 mở hoặc đã khóa đầu ra chưa hỗ trợ. Không thêm mẫu mới hay yêu cầu thiết kế lại những luồng đã đóng.

## 5. Dấu vết kiểm định

[SHA-256 nguồn và test](./evidence-f01-f03/1020-r10-source-hashes.json). Repo sạch khi bắt đầu; sau kiểm tra `git diff --exit-code HEAD -- src harness` trả exit 0. Control chỉ thêm test mới và tài liệu/bằng chứng trong `docs/reviews`, không sửa mã ứng dụng hoặc bảy test cũ.

QA dùng công trình cục bộ ở origin riêng; #1 và #2 không phải công trình thật. Tab 33 và preview 4209 đã đóng/dừng. Không commit/merge/push/deploy, không gửi tin trực tiếp sang Antigravity. Chủ dự án có thể chuyển biên bản này cho kỹ thuật viên để thực hiện đúng phạm vi còn mở.
