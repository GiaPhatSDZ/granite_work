# Thiết Kế Kỹ Thuật: Chuẩn Hóa Hình Học Nghề Đá Thực Chiến (Thợ Đá CAD Pro v2.0)

**Ngày lập:** 2026-10-16  
**Trạng thái:** Đã được Người Dùng Phê Duyệt Thiết Kế (Approved)  
**Mục tiêu:** Khắc phục triệt để 4 lỗi hình học ước lệ, đưa quy tắc hình học chuẩn mực của thợ đá hoa cương vào ứng dụng `thoda-cad-pro`.

---

## 1. Bối Cảnh & Vấn Đề Cần Giải Quyết

Qua kiểm tra nghiệm thu thực tế trên màn hình `http://localhost:5173`, ứng dụng bộc lộ 4 điểm sai lệch so với thực tế thi công ngoài công trình:
1. **Chiếu nghỉ 2D & 3D**:
   - Hiện chỉ nhập 1 cạnh $W$ (coi chiếu nghỉ là hình vuông), trong khi thực tế chiếu nghỉ luôn là hình chữ nhật hoặc có sai số tường: **Dài ($L$)** và **Rộng ($W$)**.
   - Khi chia 2 bậc tam giác, nhân đen và viền kem trên mô hình 3D bị lệch pha, các góc không vuông góc hình học, khiến người thợ không thể kéo thước lấy dấu.
2. **Cao độ cổ bậc & Bẫy hụt 4cm Chiếu nghỉ**:
   - Cốt sàn bê tông chiếu nghỉ đã đổ cố định ở bậc thứ 11 (VD: $190\text{ cm}$). Khi thợ chia đều 10 bậc bên dưới được $186\text{ cm}$, sẽ bị hụt tới $4\text{ cm}$ khi ráp vào chiếu nghỉ, gây cắn cổ bậc và vấp ngã nguy hiểm.
3. **Mốc cốt 0 Tam cấp & Độ dày Đá/Hồ dầu**:
   - Cần lấy Cốt hoàn thiện chuẩn (mặt sân / sàn) làm **Mốc 0.00**.
   - Cố định đá Granite / Nung kết chuẩn $2.0\text{ cm}$ (2 phân), hồ dầu mỏng $0.5 - 1.0\text{ cm}$.
   - Cung cấp cốt búng mực và cốt gạch thô để thợ xây dựng xây giật cấp chuẩn trước khi thợ đá ốp.
4. **Hoa văn 3D bị mất thư viện các Ngôi Sao**:
   - Thiếu trọn bộ Sao 6 cánh, 4 cánh, 8 cánh, 3 cánh, 5 cánh ráp mài 3D phối màu tương phản tạo hiệu ứng nổi khối cho nhân chiếu nghỉ và thân cột.

---

## 2. Kiến Trúc Chi Tiết Từng Phân Hệ

### Phân Hệ 1: Chiếu Nghỉ Chữ Nhật $L \times W$ & Nhân Đen / Viền Kem 2 Bậc & 3 Bậc

#### 1.1. Công thức toán hình học thuần túy (`stoneGeometry.ts` & `Landing3DViewer.tsx`)
- **Đầu vào:**
  - $L$: Chiều dài ô chiếu nghỉ (cm)
  - $W$: Chiều rộng ô chiếu nghỉ (cm)
  - $V$: Bề rộng viền kem (cm)
  - $t_{\text{nosing}}$: Độ lơi mũi bậc ($2.0\text{ cm}$)
  - $t_{\text{overlap}}$: Độ gối cổ bậc ($2.0\text{ cm}$)
- **Kích thước nhân đen phẳng:** $(L - 2V) \times (W - 2V)$.
- **Phương trình đường chéo chia 2 bậc tam giác:**
  - Điểm gốc: $(0, 0)$ $\rightarrow$ Điểm ngọn: $(L, W)$.
  - Hệ số góc: $k = \frac{W}{L}$.
  - Giao điểm với cạnh trong viền dưới ($y = V$): $x_1 = \frac{V}{k} = V \cdot \frac{L}{W}$.
  - Giao điểm với cạnh trong viền trái ($x = V$): $y_1 = k \cdot V = V \cdot \frac{W}{L}$.
  - Giao điểm với cạnh trong viền trên ($y = W - V$): $x_2 = L - V \cdot \frac{L}{W}$.
  - Giao điểm với cạnh trong viền phải ($x = L - V$): $y_2 = W - V \cdot \frac{W}{L}$.
- **Bộ cổ bậc chéo 3 khúc ôm gầm:**
  - Chiều dài toàn bộ đường chéo: $D_{\text{total}} = \sqrt{L^2 + W^2}$.
  - Đoạn viền kem đầu 1: $D_{\text{kem1}} = \sqrt{x_1^2 + V^2}$.
  - Đoạn viền kem đầu 2: $D_{\text{kem2}} = \sqrt{(L - x_2)^2 + V^2} = D_{\text{kem1}}$.
  - Đoạn nhân đen ở giữa: $D_{\text{nhan}} = D_{\text{total}} - 2 \cdot D_{\text{kem1}}$.
