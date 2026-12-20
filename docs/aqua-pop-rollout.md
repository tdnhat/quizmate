# Đưa Aqua Pop vào toàn bộ QuizMate

**Trạng thái đề xuất.** Đích đến là dùng cùng ngôn ngữ hình ảnh và phản hồi tương tác từ trang đầu đến phòng thi, trên cả hai chế độ màu. Chỉ đóng kế hoạch khi [ma trận 50 route](aqua-pop-coverage.md) và các trạng thái ngoài route có bằng chứng. Không dùng số ảnh làm tỷ lệ hoàn thành.

## Phạm vi và chứng cứ

| Nguồn | Dùng để quyết định | Giới hạn |
|---|---|---|
| [Chuẩn Aqua Pop](aqua-pop.md), Gallery Aqua và Feedback | Màu, độ nổi, typography, chuyển động, phản hồi, biểu tượng | Bản mẫu có điểm, streak và thao tác lưu cục bộ. Không chuyển dữ liệu mẫu vào sản phẩm |
| Báo cáo A · AquaPop/index.html | 53 mục, 106 ảnh 1280×850 và 400×850. Kiểm kê route, ghi đè CSS, lỗi tải và chuyển hướng | Phiên giả lập và API bị chặn. Giá trị light-dark trong CSS không chứng minh chế độ tối đã chạy |
| Báo cáo B · Real/index.html | 236 ảnh trên 45 đường dẫn thực tế, 102 ảnh tối. 85 ảnh có dialog/menu/listbox trong DOM. API Docker, khách, Student, Teacher, Parent, Admin | Có thể có phần tử ẩn. Không suy ra 85 popup riêng. Chưa đối chiếu image với HEAD. Không dùng lỗi khởi tạo Parent đã biến mất sau chạy lại để kết luận lỗi sản phẩm |
| Đối chiếu mã nguồn | Router, theme, component và consumer, gồm thêm Progress trong Live Report | Các điểm chưa tái hiện gắn nhãn cần xác minh |

Hai báo cáo nằm trong thư mục bằng chứng cục bộ cùng cấp AquaPop và Real. Giữ ảnh ngoài Git. Tên ảnh bên dưới lấy từ báo cáo B. Đường dẫn mã trong kế hoạch tính từ `frontend/src` trừ khi ghi khác.

**Phạm vi thay đổi dự kiến.** Giao diện web, Gallery, trạng thái truy cập, các lớp nổi, biểu đồ, game shell và hai prototype phát triển. Giữ route, i18n, quyền, cấu trúc dữ liệu, cache, autosave, API, SignalR, điểm và logic làm bài. Không cần thay schema, backfill hoặc tạo endpoint. Không đưa dữ liệu streak mới vào kế hoạch. Các nội dung ngoài web như mẫu email chỉ kiểm tra điểm quay về giao diện.

**Luồng chuẩn để chống hồi quy.** Khách mở chi tiết bài qua `features/quizzes/containers/quiz-detail.container.tsx` → `useQuizById` → `features/quizzes/api/quizzes.api.ts` → GET /api/quizzes/{id} → QuizController.GetQuizById → GetQuizByIdQueryHandler → QuizQueryService.GetByIdAsync → truy vấn Quiz theo quyền đọc và PublishedId → TakeQuizResponse. Đây là thao tác đọc. UI không tự suy luận quyền từ màu badge, không tải bản nháp khi thiếu bản công bố. Giữ phân biệt tải, lỗi, không có quyền và liên kết cũ theo hành vi từng màn. Khi lưu bài hoặc đánh giá, đối chiếu dữ liệu sau phản hồi ở chi tiết, danh sách và thư viện, kể cả sau tải lại.

## Thứ tự và trách nhiệm

- P00 khóa phạm vi và dữ liệu. P01–P03 làm nền chung theo thứ tự. Tách mỗi phần thành thay đổi có thể kiểm tra riêng, không trộn đổi giao diện với refactor nghiệp vụ.
- P04–P05 xác nhận bằng luồng khách → đăng nhập → tìm bài → chi tiết. Sau P05, P06 làm bài và P07 soạn bài có thể tiến hành độc lập với contract đáp án đã chốt ở P03.
- P08 dùng kết quả P06 và bài công bố P07. P09 dùng phản hồi P06 và bài P07. P10 bắt đầu sau P04, kiểm tra chéo P07–P09. P11 dùng P03, P04 và P06. P12 chỉ đóng sau tất cả.
- Người phụ trách UI chung sở hữu P01–P03. Chủ từng feature sở hữu các màn và tác vụ liên quan. QA giữ ma trận, thiết kế duyệt ngoại lệ. Đây là phân công theo trách nhiệm, chưa gán người cụ thể.
- Mỗi phase giao phần UI tương ứng, ảnh trước/sau, danh sách consumer đã rà, ca lỗi và mục còn chặn. Nếu thay đổi dùng chung gây lỗi, hoàn nguyên riêng thay đổi đó và kiểm tra lại consumer. Không khôi phục dữ liệu nghiệp vụ để xử lý lỗi giao diện.

