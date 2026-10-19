# Control Board kiểm định F01–F03 — b2dbd4f

Ngày 19/10/2026 · Nhánh `codex/craftsman-f01-f03` · Commit `b2dbd4f`.

## 1. Quyết định

**[YÊU CẦU SỬA ĐỔI / CHƯA NGHIỆM THU]**

Chưa cho gộp/push `master` hoặc deploy Vercel. Có lỗi P1 gây sai khoảng chia, hụt phôi, chỉ dẫn cung sai và mất số đo khi mở hồ sơ; có các điểm P2 chưa đủ bằng chứng để giao xưởng. Control tiếp nhận vai trò kiểm định độc lập, không sửa mã ứng dụng và không thực hiện phát hành trong lượt này.

### Bằng chứng đã chạy lại

| Kiểm tra | Kết quả độc lập |
| --- | --- |
| Git lúc bắt đầu | Đúng `b2dbd4f`, đúng nhánh, working tree sạch |
| Bộ bàn giao | **132/132 đạt, 19 test files** |
| 19 ca Control bổ sung | **6 đạt, 13 không đạt** |
| Chạy lại toàn bộ sau bổ sung | **138 đạt, 13 không đạt / 151 ca, 20 files** |
| `npm run build` | `tsc -b`, Vite, PWA đạt; còn cảnh báo bundle >500 kB |
| `npm run lint` | 0 errors, 11 warnings |
| Browser | Bản production localhost, công trình QA `CONTROL-F01-F03-b2dbd4f` |

File ca kiểm tra: [f01-f03-control-boundary.test.ts](./f01-f03-control-boundary.test.ts). Log: [ca Control](./evidence-f01-f03/1019-f01-f03-control-boundary.txt), [toàn bộ suite](./evidence-f01-f03/1019-f01-f03-full-suite.txt).

132 ca cũ vẫn đạt. Những lỗi dưới đây không được bao phủ bởi các ví dụ chuẩn đang có. Ca Control cho phép trả lỗi rõ ràng hoặc khóa trường hợp chưa hỗ trợ, thay vì bắt phần mềm xuất một phương án không thể làm. Không coi một lỗi runtime không liên quan là từ chối đầu vào hợp lệ.

## 2. Đánh giá chi tiết

### 2.1. F01 — Chia mặt bậc và đối chiếu cốt gạch

**Phần đúng:** hai mốc S01 với mặt 32cm, lợi 2cm, gối 1cm cho kết quả lần lượt `(khoảng cổ, mặt lộ, phôi) = (29,31,32)` và `(30,32,33)`. Công thức tổng chiều dài hoàn thiện `L_gạch + bù cổ đầu - bù cổ cuối` đúng khi các mốc đo và chiều cộng/trừ đã được xác nhận.

#### F01-01 — P1: mốc cuối không khép cốt và bảng đẩy cổ thiếu một khoảng

**Vị trí:** `src/engine/math/stepDivision.ts:175–187`, `:284–311`.

- `L_gạch=142.7cm`, bù đầu 2.5cm, bù cuối 3cm, 5 khoảng: tổng hoàn thiện **142.2cm**, mỗi khoảng chính xác **28.44cm**. Mã làm tròn trước thành 28.4cm rồi nhân số khoảng; mốc cuối là **142.0cm**, hụt **2mm**.
- Ví dụ chủ dự án: khoảng cần 30cm, gạch 28.5cm, 5 khoảng → đẩy cổ đầu **7.5cm**. Bảng lại tính cổ đầu `2.5 + (5-1)×1.5 = 8.5cm`, trong khi theo phần dịch chuyển đã công bố cộng với lớp đầu 2.5cm phải là **10.0cm**. Lời hướng dẫn và bảng chưa cùng một mốc.
- API hiện dùng N để chia N khoảng và tạo N+1 mốc ở chế độ A, nhưng chế độ B chỉ tạo N dòng cổ. UI chỉ ghi “N bậc”; chưa phân biệt số mặt, số khoảng và số cổ. Hai mảng `stepDetails` / `tapeMarksFromRiser1Cm` chưa được màn hình tiêu thụ thành bảng từng cổ như yêu cầu.

