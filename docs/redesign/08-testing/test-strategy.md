# Test strategy

## Ba tầng

| Tầng | File | Khi chạy | Trạng thái |
| --- | --- | --- | --- |
| Baseline (BT) | [baseline-test-cases.md](baseline-test-cases.md) | Trên sản phẩm hiện tại, trong phiên audit | 34 test: 27 Passed, 6 Blocked, 1 Not run |
| Redesign acceptance (RT) | [redesign-test-cases.md](redesign-test-cases.md) | Sau mỗi milestone implement | 56 test, tất cả **Pending Implementation** |
| Prototype (PT) | cuối [redesign-test-cases.md](redesign-test-cases.md) | Trên prototype HTML độc lập | 3 test, Passed |

## Nguyên tắc

- *Passed* chỉ khi đã chạy và quan sát đúng kỳ vọng. Không suy diễn.
- Không tạo/xoá dữ liệu production khi test baseline. RT chạy trên môi trường local/test (README: Docker stack).
- Evidence: ảnh chụp, giá trị DOM/accessibility tree; lưu `08-testing/evidence/` khi implement.
- Credential không xuất hiện trong test case, evidence hay log.

## Loại test RT

| Mã | Phạm vi |
| --- | --- |
| RT-Rxx | Một test acceptance/route theo spec (layout, state, AC) |
| RT-F01..F06 | Flow đầu-cuối (làm bài, host, join, tạo quiz, lớp học, gia đình) |
| RT-X01..X10 | Xuyên suốt: token, contrast, focus, reduced motion, reflow 390, target size, keyboard, theme light/dark, tiếng Việt, consistency rules |

## Công cụ đề xuất khi implement

- Vitest + Testing Library (đã có trong repo) cho component states.
- Playwright hoặc pane browser cho flow & screenshot ở 390/768/1440.
- axe-core cho a11y tự động; kiểm tra thủ công bàn phím + screen reader (NVDA/VoiceOver) với nội dung tiếng Việt.
- Visual regression: so ảnh cùng viewport với baseline `01-discovery/screenshots`.

Ma trận truy vết route ↔ issue ↔ task ↔ test: [traceability-matrix.md](traceability-matrix.md).