## P00 · Chốt đường cơ sở và dữ liệu thật

- [ ] Ghi commit, phiên bản API Docker, cấu hình theme, locale và kích thước vùng nội dung. Dùng `app/router.tsx`, `config/app-routes.ts`, `app/route-providers.tsx`, `frontend/VERIFICATION.md` và ma trận để lập danh sách. Đối chiếu đường dẫn có tham số, redirect, lazy route, trang DEV, tab không đổi URL và portal.
- [ ] Dùng các phiên agent-browser sạch, backend và database cục bộ thật. Xác nhận origin của API, đăng nhập và quyền. Không route intercept, không sửa response, không dùng ảnh A làm bằng chứng đạt. Tách hồ sơ khách, người chơi Live, từng vai trò và tài khoản nhiều persona.
- [ ] Chuẩn bị dữ liệu dùng riêng cho QA qua luồng hợp lệ. Cần bài công khai, riêng tư, nháp, đã sửa chưa xuất bản, có/không thời gian, ngưỡng, bìa hỏng, đủ sáu dạng câu, đánh giá, lớp, nhóm, bài giao, tài khoản con và lịch sử. Tạo riêng phiên Live cho mỗi lần thử. Chuẩn bị chủ đề Arcade thật và liên kết nâng cấp hợp lệ, đã dùng, hết hạn. Thiếu tiền đề thì ghi bị chặn.
- [ ] Tìm màu trực tiếp, utility raw, inline style, SVG fill/stroke, CSS riêng, chart, kích thước h-2, icon-only, native control, component SDK, portal và selector ghi đè. Ghi vị trí, lý do, consumer, owner và phase. Đối chiếu lại mỗi khi có file mới.

**Đạt khi** mỗi mục có chủ sở hữu, dữ liệu và điểm vào. Một lần truy cập Arcade bị chuyển sang Settings phải được ghi là chuyển hướng.

## P01 · Theme toàn ứng dụng và chuẩn đối chiếu

**Quyết định cập nhật.** Giữ cyan gốc trên mọi tab và màn sản phẩm. Loại bỏ override teal cục bộ ở Aqua Pop và Feedback. Các quy tắc khác giữ nguyên.

- [ ] Đồng bộ `--brand-default`, `--brand` và `--primary` tại cùng scope gốc, kiểm tra cả utility bg-primary, bg-brand-default, component SDK và portal. Đo computed background của nút primary khả dụng và màu token trên tab không có nút. Chuyển qua lại bảy tab không reload, sau đó mở URL trực tiếp và chuyển theme. Chỉ đóng P01 khi cả 14 tổ hợp tab/theme đều nhận đúng cặp cyan, bao gồm cả menu chuyển tab trên mobile.

File chính gồm `styles/theme.css`, `styles/tailwind.css`, `shared/theme/theme-preference.ts`, `frontend/index.html`, `app/ui-gallery.page.tsx`, `app/aqua-gallery.tsx`.

| Vai trò token | Sáng | Tối | Dùng tại |
|---|---|---|---|
| brand-default, focus-ring | #007595 | #21D4EB | CTA, lựa chọn, focus |
| brand-strong | #005A73 | #5EC8DD | hover, nhấn |
| brand-edge | #00516B | #07869E | cạnh nổi |
| brand-subtle | #DDF7FC | #0B3540 | nền chọn, nav |
| brand-on-subtle | #00475B | #5EC8DD | chữ và icon trên nền chọn |
| border-control | #68848A | #819EA8 | input, select, secondary |

- [ ] Chuyển giá trị từ vùng `data-ui-gallery` dòng 327–339 vào nguồn chung dòng 43–51. Rà `brand-accent`, `text-on-brand`, alias brand, primary, accent, muted, info, input, ring, sidebar, chart và ánh xạ Tailwind/SDK. Không thay hàng loạt mọi cyan, xanh lá hay đỏ. Chốt riêng chữ trắng trên cyan sáng và chữ mực trên cyan nhạt của dark mode.
- [ ] Rà lớp nền trang, bề mặt thẻ, muted, raised, overlay, backdrop, separator, border, chữ phụ, placeholder, disabled, link, highlight, selection và scrollbar. Dùng token hiện có khi chuẩn chưa chỉ định màu. Kiểm tra foreground trên mọi cặp nền. Giữ màu kết quả độc lập với thương hiệu.
- [ ] Kiểm tra pre-paint, System/Light/Dark, tải lại, thay đổi hệ điều hành, điều hướng, đổi theme lúc popup đang mở, native form và portal tại body. Gỡ override Gallery dư sau khi so sánh. Xử lý riêng `.landing-ink` ở P04.
- [ ] Nunito cho tiêu đề và thành tích, Be Vietnam Pro cho câu hỏi và nội dung. Rà fallback, dấu tiếng Việt, cân chữ số, line-height và wrap. Giữ scale spacing, radius control/container/pill và motion hiện có. Chuẩn hóa logo, Mật, SVG môn, nét 2px đầu tròn trên khung 24, icon trang trí aria-hidden.
- [ ] Gallery làm mẫu bảy tab. Kiểm tra ngưỡng theo container 52rem, 56rem và hai bên mỗi ngưỡng, menu hẹp, Space/Enter/Escape, đổi mẫu, retry và focus. Không áp breakpoint Gallery lên mọi màn.

