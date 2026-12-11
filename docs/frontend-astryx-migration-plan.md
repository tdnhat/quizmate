# Kế hoạch thay shadcn/ui bằng Astryx

Trạng thái **Đề xuất, chưa triển khai**. Kế hoạch này chi tiết hóa phần thay design system trong [Frontend V2 plan](frontend-v2-plan.md), theo thứ tự **React 19 (Phase 2) → Astryx foundation (Phase 3) → Category Management (Phase 6, sau Phase 4–5) → các feature còn lại (Phase 7) → dọn legacy và nghiệm thu (Phase 8–9)**.

## Hiện trạng và phạm vi

- Frontend dùng React và React DOM 18.3, types 19, Vite, Tailwind 4 và TanStack Query. Entry đã dùng `createRoot` và JSX transform `react-jsx`. Kit legacy nằm ở `frontend/src/components/ui/`. `Button` có khoảng 60 import qua alias và dùng chung giữa nhiều màn, nên mỗi đợt đổi consumer theo feature. [Manifest](../frontend/package.json) · [Entry](../frontend/src/main.tsx) · [TS config](../frontend/tsconfig.app.json)
- CLI Astryx 0.7.22 được pin trong package công cụ riêng. Bản Core 0.7.22 đã đối chiếu yêu cầu React/React DOM >= 19 và StyleX ^0.19.0. Core và theme được chọn cùng release khi triển khai. Ngưỡng Node.js 22.13+ áp dụng cho môi trường chạy CLI. Docker dev hiện dùng Node 20 và workflow Azure có bước Node 18. Kiểm tra môi trường build thực tế khi triển khai và nâng từng môi trường nếu dependency hoặc command của chính nó yêu cầu. [CLI manifest](../frontend/tools/astryx/package.json) · [Astryx setup](https://github.com/meta/astryx#getting-started) · [Docker](../docker-compose.yml) · [Azure workflow](../.github/workflows/azure-static-web-apps-thankful-glacier-086d82100.yml)
- Giữ nhận diện QuizMate, route, quyền, REST/SignalR và hành vi đã thống nhất trong V2. Màn hiện tại là baseline cho bố cục và tương tác. Các sai khác đã nêu trong spec V2 như URL-backed filters và trang Forbidden được kiểm theo spec, ghi riêng khi đối chiếu ảnh và hành vi.

## 1. React 19 — Phase 2

1. Ghi baseline bằng lockfile hiện tại và smoke flows của app cũ. Chụp trạng thái list, form và delete của Category Management, thêm một màn có overlay và một luồng làm quiz làm đối chứng cho CSS về sau.
2. Nâng `react` và `react-dom` cùng phiên bản 19.x trong một PR, đồng bộ `@types/react` và `@types/react-dom`, cập nhật `frontend/package-lock.json`. Kiểm tra peer range của Radix/shadcn legacy, React Router, TanStack Query, RHF, framer-motion, embla và các dependency có React peer đang được dùng. Sửa dependency gây xung đột tại nguồn, giữ cơ chế kiểm tra peer của npm.
3. Kiểm tra breakage từ typings và runtime ở refs, ref callbacks, JSX namespace, API React DOM cũ và xử lý lỗi ở root. Chỉ sửa chỗ thực sự bị ảnh hưởng. Giữ màn, route và shadcn trong PR nâng runtime. [React 19 Upgrade Guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)

**Điều kiện qua bước 1**

- [ ] Clean install từ lockfile ở môi trường frontend được hỗ trợ. Dependency tree có một cặp React/React DOM 19 tương thích.
- [ ] Build và lint đạt theo Phase 2. Baseline smoke xác nhận đăng nhập, route Category Management, mở/đóng dialog, nhập form và làm quiz hoạt động trên kit cũ.
- [ ] PR có thể revert độc lập với phần CSS và component Astryx sau này.

## 2. Astryx foundation — Phase 3, sau React 19

1. Cài `@astryxdesign/core`, `@astryxdesign/theme-neutral` cùng release và `@stylexjs/stylex` theo peer range đã xác nhận. Dùng CSS build sẵn của release. Duy trì CLI riêng trong `frontend/tools/astryx/` và script `astryx` hiện có.
2. Tổ chức CSS theo §7.1 của V2 tại `src/styles/{theme.css,tailwind.css}`. Đặt thứ tự cascade layers rõ ràng ở điểm nhập CSS duy nhất. Kiểm tra reset, Tailwind Preflight, legacy base rules, `@theme inline`, utility overrides và animation trước khi chuyển consumer. Mount `Theme` một lần ở app root theo nền tảng V2 và kiểm tra portal của overlay có đúng theme. Bắt đầu từ Neutral, ánh xạ cyan thương hiệu, màu chữ/nền/viền, trạng thái, focus ring, typography và radius theo token QuizMate. Giữ biến legacy đến khi hết consumer. [Astryx Core setup](https://github.com/meta/astryx/tree/main/packages/core#quick-start)
3. Dùng các đường dẫn và composite API V2 đã chốt. Import Astryx ở lớp shared UI, forms hoặc foundation tương ứng. Tra `npm --prefix frontend run astryx -- component <Name>` theo release trước khi chọn prop và pattern. Giữ adapter hẹp ở điểm khác nhau thật sự về value, event, refs hoặc hành vi. Giữ nghiệp vụ riêng của category trong feature.
4. Thêm mẫu phát triển `/__ui` theo V2 để kiểm tra nút, input, table, selector, menu và dialog ở các trạng thái được dùng trong pilot. Đi qua menu trong dialog, Escape, Tab, focus restore, scroll lock, lớp phủ và viewport điện thoại. Đối chiếu các màn legacy đã chụp ở bước 1 sau khi thêm CSS và provider.

### Ánh xạ cho pilot

Các tên Astryx dưới đây có entry trong Core 0.7.22. Quyết định adapter dựa trên API release đã pin và kết quả kiểm chứng ở `/__ui`.

| Vai trò trong Category Management | Đích trong V2 | Astryx cần kiểm chứng |
| --- | --- | --- |
| Nút Create và thao tác theo dòng | `shared/ui`, `RowActions` | `Button`, `IconButton`, `DropdownMenu`. Kiểm tra accessible name, busy và focus về trigger |
| Search, filter, phân trang | `SearchBox`, `Pagination`, view filter của feature | `TextInput`, `Popover`, `Selector`, `Pagination`. Kiểm tra trang API bắt đầu từ 1, Apply/Reset và chọn bằng bàn phím |
| Bảng và trạng thái | `DataTable`, `EmptyState`, `LoadError`, `PageLoader` | `Table`, `Skeleton`, `Spinner`. Giữ header, row action, Retry và hai loại empty |
| Form tạo/sửa và trường chọn parent | `shared/forms/FormField`, `FormDialog` | `Field`, `TextInput`, `NumberInput`, `Selector`, `Dialog`. Kiểm tra RHF, ref, aria và Enter |
| Active và Featured | View bảng và hook mutation của feature | `Switch`. Giữ trạng thái mỗi dòng, rollback và phản hồi khi request thất bại |
| Xóa và chọn category nhận quiz | `ConfirmDialog` danger với replacement theo Appendix A.1 | `AlertDialog` hoặc `Dialog` theo khả năng chứa field, quản lý focus và chờ mutation, cùng `Selector` |

**Điều kiện qua bước 2**

- [ ] `/__ui` chứng minh shared UI đủ để làm pilot. Các khác biệt về CSS, focus hoặc portal được xử lý tại foundation hoặc có phương án đã xác định.
- [ ] Các màn legacy đại diện vẫn đạt baseline sau khi thêm CSS/provider. Các màn ngoài pilot chưa đổi source component.

## 3. Category Management — Phase 6, sau Phase 4–5

Màn hiện tại ở `pages/admin/CategoryManagementPage.tsx` và `features/categories/components/admin/`. Nó dùng page/search/active filter trong local state, query key inline và hiển thị lỗi save bằng toast. Migrate sang `features/category-management/` và giữ route `/admin/categories`. [Màn hiện tại](../frontend/src/pages/admin/CategoryManagementPage.tsx) · [Spec V2 §11](frontend-v2-plan.md#11-reference-feature-specification)

1. Dùng router/role guard, HTTP client, error mapping và notification của Phase 4. Dùng kiểu dữ liệu và endpoint V2 từ Phase 5. Giữ cấu trúc §11.3 gồm `api`, `models`, `mappers`, `hooks`, `containers`, `views`, `configurations`, route và lazy entry.
2. Đưa `search`, `parentCategoryId`, `isActive`, `isFeatured`, `page`, `pageSize` vào URL. Debounce search và đưa trang về 1 khi đổi bộ lọc. Dùng key factory cho query và invalidation, giữ hàng trước đó khi chuyển trang và phân biệt loading, no results, none yet, error.
3. Dùng RHF + zod cho form. Giữ trường, validation và copy theo §11/A.1–A.3. Quy đổi giá trị selector sang ID số ở biên form nếu component dùng chuỗi. Giữ form khi submit lỗi. Client map lỗi trùng slug từ create/update vào trường name theo spec. Backend hiện trả ProblemDetails `409` chung cho category conflict, nên xác nhận chi tiết lỗi trên hai endpoint này và dùng fallback hiển thị lỗi chung khi chưa xác định được lỗi trùng. [API controller](../backend/QuizMate.Api/Controllers/CategoryController.cs) · [Error handler](../backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs)
4. Xử lý Active, Featured và reorder theo reply hiện tại, gồm ID số của Featured, `{id,isActive}` của Active, và `204` của reorder. Với optimistic toggle, snapshot và rollback theo dòng, reconcile theo phản hồi và refresh danh sách cần thiết. Chặn thao tác trùng trong khi mutation đang chạy.
5. Với delete, ưu tiên `requiresQuizReassignment`, kể cả khi chỉ còn Draft tham chiếu. Nếu cần replacement, chỉ cho chọn category khác đang Active và gửi `reassignToCategoryId` khi confirm. Giữ dialog mở trong lúc chờ và khi lỗi. Xử lý `409` nếu còn subcategory hoặc vừa phát sinh tham chiếu, và `400` nếu đích đã inactive. Chỉ đóng, báo thành công và refresh sau `204`. [Category command service](../backend/QuizMate.Application/Categories/Commands/Categories/CategoryCommandService.cs) · [Integration cases](../backend/QuizMate.IntegrationTests/Tests/CategoryTests.cs)

### Cổng nghiệm thu trước Phase 7

Dùng dữ liệu local/test gồm category không có tham chiếu, category chỉ có Draft, category có quiz đã publish, category cha có con, và đích active/inactive. Chuẩn bị tình huống response đến chậm và lỗi ở list hoặc mutation.

- [ ] Admin vào được route. Người dùng thường thấy Forbidden theo V2, phiên đăng nhập không hợp lệ đi qua xử lý 401 hiện có.
- [ ] Search, filter, phân trang và back/forward khôi phục đúng trạng thái. Loading, no results, none yet và Retry đều có thể tái hiện.
- [ ] Create/edit thành công và cập nhật list. Enter submit; 400 map field; trùng slug hiện dưới name. Đóng form đang sửa hỏi xác nhận, và dialog chặn thao tác đóng khi đang lưu theo Appendix A.
- [ ] Toggle active/featured thành công và rollback khi lỗi. Reorder làm mới thứ tự và giữ đúng phạm vi sort/filter.
- [ ] Delete kiểm đủ ca không cần replacement, cần replacement vì quiz/Draft, không có đích hợp lệ, còn subcategory, request chậm và request thất bại. Giữ confirm disabled cho đến khi có đích hợp lệ.
- [ ] Trên desktop và điện thoại, kiểm Tab/Shift+Tab, focus ban đầu và focus restore, ESC, tên accessible, mở selector trong dialog và portal z-index. So sánh ảnh với baseline. Dùng `unslop-anything` ở chế độ review theo [UI review workflow](../kb/architecture/frontend-ui-review.md).
- [ ] Test theo spec Phase 6 cho form và delete. Đính kèm kết quả kiểm chứng và ghi rõ fallback Astryx nếu có. Thiếu hành vi cốt lõi hoặc còn lỗi accessibility/overlay thì sửa tại pilot trước khi mở Phase 7.

## 4. Rollout theo feature — Phase 7

Mỗi đợt giữ route và đi theo cấu trúc V2. Rà các import legacy của feature và shared consumer trước khi thay. Dùng trực tiếp composite đã được pilot kiểm chứng, chỉ thêm adapter cho khác biệt có caller thực tế. Tách PR theo feature để có thể revert độc lập. Riêng Quiz Studio và Quiz Sessions có PR và kịch bản kiểm riêng theo roadmap.

| Thứ tự theo V2 | Trọng tâm kiểm chứng sau khi đổi UI |
| --- | --- |
| 1. `account` | Đăng nhập/đăng ký, password fields, settings và avatar, lỗi field, phiên đăng nhập |
| 2. `categories` + `discover` | Menu/filter, card/list, search, skeleton, no results và Retry |
| 3. `quizzes` | Browse/detail, lựa chọn đáp án bằng bàn phím, tiến độ và timer, xác nhận trước khi nộp, kết quả solo |
| 4. `library` | Tabs, paging, row actions, saved quiz và lịch sử. Giữ query/URL state của tab và list |
| 5. `quiz-studio` | Wizard, field/tag, modal confirm, Draft autosave, pre-publish validation và trạng thái publish theo SignalR/polling |
| 6. `leaderboards` | Quyền xem, bảng và trạng thái khi tải/cập nhật |
| 7. `quiz-sessions` | Host tạo và điều khiển, participant signed-in/guest join, reconnect, late join, submit, standings và report trên điện thoại |
| 8. `reviews` nếu thuộc scope, rồi `landing` | Form/list review và loading/error. Landing giữ nội dung, nhận diện và điểm vào quiz |

Mỗi PR ghi route, component thay, kiểm chứng desktop/mobile, keyboard và trạng thái bất đồng bộ. Nếu giữ fallback cho một primitive, ghi component, các consumer, hành vi còn thiếu và điều kiện gỡ ở chính PR đó. Ưu tiên giữ fallback nhỏ ở nơi sở hữu component trong thời gian chuyển tiếp.

## 5. Dọn legacy và nghiệm thu — Phase 8–9

- [ ] Rà alias, relative import, re-export và lazy import. Gỡ từng file shadcn, `components.json`, token/animation legacy và dependency hết consumer. Kiểm tra từng import Radix trực tiếp, cùng `cmdk`, `class-variance-authority` và `tailwind-merge` theo usage thực tế.
- [ ] Chạy các check build, lint, test và Tailwind guardrail khi các script Phase 2–9 đã có. Đối chiếu shared UI, docs và Definition of Done V2.
- [ ] Chạy hành trình end-to-end create → publish → host → guest join → answer → report. Lưu kết quả UI review, ảnh trước/sau và ghi rõ fallback nào còn được chấp nhận.

Trong lượt lập kế hoạch, chỉ đọc source, dependency metadata và tài liệu. Các bước kiểm chứng trên dành cho lượt triển khai được cấp quyền chạy.
