# Thư viện bối cảnh nghề đá cho một căn nhà

Ngày: 17/10/2026. Trạng thái: bản brainstorming để thợ cả duyệt; chưa phải các tính năng đã có trong app và chưa phải bộ bản vẽ đủ điều kiện đưa đi cắt.

## 1. Định hướng đã hiểu từ người dùng

Một căn nhà có thể cần đồng thời cầu thang, chiếu nghỉ, tam cấp, cấp cong/lượn, cột không tròn, chân cột, chỉ ghép, bếp và mặt tiền. Thư viện phải hỗ trợ cả căn nhà, không buộc chọn một nhóm nghề làm phạm vi duy nhất.

Đề xuất 120 cấu hình khởi đầu trong 8 nhóm. Đây là danh mục mẫu và biến thể có ích cho việc chọn/nhận dạng, không phải 120 thuật toán hoàn toàn khác nhau. Cùng một hình cơ sở có thể dùng lại quy tắc dựng hình, cộng bù, chia tấm và gia công cạnh.

**Mẫu = hình dạng + bối cảnh lắp + các số cần đo + lựa chọn cấu tạo + tùy chọn trang trí + quy tắc thích ứng + đầu ra kiểm tra.**

Thư viện không chỉ là ảnh mẫu. Khi thay số, app phải dựng lại hình học từ số đo, giữ các kích thước đã khóa và báo rõ khi hình không thể ráp. Không kéo giãn toàn bộ ảnh, không đổi số đo để làm cho mẫu trông đẹp.

Loại trừ cột tròn, bán trụ tròn và chân cột tròn. Cột nhiều mặt phẳng như bát giác vẫn thuộc phạm vi không tròn; là nhóm tùy chọn, không tự thay cột vuông bằng đa giác.

## 2. Ba cách tiếp cận và phương án đề nghị

| Cách | Ưu điểm | Giới hạn |
|---|---|---|
| Thư viện ảnh mẫu | Nhanh, dễ xem kiểu dáng | Không tự tính khi đổi số đo, khó ra phôi |
| Mẫu hình học có thông số + bộ ghép chỉ/phào | Đổi kích thước có quy tắc, kiểm tra được, dùng offline | Cần xây và kiểm chứng từng họ hình |
| AI dựng mẫu tự do từ ảnh | Thuận tiện để tìm kiểu gần giống | Không bảo đảm đọc đúng kích thước/kết cấu khuất; vẫn cần mô hình hình học và xác nhận |

**Đề nghị:** lấy mẫu hình học có thông số làm lõi; ảnh mẫu giúp chọn kiểu; AI hỗ trợ phân loại ảnh và hỏi thông tin còn thiếu. Không lấy ảnh AI làm dữ liệu cắt.

## 3. Một hồ sơ cho cả căn nhà

Ví dụ nhà A: sân/cổng → tam cấp → sảnh → cột/chân cột → cầu thang tầng trệt → chiếu nghỉ → bếp → mặt tiền. Mỗi vị trí có ảnh, mốc đo và một hoặc nhiều hạng mục đá liên quan.

- Dùng chung: mã đá/lô đá, độ dày từng loại, danh sách kiểu cạnh, bộ chỉ/phào, quy ước ghi kích thước và phiên bản hồ sơ.
- Có thể liên kết: cùng bản viền giữa nhiều chiếu nghỉ; cùng bộ chỉ cho hai cột; cùng cao độ hoàn thiện giữa sảnh và tam cấp.
- Không liên kết ngầm: đổi chỉ một cột không tự đổi toàn bộ nhà. App hiển thị phạm vi cập nhật để thợ chọn.
- Thợ đặt tên theo thực tế: “cột trái cửa chính”, “tam cấp bên hông”, “bếp cánh chậu”, “chiếu nghỉ tầng 1”.

## 4. Danh mục 120 cấu hình

Các cột “Đo/khai báo” là thông tin đặc trưng bổ sung; mọi mẫu vẫn dùng bộ số chung tại mục 5. Ký hiệu L/W/H là chiều dài/rộng/cao, R là bán kính, O là tâm, n là số lượng; tất cả cần có mốc đo rõ trên hình.