**Đạt khi** màu computed ở Gallery, login, thẻ quiz, modal Studio, dropdown portal và mobile nav trùng bảng trong cả hai theme. Không còn nháy sai theme khi tải lại hoặc portal giữ palette cũ.

## P02 · Nút, trường nhập và biểu mẫu

**Quy tắc con trỏ áp dụng toàn ứng dụng, kể cả Gallery và portal.** Khi thiết bị hỗ trợ rê chuột, mặc định dùng `cursor: pointer` trên vùng thực sự kích hoạt hành động. Đã xác nhận nút Create item vẫn là default khi hover. Rà thêm Lưu bài, Gợi ý, Preview save, Bộ lọc, Open FormDialog, menu hàng, Số dòng mỗi trang và Thử lại.

- [ ] Ưu tiên sửa tại shared UI và lớp base trong `styles/tailwind.css`. Rà các override cursor-default của SDK và component riêng. Bao phủ nút, liên kết, icon, tab, trigger, option, menu item, checkbox/radio/switch và label kích hoạt, chip, phân trang, đáp án, vùng upload, hàng và thẻ bấm được. Kiểm tra từ mép vùng bấm đến chữ và SVG con. Không biến cả thẻ thành vùng pointer khi chỉ tiêu đề là link.
- [ ] Giữ text cho vùng nhập hoặc chọn chữ, grab/grabbing cho tay kéo, resize cho cạnh kéo, default cho vùng tĩnh. Không dùng pointer cho disabled, aria-disabled hoặc busy đã khóa. Xét cả link giả nút, phần tử có pointer-events none và control nằm trong hàng bấm được. Không bắt mọi phần tử có onclick, không ghi đè toàn cục bằng !important. Giữ focus-visible và phản hồi khi chạm.
- [ ] Trong mỗi phase P03–P11, dùng chuột thật qua agent-browser ở cả hai theme, kiểm tra :hover và computed cursor tại phần tử dưới con trỏ. Đối chiếu hành động thật với trạng thái khóa, kể cả khi menu mở hoặc request đang chờ. Ghi sai lệch theo Rxx và component sở hữu.

- [ ] `shared/ui/button-variants.ts`, `button.tsx`, `icon-button.tsx`, `control-styles.ts`. Primary có cạnh 3px, nhấn hạ 2px còn 1px, disabled bỏ cạnh, busy khóa và có spinner. Secondary viền rõ, hover nền và viền cyan, nhấn hạ 2px. Rà ghost, link, destructive, icon, kích thước nhỏ/lớn, nhóm nút, CTA dạng link, chữ dài, loading không nhảy kích thước.
- [ ] Icon-only có tên truy cập, tooltip khi hover/focus, nền hover/active, pressed riêng, lý do khóa khi cần. Kiểm tra bàn phím, chuột, chạm, disabled không phát hành động, tooltip không che nội dung quan trọng. Phân biệt nút chuyển trạng thái với nút mở menu.
- [ ] `shared/ui` gồm form, label, input, password-input, textarea, checkbox, radio, switch, segmented-control, select, select-field, tag-input, search-box, color-swatch, language-control, theme-mode-control và join-code-form. Kiểm tra rỗng, có giá trị, placeholder, helper, bắt buộc, lỗi, readonly, disabled, indeterminate, nhiều lựa chọn, xóa chip, autofill, paste, nhập tiếng Việt, số, ngày giờ, upload và giới hạn ký tự.
- [ ] Rà focus-visible 2px và offset không bị cắt ở biên, ring/outline không chồng ngoài ý muốn, forced colors, thứ tự Tab, Shift+Tab, label, mô tả lỗi và vùng chạm. Giữ giá trị, caret và vị trí cuộn khi show/hide mật khẩu hoặc lỗi server.

**Đạt khi** hover đăng nhập giữ brand-strong #005A73/#5EC8DD, password và nút hiện mật khẩu có đúng ring. Double-click, Enter liên tục và mạng chậm không gửi lặp.

