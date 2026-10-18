# Cẩm nang hình học thực hành cho thợ đá

Ngày 18/10/2026 — Đặc tả của Control để giao Gemini trong Antigravity, theo yêu cầu của chủ dự án. Chưa phải tính năng đã triển khai hoặc quy trình gia công đã được nghiệm thu tại xưởng.

Đợt triển khai hiện tại: sửa nền chính xác và hoàn thành bài HV02. Sau khi Gemini nộp bản đầu, xem [kiểm định Control và lệnh sửa vòng 1](../../reviews/2026-10-18-control-hv02-review.md). Các bài khác trong danh mục 80 bài là lộ trình, chưa nằm trong khối lượng đợt này.

## 1. Mục tiêu nghề nghiệp

Người thợ cần làm được chuỗi công việc: hiểu hiện trạng → chọn mốc → đo → dựng hình → vạch lên đá/dưỡng → chia viên và màu → chuẩn bị phôi → ráp thử → kiểm tra → bàn giao. Giao diện 3 bước và thư viện mẫu chỉ hỗ trợ một phần chuỗi này.

Người dùng xác nhận dùng cả thước mét + thước vuông và compa + thước đo góc, tùy mẫu và kích thước. Hai phương pháp phải cùng dựng một hình, dùng được để kiểm tra chéo. Khi hình vượt khả năng dụng cụ hoặc thiếu điểm đo, hướng dẫn phải chỉ rõ phần còn thiếu.

Tiêu chí thành công của một bài: một thợ khác có thể dùng số đo, bảng điểm và hướng dẫn để làm một dưỡng, đánh số từng viên, ráp thử đúng chiều, rồi đối chiếu kích thước; không phải đoán những bước bị bỏ qua. Chạy được trên điện thoại là điều kiện sử dụng, không phải bằng chứng hình học đúng.

## 2. Những điểm đã thấy trong mã hiện tại

Nguồn rà soát: checkout `master`, commit `53df165`; bộ kiểm thử hiện có chạy lại đạt 58/58. Đây là kiểm chứng phần được các tests bao phủ, không phải nghiệm thu toàn bộ công việc của thợ. Chưa xác nhận phiên bản đang phục vụ trên Vercel chỉ từ việc Git đã push.

1. `src/engine/math/fieldModules.ts:103`: bán kính sao dùng `Math.max(10, outerRadiusCm)`, làm thay số thợ nhập dưới 10 cm. Cần báo giới hạn hình học/khả năng gia công tách biệt; không tự sửa kích thước.
2. Nhánh `star_8` ở dòng 608–610: hướng dẫn dùng eo `0.4R`, tính phôi dùng bán kính trong `0.54R`. Dòng 654/696 lại đặt eo trên đường chéo 45°. Mẫu sao đều 8 cánh, mỗi cánh chia hai nửa tại sống, cần eo nằm giữa hai trục đỉnh cách nhau 45°, tức lệch 22.5° so với một trục đỉnh. Các dữ liệu trên không mô tả cùng một viên.
3. Ví dụ R = 30 cm: dưỡng theo hướng dẫn hiện tại cho độ lệch ngang `12 sin45° ≈ 8.485 cm`, trong khi công thức phôi cho `16.2 sin22.5° ≈ 6.199 cm`. Một dưỡng rộng như vậy không nằm trong khổ phôi được tính theo công thức kia.
4. Dưỡng bìa/Alu được đưa vào `cutPieces` như một loại phôi đá. Cần tách danh sách dưỡng, đá thành phẩm và phần bỏ; không xếp bìa dưỡng vào slab đá.
5. `QuickEditPopover.tsx:58–61` còn ghi lơi +2 cm, gối -1 cm, chừa sống 1.5 mm. Luồng cập nhật cạnh chỉ ánh xạ sang trạng thái wall/exposed/joined, không phải bộ tham số bù hình học đầy đủ. Giao diện không nên khiến người thợ hiểu các trị số cố định này đã được áp dụng đúng vào phôi.
6. `TouchSketchpad.tsx:46–56` đồng bộ bốn viền khi sửa viền trước. Cần tùy chọn rõ “liên kết bốn viền” và cho mở khóa; không sửa các cạnh khác một cách ngầm định.
7. Văn bản “khớp khít 100%” và thời gian chờ keo chung 3–4 tiếng không phải kết quả kiểm định một quy trình. Cần thay bằng phép kiểm tra ráp thử; thời gian/cách dùng keo lấy từ đúng sản phẩm và điều kiện đã khai báo.
8. Cần tách **ghép phẳng phối màu tạo cảm giác khối** khỏi **mài nổi vật lý**. Hai màu sáng/tối không tự đòi hỏi mài nổi hoặc vát sống 12–15°. Hình nổi cần mặt cắt, cao độ, độ dày còn lại và quy trình riêng.
9. `coreTemplates.ts` nạp số mẫu vào nháp nhưng không giữ nguồn mẫu; `CraftsmanWizard.tsx` lại đổi toàn bộ nháp thành `measured` khi chỉ sửa một trường. `evaluateCraftsmanDraft` còn thay đổi dữ liệu đầu vào và tự sửa độ dày đá theo chiều sâu chỉ. Phải giữ nguồn từng trường, giữ độ dày thật và làm hàm đánh giá không có tác dụng phụ.
10. `WorkshopCutCardsView.tsx` dùng `preliminaryPieces` khi chưa có phôi đã chốt, nhưng sao chép với tiêu đề “LỆNH CẮT PHÔI XƯỞNG”; nút lưu tự gọi xác nhận. Lưu nháp, xác nhận số đo và xuất phiếu phải là ba hành động khác nhau. Phiếu chưa chốt phải có nhãn “BẢN NHÁP”. Kiểm tra cả sao chép từng viên lẫn toàn bộ.
11. `VisualPieceCard.tsx` suy mòi từ chữ trong ghi chú thay vì dữ liệu từng cạnh. Nếu chưa có dữ liệu cạnh, chỉ hiển thị ghi chú, không tô toàn bộ đường bao như đã chỉ định mòi.
12. ID hạng mục đang lưu nằm trong màn hình bước 3, dễ mất khi chuyển bước; bộ lưu có thể ghi đè theo ID mà không đối chiếu công trình. Phải giữ ID theo công trình/hạng mục, kiểm tra quyền sở hữu bản ghi và không mang ID nhà A sang nhà B.