### A. Cầu thang — 18 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| TH01 | Thang thẳng một vế | Hai cốt đầu/cuối, chiều chạy, số cổ và mặt độc lập | Chia từng bậc, lơi/gối, cổ riêng, len tường |
| TH02 | Thang thẳng hai vế có chiếu nghỉ giữa | Hai chiều chạy, cốt chiếu nghỉ, kích thước ô nghỉ | Tính riêng từng đoạn giữa mốc cốt |
| TH03 | Thang L có chiếu nghỉ | Góc quay, hai vế, ô nghỉ | Quay trái/phải; viền và vị trí đường nối |
| TH04 | Thang U có chiếu nghỉ, có khe giữa | Hai vế, khe giếng, ô nghỉ, cốt | Không tự chia bề rộng hai vế bằng nhau |
| TH05 | Thang U hai vế sát nhau | Hai vế và đường tiếp giáp, trụ/lan can | Cạnh tiếp giáp phân biệt với cạnh lộ |
| TH06 | Thang ba vế vòng quanh ô giếng | Ba vế, hai ô chuyển, hai cốt trung gian | Tính theo từng đoạn; gắn nhãn vế 1–3 |
| TH07 | Thang Z đổi hướng qua hai chiếu nghỉ | Ba vế, góc quay và vị trí từng chiếu nghỉ | Cho lệch tim, lệch bề rộng |
| TH08 | Thang chuyển góc bằng hai bậc quạt | Điểm chia, góc chuyển, đường đi do thợ xác nhận | Nhập từng bậc; không đồng nhất với chiếu nghỉ phẳng |
| TH09 | Thang chuyển góc bằng ba bậc quạt | Các cạnh/đường chéo, góc, cốt từng mặt | Dựng từng viên; xem chiều rộng tại đường đi |
| TH10 | Thang chuyển góc nhiều bậc quạt | Số bậc, điểm chia, biên trong/ngoài | Chia theo thông số hoặc nhập từng bậc |
| TH11 | Thang chữ U dùng bậc quạt ở đoạn quay | Hai vế và vùng quay 180°, hình đo từng bậc | Ghép phần thẳng với phần quạt có kiểm tra điểm nối |
| TH12 | Thang cong đều theo tâm | Tâm, bán kính biên trong/ngoài, góc, cốt | Mỗi bậc có hình cung và phôi bao riêng |
| TH13 | Thang xoắn quanh trụ/giếng | Tâm, đường kính trong/ngoài, góc quay, cốt | Chỉ mô hình bậc đá; không thiết kế kết cấu trụ |
| TH14 | Thang cong không đồng tâm | Mốc xương cá/đa giác từng bậc, cao độ | Không ép đường cong thực thành đường tròn |
| TH15 | Thang có bậc đầu xòe/quạt rộng | Các bậc đầu, độ xòe mỗi bên và vế tiếp | Khóa phần thang còn lại khi sửa bậc đầu |
| TH16 | Thang có bậc đầu bo một/hai đầu | Biên từng bậc, bán kính bo hoặc dưỡng | Chọn bên bo, đoạn thẳng giữ nguyên |
| TH17 | Thang rộng biến thiên theo chiều đi | Rộng từng vị trí, cạnh tường và đường chéo | Hai mép độc lập, không kéo đều cả vế |
| TH18 | Thang hiện trạng méo/không đều | Số đo riêng từng mặt/cổ và mốc cao độ | Từng viên có mã, so sánh thô/hoàn thiện |

Các trạng thái áp một tường, kẹp hai tường, hai bên lộ, có/không len và bên lan can là tùy chọn dùng chung, không nhân thành các thuật toán mới.

### B. Chiếu nghỉ, mâm xéo và bố cục nhân — 12 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| CN01 | Chiếu nghỉ chữ nhật nguyên tấm | L/W, đường chéo, cạnh lộ | Khổ phôi, đường ghép nếu vượt khổ |
| CN02 | Chiếu nghỉ chữ nhật có nhân/viền | L/W, viền bốn phía | Viền đều hoặc độc lập từng phía |
| CN03 | Chiếu nghỉ hai lớp viền | Viền ngoài, viền trong, khe/ron | Khóa từng lớp, kiểm tra phần nhân còn lại |
| CN04 | Nhân giữa chia ô/ghép màu | Ô nhân, sơ đồ ô và số lượng | Đồng đều hoặc kích thước ô riêng |
| CN05 | Nhân có hoa văn trung tâm | Vùng trống, khoảng lùi, hướng hoa văn | Sao 3/4/5/6/8 hoặc mẫu ghép riêng |
| CN06 | Chiếu nghỉ góc L | Cạnh bao và góc lõm | Tách nhánh; chỉ rõ góc trong |
| CN07 | Chiếu nghỉ có trụ hoặc ô giếng khuyết | Biên ngoài, biên khuyết, khoảng cách tới mốc | Tránh trụ; không tự bù che khoảng khuyết |
| CN08 | Chiếu nghỉ hình thang/lệch ke | Bốn cạnh và đường chéo/điểm đo | Dựng theo hiện trạng, viền tùy từng cạnh |
| CN09 | Mâm xéo hai bậc | Biên ô, đường chia, cốt hai mặt | Nhân/viền chia đúng bậc, cộng bù từng cạnh |
| CN10 | Mâm xéo ba bậc | Biên ô, hai đường chia, cốt từng mặt | Cho chỉnh điểm chia thay vì luôn cố định góc |
| CN11 | Ô nghỉ ghép nhiều tấm theo đường nối | Biên ô, vị trí nối, khổ đá/vân | Dịch đường nối bằng thao tác xác nhận |
| CN12 | Chiếu nghỉ có mép cong | Đoạn thẳng, cung/dưỡng, cạnh đón thang | Giữ cạnh tường và tính riêng mép cong |

