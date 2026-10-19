# Control — Phúc tra G02-R1/R2 tại 88d12f6

Ngày 20/10/2026. Nhánh `codex/craftsman-f01-f03`, HEAD `88d12f6`.

## 1. Quyết định

- **G02-R1 — ĐẠT:** mở hồ sơ chỉ có `tc*` hiện C/h trống; chưa xác nhận thì không có SVG/bảng lấy dấu/thẻ phôi hoặc đường sao chép/lưu dùng để cắt. Hai ca Control cũ giữ nguyên và đã đạt.
- **G02-R2 — ĐẠT bước nhập lại và xác nhận lần đầu; CHƯA ĐẠT toàn bộ vòng đời chỉnh sửa.** Xác nhận 210/30 mở đúng đầu ra, nhưng sửa tiếp 220/40 không hạ xác nhận: phôi vẫn 210/30 còn snapshot lưu thành 220/40.
- **Một điểm chặn P1: G02-R2-01 — số đo, hình học và phôi lưu không cùng snapshot.** Các biểu hiện số 0 sau xác nhận, copy/lưu còn bật và mở lại đổi phôi đều cùng nguyên nhân này; không mở thành nhiều nhóm sửa mới.
- **Chưa duyệt merge/push master/deploy.** Giữ nguyên kết quả G01, H01, I03-R1 và các workflow X02 đã đạt. Danh sách P2 xưởng trước đây vẫn còn hiệu lực, ngoài phạm vi kiểm vòng này.

## 2. Kiểm chứng độc lập

| Phép kiểm | Kết quả |
|---|---|
| Full suite | **208/208 đạt, 29 file**, exit 0 |
| Build, gồm `tsc -b` | Exit 0; Vite 2.35s; PWA sinh thành công |
| Lint | Exit 0; 0 errors / 11 warnings |
| Bundle | JS 1,446.68 kB; gzip 385.73 kB; cảnh báo >500 kB còn nguyên |
| Luồng giao diện | Đã chạy trên **production build**, origin QA riêng `127.0.0.1:4206` |

[Log test](./evidence-f01-f03/1020-r7-tests.txt), [build](./evidence-f01-f03/1020-r7-build.txt), [lint](./evidence-f01-f03/1020-r7-lint.txt).

Không sửa/xóa/bỏ qua test Control đã có. Vòng này không thêm test Vitest mô phỏng state hoặc sao chép logic component: lỗi vòng đời được chứng minh bằng thao tác trên App và JSON xuất từ DB qua giao diện. **208 test xanh chưa bao phủ ca sau xác nhận rồi sửa tiếp.** Cần bổ sung regression tương tác thật cho chuỗi dưới đây.

Control chỉ thêm tài liệu, fixture, log và bằng chứng; không sửa mã ứng dụng, không commit/merge/push/deploy. [Hash 4 file nguồn](./evidence-f01-f03/1020-r7-source-hashes.json) đối chiếu sau khi chạy browser không đổi. Các tài liệu Control chưa theo dõi của vòng trước được giữ nguyên.

## 3. Ca đã đạt trên browser

Nhập [fixture hai hạng mục QA](./evidence-f01-f03/1020-r7-f03-fixtures.json) bằng **Hồ Sơ & Phiếu Cắt → Nhập JSON**, chuyển chế độ kỹ thuật và mở hạng mục #1 thiếu C/h. Không dùng công trình thật.

