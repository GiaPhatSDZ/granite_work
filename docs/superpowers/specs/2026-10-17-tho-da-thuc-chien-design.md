# Bản Thiết Kế Chi Tiết: Giao Diện "Thợ Đá Thực Chiến" (Luồng 3 Bước)

**Mã tài liệu:** `SPEC-2026-10-17-THO-DA-THUC-CHIEN`  
**Dự án:** Thợ Đá CAD Pro (`D:\thoda-cad-pro`)  
**Tác giả:** Antigravity theo chỉ thị từ Gemini & Chỉ huy dự án  
**Phương án triển khai:** Phương án 1 (Đặt làm Màn hình Chính Mặc định, có nút chuyển đổi Bảng tính Kỹ thuật)  

---

## 1. Mục Tiêu & Triết Lý Thiết Kế

1. **Thợ đá không dùng bảng tính kỹ thuật:** Xóa bỏ hoàn toàn tình trạng trang cuộn dài 10 lớp thông số với các ký hiệu trừu tượng (`L1, c1, E1, W1, W2`).
2. **Cầm tay chỉ việc bằng hình ảnh:** 
   - Bước 1: Nhìn hình to chọn đúng kết cấu đá.
   - Bước 2: Nhìn bản vẽ lớn, ngón tay chạm vào đâu sửa số đo ở đó.
   - Bước 3: Xem thẻ hình học từng viên phôi xẻ để gửi Zalo cho thợ xưởng đặt thước cắt ngay.
3. **Kế thừa 100% nền tảng toán học & CSDL:** Kiến trúc 120 mẫu và các bản vá toán học (bất đẳng thức tam giác, tỷ lệ vàng, đo cổ 3, mòi 45°, xếp phôi) vẫn chạy ngầm phía sau để đảm bảo độ chính xác tuyệt đối.

---

## 2. Kiến Trúc Luồng 3 Bước (3-Step Wizard)

```mermaid
flowchart TD
    subgraph Step1["BƯỚC 1: CHỌN MẪU BẰNG HÌNH (Visual Gallery)"]
        G1["Thẻ hình ảnh lớn: Cầu thang, Chiếu nghỉ, Tam cấp, Bếp, Cột"]
        G2["Bộ lọc thợ: Tất cả · Thang · Chiếu nghỉ · Tam cấp · Bếp · Cột"]
    end

    subgraph Step2["BƯỚC 2: CHẠM CẠNH ĐO TRỰC TIẾP (Touch Sketchpad)"]
        S1["Bản vẽ CAD SVG lớn (70% màn hình)"]
        S2["Nhãn kích thước On-Canvas dạng Pill [ Dài: 120 cm ✏️ ]"]
        S3["Quick Edit Popover / Bottom Sheet:<br/>- Bàn phím số & nút +-<br/>- Nút Cạnh: Áp tường / Lộ mũi / Gối cổ / Líp 45°<br/>- Nút Tỷ lệ vàng (Chiếu nghỉ)"]
        S4["Nút [? Cách đo & Mốc]: Modal cẩm nang thực chiến ngắn gọn"]
    end

    subgraph Step3["BƯỚC 3: THẺ HÌNH PHÔI ĐÁ TỪNG VIÊN (Visual Piece Cards)"]
        C1["Thẻ từng viên: Khổ phôi thô nét đứt + Đa giác viên đá bên trong"]
        C2["Kích thước ghi trực tiếp lên từng cạnh + Mũi tên đo thụt thước"]
        C3["Đường đôi màu xanh lá/vàng đánh dấu cạnh cần Líp 45° / Mài bóng"]
        C4["Nút [📋 Sao chép gửi Zalo xưởng] & [💾 Lưu vào công trình]"]
    end

    Step1 -->|Chọn mẫu| Step2
    Step2 -->|Tiếp tục| Step3
    Step3 -->|Sửa lại số đo| Step2
    Step2 -->|Đổi kiểu mẫu| Step1
```

---

## 3. Chi Tiết Thành Phần Giao Diện