**Sửa:** xác định rõ mốc cổ đầu/cổ cuối và N khoảng tương ứng bao nhiêu cổ; tính tọa độ từng cổ từ mốc đã khóa rồi mới trình bày số. Không sửa riêng `(N-i)` bằng một con số khác để che lệch mốc. Giữ số đo tính toán, làm tròn ở phần hiển thị; mốc cuối phải khép đúng tổng cốt. Ca bảng 10.0cm được viết theo đúng hợp đồng 5 khoảng → 7.5cm trong chỉ thị; nếu đổi cách gọi N phải đổi đồng thời giao diện, ví dụ và toàn bộ bảng, không giữ hai cách tính mâu thuẫn.

#### F01-02 — P1: “Áp dụng” đưa sang phiếu cắt một bộ số khác

**Vị trí:** `TwoStepSectionDiagram.tsx:15`, `:343–346`; `App.tsx:1237–1245`, `:1662–1671`.

Tái hiện UI: chọn 2 bậc, mặt 32cm, lợi 3cm, gối 1cm. F01 báo khoảng cổ 29cm, **phôi 33cm**. Bấm “Áp dụng 29cm”: màn hình tam cấp thật vẫn dùng lợi 2cm, gối 0.5cm và báo **phôi 31.5cm**. Chênh **1.5cm**, không phải lỗi làm tròn. [Ảnh đối chứng](./evidence-f01-f03/1019-f01-apply-mismatch.jpg).

Nguyên nhân: callback chỉ truyền một số khoảng cổ; số lợi/gối/N của component con không đồng bộ với mô hình cha đang sinh phôi. Chế độ A còn đổi số khoảng hoàn thiện thành trường chiều dài gạch thô mà không mang theo mốc bù đầu/cuối.

**Sửa:** áp dụng cả bộ số đo đã chốt và đúng loại mốc vào cùng mô hình sinh phôi. Sau áp dụng, số khoảng, lợi, gối, mặt lộ, phôi và bảng mốc phải giống nhau ở F01, CAD và phiếu cắt. Kiểm cả tam cấp và hai vế thang, không chỉ test helper toán.

### 2.2. F02 — Cột, chân cột và mặt tiền

**Phần đúng trên mẫu chuẩn:** cộng bù hai bên để lấy phủ bì và công thức chồng mí có trừ hai lần dày đá. Mẫu cột 40cm, hở 2cm, đá 20mm cho phủ bì 48cm và hông lọt lòng 44cm. Mẫu mặt tiền hai cột bằng nhau 40cm + cửa 260cm + 40cm cho bố trí 182 + 79 + 79cm nằm trong khổ 220cm.

#### F02-01 — P1: nắp chân cột chữ nhật bị xẻ hụt

**Vị trí:** `src/engine/math/columnAndFacade.ts:191–210`.

Cốt 30×80cm, hở 2cm, đá 18mm, đế một cấp nhô 5cm → đế phủ bì **47.6×97.6cm**. Phần mềm xuất cả bốn thanh nắp **7×49.6cm**; không có hai thanh đủ chiều dài 97.6cm. Mã dùng `capW+2` cho cả bốn thanh và bỏ `capD`. Đã tái hiện trên UI. [Ảnh](./evidence-f01-f03/1019-f02-cap-short.jpg).

**Sửa:** bóc riêng hai thanh theo rộng và hai thanh theo sâu, có điểm đầu/cuối mòi rõ ràng và phôi bao chứa đủ viên hoàn thiện. Với đế hai cấp, phải chỉ rõ các mặt ngang lộ giữa hai tầng được đậy bằng viên nào; hiện chỉ có một bộ nắp trên cùng. Chưa gọi “bóc đầy đủ” khi thợ còn phải tự đoán các mặt lộ đó.

#### F02-02 — P1: chia mạch vẫn sinh tấm vượt khổ slab

**Vị trí:** `columnAndFacade.ts:309–335`, `:373–383`.

