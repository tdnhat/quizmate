# QuizMate — Kế hoạch Nâng cấp UI/UX (Frontend V2)

> [!NOTE]
> Kế hoạch này được lập từ phiên khảo sát trực tiếp bản deploy trên Azure Static Web Apps bằng `agent-browser` (chế độ headless, tài khoản Admin) trên cả **Desktop (`1280×800`)**, **Mobile (`375×812`)**, **Light & Dark mode**, kết hợp quét mã nguồn `frontend/src` bằng `unslop-anything` (`detect.js` — 46 điểm cần xử lý) và đối chiếu với hệ thống thiết kế Astryx (`../kb/architecture/frontend-design-system.md`).

---

## 1. Chẩn đoán tổng quan (Executive Diagnosis)

QuizMate đã có nền tảng kiến trúc V2 khá sạch (React + Tailwind 4 semantic tokens + `@astryxdesign/core`), đặc biệt ở **Light mode** bố cục rõ ràng và dễ đọc. Tuy nhiên, khi đi qua từng luồng thực tế bằng mắt người dùng và cây Accessibility, có **4 nhóm vấn đề cốt lõi** đang làm giảm trải nghiệm và độ tin cậy của sản phẩm:

1. **Lỗi chức năng/hiển thị chặn trải nghiệm (P0)**:
   - **Landing page (`/`)**: Các section bên dưới Hero bị ẩn hoàn toàn (`opacity: 0`) do hiệu ứng scroll-reveal (`whileInView`), tạo ra khoảng trống đen kéo dài hàng nghìn pixel; banner CTA cuối trang chỉ là khối màu cyan rỗng chữ; ảnh mockup sản phẩm trong Hero vẫn là UI cũ ("Categories", "Reports", "Enter PIN").
   - **Nút chết (Dead control) trên Header**: Nút chuông `Notifications` ([app-header.tsx](../frontend/src/layouts/app-layout/app-header.tsx)) không có `onClick` hay popover — bấm vào không có bất kỳ phản hồi nào.
   - **Mobile thiếu luồng cốt lõi**: Trên màn hình `375×812`, ô nhập **Join code** và nút **Create** bị ẩn hoàn toàn (`hidden md:flex`) và cũng không xuất hiện trong menu mobile — người dùng điện thoại không thể vào phòng live từ thanh điều hướng.
   - **Card & Table bị cắt nội dung (Overflow / Clipping)**:
     - Badge `Published` trên Quiz Card ở `/library` bị cắt cụt (`Pub` trên desktop, `Publishec` trên mobile).
     - `Card` ([card.tsx](../frontend/src/shared/ui/card.tsx)) có `py-6` cố định khiến mọi Quiz Card có ảnh bìa/thumbnail bị hở một khoảng trống 24px phía trên và dưới.
     - Bảng `Curriculum Management` trên mobile bị tràn ngang, cắt mất tên môn và giấu hoàn toàn cột `Grade`, `Topics`, `Status`, `Actions` mà không có chỉ báo cuộn hay giao diện dạng card.
   - **Accessibility bị rò rỉ từ wrapper Astryx**: [input.tsx](../frontend/src/shared/ui/input.tsx) gán `label={ariaLabel ?? placeholder ?? 'Input'}` khiến screen reader đọc tên trùng/rác như `"Username Input"`, `"Email Input"`, `"Current password Input"`, `"Checkbox Public quiz"`.

2. **Hệ thống thị giác & Dark mode chưa tinh tế (P1)**:
   - Không có nút chuyển **Light / Dark / System** — người dùng bị ép theo OS `prefers-color-scheme`.
   - Trong Dark mode, `--brand` (`cyan-300`) được dùng cho mọi tiêu đề H1/H2 (`Home`, `All Quizzes`, `My Library`, `Account Settings`, `Create Quiz`) gây cảm giác chói/neon và thiếu đồng nhất (riêng `Curriculum Management` lại dùng chữ trắng `text-text-primary`).
   - Toast `"Signed in successfully"` xuất hiện ở `top-center` đè trực tiếp lên ô nhập `Join a session?` trên header.
   - Click logo QuizMate khi đã đăng nhập lại đá người dùng về trang marketing `/` thay vì `/home` ([app-header.tsx](../frontend/src/layouts/app-layout/app-header.tsx)).

