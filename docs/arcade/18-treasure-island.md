# Treasure Island

Trong môi trường frontend development, mở `/__arcade` để chơi hoặc `/__arcade/classic` để dùng bốn board cũ. Cả hai route nằm ngoài cờ practice. Không cần nhập challenge hay bật Solo. Prototype không ghi vào API Arcade.

## Hành trình

Đi sang phải qua ba cổng rồi mở rương ở phía đông bắc. Mũi tên chỉ hướng tương tác, không đánh dấu đáp án đúng. Vẹt nhắc quy luật. Sau ba lần sai, hỏi Vẹt để xem lời giải. Đặt lại câu đố không xóa số lần sai.

| Màn | Ba thử thách | Kỹ năng |
| --- | --- | --- |
| Bãi biển | Nhặt số chẵn, nhặt số lẻ, xếp số chẵn tăng dần | Đi và chạy |
| Rừng đá | Đẩy đá chia hết cho 3, cho 5, kích hoạt số chia hết cho 3 theo thứ tự | Đẩy và kéo về |
| Đầm lầy | Giao tinh thể, qua cầu, giao tinh thể theo số nguyên tố | Cầm và đặt |
| Hang động | Qua cầu chia hết cho 6, giao bội của 3, xếp số nguyên tố | Lướt, tránh bẫy và né dơi |
| Đền | Đẩy số chia hết cho 6, qua cầu số nguyên tố, xếp bội của 5 | Tổng hợp và đào kho báu |

WASD hoặc phím mũi tên để di chuyển, Shift để chạy, Space để lướt từ màn 4. E hoặc Enter để tương tác. Khi mang tinh thể, dùng E ở bàn thờ để giao hoặc ở chỗ trống để đặt xuống. H xem gợi ý, R đặt lại câu đố, M bản đồ, Esc tạm dừng. Trên màn hình cảm ứng, kéo trong nửa trái để di chuyển, kéo xa để chạy và chạm các nút ở dưới.

## Dữ liệu và vòng đời

React quản lý điều hướng, HUD và âm thanh Web Audio. Mỗi lượt tạo một Phaser.Game và một scene Island. Scene cập nhật va chạm, camera, vật thể, địch và câu đố. Trạng thái HUD chỉ gửi về khi thay đổi. Khi rời lượt, hủy game và dừng âm thanh.

Save key `quizmate.arcade.treasure-island.v1.<id>` dùng `guest` khi chưa đăng nhập. Mỗi cổng mở tạo checkpoint. Tải lại trả người chơi về đầu thử thách chưa xong. Vị trí tạm của đá, vật đang cầm và lựa chọn dở không được lưu. Mỗi màn dùng ba bit cho qua màn, đủ xu, đúng ngay lần đầu. Chơi lại giữ từng thành tích và ID xu. Đổi màn khi chưa xong cần xác nhận. Chơi mới xóa tiến độ của tài khoản hiện hành, giữ cấu hình âm thanh và chuyển động.

## Biên soạn màn

1. Sửa `levels` trong `frontend/src/features/arcade/games/treasure-island/island.ts`. Mỗi màn hiện có ba puzzle, mỗi puzzle có bốn số nguyên dương khác nhau. Chọn một quy luật có ít nhất một đáp án và một phương án sai. Riêng cầu phải có đúng một đáp án.
2. Mở `frontend/public/treasure/level-N.json` trong Tiled. N bắt đầu từ 0. Giữ 44 × 16 tile, cạnh 64 px và thứ tự ground, decoration, collision, foreground. Xuất mảng JSON không nén. Terrain.svg là bảng màu tham chiếu trong editor. Runtime dùng ID tile để vẽ nền và đặt sprite theo chủ đề.
3. Mỗi khu chiếm 13 cột. Chừa hàng 6–9 ở cổng bên phải, vị trí xuất phát (2,8), Vẹt (2,7), bốn điểm (5 hoặc 9, 5 hoặc 11), bệ ở hàng ngay phía trên và bàn thờ (11,8). Đối với cầu, chừa cột 6–10 tại hàng 3, 6, 9 và 12. Tọa độ này tính từ đầu khu. Rương cuối màn ở (41,5) theo bản đồ toàn màn.
4. Cập nhật kỳ vọng của `island.test.ts`. Nếu thay đổi số màn hoặc số khu, cập nhật chỉ số trong scene, save, bản đồ, nhạc và giao diện cùng lúc. Bản hiện tại cố định năm màn.