## P03 · Lớp nổi, dữ liệu và phản hồi

- [ ] `shared/ui/dialog.tsx`, alert-dialog, confirm-dialog, form-dialog, sheet, detail-drawer và unsaved-changes-guard. Kiểm tra overlay, tiêu đề, mô tả, nút X, hành động chính/phụ/nguy hiểm, footer sticky, scroll lock, safe area, bàn phím ảo, chiều cao thấp, dirty form, pending, lỗi và retry. Đóng đúng lớp trên cùng, trả focus về trigger hoặc điểm hợp lý khi trigger biến mất.
- [ ] Dropdown-menu, popover, tooltip, select, row-actions, list-toolbar. Kiểm tra portal lồng, z-index, căn cạnh, flip, max-height, scroll mục đang chọn, typeahead, mũi tên, Home/End khi có hỗ trợ, Enter, Space, Escape, click ngoài và chạm. Không để menu xuyên backdrop, tooltip treo hoặc mất focus khi danh sách tải lại.
- [ ] Page-header, breadcrumb, tabs, routed-tabs, sidebar, card, content-item, avatar, separator, table, data-table, pagination. Rà cột dính, sort, filter, chọn trang/toàn bộ, số dòng, ô dài, menu hàng cuối, empty cell, skeleton, pagination khi xóa dòng cuối, scroll ngang cục bộ và trở về đúng trang.
- [ ] Page-loader, skeleton, empty-state, load-error, alert, feedback-panel, badge, status-badge, study-badge, answer-feedback và `shared/notify/toaster.tsx`. Trạng thái nền trung tính, đồng hồ chờ, dấu kiểm cyan, lỗi dấu than dịu, nhãn rõ. Phân biệt trạng thái với kết quả đúng/sai/một phần. Kiểm tra toast thành công, lỗi, hàng đợi, đóng, thời lượng, thông báo cho trình đọc màn hình và chống trùng banner.
- [ ] `shared/ui/progress.tsx` mặc định 12px, chuyển độ rộng 200ms, giảm chuyển động, nhãn và giá trị thật. Kiểm tra 0, thiếu tổng, chưa biết, hoàn tất. Rà ba override h-2 ở Analytics, Reviews và Live Report. Đánh giá thanh chia đoạn Arcade riêng.

**Đạt khi** mở dialog → dropdown → Escape hai lần trả focus đúng từng cấp. Không mất dữ liệu khi có lỗi. Một lỗi chỉ có một thông báo có thể hành động.

## P04 · Khung ứng dụng, Landing, xác thực và cài đặt

- [ ] `layouts/app-layout/app-header.tsx`, `navigation-rail.tsx`, `mobile-navigation.tsx`, `nav-groups.ts`, public-layout, auth-layout, play-layout, pages. Rà skip link, logo, header, nhóm theo quyền, rail thu gọn và tooltip, menu tài khoản, đổi persona, breadcrumb, bottom bar, Thêm, badge, CTA tạo/tham gia, sign-out và active route con. Giữ aria-current, nền cyan nhạt và nét đậm, trạng thái hover khác trang đang chọn.
- [ ] `features/landing/views/live-session-preview.view.tsx` dòng 18–32 và `styles/theme.css` dòng 444–457. Giữ tương phản hero nền mực, đổi override cyan sang token phù hợp, rà menu, CTA, ảnh, mã phòng và footer. Dùng dấu chọn đơn và phản hồi có icon như AnswerOption, giữ thông báo trực tiếp và khả năng đổi lựa chọn của bản thử.
- [ ] `features/account/containers/settings.container.tsx` và R10–R12, R32. Rà login, register, complete upgrade, avatar và ảnh lỗi, mật khẩu, tên, email, lớp, sở thích, xác nhận thay đổi, switch DEV, theme và ngôn ngữ. Phân biệt sai thông tin, token hết hạn, đã sử dụng, lỗi mạng và lưu thành công.
- [ ] R48–R50, auth guard, lỗi tải route và phiên hết hạn. Rà nút quay lại, returnUrl, focus tiêu đề, liên kết quá dài, chuyển quyền giữa hai tab. Không thay đổi điều kiện RequireAuth/RequireRole.

**Đạt khi** khách mở link cần đăng nhập và quay lại đúng đích. Mobile nav không che CTA, avatar lỗi vẫn định danh được và sau đổi vai trò không còn menu trái quyền.

## P05 · Khám phá, môn học, chi tiết, đánh giá và thư viện