3. **Mật độ thông tin & Ergonomics các màn hình chuyên sâu (P2)**:
   - **Subject Cards (`/home`, `/subjects`)**: Toàn bộ 12 thẻ đều bị cắt cụt giống nhau (`Mathematics - Grade 1 (VN-...`), lặp lại `Grade 1` ở dòng dưới, và lặp cùng một icon mũ tốt nghiệp trong ô vuông màu.
   - **Quiz Studio (`/quizzes/create`)**:
     - Mỗi câu hỏi mở sẵn toàn bộ trường nâng cao (`Topic`, `Cognitive level`, `Time limit`, `Audio URL`), làm form quá dài khi tạo 10–20 câu.
     - Câu hỏi `Single Choice` lại dùng checkbox vuông thay vì radio button.
     - Thanh action (`Save Draft`, `Publish`) không sticky khi cuộn xuống dưới danh sách câu hỏi.
   - **Quiz Detail (`/quizzes/:id`)**:
     - Lỗi ngữ pháp số ít/số nhiều (`1 questions`, `1 completions`, `1 Qs`).
     - Leaderboard mặc định hiện badge `"Not live: reload for new scores"` khi vào trực tiếp từ danh sách (do `useRealtime` chưa chủ động kết nối).
     - Khu vực Reviews khi 0 đánh giá vẫn chiếm ~180px cho biểu đồ 5 thanh rỗng + câu `"Be the first to leave a review"` nhưng không có nút hành động hoặc giải thích lý do ẩn nút.
   - **Admin Curriculum (`/admin/curriculum`)**:
     - Cột `Order` hiện toàn số `1 ↑ ↓` cho cả 15 dòng khi chưa lọc theo Grade (vì thứ tự theo từng Grade), dễ gây nhầm lẫn.
     - Badge màu cạnh tên môn chỉ hiện chữ `Blue` xám thay vì chấm màu trực quan hoặc ẩn nếu không có nghĩa.
   - **Account Settings (`/settings`)**: Nút `Remove` ảnh đại diện vẫn bật dù chưa có ảnh tải lên.

4. **Chất lượng mã UI & Copy theo `unslop-anything` (P3)**:
   - 5 ảnh avatar giả từ `api.dicebear.com` trong `testimonials.const.ts` trên Landing page.
   - Copy lỗi chung chung kiểu `"Oops! Page not found"`, `"Something went wrong. Please try again."`.
   - Hiệu năng CSS/Motion: 8 chỗ `transition-all`, 4 chỗ `animate-layout`, 5 chỗ thiếu `prefers-reduced-motion`, 1 chỗ bỏ focus ring ở `tag-input.tsx`.

---

## 2. Lộ trình nâng cấp theo giai đoạn (Phased Upgrade Plan)

Mọi thay đổi đều giữ nguyên kiến trúc V2 (`shared/ui` trên Astryx, semantic tokens trong `theme.css`), không phá vỡ route, quyền truy cập, hợp đồng REST/SignalR hay business logic.

### Phase 1 — Sửa lỗi chặn trải nghiệm & Khả năng truy cập (P0 — Quick Wins, tác động cao nhất) ✅ Đã triển khai

> Trạng thái: Đã hoàn tất trên nhánh `feat/ui-ux-upgrade` (commit `605e20c`).

