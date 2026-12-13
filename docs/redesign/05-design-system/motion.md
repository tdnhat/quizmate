# Motion

| Token | Giá trị | Dùng |
| --- | --- | --- |
| instant | 80ms | Press state |
| fast | 140ms | Hover, chọn đáp án, toggle |
| base | 200ms | Dialog/sheet vào, chuyển câu |
| slow | 320ms | Score bar fill ở trang kết quả |
| standard | cubic-bezier(.2,0,0,1) | Vào |
| exit | cubic-bezier(.3,0,1,1) | Ra |

## Quy tắc

1. Chuyển động phải trả lời "điều gì vừa xảy ra": chọn đáp án, chuyển câu, mở panel, kết quả.
2. Không animation vòng lặp trang trí (bỏ tên lửa/phi hành gia 404, I-25).
3. Không đếm số kiểu slot machine cho điểm; score bar fill 320ms một lần.
4. Không confetti mặc định. Có thể cân nhắc một hiệu ứng nhẹ khi passed (PO quyết, không bắt buộc).
5. `prefers-reduced-motion: reduce` → chỉ opacity, thời lượng ≤80ms, bỏ fill animation.
6. Realtime (participant join trong lobby): fade-in 140ms, **không** dịch chuyển layout của danh sách đã có.
7. Skeleton dùng shimmer tĩnh hoặc pulse opacity, tắt khi reduced motion.