- **Bù dãn phôi bậc trên (Upper Step Expansion):**
  - Vectơ pháp tuyến đơn vị vuông góc đường chéo:
    $$\vec{n} = \left(-\frac{W}{\sqrt{L^2+W^2}}, \frac{L}{\sqrt{L^2+W^2}}\right)$$
  - Các đỉnh của nửa nhân đen và viền kem bậc trên được tịnh tiến theo $\vec{n}$ một khoảng $t_{\text{nosing}} + t_{\text{overlap}} = 4.0\text{ cm}$ (hoặc $+2.0\text{ cm}$ lơi khi nhìn từ trên xuống).
- **Xuất hướng dẫn lấy dấu cho thợ:**
  - "Từ góc trong tường $0,0$: kéo thước dọc cạnh dài đo ra $x_1\text{ cm}$, kéo thước dọc cạnh ngắn đo ra $y_1\text{ cm}$ $\rightarrow$ chấm mực nối thành đường cắt viền".
  - "Phôi nhân đen xẻ tấm chữ nhật $(L - 2V) \times (W - 2V)$, lấy dấu từ góc đo ra $\dots\text{ cm}$ để xẻ đôi".

---

### Phân Hệ 2: Cân Cốt Cao Độ Cầu Thang Khóa Chiếu Nghỉ Thực Tế

#### 2.1. Nghiệp vụ bài toán
- **Thực tế:** Sàn bê tông chiếu nghỉ (Bậc 11) được đổ thô ở cao độ $H_{\text{landing\_rough}}$ (VD: $190\text{ cm}$).
- **Cốt hoàn thiện đích của Chiếu nghỉ:**
  $$H_{\text{landing\_finish}} = H_{\text{landing\_rough}} + t_{\text{đá\_chiếu\_nghỉ}} + t_{\text{hồ\_chiếu\_nghỉ}}$$
  (Với đá $2\text{ cm}$, hồ $1\text{ cm}$ $\rightarrow H_{\text{landing\_finish}} = 190 + 3 = 193\text{ cm}$).
- **Chiều cao bậc chuẩn lý tưởng:**
  $$h_{\text{step\_ideal}} = \frac{H_{\text{landing\_finish}}}{N_{\text{steps}} + 1} = \frac{193}{11} = 17.55\text{ cm}$$
- **Kiểm soát sai số bậc xây thô:**
  - Nhập cốt xây thô thực tế đo bằng máy laser tại bậc 10 (VD: $186\text{ cm}$).
  - Độ lệch cao độ tổng: $\Delta H = (10 \times 17.55) - 186 = 175.5 - 186 = -10.5\text{ cm}$ hoặc hụt dương.
- **2 Phương án thi công cho thợ:**
  - **Phương án A (Cân đều hồ dầu & đục/chêm bậc):**
    Tính độ dày lớp hồ dầu cần cán cho từng bậc $i$ ($1 \le i \le 10$):
    $$t_{\text{mortar\_i}} = (i \times h_{\text{step\_ideal}}) - H_{\text{rough\_i}} - t_{\text{đá}}$$
    Nếu $t_{\text{mortar\_i}} < 0.5\text{ cm}$: cảnh báo đục bớt bê tông. Nếu $> 2.5\text{ cm}$: cảnh báo chêm vữa gạch.
  - **Phương án B (Khóa Cổ Chân & Cổ Đón Chiếu Nghỉ):**
    Giữ nguyên các bậc giữa cắt cổ chuẩn, chỉ tăng/giảm chiều cao cổ bậc 1 và cổ bậc đón chiếu nghỉ để nuốt trọn sai số mà không làm xấu cầu thang.

---

### Phân Hệ 3: Tam Cấp Chuẩn Mốc Cốt 0 & Đá 2cm, Hồ Dầu 0.5 – 1.0cm

#### 3.1. Nghiệp vụ bài toán
- **Mốc 0.00:** Mặt sân hoàn thiện hoặc sàn sảnh hoàn thiện.
- **Độ dày đá:** Cố định chuẩn $2.0\text{ cm}$ (Granite / Nung kết).
- **Độ dày hồ dầu kết dính:** Cho phép chỉnh từ $0.5\text{ cm}$ đến $1.0\text{ cm}$ (mặc định $0.8\text{ cm}$).
- **Bảng cao độ xuất ra:**
  - Bậc 1: Cốt hoàn thiện $+h_1$, Cốt gạch thô $+h_1 - (2.0 + t_{\text{hồ}})$.
  - Bậc 2: Cốt hoàn thiện $+2h_1$, Cốt gạch thô $+2h_1 - (2.0 + t_{\text{hồ}})$.
  - Bậc 3: Cốt sảnh hoàn thiện $+3h_1$.
