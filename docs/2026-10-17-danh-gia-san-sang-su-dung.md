# Đánh giá Thợ Đá CAD Pro — 17/10/2026

## Kết luận

Ứng dụng đã có nền tảng hỗ trợ nghề đá nhưng **chưa đủ tin cậy để dùng kết quả làm lệnh cắt đá hoặc hướng dẫn thi công độc lập**. Có thể thử nghiệm và đối chiếu với số đo, dưỡng và cách tính đã được người thợ kiểm tra. Chưa đáp ứng đầy đủ cầu thang, tam cấp, cột, bếp và hình tròn.

Phạm vi đánh giá: đọc mã nguồn, chạy build/lint/TypeScript và bảy ca tính toán trực tiếp. Chưa kiểm tra tương tác trình duyệt, điện thoại, offline thực tế hay thi công tại công trình. Đây không phải chứng nhận tuân thủ tiêu chuẩn xây dựng.

## Mức bao phủ

| Hạng mục | Hiện có | Còn thiếu hoặc chưa đạt |
|---|---|---|
| Cầu thang | Hai vế, mốc thước, cao độ, khóa chiếu nghỉ, xoắn ốc | Số đo cốt từng bậc, thống nhất cao độ hai vế và phiếu cổ bậc |
| Chiếu nghỉ | L × W, nhân/viền, 1–3 bậc, 2D/3D | Chỉ dẫn tọa độ lấy dấu đúng và kiểm chứng từng kiểu chia |
| Tam cấp | Thẳng, L/U, xòe, tròn compa, tròn đo cổ 3 | Sửa lưu nhầm phôi compa, kiểm chứng phôi cung tròn |
| Cột | Cột vuông/chữ nhật, mòi, khoảng hở, ước tính bass | Cột tròn; thống nhất chỉ dẫn rãnh và hệ liên kết |
| Bếp/lavabo | Góc L, đố quanh lỗ khoét, đáy lavabo dốc | Bộ đo/bóc tách bếp I/L/U/đảo hoàn chỉnh |
| Đường cong | Bậc lượn, xương cá, tam cấp tròn | Nhập đầy đủ số đo thực; công cụ tròn/cung/vành khăn tổng quát |
| Xưởng | Phiếu phôi, xếp khổ đá, nắn ảnh slab | Phân vật liệu/màu/độ dày trước khi xếp |
| Hồ sơ | Công trình, IndexedDB, sao chép phiếu, PNG 2D | Lưu đủ số đo, mở sửa hạng mục, sao lưu/khôi phục |
| Cẩm nang | Năm cụm hướng dẫn đo/gia công/mẹo | Kiểm duyệt, nguồn kỹ thuật, điều kiện áp dụng, tra cứu |

## Lỗi cần sửa trước khi giao xưởng

### 1. Tam cấp tròn compa lưu nhầm phôi thẳng

`src/App.tsx:1098`: nút lưu chỉ phân biệt tròn đo từ cổ 3 với các trường hợp khác. Chọn `compa_center` vẫn truyền `tamCapResult.cutPieces` thay vì `circularResult.cutPieces`. Khung CAD và bộ lọc tam cấp có cách chọn tương tự tại dòng 815 và 532.

Hậu quả: chọn bài toán tròn nhưng hồ sơ và phiếu xưởng nhận bộ phôi thẳng. Cần dùng thống nhất kết quả hạng mục đang chọn cho xem, lưu, xuất và xếp.

### 2. Lưu thiếu số đo gốc và sai loại hạng mục

`src/App.tsx:561–570`: mọi hạng mục đều ghi `category = chieu_nghi_nhan_3d` và `inputMeasurements = {cnLength, cnWidth, cnBorder, cnMode}`. Phôi được lưu nhưng số đo cầu thang/tam cấp/cột không được lưu tương ứng.

Chưa thấy luồng mở hạng mục để khôi phục số đo vào biểu mẫu, sửa/xóa hoặc sao lưu/nhập lại toàn bộ hồ sơ. Đổi công trình không tự gắn bộ số đo đang nhập với hồ sơ được chọn.

### 3. Cân cốt và phiếu cổ bậc không thống nhất

`src/App.tsx:344`: cốt thô các bậc dưới được nội suy từ một số đo trước chiếu nghỉ, chưa phải cốt đo riêng từng bậc.

Ca chạy `calcStairElevationAndRiserSection`: tầng 340 cm, 21 bậc, chiếu nghỉ bậc 11 có cốt thô 190 cm và lớp hoàn thiện 3 cm; bậc trước thô 186 cm; đá mặt 2 cm.

