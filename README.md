# PingWatch

Uptime monitoring with public status pages. Add a URL, get an email when it goes down, and share a public status page with your customers.

**Stack:** React + Vite + Tailwind (client), Node.js + Express (server), MongoDB + Mongoose. Plain JavaScript with ES Modules.

---

## START HERE (instructions for any AI assistant)

Read these files **in this order before every task**:

1. **`renew.md`** in the repo root. It holds the project rules, build order, security rules, protected routes and what the AI may not do. Follow it strictly. If a request conflicts with it, stop and ask.
2. **This README**, especially the design references and the "UI to functionality" process below.
3. The design references listed next (Stitch first, Figma second).

Do not start coding until you have done all three.

---

## Design references (the UI/UX source of truth)

The frontend must look and behave like these designs. Do not redesign screens or invent new layouts.

| Source | Link | Use |
|---|---|---|
| **Google Stitch project** | `PASTE_YOUR_STITCH_PROJECT_LINK_HERE` | Primary UI/UX reference |
| **Figma file** (desktop and mobile, 15 screens) | https://www.figma.com/design/mmbCBDkzcxYMw0oelF8ED2 | Second reference and spacing/colors |
| **Exported screens** | `docs/design/` | Offline copy of the designs (screenshots or exported code) |

### If the AI cannot open the Stitch link

An AI tool can only read a Stitch project if the tool can open that link or has Stitch connected (for example through an MCP connector, if your tool supports it). If it cannot:

1. In Stitch, export or screenshot every screen (desktop and mobile).
2. Save them in `docs/design/` named like `04-dashboard-desktop.png`, `04-dashboard-mobile.png`.
3. If Stitch gives HTML/CSS for a screen, save it as `docs/design/04-dashboard.html` for reference only. Rebuild it as React components. Do not paste it in unchanged.

The AI must say clearly which design source it used. If it could not see any design, it must say so and stop. It must not guess the UI.

### Design tokens

- Primary: indigo `#4F46E5`. Status colors: green `#16A34A` (up), red `#DC2626` (down), amber `#D97706` (degraded), gray (paused).
- Font: Inter. Radius: 12px on cards, 10px on buttons and inputs.
- Desktop frames are 1440px wide, mobile frames 390px. Use Tailwind responsive classes (`md:`/`lg:`) so one component works at both sizes.
- On mobile the sidebar becomes a top bar with a menu button, and tables become cards.

---

## Screens and routes

| # | Screen | Route | Access |
|---|---|---|---|
| 01 | Landing | `/` | public |
| 02 | Login | `/login` | public |
| 03 | Register | `/register` | public |
| 04 | Dashboard (and empty state) | `/dashboard` | protected |
| 05 | Monitors list | `/monitors` | protected |
| 06 | Add / edit monitor | `/monitors/new`, `/monitors/:id/edit` | protected |
| 07 | Monitor detail | `/monitors/:id` | protected |
| 08 | Incidents | `/incidents` | protected |
| 09 | Status pages list | `/status-pages` | protected |
| 10 | Status page editor | `/status-pages/new`, `/status-pages/:id` | protected |
| 11 | Public status page | `/s/:slug` | public |
| 12 | Settings | `/settings` | protected |
| 13 | 404 | `*` | public |
| 14 | Delete confirmation modal | (modal, used on monitors and settings) | protected |

"Protected" means the server checks the token on every API call. The frontend route guard is only for user experience. See `renew.md` section 6.2.

---

## UI to functionality process

The AI must derive functionality **from the design**, one screen at a time. Do this before writing code for a screen.

### Step 1. Inventory the screen

Write a file `docs/ui-functionality/<screen>.md` (for example `04-dashboard.md`) listing **every visible element**: text, buttons, links, inputs, toggles, tabs, filters, badges, charts, empty states, error states.

### Step 2. Map each element to behavior

For each interactive or data-driven element, record:

| Item | What to write |
|---|---|
| Element | the button, field or list from the design |
| Action | what happens on click, submit or change |
| API call | method and route from `docs/api-routes.md` (or "new route needed") |
| Data | which model fields it reads or writes |
| Validation | rules, using a strict zod schema, and the error text shown |
| States | loading, empty, error, success |
| Access | public or protected, and who may see it (owner only) |

### Step 3. Compare with the backend plan

- If the design needs a route or field that does not exist, **list it under "Needs approval"**. Do not add it silently. `renew.md` requires approval for new routes, model fields and dependencies.
- If the design shows something that is **not in the MVP**, mark it "Post-launch" and build it as a static or disabled element only. Known cases:
  - "Forgot password?" link on Login (post-launch: needs reset tokens and email)
  - Pricing section and Pro plan on the landing page (static content only, no payments yet)
  - "Weekly summary email" toggle in Settings (post-launch)
  - Email verification (post-launch)
- Never invent a feature that is not in the design or in `renew.md`.

### Step 4. Get approval, then build

- Show the owner the screen's functionality file and the "Needs approval" list.
- After approval, build the backend slice (if missing), then the frontend screen, as one vertical slice.
- Follow the build order in `renew.md` section 4. Do not build a screen whose backend phase is not finished.

### Step 5. Verify against the design

- Compare the finished screen with the design on desktop and mobile. Note any difference in the reply.
- Check loading, empty and error states exist.
- Run lint and tests. Report what you ran and the real result.

---

## Quick start

```bash
# server
cd server
cp .env.example .env     # then fill in real values (never commit .env)
npm install
npm run dev

# client (new terminal)
cd client
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

### Server environment variables

See `server/.env.example`. The server refuses to start if a required value is missing.

```
NODE_ENV=development
PORT=5000
MONGO_URI=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CLIENT_URL=http://localhost:5173
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
```

### Scripts

| Command | Where | Purpose |
|---|---|---|
| `npm run dev` | server, client | development with auto restart/reload |
| `npm start` | server | production start |
| `npm test` | server | run tests |
| `npm run build` | client | production build in `dist/` |

---

## Project structure

The full, fixed folder structure is in `renew.md` section 2. In short:

```
server/src/   config, models, controllers, routes, middleware, validators, services, workers, utils
client/src/   api, components, context, hooks, pages, routes, utils
docs/         data-model.md, api-routes.md, daily-log.md, design/, ui-functionality/
```

---

## Documentation to keep up to date

- `docs/api-routes.md`: every endpoint, method, access level
- `docs/data-model.md`: every model, field and index
- `docs/ui-functionality/`: one file per screen
- `docs/daily-log.md`: what was built, what broke, how it was fixed

---

## Rules summary (full rules in `renew.md`)

- New routes are **protected by default**. Every user-data query filters by the logged-in owner.
- All input is validated with strict zod schemas.
- URLs entered by users are checked by the SSRF guard before any request is made.
- Never commit `.env`. Never weaken security or tests to get something working.
- Ask before adding dependencies, model fields, routes or changing more than 3 files.
- Report honestly what was run and what was not.