Ưu tiên sửa các điểm ảnh hưởng số đo và dưỡng trước khi xuất animation như hướng dẫn thi công. Không dùng AI tạo hình để thay tọa độ hình học của đường vạch.

## 3. Ba cách làm cẩm nang

| Cách | Có ích khi | Hạn chế |
|---|---|---|
| GIF/video quay thao tác thật | Thấy cách cầm thước, xoay dưỡng, đặt đá, phân biệt mặt bóng | Mỗi clip có số đo cố định; không tự đổi theo công trình |
| Hình động dựng từ số đo | Thấy đúng đường vạch, điểm đặt thước, số hiện trường và thứ tự thao tác; dừng từng bước | Phải kiểm chứng thuật toán và từng bài |
| Trợ lý AI hỏi đáp/nhìn ảnh | Tìm bài gần phù hợp, đọc mô tả, hỏi phần chưa rõ | Không tự biết phần khuất, không bảo đảm số đo hay phôi đúng |

Đề nghị: hình động theo số đo làm lõi; bổ sung video thao tác thật đã được thợ duyệt. Xuất GIF/MP4 dùng để trao đổi, kèm mã bài, phiên bản, đơn vị và số đo. AI là lớp hỗ trợ sau, không là nguồn trực tiếp của đường cắt.

## 4. Một bài hướng dẫn phải có gì?

Mỗi bài gồm:

1. **Mục đích:** đang vẽ toàn mẫu, làm một miếng dưỡng hay lấy dấu một viên đá.
2. **Điều kiện áp dụng:** số cánh, đối xứng hay hiện trạng méo, ghép phẳng hay nổi thật, cạnh nào đã đo.
3. **Dụng cụ:** thước/ke, compa/thước góc, bút, vật liệu dưỡng; không đưa nhãn hiệu vào công thức.
4. **Mặt và hướng chuẩn:** mặt bóng/mặt sau, trái/phải, chiều vân; nhìn từ phía nào.
5. **Mốc và số đo:** gốc O hoặc góc A, trục X/Y, đơn vị; đường đo khác đường cắt.
6. **Từng thao tác:** điểm đặt đầu thước, hướng kéo, trị số cần đọc, điểm chấm, hai điểm cần nối.
7. **Kiểm tra ngay sau thao tác:** chiều dài đối chứng, đường chéo, độ đối xứng hoặc độ đóng vòng.
8. **Kết quả:** đường bao đã chốt; đường ron và đường gia công được mô tả riêng.
9. **Từng viên:** mã, số lượng, vật liệu/lô, mặt bóng, hướng lắp, cạnh nối, cạnh lộ và phần bỏ.
10. **Ráp thử và bàn giao:** thứ tự đặt, kiểm tra trước khi cố định, phiếu có phiên bản và xác nhận nguồn số đo.