Kết quả: cao bậc 17,55 cm; cổ chuẩn 15,6 cm; chỉ dẫn cổ chuyển tiếp 3 cm. Nhưng danh sách phôi vẫn là **21 cổ cùng khổ 15,6 × 90 cm**. Cổ khác khổ chỉ nằm trong ghi chú.

`src/engine/math/workshopAndElevation.ts:90,167,206`: khi khóa chiếu nghỉ, chiều cao lấy theo đoạn dưới nhưng chưa giải riêng đoạn từ chiếu nghỉ lên sàn trên. Cần tính theo từng đoạn giữa các mốc, phân biệt sửa nền thô với đổi cổ bậc, xuất riêng đúng số lượng/kích thước và báo trường hợp không khả thi.

### 4. Chỉ dẫn tọa độ nhân chiếu nghỉ chữ nhật sai

`src/engine/math/stoneGeometry.ts:509`: ghép x1 và y1 thành một điểm dù chúng thuộc hai giao điểm khác nhau.

Ca L=120, W=90, viền=12 cm: app ghi nối (16;9) đến (104;81). Đường chéo toàn ô là y=0,75x, nên đoạn qua nhân phải có hai đầu (16;12) và (104;78) trong hệ tọa độ toàn ô. Cần sửa giao điểm và làm rõ mốc toàn chiếu nghỉ hay mốc phôi nhân trước khi hướng dẫn vạch mực.

### 5. Không chặn dữ liệu vô lý

Các ca chạy trực tiếp:

- Tam cấp chạy 56 cm, số mặt bậc 0: khổ cắt là Infinity.
- Chiếu nghỉ 90 × 90 cm, viền 60 cm: phôi nhân −30 × −30 cm.
- Bậc lượn AB=100, AD=10, BD=5 cm: không tạo được tam giác nhưng vẫn sinh điểm/phôi.

Nguồn: `stoneGeometry.ts:66,91,388,664`. Cần kiểm tra số hữu hạn, số dương, số nguyên và quan hệ hình học; chặn lưu/xuất khi sai. Chỉ đặt min/max trên ô nhập chưa đủ.

### 6. Xếp đá khác màu trên cùng tấm

`src/App.tsx:549` gom tất cả phôi vào một bộ xếp; `StoneCutPiece` chưa có mã vật liệu/độ dày và bộ xếp không tách theo màu.

Ca thử: một phôi đen và một phôi sáng, mỗi phôi 90 × 30 cm, khổ tấm 280 × 180 cm. Kết quả: cả hai nằm trên cùng một tấm. Cần nhóm theo mã đá, màu/lô, độ dày và quy tắc vân trước khi xếp.

### 7. Công thức phôi cung tròn có trường hợp thiếu khổ

`stoneGeometry.ts:249` dùng xấp xỉ C²/(8R) cho độ vồng nhưng chưa giới hạn góc múi.

Ca R3 thô=100 cm, bù=3 cm, mặt bậc=28 cm, lơi=2 cm, gối=0,5 cm, góc=180°, một múi: bán kính ngoài múi giữa là 133 cm nhưng khổ rộng phôi báo 97 cm. Theo cách đặt dây cung ngang của thuật toán, nửa vành khăn cần chiều sâu 133 cm. Cần tính bao hình chính xác và giới hạn miền dữ liệu hỗ trợ. Lỗi này độc lập với lỗi lưu nhầm phôi ở mục 1.

### 8. Cẩm nang mâu thuẫn với phiếu gia công

`fieldModules.ts:972` chọn rãnh sâu 6 mm cho đá nung kết và đưa vào chỉ dẫn phôi; `App.tsx:2385` ghi không xẻ quá 4 mm cho đá nung kết 12 mm.

Chưa kết luận số nào phù hợp từng sản phẩm/hệ bass. Cần đối chiếu tài liệu đúng vật liệu và hệ liên kết rồi thống nhất hướng dẫn. Thay các câu bảo đảm “100%”, “triệt tiêu mọi sai số” bằng phạm vi áp dụng và cách kiểm tra.

## Thiếu sót chức năng khác

