# Accessibility audit (WCAG 2.2 AA)

> Phạm vi: kiểm tra thủ công trong browser pane (accessibility tree qua `read_page`, computed style, bàn phím trên một số màn) + đọc code. **Không** chạy axe/Lighthouse và **không** thử screen reader thật. Kết quả là phát hiện sơ bộ, cần xác nhận bằng công cụ ở M8-02.

| Tiêu chí | Phát hiện | Bằng chứng | Mức |
| --- | --- | --- | --- |
| 1.4.1 Use of color | Pass/fail chỉ khác nhau bởi pill; điểm luôn màu brand | I-12, R31 | P2 |
| 1.4.3 Contrast (text) | Wordmark brand nhạt trên nền tối, tương phản thấp (chưa đo chính xác vì là ảnh/SVG) | I-30 | P3 |
| 1.4.11 Non-text contrast | Viền input chưa đo toàn bộ; palette đề xuất đặt `border.control` ≥3:1 | [colors.md](../05-design-system/colors.md) | Đề xuất |
| 1.4.10 Reflow | Bảng 699px trong vùng 357px ở mobile, cột hành động bị ẩn | I-04 | P1 |
| 1.3.1 Info & relationships | Heatmap dạng lưới màu: cần bảng thay thế (chưa xác minh hiện có hay không) | R17 | P2 |
| 2.4.3 Focus order | Không phát hiện lỗi trên các màn đã tab thử (take quiz, dialog) | BT trong [baseline](../08-testing/baseline-test-cases.md) | — |
| 2.4.6 Headings & labels | Header không nhất quán, có trang thiếu breadcrumb/tiêu đề cấp | I-16 | P2 |
| 2.4.11 Focus not obscured | Sticky action bar studio che input | I-13 | P1 |
| 2.5.8 Target size | Nav chip câu hỏi và icon button nhỏ; cần đo khi implement | R29 | P2 |
| 3.2.4 Consistent identification | Cùng icon cho nhiều đích khác nhau | I-20 | P2 |
| 3.3.1 Error identification | Not found có Retry vô nghĩa + toast trùng | I-03 | P1 |
| 3.3.2 Labels | Select rỗng không placeholder; dấu * ở form không submit | I-26, I-09 | P2 |
| 4.1.3 Status messages | Progress làm bài không có text trạng thái | I-29 | P2 |

## Yêu cầu cho redesign

1. Focus ring 2px + offset 2px, `focus.ring` token, mọi interactive.
2. `prefers-reduced-motion` được tôn trọng ([motion.md](../05-design-system/motion.md)).
3. Mỗi trạng thái có chữ/icon (CR-16).
4. Live region cho tiến độ làm bài, participant count, timer mốc 60s/10s.
5. Skip link; landmark `header/nav/main`.
6. Kiểm tra tiếng Việt với screen reader (VoiceOver/NVDA đọc dấu) ở M8-02.
7. Light theme phải đạt cùng tiêu chuẩn: hiện chưa xác minh được trên production.
