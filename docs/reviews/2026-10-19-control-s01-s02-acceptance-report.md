# BÁO CÁO NGHIỆM THU KỸ THUẬT: VÒNG S01 & S02
## BAN KIỂM ĐỊNH CONTROL BOARD (GEMINI 4 WEB)

- **Dự án**: `D:\thoda-cad-pro`
- **Nhánh thực hiện**: `codex/hv02-r2-verified`
- **Commit Checkpoint**: `1c2bb57`
- **Kỹ thuật viên**: Gemini trong Antigravity IDE
- **Thời gian hoàn thành**: 19/10/2026
- **Trạng thái phát hành**: **KHÓA CHẶT (CHƯA PUSH MASTER, CHƯA DEPLOY VERCEL)**.

---

## 1. TỔNG HỢP KẾT QUẢ THỰC HIỆN S01 VÀ S02

| Nhiệm vụ | Mức độ | Yêu cầu của Control | Giải pháp & Kết quả triển khai | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **S01** | **P1 (Cực kỳ quan trọng)** | Bổ sung bài toán thợ hỏi chủ nhà: **Ấn định mặt bậc hoàn thiện** (VD: `32 cm`, Lợi `2 cm`, Gối cổ `1 cm`) -> Tính chính xác khoảng chia mặt bóng cổ $n$ đến $n+1$. Hiển thị nổi bật con số và hình vẽ mặt cắt ngang 2 bậc liên tiếp chỉ rõ 3 đoạn. | - Tạo module toán học độc lập `src/engine/math/stepDivision.ts`.<br>- Hỗ trợ song song cả **Mốc 1** (Khổ phôi gồm Lợi + Gối: $32 - 2 - 1 = 29\text{ cm}$) và **Mốc 2** (Đo từ mặt bóng cổ ra đầu lợi: $32 - 2 = 30\text{ cm}$, Khổ cắt $= 33\text{ cm}$).<br>- Tạo component bản vẽ mặt cắt ngang 2 bậc SVG `TwoStepSectionDiagram.tsx` tích hợp cả ở phân hệ **Tam cấp** và **Cầu thang 2 vế**.<br>- Banner hiển thị cực lớn: **KHOẢNG CHIA TỪ MẶT BÓNG CỔ n ĐẾN n+1: 29.0 cm (hoặc 30.0 cm)** kèm nút áp dụng thẳng vào bài tính. | **ĐÃ HOÀN THÀNH 100%** |
| **S02** | **P2** | Rà soát và xóa bỏ toàn bộ từ ngữ khó hiểu (đặc biệt là **"thông thủy"**, "tịnh tiến", "danh nghĩa"), thay bằng ngôn ngữ thợ đá bình dân, chuẩn nghề. | - Quét toàn bộ codebase `src/` và `README.md`.<br>- Thay thế 100% các từ "thông thủy" thành: **"Khoảng chia cổ bậc"**, **"Lọt lòng"**, **"Khoảng cách mặt bóng cổ n đến n+1"**, **"Mặt bước chân lộ"**, **"Khổ phôi đá cắt thực tế"**.<br>- `git grep -i "thông thủy"` trả về **0 kết quả** (sạch hoàn toàn). | **ĐÃ HOÀN THÀNH 100%** |

---

## 2. CHI TIẾT KỸ THUẬT BÀI TOÁN S01 (MẶT BẬC 32 CM, LỢI 2 CM, GỐI CỔ 1 CM)

### 2.1. Đối Chiếu Kết QuẢ Giữa Hai Mốc Quy Ước
Khi thợ nhập: Kích thước ấn định $= 32\text{ cm}$, Mũi lợi nhô ra $= 2\text{ cm}$, Phần gối dưới cổ $= 1\text{ cm}$:

- **Mốc 1 (Quy ước theo toàn bộ Khổ phôi đá cắt)**:
  - Công thức: $\text{Khoảng chia cổ } d = 32 - 2 (\text{lợi}) - 1 (\text{gối cổ}) = \mathbf{29.0\text{ cm}}$.
  - Mặt bước chân lộ ra (từ mặt bóng cổ ra đầu lợi): $32 - 1 = \mathbf{31.0\text{ cm}}$.
  - Khổ phôi đá cắt: $\mathbf{32.0\text{ cm}}$.
  - Phân rã 3 đoạn: $[1\text{cm gối cổ}] + [29\text{cm khoảng chia}] + [2\text{cm mũi lợi}] = 32\text{cm}$.

