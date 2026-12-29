# Third-party notices — FREE WAY

FREE WAY's own code and design are the property of Mina Monir (مينا منير).
The open-source projects below are used as dependencies or as references for ported logic.
Each entry records the project, the licence it ships under, and what we use it for.

## Runtime dependencies

| Project | Licence | Used for |
| --- | --- | --- |
| react / react-dom 19 | MIT | UI runtime |
| react-router 7 | MIT | HashRouter routing, one lazy route per module |
| dexie 4 + dexie-react-hooks | Apache-2.0 | IndexedDB schema, live queries |
| zustand 5 | MIT | UI-only state (sheets, filters, transient selection) |
| zod 3 | MIT | validation at data boundaries (backup import, sync payloads) |
| @supabase/supabase-js 2 | MIT | cloud auth and sync (only loaded when a project is configured) |
| date-fns 4 | MIT | date arithmetic |
| @phosphor-icons/react 2 | MIT | action icons (per-icon imports) |
| IBM Plex Sans Arabic (@fontsource) | SIL OFL 1.1 | the app's typeface, self-hosted woff2 |

## Build tooling

| Project | Licence | Used for |
| --- | --- | --- |
| vite 6 | MIT | build and dev server |
| typescript 5 | Apache-2.0 | type system |
| @vitejs/plugin-react | MIT | React transform |
| vitest 2 | MIT | unit tests |
| playwright | Apache-2.0 | end-to-end and visual checks |
| fake-indexeddb, jsdom | Apache-2.0 / MIT | test environment |

## Ideas and engines ported or referenced

| Project | Licence | What we took |
| --- | --- | --- |
| Super Productivity | MIT | task/time engine concepts: logical-day overdue, deadline-missed-unplanned, time-conflict detection, reminder lead times |
| dayGLANCE | MIT | day composition and habit ideas |
| AFFiNE / BlockSuite (MPL-2.0), AppFlowy (AGPL-3.0), Vikunja (AGPL-3.0) | — | evaluated only; no code copied |

No AGPL/GPL code has been copied into this codebase. If a future module ports code from an
AGPL project, that file must carry the upstream header and the project's licence decision must be
made by the owner before it ships.

## Fonts

IBM Plex Sans Arabic — SIL Open Font License 1.1, self-hosted, subset per weight with `unicode-range`.
The full licence text ships in `THIRD_PARTY_LICENSES/OFL-IBM-Plex.txt`.
