# RÀO CHẮN BẤT BIẾN HỆ THỐNG — INVARIANT & DOMAIN GUARDRAILS
## Dự án: Thợ Đá CAD Pro (thoda-cad-pro)
### Hệ thống rào chắn bất biến hình học & ràng buộc nghiệp vụ xưởng đá (INV & DOM)

---

## 1. BẤT BIẾN HÌNH HỌC & TOÁN HỌC (INVARIANT-SEEKING - `INV`)

### INV-01: Không làm tròn sớm các mốc đo (F01-01)
- **Quy tắc**: Giữ toàn vẹn độ chính xác số thực dấu phẩy động trong quá trình tính toán mốc kéo thước (`tapeMarksFromRiser1Cm`) và khoảng chia cổ. Chỉ làm tròn ở lớp giao diện người dùng.
- **Bất biến**: Mốc kéo thước cuối cùng $M_N$ bắt buộc phải khép chính xác bằng tổng chiều dài hoàn thiện danh nghĩa:
  $$\text{tapeMarks}[N] \equiv \text{totalFinishLengthCm}$$
  Tuyệt đối không để xảy ra sai số tích lũy (ví dụ hụt 2mm do nhân số khoảng với số làm tròn trước).

### INV-02: Khổ phôi đá không bao giờ vượt quá khổ Slab (F02-02)
- **Quy tắc**: Mọi phôi đá xuất xưởng (trán đà, đáy đà/soffit, mặt tiền) phải nằm gọn trong khổ đá khả dụng của xưởng ($\le \text{maxSlabLengthCm}$).
- **Bất biến**: Số mảnh chia đà $K = \lceil W_{\text{total}} / \text{maxSlabLengthCm} \rceil$. Với đáy đà (soffit), số mảnh chia $M = \lceil \text{clearSpanWidthCm} / \text{maxSlabLengthCm} \rceil$. Khi khổ tấm không đủ để xẻ, hệ thống tự động tăng số mảnh chia đối xứng, không bao giờ ép cố định 3 mảnh hoặc để một tấm dài 260cm xẻ từ slab 220cm.

### INV-03: Nắp đậy chân cột hình chữ nhật phải đủ 2 phương (F02-01)
- **Quy tắc**: Cột chữ nhật có chiều rộng ($W_{\text{base}}$) và chiều sâu ($D_{\text{base}}$) khác nhau.
- **Bất biến**: Phải bóc tách độc lập 2 thanh trước/sau theo $W_{\text{base}}$ và 2 thanh bên hông theo $D_{\text{base}}$ (kèm chiều dài bù mòi líp $45^\circ$). Tuyệt đối không dùng chung một kích thước $W$ cho cả 4 thanh nắp.

### INV-04: Cung tròn, Bán kính R và Góc ở tâm chính xác (F03-01)
- **Quy tắc**: Với dây cung $C > 0$ và độ vồng $h > 0$:
  - Bán kính: $R = \frac{C^2}{8h} + \frac{h}{2}$.
  - Góc ở tâm: $\theta = 4 \arctan\left(\frac{2h}{C}\right)$.
- **Bất biến**:
  - Với nửa vòng tròn ($h = C/2$): $\theta \equiv 180^\circ$ (không để sai số làm tròn $R$ kéo lệch về $174.9^\circ$).
  - Với cung lớn ($h > C/2$): $\theta > 180^\circ$, bề ngang cực đại nhô sang hai bên là $2R$ (từ $C/2 - R$ đến $C/2 + R$), bề cao phôi bao là $W_{\text{stone}} + h + \text{cutMargin}$.
  - Với vành bậc cong: bắt buộc $0 < W_{\text{stone}} < R$. Cấm tự ý sửa $R_{\text{inner}}$ nếu $W_{\text{stone}} \ge R$.

### INV-05: Kiểm định xuyên thủng mối ghép khi mài tròn cột (F03-02)
- **Quy tắc**: Khi xẻ $n$ nan đá đa giác để ốp cột tròn rồi mài bo tròn về bán kính hoàn thiện $R_{\text{fin}}$:
  - Đỉnh góc trong của nan đá cách tâm trục: $R_{\text{inner\_vertex}} = \frac{R_{\text{fin}} - T}{\cos(\pi / n)}$.
- **Bất biến**:
  $$\text{remainingThickAtJoint} = R_{\text{fin}} - R_{\text{inner\_vertex}} > 0$$
  Nếu $\text{remainingThickAtJoint} \le 0$, hệ thống **từ chối xuất phôi** và cảnh báo mài thủng mối ghép; yêu cầu thợ tăng số múi nan hoặc tăng bề dày đá.

### INV-06: Chữ ký số toàn vẹn dữ liệu xác nhận SHA-256 (H01)
- **Quy tắc**: Trạng thái `isConfirmed: true` phải đi kèm `confirmationSignature` tính toán bằng hàm băm mật mã chuẩn SHA-256 trên chuỗi định danh dữ liệu chuẩn hóa. Mọi thay đổi tham số (kích thước, loại đá, độ dày, ron) tự động hủy chữ ký và hạ về bản nháp.

---

## 2. RÀNG BUỘC NGHIỆP VỤ XƯỞNG ĐÁ (DOMAIN CONSTRAINTS - `DOM`)

### DOM-01: Không âm thầm sửa số đo của thợ (X01)
- Tuyệt đối không dùng `Math.max(10, R)` hoặc `val || default` để biến số đo sai thành mẫu hợp lệ.
- Khi dữ liệu đầu vào chưa đủ hoặc bất thường ($C \le 0, h \le 0, W \ge R$), hiển thị cảnh báo rõ ràng và khóa nút xuất phôi / tạo lệnh cưa xẻ.

### DOM-02: Đồng bộ xuyên suốt một bộ số đo duy nhất (F01-02, X02)
- Khi thợ bấm "Áp dụng" từ bài tính chia bậc: phải truyền đồng thời cả bộ số (`riserToRiserCm`, `nosingCm`, `overlapCm`, `stepCount`, `cutWidthCm`).
- CAD 2D, bảng thông số và phiếu cắt phôi xẻ phải hiển thị cùng một con số danh nghĩa.
- Khi lưu hồ sơ hạng mục F02/F03 vào DB: phải lưu toàn bộ `measurements` và `tab3Mode`; khi mở lại phải chuyển đúng phân hệ và nạp đầy đủ số đo cũ, không nạp mẫu mặc định.

### DOM-03: Không tự ý thêm phôi chưa được đo đạc (F03-03)
- Bài toán cung tròn đa dụng (vòm cửa, mặt bàn, bậc cong) chỉ xuất phôi cổ bậc khi thợ tích chọn `hasRiser: true` và nhập chiều cao cổ cụ thể. Không tự chèn dải cổ bậc 15cm vào phiếu cắt chung.

### DOM-04: Ngôn ngữ thuần thợ đá (Craftsman Language)
- 100% sử dụng thuật ngữ xưởng đá: *cốt gạch, mặt bóng cổ bậc, phần lợi, gối cổ, líp mòi 45°, kẹp bass inox, phôi bao, dưỡng in 1:1, hạ nháp, chốt khối*.
- Tuyệt đối không sử dụng các từ "thông thủy" hoặc "tịnh tiến" trong mã nguồn và giao diện người dùng.