- Cửa 800cm, hai cột 40cm → đà dài 880cm, slab tối đa 220cm. Mã luôn chia ba: **200 + 340 + 340cm**; hai tấm 340cm không xẻ được từ khổ đã khai báo.
- Ngay mẫu mặc định cửa 260cm/slab 220cm, đáy đà vẫn là **một tấm dài 260cm** dù trán đà đã chia.

**Sửa:** số mảnh phải tăng theo khổ đá thật, không khóa luôn ba mảnh. Kiểm từng phôi của cả trán và đáy đà; mọi mảnh phải vừa khổ khai báo, tổng phần phủ phải khép đủ chiều dài, có tính ron và phần chừa riêng. Nếu không có cách chia trong giới hạn đã chọn, khóa xuất và báo lý do. Bản rộng nhỏ nhất nên là lựa chọn/gợi ý của thợ, không dùng số 40cm ngầm làm tiêu chuẩn cho mọi công trình.

#### F02-03 — P2: lấy nhầm tim toàn mặt tiền thành tim cửa

**Vị trí:** `columnAndFacade.ts:316–335`, `:451`; SVG mặt tiền trong `ColumnAndFacadeWorkbench.tsx`.

Cột trái 20cm, cửa 260cm, cột phải 80cm: tim cửa tính từ mép trái là **150cm**, nhưng bố trí hai tấm biên bằng nhau đặt tim tấm giữa tại **180cm**. Vẫn báo `isSymmetrical:true` và ghi đối xứng qua tim cửa; lệch **30cm**.

**Sửa:** lấy tim từ mốc cửa thật. Khi hai bên khác nhau, phần ngoài cùng có thể phải khác khổ; hoặc báo rõ không thể vừa phủ kín vừa đối xứng toàn bộ với các kích thước đang nhập. Không đổi số đo cột để ép đối xứng. Vẽ theo kích thước thật, không giữ hai hình cột bằng nhau rồi chỉ thay nhãn số.

### 2.3. F03 — Cung tròn, dưỡng và cột tròn

**Phần đúng:** `R=C²/(8h)+h/2` đúng cho dây và bụng cung đã xác định cùng một đường cong. Với cung nhỏ 200/20, R=260cm và dài cung khoảng 205.3cm là đúng. `α=180°/n` cho 8/12/16 múi lần lượt 22.5°/15°/11.25° là đúng khi máy lấy mốc 0° là cắt vuông mặt đá. Công thức `2R×tan(π/n)` là bề rộng mặt của khối đa giác có mặt ngoài tiếp xúc với đường tròn đích; riêng công thức này chưa chứng minh đủ thịt để mài tròn.

#### F03-01 — P1: chọn sai cung và làm tròn bán kính trước khi tính

**Vị trí:** `src/engine/math/curvedStoneGeometry.ts:82–100`, `:119–147`.

- Dây **100cm**, bụng **80cm** là cung lớn hơn nửa vòng: R chính xác **55.625cm**, góc **231.978°**, dài cung **225.214cm**. App báo **128.1°**, dài **124.3cm**. Phôi dài 104cm trong cách đặt dây ngang của bài còn nhỏ hơn bề ngang 111.25cm của cung. [Ảnh](./evidence-f01-f03/1019-f03-major-arc.jpg).
- Dây **100.1cm**, bụng **50.05cm** là nửa vòng đúng: góc phải **180°**. Làm tròn R trước khi tính khiến app báo **174.9°**. Không thể coi sai góc này là sai số trình bày.
- C=40/h=20/W=30 có R=20 và R trong phải âm: cấu tạo đang nhập không tạo được mặt bậc dạng vành cung. Mã tự đẩy R trong lên 5cm, làm đổi bản rộng thợ cần.

**Sửa:** giữ R đủ chính xác; với C,h dương có thể xác định góc bằng `θ=4×atan(2h/C)`, phân biệt cung nhỏ/nửa vòng/cung lớn. Với cung lớn, bảng một giá trị y cho mỗi x trên đoạn dây không mô tả được toàn bộ đường cong; phải dựng theo góc/điểm đầy đủ hoặc khóa rõ trường hợp chưa hỗ trợ. Yêu cầu `0<W<R` cho dạng vành cung đang dùng, không tự sửa R trong. Tính phôi bao từ toàn bộ đường cắt, kiểm cả hai tay/đầu cung và chừa xẻ, không áp `C+2×margin` một cách vô điều kiện.