Mỗi bước có “Trước / Tiếp / Phát chậm / Dừng / Xem lại bước này”. Đường mới đang vạch nổi bật, đường chuẩn đã làm vẫn còn; không chỉ tô hiện toàn bộ hình ở cuối. Có tốc độ 0.25×/0.5×/1×, thao tác một tay, phóng to và chữ số dễ đọc. Chế độ từng bước là mặc định khi máy bật giảm chuyển động.

## 5. Bài đầu: sao 8 cánh ghép phẳng, 16 tam giác sáng/tối

### 5.1. Phạm vi và dữ liệu

Mẫu đối xứng đều, tám đỉnh ngoài cách nhau 45°, tám eo nằm xen giữa. Mỗi cánh gồm hai tam giác, tổng 16 viên. Đây là mẫu ghép phẳng phối màu, không tự mài nổi.

Đầu vào: bán kính đỉnh R; bán kính eo r; hướng quay; hai mã đá; độ dày thật; ron; phần chừa gia công; hướng vân và mặt nhìn. Tỷ lệ eo là gợi ý có tên, cho nhập r tự do trong điều kiện tạo hình hợp lệ. Không gọi mọi eo là tỷ lệ vàng. Phân biệt bán kính điểm đỉnh với kích thước hộp bao sau khi xoay; không mặc định sao 3/5 cánh có chiều ngang bằng 2R.

Ví dụ minh họa hiện tại: R = 30 cm, r = 12 cm. Chưa có ron/hao đường cắt/phần chừa. Không phải phiếu xưởng đã chốt.

Với mẫu đều 8 cánh lõm này, cần `0 < r < R cos22.5°`; nếu eo đi ra ngoài ngưỡng đó thì biên không còn lõm như mẫu sao đang chọn. Đây là điều kiện của hình được định nghĩa, không phải mức tối thiểu theo sở thích và không được tự ép r về ngưỡng.

### 5.2. Cách thước mét + ke

Quy ước trên giấy/dưỡng: O = (0,0), trục Y hướng từ O lên đỉnh A; X hướng sang phải.

1. Chọn mặt dưỡng, vạch mốc O và hai trục vuông góc. Đánh dấu chiều “mặt A”.
2. Đo OA = R = 30 cm trên trục Y.
3. Từ O dọc trục Y lấy H với OH = r cos22.5° ≈ 11.086554 cm.
4. Tại H đặt ke vuông góc, sang phải lấy HE = r sin22.5° ≈ 4.592201 cm. Điểm cuối là E.
5. Nối O–E, E–A, A–O. Đây là đường bao một nửa cánh, không phải một tam giác vuông.
6. Kiểm tra OE = 12 cm, OA = 30 cm, AE ≈ 19.462958 cm. Số hiển thị làm tròn theo độ chia dụng cụ đã chọn; hình và các phép tính không làm tròn sớm.
7. Đánh dấu trên dưỡng: O, A, E; mặt A/B; cạnh sống OA; cạnh ráp OE; biên ngoài AE. Thử đảo dưỡng và kiểm tra đúng tay trái/phải trước khi nhân bản.

Khổ bao tối thiểu của nửa cánh theo hướng OA dọc phôi là R × HE trong ví dụ này. Các mẫu khác phải tính hộp bao từ toàn bộ đỉnh; không dùng công thức này ngoài điều kiện đã kiểm tra.

### 5.3. Cách compa + thước góc

1. Cùng O, trục OA và mặt nhìn như cách trên. Vẽ vòng đỉnh bán kính R và vòng eo bán kính r.
2. Chia tám trục đỉnh ở các hướng cách nhau 45°.
3. Chia tám tia eo nằm chính giữa các trục đỉnh: cách mỗi trục kề 22.5°.
4. Lấy A tại vòng R, E tại vòng r trên tia eo kề A; nối O–A–E.
5. Kiểm tra OE, OA, AE và đối chiếu tọa độ H/E của cách thước + ke.

Nếu thợ không có thước đo góc đủ tin cậy, có thể dùng các đường phân giác bằng compa đã được bài hướng dẫn riêng kiểm chứng; không yêu cầu ước lượng 22.5° bằng mắt.

