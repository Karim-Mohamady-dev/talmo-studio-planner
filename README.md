# Talmo | Studio Planner

An original rebuild of the "Talmo" architecture studio planner — a desktop
dashboard for a small architecture practice, recreated from a video
description. All code in this project was written from scratch for this
rebuild; no source code from the original product was copied.

## What it does

A light sidebar switches between seven views:

- **Studio** (default) — "Today on the floor" table (who is in the studio,
  what they are working on, in-office / remote status), portfolio progress
  bars per project, a "Next up: Library massing review" card (Mon 30 Nov
  2026, 10:00–11:30) whose button expands the meeting details, and a stats
  row (active projects, people in today, deadlines this week).
- **Planner** — week planner with Mon–Fri columns of task cards. Each card
  has ◀ ▶ buttons and a "Move to" select that really move the task to
  another day.
- **Calendar** — month grid for November 2026 with reviews, deadlines and
  site visits marked; clicking a day shows its events below.
- **Tasks** — full task list with an add-task form (title, project, day,
  assignee), toggle complete, and delete.
- **Projects** — project cards with progress bars, lead architect, status
  (on track / at risk) and deadline.
- **Team** — team list with names, roles (Principal, Architect, Interior
  Designer, Visualizer) and in-office / remote status.
- **Reports** — hours logged per project (bar chart made of divs), tasks
  completed this week, and an upcoming deadlines list.

## Data & persistence

- Demo data uses plausible architecture-studio names: projects Riverside
  Library, Northgate Housing, Harbor Pavilion, Old Mill Conversion; people
  Mara Ellison, Jonas Beck, Priya Nair, Tomás Rivera, and others. The UI
  carries a "Demo data" badge.
- Task state (add / move / complete / delete) is persisted in
  `localStorage` under key `talmo-state-v1`. A "Reset demo data" button in
  the sidebar restores the original demo tasks.
- Language preference is saved under key `talmo-lang`.

## Bilingual EN / AR

English and Arabic locales live in `locales/en/common.json` and
`locales/ar/common.json` with exact key parity (90 keys each). Switching
language flips the page direction (LTR / RTL) and saves the preference.

## Stack

React 19 + TypeScript + Vite + Tailwind CSS v4, `@phosphor-icons/react`
icons, Manrope font — same conventions as the other rebuilds in this batch.

## Run

```bash
npm run build   # type-check + production build into dist/
npm run dev     # local dev server
```

## Notes

- No literal `{{...}}` placeholders anywhere in the UI; the built JS was
  verified to contain zero `{{` occurrences.
- The calendar is a static November 2026 demo month; the 1st of November
  2026 is a Sunday, which the grid reflects.