### A. Tuyến Mẫu Cốt Lõi Tại Bước 1 (`VisualTemplateGallery.tsx`)
12 mẫu phổ biến nhất trong nghề đá hoa cương:
1. `chieu_nghi_nhan_vien`: Chiếu nghỉ nhân viền 5 viên (CN02)
2. `chieu_nghi_mam_xeo`: Chiếu nghỉ mâm xéo 2-3 bậc (CN09/CN10)
3. `thang_2_ve`: Cầu thang 2 vế có mâm nghỉ giữa (TH01/TH03)
4. `tam_cap_thang`: Tam cấp thẳng mòi 45° (TC01)
5. `tam_cap_chu_u`: Tam cấp chữ U ôm cửa (TC04)
6. `tam_cap_tron`: Tam cấp tròn đo từ cổ 3 / compa (TC08)
7. `bep_thang`: Mặt bàn bếp thẳng có khoét chậu/bếp (BE01)
8. `bep_chu_l`: Mặt bếp chữ L góc tường (BE02)
9. `cot_vuong_4_mat`: Cột vuông ốp 4 mặt mòi (CO02)
10. `cot_ap_tuong_3_mat`: Cột áp tường 3 mặt lộ (không tấm sau) (CO03)
11. `chan_cot_phan_tang`: Chân đế cột 1-2 tầng chỉ giật cấp (CC02/CC03)
12. `chi_phao_nep_vat`: Chỉ phào nẹp vát mòi 45° (CH01/CH05)

### B. Bản Vẽ Chạm & Nhãn Kích Thước Tại Bước 2 (`TouchSketchpad.tsx`)
- Bản vẽ SVG to, nền tối kỹ thuật (`#070b14`), đường nét sắc nét.
- Mỗi thông số kích thước có một **Pill Button** màu vàng hổ phách nổi bật (`bg-amber-500/20 text-amber-300 border-amber-500`).
- Chạm vào mở **Quick Edit Popover** (hoặc Bottom Sheet trên mobile):
  - Ô số đo lớn, các nút nhanh `[-5] [-1] [+1] [+5]`.
  - 4 nút chọn tính chất cạnh:
    - `[🧱 Áp tường]`: Cắt thô thẳng, không tính hao mũi.
    - `[✨ Lộ mũi]`: Tự động cộng lơi 2.0 cm và mài bóng.
    - `[📐 Gối cổ]`: Giật thụt vào 1.0 - 2.0 cm để đỡ cổ đá trên.
    - `[⚡ Líp mòi 45°]`: Soi vát mòi 45° mép ngoài, chừa sống chỉ 1.5mm.
  - Riêng Chiếu nghỉ: 3 nút gợi ý tỷ lệ viền:
    - `[Thanh thoát 16%]`
    - `[Tỷ lệ vàng 19.1%]`
    - `[Viền rộng 23%]`
- Nút `[? Cách đo]`: Mở modal cẩm nang rút gọn với hình vẽ chỉ dẫn mốc cốt và cách đặt thước ke 90°.

### C. Thẻ Hình Phôi Đá Từng Viên Tại Bước 3 (`VisualPieceCard.tsx`)
- Không xuất một bảng chữ dài dòng!
- Mỗi chi tiết cần cắt hiển thị dưới dạng một **Thẻ Đồ Họa Riêng Biệt**:
  - Tên viên đá: (Ví dụ: `Viên 1: Thanh viền trước`)
  - Kích thước phôi xẻ tối thiểu: `Khổ phôi: 120 × 17.3 cm` (vẽ hình chữ nhật nét đứt bao ngoài).
  - Hình dạng thực tế của viên đá vẽ chuẩn xác bên trong.
  - Ghi số đo thực tế lên từng cạnh.
  - Mũi tên đỏ/vàng chỉ rõ: `|<-- Thụt 17.3 cm -->|` ở góc 45 độ.
  - Cạnh líp mòi hoặc mài bóng được tô đường đôi màu xanh lá cây hoặc vàng rực rỡ kèm huy hiệu `⚡ Líp 45°` hoặc `✨ Mài bóng`.
  - Nút sao chép phiếu gửi Zalo xưởng và nút lưu vào CSDL dự án.

---

## 4. Tích Hợp Vào Màn Hình Chính (`App.tsx`)

- Khi mở ứng dụng: Màn hình mặc định hiển thị **Giao diện Thợ Đá Thực Chiến (Luồng 3 Bước)**.
- Thanh Header trên cùng có nút chuyển đổi trạng thái:
  - `[📐 Thợ Đá Thực Chiến]` (Mặc định)
  - `[⚙️ Bảng Tính Kỹ Thuật (120 Mẫu)]` (Dành cho thợ muốn soi Cypher / bảng tính nhiều ô).
- Cả hai chế độ đều dùng chung CSDL Dexie `db.workItems`, đảm bảo dữ liệu công trình lưu ở chế độ nào cũng đồng bộ hoàn hảo sang chế độ kia!