### 5.4. Nhân dưỡng, phối màu, ráp thử

- Tám viên nhóm S dùng một tay dưỡng; tám viên nhóm T dùng tay đối xứng. Đánh số S1–S8/T1–T8; “lật dưỡng” không có nghĩa lật mặt bóng của đá khi lắp.
- Sơ đồ ráp chỉ rõ cạnh nào kề cạnh nào và chiều quay. Đá có vân cần từng vị trí cắt; không mặc định chỉ xoay một viên là đạt hướng vân.
- Xếp thử theo cặp quanh O, kiểm tra đường bao, khe tâm, hướng màu, đường ráp từng cặp và độ khép vòng.
- Đổi R/r phải làm mới bảng điểm, dưỡng, hình động, từng viên và sơ đồ ráp cùng lúc. Các phiếu của phiên bản cũ không còn được gắn nhãn đã xác nhận.
- Khi ron > 0: xác định ron nằm giữa từng viên hay chỉ ở đường bao, đo vuông góc với cạnh nối, xử lý nút giao ở tâm. Không trừ ron vào mọi cạnh hoặc trừ trực tiếp vào R theo một hệ số tùy ý. Đợt HV02 này chưa triển khai giải ron/nút tâm: vẫn lưu số thợ nhập, cho xem hình danh nghĩa nhưng chặn xuất dưỡng đã bù ron và phiếu cắt gia công. Ron = 0 cho phép xuất dưỡng hình học và bảng viên danh nghĩa có ghi rõ phạm vi; không tự trở thành lệnh cắt đã nghiệm thu.
- Phần chừa và hao lưỡi cắt là các dữ liệu khác ron lắp. Hình động phải chỉ phía giữ/phía bỏ khi nói về cắt; không lấy đường xẻ nằm giữa nét làm giả định ngầm.

## 6. Tám mươi bài thao tác để phát triển theo cả căn nhà

Đây là danh mục đề xuất; không phải tuyên bố đã có 80 thuật toán gia công. Mỗi bài phải được duyệt hình học và đối chiếu một dưỡng/bản ráp thử.

### A. Hoa văn và dưỡng — 14 bài

| Mã bài | Việc thợ cần làm | Hình động/kiểm tra cần có |
|---|---|---|
| HV01 | Sao 4 cánh, ghép phẳng | Lấy tâm, hai trục, tọa độ eo, 8 viên và thứ tự ráp |
| HV02 | Sao 8 cánh, ghép phẳng | Hai cách dựng như mục 5; lật dưỡng, 16 viên |
| HV03 | Sao 6 cánh, ghép phẳng | Trục 60°, eo 30°, kiểm tra đúng số cánh |
| HV04 | Sao 5 cánh, ghép phẳng | Trục 72°, eo 36°, phân biệt sao đều với eo thợ tự chọn |
| HV05 | Sao 3 cánh, ghép phẳng | Trục 120°, eo 60°, kiểm tra hộp bao thực |
| HV06 | Khối thoi phối ba màu | Dựng hình thoi, đỉnh chung, hướng màu và số viên |
| HV07 | Hoa văn đặt trong ô chữ nhật lệch tâm | Mốc từ cạnh ô tới tâm, bốn khoảng trống độc lập |
| HV08 | Giữ biên hoa văn, đổi số màu | Giữ đường ghép; đổi mã vật liệu và hướng nhìn |
| HV09 | Dưỡng nguyên mẫu và dưỡng một viên | Hình nào dùng ráp, hình nào dùng vạch viên; nhãn rõ |
| HV10 | Dưỡng trái/phải và mặt bóng | Đối xứng, đảo dưỡng, đánh dấu trước khi cắt |
| HV11 | Chia phần nền bao quanh hoa văn | Biên âm, đường nối nền, phần bỏ; không chỉ có các cánh |
| HV12 | Ráp sao bị hở tâm hoặc lệch cánh | Đo lại cạnh chung, kiểm tra tay dưỡng và thứ tự viên |
| HV13 | Hoa văn theo dưỡng đo thực tế | Mốc điểm, các đoạn, đường chéo đối chứng |
| HV14 | Hoa văn nổi thật | Mặt cắt/cao độ riêng, tách khỏi hiệu ứng phối màu phẳng |