| Ca | Quan sát | Kết luận |
|---|---|---|
| Mở #1 chỉ có `tcSubMode/tcRoundRun/tcArchBellyH` | C/h trống, báo chưa rõ số đo, không SVG/bảng/thẻ phôi; copy/lưu không có để bấm | R1 đạt |
| Nhập C=0, h=30 trước xác nhận | Báo miền hình học; nút xác nhận bị disabled; không có đầu ra gia công | Đạt |
| Nhập C=210, h=30 nhưng chưa xác nhận | Nút xác nhận bật; đầu ra gia công vẫn chưa mở | Đạt |
| Bấm “Xác nhận số đo đã đo lại” | R=198.75, phôi 62×214cm, sơ đồ 210/30, copy/lưu mở | R2 bước đầu đạt |
| Bấm Tạo mới, nhập 230/45 và lưu | Tạo **#3**, phôi 77×234cm; danh sách vẫn đủ #1/#2/#3 | Tạo mới đạt |
| Mở #2 F03 chuẩn 210/30, sửa thành 220/40 | Bản vẽ tính đúng 220/40 và phôi 72×224cm | Nhánh hồ sơ chuẩn đạt |

Bằng chứng: [mở bản mơ hồ](./evidence-f01-f03/1020-r7-ambiguous-initial.json), [số sai trước xác nhận](./evidence-f01-f03/1020-r7-invalid-before-confirm.json), [số hợp lệ chưa xác nhận](./evidence-f01-f03/1020-r7-valid-unconfirmed.json), [sau xác nhận](./evidence-f01-f03/1020-r7-confirmed-210-30.json), [tạo mới](./evidence-f01-f03/1020-r7-create-new.json), [lưu đúng #3](./evidence-f01-f03/1020-r7-create-new-saved.json), [F03 chuẩn](./evidence-f01-f03/1020-r7-native-210-30.json), [F03 chuẩn sửa tiếp](./evidence-f01-f03/1020-r7-native-edited-220-40.json).

## 4. G02-R2-01 (P1) — Xác nhận cũ tiếp tục điều khiển hình học sau khi sửa số

### Chuỗi tái hiện thực tế

1. Mở #1 mơ hồ, nhập **210/30**, bấm xác nhận.
2. Sửa hai ô thành **220/40**. Không có thao tác xác nhận lại; nút copy và lưu vẫn bật.
3. UI vẫn tính **R=198.75**, bản vẽ ghi **210/30**, phôi vẫn **62×214cm**. Số đang hiện trong ô nhập là **220/40**.
4. Đổi C về **0** sau xác nhận: đầu ra 210/30 vẫn còn, copy/lưu vẫn bật. Khôi phục C=220 để tiếp tục ca lưu.
5. Bấm thêm phôi: cập nhật đúng **cùng ID #1**, nhưng lưu hai bộ dữ liệu không khớp nhau.
6. Xuất JSON qua nút app và đọc file vừa tải xuống. Không truy cập React internals/IndexedDB bằng script browser.
7. Mở lại #1: các ô vẫn 220/40 nhưng bản tính bây giờ đổi sang **R=171.25**, phôi **72×224cm**. Việc mở lại tự cho kết quả khác phôi đã ghi trong hồ sơ.

[Ảnh browser thật: ô nhập 220/40 nhưng phôi 210/30](./evidence-f01-f03/1020-r7-after-edit-220-40.png), [DOM đầy đủ và nút còn bật](./evidence-f01-f03/1020-r7-after-edit-220-40.json), [C=0 sau xác nhận](./evidence-f01-f03/1020-r7-invalid-after-confirm.json), [JSON xuất chính thức từ app](./evidence-f01-f03/1020-r7-saved-project.json), [kết quả mở lại](./evidence-f01-f03/1020-r7-reopened-after-mismatch.json).

### Dữ liệu đã lưu cùng bản ghi #1

```json
{
  "id": 1,
  "name": "Đá cong Dây 210cm - Vồng 30cm (Cập nhật 04:42)",
  "inputMeasurements": {
    "chordC": 220,
    "camberH": 40,
    "stoneWidthW": 30,
    "stoneThickMm": 18,
    "cutMargin": 2
  },
  "generatedCutList": [{
    "partName": "Phôi bao đá cong (Dây 210cm, Vồng 30cm)",
    "blankWidthCm": 62,
    "blankLengthCm": 214
  }]
}
```

Trích các trường liên quan; JSON bằng chứng giữ đầy đủ bản ghi. Với số 220/40, W=30, bù mép=2, app tính phôi **72×224**, không phải 62×214. Nếu thợ cắt theo phiếu đã lưu, phôi có thể thiếu khổ so với số đo hiện trong hồ sơ. Không nghiệm thu bằng cách yêu cầu thợ reload để số hiển thị đổi: phôi sai đã được lưu trước đó.

### Nguyên nhân tại mã sản xuất

`src/components/cad/CurvedStoneWorkbench.tsx`:

- `:67–68`: `arcCalc` ưu tiên `confirmedArc.chordC/camberH` hơn số đang nhập.
- `:213` và `:224`: `onChange` chỉ đổi `chordC/camberH`, không xóa hoặc hạ `confirmedArc`.
- `:58–62`: chỉ cần `confirmedArc` còn tồn tại là bản mơ hồ đã được mở khóa.
- `:114–115`: payload lưu lại đọc **state ô nhập**; tên phôi/danh sách phôi đọc **arcResult** theo số xác nhận cũ.

Do đó một lần xác nhận làm bộ số cũ tồn tại suốt phiên, trong khi dữ liệu lưu tiếp vẫn đổi theo ô nhập. Đây là lỗi đồng nhất snapshot, không phải lỗi công thức hình học hay lỗi remount mở lại cùng ID đã đóng trước đây.

## 5. Chỉ đạo sửa hữu hạn và điều kiện đóng

1. **Sửa C hoặc h phải hạ xác nhận của bộ số cũ.** Giữ số vừa nhập để thợ kiểm lại; khóa copy, bản vẽ/bảng dùng để cắt và lưu cho tới khi bộ số hiện tại được xác nhận lại. Không để số 0/ô trống dùng được hình học từ lần xác nhận trước.
2. Tính kiểm miền theo **bộ số hiện tại**, không lấy `confirmedArc` cũ thay cho input để làm kết quả hợp lệ. Dùng snapshot đã xác nhận như điều kiện kiểm khớp/mở khóa; nếu dùng snapshot để tính thì phải xử lý rõ trạng thái input đã thay đổi.
3. **Một snapshot cho cả tính hình học, tên phôi, copy và lưu.** Không ghép `pieces` từ bộ số A với `measurements` từ bộ số B. Handler lưu/copy phải tự từ chối trạng thái chưa xác nhận, không khớp hoặc không hợp lệ.
4. Giữ nguyên các ca R1/first-confirm/create mới đã đạt; không bỏ test hoặc đổi kỳ vọng. Không mở thêm mẫu hay làm lại các workflow X02 đang đúng.
5. Bổ sung regression gọi component/controller sản xuất thật cho: **thiếu C/h → nhập 210/30 → xác nhận → sửa 220/40 → kiểm bị khóa → xác nhận lại → lưu → mở lại**. JSON cùng ID phải chứa 220/40 và phôi 72×224. Kiểm thêm **C=0** và **xóa C/h** sau xác nhận: không được copy/lưu số cũ.
6. Kiểm giao diện và handler; không test bằng object spread, matcher tự sao chép, bộ đếm giả hoặc một mô hình state do test tự dựng. Nếu chưa có runner tương tác, cung cấp lại bằng chứng browser đầy đủ của chuỗi trên bên cạnh test hiện có.
7. Sau sửa chạy regression liên quan, full suite/lint/build và bàn giao checkpoint để Control đóng **G02-R2-01**. Không yêu cầu thêm tính năng ngoài điểm chặn này trong vòng khắc phục.

**Trạng thái phát hành vẫn chưa mở.** Sau khi đóng G02, danh sách P2 xưởng trong [biên bản X02-R3](./2026-10-19-control-x02-r3-closure.md) vẫn cần xử lý hoặc khóa đầu ra chưa hỗ trợ theo phạm vi bản phát hành; không dùng kết quả 208 test hoặc việc đóng G02 để tự duyệt merge/push/deploy toàn bộ.