- [ ] R13–R20, R31. `features/discover`, curriculum, quizzes, library. Kiểm tra onboarding chọn lớp và môn, bỏ qua, lưu, đổi lớp, chip bộ lọc, tìm kiếm, gợi ý, gần đây, học tiếp, tất cả, sắp xếp, phân trang, liên kết cũ, URL quay lại và không có kết quả.
- [ ] `features/quizzes/views/quiz-card.view.tsx` và `containers/browse-quiz-card.container.tsx` trong cùng feature. Giữ nâng 2px, active về vị trí, viền cyan, tên là liên kết riêng. Ưu tiên bìa thật, kiểm tra tải chậm, lỗi, fallback SVG, tên dài, lớp, độ khó, số câu, thời lượng, lượt làm, sao, điểm và metadata thiếu.
- [ ] Nút lưu dòng 14–26 dùng hành vi IconButton chung, giữ aria-pressed, tên theo bài, vùng chạm và mutation. Hover/focus phải có tooltip đúng lưu/bỏ lưu. Khi pending, lỗi hoặc khách chưa đăng nhập, không mở nhầm thẻ và không để Library lệch trạng thái.
- [ ] Chi tiết bài, CTA theo quyền, mô tả, tác giả, bảng xếp hạng, vị trí hiện tại, đồng hạng, review list/detail, chọn sao bằng bàn phím, viết/sửa/xóa, báo lỗi và quay lại. `features/reviews/views/review-summary.view.tsx` dòng 51 bỏ h-2, giữ flex-1. Rà `features/leaderboards/views/quiz-leaderboard.view.tsx` với dữ liệu rỗng và dài.
- [ ] `features/library/containers/library.container.tsx` và các tab bài của tôi, đã lưu, kết quả, phiên đã tổ chức. Rà nháp, công khai/riêng tư, thay đổi chưa xuất bản, menu từng bài, tạo, lọc, retry, nhóm kết quả, mở báo cáo, xác nhận xóa và hủy.

**Đạt khi** cùng một bài nhất quán ở Home, Browse, Detail, Library sau thay đổi và reload. Không hiện số 0 giả cho trường chưa có. So với ảnh `student-extra-dark-quizzes-hover.png`.

## P06 · Làm bài, đáp án, chấm điểm và kết quả

- [ ] `features/quizzes/views/answer-input.view.tsx`, `shared/ui/answer-option.tsx`, `answer-styles.ts`, `answer-feedback.tsx`, question-content và R02–R03, R39. Tái dùng hình ảnh shared, giữ semantics radio, checkbox hoặc aria-pressed phù hợp từng control. Không gắn đồng thời các role xung đột.
- [ ] Chọn một có vòng và chấm, chọn nhiều có ô và dấu, đúng/sai có nhãn đầy đủ, nhập ngắn có label và lỗi, sắp xếp có tay kéo và phương án bàn phím, ghép đôi có chỉ báo cặp và bỏ ghép. Mỗi dạng thử chưa chọn, đã chọn, thay đổi, disabled, đã gửi, xem lại, câu dài, ảnh/công thức và nội dung lỗi nếu hỗ trợ.
- [ ] Rà header, timer gần hết/đã hết/không giới hạn, tiến độ, danh sách câu, câu hiện tại, chưa trả lời, đánh dấu, phím tắt khi đang nhập, trước/sau, bottom bar, tổng kết trước nộp, hủy và thoát, tiếp tục sau refresh, mất mạng và nộp chậm. Dùng cùng component cho quiz và assignment nơi vòng đời trùng nhau.
- [ ] Kết quả đúng, sai, một phần, bỏ trống, điểm 0, đạt, trượt, không ngưỡng, làm lại, khóa xem đáp án. Mật chỉ xuất hiện khi có ngưỡng và thực sự đạt. Icon điểm dùng dữ liệu thật. Không thêm streak mẫu, không tiết lộ đáp án qua icon, class, aria-label, toast hay mascot.

**Đạt khi** xem lại bài 8, kết quả và bài giao có hình ảnh nhất quán. Không mất lựa chọn khi mở danh sách câu, không phát hai lần phản hồi và không cho gửi lại khi đang chờ.

## P07 · Quiz Studio và ngân hàng câu hỏi