### C. Tam cấp, cấp cong và cấp lượn — 18 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| TC01 | Cấp thẳng chữ I | Bề ngang, tổng chạy, từng cốt | Số cấp do thợ nhập; không mặc định luôn ba |
| TC02 | Cấp chữ L hồi trái | Mặt trước, hồi trái, góc | Ghép góc theo góc thực |
| TC03 | Cấp chữ L hồi phải | Mặt trước, hồi phải, góc | Đối xứng mẫu nhưng giữ số đo riêng |
| TC04 | Cấp chữ U ôm hai hồi | Mặt trước, hai hồi, hai góc | Hồi trái/phải có thể khác dài |
| TC05 | Cấp xòe hai bên đối xứng | Bề ngang đầu/cuối, chiều chạy | Gợi ý đối xứng, cho mở khóa từng bên |
| TC06 | Cấp xòe một bên | Mép cố định, mép xòe | Giữ nguyên cạnh áp tường |
| TC07 | Cấp xòe hai bên không đều | Độ xòe trái/phải từng cấp | Không kéo hình thành đối xứng |
| TC08 | Cấp bán nguyệt đồng tâm | O/R, số cấp, góc, đường chia múi | Chia múi và tính khổ bao theo cung thật |
| TC09 | Cấp cánh cung dưới nửa vòng | Dây cung/vồng hoặc O/R/góc | Dựng cung có nghiệm, chia ron tùy chỉnh |
| TC10 | Cấp ôm vòng lớn hơn nửa vòng | O/R, góc thực, vị trí tiếp giáp | Phân múi và đánh dấu hướng lắp |
| TC11 | Cấp elip | Hai trục, hướng trục, biên từng cấp | Chọn elip riêng từng cấp hoặc đường cách đều; không coi hai cách là một |
| TC12 | Cấp thẳng giữa, bo hai đầu | Đoạn thẳng, hai bán kính và điểm nối | Hai đầu độc lập, kiểm tra tiếp tuyến |
| TC13 | Cấp thẳng giữa, bo một đầu | Phía bo, đoạn thẳng, bán kính | Đầu còn lại vuông/xéo/áp tường |
| TC14 | Cấp góc vát nhiều đoạn | Các đỉnh/góc, cốt và chiều sâu | Tính góc ghép thật, không ép 45° |
| TC15 | Cấp lượn chữ S | Chuỗi điểm/dưỡng, hướng lõm/lồi | Kiểm tra tự cắt và đoạn đổi độ cong |
| TC16 | Cấp lượn tự do theo sân | Dây chuẩn và các offset có vị trí | Giữ điểm đo gốc; chỉnh đường cong có xác nhận |
| TC17 | Cấp ôm chân cột hoặc vật cản | Biên bậc, vị trí/hình vật cản, khe | Biên khuyết độc lập với biên ngoài |
| TC18 | Cấp cải tạo không đều | Biên/cốt từng cấp và chênh nền sân | Lập số đo từng viên, không mặc định bậc đều |

### D. Cột không tròn — 12 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| CO01 | Cột vuông đứng độc lập | Bốn mặt, ba cao độ đo, cốt chân/đỉnh | Ốp bốn mặt; ghép góc và hướng vân |
| CO02 | Cột chữ nhật độc lập | Rộng/sâu tại chân/giữa/đỉnh | Hai cặp mặt khác khổ |
| CO03 | Cột áp tường, lộ ba mặt | Mặt trước, hai hồi, đường áp tường | Chỉ/phào có hồi hoặc dừng tại tường |
| CO04 | Cột góc, lộ hai mặt | Hai mặt lộ, góc giao, cốt | Hai mặt khuất không tự sinh phôi |
| CO05 | Trụ trang trí chỉ lộ một mặt | Mặt trước, hai cạnh tiếp giáp | Có/không nẹp hồi nhỏ |
| CO06 | Cột vuông vát bốn góc | Cạnh chính, độ vát, góc vát | Dựng tám mặt có kích thước thực |
| CO07 | Cột bát giác đều | Bề ngang đối diện hoặc cạnh, hướng | Ghép các mặt phẳng theo góc của đa giác |
| CO08 | Cột đa giác không đều | Tọa độ/cạnh/góc từng mặt | Phôi từng mặt khác nhau |
| CO09 | Cột vuông/chữ nhật thu nhỏ lên trên | Kích thước chân/đỉnh, chiều cao, trục | Mặt hình thang; không tự nắn thẳng hiện trạng |
| CO10 | Cột liền trụ cổng/vách | Khối trụ, vách, nắp, vị trí tiếp giáp | Hồi chỉ, mặt khuất, mép nắp |
| CO11 | Cột chia đai ngang/ốp từng đốt | Cao độ đai, chiều cao mỗi đốt | Chọn cùng/khác màu, đường nối theo đai |
| CO12 | Cột hiện trạng lệch/vặn | Mặt cắt tại nhiều cao độ, mốc mặt hoàn thiện | Hiển thị thô/hoàn thiện riêng, không tự biến thành cột vuông |

