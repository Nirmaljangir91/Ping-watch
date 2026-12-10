# Daily Log

## 2026-12-08

### Built
- Documented `docs/data-model.md` and `docs/api-routes.md` covering all 5 collections and MVP routes based on the Stitch design (`projects/15566517091151251011`) and existing backend conventions.
- Fixed draft Mongoose models (`Monitor.js`, `Check.js`, `Incident.js`, `StatusPage.js`):
  - Corrected `mongoose.schema` -> `new mongoose.Schema(...)`, added owner and worker indexes, added 30-day TTL index on `Check`, normalized `Incident.startedAt` and `StatusPage.monitors`.
- Fixed missing `next()` call in `Server/Src/Middleware/auth.middleware.js`.
- Built SSRF guard (`Server/Src/Utills/ssrfGuard.Util.js`) using `ipaddr.js` and `dns.promises.lookup`, blocking private/loopback/link-local/reserved IPs, embedded credentials, local hostnames, and unsafe redirect targets.
- Built Monitor Zod validators (`Server/Src/Validator/monitor.Schema.js`).
- Built synthetic probe & incident state-machine service (`Server/Src/Services/ping.Service.js`), optional SMTP alert helper (`Server/Src/Services/alert.Service.js`), Monitor CRUD controller (`Server/Src/Controller/Monitor.Controller.js`), protected Monitor routes (`Server/Src/Routes/Monitor.routes.js`), and background ping worker (`Server/Src/Workers/ping.Worker.js`).
- Wired `/api/monitors`, `PATCH` CORS method, error handlers, and `startPingWorker()` in `Server/Server.js`.
- Added unit tests in `Server/Tests/` and updated `npm test` in `Server/package.json`.
- Restored `exports.refresh` and fixed `loginUser` error throwing in `Server/Src/Controller/User.Controller.js`; updated refresh cookie `path` to `/api` in `Server/Src/Config/Cookie.config.js`.
- Built Incidents routes/controller (`GET /api/incidents`, `PATCH /api/incidents/:id/acknowledge`, `PATCH /api/incidents/:id/resolve`).
- Built Status Pages validator, routes, and controller (`GET/POST/PUT/DELETE /api/status-pages` + public sanitized `GET /api/public/status/:slug`).
- Fixed client login/session flow (`AuthContext.jsx`, `axios.js`, `App.Routes.jsx`, `Login.page.jsx`, `client/.env`).
- Documented UI-to-functionality specs (`04-dashboard.md`, `05-monitors.md`, `06-create-monitor.md`).
- Extended `GET /api/monitors` with `uptime30d` (fleet + per-monitor) and `recentChecks` (up to 24 ticks).
- Built shared `AppLayout`, `StatusBadge`, `HeartbeatStrip`, `ConfirmModal`, API wrappers, and frontend screens: Dashboard (`/dashboard`), Monitors List (`/monitors`), and Add/Edit Monitor (`/monitors/new`, `/monitors/:id/edit`).
- Documented UI-to-functionality specs (`07-monitor-detail.md`, `08-incidents.md`, `09-status-pages.md`, `11-public-status.md`, `12-settings.md`).
- Built Monitor Detail (`/monitors/:id`) with Recharts response-time chart, Incidents (`/incidents`) with acknowledge/resolve, Status Pages (`/status-pages`, `/status-pages/new`, `/status-pages/:id`), Public Status Page (`/s/:slug`), Settings (`/settings`), and 404 page.
- Documented `01-landing.md` and built public Landing Page (`/`) with static Pricing/Pro previews, Features, How It Works, FAQ accordion, and route wiring.
- Added `PUT /api/me` and `DELETE /api/me` endpoints, sanitized `registerUser` response (omitting password hash), wired profile editing and account deletion in `Settings.page.jsx`, and added `.env.example` files and auth validator tests.
- Enabled `helmet()` and `compression()` in `Server.js`, marked `Forgot password?` disabled (post-launch) in `Login.page.jsx`, fixed render-purity lint warning in `Landing.page.jsx`, documented `02-03-auth.md`, and ran full end-to-end API integration verification.
- Rebuilt User Profile & Workspace Settings (`/settings`, `/profile`) from Stitch `Settings` design, extending `User` model and `PUT /api/me` with `avatar`, `timezone`, `dateFormat`, and `language`, plus avatar rendering in `AppLayout.jsx`.
- Audited and aligned all remaining screens with Stitch layouts: 2-column SSO row & Password Strength Meter on Auth (`Login.page.jsx`, `Register.page.jsx`), Trusted-By strip on `Landing.page.jsx`, 7/5 2-column grid + SSL Radar preview on `MonitorForm.page.jsx`, 8/4 2-column telemetry + probe configuration sidebar on `MonitorDetail.page.jsx`, diagnostic metrics + timeline stepper + MTTR summary on `Incidents.page.jsx`, and Recharts response-time benchmark chart on `PublicStatus.page.jsx`.
