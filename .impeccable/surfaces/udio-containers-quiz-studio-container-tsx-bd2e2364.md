---
version: 1
slug: "udio-containers-quiz-studio-container-tsx-bd2e2364"
primary_target: "frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx"
related_targets: []
---

# QuizMate Studio — Surface Brief

- **Primary target:** `frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx`
- **Mode:** Operate
- **Scope:** Full from-scratch visual redesign of QuizMate Studio (`frontend/src/features/quiz-studio/`), **3-Tab Obsidian Dark Split-Studio** (`Soạn câu hỏi` | `Tổng quan & Ma trận` | `Cài đặt`), shipped in commit `ef6e6920`.
- **Audience & Job:** Vietnamese teachers, tutors, and quiz authors drafting, validating, previewing, configuring exam rules, and publishing 5-type quizzes with Markdown + KaTeX math and JS/TS code blocks.
- **Constraints:** Preserve all authoring behavior in `kb/frontend/areas/quiz-studio.md` and `docs/design-system/ui-ux-guardrails.md` (single primary CTA "Xuất bản", 900 ms autosave + `expectedDraftVersion`, post-publish validation badge timing, 44×44px touch targets, WCAG 2.2 AA).

## Direction contract

- **THESIS:** Replace Aqua Pop with a high-precision **3-Tab Obsidian Dark Split-Studio** combining instant authoring + live student preview, a real topic × cognitive-level matrix with CSV export, and a full-workspace exam settings tab persisted on draft/publish.
- **OWN-WORLD:** Deep recessed editor & dot-grid preview stage `#0D0E12`, primary dark workspace `#111216`, outline rail `#13151B`, card surface `#16181E`, floating overlay `#181B24`, crisp `1px` borders `#22252E` / `#2E3240`, ink `#F1F3F9` / `#9CA3B4` / `#6E768A`, `Be Vietnam Pro` + `JetBrains Mono` (`tabular-nums`), Electric Periwinkle Indigo `#585CE6` / `#818CF8` / `#1B1E34`.
- **STORY:** Author switches cleanly via native radio tabs in the top bar: (1) authors questions alongside a deterministic live student preview with JS/TS highlighting, section labels, and `Ctrl+K` command palette; (2) reviews and reorders the topic × cognitive-level matrix and exports CSV; (3) configures persisted exam rules (schedule, attempts, focus warnings, shuffling, result visibility) and exports Moodle XML.
- **FIRST VIEWPORT:** Slim Obsidian Top Bar (Logo `Q` + breadcrumb + inline `#studio-title` + status badge, centered 3-tab Indigo pill tray, right `Bài công khai` pill switch + save dot + `Home / Checklist / AI / Preview (< xl) / Xuất bản ⇧P`) above the 3-column Split-Studio (`17.5rem` Outline | 1-2-3 Editor with pinned footer | `xl+` Live Student Preview on `.studio-dot-grid`).
- **FORM:** 3-Tab Obsidian Dark Split-Studio + floating `Ctrl+K` Command Palette, seed: none (pinned) "3-tab Obsidian Dark Split-Studio mockups (Soạn câu hỏi, Tổng quan & Ma trận, Cài đặt)".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