### B. Kỹ năng hình học dùng chung — 12 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| HH01 | Dựng vuông góc bằng ke | Chọn cạnh chuẩn, kiểm tra đường chéo |
| HH02 | Dựng vuông góc bằng tam giác 3–4–5 có tỷ lệ tùy chọn | Ba cạnh đo thật, không suy tường hiện trạng là vuông |
| HH03 | Tìm trung điểm và đường trung trực | Hai mốc đầu, giao cung hoặc phép đo đôi |
| HH04 | Chia đoạn thành các phần bằng nhau | Điểm đầu/cuối cố định, kiểm tra cộng dồn |
| HH05 | Lấy đường song song cách mép một khoảng | Khoảng cách vuông góc, không đo xéo |
| HH06 | Lấy đường phân giác một góc đo thật | Hai cạnh góc, giao tuyến, không ép 45° |
| HH07 | Dựng hình thang bằng cạnh và đường chéo | Chọn nghiệm đúng hướng, kiểm tra chéo còn lại |
| HH08 | Chuyển mốc từ hiện trường sang phôi | Gốc chuẩn, chiều nhìn, mặt bóng |
| HH09 | Tìm tâm/bán kính từ dây và độ vồng | Vị trí đo vồng, nghiệm hình học hợp lệ |
| HH10 | Chấm đường cong từ dây chuẩn và offset | Cự ly từng điểm, không tự thay bằng cung tròn |
| HH11 | Vạch elip bằng tọa độ hoặc hai tiêu điểm | Hai trục, đúng hướng, đối chiếu điểm |
| HH12 | Chia dưỡng lớn thành tờ in ghép | Dấu đăng ký, thước kiểm tỷ lệ X/Y, số trang |

### C. Cầu thang và chiếu nghỉ — 10 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| THD01 | Chuyển mốc laser sang từng cốt hoàn thiện | Mốc tuyệt đối, chiều đo lên/xuống |
| THD02 | Phân biệt số cổ và số mặt của một vế | Điểm đầu/cuối, sàn trên có tính là mặt không |
| THD03 | Đo từng bậc hiện trạng không đều | Mã bậc, rộng hai đầu, chéo và cốt |
| THD04 | Vạch mặt bậc kẹp hai tường | Mặt trước/sau, mép tường lệch, khe do thợ nhập |
| THD05 | Vạch bậc một bên lộ và gối cổ | Đường hoàn thiện, lơi/gối từng cạnh |
| THD06 | Chiếu nghỉ viền đều/bốn viền khác nhau | Giữ cạnh đã khóa, đường ghép và nhân |
| THD07 | Viền góc ghép xéo | Đo giao tuyến, mã trái/phải, phần bỏ |
| THD08 | Mâm chia hai/ba mặt | Đường chia và cốt riêng; không coi là một mặt phẳng |
| THD09 | Bậc quạt từ biên đo thật | Tọa độ từng viên, cạnh trong/ngoài và đường đi xác nhận |
| THD10 | Len tường theo vế và chiếu nghỉ | Tuyến, góc chuyển, đầu dừng, số đoạn |

### D. Tam cấp, cấp cong, cấp lượn — 10 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| TCD01 | Vạch tam cấp thẳng | Số mặt thực, cốt, kích thước từng mặt |
| TCD02 | Tam cấp L một hồi | Tay trái/phải, góc thật, chiều dài hồi |
| TCD03 | Tam cấp U hai hồi khác dài | Ba nhánh, hai góc, đầu dừng độc lập |
| TCD04 | Xòe một bên giữ bên áp tường | Mốc cạnh cố định và offset từng bậc |
| TCD05 | Cấp tròn biết tâm | Bán kính từng biên và đường chia viên |
| TCD06 | Cấp cung không tiếp cận được tâm | Dây, vồng, bảng điểm từ dây chuẩn |
| TCD07 | Chia múi cung và vạch từng viên | Biên trong/ngoài, góc múi, phôi bao, không thay bằng dây thẳng |
| TCD08 | Cấp thẳng bo một/hai đầu | Điểm tiếp tuyến, bán kính độc lập, hướng ráp |
| TCD09 | Cấp lượn theo sân méo | Chuỗi điểm, dây chuẩn, kiểm tra đường cong tự cắt |
| TCD10 | Cấp có vật cản/chân cột | Biên khuyết và khoảng hở thực, cốt từng phần |