- [ ] R30, R37–R38. `features/quiz-studio/containers/quiz-studio.container.tsx`, `studio-settings-panel.container.tsx`, views, `features/question-bank/containers/question-bank.container.tsx`. Rà tạo mới, edit, tiêu đề, danh sách câu, vùng biên tập, toolbar, panel bên và sheet hẹp. Kiểm tra focus sau thêm, chọn, nhân bản, đổi loại, di chuyển và xóa.
- [ ] Sáu editor tương ứng P06. Nhãn đáp án đúng, thêm/xóa dòng, điểm, giải thích, nội dung dài, media, validation và phím tắt. `ordering-answers.view.tsx` dòng 79–86 thêm tooltip, nền hover/active, drag handle khi khóa và focus sau kéo. Giữ ArrowUp/Down và touch. Rà trạng thái ghép cặp trong `matching-answers.view.tsx`.
- [ ] Cài đặt khối → môn → chủ đề, phụ thuộc chưa chọn, không có dữ liệu, thời gian 0, điểm đạt, độ khó, thẻ, mô tả, riêng tư, ảnh bìa. Kiểm tra dropdown lồng modal, scroll tới lỗi và focus về trigger. Rà menu thao tác, import, tạo ma trận, chọn từ ngân hàng, nguồn và quyền, tìm kiếm, drawer deep link, nhiều dòng lỗi, retry.
- [ ] Rà autosave đang lưu/đã lưu/lỗi/thử lại, hai tab sửa cùng bài, cảnh báo chưa lưu, preview từng câu, đóng bỏ câu trả lời thử, kiểm tra xuất bản, trạng thái xử lý và lỗi. Giữ ID bản sửa, ID công bố, token đồng thời và tracking theo [draft-publish](../kb/patterns/draft-publish.md). Không đổi điều kiện tự lưu, publish, cache hay revision.

**Đạt khi** nhập và thay đổi cả sáu dạng, chuyển desktop/mobile, mở preview, đóng, tải lại và so khớp ID đáp án. Tình huống stale không ghi đè âm thầm. Người khác vẫn thấy đúng bản đã công bố.

## P08 · Lớp học, giao bài, gia đình và phân tích

- [ ] R21–R29. `features/classrooms`, assignments. Tab dạy/đã tham gia, tham gia bằng mã, sao chép, tạo/sửa lớp, đổi nhóm, danh sách học sinh, mời, menu hàng, xác nhận loại/rời, lớp trống và vai trò chỉ đọc. Phân biệt mã hết hạn, đã tham gia và không có quyền.
- [ ] Bài giao mới, chọn quiz và đối tượng, luyện tập/kiểm tra, hạn, múi giờ, số lượt, trạng thái chờ/mở/đóng/quá hạn, sửa, sổ điểm, bài nộp cá nhân, chọn lượt, điểm 0 và chưa nộp. Kiểm tra R03 dùng lại P06, giữ chính sách xem kết quả.
- [ ] `features/family/containers/reports.container.tsx` và family. Tạo tài khoản con, mã mời, liên kết, đổi con, menu theo con, thông báo đã/chưa đọc, lọc, báo cáo, tài khoản được quản lý và nâng cấp. Khi đổi con không thoáng hiện dữ liệu người trước.
- [ ] `features/analytics/views/skills.view.tsx` dòng 18 bỏ h-2. Rà kỹ năng, biểu đồ, heatmap, chú giải, trục, tooltip hover/focus/touch, khoảng thời gian, dữ liệu trống, phần trăm, giá trị thiếu và số 0. Giữ khả năng đọc bằng nhãn hoặc bảng khi không thấy màu.

**Đạt khi** giáo viên mở từ lớp → bài giao → bài nộp, học sinh mở cùng bài và phụ huynh xem đúng con. Menu hàng cuối không bị cắt, ô thiếu dữ liệu khác điểm 0. Link ngoài phạm vi quyền không để lộ dữ liệu.

## P09 · Live và realtime

- [ ] `features/quiz-sessions/containers/host-session.container.tsx`, `views/question-countdown.view.tsx`, `containers/session-report.container.tsx`, `shared/api/realtime/realtime-client.ts` là các điểm đối chiếu. Không đổi payload, subscription, điểm hay thứ tự sự kiện. Bao phủ R06–R09 và R40.
- [ ] Host tạo phòng, QR có khoảng trắng và dễ quét trên nền tối, mã copy, link, toast, danh sách rỗng, tên dài, bắt đầu khóa khi chưa có người. Khách và tài khoản đăng nhập tham gia, lỗi mã, phòng đóng, tên trùng, rời và vào lại.
- [ ] Mở câu, countdown, số người trả lời, khóa sau gửi, trạng thái chờ, đáp án đúng/sai, điểm cơ bản và thưởng tốc độ, câu tiếp theo, kết thúc sớm, hủy xác nhận, xếp hạng, đồng điểm, báo cáo. Dòng 214 của session-report bỏ h-2. Dòng 143–153 phân loại badge thống kê riêng với kết quả, đề xuất nền trung tính, icon và nhãn khi chỉ hiển thị tổng.
- [ ] Dùng hai phiên browser độc lập và một người chơi bổ sung cho đồng hạng. Mất mạng thật ở một client, phục hồi trước/sau khi host đổi câu, reload, reconnect sau khi kết thúc. So đồng hồ, người tham gia, câu, điểm và banner với host và REST sau khi đồng bộ. Không dùng body giả. Kiểm tra sự kiện lặp không thêm toast, điểm hoặc người chơi lần hai.