#### F03-02 — P1: cột tròn có thể mài thủng mối ghép

**Vị trí:** `curvedStoneGeometry.ts:253–313`.

Ví dụ được API/UI cho chọn: cốt đường kính **100cm**, hở **2cm**, đá **18mm**, **8 múi**. Bán kính đích **R=53.8cm**, mặt trong nan cách tâm 52cm. Đỉnh góc trong cách tâm:

`R_góc_trong=(R-t)/cos(π/n)=52/cos22.5°=56.284394cm`.

Đỉnh trong đã nằm ngoài đường tròn cần mài về 53.8cm; phần thịt còn tại mối là **−2.484394cm**. Không thể mài thành vòng tròn kín như hướng dẫn. Cộng thêm 0.5cm bề rộng phôi không bù được thiếu độ dày này.

**Sửa:** tách chế độ để nguyên múi với chế độ mài tròn. Kiểm phần thịt còn `R−(R−t)/cos(π/n)` và mức thịt thợ yêu cầu trước khi cho mài/xuất. Gợi ý đổi số múi, dày phôi hoặc đường kính nhưng phải để thợ chọn; không tự đổi ba thông số đó. Ghi rõ mốc 0° của máy, mặt bóng, cạnh dài/ngắn và hướng vát. Kích thước hoàn thiện giữ số chính xác; khổ phôi được làm tròn ra ngoài riêng.

#### F03-03 — P1: tự thêm cổ bậc cao 15cm chưa được đo

**Vị trí:** `curvedStoneGeometry.ts:183–197`.

Phép tính đá cong chung luôn thêm một cổ bậc rộng **15cm**, dài cung cộng cố định **4cm**, dù người thợ chỉ nhập dây/bụng/bản rộng và bài còn dùng cho vòm hoặc mặt bàn. Không có ô đo cao cổ hoặc lựa chọn có cổ hay không. Một số đo không được cung cấp đang trở thành phôi thật trong phiếu gộp; đã thấy cổ 15cm khi lưu mẫu QA 210/30.

**Sửa:** chọn loại công việc trước; chỉ sinh cổ khi thợ chọn và nhập chiều cao/cấu tạo cổ, phần chừa hai đầu. Dưỡng hoặc mặt bàn/vòm không tự thêm cổ bậc. Không cố định quy trình khía sâu 2/3 đá để uốn cho mọi R/vật liệu/dày đá khi chưa kiểm chứng cách gia công đó.

### 2.4. Các điểm chung phải đóng trước phát hành

#### X01 — P1: sửa ngầm số đo và vẫn xuất phôi khi đang nhập dở

**Vị trí:** `stepDivision.ts:156–172`, `:263–269`; `columnAndFacade.ts:70–75`, `:289–296`; `curvedStoneGeometry.ts:75–79`, `:253–260`.

Cốt cột 8cm, hở 0, đá 8mm bị đổi thành cốt 10cm/hở 0.5cm/đá 10mm: phủ bì tính **13cm** thay vì 9.6cm; nếu trường hợp này không làm được phải báo không hỗ trợ, không sửa số. Dây cung nhập **0** lại ra mẫu dây **100cm** và hai phôi. UI vừa ghi C=0 trên hình vừa có phôi dây 100cm. [Ảnh](./evidence-f01-f03/1019-f03-zero-chord.jpg).

**Sửa:** kiểm số hữu hạn, số dương/số nguyên và điều kiện cấu tạo; giữ ô trống/nhập dở. Không dùng `|| mẫu` hoặc `Math.max` để biến số đo không hợp lệ thành mẫu có thể cắt. Mặc định được dùng khi thợ chủ động chọn mẫu tham khảo; thông số thiếu phải ngăn áp dụng/lưu lệnh cắt. Chặn Infinity trước mọi vòng lặp theo C/N để không làm treo ứng dụng. Cảnh báo khả năng gia công tách khỏi số đo, không ép hồ/hở/lợi/gối cố định.