### E. Chân cột và cụm đế — 16 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| CC01 | Chân phẳng cùng mặt thân | Tiết diện thân tại chân, cao chân | Không giật ra ngoài; tùy đường nối |
| CC02 | Đế hộp nhô một tầng | Rộng/sâu thân, cao đế, nhô từng phía | Nhô đối xứng hoặc riêng bốn phía |
| CC03 | Đế hai tầng giật | Cao và nhô mỗi tầng | Giữ thứ tự tầng khi thay tiết diện |
| CC04 | Đế ba tầng giật | Ba cao tầng, ba mức nhô | Khóa riêng từng tầng hoặc phân bổ phần còn lại |
| CC05 | Đế nhiều tầng do thợ thêm | Danh sách lớp từ dưới lên | Thêm/bớt/đổi thứ tự, không giới hạn số tầng giả tạo |
| CC06 | Đế chuyển vát từ thân xuống chân | Kích thước trên/dưới, chiều cao đoạn vát | Tính mặt nghiêng theo chênh kích thước |
| CC07 | Đế hộp có chỉ phẳng trên | Khối đế và tiết diện chỉ | Đổi chỉ không làm đổi thân cột |
| CC08 | Đế hộp có chỉ phẳng trên/dưới | Hai bộ chỉ, khoảng thân giữa | Có liên kết cùng mẫu hoặc chỉnh độc lập |
| CC09 | Đế có chỉ bo lồi trên | Hộp đế, R bo và độ nhô/cao | Kiểm tra tiết diện chứa được cung bo |
| CC10 | Đế có chỉ lõm chuyển thân | Đường chuyển, R lõm, giới hạn tiết diện | Hình lõm không được ăn vượt vật liệu |
| CC11 | Đế chỉ S ghép nhiều lớp | Danh sách đoạn thẳng/cung, mốc nối | Liên tục mặt cắt, có phương án chia viên |
| CC12 | Đế vuông vát góc | Thân, đế, kích thước vát từng tầng | Chỉ chạy qua mặt vát đúng góc |
| CC13 | Đế bát giác cho cột nhiều mặt | Đa giác chân, các tầng nhô/cao | Ghép cạnh theo tiết diện đa giác |
| CC14 | Đế áp tường chỉ chạy ba mặt | Mặt lộ, mặt dừng, khoảng hở tường | Chỉ hồi về tường hoặc bịt đầu theo lựa chọn |
| CC15 | Đế góc chỉ chạy hai mặt | Hai mặt lộ, góc và hướng chạy chỉ | Không sinh đoạn chỉ ở mặt khuất |
| CC16 | Đế theo nền dốc/giật cốt | Cao độ nền quanh chân, mốc đỉnh đế | Giữ đỉnh hoặc theo nền do thợ chọn; mỗi mặt có số riêng |

### F. Chỉ ghép và tiết diện cạnh — 18 mẫu thành phần

Các tên có thể khác giữa vùng/xưởng; cần cho thợ đặt tên quen dùng và gắn ảnh/mặt cắt. “Chỉ” ở đây bao gồm thanh ghép trang trí và tiết diện cạnh theo lựa chọn, không mặc định tất cả đều là đá nguyên khối.

| Mã | Mặt cắt hoặc bộ chỉ | Số cần nhập | Cách ghép/tùy chọn |
|---|---|---|---|
| CH01 | Thanh chỉ phẳng chữ nhật | Rộng, cao, dày, độ nhô | Ghép ngang/dọc, nối thẳng, hồi đầu |
| CH02 | Chỉ giật một bậc | Hai cao độ, một độ nhô | Một viên hoặc hai thanh ghép |
| CH03 | Chỉ giật hai bậc | Cao/nhô từng bậc | Tách lớp, phối màu tùy chọn |
| CH04 | Chỉ giật ba bậc | Ba cặp cao/nhô | Khóa từng lớp, xem mặt cắt tổng |
| CH05 | Chỉ vát một mép | Độ vát hoặc góc và tiết diện | Mặt trên/dưới, trái/phải |
| CH06 | Chỉ vát hai mép | Hai độ vát và sống giữa | Cho mép vát khác nhau |
| CH07 | Chỉ bo lồi một phần tư cung | R bo, phần phẳng còn lại | Hướng bo và điểm bắt đầu |
| CH08 | Chỉ bo lồi nửa cung | R bo và chiều cao tiết diện | Kiểm tra đường kính với phôi |
| CH09 | Chỉ lõm một phần tư cung | R lõm, phần thịt còn lại | Hướng lõm trên/dưới |
| CH10 | Chỉ chữ S lồi–lõm | Hai R, điểm nối và kích thước bao | Liên tục tiếp tuyến nếu chọn dạng trơn |
| CH11 | Chỉ chữ S lõm–lồi | Hai R, điểm nối và kích thước bao | Đảo tiết diện có kiểm tra hướng lắp |
| CH12 | Chỉ hạt tròn ghép trên nền phẳng | R hạt, vị trí, nền đỡ | Một/dãy hạt; là tiết diện chỉ, không phải cột tròn |
| CH13 | Chỉ có rãnh chữ V | Góc/rộng/sâu rãnh, vị trí | Số rãnh và khoảng cách |
| CH14 | Chỉ có rãnh chữ U | R/rộng/sâu rãnh, vị trí | Kiểm tra phần đá còn lại |
| CH15 | Chỉ đôi có khe âm giữa | Hai thanh, khe và khoảng lùi | Vật liệu từng thanh, kết thúc khe |
| CH16 | Mép ghép mòi tạo bản dày | Mặt trên, yếm, độ dày thật, góc ghép | Tách rõ kích thước nhìn thấy và phôi |
| CH17 | Bộ chỉ nhiều lớp phối màu | Danh sách lớp, màu, tiết diện, cao/nhô | Liên kết hoặc chỉnh từng lớp |
| CH18 | Tiết diện tự dựng theo dưỡng | Điểm/đoạn/cung trên mặt cắt đo thật | Không tự suy từ ảnh không có tỷ lệ; lưu thành mẫu cá nhân |