| Hạng mục | Phạm vi file | Nội dung nâng cấp |
|---|---|---|
| **1.1 Sửa Landing Page blank void, dead code & Hero preview** | `frontend/src/features/landing/` | - Gỡ cơ chế ẩn `opacity: 0` phụ thuộc scroll để Features & CTA luôn hiển thị ngay và tôn trọng `prefers-reduced-motion`.<br>- Thay ảnh mockup Hero PNG tĩnh (UI cũ) bằng **bản preview tương tác nhẹ bằng HTML/CSS** mô phỏng một phiên live session đúng giao diện V2 (tự ăn theo Light/Dark mode).<br>- Dọn bỏ các file dead code V1 không còn được render (`TestimonialsSection.tsx`, `PricingSection.tsx`, `testimonials.const.ts`, `embla-carousel/` — đồng thời xử lý triệt để 5 cảnh báo `placeholder-content` từ `dicebear`). |
| **1.2 Dọn Header & Mở khóa Mobile core flows** | [app-header.tsx](../frontend/src/layouts/app-layout/app-header.tsx), [toaster.tsx](../frontend/src/shared/notify/toaster.tsx), [discover.container.tsx](../frontend/src/features/discover/containers/discover.container.tsx), [join-code-form.tsx](../frontend/src/shared/ui/join-code-form/join-code-form.tsx) | - Đổi link logo khi đã đăng nhập trỏ về `/home` (khách mới về `/`).<br>- **Gỡ hẳn** nút `Notifications` chết cho tới khi có tính năng thông báo backend.<br>- Thêm ô nhập **Join code** và nút **Create Quiz** ngay đầu Mobile menu drawer, đồng thời đặt thanh Join gọn ở đầu trang `/home` trên mobile để người chơi vào phòng bằng 1 chạm.<br>- Chuyển `AppToaster` từ `top-center` sang `bottom-right` để không che ô Join code trên header. |
| **1.3 Sửa Card padding & Badge clipping** | [quiz-card.view.tsx](../frontend/src/features/quizzes/views/quiz-card.view.tsx), [subject-quiz-card.view.tsx](../frontend/src/features/curriculum/views/subject-quiz-card.view.tsx) | - Thêm `gap-0 py-0` trên `Card` chứa ảnh đầu trang để ảnh bìa nằm sát mép trên.<br>- Thêm `min-w-0` và `shrink-0` trên hàng metadata (Difficulty + Subject + Status badge) để tên môn tự truncate và Status badge (`Published`/`Draft`) không bao giờ bị cắt chữ. |
| **1.4 Sửa Accessibility wrapper cho Astryx Input & Checkbox** | [input.tsx](../frontend/src/shared/ui/input.tsx), [checkbox.tsx](../frontend/src/shared/ui/checkbox.tsx) | - Sửa logic `label` fallback để không sinh nhãn rác `"Input"` hoặc `"Checkbox"` khi đã có `<FormField>` label.<br>- Ghi nhận `tag-input.tsx` (`focus-removed`) là false positive vì wrapper đã có `focus-within:ring`. |

---

### Phase 2 — Chuẩn hóa Hệ thống Thiết kế, Dark Mode & Navigation (P1) ✅ Đã triển khai

> Trạng thái: Đã hoàn tất trên nhánh `feat/ui-ux-upgrade` (commit `e812219`). Ghi chú triển khai:
> - **2.1**: `shared/theme` (`useThemePreference`, key `quizmate-theme`, đồng bộ giữa các tab) truyền `mode` vào `<Theme>` của Astryx; script pre-paint trong `index.html` chống nháy sáng. `ThemeModeControl` (Astryx `SegmentedControl`) đặt trong User menu (icon-only) và card **Appearance** ở `/settings`.
> - **2.2**: Mọi H1/H2 trang và `CardTitle` ở Settings dùng `text-text-primary`; `--brand` dark đổi `cyan-300 → cyan-400`, `--brand-hover` `cyan-200 → cyan-300`.
> - **2.3**: Composite `shared/ui/page-header` (breadcrumbs, eyebrow, icon, titleAddon, actions, `isLoading`) dùng ở Home, Subjects, Subject detail, Quizzes, All quizzes, Library, Quiz Studio, Curriculum Management, Session report, Settings. Nút header đổi thành **Create quiz**; nút Create trong Library chỉ hiện trên điện thoại. Heading `/subjects` đổi thành "Featured" / "Browse all". Host session chỉ đổi màu tiêu đề (bố cục action giữ nguyên).
> - **2.4**: `layouts/app-layout/nav-groups.ts` dùng chung cho rail và mobile drawer: Core / Admin / Account, nhóm Account + "Log out" ghim đáy trên Collapse.
> - Kiểm chứng: thêm hàng H1–H4 vào `frontend/VERIFICATION.md` (chưa chạy).


