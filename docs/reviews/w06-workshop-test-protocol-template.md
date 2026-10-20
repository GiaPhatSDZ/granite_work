# BIỂU MẪU BIÊN BẢN KIỂM TRA & THỬ NGHIỆM XƯỞNG THỰC TẾ (W06)
*(Áp dụng cho đối chiếu dưỡng cắt, ráp khô và điều kiện thi công ngoài hiện trường)*

---

## 1. THÔNG TIN NHẬN DIỆN THỬ NGHIỆM
- **Mã biên bản thử:** `W06-TN-.........`
- **Hạng mục kiểm tra:**
  - [ ] Mẫu 1: Dưỡng cung tròn lớn ($h > C/2$)
  - [ ] Mẫu 2: Ráp khô nan ốp cột tròn líp mòi ($180^\circ/n$)
  - [ ] Mẫu 3: Bát kẹp neo inox & keo dán đá hiện trường
  - [ ] Hạng mục khác: ............................................................
- **Thời gian thực hiện:** Giờ: ...... ngày ...... tháng ...... năm 2026
- **Địa điểm thử nghiệm:** [ ] Xưởng gia công đá   [ ] Hiện trường công trình  
  - *Địa chỉ cụ thể:* ............................................................................................................
- **Người thực hiện thử (Thợ cả/Kỹ thuật xưởng):** .............................................................
- **Người giám sát/kiểm tra:** ..................................................................................................
- **Mã phiên bản phần mềm đối chiếu:**
  - Commit ID: `1169023` (hoặc commit tương đương: .............................................)
  - Bundle JS hash: `index-C-JLInPc.js` (hoặc bundle đối chiếu: .................................)
  - Mã phiếu xuất / ID hạng mục: ..................................................................................

---

## 2. THÔNG SỐ ĐẦU VÀO VÀ ĐẦU RA THIẾT KẾ
*(Ghi chép đầy đủ từ màn hình tính toán của phần mềm trước khi thực hiện)*

- **Loại hình kết cấu & phân định kích thước:**
  - Kích thước cốt thô (bê tông/tường xây): ......................................................................
  - Kích thước phủ bì hoàn thiện: ....................................................................................
  - Kích thước phôi thô danh định xuất phiếu: ....................................................................
- **Các thông số hình học đầu vào:**
  - Dây cung $C$: ........... cm | Bụng vồng $h$: ........... cm | Bản rộng $W$: ........... cm
  - Bán kính ngoài $R$: ........... cm | Bán kính trong $R_{\text{trong}}$: ........... cm
  - Đường kính cột $D$: ........... cm ([ ] Cốt thô / [ ] Phủ bì hoàn thiện)
  - Số nan $n$: ........... nan | Bề dày đá: ........... mm | Bù mòi: ........... cm
  - Góc nghiêng cưa lý thuyết: ...........$^\circ$ | Khe ron dự kiến: ........... mm

---

## 3. VẬT LIỆU VÀ THIẾT BỊ ĐO KIỂM THỰC TẾ
- **Vật liệu chế tạo mẫu thử:**
  - Loại đá/vật liệu: ............................................................................................................
  - Chiều dày thực tế đo được bằng thước kẹp: ................... mm
  - Loại dưỡng thử: [ ] Tấm Alu   [ ] Bìa carton cứng   [ ] Dưỡng tôn   [ ] Phôi đá thật
- **Vật tư phụ & hóa chất (nếu có thử nghiệm liên kết):**
  - Chủng loại keo dán: ....................................... (Kèm phiếu TDS nhà sản xuất)
  - Chủng loại bát kẹp & bu lông: ......................... (Độ dày bát: ....... mm, Quy cách nở: ......)
- **Dụng cụ & thiết bị đo kiểm:**
  - [ ] Thước cuộn chuẩn kiểm định (Độ chia: 1mm)
  - [ ] Thước kẹp cơ khí / điện tử (Độ chính xác: 0.02mm)
  - [ ] Thước đo góc cưa máy / thước góc điện tử: Mốc chuẩn $0^\circ$ trên máy = ...........$^\circ$
  - [ ] Thiết bị thử tải kéo nhổ bu lông (nếu thử neo chịu lực)

---

## 4. TIÊU CHÍ CHẤP NHẬN TRƯỚC KHI THỬ (ACCEPTANCE CRITERIA)
*(Phải được người phụ trách kỹ thuật/chủ dự án phê duyệt trước khi đo)*

