import type { ContextTemplate, ContextGroup } from './types';
import { supportedTemplateIds } from './fields';
const rows = [
  {
    "id": "TH01",
    "group": "TH",
    "name": "Thang thẳng một vế",
    "measurementGuidance": "Hai cốt đầu/cuối, chiều chạy, số cổ và mặt độc lập",
    "adaptation": "Chia từng bậc, lơi/gối, cổ riêng, len tường"
  },
  {
    "id": "TH02",
    "group": "TH",
    "name": "Thang thẳng hai vế có chiếu nghỉ giữa",
    "measurementGuidance": "Hai chiều chạy, cốt chiếu nghỉ, kích thước ô nghỉ",
    "adaptation": "Tính riêng từng đoạn giữa mốc cốt"
  },
  {
    "id": "TH03",
    "group": "TH",
    "name": "Thang L có chiếu nghỉ",
    "measurementGuidance": "Góc quay, hai vế, ô nghỉ",
    "adaptation": "Quay trái/phải; viền và vị trí đường nối"
  },
  {
    "id": "TH04",
    "group": "TH",
    "name": "Thang U có chiếu nghỉ, có khe giữa",
    "measurementGuidance": "Hai vế, khe giếng, ô nghỉ, cốt",
    "adaptation": "Không tự chia bề rộng hai vế bằng nhau"
  },
  {
    "id": "TH05",
    "group": "TH",
    "name": "Thang U hai vế sát nhau",
    "measurementGuidance": "Hai vế và đường tiếp giáp, trụ/lan can",
    "adaptation": "Cạnh tiếp giáp phân biệt với cạnh lộ"
  },
  {
    "id": "TH06",
    "group": "TH",
    "name": "Thang ba vế vòng quanh ô giếng",
    "measurementGuidance": "Ba vế, hai ô chuyển, hai cốt trung gian",
    "adaptation": "Tính theo từng đoạn; gắn nhãn vế 1–3"
  },
  {
    "id": "TH07",
    "group": "TH",
    "name": "Thang Z đổi hướng qua hai chiếu nghỉ",
    "measurementGuidance": "Ba vế, góc quay và vị trí từng chiếu nghỉ",
    "adaptation": "Cho lệch tim, lệch bề rộng"
  },
  {
    "id": "TH08",
    "group": "TH",
    "name": "Thang chuyển góc bằng hai bậc quạt",
    "measurementGuidance": "Điểm chia, góc chuyển, đường đi do thợ xác nhận",
    "adaptation": "Nhập từng bậc; không đồng nhất với chiếu nghỉ phẳng"
  },
  {
    "id": "TH09",
    "group": "TH",
    "name": "Thang chuyển góc bằng ba bậc quạt",
    "measurementGuidance": "Các cạnh/đường chéo, góc, cốt từng mặt",
    "adaptation": "Dựng từng viên; xem chiều rộng tại đường đi"
  },
  {
    "id": "TH10",
    "group": "TH",
    "name": "Thang chuyển góc nhiều bậc quạt",
    "measurementGuidance": "Số bậc, điểm chia, biên trong/ngoài",
    "adaptation": "Chia theo thông số hoặc nhập từng bậc"
  },
  {
    "id": "TH11",
    "group": "TH",
    "name": "Thang chữ U dùng bậc quạt ở đoạn quay",
    "measurementGuidance": "Hai vế và vùng quay 180°, hình đo từng bậc",
    "adaptation": "Ghép phần thẳng với phần quạt có kiểm tra điểm nối"
  },
  {
    "id": "TH12",
    "group": "TH",
    "name": "Thang cong đều theo tâm",
    "measurementGuidance": "Tâm, bán kính biên trong/ngoài, góc, cốt",
    "adaptation": "Mỗi bậc có hình cung và phôi bao riêng"
  },
  {
    "id": "TH13",
    "group": "TH",
    "name": "Thang xoắn quanh trụ/giếng",
    "measurementGuidance": "Tâm, đường kính trong/ngoài, góc quay, cốt",
    "adaptation": "Chỉ mô hình bậc đá; không thiết kế kết cấu trụ"
  },
  {
    "id": "TH14",
    "group": "TH",
    "name": "Thang cong không đồng tâm",
    "measurementGuidance": "Mốc xương cá/đa giác từng bậc, cao độ",
    "adaptation": "Không ép đường cong thực thành đường tròn"
  },
  {
    "id": "TH15",
    "group": "TH",
    "name": "Thang có bậc đầu xòe/quạt rộng",
    "measurementGuidance": "Các bậc đầu, độ xòe mỗi bên và vế tiếp",
    "adaptation": "Khóa phần thang còn lại khi sửa bậc đầu"
  },
  {
    "id": "TH16",
    "group": "TH",
    "name": "Thang có bậc đầu bo một/hai đầu",
    "measurementGuidance": "Biên từng bậc, bán kính bo hoặc dưỡng",
    "adaptation": "Chọn bên bo, đoạn thẳng giữ nguyên"
  },
  {
    "id": "TH17",
    "group": "TH",
    "name": "Thang rộng biến thiên theo chiều đi",
    "measurementGuidance": "Rộng từng vị trí, cạnh tường và đường chéo",
    "adaptation": "Hai mép độc lập, không kéo đều cả vế"
  },
  {
    "id": "TH18",
    "group": "TH",
    "name": "Thang hiện trạng méo/không đều",
    "measurementGuidance": "Số đo riêng từng mặt/cổ và mốc cao độ",
    "adaptation": "Từng viên có mã, so sánh thô/hoàn thiện"
  },
  {
    "id": "CN01",
    "group": "CN",
    "name": "Chiếu nghỉ chữ nhật nguyên tấm",
    "measurementGuidance": "L/W, đường chéo, cạnh lộ",
    "adaptation": "Khổ phôi, đường ghép nếu vượt khổ"
  },
  {
    "id": "CN02",
    "group": "CN",
    "name": "Chiếu nghỉ chữ nhật có nhân/viền",
    "measurementGuidance": "L/W, viền bốn phía",
    "adaptation": "Viền đều hoặc độc lập từng phía"
  },
  {
    "id": "CN03",
    "group": "CN",
    "name": "Chiếu nghỉ hai lớp viền",
    "measurementGuidance": "Viền ngoài, viền trong, khe/ron",
    "adaptation": "Khóa từng lớp, kiểm tra phần nhân còn lại"
  },
  {
    "id": "CN04",
    "group": "CN",
    "name": "Nhân giữa chia ô/ghép màu",
    "measurementGuidance": "Ô nhân, sơ đồ ô và số lượng",
    "adaptation": "Đồng đều hoặc kích thước ô riêng"
  },
  {
    "id": "CN05",
    "group": "CN",
    "name": "Nhân có hoa văn trung tâm",
    "measurementGuidance": "Vùng trống, khoảng lùi, hướng hoa văn",
    "adaptation": "Sao 3/4/5/6/8 hoặc mẫu ghép riêng"
  },
  {
    "id": "CN06",
    "group": "CN",
    "name": "Chiếu nghỉ góc L",
    "measurementGuidance": "Cạnh bao và góc lõm",
    "adaptation": "Tách nhánh; chỉ rõ góc trong"
  },
  {
    "id": "CN07",
    "group": "CN",
    "name": "Chiếu nghỉ có trụ hoặc ô giếng khuyết",
    "measurementGuidance": "Biên ngoài, biên khuyết, khoảng cách tới mốc",
    "adaptation": "Tránh trụ; không tự bù che khoảng khuyết"
  },
  {
    "id": "CN08",
    "group": "CN",
    "name": "Chiếu nghỉ hình thang/lệch ke",
    "measurementGuidance": "Bốn cạnh và đường chéo/điểm đo",
    "adaptation": "Dựng theo hiện trạng, viền tùy từng cạnh"
  },
  {
    "id": "CN09",
    "group": "CN",
    "name": "Mâm xéo hai bậc",
    "measurementGuidance": "Biên ô, đường chia, cốt hai mặt",
    "adaptation": "Nhân/viền chia đúng bậc, cộng bù từng cạnh"
  },
  {
    "id": "CN10",
    "group": "CN",
    "name": "Mâm xéo ba bậc",
    "measurementGuidance": "Biên ô, hai đường chia, cốt từng mặt",
    "adaptation": "Cho chỉnh điểm chia thay vì luôn cố định góc"
  },
  {
    "id": "CN11",
    "group": "CN",
    "name": "Ô nghỉ ghép nhiều tấm theo đường nối",
    "measurementGuidance": "Biên ô, vị trí nối, khổ đá/vân",
    "adaptation": "Dịch đường nối bằng thao tác xác nhận"
  },
  {
    "id": "CN12",
    "group": "CN",
    "name": "Chiếu nghỉ có mép cong",
    "measurementGuidance": "Đoạn thẳng, cung/dưỡng, cạnh đón thang",
    "adaptation": "Giữ cạnh tường và tính riêng mép cong"
  },
  {
    "id": "TC01",
    "group": "TC",
    "name": "Cấp thẳng chữ I",
    "measurementGuidance": "Bề ngang, tổng chạy, từng cốt",
    "adaptation": "Số cấp do thợ nhập; không mặc định luôn ba"
  },
  {
    "id": "TC02",
    "group": "TC",
    "name": "Cấp chữ L hồi trái",
    "measurementGuidance": "Mặt trước, hồi trái, góc",
    "adaptation": "Ghép góc theo góc thực"
  },
  {
    "id": "TC03",
    "group": "TC",
    "name": "Cấp chữ L hồi phải",
    "measurementGuidance": "Mặt trước, hồi phải, góc",
    "adaptation": "Đối xứng mẫu nhưng giữ số đo riêng"
  },
  {
    "id": "TC04",
    "group": "TC",
    "name": "Cấp chữ U ôm hai hồi",
    "measurementGuidance": "Mặt trước, hai hồi, hai góc",
    "adaptation": "Hồi trái/phải có thể khác dài"
  },
  {
    "id": "TC05",
    "group": "TC",
    "name": "Cấp xòe hai bên đối xứng",
    "measurementGuidance": "Bề ngang đầu/cuối, chiều chạy",
    "adaptation": "Gợi ý đối xứng, cho mở khóa từng bên"
  },
  {
    "id": "TC06",
    "group": "TC",
    "name": "Cấp xòe một bên",
    "measurementGuidance": "Mép cố định, mép xòe",
    "adaptation": "Giữ nguyên cạnh áp tường"
  },
  {
    "id": "TC07",
    "group": "TC",
    "name": "Cấp xòe hai bên không đều",
    "measurementGuidance": "Độ xòe trái/phải từng cấp",
    "adaptation": "Không kéo hình thành đối xứng"
  },
  {
    "id": "TC08",
    "group": "TC",
    "name": "Cấp bán nguyệt đồng tâm",
    "measurementGuidance": "O/R, số cấp, góc, đường chia múi",
    "adaptation": "Chia múi và tính khổ bao theo cung thật"
  },
  {
    "id": "TC09",
    "group": "TC",
    "name": "Cấp cánh cung dưới nửa vòng",
    "measurementGuidance": "Dây cung/vồng hoặc O/R/góc",
    "adaptation": "Dựng cung có nghiệm, chia ron tùy chỉnh"
  },
  {
    "id": "TC10",
    "group": "TC",
    "name": "Cấp ôm vòng lớn hơn nửa vòng",
    "measurementGuidance": "O/R, góc thực, vị trí tiếp giáp",
    "adaptation": "Phân múi và đánh dấu hướng lắp"
  },
  {
    "id": "TC11",
    "group": "TC",
    "name": "Cấp elip",
    "measurementGuidance": "Hai trục, hướng trục, biên từng cấp",
    "adaptation": "Chọn elip riêng từng cấp hoặc đường cách đều; không coi hai cách là một"
  },
  {
    "id": "TC12",
    "group": "TC",
    "name": "Cấp thẳng giữa, bo hai đầu",
    "measurementGuidance": "Đoạn thẳng, hai bán kính và điểm nối",
    "adaptation": "Hai đầu độc lập, kiểm tra tiếp tuyến"
  },
  {
    "id": "TC13",
    "group": "TC",
    "name": "Cấp thẳng giữa, bo một đầu",
    "measurementGuidance": "Phía bo, đoạn thẳng, bán kính",
    "adaptation": "Đầu còn lại vuông/xéo/áp tường"
  },
  {
    "id": "TC14",
    "group": "TC",
    "name": "Cấp góc vát nhiều đoạn",
    "measurementGuidance": "Các đỉnh/góc, cốt và chiều sâu",
    "adaptation": "Tính góc ghép thật, không ép 45°"
  },
  {
    "id": "TC15",
    "group": "TC",
    "name": "Cấp lượn chữ S",
    "measurementGuidance": "Chuỗi điểm/dưỡng, hướng lõm/lồi",
    "adaptation": "Kiểm tra tự cắt và đoạn đổi độ cong"
  },
  {
    "id": "TC16",
    "group": "TC",
    "name": "Cấp lượn tự do theo sân",
    "measurementGuidance": "Dây chuẩn và các offset có vị trí",
    "adaptation": "Giữ điểm đo gốc; chỉnh đường cong có xác nhận"
  },
  {
    "id": "TC17",
    "group": "TC",
    "name": "Cấp ôm chân cột hoặc vật cản",
    "measurementGuidance": "Biên bậc, vị trí/hình vật cản, khe",
    "adaptation": "Biên khuyết độc lập với biên ngoài"
  },
  {
    "id": "TC18",
    "group": "TC",
    "name": "Cấp cải tạo không đều",
    "measurementGuidance": "Biên/cốt từng cấp và chênh nền sân",
    "adaptation": "Lập số đo từng viên, không mặc định bậc đều"
  },
  {
    "id": "CO01",
    "group": "CO",
    "name": "Cột vuông đứng độc lập",
    "measurementGuidance": "Bốn mặt, ba cao độ đo, cốt chân/đỉnh",
    "adaptation": "Ốp bốn mặt; ghép góc và hướng vân"
  },
  {
    "id": "CO02",
    "group": "CO",
    "name": "Cột chữ nhật độc lập",
    "measurementGuidance": "Rộng/sâu tại chân/giữa/đỉnh",
    "adaptation": "Hai cặp mặt khác khổ"
  },
  {
    "id": "CO03",
    "group": "CO",
    "name": "Cột áp tường, lộ ba mặt",
    "measurementGuidance": "Mặt trước, hai hồi, đường áp tường",
    "adaptation": "Chỉ/phào có hồi hoặc dừng tại tường"
  },
  {
    "id": "CO04",
    "group": "CO",
    "name": "Cột góc, lộ hai mặt",
    "measurementGuidance": "Hai mặt lộ, góc giao, cốt",
    "adaptation": "Hai mặt khuất không tự sinh phôi"
  },
  {
    "id": "CO05",
    "group": "CO",
    "name": "Trụ trang trí chỉ lộ một mặt",
    "measurementGuidance": "Mặt trước, hai cạnh tiếp giáp",
    "adaptation": "Có/không nẹp hồi nhỏ"
  },
  {
    "id": "CO06",
    "group": "CO",
    "name": "Cột vuông vát bốn góc",
    "measurementGuidance": "Cạnh chính, độ vát, góc vát",
    "adaptation": "Dựng tám mặt có kích thước thực"
  },
  {
    "id": "CO07",
    "group": "CO",
    "name": "Cột bát giác đều",
    "measurementGuidance": "Bề ngang đối diện hoặc cạnh, hướng",
    "adaptation": "Ghép các mặt phẳng theo góc của đa giác"
  },
  {
    "id": "CO08",
    "group": "CO",
    "name": "Cột đa giác không đều",
    "measurementGuidance": "Tọa độ/cạnh/góc từng mặt",
    "adaptation": "Phôi từng mặt khác nhau"
  },
  {
    "id": "CO09",
    "group": "CO",
    "name": "Cột vuông/chữ nhật thu nhỏ lên trên",
    "measurementGuidance": "Kích thước chân/đỉnh, chiều cao, trục",
    "adaptation": "Mặt hình thang; không tự nắn thẳng hiện trạng"
  },
  {
    "id": "CO10",
    "group": "CO",
    "name": "Cột liền trụ cổng/vách",
    "measurementGuidance": "Khối trụ, vách, nắp, vị trí tiếp giáp",
    "adaptation": "Hồi chỉ, mặt khuất, mép nắp"
  },
  {
    "id": "CO11",
    "group": "CO",
    "name": "Cột chia đai ngang/ốp từng đốt",
    "measurementGuidance": "Cao độ đai, chiều cao mỗi đốt",
    "adaptation": "Chọn cùng/khác màu, đường nối theo đai"
  },
  {
    "id": "CO12",
    "group": "CO",
    "name": "Cột hiện trạng lệch/vặn",
    "measurementGuidance": "Mặt cắt tại nhiều cao độ, mốc mặt hoàn thiện",
    "adaptation": "Hiển thị thô/hoàn thiện riêng, không tự biến thành cột vuông"
  },
  {
    "id": "CC01",
    "group": "CC",
    "name": "Chân phẳng cùng mặt thân",
    "measurementGuidance": "Tiết diện thân tại chân, cao chân",
    "adaptation": "Không giật ra ngoài; tùy đường nối"
  },
  {
    "id": "CC02",
    "group": "CC",
    "name": "Đế hộp nhô một tầng",
    "measurementGuidance": "Rộng/sâu thân, cao đế, nhô từng phía",
    "adaptation": "Nhô đối xứng hoặc riêng bốn phía"
  },
  {
    "id": "CC03",
    "group": "CC",
    "name": "Đế hai tầng giật",
    "measurementGuidance": "Cao và nhô mỗi tầng",
    "adaptation": "Giữ thứ tự tầng khi thay tiết diện"
  },
  {
    "id": "CC04",
    "group": "CC",
    "name": "Đế ba tầng giật",
    "measurementGuidance": "Ba cao tầng, ba mức nhô",
    "adaptation": "Khóa riêng từng tầng hoặc phân bổ phần còn lại"
  },
  {
    "id": "CC05",
    "group": "CC",
    "name": "Đế nhiều tầng do thợ thêm",
    "measurementGuidance": "Danh sách lớp từ dưới lên",
    "adaptation": "Thêm/bớt/đổi thứ tự, không giới hạn số tầng giả tạo"
  },
  {
    "id": "CC06",
    "group": "CC",
    "name": "Đế chuyển vát từ thân xuống chân",
    "measurementGuidance": "Kích thước trên/dưới, chiều cao đoạn vát",
    "adaptation": "Tính mặt nghiêng theo chênh kích thước"
  },
  {
    "id": "CC07",
    "group": "CC",
    "name": "Đế hộp có chỉ phẳng trên",
    "measurementGuidance": "Khối đế và tiết diện chỉ",
    "adaptation": "Đổi chỉ không làm đổi thân cột"
  },
  {
    "id": "CC08",
    "group": "CC",
    "name": "Đế hộp có chỉ phẳng trên/dưới",
    "measurementGuidance": "Hai bộ chỉ, khoảng thân giữa",
    "adaptation": "Có liên kết cùng mẫu hoặc chỉnh độc lập"
  },
  {
    "id": "CC09",
    "group": "CC",
    "name": "Đế có chỉ bo lồi trên",
    "measurementGuidance": "Hộp đế, R bo và độ nhô/cao",
    "adaptation": "Kiểm tra tiết diện chứa được cung bo"
  },
  {
    "id": "CC10",
    "group": "CC",
    "name": "Đế có chỉ lõm chuyển thân",
    "measurementGuidance": "Đường chuyển, R lõm, giới hạn tiết diện",
    "adaptation": "Hình lõm không được ăn vượt vật liệu"
  },
  {
    "id": "CC11",
    "group": "CC",
    "name": "Đế chỉ S ghép nhiều lớp",
    "measurementGuidance": "Danh sách đoạn thẳng/cung, mốc nối",
    "adaptation": "Liên tục mặt cắt, có phương án chia viên"
  },
  {
    "id": "CC12",
    "group": "CC",
    "name": "Đế vuông vát góc",
    "measurementGuidance": "Thân, đế, kích thước vát từng tầng",
    "adaptation": "Chỉ chạy qua mặt vát đúng góc"
  },
  {
    "id": "CC13",
    "group": "CC",
    "name": "Đế bát giác cho cột nhiều mặt",
    "measurementGuidance": "Đa giác chân, các tầng nhô/cao",
    "adaptation": "Ghép cạnh theo tiết diện đa giác"
  },
  {
    "id": "CC14",
    "group": "CC",
    "name": "Đế áp tường chỉ chạy ba mặt",
    "measurementGuidance": "Mặt lộ, mặt dừng, khoảng hở tường",
    "adaptation": "Chỉ hồi về tường hoặc bịt đầu theo lựa chọn"
  },
  {
    "id": "CC15",
    "group": "CC",
    "name": "Đế góc chỉ chạy hai mặt",
    "measurementGuidance": "Hai mặt lộ, góc và hướng chạy chỉ",
    "adaptation": "Không sinh đoạn chỉ ở mặt khuất"
  },
  {
    "id": "CC16",
    "group": "CC",
    "name": "Đế theo nền dốc/giật cốt",
    "measurementGuidance": "Cao độ nền quanh chân, mốc đỉnh đế",
    "adaptation": "Giữ đỉnh hoặc theo nền do thợ chọn; mỗi mặt có số riêng"
  },
  {
    "id": "CH01",
    "group": "CH",
    "name": "Thanh chỉ phẳng chữ nhật",
    "measurementGuidance": "Rộng, cao, dày, độ nhô",
    "adaptation": "Ghép ngang/dọc, nối thẳng, hồi đầu"
  },
  {
    "id": "CH02",
    "group": "CH",
    "name": "Chỉ giật một bậc",
    "measurementGuidance": "Hai cao độ, một độ nhô",
    "adaptation": "Một viên hoặc hai thanh ghép"
  },
  {
    "id": "CH03",
    "group": "CH",
    "name": "Chỉ giật hai bậc",
    "measurementGuidance": "Cao/nhô từng bậc",
    "adaptation": "Tách lớp, phối màu tùy chọn"
  },
  {
    "id": "CH04",
    "group": "CH",
    "name": "Chỉ giật ba bậc",
    "measurementGuidance": "Ba cặp cao/nhô",
    "adaptation": "Khóa từng lớp, xem mặt cắt tổng"
  },
  {
    "id": "CH05",
    "group": "CH",
    "name": "Chỉ vát một mép",
    "measurementGuidance": "Độ vát hoặc góc và tiết diện",
    "adaptation": "Mặt trên/dưới, trái/phải"
  },
  {
    "id": "CH06",
    "group": "CH",
    "name": "Chỉ vát hai mép",
    "measurementGuidance": "Hai độ vát và sống giữa",
    "adaptation": "Cho mép vát khác nhau"
  },
  {
    "id": "CH07",
    "group": "CH",
    "name": "Chỉ bo lồi một phần tư cung",
    "measurementGuidance": "R bo, phần phẳng còn lại",
    "adaptation": "Hướng bo và điểm bắt đầu"
  },
  {
    "id": "CH08",
    "group": "CH",
    "name": "Chỉ bo lồi nửa cung",
    "measurementGuidance": "R bo và chiều cao tiết diện",
    "adaptation": "Kiểm tra đường kính với phôi"
  },
  {
    "id": "CH09",
    "group": "CH",
    "name": "Chỉ lõm một phần tư cung",
    "measurementGuidance": "R lõm, phần thịt còn lại",
    "adaptation": "Hướng lõm trên/dưới"
  },
  {
    "id": "CH10",
    "group": "CH",
    "name": "Chỉ chữ S lồi–lõm",
    "measurementGuidance": "Hai R, điểm nối và kích thước bao",
    "adaptation": "Liên tục tiếp tuyến nếu chọn dạng trơn"
  },
  {
    "id": "CH11",
    "group": "CH",
    "name": "Chỉ chữ S lõm–lồi",
    "measurementGuidance": "Hai R, điểm nối và kích thước bao",
    "adaptation": "Đảo tiết diện có kiểm tra hướng lắp"
  },
  {
    "id": "CH12",
    "group": "CH",
    "name": "Chỉ hạt tròn ghép trên nền phẳng",
    "measurementGuidance": "R hạt, vị trí, nền đỡ",
    "adaptation": "Một/dãy hạt; là tiết diện chỉ, không phải cột tròn"
  },
  {
    "id": "CH13",
    "group": "CH",
    "name": "Chỉ có rãnh chữ V",
    "measurementGuidance": "Góc/rộng/sâu rãnh, vị trí",
    "adaptation": "Số rãnh và khoảng cách"
  },
  {
    "id": "CH14",
    "group": "CH",
    "name": "Chỉ có rãnh chữ U",
    "measurementGuidance": "R/rộng/sâu rãnh, vị trí",
    "adaptation": "Kiểm tra phần đá còn lại"
  },
  {
    "id": "CH15",
    "group": "CH",
    "name": "Chỉ đôi có khe âm giữa",
    "measurementGuidance": "Hai thanh, khe và khoảng lùi",
    "adaptation": "Vật liệu từng thanh, kết thúc khe"
  },
  {
    "id": "CH16",
    "group": "CH",
    "name": "Mép ghép mòi tạo bản dày",
    "measurementGuidance": "Mặt trên, yếm, độ dày thật, góc ghép",
    "adaptation": "Tách rõ kích thước nhìn thấy và phôi"
  },
  {
    "id": "CH17",
    "group": "CH",
    "name": "Bộ chỉ nhiều lớp phối màu",
    "measurementGuidance": "Danh sách lớp, màu, tiết diện, cao/nhô",
    "adaptation": "Liên kết hoặc chỉnh từng lớp"
  },
  {
    "id": "CH18",
    "group": "CH",
    "name": "Tiết diện tự dựng theo dưỡng",
    "measurementGuidance": "Điểm/đoạn/cung trên mặt cắt đo thật",
    "adaptation": "Không tự suy từ ảnh không có tỷ lệ; lưu thành mẫu cá nhân"
  },
  {
    "id": "BE01",
    "group": "BE",
    "name": "Bếp thẳng chữ I",
    "measurementGuidance": "Chiều dài, sâu theo vị trí, tường",
    "adaptation": "Len, cạnh trước, hồi đầu"
  },
  {
    "id": "BE02",
    "group": "BE",
    "name": "Bếp L góc vuông",
    "measurementGuidance": "Hai cánh và chiều sâu, góc",
    "adaptation": "Kiểu nối góc, cánh chồng/cánh ghép"
  },
  {
    "id": "BE03",
    "group": "BE",
    "name": "Bếp L lệch góc",
    "measurementGuidance": "Hai cánh, đường chéo/góc thực, tường",
    "adaptation": "Không ép góc về 90°"
  },
  {
    "id": "BE04",
    "group": "BE",
    "name": "Bếp chữ U",
    "measurementGuidance": "Ba cánh, hai góc, khoảng thông giữa",
    "adaptation": "Tránh chồng hình ở góc trong"
  },
  {
    "id": "BE05",
    "group": "BE",
    "name": "Bếp chữ G/bán đảo gắn cánh",
    "measurementGuidance": "Các nhánh, phần hở, cốt",
    "adaptation": "Phân biệt cạnh áp tường và cạnh lộ"
  },
  {
    "id": "BE06",
    "group": "BE",
    "name": "Bếp hai dãy song song",
    "measurementGuidance": "Hai mặt độc lập, cốt và khoảng cách",
    "adaptation": "Không cộng thành một mặt liền"
  },
  {
    "id": "BE07",
    "group": "BE",
    "name": "Đảo bếp chữ nhật",
    "measurementGuidance": "L/W, cốt, mép nhô mỗi phía",
    "adaptation": "Cạnh gia công và vị trí phần đỡ"
  },
  {
    "id": "BE08",
    "group": "BE",
    "name": "Đảo bếp bo góc/bo đầu",
    "measurementGuidance": "Biên ngoài, R bo, vị trí nối",
    "adaptation": "Giữ phần thẳng; kiểm tra lỗ khoét với vùng bo"
  },
  {
    "id": "BE09",
    "group": "BE",
    "name": "Đảo bếp có yếm đá xuống một/hai đầu",
    "measurementGuidance": "Mặt, tấm đứng, góc, chân nền",
    "adaptation": "Ghép vân, mòi và phôi từng tấm"
  },
  {
    "id": "BE10",
    "group": "BE",
    "name": "Quầy/bếp hai cao độ",
    "measurementGuidance": "Hai mặt, cốt, đường chuyển",
    "adaptation": "Không suy chiều cao từ ảnh"
  },
  {
    "id": "BE11",
    "group": "BE",
    "name": "Bếp theo tường cong/biên tự do",
    "measurementGuidance": "Điểm đo tường, cạnh trước, sâu từng điểm",
    "adaptation": "Giữ kích thước thiết bị và vùng lắp"
  },
  {
    "id": "BE12",
    "group": "BE",
    "name": "Bếp bị khuyết do cột/hộp kỹ thuật",
    "measurementGuidance": "Biên ngoài, biên khuyết, tọa độ",
    "adaptation": "Đường nối và khoảng cách tới lỗ khoét"
  },
  {
    "id": "BE13",
    "group": "BE",
    "name": "Mặt lavabo một/hai chậu",
    "measurementGuidance": "Biên bàn, mẫu lỗ, tọa độ vòi/chậu",
    "adaptation": "Chọn chậu âm/dương theo thiết bị thực"
  },
  {
    "id": "BE14",
    "group": "BE",
    "name": "Lavabo ghép đá có đáy dốc",
    "measurementGuidance": "Lòng chậu, tấm đáy/thành, vị trí thoát",
    "adaptation": "Kiểm tra cấu tạo ghép; không xem chỉ có tấm đáy là đủ"
  },
  {
    "id": "MT01",
    "group": "MT",
    "name": "Mảng phẳng nguyên ô",
    "measurementGuidance": "Biên, cốt và mặt phẳng hoàn thiện",
    "adaptation": "Chia tấm, ron, hướng vân"
  },
  {
    "id": "MT02",
    "group": "MT",
    "name": "Mảng phẳng chia lưới",
    "measurementGuidance": "Biên ô, hàng/cột hoặc khổ tấm",
    "adaptation": "Tấm biên, căn giữa, khóa ron"
  },
  {
    "id": "MT03",
    "group": "MT",
    "name": "Chân tường mặt tiền",
    "measurementGuidance": "Tuyến tường, chiều cao, cốt nền",
    "adaptation": "Đỉnh ngang hoặc theo nền có xác nhận"
  },
  {
    "id": "MT04",
    "group": "MT",
    "name": "Góc nhà ốp hai mặt",
    "measurementGuidance": "Hai mặt, góc, cao độ",
    "adaptation": "Mòi/ghép chồng/nẹp theo lựa chọn"
  },
  {
    "id": "MT05",
    "group": "MT",
    "name": "Khung cửa chữ nhật",
    "measurementGuidance": "Lòng cửa, phủ bì, hồi và ngưỡng",
    "adaptation": "Chỉ đầu/hông, kiểu nối góc"
  },
  {
    "id": "MT06",
    "group": "MT",
    "name": "Khung cửa có vòm cung tròn",
    "measurementGuidance": "Hai chân, điểm bắt đầu cung, R hoặc dây/vồng",
    "adaptation": "Chia múi vòm, đánh số lắp"
  },
  {
    "id": "MT07",
    "group": "MT",
    "name": "Khung cửa vòm không tròn",
    "measurementGuidance": "Dưỡng hoặc điểm đường cong",
    "adaptation": "Không tự thay bằng cung tròn"
  },
  {
    "id": "MT08",
    "group": "MT",
    "name": "Bậu cửa và hồi cửa",
    "measurementGuidance": "Lòng/hồi, chiều sâu, mép nhô",
    "adaptation": "Dốc và rãnh thoát nước theo cấu tạo xác nhận"
  },
  {
    "id": "MT09",
    "group": "MT",
    "name": "Dải chỉ/đai ngang mặt tiền",
    "measurementGuidance": "Tuyến, cao độ, tiết diện chỉ",
    "adaptation": "Nối qua góc, đầu dừng, chia đoạn"
  },
  {
    "id": "MT10",
    "group": "MT",
    "name": "Mảng nổi/khung viền quanh ô",
    "measurementGuidance": "Khối nền, mức nổi/lùi, biên ô",
    "adaptation": "Ghép phẳng/mòi, phần hồi"
  },
  {
    "id": "MT11",
    "group": "MT",
    "name": "Trụ cổng vuông và nắp trụ",
    "measurementGuidance": "Tiết diện, cao, nắp/đế, vị trí bản lề",
    "adaptation": "Liên kết mẫu cột và chân cột; không có trụ tròn"
  },
  {
    "id": "MT12",
    "group": "MT",
    "name": "Mảng quanh nhiều cửa/vật cản",
    "measurementGuidance": "Biên tường và các ô rỗng, cốt",
    "adaptation": "Chia tấm tránh vùng khuyết, xem thứ tự lắp"
  }
];
export const contextTemplates: ContextTemplate[] = rows.map(row => ({...row, group: row.group as ContextTemplate['group'], supported: supportedTemplateIds.includes(row.id)}));
export const contextGroups: ContextGroup[] = [
  {id:'TH',name:'Cầu thang'}, {id:'CN',name:'Chiếu nghỉ, mâm xéo và bố cục nhân'},
  {id:'TC',name:'Tam cấp, cấp cong và cấp lượn'}, {id:'CO',name:'Cột không tròn'},
  {id:'CC',name:'Chân cột và cụm đế'}, {id:'CH',name:'Chỉ ghép và tiết diện cạnh'},
  {id:'BE',name:'Bếp và mặt bàn'}, {id:'MT',name:'Mặt tiền, cửa và các mảng ốp'}
];
const normalize = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
export function findTemplates(query:string, group?:string): ContextTemplate[] {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return contextTemplates.filter(t => (!group || t.group===group) && terms.every(term => normalize(`${t.id} ${t.name} ${t.measurementGuidance} ${t.adaptation}`).includes(term)));
}
