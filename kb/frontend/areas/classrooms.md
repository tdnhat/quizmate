---
kind: fe-area
area: classrooms
routes: ["/classrooms", "/classrooms/:classroomId"]
backend_areas: [classrooms, quiz-sessions, quizzes]
exemplar: frontend/src/features/classrooms/hooks/classrooms.queries.ts
target: "features/classrooms"
owner: frontend
status: as-built
updated: 2026-12-15
---

## Owns

Class detail prioritizes pending requests. Managers can switch between the roster and groups or open the gradebook on the class assignment URL with book=1. Archived classrooms retain their action restrictions.

Authenticated classroom navigation, teaching and enrollment lists, membership approval, groups and starting a live quiz from a classroom. The list uses the caller's membershipStatus to keep pending enrollments out of the active-only detail route.

## Layout

- `ClassroomsPage` and `ClassroomDetailPage` load from `frontend/src/features/classrooms/lazy.ts`.
- The owner or an administrator manages the roster and groups. Leaving and removing a member invalidates the affected roster and groups. Archived classes remain accessible using Include archived.
- `StartLive` uses published quizzes from the library. It passes classroomId with quizId, then navigates to the existing session host. Independent sessions omit classroomId. The classroom code does not grant access to a live session.
- REST calls live in `api/classrooms.api.ts`. Scope the list cache by teaching/enrolled and filters, and scope detail, roster and groups by classroom ID.

## Models

Use `models/request` for filters and save inputs, `models/response` for classrooms, groups and members, and `models/view/room-action.view.ts` for the action and confirmation shared by the detail page and dialog.
