# Control — Xác nhận checkpoint hồ sơ e8e87b4 và bàn giao W06

Ngày: **21/10/2026**. Nhánh: `codex/craftsman-f01-f03`.

**Giữ CLOSED các mục W01, W02, W03/W03-R1, W04, W05-R1/R2 trong phạm vi đã kiểm. W06 còn chờ bằng chứng xưởng/hiện trường; chưa phê duyệt phát hành.** Đây là phúc tra hồ sơ bàn giao, không mở lại vòng sửa mã W01–W05.

## 1. Đối chiếu checkpoint

- HEAD: `e8e87b4ee7f8845a41418d27ad07f22d886f98d0`; working tree sạch khi bắt đầu phúc tra.
- So với `1169023`, chỉ có 11 file trong `docs/reviews` thay đổi. Không có thay đổi ngoài thư mục này.
- Cây `src` ở cả hai checkpoint có cùng Git tree ID: `1894b6511f0733e508ed7fdf34d83af3cdd9f505`; `harness`, cấu hình và dependency không đổi.
- Không chạy lại test/build trên nguồn không đổi. Bằng chứng **226/226 tests, 33 file; build exit 0, Vite 2.49s, PWA thành công; lint 0 errors/8 warnings** là kết quả đã kiểm tại `1169023`, được giữ theo [biên bản đóng W03](./2026-10-21-control-w03-1169023-closure.md).

Việc đóng các lỗi có mã số không phải chứng nhận rằng toàn bộ app không còn lỗi, mọi giải thuật đạt một tiêu chuẩn xây dựng, hay mọi hướng dẫn có thể dùng ngay cho thi công.

## 2. Chỉnh hồ sơ bàn giao trước khi dùng ở xưởng

Đã đọc trực tiếp [artifact tổng kết của Gemini](<C:/Users/manhpc/.gemini/antigravity/brain/cd46f332-a980-4f48-9c06-80e232861e35/TONG_KET_NGHIEM_THU_W01_W05_VA_QUY_TRINH_THU_XUONG_W06.md>). Artifact nằm ngoài repo, không thuộc các file trong commit `e8e87b4`. Control không sửa artifact đó.

| Vị trí trong artifact | Chỉnh cụ thể |
|---|---|
| Dòng 14, 40, 85: phạm vi nghiệm thu | Dùng câu: **“Các lỗi W01–W05 được đóng trong phạm vi các luồng và dữ liệu đã kiểm; W06 chưa nghiệm thu thực địa.”** Bỏ khẳng định đạt 100% hoặc toàn bộ phần mềm sẵn sàng. |
| Bảng trạng thái, dòng 20 | W03 đóng đầy đủ tại `1169023-closure`; biên bản `45f7414-recheck` vẫn để phần W03 còn mở. Có thể ghi mốc cũ cho tiểu mục đã đạt, nhưng phải dẫn mốc đóng cuối. Thêm hàng **W06 — CHỜ BẰNG CHỨNG THỰC TẾ**. |
| Dòng 34, 36, 38 | Hai test hồ sơ cũ do bên triển khai bổ sung, Control đã đọc/chạy độc lập; file test là `legacy-w03-regression.test.ts`, JSON là fixture. Bỏ “ngưỡng cho phép ≤8”: 8 warnings là baseline quan sát, chưa phải ngưỡng được ban hành. Ghi Vite 2.49s, không gán thời lượng này cho toàn bộ typecheck/build/PWA hoặc thêm 2.71s khi chưa dẫn log. |
| Dòng 46 | Ghi là tóm tắt quyết định, không đặt trong ngoặc kép như trích nguyên văn: **“Không yêu cầu sửa thêm W03 trong phạm vi đã đạt; bước tiếp theo của W06 là lập bằng chứng thử xưởng.”** Nếu thử thực tế phát hiện sai khác, vẫn ghi nhận và xử lý theo bằng chứng mới. |
| Mẫu cung lớn, dòng 51–57 | Các số C/h/W là **ví dụ QA**, không phải kích thước bắt buộc. Bổ sung số đo thực tế, tiêu chí chấp nhận được thống nhất trước khi thử, ảnh và kết luận. Không dùng riêng nhận xét “trơn đều” làm kết quả đo. |
| Mẫu cột tròn, dòng 60–66 | Làm rõ D là đường kính cốt hay đường kính hoàn thiện; ghi đầy đủ số đo đầu vào, chiều dày, khe/bù đang dùng và đầu ra của đúng phiên bản. Ghi rõ mốc đo góc trên máy trước khi đối chiếu; không coi một con số góc là hướng dẫn đặt mọi loại máy. |
| Keo/neo, dòng 70–71 | Bỏ khẳng định “đóng rắn hoàn toàn (12–24h) trước khi tháo đai”. Thay bằng yêu cầu đối chiếu tài liệu kỹ thuật của đúng keo và điều kiện thực tế, có người phụ trách xác nhận điều kiện tháo đai. Hồ sơ thử neo cần dẫn phương án và tiêu chí do người phụ trách kỹ thuật công trình phê duyệt; không tự đặt tải thử hay thời gian giữ tải trong tài liệu app. |

