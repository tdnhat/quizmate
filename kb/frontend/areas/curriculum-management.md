---
kind: fe-area
area: curriculum-management
routes: ["/admin/curriculum"]
backend_areas: [curriculum]
exemplar: frontend/src/features/curriculum-management/containers/curriculum-management.container.tsx
target: "features/curriculum-management, the V2 reference feature"
owner: frontend
status: as-built
updated: 2026-12-19
---

## Owns

The subject list exposes active and featured toggles, with edit and topic management in the row menu. Filters and curriculum tabs follow the list.

Admin maintenance of subjects and their official topics: the paged, searchable subject table filtered by curriculum, grade, status and featured; create and edit a subject in a form dialog; toggle featured and active; reorder; delete; and a topics dialog per subject to add, edit, deactivate and delete topics. It is the **reference feature**: copy its shape for any new feature (frontend rules, the `qm-implement` skill). Phase 12 replaced the V1 `category-management` feature with this one.

## Layout

- Route: `CurriculumManagementPage` in `frontend/src/features/curriculum-management/lazy.ts`.
- Containers: `frontend/src/features/curriculum-management/containers/curriculum-management.container.tsx` (page: filters, table, delete confirm), `subject-form.container.tsx` (create/edit dialog), `topics-dialog.container.tsx` and `topic-form.container.tsx`.
- Views: `subject-table.view.tsx` (`DataTable` + `EmptyState` + `LoadError`), `subject-row-actions.view.tsx` (`RowActions`), `subject-filter-popover.view.tsx`, `subject-form.view.tsx`, `topic-list.view.tsx`, `topic-form.view.tsx` under `frontend/src/features/curriculum-management/views/`.
- Configurations: `subject-form.schema.ts` (zod, subject and topic), `subject-table-columns.const.tsx`, `messages.const.ts`.
- Models: `models/request/save-curriculum-item.request.ts` and `frontend/src/features/curriculum-management/models/view/subject-filter.model.ts` (URL ⇄ filter, `isSubjectFilterNarrowing`); `frontend/src/features/curriculum-management/mappers/subject-form.mapper.ts` (response ⇄ form values).
- API: `frontend/src/features/curriculum-management/api/curriculum-management.api.ts` calls `Subject.CreateSubject`, `Subject.UpdateSubject`, `Subject.ToggleFeatured`, `Subject.ToggleActive`, `Subject.ReorderSubjects`, `Subject.DeleteSubject`, `Topic.CreateOfficialTopic`, `Topic.UpdateOfficialTopic`, `Topic.ToggleActive`, `Topic.DeleteOfficialTopic`. Reads go through `curriculumApi` from `@/features/curriculum`.

## Data and state

- Keys: `frontend/src/features/curriculum-management/hooks/curriculum-management.keys.ts`. Mutations invalidate affected management and public query keys by entity type.
- The two subject toggles are the only optimistic updates: they patch every cached list page and roll back on error; the caller reports the error.
- Filters (search, curriculum, grade, status, featured, page) live in the URL; dialog target and busy row ids live in the reducer in `frontend/src/features/curriculum-management/hooks/use-curriculum-management-state.ts` (`createInitialState()`).
- Realtime: none.

## Routes and access

`/admin/curriculum` sits under `RequireAuth` > `RequireRole role="Admin"`; others go to `/forbidden`. The backend enforces the Admin role; its refusals are still shown.

## Hazards

- The backend lists active subjects unless `isActive=false`, so the status filter is Active or Inactive, never "all".
- Deleting a subject that still has topics returns 409; the backend message is shown as an error toast and the dialog stays open.
- A 409 on subject save is mapped to the name field in `subject-form.container.tsx`, before `applyApiFormErrors` handles 400 field errors.
- During the earlier Radix migration a jsdom worker ran out of memory opening a dialog from `RowActions`. Treat that as historical evidence. The tests render `TopicsDialogContainer` and the form containers directly.

## V2 target

Coverage examples: `curriculum-management.container.test.tsx`, `subject-form.container.test.tsx`, `topics-dialog.container.test.tsx`.

Subject presets use the shared ColorSwatch plus an independent checkmark and pressed state. For subject and topic name conflicts, wait for submission to finish before focusing the enabled name field. Keep the entered values and use the localized duplicate message.

A failed subject deletion with 409 SubjectHasTopics uses the returned topicCount, including inactive topics. Other conflicts keep their server message.

## Read next

- [Admin table pattern](../patterns/admin-table.md)
- [Dialog and confirm pattern](../patterns/dialog-and-confirm.md)
- [Zod form pattern](../patterns/zod-form.md)
