# ✅ My To-Do List

A fast, offline-capable **task and habit tracker** built with vanilla JavaScript. Organise tasks by priority and tag, track time, get reminders, build habit streaks and see your productivity on a dashboard. Installable as a PWA, with dark mode.

## Features

**Tasks**
- Add, edit, delete and complete tasks with start/end date-time, notes and colour
- **Priority** (high / medium / low) and **tags**
- **Recurring tasks** (daily / weekly): completing one creates the next occurrence
- **Search** by name, notes or `#tag`; filter by priority and status (active / done / overdue); sort by due date, priority, name or newest
- Per-task **time tracker** (start / pause / reset) and live "ends in" countdown
- Star important tasks; Today / All / Important views
- **Browser reminders** 10 minutes before a task ends

**Habits**
- Pin up to 4 daily habits to the home screen
- Habits reset automatically each day, with **streak** and best-streak tracking

**Dashboard**
- Completion rate, overdue count and total time tracked
- 7-day completion chart and priority breakdown (pure SVG/CSS, no chart library)

**App quality**
- Data saved in `localStorage` (tasks previously lived only in memory)
- **Export / import** backup as JSON with validation
- Light / dark theme (follows system setting, remembers your choice)
- **PWA**: installable, works offline via a service worker
- User input is HTML-escaped; inline form validation and toasts instead of `alert()`
- Keyboard friendly (Esc closes modals, Enter adds habits), ARIA labels, responsive layout

## Tech Stack

HTML5 · CSS3 · JavaScript (ES2020, no framework) · Service Worker / Web App Manifest · Jest · ESLint · GitHub Actions

## Project Structure

```
├── index.html
├── css/style.css, extra.css     # base styles + filters, dashboard, dark mode
├── js/
│   ├── logic.js    # pure logic: filter, sort, recurrence, stats, streaks (unit tested)
│   ├── store.js    # localStorage + export/import
│   ├── utils.js    # escaping, formatting, toasts
│   ├── task.js     # task state, rendering, actions, timers, reminders
│   ├── habit.js    # habits UI
│   ├── stats.js    # dashboard
│   ├── modal.js · sidebar.js · app.js
├── sw.js · manifest.webmanifest · icons/
├── tests/logic.test.js
└── .github/workflows/ci.yml
```

## Run Locally

No build step. Serve the folder over HTTP (needed for the service worker):

```bash
git clone https://github.com/Nourin-Nusrat/My-To-Do-List.git
cd My-To-Do-List
python3 -m http.server 8080
```

Open http://localhost:8080. Or `npm install && npm start`.

## Tests & Lint

```bash
npm install
npm test        # 17 unit tests for the core logic
npm run lint
```

CI runs both on every push.

## Roadmap

- Backend (REST API + user accounts) to sync across devices
- Drag-and-drop ordering and a calendar view

## Author

**Nourin Nusrat**: [GitHub](https://github.com/Nourin-Nusrat)
