# Kế Hoạch Triển Khai: Giao Diện "Thợ Đá Thực Chiến" (3-Step Wizard)

> **Mục tiêu:** Tái thiết toàn bộ giao diện thành luồng 3 bước trực quan dành riêng cho thợ đá thực chiến ngoài công trình.

---

### Task 1: Định Nghĩa Kiểu & Bộ Khung Dữ Liệu 12 Mẫu Cốt Lõi
- **Files:**
  - `src/features/craftsmanWizard/types.ts`
  - `src/features/craftsmanWizard/coreTemplates.ts`
  - `src/features/craftsmanWizard/__tests__/wizardCore.test.ts`
- **Nội dung:**
  - 12 mẫu cốt lõi gắn liền với thói quen người thợ (Cầu thang 2 vế, Chiếu nghỉ nhân viền, Chiếu nghỉ mâm xéo, Tam cấp thẳng/U/tròn, Bếp thẳng/L, Cột 4 mặt/3 mặt áp tường, Chân cột, Chỉ phào).
  - Ánh xạ 2 chiều giữa mẫu Wizard và `ContextDraft` / `contextTemplates` của hệ thống để tận dụng trọn vẹn engine toán học.
  - Viết test kiểm tra tính hợp lệ của danh mục và chuyển đổi mẫu.

---

### Task 2: Component Bước 1 — `VisualTemplateGallery.tsx`
- **Files:**
  - `src/features/craftsmanWizard/VisualTemplateGallery.tsx`
- **Nội dung:**
  - Lưới thẻ hình vẽ SVG khổ lớn minh họa từng hình dáng viên đá / hạng mục.
  - Không có ký hiệu kỹ thuật khó hiểu; hiển thị tên dân dã của thợ và số viên phôi dự kiến.
  - Bộ lọc danh mục nhanh: Tất cả, Cầu thang & Chiếu nghỉ, Tam cấp, Mặt bếp, Cột & Đế.
  - Nút bấm to, phản hồi cảm ứng mượt mà trên điện thoại.

---

### Task 3: Component Bước 2 — `TouchSketchpad.tsx`
- **Files:**
  - `src/features/craftsmanWizard/TouchSketchpad.tsx`
  - `src/features/craftsmanWizard/QuickEditPopover.tsx`
  - `src/features/craftsmanWizard/FieldMeasuringModal.tsx`
- **Nội dung:**
  - Dành 70-80% màn hình cho bản vẽ CAD SVG lớn, sắc nét.
  - Nhãn kích thước tương tác dạng viên thuốc (`On-Canvas Dimension Pills`) nằm ngay trên từng cạnh.
  - Chạm vào mở `QuickEditPopover`:
    - Ô nhập số to, các nút `[-5] [-1] [+1] [+5]`.
    - Nút chọn cạnh thực tế: `[🧱 Áp tường]`, `[✨ Lộ mũi +2cm]`, `[📐 Gối cổ -1cm]`, `[⚡ Líp mòi 45°]`.
    - Nút gợi ý tỷ lệ vàng cho chiếu nghỉ (16%, 19.1%, 23%).
  - Nút `[? Cách đo & Mốc]` mở modal hướng dẫn thực chiến ngắn gọn.

---

### Task 4: Component Bước 3 — `VisualPieceCard.tsx`
- **Files:**
  - `src/features/craftsmanWizard/VisualPieceCard.tsx`
  - `src/features/craftsmanWizard/WorkshopCutCardsView.tsx`
- **Nội dung:**
  - Bản vẽ SVG riêng cho từng mảnh phôi đá (`StoneCutPiece`):
    - Khổ phôi xẻ chữ nhật thô nét đứt màu xám.
    - Đa giác viên đá thực tế bên trong.
    - Kích thước ghi rõ trên từng cạnh.
    - Mũi tên đo thụt thước ở góc vát mòi 45°.
    - Đường đôi màu xanh lá / vàng đánh dấu cạnh líp mòi hoặc mài bóng mép lộ.
  - Nút `[📋 Sao chép gửi Zalo xưởng]` và `[💾 Lưu vào công trình]`.

---

### Task 5: Component Điều Phối & Tích Hợp `App.tsx`
- **Files:**
  - `src/features/craftsmanWizard/CraftsmanWizard.tsx`
  - `src/features/craftsmanWizard/index.ts`
  - `src/App.tsx`
- **Nội dung:**
  - Thanh tiến trình 3 bước lớn trên đỉnh màn hình: `1. Chọn mẫu` -> `2. Chạm đo trên hình` -> `3. Thẻ cắt xưởng`.
  - Mặc định mở App là vào ngay `CraftsmanWizard`.
  - Thanh header có nút gạt: `[📐 Thợ Đá Thực Chiến]` (mặc định) <-> `[⚙️ Bảng Tính Kỹ Thuật (120 Mẫu)]`.
  - Đồng bộ CSDL Dexie chung giữa 2 chế độ.

---

### Task 6: Kiểm Thử Toàn Diện, Build & Deploy
- Chạy toàn bộ test suite (`npm test`), kiểm tra TypeScript (`npx tsc -b`) và lint (`npm run lint`).
- Build production (`npm run build`).
- Commit lên `master` và `git push origin master` để Vercel tự động cập nhật lên điện thoại của người dùng!