#### X02 — P1: lưu phôi nhưng bỏ số đo công trình, mở sai bài

**Vị trí:** `src/App.tsx:2977–2991`, handler `cot_mat_tien:804–816`; props/callback của hai Workbench mới.

Hai callback đều gọi `handleSaveWorkItem(...,'cot_mat_tien',{},pieces)`: lưu `{}` thay cho số đo. Handler mở lại chỉ hiểu các trường cột cũ, không biết loại F02/F03.

Tái hiện: lưu cung **210/30**, chuyển sang F02, trong hồ sơ bấm “Mở & Sửa” mẫu cung. App báo đã khôi phục nhưng vẫn mở **cột vuông**; tự chuyển lại F03 chỉ thấy mặc định **200/20**. [Mở sai bài](./evidence-f01-f03/1019-f03-restore-wrong-module.jpg), [số mặc định sau mở](./evidence-f01-f03/1019-f03-restore-default-values.jpg).

**Sửa:** lưu loại bài, phiên bản, toàn bộ số đo/cấu tạo/mốc đo và ID hạng mục; mở đúng phân hệ và bộ số đo. Sửa hạng mục cũ phải cập nhật đúng ID, tạo mới phải thêm ID. Tái tạo phôi từ số đo còn hiệu lực; không chỉ lưu một danh sách phôi không truy được lý do tính.

#### X03 — P2: hình minh họa không đổi theo số đo, chưa phải dưỡng hình học đã kiểm

Cung ngoài luôn là đường `M 50 150 Q 210 50 370 150`, cung trong cũng cố định, kể cả đổi 200/20 thành 100/80. [Đối chiếu path DOM](./evidence-f01-f03/1019-f03-svg-paths.json). SVG mặt tiền cũng dùng các bề ngang cố định. Nếu chỉ là hình minh họa phải nói rõ; nếu dùng làm bản vẽ/cách lấy dấu phải vẽ từ cùng engine với bảng phôi.

Bảng mốc 10cm có ích cho cung nhỏ, nhưng chưa đủ cơ sở ghi “chuẩn 100%” hay đảm bảo từng milimet cho mọi dạng cung. Phải có mốc đầu/cuối/đỉnh thật, cách lấy cả mép ngoài và mép trong khi không quay được tâm, số đối chứng và giới hạn sai lệch. Bổ sung hướng dẫn thợ kiểm dưỡng thật trước chuyển sang đá.

#### X04 — P2: chưa nghiệm thu quy trình neo và lắp dựng như một cách dùng chung

Hướng dẫn đang chốt bát inox 3mm, râu phi 6, bước neo 60–80cm, đổ vữa từng đợt 1m, hoặc tháo đai sau 24h mà không gắn với tấm đá, nền, tải và hệ vật liệu cụ thể. Chưa có bằng chứng để gọi đây là quy trình chuẩn dùng được cho mọi công trình.