### E. Cột không tròn — 8 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| COD01 | Đo cột bốn mặt tại chân/giữa/đỉnh | Không giả sử đứng, vuông hoặc cùng rộng |
| COD02 | Cột ba mặt áp tường | Không sinh mặt khuất; vị trí dừng hồi |
| COD03 | Cột hai mặt ở góc nhà | Góc giao thực và hai mặt nhìn |
| COD04 | Tách mặt ngoài, mặt trong và độ dày | Phương án mòi/chồng, hướng đo từng tấm |
| COD05 | Vạch mặt cột hơi côn | Rộng đầu trên/dưới, đường chéo |
| COD06 | Cột vát góc/nhiều mặt phẳng | Góc giao, cạnh mặt vát, không ép mọi mòi 45° |
| COD07 | Ghép vân quanh các mặt | Trải phẳng có thứ tự, mép gặp nhau |
| COD08 | Cột lệch ke hoặc có hộp kỹ thuật | Hình từng mặt theo đo, không ép mẫu cân |

### F. Chân cột và chỉ/phào — 10 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| CCD01 | Đế hộp một tầng | Bốn độ nhô, cao, phần nắp/vai/hồi cần có |
| CCD02 | Đế hai/ba tầng | Thứ tự từ dưới lên, cao mỗi tầng |
| CCD03 | Thêm/bớt một tầng không đổi thân | Kích thước khóa và tổng cao |
| CCD04 | Chỉ phẳng ghép quanh ba/bốn mặt | Mặt lộ, đầu dừng, chiều dài ngoài/trong |
| CCD05 | Chỉ vát một mép | Mặt cắt, sâu vát, độ dày phôi thật |
| CCD06 | Chỉ bo lồi/lõm bằng dưỡng | Tâm cung, R, điểm tiếp xúc, phần thịt còn lại |
| CCD07 | Chỉ chữ S nhiều đoạn | Các cung/đoạn nối, mặt cắt chuẩn từng thanh |
| CCD08 | Chỉ nhiều lớp phối màu | Từng lớp/mã đá, phương án ghép và thứ tự ráp |
| CCD09 | Góc ngoài, góc trong, hồi đầu chỉ | Tay trái/phải và mặt nhìn khi lấy dấu |
| CCD10 | Đế theo nền dốc/giật cốt | Mốc đỉnh, số đo từng mặt, không tự chia đều |

### G. Bếp và mặt bàn — 8 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| BED01 | Đo bếp theo tường không thẳng | Tuyến tường, độ sâu tại nhiều vị trí |
| BED02 | Bếp L góc thật | Hai cánh, góc/chéo, mốc nối, phần chồng |
| BED03 | Bếp U nhiều đoạn | Hai góc, khe thông, đường nối từng cánh |
| BED04 | Chuyển lỗ chậu từ dưỡng thiết bị | Mã thiết bị, tâm/góc chuẩn, mặt nhìn, bo góc theo dưỡng |
| BED05 | Vạch lỗ bếp và lỗ vòi | Tọa độ độc lập, không co theo chiều dài bàn |
| BED06 | Bàn có vật cản/hộp ống | Biên khuyết, khoảng cách tới lỗ và đường nối |
| BED07 | Yếm ghép mòi/waterfall | Độ dày thật, đường gập vân, chiều dài tấm đứng |
| BED08 | Ráp thử nhiều cánh và chậu | Thứ tự đặt, tọa độ thiết bị, kiểm tra phần đỡ theo cấu tạo |

### H. Mặt tiền, khung cửa và bàn giao — 8 bài

| Mã | Việc thực hiện | Điểm cần kiểm tra |
|---|---|---|
| MTD01 | Chia lưới mảng phẳng | Căn tim/căn mép, ron, tấm biên |
| MTD02 | Khung cửa đầu/hông/ngưỡng | Phủ bì/lọt lòng, kiểu nối và chiều nhìn |
| MTD03 | Hồi cửa hai bên khác sâu | Từng mặt độc lập và đầu dừng |
| MTD04 | Vòm cung chia múi | Tâm/chân cung, góc múi, bán kính hai biên |
| MTD05 | Mảng có nhiều ô rỗng | Điểm gốc chung, tránh nhầm tọa độ ô |
| MTD06 | Đường chỉ qua góc mặt tiền | Tuyến liên tục, góc thật, mã từng đoạn |
| MTD07 | Đánh số kiện và sơ đồ lắp | Mã hạng mục–viên–phiên bản, mặt bóng, chiều lên |
| MTD08 | Cắt bù một viên sau khi sửa số đo | Truy vết viên thay đổi, hủy phiếu cũ, giữ phần không đổi |

