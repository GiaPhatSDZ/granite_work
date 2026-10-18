# Control kiểm định HV02 và các sửa lỗi nền — vòng 1

Ngày 18/10/2026. **Kết luận: chưa nghiệm thu để phát hành hoặc dùng phiếu HV02 cắt đá. Chuyển Gemini sửa các mục dưới đây rồi nộp kiểm định lại.**

Đã đọc báo cáo `BAO_CAO_NGHIEM_THU_HV02_VA_12_LOI_NEN.md` trong artifact Antigravity `cd46f332-a980-4f48-9c06-80e232861e35`, đối chiếu mã tại `D:\thoda-cad-pro` và [đặc tả](../superpowers/specs/2026-10-18-cam-nang-hinh-hoc-thuc-hanh-design.md). HEAD được kiểm tra là `53df165`; thay đổi triển khai đang ở working tree. Control không sửa mã ứng dụng, không commit/push/deploy trong vòng kiểm định này.

## 1. Bằng chứng chạy lại

| Kiểm tra | Kết quả quan sát |
|---|---|
| `npm test` trước khi thêm ca Control | 7 files, 66/66 tests đạt |
| `npm run build` | Đạt: `tsc -b` và Vite/PWA; có cảnh báo bundle lớn hơn 500 kB |
| `npm run lint` | Exit 0, có 9 warnings; một số thuộc mã cũ, không quy toàn bộ cho đợt này |
| `npm test -- docs/reviews/hv02-control.regression.test.ts --reporter=verbose` | **13/13 ca Control không đạt**, lỗi assertion có thể tái hiện |
| Trình duyệt tại `http://127.0.0.1:4180/` | Đã mở cẩm nang, xem S1/T1, nhập R=0 và kiểm tra nút in còn mở |

Lần chạy test trong sandbox ban đầu gặp `spawn EPERM`; chạy lại ngoài sandbox đã đạt 66/66. Đây không phải lỗi ứng dụng. 13 ca bổ sung thất bại do kết quả nghiệp vụ/hình học, không do môi trường.

File [hv02-control.regression.test.ts](./hv02-control.regression.test.ts) là bằng chứng tái hiện và yêu cầu hồi quy, được thêm sau khi xác nhận bộ 66 tests. Lệnh `npm test` toàn bộ từ thời điểm này cũng sẽ chứa các ca mới. Không xóa hoặc skip chúng để lấy lại màu xanh; có thể thay cách gọi khi refactor API, nhưng phải giữ điều kiện nghiệm thu tương đương.

## 2. Những phần đã có tiến bộ

- OH, HE, AE của ca R=30, r=12 đúng công thức; không ép bán kính dương nhỏ hơn 10 thành 10 trong HV02.
- Đã có mục truy cập cẩm nang từ màn hình thợ, hai bộ nội dung lấy dấu, 16 thẻ và sơ đồ ráp.
- Dưỡng được tách khỏi phôi trong module HV02 và nhánh `star_8` cũ.
- `evaluateCraftsmanDraft` không còn mutate đối tượng truyền vào; đã bỏ việc evaluator tự đổi chiều dày theo độ sâu chỉ.
- Bộ lưu đã kiểm tra `projectId` khi cập nhật một hạng mục; ID được đưa lên Wizard để tồn tại qua đổi bước.
- Đã bỏ các mô tả bù cố định +2 cm/-1 cm tại QuickEditPopover; biểu diễn gia công cạnh đã chuyển khỏi regex toàn ghi chú.

Các điểm này chưa đủ để kết luận “đã sửa triệt để 12 lỗi” hoặc “HV02 hoàn tất”.

## 3. Các lỗi phải sửa

### C01 — P1: Dưỡng trái và phải đang là cùng một hình

**Vị trí:** `src/engine/math/hv02Star8.ts:476–486`, `:621`, `:638`.

S dùng các điểm O=(0,0), A=(30,0), E=(11.086554…,4.592201…). T vẫn dùng đúng ba điểm ấy, chỉ đổi thứ tự thành O,E,A. Đổi thứ tự nối không tạo đối xứng. Cả thẻ phôi lẫn dưỡng T vì thế cùng tay với S khi giữ mặt bóng và mốc OA. Nếu làm theo các hình này, người thợ có thể cắt hai nhóm cùng tay, trong khi sơ đồ ráp lại đòi hai tay đối xứng.