### G. Bếp và mặt bàn — 14 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| BE01 | Bếp thẳng chữ I | Chiều dài, sâu theo vị trí, tường | Len, cạnh trước, hồi đầu |
| BE02 | Bếp L góc vuông | Hai cánh và chiều sâu, góc | Kiểu nối góc, cánh chồng/cánh ghép |
| BE03 | Bếp L lệch góc | Hai cánh, đường chéo/góc thực, tường | Không ép góc về 90° |
| BE04 | Bếp chữ U | Ba cánh, hai góc, khoảng thông giữa | Tránh chồng hình ở góc trong |
| BE05 | Bếp chữ G/bán đảo gắn cánh | Các nhánh, phần hở, cốt | Phân biệt cạnh áp tường và cạnh lộ |
| BE06 | Bếp hai dãy song song | Hai mặt độc lập, cốt và khoảng cách | Không cộng thành một mặt liền |
| BE07 | Đảo bếp chữ nhật | L/W, cốt, mép nhô mỗi phía | Cạnh gia công và vị trí phần đỡ |
| BE08 | Đảo bếp bo góc/bo đầu | Biên ngoài, R bo, vị trí nối | Giữ phần thẳng; kiểm tra lỗ khoét với vùng bo |
| BE09 | Đảo bếp có yếm đá xuống một/hai đầu | Mặt, tấm đứng, góc, chân nền | Ghép vân, mòi và phôi từng tấm |
| BE10 | Quầy/bếp hai cao độ | Hai mặt, cốt, đường chuyển | Không suy chiều cao từ ảnh |
| BE11 | Bếp theo tường cong/biên tự do | Điểm đo tường, cạnh trước, sâu từng điểm | Giữ kích thước thiết bị và vùng lắp |
| BE12 | Bếp bị khuyết do cột/hộp kỹ thuật | Biên ngoài, biên khuyết, tọa độ | Đường nối và khoảng cách tới lỗ khoét |
| BE13 | Mặt lavabo một/hai chậu | Biên bàn, mẫu lỗ, tọa độ vòi/chậu | Chọn chậu âm/dương theo thiết bị thực |
| BE14 | Lavabo ghép đá có đáy dốc | Lòng chậu, tấm đáy/thành, vị trí thoát | Kiểm tra cấu tạo ghép; không xem chỉ có tấm đáy là đủ |

Mọi mặt bếp có thể chọn số lượng chậu/bếp/lỗ vòi, đường nối, len, yếm và kiểu cạnh. Các lỗ bám tọa độ thiết bị đã xác nhận, không tự co theo tỷ lệ khi đổi chiều dài bàn.

### H. Mặt tiền, cửa và các mảng ốp — 12 cấu hình

