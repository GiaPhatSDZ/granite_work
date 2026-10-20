# SỔ KINH NGHIỆM KIỂM ĐỊNH BẤT BIẾN & HỒI QUY XƯỞNG ĐÁ
## Dự án: Thợ Đá CAD Pro (thoda-cad-pro)
### Phạm vi: Tổng kết bài học nghiệp vụ thực chiến và quy tắc kiểm định bất biến hình học (Lấy cảm hứng từ cấu trúc Harness)

---

<!-- ENTRY 1: THƯỚC ĐO TỶ LỆ IN ẤN -->
<experience>
cue: Khi xuất dưỡng in A4 hoặc in bìa carton 1:1 cho xưởng đá (HV02, Cung cong)
lesson: Bắt buộc bố trí 2 thước kiểm tỷ lệ độc lập vuông góc 90° (thước X ngang, thước Y dọc) với vạch chia centimet thực tế và viewBox chuẩn mm, không bao giờ tin cậy vào cơ chế co giãn tự động của trình duyệt web hoặc máy in di động.
evidence: Đợt kiểm định R2-02 (R=60, r=50) bị Chrome in co về 64.71% nếu thiếu viewBox mm; sau khi bổ sung thước kiểm chuẩn X/Y và đơn vị mm cố định, layout SVG và tỉ lệ in CSS đạt đúng kích thước danh nghĩa trong các bài test tự động.
confidence: Cao (Đã xác minh qua bài test tự động và kiểm tra layout SVG mm)
</experience>

<!-- ENTRY 2: BẢO VỆ SỐ ĐO & KHÔNG TỰ SỬA DỮ LIỆU -->
<experience>
cue: Khi xử lý tham số đo đầu vào bất thường (C <= 0, h <= 0, W >= R, R thô <= 0)
lesson: Tuyệt đối không dùng Math.max() hoặc giá trị fallback mẫu ngầm để biến số đo sai thành hình vẽ hợp lệ. Phải báo lỗi rõ ràng hoặc khóa trạng thái xuất phôi, giữ nguyên ô nhập để thợ đối chiếu hiện trạng công trình.
evidence: Ca kiểm tra F03-01 / X01 (Dây C = 0) từng bị fallback thành C = 100cm gây xuất lệnh cắt ảo; sau khi sửa hệ thống khóa lệnh cắt và trả lỗi miền giá trị rõ ràng.
confidence: Cao (Đã kiểm chứng độc lập)
</experience>

<!-- ENTRY 3: TÍNH TOÁN CUNG TRÒN & CUNG LỚN -->
<experience>
cue: Khi tính toán bán kính R, góc ở tâm θ và khổ phôi bao từ Dây cung C và Bụng vồng h
lesson: Sử dụng công thức θ = 4 * atan(2h / C) thay vì asin(C / 2R) để không bị giới hạn ở góc 180°. Với bán kính R, giữ độ chính xác kép trong phép chia góc; chỉ làm tròn kết quả ở lớp trình bày. Với cung lớn (h > C/2), bề rộng phôi bao tối thiểu là 2R.
evidence: Ca F03-01: Dây 100cm, Bụng 80cm cho θ = 231.98° (thay vì 128.1°); Nửa vòng tròn C=100.1, h=50.05 giữ nguyên góc 180.0° (thay vì 174.9°).
confidence: Rất cao (Đã kiểm chứng độc lập qua 19 tests)
</experience>

<!-- ENTRY 4: KIỂM ĐỊNH MÀI TRÒN CỘT TRÒN ĐA GIÁC -->
<experience>
cue: Khi chia múi nan đá ốp cột tròn và gia công bo tròn ngoại tiếp
lesson: Phải kiểm tra độ sâu mài tròn tại mối nối: R_inner_vertex = (R_fin - T) / cos(π / n). Nếu R_inner_vertex >= R_fin thì bề dày đá T không đủ thịt để mài tròn (sẽ bị mài xuyên thủng mối ghép). Phải từ chối cưa xẻ và yêu cầu tăng số múi n hoặc tăng độ dày đá T.
evidence: Ca F03-02: Cột tròn D = 100cm, 8 múi, đá 18mm có độ hụt thịt âm -2.48cm; hệ thống phát hiện và chặn cưa xẻ, cứu phôi đá đắt tiền của xưởng.
confidence: Rất cao (Đã xác minh bằng hình học giải tích và vitest)
</experience>