**Bằng chứng:** ca kiểm tra hướng E đối với cùng trục O→A thất bại; ảnh [hai thẻ mặc định](./evidence-hv02/default-cut-cards.jpg).

**Yêu cầu:** phản chiếu tọa độ thực, sau đó đưa vào hộp phôi với phép tịnh tiến có khai báo. Giữ nhãn O/A/E, mặt bóng, hướng vân và cạnh gia công đi cùng phép biến đổi. Test cần so sánh phép phản chiếu theo mốc có nhãn, không chỉ kiểm số đỉnh, thứ tự mảng hoặc diện tích.

### C02 — P1: Số mẫu HV02 được mở thành lệnh cắt dù chưa xác nhận

**Vị trí:** `src/engine/math/hv02Star8.ts:164–175`; `src/components/guide/HV02InteractiveGuide.tsx:29–43`, `:104–108`, `:699–716`.

Chỉ cần R/r hợp lệ và ron=0, `canExportConfirmedCutSheet` thành true. Mở mới bài với mẫu 30/12, chưa nhập số công trình, chưa xác nhận, vẫn có nút “Sao chép lệnh cắt”, thẻ không gắn nháp; hàm sao chép tạo tiêu đề “LỆNH CẮT BÀI HV02”. Không có trạng thái xác nhận hoặc phiên bản đo của HV02. Vì vậy khẳng định “toàn bộ dữ liệu nháp đều được gắn cờ” không đúng với đường đi này.

**Yêu cầu:** tách hình học hợp lệ, đủ thuật toán gia công và thợ đã xác nhận thành các trạng thái khác nhau. Đợt HV02 hiện tại chỉ xuất dưỡng hình học/bảng viên danh nghĩa ghi rõ chưa bù ron và phạm vi gia công. Ron=0 không đồng nghĩa được nghiệm thu. Sửa số đo phải hủy xác nhận cũ; cùng quy tắc cho sao chép từng viên, toàn bộ, in, lưu và xuất hồ sơ. Test cũ đang yêu cầu ron=0 tự mở confirmed sheet cần đổi theo đặc tả, không giữ hành vi sai làm chuẩn.

### C03 — P1: Đầu vào sai vẫn sinh hình thay thế và còn đường in

**Vị trí:** `src/engine/math/hv02Star8.ts:139–181`; `HV02InteractiveGuide.tsx:132–202`, `:385–402`, `:465–473`; `fieldModules.ts:106`.

- R=0: có báo lỗi, nhưng `safeR` lấy 30, vẫn tạo 3 dưỡng và 16 viên. Trình duyệt đã xác nhận ô R=0 trong khi bảng đối chứng vẫn OA=30; chuyển sang làm dưỡng vẫn bấm in được. Lỗi chỉ hiển thị ở tab công trình.
- `jointGapMm=-1` hoặc NaN, `stoneThicknessMm=-18`, `rotationDeg=Infinity`, `sawKerfMm=-100` đều không bị từ chối bởi module. Có trường hợp vẫn cho phép xuất confirmed sheet.
- Hàm sao cũ cũng đổi bán kính không hợp lệ về 10, dù đã bỏ `Math.max`.

**Yêu cầu:** kiểm tra mọi trường số hữu hạn, R/r và dày đá dương, ron/hao cắt/phần chừa không âm; góc quay hữu hạn. Dữ liệu sai không tạo dưỡng/phôi thay thế. Nếu muốn giữ hình cũ, phải tách thành bản xem trước cũ có nhãn rõ, không cho xuất dưới số nhập mới. Hiển thị lỗi xuyên các tab; khóa in/xuất tại cả handler và giao diện. Không mặc định lại độ dày 18 khi thợ xóa ô nhập.

### C04 — P1: Khổ phôi có thể nhỏ hơn viên cần cắt

**Vị trí:** `src/engine/math/hv02Star8.ts:199–205`.

Ca R=30, r=12.1, hao cắt=0, chừa mài=0: E có độ rộng **4.6304695316 cm**, nhưng phôi trả **4.6 cm**, thiếu khoảng **0.3047 mm**. Nguyên nhân là `Math.round(... * 10)/10` ngay trong khổ phôi. Một ca mặc định có dư không chứng minh được mọi trường hợp đều chứa hình.