| Hạng mục | Phạm vi file | Nội dung nâng cấp |
|---|---|---|
| **2.1 Thêm Theme Switcher (Light / Dark / System)** | [theme.css](../frontend/src/styles/theme.css), [app.tsx](../frontend/src/app/app.tsx), [app-header.tsx](../frontend/src/layouts/app-layout/app-header.tsx), `features/account/` | Lưu tuỳ chọn theme trong `localStorage` (`color-scheme: light`, `dark`, hoặc `light dark`), đặt nút chuyển nhanh trong User menu và Settings. |
| **2.2 Tinh chỉnh Dark Mode & Phân cấp Typography** | [theme.css](../frontend/src/styles/theme.css), các page header | - Chuẩn hóa toàn bộ H1/H2 trang sang `text-text-primary` (thay vì `text-brand` neon trên Dark mode); dành `--brand` cho CTA chính, active state và liên kết.<br>- Dịu sắc độ `--brand` trong dark mode (từ `cyan-300` chói sang `cyan-400` cân bằng hơn, vẫn đảm bảo tương phản WCAG AA ≥ 4.5:1). |
| **2.3 Chuẩn hóa Page Header & Breadcrumb** | `layouts/`, `library`, `curriculum-management`, `quiz-studio`, `subjects` | - Tạo composite `PageHeader` thống nhất (Breadcrumb + Title + Subtitle + Primary Action).<br>- Tránh lặp nút `Create` ở cả navbar và page header cùng lúc (hoặc làm rõ vai trò).<br>- Loại bỏ heading lặp (`Subjects` → `All Subjects`). |
| **2.4 Phân nhóm Sidebar Navigation** | [navigation-rail.tsx](../frontend/src/layouts/app-layout/navigation-rail.tsx) | Tách rõ 3 nhóm bằng divider/nhãn nhỏ: **Core** (`Home`, `Subjects`, `Quizzes`, `Library`), **Admin** (`Manage Curriculum` — chỉ hiện với Admin), và **Account** (`Settings`, `Logout` gắn gần đáy trên nút `Collapse`). |

---

### Phase 3 — Nâng cấp Ergonomics các màn hình nghiệp vụ & Mobile Responsive (P2) ✅ Đã triển khai

> Trạng thái: Đã hoàn tất trên nhánh `feat/ui-ux-upgrade` (commit `e812219`). Ghi chú triển khai:
> - **3.1**: `pluralize()` trong `lib/format.ts` cho mọi nhãn đếm. Subject Card: `curriculum/utils/subject-display-name.utility.ts` tách tên dạng `"Mathematics - Grade 1 (VN-MOET)"` (chỉ khi hiển thị, có unit test); thanh màu theo `colorPreset` (`shared/ui/color-swatch`) thay icon mũ lặp lại. Quiz Card không ảnh bìa: placeholder `h-36 → h-20`; Discover card thêm `gap-0 py-0`.
> - **3.2**: Toggle **More options** cho Topic / Cognitive level / Time limit / Audio URL (tự mở khi có lỗi trong đó, hiện "N set" khi đã điền). `shared/ui/radio.tsx` cho Single Choice và True/False. Không dùng `position: sticky` vì `main` có `overflow-y-auto` và cha có `overflow-hidden`; thay vào đó là thanh nổi `StudioActionBarView` (giữa đáy màn hình, tránh toast ở góc phải) hiện ra khi header cuộn khuất (IntersectionObserver).
> - **3.3**: `useQuizLeaderboard` kết nối hub dùng chung trước khi subscribe (subscription gắn với connectionId). Khi 0 review: ẩn khối summary và nút ở header, empty state ghi rõ lý do theo luật backend (chủ quiz không review được, phải hoàn thành quiz trước) và có nút "Write a review" cho người đủ điều kiện.
> - **3.4**: Chỉ cho reorder khi đã lọc theo một Grade (kèm dòng hướng dẫn), color swatch có nhãn thay chữ "Blue", `DataTable` có thêm `mobileLayout="cards"` + `cardRole` theo cột.
> - **3.5**: Select lọc `w-full sm:w-*`; tab Library là một hàng cuộn ngang.
> - **3.6**: `account/utils/avatar.utility.ts` phản chiếu `AppUser.HasDefaultAvatar` (avatar mặc định `ui-avatars.com`) để ẩn nút Remove.
> - Kiểm chứng: thêm hàng I1–I10 và sửa G3 trong `frontend/VERIFICATION.md` (chưa chạy).