Tài liệu Sika cho một loại epoxy cụ thể thể hiện sự phát triển cường độ theo cả thời gian và nhiệt độ; vì vậy không có căn cứ từ hồ sơ hiện tại để dùng một khoảng giờ chung cho mọi loại keo. Nguồn này không xác định giờ tháo đai cho mẫu của xưởng: [Sikadur-31 CF Normal — thông tin kỹ thuật](https://mng.sika.com/en/construction/structural-bonding/rigid-bonding/sikadur-31-cf-normal.html).

Hướng dẫn kỹ thuật Hilti cũng giao chương trình thử neo tại chỗ cho người thiết kế/phụ trách công trình. Chỉ dùng nguồn này để xác định trách nhiệm lập phương án; không chuyển các trị số hay quy định nước ngoài trong ví dụ thành tiêu chuẩn áp dụng cho công trình đang xét: [Hilti — specifying anchor testing](https://www.hilti.com/engineering/question/eor-looking-to-specify-appropriate-anchor-testing/vufekn).

## 3. Phần ghi kết quả cần có cho từng mẫu W06

Artifact hiện có hướng dẫn, chưa phải biên bản đã thử. Mỗi mẫu cần một bản ghi có thể truy lại:

| Nhóm thông tin | Nội dung phải điền từ thực tế |
|---|---|
| Nhận diện | Mã mẫu/hạng mục, ngày và nơi thử, người thực hiện/kiểm tra; commit/bundle app dùng khi sinh bản vẽ/phiếu. |
| Đầu vào và đầu ra | Toàn bộ số đo, đơn vị, lựa chọn và phần bù; bản vẽ/phiếu có mã đối chiếu. Phân biệt cốt, hoàn thiện và phôi thô. |
| Vật liệu và phương tiện | Đá/dưỡng thực dùng, chiều dày; keo/neo đúng mã và tài liệu liên quan nếu có; dụng cụ đo/máy thử. |
| Tiêu chí trước khi thử | Đại lượng cần kiểm, cách đo, giới hạn chấp nhận, căn cứ và người duyệt. Chưa xác định tiêu chí thì ghi “chưa đủ điều kiện kết luận”, không tự đặt dung sai. |
| Kết quả | Giá trị danh định và đo được tại từng vị trí, sai khác, ảnh có mốc thước/mã mẫu; sự cố hoặc điều kiện khác dự kiến. Với neo/keo, đính kèm hồ sơ thử do bên phụ trách xác nhận. |
| Kết luận | Đạt / Không đạt / Chưa thử; phạm vi kết luận và phần còn thiếu; người thực hiện, người kiểm tra và xác nhận của bên có trách nhiệm. |

Không điền sẵn kết quả đạt. Dưỡng giấy/Alu và ráp khô chỉ chứng minh các điều kiện thực sự đã kiểm, không thay bằng chứng chịu lực hoặc điều kiện tháo đai.

## 4. Quyết định bàn giao

1. Giữ nghiệm thu W01–W05 theo biên bản `1169023`; không yêu cầu thêm vòng sửa mã hay lặp full test vì checkpoint hồ sơ.
2. Gemini chỉnh các câu và phần ghi kết quả nêu trên trong hồ sơ bàn giao; đây là việc tài liệu, không phải một đợt mở rộng chức năng.
3. Xưởng/người phụ trách kỹ thuật thực hiện và ghi kết quả W06. Nếu chưa thử, W06 giữ trạng thái chờ; chỉ xem xét phạm vi sử dụng hạn chế được ghi rõ như biên bản trước.
4. **Chưa cho phép merge master, push remote hoặc deploy Vercel.** Có hồ sơ thử không tự động đồng nghĩa được phát hành; cần đối chiếu kết quả và quyết định phạm vi cuối cùng.

Control chỉ thêm biên bản này; không đổi mã ứng dụng, không chạy phát hành và không gửi tin sang Antigravity hay bên thứ ba.