Ngoài ra, đang cộng `(sawKerfMm + grindMarginMm)/10` vào hai kích thước hộp, không mô tả cạnh nào chừa, không dịch đường hoàn thiện ra khỏi hai mép đặt tại 0. Giao diện không cho sửa hai tham số này nhưng module tự dùng 3 mm và 1 mm. Đây chưa phải mô hình chừa mài theo cạnh đã kiểm chứng.

**Yêu cầu:** khổ bao lấy từ toàn bộ tọa độ chính xác; nếu làm tròn khổ xẻ thì làm tròn ra ngoài với bước do thợ chọn. Ron, hao cắt và chừa mài tách biệt; không tự nhận đã tính đường cắt khi mới cộng dư hộp. Hiển thị rõ phần nào chỉ là dự trù. Thử cả số lẻ, không chừa, chừa mỗi cạnh và phép đổi hướng phôi.

### C05 — P1: In “A4 tỷ lệ 1:1” làm mất phần dưỡng ngay với ví dụ mặc định

**Vị trí:** `src/components/guide/HV02InteractiveGuide.tsx:137`, `:161–170`.

Trang rộng 210 mm; nhóm dưỡng dịch X=40 mm; A đặt ở X=R×10. Với R=30, A nằm tại **340 mm**, ngoài trang 130 mm. Không có chia trang, dấu nối hoặc xử lý hình lớn. Thu nhỏ cho vừa giấy thì mất tỷ lệ 1:1. Hiện chỉ có thước kiểm ngang, một tay dưỡng và không có nhãn trạng thái phù hợp khi ron>0/đầu vào sai.

**Yêu cầu:** xuất SVG có kích thước vật lý đúng và in ghép A4, có lề, vùng chồng, dấu nối, số trang, thước kiểm X/Y, O/A/E và hai tay S/T. Giữ tỷ lệ 100% khi ghép; báo hướng dẫn kiểm bằng thước thật. Test trang chứa đủ mọi phần đường bao cho R=8,30,60 và cả mẫu xoay. Kiểm tra bản PDF/in xem trước thực tế, không chỉ có nút “In”.

### C06 — P1: Luồng sao 8 cánh cũ vẫn dùng hai bán kính eo khác nhau

**Vị trí:** `src/engine/math/fieldModules.ts:619–621`, `:658–671`; `src/App.tsx:3736–3737` và canvas sao cũ.

Với R=30, hướng dẫn dưỡng vẫn OE=12 (`0.4R`), còn kết quả hình/khổ dải dùng eo=16.2 (`0.54R`). Đổi câu “đường chéo” thành “22.5°” chưa giải quyết mâu thuẫn. App truyền eo 16.2 sang cẩm nang từ chế độ kỹ thuật. Nhánh cũ còn hướng dẫn vát sống 12–15° trong khi bài mới là ghép phẳng.

**Yêu cầu:** nối sao 8 cánh phẳng cũ vào cùng mô hình đã kiểm định, hoặc ngừng xuất gia công từ nhánh đó và chuyển rõ sang HV02. Không duy trì hai nguồn tính khác nhau rồi chỉ thêm nút mở bài. Tách mẫu nổi vật lý bằng tên/phạm vi riêng; không áp quy trình nổi cho ghép phẳng.

### C07 — P1: Luồng xác nhận Wizard chưa nhất quán giữa màn hình và hồ sơ

**Vị trí:** `src/features/contextLibrary/draft.ts:17–19`; `src/features/craftsmanWizard/WorkshopCutCardsView.tsx:129–147`; `CraftsmanWizard.tsx:68–92`.

- `confirmContextDraft` tính signature từ dữ liệu trước khi đổi `fieldSources` thành confirmed; chữ ký khác chính đối tượng trả về. Ca Control tái hiện lỗi này.
- Nút xác nhận chỉ lưu `confirmedDraft` xuống DB và cập nhật ID; không đưa draft đã xác nhận về state cha. Màn hình/phiếu hiện hành vì vậy vẫn dùng draft cũ. Handler còn báo “chốt lệnh cắt thành công” ngay cả khi `confirmContextDraft` trả `confirmed:false`, ví dụ nháp số mẫu.
- Wizard vẫn đổi aggregate `measurementSource` thành measured khi sửa một trường, chưa kiểm nguồn toàn bộ; khi sửa cũng không xóa confirmed/signature bằng API chung. Dữ liệu nguồn mới chủ yếu được dùng để ghi chú, chưa bảo vệ đầy đủ việc chốt/xuất.