## Nguồn tài nguyên

| Tệp | Nguồn và quyền sử dụng |
| --- | --- |
| menu.png, map.png | Minh họa tạo cho prototype bằng OpenAI ImageGen |
| player.png, props.png | Atlas tạo bằng OpenAI ImageGen. JSON mô tả tọa độ frame. Nhân vật có ba frame cho mỗi hướng |
| terrain.svg, level-*.json | Tạo trực tiếp trong dự án |
| Nhạc, âm thanh | Tổng hợp trong audio.ts, không dùng bản ghi bên ngoài |
| Phaser, eventemitter3 | Dependency npm, MIT theo metadata của gói |

Không có asset pack ngoài. Các hình tạo bằng AI chưa qua duyệt phát hành. Kiểm tra lại trước khi đưa vào production.

## Nghiệm thu còn lại

- [ ] Chơi xuyên suốt 5 màn bằng bàn phím và màn hình cảm ứng. Kiểm tra cả hai đầu cầu, thử đáp án sai và reset từng loại câu đố.
- [ ] Thử rơi xuống nước, bị bắt, dash vào cổng, nấp sau đá và hồi sinh. Chỉ ghi sai khi áp dụng sai quy luật.
- [ ] Kiểm tra chuyển tab, pause, mất WebGL, chặn storage, reload, đổi tài khoản, chơi lại và hủy chơi mới.
- [ ] Kiểm tra âm lượng, giảm chuyển động, xoay màn hình, HUD từ 320 px và fullscreen. Đo 60 FPS desktop, 30 FPS mobile và bộ nhớ qua nhiều lần vào/thoát.
- [ ] Kiểm tra route classic và luồng Student cũ. Đo thời lượng 2–4 phút/màn và pilot với học sinh theo các mục tiêu 80% tự bắt đầu trong 15 giây, 80% đánh giá giống game, 70% muốn chơi tiếp.

### Self-test ngày 15/12/2026

- [x] Agent-browser, Chrome headless, tài khoản khách. Qua 15 thử thách, mở đủ 5 rương và đào kho báu. Lượt đầu ghi nhận 9/15 sao, 0/15 xu. Màn 4 có một lần sai thứ tự. Sau reload vẫn ở cổng thứ ba và giữ số lần sai. Hồi sinh do bị bắt không tăng số lần sai.
- [x] Chơi lại màn 1, nhặt đủ 3 xu và đạt 3 sao. Mở lại màn, không tạo lại ba xu đã nhận. Kiểm tra pause, joystick bằng pointer tại 320 × 700, UI ngang tại 844 × 390 và route classic.
- [x] Vitest phạm vi src/features/arcade đạt 40/40. TypeScript --noEmit và ESLint phần game qua. Không chạy production build.
- Môi trường dùng bản sao frontend trong /tmp vì node_modules ở checkout không có quyền ghi. Khi điều hướng, dùng tham chiếu scene chỉ trong bản sao để đọc vị trí, gửi KeyboardEvent có keyCode qua trình duyệt và dùng nút UI. Không sửa save, tọa độ hay luật chấm. Đã gỡ tham chiếu và mở lại bản đồng bộ với checkout.
- Đã sửa tile trống -1 bị vẽ thành cây, cache nền tĩnh, điều chỉnh camera và hộp thoại. FPS headless WebGL dao động theo màn và kích thước viewport. Chưa xác nhận chỉ tiêu hiệu năng trên thiết bị thật.