| Hạng mục | Phạm vi | Nội dung nâng cấp |
|---|---|---|
| **3.1 Subject & Quiz Cards giàu thông tin hơn** | `features/discover/`, `features/curriculum/`, `features/quizzes/` | - **Subject Card**: Tách riêng tên môn (`Mathematics`), badge Curriculum (`VN-MOET` / `US-K12`) và `Grade 1` thành metadata rõ ràng — không bị cắt cụt `Mathematics - Grade 1 (VN-...`. Bỏ kiểu lặp icon mũ tốt nghiệp giống hệt nhau.<br>- **Quiz Card**: Sửa số ít/số nhiều (`1 question` / `2 questions`), giảm chiều cao hộp placeholder icon khi quiz không có ảnh bìa để hiện được nhiều quiz hơn trên một màn hình. |
| **3.2 Quiz Studio — Soạn đề nhanh & gọn** | `features/quiz-studio/` | - Gom các trường nâng cao của mỗi câu hỏi (`Topic`, `Cognitive level`, `Time limit`, `Audio URL`) vào một toggle **"More options"** thu gọn mặc định.<br>- Dùng **Radio button** cho `Single Choice` và **Checkbox** cho `Multiple Choice`.<br>- Làm thanh hành động (`Save Draft`, `Publish`, trạng thái draft) **sticky** ở đầu hoặc cuối viewport khi danh sách câu hỏi dài.<br>- Trên mobile: sắp xếp filter/buttons đều `w-full` và rõ phân cấp. |
| **3.3 Quiz Detail — Realtime, Reviews & Copy** | `features/quizzes/`, `features/leaderboards/`, `features/reviews/` | - Sửa pluralization (`1 question`, `1 completion`).<br>- Kết nối SignalR chủ động khi vào Quiz Detail để Leaderboard hoạt động live thực sự (chỉ hiện `"Not live"` khi mất kết nối thật).<br>- Thu gọn khu vực Reviews khi 0 đánh giá (không hiển thị khối biểu đồ 5 thanh rỗng 0.0 chiếm chỗ); hiển thị rõ nút `"Write a review"` hoặc lý do không thể đánh giá (ví dụ: tác giả quiz). |
| **3.4 Admin Curriculum — Bảng quản trị & Mobile view** | `features/curriculum-management/` | - Ẩn hoặc vô hiệu hóa nút sắp xếp `↑ ↓` khi đang xem hỗn hợp nhiều Grade (kèm tooltip `"Filter by a grade to reorder"`), chỉ bật reorder khi đã lọc theo Grade cụ thể.<br>- Thay badge chữ `"Blue"` bằng một color dot/swatch thực tế.<br>- Trên mobile (`< 768px`): chuyển bảng sang **stacked card list** hiển thị đủ Subject, Grade, Topics, Status và nút Actions (không bị cắt ngang). |
| **3.5 Mobile Filter Bar & Tabs** | `features/quizzes/`, `features/library/`, `features/curriculum/` | - Cho toàn bộ dropdown lọc full-width (`w-full`) trên mobile.<br>- Trên `/library` mobile: dùng thanh tab cuộn ngang (`overflow-x-auto whitespace-nowrap`) thay vì lưới 2×2 chật chội. |
| **3.6 Account Settings** | `features/account/` | Disable hoặc ẩn nút `Remove` avatar khi người dùng chưa tải ảnh đại diện lên. |

---

### Phase 4 — Hoàn thiện Polish, Copy & Hiệu năng CSS (P3) ✅ Đã triển khai

> Trạng thái: Đã hoàn tất trên nhánh `feat/ui-ux-upgrade`. Ghi chú triển khai:
> - **4.1**: Copy mới cho 404, 403, error boundary ("This page stopped working" + "Reload page"), `LoadError` mặc định, `API_ERROR_MESSAGES.serverError` / `businessFallback`; chuỗi gom vào `UI_MESSAGES`. Bỏ dòng "contact support" (không có kênh hỗ trợ). Login/Register thêm `meta.skipGlobalError` để lỗi chỉ hiện một lần (inline), Register hiện cả lỗi không phải `ApiError`.
> - **4.2**: Quy tắc `prefers-reduced-motion` toàn cục trong `tailwind.css` (trừ `.animate-spin`) phủ dropdown, popover, sheet, sidebar; `transition-all` cuối cùng (`routed-tabs`, `sidebar` rail) đổi sang thuộc tính cụ thể; `PageLoader` bỏ 3 chấm nhảy, dùng spinner + chữ "Loading..."; toast cảnh báo dùng icon thay emoji. Giữ nguyên: animation độ rộng của sidebar (cần cho collapse; đã tắt khi reduce motion), font Inter (quyết định thương hiệu), `tag-input` focus (false positive).
> - **4.3**: `npm run check` qua toàn bộ: lint 0 lỗi, 89/89 test, `check:tailwind` (baseline thu về `{}` sau khi Phase 1 xoá Pricing/Testimonials), build. `kb.py generate` cập nhật `areas.json` / `components.json`; `kb.py check` không chạy được vì máy thiếu PyYAML. Kiểm tra trình duyệt chỉ làm được các trang công khai (không có API local): xem hàng J1–J3 trong `VERIFICATION.md`. Các hàng cần đăng nhập (H1–H4, I1–I10, J4–J5) chưa chạy.


