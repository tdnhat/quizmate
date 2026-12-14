# ListRow

A compact row for quizzes, subjects, sessions and classrooms: one link, up to two pieces of metadata, one action. Source: `shared/ui/content-item.tsx`; tables switch to this below 768px (CR-07).

## Use

- The title is the row's one link; the whole row shows hover with `surface-muted`.
- Metadata is `small` in `text-subtle`; numbers in `numeric`.
- One trailing action or the overflow menu; at most one status badge.
- Cards rest flat: 1px `border-default`, no shadow, no colour stripe (CR-13).