<!-- ENTRY 5: BÓC TÁCH NẮP ĐẬY CHÂN CỘT CHỮ NHẬT -->
<experience>
cue: Khi bóc tách nắp đậy mặt trên của chân cột giật cấp hình chữ nhật
lesson: Bóc tách độc lập 2 thanh trước/sau theo chiều rộng (W_cap + 2cm bù mòi) và 2 thanh bên hông theo chiều sâu (D_cap + 2cm bù mòi). Tuyệt đối không sao chép kích thước W cho cả 4 thanh nắp.
evidence: Ca F02-01: Cốt 30x80cm, đế 47.6x97.6cm sinh 2 thanh dài 49.6cm và 2 thanh dài 99.6cm, chấm dứt tình trạng thợ cắt hụt 48cm đá nắp hông.
confidence: Cao (Đã kiểm chứng qua ca F02-01)
</experience>

<!-- ENTRY 6: CHIA MẢNH ĐÀ NGANG VÀ ĐÁY ĐÀ MẶT TIỀN -->
<experience>
cue: Khi bố trí mặt tiền đá hoa cương có chiều rộng đà vượt khổ đá slab khả dụng
lesson: Số mảnh chia đà phải tự động tính K = ceil(W_total / maxSlab) và đáy đà (soffit) phải chia M = ceil(clearSpan / maxSlab). Bố trí đối xứng qua tim cửa thật khi 2 cột bằng nhau; kiểm tra điều kiện đối xứng thực tế trước khi cam kết isSymmetrical.
evidence: Ca F02-02: Cửa 800cm chia 5 mảnh <= 220cm; Cửa 260cm đáy đà tự chia 2 tấm 130cm thay vì 1 tấm 260cm vượt slab.
confidence: Cao (Đã kiểm chứng qua ca F02-02)
</experience>

<!-- ENTRY 7: KHÉP CỐT VÀ ĐỒNG BỘ BỘ SỐ ĐO CHIA BẬC -->
<experience>
cue: Khi chia khoảng cổ bậc và tính phôi hoàn thiện từ cốt gạch (F01)
lesson: Mốc kéo thước cuối cùng phải khép đúng 100% bằng tổng chiều dài hoàn thiện (không tích lũy sai số làm tròn). Nút "Áp dụng" trên giao diện phải truyền đồng bộ cả bộ thông số (khoảng cổ, lợi, gối, số bậc, bản phôi) sang mô hình sinh phôi và CAD, tránh chênh lệch số đo giữa các màn hình.
evidence: Ca F01-01 mốc cuối 142.2cm khép đúng 142.2cm; Ca F01-02 bấm "Áp dụng 29cm" đồng bộ chuẩn xác phôi 33cm trên cả 3 màn hình.
confidence: Cao (Đã kiểm chứng qua các ca F01)
</experience>

<!-- ENTRY 8: CHỮ KÝ MẬT MÃ SHA-256 CHO TRẠNG THÁI NGHIỆM THU -->
<experience>
cue: Khi khóa trạng thái nghiệm thu (isConfirmed: true) trong IndexedDB / Dexie.js
lesson: Sinh chữ ký xác thực SHA-256 từ chuỗi chuẩn hóa toàn bộ tham số kỹ thuật. Mọi thao tác sửa đổi hoặc bấm "Đo lại" phải hạ trạng thái về nháp (draft), hủy chữ ký và xóa phôi rác khỏi DB.
evidence: Ca H01 / I03-R1 / I01 kiểm định qua 11 bài test integration, xác nhận không còn tồn tại phôi mồ côi trong phiếu gộp.
confidence: Tuyệt đối
</experience>