- **Cắt mòi 45 độ chữ L và U:**
  - Khổ phôi đá mặt bậc được tính từ mốc giọt nước mép ngoài, cộng lơi mũi $+2\text{ cm}$ và gối cổ dưới $+0.5\text{ cm}$.
  - Hai đầu cắt mòi $45^\circ$ trừ đúng bằng khổ đá để cạnh lưng trong ốp khít chân tường gạch.

---

### Phân Hệ 4: Thư Viện Trọn Bộ Hoa Văn Sao 3D Ráp Mài (3, 4, 5, 6, 8 Cánh)

#### 4.1. Thư viện 5 mẫu sao 3D chuyên dụng cho chiếu nghỉ và thân cột:
1. **Sao 6 Cánh 3D (Khối Lập Phương Nổi):**
   - Cấu tạo: 6 viên hình thoi góc $60^\circ - 120^\circ$.
   - Phối 3 dải màu: 2 viên Trắng / Sáng, 2 viên Vàng / Nâu, 2 viên Đen / Xám đậm.
   - Băng phôi xẻ dài: Rộng $W = a \cdot \sin 60^\circ = a \cdot \frac{\sqrt{3}}{2} \approx 0.866 a$.
   - Cữ cắt mài vát: Dưỡng góc $60^\circ$.
2. **Sao 4 Cánh La Bàn 3D:**
   - Cấu tạo: 4 cánh thoi góc $45^\circ - 135^\circ$ hoặc 8 tam giác phối sáng tối.
   - Cữ cắt mài vát: Dưỡng góc $45^\circ$.
3. **Sao 8 Cánh 3D (Bát Giác Phong Thủy):**
   - Cấu tạo: 8 viên thoi góc $45^\circ - 135^\circ$ xoay đều $360^\circ$, xen kẽ màu sáng tối.
4. **Sao 3 Cánh 3D (Hiệu Ứng Hộp Khối 3D Cho Thân Cột & Nhân Nhỏ):**
   - Cấu tạo: 3 viên thoi góc $120^\circ - 60^\circ$ chụm tâm, tạo hình góc nhìn isometric của khối lập phương nổi 3D.
5. **Sao 5 Cánh 3D (Ngôi Sao Vàng Dập Sống Nổi):**
   - Cấu tạo: 5 cánh hình thoi góc nhọn $72^\circ$ hoặc 10 tam giác mài vát sống lưng tạo gân 3D.

#### 4.2. Hướng dẫn thi công ít đường ron:
- Giữ nguyên tấm đá nền chiếu nghỉ hoặc thân cột.
- Khoét âm lỗ hình sao hoặc hình lục giác/bát giác bao ngoài.
- Ghép khô cụm sao 3D bằng keo AB + bột đá màu, mài phẳng/vát cạnh rồi thả trọn bộ vào lỗ khoét $\rightarrow$ Đường ron chỉ có viền bao quanh, tuyệt đối không xé vụn tấm đá nền!

---

## 3. Kế Hoạch Triển Khai Mã Nguồn

1. **`src/engine/math/stoneGeometry.ts`**:
   - Cập nhật hàm `calcLandingWithCore` nhận cả `landingLengthCm` ($L$) và `landingWidthCm` ($W$), tính toán chính xác tọa độ giao điểm $x_1, y_1, x_2, y_2$ và dãn phôi bậc trên.
   - Cập nhật hàm `calcTamCapSteps` lấy Mốc 0.00 làm gốc, chuẩn hóa đá $2\text{ cm}$ và hồ dầu $0.5 - 1.0\text{ cm}$.
2. **`src/engine/math/workshopAndElevation.ts`**:
   - Nâng cấp hàm `calcStairElevationAndRiserSection` thêm thông số `landingRawElevationCm` và `landingFinishedThicknessCm` để tự động tính độ lệch $\Delta H$, xuất bảng cân hồ dầu và chiều cao cắt cổ bậc 1, cổ bậc giữa, cổ bậc đón chiếu nghỉ.
3. **`src/engine/math/fieldModules.ts`**:
   - Thay thế module hoa văn cũ bằng hàm `calc3DStarPatternAndJig` hỗ trợ đầy đủ 5 mẫu sao: Sao 6 cánh, Sao 4 cánh, Sao 8 cánh, Sao 3 cánh, Sao 5 cánh.
4. **`src/components/cad/Landing3DViewer.tsx`**:
   - Nâng cấp mô hình Three.js hiển thị đúng chiếu nghỉ hình chữ nhật $L \times W$, nhân đen cân đối hình học, khi nhấc bậc lộ gối cổ khít 100%.
5. **`src/components/cad/StepByStepCanvas2D.tsx` & `src/App.tsx`**:
   - Cập nhật giao diện nhập liệu $L \times W$, bảng cân cốt chiếu nghỉ, chọn 5 mẫu sao 3D, và kiểm tra build `tsc -b && vite build`.
