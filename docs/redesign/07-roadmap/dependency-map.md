# Dependency map

```mermaid
flowchart LR
  M101[M1-01 tokens] --> M102[M1-02 fonts] & M103[M1-03 spacing/motion/focus] & M104[M1-04 ô li]
  M101 & M102 & M103 & M104 --> M201[M2-01 controls]
  M201 --> M202[M2-02 PageHeader] & M203[M2-03 Tabs] & M204[M2-04 ListRow] & M205[M2-05 DataTable list] & M206[M2-06 Empty/Error] & M207[M2-07 Overflow+Confirm]
  M202 & M203 & M204 & M205 & M206 & M207 --> M301[M3-01 Rail nhóm]
  M301 --> M302[M3-02 Skeleton shell] & M303[M3-03 Header gọn] & M304[M3-04 Tablet/mobile nav]
  M201 --> M401[M4-01 Auth]
  M104 --> M402[M4-02 Landing] & M503[M5-03 Results] & M504[M5-04 Play/lobby]
  M302 & M303 & M304 --> M501[M5-01 Focus layout] --> M502[M5-02 Phím tắt + map]
  M204 --> M505[M5-05 Home] & M506[M5-06 Subjects/detail]
  M202 & M207 --> M601[M6-01 Studio] & M602[M6-02 Bank/matrix] & M701[M7-01 Classrooms] & M703[M7-03 Family/assign/settings]
  M203 --> M603[M6-03 Library]
  M101 --> M702[M7-02 Learning/heatmap]
  M205 --> M704[M7-04 Admin]
  M101 --> M305[M3-05 Logomark ô li]
  BE01[BE-01 API retry missed] --> M507[M5-07 Retry missed UI]
  M501 & M503 --> M507
  BE02[BE-02 API display name] --> M705[M7-05 Tên học sinh]
  M704 --> M705
  M501 & M503 & M504 & M505 & M601 & M701 & M704 --> M801[M8-01 Responsive] & M802[M8-02 A11y]
  M801 & M802 --> M901[M9-01 Visual regression] --> M902[M9-02 Chạy RT]
```

## Đường găng

M1-01 → M2-01 → M3-01 → M3-02/03/04 → M5-01 → M8 → M9. Chặn lớn nhất: map token ui-sdk (M1-01/M2-01).

## Có thể song song

- BE-01 và BE-02 (backend) chạy song song với M1–M3 ngay khi spec contract được review.

- Sau M2-01: M4-01, nhánh M1-04 (M4-02, M5-03, M5-04), M7-02.
- Sau M2-*: M6 và M7 độc lập nhau (khác feature folder).