- **Mốc 2 (Quy ước theo Mặt bước chân lộ thực tế - Khuyên dùng ngoài công trình)**:
  - Công thức: $\text{Khoảng chia cổ } d = 32 - 2 (\text{lợi}) = \mathbf{30.0\text{ cm}}$.
  - Mặt bước chân lộ ra (từ mặt bóng cổ ra đầu lợi): $\mathbf{32.0\text{ cm}}$.
  - Khổ phôi đá cắt thực tế (phải cộng thêm 1cm gối dưới cổ): $32 + 1 = \mathbf{33.0\text{ cm}}$.
  - Phân rã 3 đoạn: $[1\text{cm gối cổ}] + [30\text{cm khoảng chia}] + [2\text{cm mũi lợi}] = 33\text{cm}$.

### 2.2. Giao Diện Bản Vẽ Mặt Cắt Ngang 2 Bậc Liên Tiếp (`TwoStepSectionDiagram.tsx`)
- Tích hợp công nghệ SVG vector sắc nét, chế độ nền tối chuyên nghiệp.
- Vẽ rõ hình khối bê tông thô, Cổ bậc $n$ (bên dưới), Mặt bậc $n$ (đá Granite), Cổ bậc $n+1$ (ngồi lên trên mặt bậc $n$), Mặt bậc $n+1$.
- Chỉ rõ 3 đoạn bằng 3 màu sắc riêng biệt và đường gióng thước:
  1. `[1] Gối cổ: 1.0 cm` (Màu Cyan / Xanh ngọc)
  2. `[2] CỔ n → CỔ n+1: 29.0 cm (hoặc 30.0 cm)` (Màu Vàng Amber đậm, mũi tên 2 chiều căng dây)
  3. `[3] Lợi: 2.0 cm` (Màu Cam / Bo tròn mũi vát)
- Đường gióng tổng hợp:
  - Đường trên: **Khổ phôi đá cắt** ($32\text{ cm}$ hoặc $33\text{ cm}$)
  - Đường dưới: **Mặt bước chân lộ ra** ($31\text{ cm}$ hoặc $32\text{ cm}$)

---

## 3. DANH SÁCH THAY THẾ TỪ NGỮ HÀN LÂM SANG NGÔN NGỮ THỢ ĐÁ (S02)

| Vị trí file | Từ ngữ cũ (Hàn lâm / Khó hiểu) | Từ ngữ mới (Chuẩn nghề thợ đá hoa cương) | Lý do thợ dễ hiểu |
| :--- | :--- | :--- | :--- |
| `src/App.tsx:1727` | `Thông thủy d₁ = ... → Cắt đá W₁ = ...` | `Khoảng chia cổ d₁ = ... → Khổ phôi đá cắt W₁ = ...` | Thợ căng dây chia cổ bậc chứ không gọi là thông thủy |
| `src/App.tsx:1787` | `Thông thủy d₂ = ... → Cắt đá W₂ = ...` | `Khoảng chia cổ d₂ = ... → Khổ phôi đá cắt W₂ = ...` | Chuẩn xác cho vế thang thứ 2 |
| `src/App.tsx:2443` | `Phần rộng nhất thông thủy (Dây cung W₁)` | `Phần rộng nhất lọt lòng (Dây cung W₁)` | Thuật ngữ dân dã chuẩn thợ mộc/thợ đá |
| `src/App.tsx:2681` | `Đo thông thủy chiều dài vế L` | `Đo chiều dài lọt lòng vế L` | Tránh nhầm lẫn với kích thước phủ bì bê tông |
| `src/App.tsx:2687` | `Xẻ phôi đá mặt bậc: Khổ rộng xẻ W = d + F + G (Mặt bậc thông thủy d + Lơi mũi F + Ngậm gối cổ G)` | `Xẻ phôi đá mặt bậc: Khổ phôi đá cắt W = d + F + G (Khoảng chia cổ d + Mũi lợi nhô ra F + Phần gối dưới cổ G)` | Gọi rõ từng phần: Lợi, Gối, Khoảng chia cổ |
| `staircaseMaster.ts:149,164` | `Chia thông thủy mỗi bậc d1 = ...` | `Khoảng chia cổ mỗi bậc d1 = ...` | Hướng dẫn in trên phiếu cắt và vạch thước |
| `staircaseMaster.ts:255,276` | `W1 (Phần rộng nhất thông thủy)` | `W1 (Phần rộng nhất lọt lòng)` | Áp dụng cho thang xoắn ốc |
| `stoneGeometry.ts:25` | `Đẩy tịnh tiến một đường thẳng...` | `Đẩy song song một đường thẳng...` | Bỏ từ Hán-Việt hàn lâm "tịnh tiến" |
| `stoneGeometry.ts:365,373` | `Chiều rộng mặt bậc thông thủy`, `Chiều rộng thông thủy` | `Khoảng chia mặt bậc từ cổ đến cổ`, `Khổ phôi đá cắt thực tế` | Thợ phân biệt rõ đá cắt vs khoảng chia |
| `stoneGeometry.ts:754,767` | `Khoảng chia thông thủy trên tường`, `Thông thủy` | `Khoảng chia cổ trên tường`, `Lọt lòng` | Mâm tam giác và ngũ giác bậc lượn mâm 3 |
| `coreTemplates.ts:134` | `Chiều rộng thông thủy của vế thang` | `Chiều rộng lọt lòng của vế thang` | Hướng dẫn nhập liệu cho người dùng |
| `stairModels.ts:53,115` | `hình học thông thủy và nhịp bước` | `bước chân lọt lòng và nhịp bước` | Ghi chú phạm vi mô hình |
| `stone.ts:314` | `Khoảng chia thông thủy (VD: 28cm)` | `Khoảng chia từ cổ đến cổ (lọt lòng) (VD: 28cm)` | Định nghĩa kiểu dữ liệu chuẩn |

