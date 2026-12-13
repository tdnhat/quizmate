# User flows (hiện trạng)

Các flow vẽ theo hành vi quan sát được và code route; bước nào không chạy thật được đánh dấu *(không chạy: tạo dữ liệu)*.

## F01 Duyệt → làm bài → kết quả (Student)

```mermaid
flowchart LR
  A[Home R08] --> B[Subjects R07] --> C[Subject detail R06] --> D[Quiz detail R12]
  A --> D
  D -->|Start quiz| E[Take quiz R29]
  E -->|Next/Back, flag| E
  E -->|Submit| F{Unanswered or flagged?}
  F -->|Yes| G[Confirm dialog O04]
  F -->|No| H[Results R31]
  G -->|Submit anyway| H
  G -->|Keep working| E
  E -->|Rời trang| I[Leave guard O05]
  H --> J[Review đáp án]
  H --> K[My learning R16 / Mistake notebook]
```

Submit tạo kết quả: *không chạy*. Đã chụp tới bước confirm và leave guard.

## F02 Host live session (Teacher)

```mermaid
flowchart LR
  A[Quiz detail R12] -->|Host| B[R30 tạo session khi mount]
  B --> C[Host lobby R32: code + QR + participants]
  C -->|≥1 participant| D[Start]
  D --> E[Câu hỏi live, SignalR]
  E --> F[Session report R37]
  A2[Classroom detail R23] -->|Start live quiz| B
```

R30: *không chạy (tạo session)*. Lobby R32 đã xem trên session có sẵn.

## F03 Guest join

```mermaid
flowchart LR
  A[Landing R01 / bất kỳ trang] -->|Nhập code| B[Join R02]
  B -->|Tên hiển thị| C[Participate R03: waiting]
  C --> D[Trả lời câu live] --> E[Kết quả cuối]
```

Join Room: *không chạy*.

## F04 Tạo & publish quiz

```mermaid
flowchart LR
  A[Create quiz R27] --> B{Cách tạo}
  B -->|Thủ công| C[Thêm câu hỏi]
  B -->|AI draft O01| C
  B -->|Import from bank| C
  C --> D[Save draft] --> E[Edit R28] --> F[Publish]
  F --> G[Library R25 / Quiz detail R12]
  H[Question bank R24] -->|Build from matrix O02| C
```

Save/Publish: *không chạy*.

## F05 Lớp học & assignment

```mermaid
flowchart LR
  A[Classrooms R22] --> B[Classroom detail R23]
  B --> C[Class assignments R21] -->|New assignment O10| D[Assignment detail R19]
  B --> E[Heatmap R17]
  S[Student: My assignments R18] --> D --> T[Take assignment R20] --> R[Kết quả]
```

## F06 Gia đình

```mermaid
flowchart LR
  P[Parent: Family R15] -->|Create invite code / child account O09| Q[Liên kết]
  K[Student: Family R15] -->|Accept invitation| Q
  C[Child account] --> U[Complete upgrade R04]
```

## F07 Học cá nhân

```mermaid
flowchart LR
  A[My learning R16] -->|Chọn subject| B[Tiến bộ theo topic]
  A --> C[Mistake notebook] --> D[Review detail R14] --> E[Làm lại quiz R29]
```

Flow đề xuất sau redesign: [navigation.md](../06-screen-designs/navigation.md).
