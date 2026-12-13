# Navigation

## Theo breakpoint

| Breakpoint | Thành phần | Chi tiết |
| --- | --- | --- |
| ≥1024 | NavigationRail 240px | Nhóm Learn / Teach / Create / Admin có nhãn nhóm; mục active `aria-current=page` |
| 768–1023 | Rail thu gọn 64px | Icon + tooltip; nút mở rộng tạm thời (overlay) |
| <768 | BottomNav + drawer "More" | 4 mục theo persona + More (Q3 đã duyệt) |

### Bottom nav theo persona (PO đã duyệt Q3, 2026-12-13)

| Persona | Mục 1 | Mục 2 | Mục 3 | Mục 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Student | Home | Quizzes | Assignments | My learning | More |
| Teacher | Home | Classrooms | Library | Create | More |
| Parent | Home | Family | Quizzes | My learning | More |
| Admin | Home | Manage quizzes | All results | Library | More |

Persona nhiều vai trò: bottom nav theo `defaultPersona` của user (dữ liệu sẵn có, Q8 đã duyệt); Admin luôn có nhóm Admin trong More. Người chỉ có role Admin dùng hàng Admin.

## Header

- Trái: wordmark (link /home), breadcrumb ở tablet+ do PageHeader đảm nhiệm, không lặp ở header.
- Giữa: **bỏ** nhãn "Join a session? Enter join code:" (I-05). Join code compact (input + nút) ở desktop; mobile chuyển vào Home (JoinTicket) và More.
- Phải: Create quiz (chỉ khi có quyền), avatar menu (Settings, Theme, Sign out).
- Khi session đang resolve: skeleton, không hiển thị Log in/Register (I-01, M3-02).

## Layout đặc biệt

| Layout | Route | Điều hướng |
| --- | --- | --- |
| Focus | R29, R20 | Header tối giản: nút "Exit" (kích hoạt leave guard hiện có), tên quiz, timer; không rail; action bar dưới |
| Play | R02, R03, R32 | Logo + "Leave" (participant) / "End session" (host, ConfirmDialog); không rail |
| Auth | R04, R05, R09 | Logo + 1 cột form |
| System | R38, R39 | Logo + thông điệp + 1 hành động về Home |

## Flow đề xuất: làm bài

```mermaid
flowchart LR
  D[Quiz detail] -->|Start quiz| T[Focus layout Q1]
  T -->|A–D / click| T
  T -->|→ / Next| T2[Qn]
  T2 -->|Câu cuối: Review & submit| R[Review sheet: map câu, chưa trả lời, flagged]
  R -->|Submit| C{Còn câu trống/flag?}
  C -->|Có| CD[ConfirmDialog hiện có]
  C -->|Không| RES[Results]
  CD --> RES
  RES -->|Review mistakes| REV[Review đáp án, sai trước]
  RES -->|Retake| T
```

"Review & submit" gom hành vi submit hiện có (confirm khi còn câu trống/flag) vào cuối flow; không đổi logic chấm điểm.