**Đạt khi** tái hiện phòng như phiên 11 với ID mới, so ảnh host-joined, player-sent, host-received, player-result. 14 điểm là quan sát cũ, không cố định khi thời gian khác. Báo cáo và hai client phải thống nhất sau reconnect.

## P10 · Quản trị và chương trình học

- [ ] R41–R44. `features/curriculum-management/containers/curriculum-management.container.tsx`, `views/subject-form.view.tsx`, `views/topic-list.view.tsx` và các file quản trị trong ma trận. Dùng lại bảng, bộ lọc, dialog và menu P02–P03.
- [ ] Bài và kết quả. Tìm, sort, phân trang, số dòng, chọn hàng, chọn trang, indeterminate, thao tác hàng loạt, xác nhận có số mục, khóa pending, lỗi một phần, mở chi tiết và trở lại đúng bộ lọc. Kiểm tra mã dài, nội dung thiếu, trang cuối trống.
- [ ] Chương trình → khối → môn → chủ đề. Tab, combobox phụ thuộc, slug và thứ tự, icon, swatch màu có dấu chọn, badge chính thức, tạo/sửa, trạng thái hoạt động, lỗi trùng, cảnh báo ảnh hưởng, menu hàng cuối. Không dùng màu môn thay cho màu thao tác.
- [ ] Xác nhận Student/Teacher không thấy thao tác Admin và không còn dữ liệu nhạy cảm khi mất quyền. Với thao tác phá hủy, kiểm tra trên bản ghi QA có thể tạo lại. Nếu chỉ mở xác nhận rồi hủy, ghi đúng mức đã thử.

**Đạt khi** lọc, mở form, hủy và quay lại không mất trang. Lỗi API giữ giá trị nhập, focus vào lỗi và không báo thành công giả.

## P11 · Arcade, Treasure Island và các màn DEV

- [ ] R04–R05, R33–R36, R46–R47. `features/arcade/views/session-header.view.tsx`, `views/boards/board-parts.tsx`, recall, repair, odd và các board đang đăng ký. Kiểm tra quyền Student cùng cờ DEV, tìm chủ đề, lọc, chưa có nội dung, lịch sử, chọn thử thách, trợ giúp, gợi ý, lượt, điểm, khóa, retry, tổng kết, thoát và vào lại.
- [ ] Dùng chủ đề thật đã công bố. Nếu môi trường chưa có, truy tìm quy trình xuất bản hiện có và chuẩn bị dữ liệu QA cục bộ khi được phép. Không thay bằng prototype hay mock. Kiểm tra tổng kết và lịch sử cùng một phiên.
- [ ] `features/arcade/pages/treasure.page.tsx`, `views/treasure-cover.css`, `games/treasure-island/treasure.css`. Kiểm kê nút native và gold, overlay, menu, chọn bản lưu local/remote, bản đồ, chơi tiếp, âm thanh, cài đặt, thua/thắng, phần thưởng, retry, fullscreen, xoay màn hình, mất focus và thoát.
- [ ] Đề xuất giữ mỹ thuật trò chơi cho bản đồ, tài sản và phần thưởng. Chuẩn hóa khung, form, điều hướng, dialog, focus, disabled và lỗi theo Aqua Pop. Duyệt riêng nút gold, thanh đoạn 8px ở session-header dòng 58 và màu score. Với mỗi ngoại lệ ghi mục đích, file, ảnh sáng/tối, người duyệt. Rà Classic và Treasure DEV độc lập.

**Đạt khi** từ ứng dụng vào game rồi trở về, focus, theme, scroll và âm thanh đúng trạng thái. Không mất lượt hay ghi đè bản lưu khi hủy. Chưa có dữ liệu thật thì các dòng tương ứng vẫn mở.

## P12 · Nghiệm thu và bàn giao

### Ma trận bắt buộc cho mỗi phase

