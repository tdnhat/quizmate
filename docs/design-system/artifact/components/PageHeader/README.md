# PageHeader

Every app route opens with one header: breadcrumb when two or more levels deep, title, optional one-line description, and an action area on the right (CR-01). Source: `shared/ui/page-header`, `breadcrumb.tsx`.

## Use

- Breadcrumb starts at the group root: "Classrooms › Class 1 › Topic mastery".
- Title uses `h1` (24/700), sentence case.
- One primary action; the rest go to the overflow menu, which is all that remains on phones.
