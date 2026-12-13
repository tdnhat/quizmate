# Visual regression

## M9 · 2026-12-13

Mở trang đối chiếu (`evidence/m9/index.html`) trong trình duyệt và chọn kích thước. Có 40 màn R00–R39 gồm cả shell. R40 chỉ dành cho dev. Xem kết quả DOM, axe và đường dẫn thực tế cho 390×844 (`evidence/m9/mobile/observations.json`), 768×1024 (`evidence/m9/tablet/observations.json`) và 1440×900 (`evidence/m9/desktop/observations.json`).

Ảnh cũ trong discovery có kích thước, trạng thái, tài khoản và theme khác nhau. Chỉ 36 màn desktop, 7 tablet và 5 mobile có ảnh cũ cùng mã màn. So sánh bố cục cho thấy landing đưa ô nhập mã lên cạnh tiêu đề desktop, Home ưu tiên hạn bài, Library chuyển sang danh sách và màn làm bài dành riêng vùng thao tác dưới cùng. R17 nay có dữ liệu lớp, R31 là bài chưa đạt. Không dùng hai cặp này để suy luận thay đổi chỉ do CSS.

### Chạy lại từ thư mục gốc

Dùng Chrome đã cài trên máy. Bản ghi dùng Chrome 159.0.8154.58, múi giờ Việt Nam, thời gian cố định và reduced motion. Chạy preview ở cửa sổ PowerShell thứ nhất.

```powershell
$env:VITE_API_URL='http://127.0.0.1:5118'
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run preview -- --host 127.0.0.1 --port 3199 --strictPort
```

Chạy kiểm tra ở cửa sổ thứ hai. Thư mục tạm chứa phụ thuộc và kết quả mới.

```powershell
$qa = Join-Path $env:TEMP 'quizmate-m9'
npm.cmd install --prefix $qa --ignore-scripts --no-audit --no-fund playwright@1.66.0 axe-core@4.14.1
$env:NODE_PATH = Join-Path $qa 'node_modules'
node tools/redesign/capture.cjs "$qa/baseline" R
node tools/redesign/capture.cjs "$qa/current" R "$qa/baseline"
node tools/redesign/flows.cjs
```

Thay R bằng biểu thức như 'R20|R29' để kiểm tra riêng. Bỏ tham số thư mục ảnh chuẩn để chỉ chụp vào thư mục mới. Xem lại ảnh trước khi thay bộ chuẩn.

### Phạm vi và kết quả

- Playwright chặn yêu cầu API và trả dữ liệu mẫu. R14 cố ý nhận 404. R03 kiểm tra khi mất kết nối. R30 và R32 dùng polling. R13 không tải được quiz theo slug vì API đã trả 410. Không lưu dữ liệu production.
- 120/120 ảnh ổn định trong lần chụp, không tràn trang, không có lỗi JavaScript hoặc vi phạm axe được báo. Đối chiếu lần độc lập cho 119 ảnh giống từng byte. R14 tablet đạt ngưỡng cho phép tối đa 0,2% điểm ảnh khác và chênh tối đa 20/255 mỗi kênh. Ngưỡng này dùng cho ảnh JPEG mới cùng môi trường.
- Đã kiểm tra đăng nhập lại về Library, làm quiz có gắn cờ, thứ tự câu sai, xác nhận xóa rồi hủy, bộ lọc, cảnh báo rời Settings và checklist Publish chuyển focus về ô nhập. Khách đến được route tham gia sau khi nhập tên. Chưa xác minh phòng chờ live.
- [Ma trận RT](redesign-test-cases.md) ghi từng bước còn thiếu. Các ca Blocked gồm R03, R13, F02, F03, F04 và F06. Cần môi trường tích hợp cho SignalR, lưu và đọc lại bài tập, xuất bản quiz. R13 cần quyết định về đường dẫn cũ.
