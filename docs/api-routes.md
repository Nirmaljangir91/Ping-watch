# PingWatch API Routes

Base prefix: `/api`
Standard JSON response envelope:
- Success: `{ "statusCode": number, "message": string, "data": any, "success": true }`
- Error: `{ "success": false, "message": string, "errors"?: [{ "field": string, "message": string }] }`

All routes marked **Protected** require `Authorization: Bearer <accessToken>` via `auth` middleware. Every protected resource query MUST filter by `user: req.user.userId`.

---

## 1. Auth Routes (`Server/Src/Routes/User.routes.js`) — Implemented

| Method | Route | Access | Rate Limit / Validation | Description |
|---|---|---|---|---|
| POST | `/api/reg` | Public | `authLimiter`, `registerSchema` | Register a new user |
| POST | `/api/log` | Public | `authLimiter`, `loginSchema` | Login and set `refreshToken` HTTP-only cookie |
| POST | `/api/refresh` | Public | Cookie `refreshToken` | Rotate refresh token and issue new access token |
| POST | `/api/logout` | Public | Cookie `refreshToken` | Revoke refresh token hash and clear cookie |
| GET | `/api/me` | Protected | `auth` | Fetch logged-in user profile |
| PUT | `/api/me` | Protected | `auth`, `updateProfileSchema` | Update logged-in user's profile (`name`, `avatar`, `timezone`, `dateFormat`, `language`) |
| DELETE | `/api/me` | Protected | `auth` | Delete logged-in user and cascade-delete all owned monitors, checks, incidents, and status pages |

---

## 2. Monitor Routes (`Server/Src/Routes/Monitor.routes.js`) — Current Slice

All monitor URLs are validated by the Zod schema AND verified against SSRF rules (protocol `http:`/`https:`, no localhost/private/link-local/loopback/reserved IP ranges via DNS resolution) before saving, testing, or probing.

| Method | Route | Access | Validation | Description |
|---|---|---|---|---|
| GET | `/api/monitors` | Protected | Query: `status`, `tag`, `search` | List logged-in user's monitors (`uptime24h`, `uptime30d`, `recentChecks` up to 24 ticks) + summary metrics (`total`, `up`, `down`, `degraded`, `paused`, `pending`, `avgResponseMs`, `uptime24h`, `uptime30d`) |
| POST | `/api/monitors` | Protected | `createMonitorSchema` + SSRF guard | Create a monitor and schedule immediate first check (`nextCheckAt: now`) |
| POST | `/api/monitors/test` | Protected | `testMonitorUrlSchema` + SSRF guard | Perform a one-off synthetic probe of a URL without saving (used by "Test Endpoint" button) |
| GET | `/api/monitors/:id` | Protected | ObjectId + owner check | Get single monitor details, recent checks (`limit` up to 100), uptime stats (`24h`, `7d`, `30d`), and recent incidents |
| PUT | `/api/monitors/:id` | Protected | `updateMonitorSchema` + SSRF guard | Update monitor settings |
| PATCH | `/api/monitors/:id/pause` | Protected | Owner check | Pause monitoring (`isPaused: true`) |
| PATCH | `/api/monitors/:id/resume` | Protected | Owner check | Resume monitoring (`isPaused: false`, `nextCheckAt: now`, `status: 'pending'`) |
| POST | `/api/monitors/:id/check` | Protected | Owner check + SSRF guard | Trigger an immediate manual probe for a monitor |
| DELETE | `/api/monitors/:id` | Protected | Owner check | Delete monitor and its associated checks and incidents |
| GET | `/api/monitors/:id/checks` | Protected | Owner check, query `hours` (default `24`), `limit` (default `50`, max `500`) | Fetch paginated/windowed check history for charts and live check log |

---

## 3. Incident Routes (`Server/Src/Routes/Incident.routes.js`) — Implemented

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/incidents` | Protected | List incidents for logged-in user (filter by `status`, `monitorId`, `days`) |
| PATCH | `/api/incidents/:id/acknowledge` | Protected | Mark ongoing incident as `acknowledged` |
| PATCH | `/api/incidents/:id/resolve` | Protected | Manually resolve incident (`resolvedAt: now`) |

---

## 4. Status Page Routes (`Server/Src/Routes/StatusPage.routes.js` & `PublicStatus.routes.js`) — Implemented

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/status-pages` | Protected | List user's status pages |
| GET | `/api/status-pages/:id` | Protected | Get single status page owned by user |
| POST | `/api/status-pages` | Protected | Create status page (verify all attached `monitors` belong to user) |
| PUT | `/api/status-pages/:id` | Protected | Update status page |
| DELETE | `/api/status-pages/:id` | Protected | Delete status page |
| GET | `/api/public/status/:slug` | Public | Public status page payload (only when `isPublic: true`, sanitized monitor fields only — no internal headers/user info) |
