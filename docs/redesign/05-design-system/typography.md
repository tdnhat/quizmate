# Typography

> PO đã duyệt đổi font (Q5, 2026-12-13). Chưa implement (task M1-02).

## Font

| Vai trò | Font | Lý do | Nguồn |
| --- | --- | --- | --- |
| UI & nội dung | **Be Vietnam Pro** | Thiết kế cho tiếng Việt (dấu chồng tầng ổn định), giấy phép SIL OFL, có 9 weight | Lâm Bảo, Tony Le, ViệtAnh Nguyễn; [Google Fonts](https://fonts.google.com/specimen/Be+Vietnam+Pro) |
| Số liệu | **JetBrains Mono** | Tabular, phân biệt 0/O, 1/l cho join code | OFL |
| Fallback | `system-ui, sans-serif` / `ui-monospace, monospace` | Không render serif khi font lỗi mạng | — |

Hiện tại: Inter Variable. Inter hỗ trợ tiếng Việt nhưng dấu khá sát ở cỡ nhỏ; Be Vietnam Pro tăng nhận diện địa phương. Chi phí: thêm ~2 file WOFF2 (subset latin + vietnamese), cần QA toàn bộ layout vì độ rộng chữ khác Inter.

## Type scale (base 16, tỷ lệ ~1.2)

| Token | Size / line-height / weight | Dùng |
| --- | --- | --- |
| display | 40/1.2/700 (mobile 32) | Điểm số, landing H1 |
| h1 | 24/1.35/700 | Page title (giữ cỡ hiện tại) |
| h2 | 20/1.35/600 | Section |
| h3 | 16/1.35/600 | Card/row title |
| question | 20/1.6/600 (mobile 18) | Đề bài |
| body | 16/1.6/400 | Nội dung |
| small | 14/1.6/400 | Metadata, bảng |
| caption | 12/1.35/500 | Nhãn phụ, eyebrow |
| numeric | 14/1/600 mono, tabular-nums | Join code, timer, 3/5 |

## Quy tắc tiếng Việt

- line-height body ≥ 1.5 (dấu `ặ`, `ỗ`, `ữ` chồng 2 tầng).
- Không `text-transform: uppercase` cho câu tiếng Việt dài; uppercase chỉ cho eyebrow ngắn tiếng Anh hoặc join code. (Wordmark "QUIZMATE" hiện tại là I-30.)
- Không letter-spacing âm cho body.
- Kiểm tra cắt dấu với `overflow: hidden` + `line-clamp`: thêm `padding-block: 0.1em`.
- Độ dài dòng tối đa 72ch cho đề bài và giải thích.

## Copy

- UI copy hiện là tiếng Anh, nội dung quiz tiếng Việt. Giữ nguyên (không mở rộng i18n: ngoài phạm vi).
- Sentence case cho nút và tiêu đề ("Manage curriculum", không "Manage Curriculum", I-20).