| STT | Đại lượng cần kiểm tra | Phương pháp đo kiểm | Giới hạn dung sai cho phép | Căn cứ phê duyệt |
| :---: | :--- | :--- | :---: | :--- |
| 1 | Bán kính cong dưỡng mép ngoài | Bắn compa bán kính / đo 3 điểm | $\pm$ ......... mm | Tiêu chuẩn xưởng |
| 2 | Bản rộng dưỡng $W$ (độ đều cung) | Đo khoảng cách mép ngoài – trong | $\pm$ ......... mm | Tiêu chuẩn xưởng |
| 3 | Độ khít mí nan ráp khô vòng tròn | Bó đai siết khô, đo khe hở mòi | $\le$ ......... mm | Yêu cầu thẩm mỹ |
| 4 | Góc nghiêng vát cạnh trên máy | Thước đo góc tại cữ lưỡi cưa | $\pm$ .........$^\circ$ | Tiêu chuẩn xưởng |
| 5 | Tải kéo nhổ bát neo (nếu có) | Kích thủy lực thử tải neo | $\ge$ ......... kN | Hồ sơ kết cấu duyệt |

- **Người phê duyệt tiêu chí trước khi thử:** .........................................................................

---

## 5. KẾT QUẢ ĐO KIỂM THỰC TẾ

### 5.1. Bảng đối chiếu số đo (Danh định vs. Thực đo)

| Vị trí / Điểm đo kiểm | Giá trị danh định từ App | Giá trị đo được thực tế | Độ lệch ($\Delta$) | Đánh giá (Đạt / Không) |
| :--- | :---: | :---: | :---: | :---: |
| Điểm gốc $x = 0\text{ cm}$ | ................. cm | ................. cm | .......... mm | [ ] Đạt  [ ] Lệch |
| Điểm trung gian $x = ...\text{ cm}$ | ................. cm | ................. cm | .......... mm | [ ] Đạt  [ ] Lệch |
| Đỉnh bụng vồng $x = C/2$ | ................. cm | ................. cm | .......... mm | [ ] Đạt  [ ] Lệch |
| Bản rộng đá mép trong $W$ | ................. cm | ................. cm | .......... mm | [ ] Đạt  [ ] Lệch |
| Bản rộng nan cột $b_{\text{nan}}$ | ................. cm | ................. cm | .......... mm | [ ] Đạt  [ ] Lệch |
| Độ hở mí ghép khô lớn nhất | 0 mm (khít mí) | ................. mm | .......... mm | [ ] Đạt  [ ] Lệch |

### 5.2. Điều kiện môi trường & Ghi nhận sự cố bất thường
- Nhiệt độ môi trường tại thời điểm thử: ......... $^\circ$C | Độ ẩm: ......... %
- Hiện tượng bất thường / lỗi phát sinh trong quá trình thử (nếu có):  
  .................................................................................................................................................  
  .................................................................................................................................................

### 5.3. Hồ sơ hình ảnh đối chứng đính kèm
- [ ] Ảnh 1: Ảnh chụp toàn cảnh dưỡng/mẫu thử có mốc thước đo đối chứng và mã mẫu.
- [ ] Ảnh 2: Ảnh chụp cận cảnh các điểm vạch lấy dấu và độ khít mí líp mòi.
- [ ] Ảnh 3: Ảnh chụp tem mác keo dán / thiết bị đo góc / phiếu thí nghiệm neo.

---

## 6. KẾT LUẬN & CHỮ KÝ XÁC NHẬN

- **Đánh giá tổng hợp:**
  - [ ] **ĐẠT:** Mẫu thử nghiệm đáp ứng toàn bộ các tiêu chí dung sai đã phê duyệt.
  - [ ] **KHÔNG ĐẠT:** Có sai lệch vượt giới hạn cho phép (ghi rõ nguyên nhân): ......................  
    .............................................................................................................................................
  - [ ] **CHƯA ĐỦ ĐIỀU KIỆN KẾT LUẬN:** Cần bổ sung thêm điều kiện thí nghiệm/mẫu thử.
- **Phạm vi áp dụng của kết luận:**  
  *Kết luận này chỉ xác nhận sự phù hợp cho kích thước hình học/mẫu thử cụ thể đã ghi trong biên bản này; KHÔNG thay thế cho nghĩa vụ kiểm tra thử tải bu lông nở và tuân thủ thời gian đóng rắn keo theo chỉ dẫn nhà sản xuất keo tại từng vị trí thi công ngoài hiện trường.*

---

| NGƯỜI THỰC HIỆN THỬ | GIÁM SÁT / KIỂM TRA KỸ THUẬT | ĐẠI DIỆN CHỦ DỰ ÁN |
| :---: | :---: | :---: |
| *(Ký và ghi rõ họ tên)* | *(Ký và ghi rõ họ tên)* | *(Ký và ghi rõ họ tên)* |
| | | |
| ......................................... | ......................................... | ......................................... |