## Art và HUD · 15/12/2026

![Cảnh bãi biển khi đang chơi](images/ti-main.webp)

Đối chiếu phong cách hoạt hình vẽ tay góc nhìn từ trên xuống của [The Swords of Ditto](https://store.steampowered.com/app/619780/The_Swords_of_Ditto?l=english), cách làm rõ vật thể trong [Minishoot’ Adventures](https://store.steampowered.com/app/1634860/Minishoot%27%20Adventures) và bộ [UI Adventure của Kenney](https://kenney.nl/assets/ui-pack-adventure). Hình trong game được tạo riêng. Giữ nhân vật và tán cây có viền, giảm độ tương phản của nền, dùng đá tím có mặt số sáng để nhận ra mục tiêu trong cả năm vùng.

- Góc trái có bản đồ và ba vị trí xu, góc phải có trợ giúp và tạm dừng. Ba hình thoi dưới mục tiêu sáng dần theo số cổng đã mở. Bong bóng hướng dẫn chỉ hiện tạm thời.
- [Nhặt ngọc](images/ti-act.webp) hiện cả số trên đầu nhân vật khi người chơi đến gần. Phím R đặt lại câu đố, có thể dùng menu tạm dừng. Nút bàn tay hiện khi tương tác được. Nút lướt xuất hiện từ màn 4.
- [Cầu qua đầm lầy](images/ti-bridge.webp) có mặt ván tương ứng bề rộng làn an toàn. Người chơi chọn số ở đầu cầu. Nhãn bàn thờ, bóng và bệ đi cùng vòng đời của câu đố.
- ImageGen tạo land-0.webp đến land-4.webp, river.webp và medals.webp. Chỉ tải nền màn đang mở và tải sông khi có cầu. Gem và seal là SVG vẽ riêng. Ba ảnh trong tài liệu lấy từ trình duyệt chạy prototype.

### Kiểm tra sau khi đổi art

Agent-browser trên Chrome headless với bản sao frontend trong /tmp. Chọn checkpoint qua save khách tạm để kiểm tra hình ảnh năm vùng, gồm 320 × 700, 390 × 844, 844 × 390 và 1280 × 720. Thử di chuyển, nhặt số 2, đặt lại, hỏi gợi ý, tạm dừng, thoát và vào lại. Sau khi vào lại có đúng một canvas. TypeScript, ESLint phần game và 40 test Arcade đều qua. Chưa chơi lại xuyên suốt năm màn sau khi đổi hình ảnh, chưa đo FPS thiết bị thật.

## Bản Student

Mở Treasure Island từ /arcade để dùng [đồng bộ campaign](14-arcade-api.md). Bản dev /__arcade giữ cách lưu cục bộ. Khi có hai bản khác nhau, chọn bản muốn tiếp tục trước khi chơi. Âm thanh và chuyển động thuộc thiết bị. Không chuyển dữ liệu guest sang tài khoản Student.

### Kiểm tra bản lưu Student ngày 15/12/2026

- [x] Docker local, PostgreSQL quizmate_dev. API tự áp dụng AddTreasureProgress sau AddArcadePractice. GET không đăng nhập trả 401.
- [x] Agent-browser đăng nhập Student, mở /arcade/treasure-island, chơi mới. Bản lưu version 1 có Level 0, Stage 0. Nhặt 2 và 8, server lưu version 2 với Stage 1.
- [x] Xóa riêng bản lưu game trong trình duyệt thử nghiệm, tải lại và chọn Tiếp tục. Game hiển thị “Nhặt 2 số lẻ”. Server lưu version 3 với Stage 1.
- [ ] Xác minh xung đột đồng thời, tách quyền giữa hai Student và luồng chấm câu hỏi qua phiên luyện tập thật.