Tổng: 14 + 12 + 10 + 10 + 8 + 10 + 8 + 8 = 80 bài thao tác đề xuất.

## 7. Tổ chức màn hình theo công việc đang làm

Giữ luồng chọn mẫu hiện có, bổ sung các đích công việc dễ hiểu:

- **Tôi đang ở công trình:** ảnh/mốc, các số còn thiếu, đo thêm ở đâu; lưu nháp offline.
- **Tôi đang làm dưỡng/vạch đá:** chọn phương pháp, xem từng nét, bảng điểm và kiểm tra chéo.
- **Tôi đang cắt tại xưởng:** một viên một bản vẽ, phía giữ/bỏ, mã màu, cạnh xử lý; phiếu phiên bản đã chốt.
- **Tôi đang ráp thử/lắp:** sơ đồ vị trí, thứ tự đặt, viên đúng tay, đối chiếu số đo.

Các công việc dùng cùng hồ sơ. Trở lại ứng dụng phải về đúng công trình, hạng mục, viên và bước đang làm; không nạp số mẫu như số đo hiện trường.

## 8. Quy tắc dữ liệu để hình động không nói sai

Một mô hình hình học làm nguồn cho tất cả đầu ra:

`số đo + cấu tạo đã chọn → điểm/cạnh/mặt/quan hệ ráp → bước hướng dẫn + hình động + dưỡng + phôi + sơ đồ lắp`

- Đường chuẩn, đường hoàn thiện, đường ráp, đường xẻ và phần bỏ có loại riêng. Hướng dẫn tham chiếu ID điểm/cạnh; không viết lại số bằng chuỗi độc lập có thể lệch công thức.
- Một cạnh có thể đồng thời là cạnh ngoài và mài bóng; trạng thái tiếp giáp và cách gia công là hai thuộc tính khác nhau. Mòi phải gắn đúng cạnh và góc thật, không suy từ việc ghi chú chứa chữ “45”.
- Ron, bù cắt, phần chừa mài, lơi, gối, độ dày đá/hồ là các trường khác nhau. Không gộp thành một nút “lộ mũi +2”.
- Hình và số nội bộ giữ độ chính xác; hiển thị làm tròn có đơn vị. Sai lệch dự kiến từ độ chia dụng cụ và dung sai do thợ nhập phải hiển thị, không hứa “chính xác 100%”.
- Mỗi điểm/bề mặt biết nguồn: đo tại chỗ, lấy từ mẫu, tính từ dữ liệu khác, hay do thợ xác nhận. Sửa một ô không biến tất cả các ô mẫu thành số đã đo.
- Mỗi phiếu có mã phiên bản và danh sách đầu vào. Thay hình làm hết hiệu lực xác nhận cũ. Đổi công trình không mang số đã đo của nhà khác sang.
- Dưỡng in 1:1 có vạch kiểm cả X/Y, dấu ghép và hướng mặt. Màn hình điện thoại chỉ xem hình; không tự coi kích thước vật lý trên màn hình là 1:1.

## 9. Điện thoại và trao đổi tại xưởng

- Nút chạm lớn, một bước một việc, chữ số đọc rõ; hạn chế hộp nổi che mốc đang đo.
- Có nhập cm/mm rõ ràng; nhận dấu phẩy thập phân theo cách gõ của thợ, không tự mất phần lẻ.
- Bài đã tải và hồ sơ đang làm cần xem/lưu được khi mất mạng; báo trạng thái lưu thực tế.
- Lưu bước đang dở, tự phục hồi sau khóa màn hình; thao tác Undo không làm mất số đo gốc.
- Bản chia sẻ cho Zalo là ảnh/clip/phiếu có số đo đóng băng và phiên bản; ứng dụng chỉ sao chép/tạo file để thợ tự gửi, không tự gửi tin nhắn.
- Giọng đọc tiếng Việt và video tay thợ là cải tiến sau khi hình học đã ổn định; không là điều kiện để bài đầu hoạt động.

## 10. Cách nghiệm thu từng bài

### Kiểm tra trên máy