| Mã | Mẫu/bối cảnh | Đo hoặc khai báo đặc trưng | Thích ứng và tùy chọn |
|---|---|---|---|
| MT01 | Mảng phẳng nguyên ô | Biên, cốt và mặt phẳng hoàn thiện | Chia tấm, ron, hướng vân |
| MT02 | Mảng phẳng chia lưới | Biên ô, hàng/cột hoặc khổ tấm | Tấm biên, căn giữa, khóa ron |
| MT03 | Chân tường mặt tiền | Tuyến tường, chiều cao, cốt nền | Đỉnh ngang hoặc theo nền có xác nhận |
| MT04 | Góc nhà ốp hai mặt | Hai mặt, góc, cao độ | Mòi/ghép chồng/nẹp theo lựa chọn |
| MT05 | Khung cửa chữ nhật | Lòng cửa, phủ bì, hồi và ngưỡng | Chỉ đầu/hông, kiểu nối góc |
| MT06 | Khung cửa có vòm cung tròn | Hai chân, điểm bắt đầu cung, R hoặc dây/vồng | Chia múi vòm, đánh số lắp |
| MT07 | Khung cửa vòm không tròn | Dưỡng hoặc điểm đường cong | Không tự thay bằng cung tròn |
| MT08 | Bậu cửa và hồi cửa | Lòng/hồi, chiều sâu, mép nhô | Dốc và rãnh thoát nước theo cấu tạo xác nhận |
| MT09 | Dải chỉ/đai ngang mặt tiền | Tuyến, cao độ, tiết diện chỉ | Nối qua góc, đầu dừng, chia đoạn |
| MT10 | Mảng nổi/khung viền quanh ô | Khối nền, mức nổi/lùi, biên ô | Ghép phẳng/mòi, phần hồi |
| MT11 | Trụ cổng vuông và nắp trụ | Tiết diện, cao, nắp/đế, vị trí bản lề | Liên kết mẫu cột và chân cột; không có trụ tròn |
| MT12 | Mảng quanh nhiều cửa/vật cản | Biên tường và các ô rỗng, cốt | Chia tấm tránh vùng khuyết, xem thứ tự lắp |

## 5. Mười lớp bối cảnh dùng chung

Một mẫu hình có thể xuất hiện trong nhiều bối cảnh. Nên dùng các lớp sau để mở rộng khả năng ráp mà không sao chép mẫu vô hạn:

1. **Mặt tiếp giáp:** từng cạnh áp tường, lộ ngoài, nối đá, đón bậc, sát tủ, sát cửa, sát trụ hoặc chưa xác định.
2. **Hình học hiện trạng:** vuông, lệch góc, không đối xứng, cong đều, cong theo dưỡng; lưu số đo gốc và chéo kiểm tra.
3. **Cao độ:** nền/sàn thô, nền/sàn hoàn thiện, mốc laser, đá/vữa theo vị trí; nêu rõ số nào đã đo.
4. **Hướng:** trái/phải, trước/sau, chiều đi, chiều vân, mặt bóng, hướng nhìn; xoay mẫu không đổi nhãn hiện trường ngầm.
5. **Vật cản:** trụ, cửa, hộp kỹ thuật, ống, khe giếng, lan can; có tọa độ và trạng thái đã xác nhận.
6. **Vật liệu:** mã đá/lô, độ dày thực, kích thước tấm, vùng lỗi, lựa chọn chiều vân; mỗi nhóm phôi có mã vật liệu.
7. **Gia công cạnh:** thẳng, bóng, vát, bo, mòi, rãnh, ghép chỉ, mép khuất; gán theo từng cạnh chứ không chỉ theo tấm.
8. **Mạch ghép và lắp:** vị trí nối, ron, bù cắt, gối/lơi, khe theo cấu tạo; số do thợ xác nhận, không tự ép về mặc định.
9. **Môi trường sử dụng:** trong/ngoài nhà, vùng ướt, nền dốc; nêu các dữ liệu cấu tạo cần có, không tự thiết kế kết cấu/neo từ hình trang trí.
10. **Khả năng gia công/vận chuyển:** khổ đá, khổ máy, đường vận chuyển, cữ/dưỡng và thao tác xưởng. Gợi ý chia tấm nhưng không tự chốt đường nối.

## 6. Bộ ghép chân cột/chỉ từ đơn giản đến phức tạp

### 6.1. Cấu trúc ghép

Thân cột + hình bao chân + danh sách tầng đế + danh sách tiết diện chỉ + phạm vi chạy chỉ + phương án ghép góc.

Mỗi tầng/lớp có: tên, cao, nhô trước/sau/trái/phải so với thân, tiết diện, độ dày đá, vật liệu, cạnh gia công, kiểu nối, khóa kích thước và quan hệ với lớp liền kề. Số lớp do người dùng thêm/bớt.

### 6.2. Bốn mức mẫu đề xuất

- **Cơ bản:** đế hộp + chỉ phẳng một vòng.
- **Giật tầng:** đế hai/ba tầng + chỉ trên, dưới tùy chọn.
- **Phối tiết diện:** tầng hộp + vát + bo/lõm + khe âm.
- **Theo dưỡng xưởng:** nhiều lớp, tiết diện riêng, mặt trước khác mặt hông, mặt khuất có đầu dừng/hồi.

Các mức là cách tìm mẫu, không phải bắt buộc kỹ thuật hay đánh giá giá trị thẩm mỹ.

### 6.3. Ví dụ thích ứng

Thân cột rộng 40, sâu 50 cm. Đế nhô trái/phải 6 cm, trước/sau 4 cm thì phủ bì đế là 52 × 58 cm. Đổi thân thành 45 × 55 cm, giữ độ nhô thì đế thành 57 × 63 cm. Tiết diện chỉ đang khóa cao 3 cm vẫn là 3 cm.

