# QuizMate · Light Cyan (QUI-97)

Use the [Light Cyan specification](docs/design-system/stitch_quizmate_learning_platform_ui_ux/00.01_quizmate_h_th_ng_thi_t_k_light_mode.md) and [screen inventory](docs/design-system/light-cyan.md) for new work. The development route `/__ui` renders the shared components for frames 00.02–00.04. Only light mode is active. The earlier Friendly Cyan notes below describe the previous implementation.

---

# QuizMate · Friendly Cyan

[Stitch project](https://stitch.google.com/projects/13547456861229714327) · UI Gallery frame `node_5136783651959522776` · [QUI-96 AC-04](https://linear.app/quizmate/issue/QUI-96)

## Foundation

Use [tokens.css](frontend/src/styles/tokens.css) for rendered colors, fonts, spacing and motion, [theme.css](frontend/src/styles/theme.css) for semantic mappings and [shared/ui](frontend/src/shared/ui) for controls. The root and portals share the same tokens. Change the component itself when its appearance differs. Avoid route opt-ins, ancestor overrides and separate Gallery skins.

The desktop reference has a 1280px outer width, 32px horizontal padding, 24px column gaps and 48px between sections. The header is 129px tall. Brand, strong and subtle are #0E7490, #005A71 and #DEF4FF. Controls use 12px, overlays 16px, containers 20px and hero surfaces 24px. Action buttons and badges are pills.

Plus Jakarta Sans supplies the heading scale (36/44, 24/32, 18/26) and questions (22/32). Be Vietnam Pro supplies body (15/24), small (13/20) and caption (12/16). JetBrains Mono supplies numeric text (15/20). Values are CSS pixels at 100% zoom.

## Notebook identity and Gallery 2.1

Use .oli-airy for 20px squares, .oli-whisper for 24px, .oli-studio for 16px and .oli-dark for the night sample. A major line repeats every five squares. Add .oli-margin for a 1.5px red margin. Keep dense prose, tables and form fields on plain surfaces. See [notebook assets](frontend/src/shared/brand/notebook) for the eleven SVGs from the supplemental Stitch sheet.

Open /__ui#kiu in development. The light desktop reference contains eight sections with heights 613, 984, 223, 342, 480, 310, 623 and 294 CSS pixels at 1440px. Check narrow screens independently. Mobile, tablet and desktop dark have their own smaller sets of specimens. The desktop light switch in Forms changes the saved application theme. The sun button returns to light. See [coverage](docs/design-system/stitch-coverage.md) for boundaries.
