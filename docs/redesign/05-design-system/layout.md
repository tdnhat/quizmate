# Layout

## Spacing

Base 4px. Thang: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Semantic: `inline.xs/sm`, `stack.sm/md/lg`, `section`, `page.x`.

## Breakpoints

| Tên | Min width | Thiết bị kiểm thử | Navigation |
| --- | --- | --- | --- |
| mobile | 0 | 390×844 | Bottom nav (≤5 mục theo persona) + drawer "More" |
| tablet | 768 | 768×1024 | Rail thu gọn (icon + tooltip, 64px) |
| laptop | 1024 | — | Rail mở rộng 240px |
| desktop | 1280 | — | Rail 240px |
| wide | 1440 | 1440×900 | Rail 240px, nội dung không giãn quá container |

Hiện trạng: tablet rail mở rộng chiếm ~33% (I-22); mobile chỉ có drawer 14 mục (I-21).

## Grid & container

| Template | Container | Grid |
| --- | --- | --- |
| Reading/form (settings, studio form, detail) | max 960px | 8 cột desktop |
| Data (table, library, admin, dashboard) | max 1280px | 12 cột desktop, 8 tablet, 4 mobile |
| Focus (take quiz, assignment) | max 720px, không rail | 1 cột, action bar dưới |
| Play (lobby, participate) | max 1080px, không rail | 2 cột desktop (code + participants) |

Gutter 16 (mobile) / 24 (tablet+). Lề trang 16 / 24 / 32.

## Vùng cố định

- App header 56px; sticky action bar (studio, take quiz) 64px, nền `background.sunken`, `elevation.raised`.
- Nội dung có sticky bar phải có `padding-bottom` ≥ chiều cao bar + 16px (sửa I-13) và `scroll-padding` để focus không bị che (WCAG 2.4.11).
- Bottom nav mobile 64px + `env(safe-area-inset-bottom)`.

## Touch target

Tối thiểu 44×44 cho hành động chính trên mobile; tuyệt đối không dưới 24×24 (WCAG 2.5.8). Answer option ≥56px cao.