Nếu chọn giữ tỷ lệ nhô, app phải ghi rõ tỷ lệ tính theo chiều nào; không mặc định phần trước cũng tính theo bề rộng thân. Nếu tổng chiều cao đã khóa và các lớp cũng khóa hết, khi không khớp phải báo xung đột, không âm thầm ép một lớp.

Chỉ bo tròn ở mặt cắt không biến hình bao cột thành cột tròn. Với góc không vuông, không mặc định mọi thanh đều cắt mòi 45°; dựng giao tuyến theo góc thật.

## 7. Quy tắc thay đổi số đo

Mỗi thông số thuộc một trong bốn trạng thái:

| Trạng thái | Khi đổi kích thước nơi ráp |
|---|---|
| Đo thực tế/đã khóa | Giữ nguyên; nếu xung đột thì báo |
| Theo tỷ lệ đã chọn | Tính lại từ kích thước gốc được chỉ định |
| Theo phần còn lại | Tính từ tổng trừ các phần đã khóa; chỉ khi đủ dữ liệu |
| Gợi ý chưa áp dụng | Cập nhật thẻ gợi ý, chưa ảnh hưởng phiếu cắt |

Mọi lần áp dụng có xem trước thay đổi và hoàn tác. Đổi vật liệu/độ dày phải tính lại các phần phụ thuộc và đánh dấu phiếu cũ đã lỗi thời. Hình 2D, 3D và phôi dùng chung một mô hình kết quả; không tự có công thức/cỡ mặc định khác nhau.

### Những phần không được co giãn cùng mẫu

- Lỗ chậu/bếp bám bản vẽ thiết bị hoặc số đo đã xác nhận.
- Số cổ/mặt cầu thang hiện trạng không đổi vì tỷ lệ vàng.
- Cao độ mốc thi công không đổi vì hình mẫu đẹp hơn.
- Độ dày đá thật không đổi theo kích thước cột.
- Tiết diện chỉ và mức nhô đã khóa không bị phóng đại theo toàn khối.
- Hình cong đo không đều không tự biến thành cung tròn; có thể đề xuất xấp xỉ nhưng phải hiển thị sai lệch và xin xác nhận áp dụng.

## 8. App nhận biết mẫu bằng cách nào?

### 8.1. Nhận biết từ khai báo, không cần AI

Chọn nhóm → trả lời vài câu có hình: mấy vế/mặt/cánh, có góc quay không, cong đều hay theo dưỡng, những cạnh nào lộ, hình chân như thế nào. Bộ lọc đề xuất các mã gần phù hợp. Nhập số đo để kiểm tra khả năng dựng từng mẫu.

Ví dụ: cột chữ nhật, áp một tường, ba mặt lộ, chân hai tầng có chỉ → tổ hợp CO03 + CC03 + phạm vi ba mặt + CH do thợ chọn. Đây là tổ hợp mẫu, không cần một mục riêng cho từng kích thước.

### 8.2. Nhận biết từ ảnh có AI

Ảnh hiện trường → đề xuất vài nhóm/mẫu gần giống → vẽ đánh dấu phần nhìn thấy → hỏi phần khuất/chưa rõ → thợ xác nhận → nhập số đo → dựng mẫu. Mỗi thuộc tính phân biệt: nhìn thấy trong ảnh, AI suy đoán, thợ đo, thợ xác nhận.

Danh mục 120 mẫu không tự tạo ra bộ nhận dạng ảnh. Cần thêm chức năng đọc ảnh, bộ ảnh tham chiếu có quyền sử dụng, nhãn đúng nghề, đánh giá trên ảnh công trình và khả năng trả lời “chưa đủ dữ liệu”. Không tự cho phần trăm chắc chắn khi chưa có cơ sở đánh giá.

Nếu không khớp mẫu: chọn mẫu gần nhất để chỉnh biên/tiết diện hoặc tạo mẫu riêng. Không ép hiện trường vào mẫu có sẵn. Ảnh mẫu trang trí và ảnh hiện trạng lưu riêng.

## 9. Một mẫu cần cung cấp gì cho người thợ?

1. Hình tổng thể và tên dễ nhận ra, có tên gọi vùng/xưởng.
2. Bối cảnh lắp và các cạnh liên quan, chưa đo thì ghi rõ.
3. Hình chỉ mốc đo A/B/C…, thứ tự đo, đơn vị và kiểm tra chéo.
4. Các số bắt buộc, số tùy chọn, trường đã khóa và nguồn số đo.
5. Tùy chọn kiểu dáng: chỉ, phào, viền, chân, góc, phối màu, chiều vân.
6. Hình sau khi nhập số, xem bằng/đứng/mặt cắt, 3D khi cần.
7. Cảnh báo khi các số không khớp và cách đo thêm để giải quyết.
8. Phân tấm có mã viên, phôi bao, kích thước hoàn thiện, cạnh gia công và mối ghép.
9. Phiếu đã chốt có phiên bản, người xác nhận và danh sách số đo nguồn.
10. Lưu làm mẫu cá nhân, chỉ lưu quy tắc hình; không mang số đo công trình cũ sang như số đã đo ở nhà mới.

