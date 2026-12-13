# Design review checklist

Dùng cho PO/design review và cho implementation agent trước khi bàn giao mỗi màn.

## Plan-level (review bộ tài liệu này)

- [x] Direction A được duyệt (Q13, 2026-12-13)
- [x] Từng mục Q1–Q12 trong [open-questions.md](open-questions.md) có quyết định (2026-12-13)
- [ ] Token & contrast ([colors.md](../05-design-system/colors.md)) được chấp nhận
- [ ] Thứ tự milestone ([milestones.md](../07-roadmap/milestones.md)) được chấp nhận
- [ ] Giới hạn coverage ([execution-report.md](../08-testing/execution-report.md)) được chấp nhận hoặc yêu cầu bổ sung (light theme, vai trò khác)

## Screen-level (mỗi màn khi implement)

- [ ] Đúng template và wireframe trong spec Rxx
- [ ] Đủ states: loading, empty, error, success, permission, offline nếu áp dụng
- [ ] 1 primary action; hành động phá huỷ trong overflow + confirm (CR-02)
- [ ] PageHeader + breadcrumb đúng (CR-01)
- [ ] Không dùng màu ngoài token; trạng thái có icon/chữ (CR-16)
- [ ] 390 / 768 / 1440 không vỡ, không cuộn ngang ngoài ý muốn
- [ ] Bàn phím: thứ tự focus, focus ring, Esc đóng overlay
- [ ] Contrast AA ở cả light và dark
- [ ] Tiếng Việt: dấu không bị cắt, line-height ≥1.5
- [ ] unslop-anything review: không có mục trong bảng anti-slop ([design-principles.md](../04-brand/design-principles.md))
- [ ] Route, guard, API, SignalR không đổi
- [ ] RT tương ứng chuyển từ Pending sang kết quả thật kèm evidence