| Trục | Ca kiểm tra | Điều kiện chấp nhận |
|---|---|---|
| Kích thước | Từng route ở 400×850 và 1280×850, mỗi kích thước cả sáng và tối. Thêm 320, 375, 768, 1024, 1440, ngang thấp, zoom 200% cho shell và màn phức tạp | Không tràn ngang toàn trang, CTA không bị che, cuộn cục bộ có chỉ báo, focus nhìn thấy khi bàn phím ảo mở |
| Theme | Light, Dark, System, reload, chuyển khi popup mở, đối chiếu computed style ở đúng phần tử | Màu thực tế theo P01, không suy ra từ chuỗi CSS. Kiểm tra nền bán trong suốt trên bề mặt thật |
| Tương tác | Mặc định, hover, focus-visible, active, selected, pressed, expanded, disabled, busy, invalid, readonly, drag, drop, cancel | Chụp trước, trong và sau thao tác. Bàn phím và cảm ứng làm được việc tương đương chuột. Không dựa vào hover duy nhất |
| Trợ năng | Tab xuôi/ngược, Arrow, Enter, Space, Escape, trình đọc màn hình, forced colors, reduced motion | Focus 2px, có tên và trạng thái, thông báo một lần, đúng thứ tự. Mục tiêu kiểm tra tương phản chữ thường 4,5:1, chữ lớn và thành phần cần nhận biết 3:1 |
| Dữ liệu | Rỗng, một mục, nhiều trang, tên dài, dấu tiếng Việt, English, ký tự đặc biệt, ảnh thiếu, điểm 0, trạng thái chưa biết | Không cắt thông tin thiết yếu, không lẫn giá trị thiếu với 0. Copy mới đi qua messages, không hard-code JSX |
| Phục hồi | Tải ban đầu, refetch, chậm, offline, 401, 403, 404, validation, stale write, lỗi server, retry, Back/Forward, hai tab | Dùng backend thật và dữ liệu QA. Không ép lỗi phá hủy môi trường. Ghi bị chặn nếu chưa tái hiện an toàn. Giữ dữ liệu và quyền đúng chính sách hiện tại |
| Vai trò | Khách, Student, Teacher, Parent, con được quản lý, Admin, nhiều persona, phiên hết hạn | Thử cả menu và URL trực tiếp, quyền xem và quyền ghi, không rò đáp án hoặc dữ liệu người khác |

### Cách đóng từng mục

1. Mở route đúng vai trò trong phiên sạch, ghi URL yêu cầu và URL cuối, xác nhận API thật và dữ liệu đúng. Chờ trạng thái đích thay vì dựa trên thời gian cố định. Chụp riêng loading khi quan sát được.
2. Liệt kê các trigger đang nhìn thấy theo breakpoint và quyền, kể cả icon không chữ, hàng bảng, menu ngữ cảnh, tooltip, drawer, nested select, tab, toast, màn lỗi và xác nhận. Với mỗi trigger, kiểm tra mở, thao tác, hủy, xác nhận, đóng ngoài, trả focus và mở lại khi áp dụng. Đếm popup đang hiển thị bằng kiểm tra trực quan và accessibility tree.
3. Ghi một dòng bằng chứng mỗi tổ hợp thực hiện. Mẫu gồm `Rxx / phase / vai trò / URL cuối / dữ liệu / WxH / theme / input / trạng thái / kỳ vọng / thực tế / ảnh / kết luận / người xác minh`. Gắn bug về đúng owner và rà mọi consumer nếu sửa component chung.
4. Đối chiếu riêng `frontend/src/shared/ui`, `shared/notify`, `shared/icons`, layouts, CSS feature, portal, prototype và 17 thư mục feature. Mọi phần tử custom phải có lý do giữ riêng hoặc chuyển sang shared. Không nâng baseline vi phạm màu. Rà giao diện liên quan sau mỗi thay đổi token.
5. Khi được yêu cầu kiểm thử, đề xuất kiểm tra component về keyboard và state, kiểm tra tích hợp luồng chính, lint, Tailwind và build theo hướng dẫn repo. Bằng chứng agent-browser dùng dữ liệu thật là điều kiện nghiệm thu trực quan. Không thay bằng snapshot hoặc mock.
6. Cập nhật `docs/aqua-pop.md`, `frontend/VERIFICATION.md` và trang KB liên quan khi hành vi thực sự thay đổi. Cập nhật catalog theo quy trình KB nếu có fact được lập chỉ mục thay đổi. Giữ log, mã mời, thông tin tài khoản và dữ liệu QA ngoài commit.

### Điều kiện kết thúc

- [ ] Mọi dòng trong ma trận có kết luận và bằng chứng. Không còn lỗi chặn thao tác, sai quyền, mất dữ liệu, lộ đáp án, sai màu gốc hay popup không thể đóng bằng bàn phím.
- [ ] Đã kiểm tra lại riêng các điểm A nêu bằng mã và các điểm B đo bằng browser. Đã so lại bốn tổ hợp viewport/theme chính trên mỗi route, cả portal và trạng thái khi đổi theme.
- [ ] Mọi ngoại lệ đã được duyệt và ghi rõ phạm vi. Mục còn thiếu dữ liệu, chưa thử hoặc đang chờ quyết định không tính là đạt. Báo cáo riêng số route, trạng thái, tổ hợp đã thử, lỗi còn mở và lý do.
- [ ] Tách quyết định phát hành khỏi nghiệm thu. Thứ tự hoàn nguyên khi cần là consumer bị lỗi, component chung liên quan, sau cùng token gốc. Không có bước tự động deploy, push, migrate hay sửa dữ liệu dùng chung.