---

## 4. BẰNG CHỨNG KIỂM ĐỊNH (VERIFICATION EVIDENCE)

### 4.1. Unit Test Mới Bổ Sung (`docs/reviews/staircase-step-division-s01.test.ts` & `src/engine/math/__tests__/stepDivision.test.ts`)
```
 RUN  v5.0.5 D:/thoda-cad-pro

 ✓ docs/reviews/staircase-step-division-s01.test.ts (2 tests)
   ✓ Mốc 1: 32 cm gồm cả Lợi (2cm) và Gối cổ (1cm) -> Khoảng chia = 29 cm, Lộ = 31 cm, Cắt = 32 cm
   ✓ Mốc 2: 32 cm đo từ Mặt bóng cổ ra tới đầu Lợi -> Khoảng chia = 30 cm, Khổ cắt = 33 cm, Lộ = 32 cm
 ✓ src/engine/math/__tests__/stepDivision.test.ts (3 tests)
   ✓ tính chính xác bài toán Control: mặt bậc 32cm, lợi 2cm, gối cổ 1cm cho cả Mốc 1 và Mốc 2
   ✓ xử lý các kích thước thực tế khác tại xưởng đá (mặt bậc 30cm, 28cm, 35cm)
   ✓ chống giá trị âm hoặc rỗng an toàn
```

### 4.2. Toàn Bộ Test Suite (Vitest)
```
 Test Files  17 passed (17)
      Tests  121 passed (121)
   Duration  7.58s
```
Tất cả 121 ca kiểm thử thuộc 17 file (bao gồm toàn bộ ca kiểm định của Control từ C01–C11, R2, I01–I05, I03-R1, G01–G02, và S01–S02) đều đạt **100%**.

### 4.3. TypeScript & Production Build
```
> thoda-cad-pro@0.0.0 build
> tsc -b && vite build

vite v8.3.4 building client environment for production...
✓ 1966 modules transformed.
rendering chunks...
✓ built in 2.83s
PWA v2.0.0 generated successfully.
```

### 4.4. Linter
```
Found 11 warnings and 0 errors.
Finished in 903ms on 64 files with 116 rules.
```
0 lỗi lint, 11 cảnh báo baseline cũ không đổi.

---

## 5. TRẠNG THÁI GIT & PHÁT HÀNH
- **Nhánh**: `codex/hv02-r2-verified`
- **Commit**: `1c2bb57`
- **Working Tree**: Sạch hoàn toàn (`working tree clean`).
- **Kỷ luật phát hành**: **TUYỆT ĐỐI CHƯA PUSH MASTER, CHƯA DEPLOY VERCEL**.

Kính trình Ban Kiểm Định Kỹ Thuật (Control Board) thẩm định và cho ý kiến chỉ đạo tiếp theo!