- Dữ liệu hữu hạn/hợp lệ, không tự ép số đo vào mặc định.
- Hai phương pháp cho cùng tọa độ trong sai số số học được công bố.
- Các viên phủ đúng vùng cần ghép; không chồng và không thiếu vùng. Tổng góc quanh tâm đóng vòng; số lượng/màu đúng.
- Phôi bao chứa đường hoàn thiện và phần chừa đã khai báo.
- Dưỡng đối xứng đúng tay, chiều vân/mặt bóng không bị đảo ngầm.
- Bảng điểm, animation, phiếu và sơ đồ lắp cùng một phiên bản.
- Có ca nhỏ/lớn, xoay mẫu, thay eo, viền khác nhau, số lẻ, thiếu dữ liệu, ron > 0 và trường hợp không thể gia công theo cấu tạo chọn.
- Kiểm tra thao tác thật: dừng/phát/đổi bước, sửa số đo, thoát/mở lại, dùng offline, đổi công trình, xuất phiếu cũ/mới.

### Kiểm tra với thợ

- Làm một dưỡng giấy/bìa/Alu theo bài, ghi lại số đo thực tế và chênh lệch với bảng điểm.
- Xếp thử bộ mẫu theo mã viên; kiểm tra tâm, đường ráp, biên ngoài, màu và hướng vân.
- Chọn dung sai theo dụng cụ và công trình; người thợ duyệt bài theo kết quả, không chỉ xem hình máy tính.
- Chỉ nâng trạng thái từ “minh họa” lên “đã đối chiếu tại xưởng” sau khi có phiên bản bài, ca số đo và biên bản kiểm tra. Xác nhận hình học không tự xác nhận keo, neo hoặc khả năng chịu lực của cấu tạo.

## 11. Thứ tự phát triển đề nghị

1. **Sửa nền chính xác:** thống nhất hình sao/hướng dẫn/phôi, bỏ ép bán kính và số bù cứng, giữ số mẫu khác số đo thật, tách dưỡng khỏi đá. Đây là các vấn đề đã thấy trong mã.
2. **Làm trọn bài HV02:** sao 8 cánh ghép phẳng; hai cách dựng, chạy chậm, bảng điểm, dưỡng hai tay, đánh số 16 viên, ráp thử và phiếu. Chưa cần toàn bộ 80 bài mới.
3. **Mở rộng theo cả căn nhà:** dùng cùng bộ thao tác cho chiếu nghỉ viền, một bậc đo thật, cấp cung, cột ba mặt, chân hai tầng/chỉ phẳng, bếp L và khung cửa. Mỗi nhóm có một bài hoàn chỉnh trước khi tăng số mẫu.
4. **Bổ sung biến thể khó:** sao 3/4/5/6, ron/nút tâm, cột vát, phào cong, bậc quạt, đường cong theo dưỡng, nền dốc.
5. **Trợ lý ảnh:** gợi ý bài/mẫu, đánh dấu phần đã thấy và phần còn thiếu; thợ xác nhận mốc/số đo. Không hứa đọc kích thước chính xác từ một ảnh không có tham chiếu.

## 12. Phạm vi giao việc cho Gemini

Theo yêu cầu chủ dự án, Control viết đặc tả và Gemini trong Antigravity thực hiện. Đợt này gồm bước 1 và HV02: nhập số → hai cách dựng → bảng điểm → dưỡng hai tay → 16 viên → sơ đồ ráp. Đầu ra HV02 là hướng dẫn và dưỡng hình học được kiểm chứng trên máy, chờ thợ đối chiếu ở xưởng. Không đổi nhãn thành quy trình gia công đã nghiệm thu chỉ vì tests/build đạt.

Hình động SVG có điều khiển chậm là đầu ra bắt buộc trên điện thoại. GIF/MP4 tải xuống, giọng đọc, nhận diện ảnh, các bài khác và mô hình mài nổi vật lý thuộc đợt sau. Dưỡng đợt này có SVG kích thước vật lý và trang in ghép A4 với dấu kiểm X/Y; người dùng cần kiểm tra tỷ lệ bản in trước khi lấy dấu.

Gemini bàn giao mã, bằng chứng kiểm thử, ảnh thao tác và báo cáo để Control kiểm định. Không tự đưa thay đổi đợt này lên `master` hoặc Vercel trước vòng kiểm định. Việc giao việc không đồng nghĩa duyệt sẵn mọi cấu tạo lắp đặt hay phát hành tất cả 80 bài.

Tham khảo kỹ thuật cho điều khiển tốc độ hình động và chế độ giảm chuyển động: [MDN playbackRate](https://developer.mozilla.org/en-US/docs/Web/API/Animation/playbackRate), [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion). Các trang này hỗ trợ lựa chọn giao diện; công thức hình học trong đề xuất được suy ra từ mô hình tọa độ, không phải tiêu chuẩn thi công do MDN ban hành.