**Yêu cầu:** dùng một luồng update/confirm chung, cập nhật state cha và dữ liệu lưu thống nhất. Tính signature sau khi có trạng thái cuối; kiểm signature khi dùng phôi xác nhận. Hiển thị đầy đủ số mẫu còn lại, yêu cầu thợ kiểm nhận rõ trước khi chuyển nguồn; một lần sửa ô không xác nhận cả mẫu. Chỉ thông báo thành công khi điều kiện chốt thực sự đạt. Test qua thao tác Wizard thật, không chỉ gọi helper riêng lẻ.

### C08 — P2: “Viền độc lập” chưa cho nhập đủ bốn viền

**Vị trí:** `src/features/craftsmanWizard/coreTemplates.ts:18–65`, `:682–686`; `TouchSketchpad.tsx:46–63`.

Đã có công tắc, nhưng danh sách nhãn chiếu nghỉ chỉ có `frontBorder`, không có ô cho trái/phải/sau. Tắt liên kết vì thế chỉ sửa được viền trước. Evaluator vẫn tự điền ba viền thiếu theo viền trước trên bản clone, làm nháp thiếu số được đánh giá hợp lệ.

**Yêu cầu:** hiển thị đủ bốn cạnh khi tách liên kết; lưu lựa chọn cùng nháp; không tự điền cạnh thiếu khi tính. Kiểm tra front/back/left/right=12/17.25/20/15, chuyển bước rồi trở lại, tính nhân và xuất phiếu giữ đúng bốn số. Nút liên kết phải rõ trên điện thoại, không chỉ còn biểu tượng không có trạng thái đọc được.

### C09 — P2: Hình ráp bị làm tròn độc lập với hình phôi

**Vị trí:** `src/engine/math/hv02Star8.ts:537–547`.

R=30, r=12, xoay 13°: tổng diện tích từ tọa độ các miếng trên sơ đồ ráp là **1102.3832 cm²**, trong khi kết quả báo **1102.1282852114584 cm²**. Sai khác khoảng 0.2549 cm² do `round2` trên từng tọa độ. Đây là bằng chứng các đầu ra không còn dùng cùng hình chính xác, không phải tiêu chuẩn dung sai gia công 5e-9 cm² ngoài xưởng.

**Yêu cầu:** giữ số đầy đủ trong hình học, chỉ làm tròn chữ hiển thị. Kiểm tra độc lập diện tích từ đỉnh, cạnh chung, giao nhau và phủ kín. Test hiện tại mang tên “không chồng lấn” chỉ kiểm công thức diện tích có sẵn, số đỉnh và O chung; nó chưa kiểm việc chồng lấn.

### C10 — P2: Hướng dẫn động và sơ đồ ráp chưa đạt yêu cầu thao tác

**Vị trí:** `src/components/guide/HV02InteractiveGuide.tsx:80–94`, `:527–580`, `:745–771`, `:794`.

Trình phát hiện chuyển slide theo timer, nhấp nháy đường bằng `animate-pulse`; chưa vạch dần nét, không giữ đường/mốc của các bước trước. Hướng dẫn thước/ke dùng Y dương đi xuống màn hình nhưng chữ nói “lên”; sơ đồ ráp lại dùng -Y. ViewBox ráp cố định ±40 cắt mất đỉnh khi R>40. Sơ đồ chưa gắn S1/T1… lên từng vị trí. Chữ “khít 100%” vẫn có ở dòng 794 của màn hình mới.

**Yêu cầu:** dựng nét mới theo tiến trình, giữ mốc đã vẽ, pause dừng đúng vị trí; thống nhất hệ trục và mặt nhìn hoặc chú thích rõ chuyển hệ. Fit theo hộp bao thực và nhãn. Cho chạm mã viên để thấy vị trí ráp/cạnh tiếp giáp, đổi phương pháp vẫn cùng dữ liệu. Thay hứa khít tuyệt đối bằng số đối chứng/ráp thử. Kiểm tra với nhiều kích thước ở 360 và 390 px.

