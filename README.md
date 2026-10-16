# THỢ ĐÁ CAD PRO (v2.0) — HỆ THỐNG CHUẨN HÓA HÌNH HỌC NGHỀ ĐÁ

> **Dự án chuyển giao cho Control kiểm soát & thẩm định kỹ thuật.**
> Ứng dụng PWA Offline dành cho kỹ sư công trình và thợ cả đá hoa cương (Granite / Marble / Nung kết).

---

## 1. TỔNG QUAN HỆ THỐNG

Phần mềm giải quyết triệt để các sai số xây dựng thực tế ngoài công trường ($\pm 1.5 - 3\text{cm}$ do thợ hồ đổ bê tông/xây gạch) thông qua các thuật toán hình học chuẩn xác:

1. **Phân Hệ 1: Cầu Thang & Chiếu Nghỉ**
   - **Chia 2 Vế Thực Chiến (Mốc 0 Trừ c)**: Kẹp đầu thước vào cạnh bê tông dầm sàn SP / chiếu nghỉ, trừ khoảng hở cổ bậc $c$ ($2.5 - 4.0\text{cm}$) để lập Mốc 0 hoàn thiện. Chia đều $n$ mặt bậc ($d = (L - c)/n$), xuất danh sách mốc vạch mực trực tiếp trên thước.
   - **Cân Cốt Khóa Chiếu Nghỉ**: Khóa cao độ thực tế, cảnh báo bẫy hụt cốt 4cm, vị trí bậc chiếu nghỉ linh hoạt, bảng cân vữa lót khô hạ từ tia laser $+1.00\text{m}$.
   - **Chiếu Nghỉ L × W (2D & 3D)**: Bản vẽ 2D lấy dấu, bóc phôi rời, mô hình 3D on-demand mặt đá phẳng liền mạch (flush không đội cổ bậc).
   - **Thang Xoắn Ốc Kỹ Thuật Master**: Chuẩn đường kính $D_1, D_2$, góc quay $A^\circ$, số bậc $C$, chiều dài $h$, dây cung thông thủy $W_1$, khổ phôi chữ nhật xẻ thô tại xưởng $W_2 = W_1 + F + G + \text{camber}$, kiểm tra đường đi bộ tâm an toàn $\ge 20-25\text{cm}$.
   - **Bậc Lượn 6 Thông Số & Căng Dây Xương Cá**: Tính phôi đôi ghép trở đầu đuôi tiết kiệm đá, căng dây thẳng đo offset đường cong tự do.

2. **Phân Hệ 0: Bậc Tam Cấp Sảnh**
   - Tam cấp thẳng chữ I, mòi 1 đầu chữ L, mòi 2 đầu chữ U.
   - Tam cấp lơi cánh cung xòe 2 bên (tim sảnh cân xứng).
   - Tam cấp tròn compa chia múi.

3. **Phân Hệ 2: Trọn Bộ Hoa Văn Sao 3D Ráp Mài (5 Mẫu)**
   - Sao 6 cánh nhọn, Sao 3 cánh phi tiêu, Sao 5 cánh vàng, Sao 4 cánh la bàn, Sao 8 bát giác, Khối hộp Isometric.
   - Dưỡng mài 3D (Jig) góc nghiêng tạo hiệu ứng khối hộp nổi.

4. **Phân Hệ 3: Ốp Cột Vuông & Móc Bass**
   - Ốp 4 mặt cột mòi $45^\circ$, rãnh móc bass âm cho đá nung kết / granite, kiểm tra góc tường bếp L $60-80-100\text{cm}$.

5. **Phân Hệ 4: Xếp Phôi Slab & Xưởng Gia Công**
   - Thuật toán Nesting tối ưu phôi trên khổ đá Granite $280 \times 60$, $320 \times 180$, Lavabo đáy dốc nghiêng ẩn rãnh thoát nước, cảnh báo vùng nguy hiểm khoét lỗ chậu/bếp.

---

## 2. HƯỚNG DẪN DÀNH CHO CONTROL (KIỂM SOÁT & CHẠY THỬ)

### Yêu Cầu Môi Trường:
- **Node.js**: Phiên bản 18.x hoặc 20.x trở lên.
- **Trình duyệt**: Chrome, Edge, Safari hoặc Firefox (hỗ trợ Canvas 2D & WebGL 3D).

### Các Bước Cài Đặt & Chạy Thử:

```bash
# 1. Giải nén file thoda-cad-pro-source.zip
cd thoda-cad-pro

# 2. Cài đặt thư viện dependencies
npm install

# 3. Khởi chạy môi trường phát triển (Dev Server)
npm run dev
# Mở trình duyệt tại: http://localhost:5173

# 4. Kiểm thử biên dịch TypeScript & Đóng gói Production
npm run build
```

---

## 3. CẤU TRÚC MÃ NGUỒN (SOURCE CODE MAP)

- `src/engine/math/staircaseMaster.ts`: Thuật toán chia cầu thang 2 vế (Mốc 0 trừ c) & Thang xoắn ốc Master.
- `src/engine/math/stoneGeometry.ts`: Hình học tam cấp, chiếu nghỉ L×W, bậc lượn 6 thông số.
- `src/engine/math/fieldModules.ts`: Hoa văn sao 3D ráp mài, dưỡng mài Jig, cột vuông móc bass, góc bếp L.
- `src/engine/math/workshopAndElevation.ts`: Cốt laser bẫy hụt, lavabo đáy dốc, khoét bếp an toàn.
- `src/engine/math/slabNesting.ts`: Thuật toán xếp phôi đá (Guillotine Nesting).
- `src/components/cad/StepByStepCanvas2D.tsx`: Engine vẽ CAD 2D công trường chuẩn Retina DPR.
- `src/components/cad/Landing3DViewer.tsx`: Engine 3D Three.js chiếu nghỉ liền mạch.
- `src/db/stoneDb.ts`: Cơ sở dữ liệu IndexedDB Dexie.js lưu trữ công trình Offline PWA.
- `src/App.tsx`: Giao diện điều khiển 5 phân hệ chuyên sâu.
