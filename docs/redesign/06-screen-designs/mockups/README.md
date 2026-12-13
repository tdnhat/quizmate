# Mockups

| Artefact | Loại | Đường dẫn |
| --- | --- | --- |
| Canvas 3 direction + mobile (private, Claude Design) | Canvas 5 artboard | <https://claude.ai/artifact/Jf2HrDTmfuCS52TgxzL7tC> |
| Direction A — Home, Take quiz, Studio, Results (desktop) | HTML tĩnh | [../../04-brand/moodboards/direction-a.html](../../04-brand/moodboards/direction-a.html) |
| Direction B, C | HTML tĩnh | [direction-b.html](../../04-brand/moodboards/direction-b.html), [direction-c.html](../../04-brand/moodboards/direction-c.html) |
| Results mobile (A) | HTML tĩnh | [results-mobile.html](results-mobile.html) |
| Take quiz mobile (A) | Prototype tương tác | [../prototypes/take-quiz-mobile.html](../prototypes/take-quiz-mobile.html) |
| 5 trang mẫu responsive: Home, Take quiz, Results, Host lobby, Admin results | HTML tương tác, light/dark | [../reference-pages/README.md](../reference-pages/README.md) |

Mockup chi tiết chỉ có cho 4 màn đại diện + 2 mobile. Các màn khác thiết kế theo **template** trong spec (wireframe ASCII + component + token). Những nhóm dưới đây chưa có mockup hình ảnh; spec của chúng trỏ về đây.

## auth

R04, R05, R09: template T-AUTH. 1 cột 400px trên nền paper, wordmark trên cùng, texture ô li nhạt chỉ ở lề trái desktop. Register: persona là checkbox card có mô tả hệ quả (I-34). Giữ checkbox đa vai trò + chọn default persona như schema hiện tại; mỗi vai trò có 1 dòng mô tả quyền mở ra (Q8 đã duyệt).

## play

R02, R03, R32: template T-PLAY. Không rail; JoinTicket mono 24–56px; 2 cột desktop (ticket + QR | participants), 1 cột mobile với Start sticky dưới (I-23). Chế độ "present" mượn số lớn của Direction B.

## settings

R26: template T-FORM. Container 960px, section có tiêu đề h2, mỗi section một nút Save riêng hoặc autosave (giữ behavior hiện tại).

## admin

R33–R36: template T-TABLE. DataTable 1280px, toolbar (search, filter segmented, 1 primary), list mode <768 (CR-07), OverflowMenu cho row. R35 dùng "Student's answer" + tên (CR-11).

## error

R38, R39 và LoadError: template T-ERROR. Texture ô li toàn vùng, mã lỗi mono lớn ("404"), 1 câu, 1 nút "Go to Home". Bỏ minh hoạ tên lửa (I-25).