### C11 — P2: HV02 chưa lưu hồ sơ và phục hồi công việc đang dở

**Vị trí:** `HV02InteractiveGuide.tsx:22–58`; `CraftsmanWizard.tsx:216–223`.

Toàn bộ đầu vào, phương pháp và bước đang xem là state cục bộ modal; không có projectId/workItemId hay lưu Dexie. Đóng modal sẽ unmount và mở lại số mặc định, không có phiên bản phiếu. Wizard đổi công trình mới chỉ reset ID, chưa reset/khôi phục draft theo công trình, nên vẫn có nguy cơ đem số nhà A sang nhà B.

**Yêu cầu:** lưu nháp HV02 theo công trình/hạng mục, tách số mẫu/số nhập, version đầu vào và xác nhận; phục hồi đúng bước sau khi đóng/mở hoặc tải lại. Đổi công trình phải đổi hồ sơ tương ứng. Kiểm tra offline trên bản production đã tải, không chỉ kiểm Service Worker được tạo.

## 4. Chỉ đạo sửa tiếp cho Gemini trong Antigravity

Thực hiện theo ba gói, không thêm mẫu mới ngoài HV02 ở vòng này:

1. **Khóa sai số và đầu ra sai:** C01–C07, C09. Viết ca tái hiện trước; thống nhất model/đường xuất cũ và mới; giữ toàn bộ số nhập hợp lệ. Khi thiếu thuật toán gia công thì cho lưu/xem hình danh nghĩa có nhãn, không phát phiếu đã chốt.
2. **Hoàn thành thao tác thực dụng:** C05, C08, C10, C11. Dưỡng in đủ hình, hai tay đúng, bốn viền chỉnh riêng, hình động có nét vạch, sơ đồ có mã viên, nháp được phục hồi theo công trình.
3. **Nộp bằng chứng kiểm định lại:** chạy toàn bộ tests, typecheck/build/lint; nộp bảng từng C01–C11 kèm file/dòng sửa, ca test, kết quả, giới hạn còn lại. Đính kèm ảnh trên điện thoại và bản dưỡng SVG/PDF kiểm tỷ lệ; không chỉ chụp terminal xanh.

13 ca Control đã cung cấp là điểm bắt đầu, chưa bao phủ in 1:1, UI state, lưu/khôi phục hay từng trường hợp offset. Bổ sung integration/browser tests cho những đường đi đó. Test “hai phương pháp trùng nhau” phải kiểm cả dữ liệu bước A và B; test “16 viên kín hình” phải tính từ polygon, không đọc lại metrics cùng hàm.

Nếu thay API khi sửa, ghi rõ cách chuyển test tương ứng; giữ nguyên ý nghĩa hình học và điều kiện chốt/xuất. Không bỏ test cũ nếu nó vẫn phản ánh hành vi đúng; chỉ sửa kỳ vọng đang mâu thuẫn đặc tả, ví dụ ron=0 tự được xác nhận.

## 5. Điều kiện nghiệm thu lại

- Không còn C01–C07 ảnh hưởng vật liệu, dưỡng hoặc phiếu cắt; các khả năng công bố ở C08–C11 phải hoạt động thực tế hoặc được ghi rõ chưa hỗ trợ và không mang nhãn hoàn tất.
- Bộ test ứng dụng và ca Control đều đạt, có bằng chứng UI/in/lưu hồ sơ ngoài unit tests.
- R=30/r=12 vẫn cho OH=11.08655439013544, HE=4.592201188381077, AE=19.46295806376496 cm; hai tay đối xứng; mọi phôi chứa đúng hình; 16 viên phủ đúng bông sao.
- Thợ làm dưỡng giấy/Alu và ráp thử theo phiên bản bài, ghi sai lệch và dung sai thực tế. Kiểm chứng trên máy không thay thế bước này.
- Chưa push `master` hoặc deploy Vercel cho bản đang bị từ chối nghiệm thu. Có thể lưu checkpoint trên nhánh làm việc riêng; commit không phải chứng nhận đủ điều kiện cắt đá.

Control chưa có kênh gửi trực tiếp vào Antigravity. File này là lệnh sửa cụ thể để chủ dự án chuyển cho Gemini; không ghi “Gemini đã nhận việc” khi chưa có bằng chứng nhận.