Phần phạm vi công khai của [ASTM C1242-26](https://store.astm.org/c1242-26.html) nêu việc chọn hệ neo đá phải xét tải, tính chất đá và điều kiện công trình; một số trường hợp cần người có chuyên môn về neo đá. [Natural Stone Institute — Vertical Surfaces](https://pubs.naturalstoneinstitute.org/pubview/2DE67591-E0D4-196E-0566-F134CCA32B13) cũng phân biệt nhiều hệ ốp/treo, kể cả đáy đà. Đây là căn cứ để Control chưa chấp nhận các con số đang in trong app như một cấu tạo đã được kiểm, không phải đề xuất một kích thước neo thay thế.

**Sửa:** liên kết hướng dẫn với cấu tạo đã được chọn/kiểm, tài liệu đúng hệ neo và keo; phần chưa có thiết kế phải ghi phần cần xác nhận, không khẳng định lắp ngay là an toàn. Chưa nghiệm thu thực địa chỉ từ việc có đủ năm dòng hướng dẫn.

#### H01 — P2: hợp đồng SHA-256 mới chưa được triển khai

Chỉ thị mới đính kèm yêu cầu `confirmationSignature` là SHA-256. Mã tại `contextStorage.ts:261` vẫn trả chuỗi ghép `HV02-CONFIRMED-R…-MAT:…`, không phải SHA-256.

Đây là **yêu cầu tăng thêm so với các lượt Control trước**, khi dấu nhận dạng số đo đã được chấp nhận mà không yêu cầu chữ ký mật mã. Không phủ nhận các ca hạ nháp/DB đã được đóng. Nhưng chưa thể tuyên bố đạt toàn bộ hợp đồng mới.

**Sửa:** xác định bản số đo có phiên bản, tính SHA-256 trên dữ liệu đã chuẩn hóa, kiểm lại khi dùng; xử lý rõ bản lưu cũ, giữ quy tắc hạ nháp/xóa phôi khi đổi số đo. Kiểm cả đổi vật liệu, số lẻ, góc, ron và đo lại. Băm dữ liệu không tự thay thế việc thợ xác nhận số đo hoặc kiểm hình học.

### 2.5. Ngôn ngữ và giới hạn kết luận

Hai từ cũ được yêu cầu loại bỏ không xuất hiện trong các nhãn F01–F03 đã thử. Lệnh tìm toàn bộ `src` vẫn thấy ba comment dùng từ cũ, nên báo cáo “0 kết quả toàn bộ mã nguồn” chưa chính xác. Không dùng comment nội bộ này làm điểm chặn xưởng; ưu tiên sửa các số liệu/cấu tạo sai và các câu “ăn khớp 100%”, “chuẩn 100%” chưa được chứng minh.

Các kết luận có test toán, trace mã, thao tác browser hoặc nguồn kỹ thuật được ghi rõ riêng. Chưa có biên bản thợ đo dưỡng, ráp khô hoặc nghiệm thu neo/tấm tại công trình. Việc app chạy trên điện thoại chưa chứng minh một phôi có thể xẻ đúng hoặc một cấu tạo treo đá đã được kiểm.

## 3. Chỉ đạo kỹ thuật tiếp theo cho Gemini trong Antigravity

1. **Khóa đầu ra sai trước:** X01, F03-01/02/03, F02-01/02. Trường hợp chưa hỗ trợ phải báo rõ và không phát lệnh cắt; không tự thay số để giữ màn hình xanh.
2. **Hoàn thiện một bộ số đo xuyên suốt:** F01-01/02 và X02; bảng mốc, hình, phôi, lưu/mở lại phải cùng số đo và cùng ID. Không mở rộng mẫu mới trong lúc các đường này chưa khép.
3. **Đóng các mục P2:** tim cửa thật, hình lấy dấu, hướng dẫn lắp và yêu cầu SHA-256 mới. Giữ các phần đã đạt và không làm hỏng G01/G02/HV02 đã kiểm trước.
4. **Kiểm chứng bắt buộc:** giữ các ca độc lập và bổ sung kiểm giao diện cho áp dụng 33cm → phiếu 33cm, lưu 210/30 → mở lại đúng 210/30, công trình hỗn hợp và trạng thái nhập dở. Bổ sung ca cột có hai cạnh khác nhau, khổ đá rất ngắn/rất dài, cung nhỏ/nửa vòng/cung lớn và đủ/thiếu thịt mài. Nếu đổi API, được đổi adapter test theo API nhưng giữ điều kiện nghiệp vụ; không skip/xóa hoặc đổi expected cho khớp lỗi hiện tại.
5. **Bàn giao lại checkpoint rõ ràng:** commit trên `codex/craftsman-f01-f03`, log toàn bộ test/typecheck/lint/build, bản vẽ và số đối chứng để thợ thử dưỡng/ráp khô. **Chưa merge/push master/deploy** khi còn P1/P2. Chỉ sau phúc tra đạt mới lập quy trình mở phát hành.

Control chỉ thêm file test, báo cáo và bằng chứng. Chưa có kênh gửi trực tiếp vào Antigravity; chủ dự án chuyển file này cho Gemini. Không có thao tác sửa ứng dụng, gửi tin bên ngoài hoặc phát hành nào được thực hiện trong lượt kiểm định.