## 10. Cách đưa vào dự án hiện tại

Phần này là đề xuất kiến trúc, chưa viết mã:

- **Danh mục mẫu:** thông tin mẫu, bộ trường đo, nhãn/tên gọi, hình xem trước, bộ tùy chọn được phép.
- **Bộ hình cơ sở:** đa giác, cung, đường cong đo, vế thang, khối cột nhiều mặt, mặt bàn và mảng ốp.
- **Bộ chi tiết dùng chung:** viền, chỉ/phào, mối ghép, lỗ khoét, cạnh gia công, đường nối, phân tấm.
- **Hồ sơ vị trí trong nhà:** ảnh/mốc/cốt, các hạng mục ở cùng vị trí, liên kết tham số do thợ chọn.
- **Bộ thích ứng và kiểm tra:** xử lý khóa/tỷ lệ/phần còn lại; không thay dữ liệu nguồn.
- **Bộ hiển thị:** lấy cùng kết quả hình học để vẽ 2D/3D và thẻ mẫu.
- **Nhận dạng ảnh:** chỉ đề xuất mẫu/thuộc tính, không trực tiếp sinh lệnh cắt.

Mẫu phức tạp cần lưu các cạnh/cung thực, không chỉ kích thước bao chữ nhật. Phôi chữ nhật chỉ là một đầu ra xẻ thô; tách khỏi đường cắt hoàn thiện và đường lấy dấu.

## 11. Phát triển theo cả căn nhà

Không chọn một trong ba nhóm rồi bỏ các nhóm còn lại. Làm theo mức độ hoàn chỉnh dùng chung:

- **Bước 1:** một tuyến công việc xuyên suốt cho nhà mẫu: TH01/TH03, CN02, TC01/TC04, CO02/CO03, CC02/CC03 + CH01/CH05, BE01/BE02, MT02/MT05. Tất cả cùng hồ sơ, cùng lưu/khôi phục, cùng cách chốt phiếu.
- **Bước 2:** mở rộng bậc quạt, cấp cung/bo, cột vát, chân nhiều tầng, chỉ bo/lõm, bếp lệch góc và mảng ốp nhiều ô.
- **Bước 3:** đường cong tự do, nền dốc, tiết diện theo dưỡng, tổ hợp phức tạp; thêm trợ lý ảnh sau khi mô hình số đo đã vững.

Mỗi bước đều bao phủ nhiều vị trí trong cùng căn nhà; mức phức tạp tăng dần. Không hứa toàn bộ 120 cấu hình có thể triển khai chỉ bằng một file toán học.

## 12. Tiêu chí duyệt một mẫu

- Có ca chuẩn, ca không đối xứng và ca không khả thi, được thợ đối chiếu.
- Đổi L/W/H cập nhật đúng phần phụ thuộc; giữ đúng phần đã khóa.
- Giá trị 0 hợp lệ ở trường cho phép không bị thay bằng mặc định; số không hữu hạn/sai đơn vị được báo.
- Chọn chỉ mới không làm thay số đo thân cột hay kích thước thiết bị.
- Hình, số đo, mã viên, đường nối và phiếu phôi thống nhất sau lưu/mở lại.
- Mặt khuất không tự sinh phôi; chưa rõ vị trí phải hỏi/đánh dấu thiếu.
- Góc khác 90° không dùng mối ghép 45° một cách máy móc.
- Chưa đủ số đo thì vẫn xem được mẫu minh họa, nhưng không gắn nhãn phiếu thi công đã xác nhận.

## 13. Tham khảo và giới hạn

Danh mục 120 cấu hình và quy trình trên là đề xuất thiết kế riêng cho ứng dụng, không phải danh mục tiêu chuẩn của một tổ chức. Tên chỉ/phào cần đối chiếu ảnh/dưỡng thật của xưởng vì cách gọi có thể khác nhau.

Natural Stone Institute có tài liệu về bề mặt ngang/dọc, mặt bàn, bậc thang và các chi tiết lắp đặt; dùng làm nguồn kiểm tra nội dung cẩm nang và yêu cầu bản vẽ, không thay thế số đo và cấu tạo công trình cụ thể: [thư viện DSDM](https://pubs.naturalstoneinstitute.org/resources/library/?cat1=2&event=getAdvancedSearch&gosearch=1&mode=advancedSearch), [giới thiệu cập nhật các phần lắp đặt ngang/dọc](https://www.naturalstoneinstitute.org/about/press-releases/2022-press-releases/updated-dimension-stone-design-manual-available-now/).

Mẫu trang trí không tự xác định khả năng chịu lực, neo, kết cấu treo hoặc quy cách thiết bị. Các dữ liệu đó cần được khai báo từ cấu tạo đã xác nhận trước khi lập phiếu liên quan.
