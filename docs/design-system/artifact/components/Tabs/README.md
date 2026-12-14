# Tabs and SegmentedControl

Underline tabs switch views or routes; a segmented control filters the same data (CR-03). Source: `shared/ui/tabs.tsx`, `segmented-control.tsx`, `routed-tabs`.

## Use

- Tabs: `role="tablist"`, or a nav of links when tabs change the URL. The selected tab gets a 2px `brand-default` underline.
- Segmented: a radio group of 2–4 options. Never outline buttons pretending to be tabs.
- On narrow screens tabs scroll horizontally with edge fades (`.view-tabs`).
