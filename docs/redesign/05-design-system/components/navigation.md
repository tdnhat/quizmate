# Navigation

Nguồn hiện tại: `layouts/app-layout`. Xem thêm [consistency-rules](../consistency-rules.md).

## NavigationRail

- **Variants:** expanded 240 (≥1024) · collapsed 64 (768–1023)
- **States:** Item default; Hover; Active (brand.subtle + indicator trái 3px + `aria-current=page`); Focus; Group label
- **Accessibility:** Nhóm Learn/Teach/Create/Admin theo quyền; icon duy nhất ([iconography](../iconography.md))
- **Tokens:** `navItem`

## BottomNav (mobile)

- **Variants:** ≤5 mục theo persona + 'More'
- **States:** Default; Active; Badge số (assignment mới)
- **Accessibility:** `nav aria-label='Primary'`; nhãn chữ luôn hiện
- **Tokens:** `navItem`

## AppHeader

- **Variants:** 56px
- **States:** Signed-in; Resolving (skeleton, không guest UI — I-01); Guest
- **Accessibility:** Skip link 'Skip to content' đầu trang
- **Tokens:** `surface.default`

## PageHeader + Breadcrumb

- **Variants:** title · description · actions
- **States:** Có/không breadcrumb; actions overflow trên mobile
- **Accessibility:** `nav aria-label='Breadcrumb'`, trang hiện tại `aria-current`
- **Tokens:** `typography.h1`

## Tabs / SegmentedControl

- **Variants:** underline tabs (route) · segmented (filter)
- **States:** Default; Hover; Selected; Focus; Disabled
- **Accessibility:** Tabs = `role=tablist` hoặc nav link khi đổi route; segmented = radio group
- **Tokens:** `brand.default`