- Bậc lượn sáu thông số: CD, AD và độ vồng đang cố định trong state; giao diện chỉ sửa ba kích thước.
- Xương cá dùng mảng offset mẫu cố định [16,24,31,29,21,18], chưa nhập từng điểm đo thực.
- Chế độ khoét bếp cố định vật liệu sintered_12mm, chưa đáp ứng chọn granite theo nhu cầu người dùng.
- Chưa thấy cột tròn và bộ bếp hoàn chỉnh có vị trí lỗ, đường nối, len, cạnh gia công, phần đỡ.
- Chưa có thư viện cẩm nang tra cứu với sơ đồ mốc đo, ca mẫu đã xác minh, nguồn và ngày kiểm duyệt.
- Ảnh slab đã nắn nằm trong state, chưa thấy lưu DB. Ảnh mẫu JPG không thuộc glob precache hiện tại; cần thử offline đầy đủ.
- Chưa thấy PDF có mã từng viên, DXF, sao lưu/khôi phục và lịch sử sửa số đo.

## Kiểm tra kỹ thuật

- npm run build: thành công, tạo production và service worker. Lần đầu bị quyền ghi cache TypeScript; chạy lại với quyền phù hợp thành công.
- TypeScript hai cấu hình, chạy riêng với --noEmit --incremental false: không báo lỗi.
- npm run lint: exit 0, có 6 cảnh báo về effect/dependency/callback và biến không dùng.
- Bundle JavaScript chính khoảng 1.084 kB trước gzip, 297 kB sau gzip; build cảnh báo chunk lớn. Nên đo trên điện thoại và tải 3D theo nhu cầu.
- Đã chạy bảy ca trực tiếp nêu trên; chưa thấy bộ test công thức hay script test trong dự án.
- Chưa kiểm tra UI, điện thoại, mất mạng/khôi phục dữ liệu hoặc độ khớp mọi bản vẽ 2D/3D với phiếu cắt.

## Lộ trình đề xuất

1. **Tin cậy trước:** sửa các lỗi sai phôi/cốt/lưu hồ sơ; chuẩn hóa đơn vị và mốc đo; chặn dữ liệu sai; lập bộ ca mẫu có đối chiếu của thợ; sao lưu và phục hồi.
2. **Hoàn thiện quy trình:** Công trình → Hạng mục → Ảnh/sơ đồ/mốc đo → Số đo thô → Kích thước hoàn thiện → Phôi/gia công → Phiếu xưởng → Kiểm tra lắp đặt. Mỗi viên có mã, vị trí, vật liệu/độ dày, số lượng, chiều vân, cạnh gia công, lỗ và đường nối.
3. **Bao phủ nghề:** hoàn thiện cầu thang/tam cấp, thêm bếp I/L/U/đảo, cột tròn, đường tròn/cung/vành khăn, hình đo tường lệch. Ưu tiên theo việc nhận thường xuyên nhất. Mỗi bài phải có đủ đo, tính, lấy dấu và phiếu.
4. **Cẩm nang và xưởng:** tra cứu theo hạng mục, ảnh minh họa, nguồn kỹ thuật, kiểm tra trước cắt/sau lắp; sau đó bổ sung bóc khối lượng, báo giá, kho đá dư và đồng bộ thiết bị. Nhận dạng ảnh/AI để sau khi lõi tính toán ổn định.

Khung cẩm nang bếp có thể tham khảo Natural Stone Institute: đo hiện trường, bản vẽ gia công, đường nối, cạnh, lỗ khoét và phần đỡ. Không xem nguồn này là chứng nhận app hay thay thế yêu cầu riêng của công trình/vật liệu.

- [Thư viện kỹ thuật NSI](https://pubs.naturalstoneinstitute.org/resources/library/?cat1=16&event=getAdvancedSearch&gosearch=1&mode=advancedSearch)
- [Hướng dẫn mặt bàn đá](https://www.naturalstoneinstitute.org/default/assets/file/consumers/2011_residential_countertop_module.pdf)

## Điều kiện chuyển sang dùng chính thức

Đây là tiêu chí nghiệm thu đề xuất cho sản phẩm, không phải tiêu chuẩn pháp lý:

- Các lỗi sai phôi, cốt, vật liệu được sửa và có test tái hiện.
- Thợ kiểm chứng bộ mẫu từng hạng mục, thống nhất dung sai theo công việc/vật liệu và chạy lại khi đổi công thức.
- Số đo, hình vẽ, phiếu cắt và xếp phôi cùng phiên bản và thống nhất.
- Đóng/mở hoặc chuyển công trình không mất/gán nhầm số đo; phục hồi được bản sao lưu trên thiết bị khác.
- Thử điện thoại thật: số thập phân, sửa số đo, mất mạng, xuất phiếu và đọc bản vẽ.
- Thử công trình thật có đối chiếu; ghi lỗi và lượng sửa tại xưởng trước khi coi app là căn cứ chính để cắt.

Chỉ bổ sung báo cáo, chưa sửa mã ứng dụng. vite.config.ts đã có thay đổi từ trước và được giữ nguyên.