| Hạng mục | Phạm vi | Nội dung nâng cấp |
|---|---|---|
| **4.1 Cải thiện Error & Empty Copy** | [not-found.page.tsx](../frontend/src/layouts/pages/not-found.page.tsx), [api-error.ts](../frontend/src/shared/api/api-error.ts), [ui-messages.const.ts](../frontend/src/shared/ui/ui-messages.const.ts) | Thay `"Oops! Page not found"` và `"Something went wrong"` bằng thông báo rõ nguyên nhân + bước tiếp theo (Retry / Back to Home). |
| **4.2 Tối ưu CSS Motion & Reduced Motion** | Các file gắn cờ từ `detect.js` | Thay các chỗ `transition-all` bằng `transition-colors` hoặc `transition-[transform,opacity]`; bổ sung `motion-reduce:` cho các animation; bỏ `hover-scale` / `glow-shadow` / `decorative-pulse` thừa. |
| **4.3 Kiểm chứng & Cập nhật `VERIFICATION.md`** | [VERIFICATION.md](../frontend/VERIFICATION.md) | Chạy lại kiểm chứng bằng `agent-browser` (Desktop `1280×800` + Mobile `375×812`, Light + Dark), chạy `detect.js`, và cập nhật bảng kết quả vào `frontend/VERIFICATION.md`. |

---

## 3. Các quyết định thiết kế đã chốt (từ phiên `/grill-me`)

| Nhánh thiết kế | Quyết định đã thống nhất |
|---|---|
| **Chiến lược triển khai** | Chốt đầy đủ cả 4 Phase, triển khai cuốn chiếu từng Phase (xong Phase nào kiểm chứng Phase đó). |
| **Theme & Light/Dark** | Mặc định theo hệ điều hành (`System`), thêm nút chuyển nhanh `Light / Dark / System` trong User menu và Settings. |
| **Typography & Brand (Dark)** | Chuẩn hóa toàn bộ H1/H2 về `text-text-primary`; dành `--brand` cho CTA chính, active nav, liên kết; dịu `--brand` ở Dark mode sang `cyan-400`. |
| **Header & Toast** | Gỡ nút `Notifications` chết; logo khi đã đăng nhập trỏ về `/home`; chuyển `AppToaster` sang `bottom-right`. |
| **Mobile Join & Create** | Đặt ô nhập Join code + nút Create Quiz đầu Mobile drawer, đồng thời thêm thanh Join gọn ở đầu trang `/home` trên mobile. |
| **Landing Page (`/`)** | Gỡ `opacity: 0` phụ thuộc scroll; thay ảnh PNG Hero bằng **preview tương tác nhẹ HTML/CSS** của live session; dọn dead files (`TestimonialsSection`, `PricingSection`, `testimonials.const.ts`). |
| **Subject & Quiz Cards** | Subject Card tách rõ tên môn + badge Curriculum + Grade và bỏ icon lặp; Quiz Card bỏ `py-6` thừa, đặt Status badge không bị cắt và thu gọn vùng ảnh bìa mặc định khi không có thumbnail. |
| **Quiz Studio** | Gom trường nâng cao từng câu hỏi vào toggle `"More options"`; đổi Single Choice sang Radio button; làm sticky thanh hành động `Save Draft / Publish`. |
| **Quiz Detail** | Tự kết nối SignalR cho Leaderboard; thu gọn khối 0 review + hiển thị lý do rõ ràng nếu không thể đánh giá; sửa pluralization (`1 question`, `1 completion`). |
| **Admin Curriculum** | Mobile (`<768px`) chuyển bảng thành stacked card list; ẩn/vô hiệu hóa `↑ ↓` khi chưa lọc theo 1 Grade cụ thể; thay badge chữ `"Blue"` bằng chấm màu trực quan. |
