# Screen 06 — Add / Edit Monitor (`/monitors/new`, `/monitors/:id/edit`)

**Design Source:** Stitch project `15566517091151251011` (`Create Monitor - PingWatch Desktop` / `Create Monitor` mobile)
**Access:** Protected (owner-only; `/monitors/:id/edit` loads monitor owned by logged-in user)

---

## 1. Visible Elements & Behavior Mapping

| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Breadcrumb (`Monitors > New Monitor` or `Edit Monitor`) + Header | `Monitors` navigates to `/monitors` | — | — | — | Default | Protected |
| `Import cURL` & `Documentation` Header Buttons | **Post-launch** (disabled / info tooltip in MVP) | — | — | — | Disabled | Protected |
| Monitor Type Selector (`HTTP(s)`, `TCP Port`, `Ping (ICMP)`, `DNS`, `SSL Only`) | `HTTP(s)` active by default; `TCP`/`ICMP`/`DNS`/`SSL Only` **Post-launch** (disabled with "Post-launch" badge) | — | — | — | `HTTP(s)` selected | Protected |
| `Friendly Name` Input (`#monitor-name`) | Updates `name` state | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.name` | Required, trimmed, 1–100 chars | Idle / Error | Protected |
| `Target Endpoint URL` Input (`#monitor-url`) | Updates `url` state | `POST /api/monitors`, `PUT /api/monitors/:id`, `POST /api/monitors/test` | `monitor.url` | Required, valid `http://` or `https://` URL, SSRF-checked on server | Idle / Error | Protected |
| `Test Endpoint` Button (`#test-url-btn`) | Sends one-off probe to current form URL, method, timeout, expectedStatusCodes, headers, keyword | `POST /api/monitors/test` | `{ ok, statusCode, responseMs, error }` | Same Zod `testMonitorUrlSchema` + SSRF guard | Idle / Probing / Reachable (green banner) / Unreachable (red banner) | Protected |
| Firewall / Docker On-Premise Probe Info Box (`View IPs`) | **Post-launch** static informational note | — | — | — | Static | Protected |
| `Check Interval` Selector (`30s PRO`, `1 min`, `5 min`, `10 min`, `30 min`) | Selects `intervalSec` (`60`, `300`, `600`, `1800`); `30s PRO` disabled (**Post-launch**) | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.intervalSec` | Must be `60 \| 300 \| 600 \| 1800` | Default `300` (5 min) | Protected |
| `HTTP Verb` Segmented Control (`GET`, `HEAD`, `POST`, `PUT`) | Selects `method` | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.method` | Enum `['GET','HEAD','POST','PUT']` | Default `GET` | Protected |
| `Request Timeout` Slider (`3s`–`30s`) | Adjusts `timeoutMs` (`3000`–`30000` ms) | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.timeoutMs` | Int `3000..30000` | Default `10000` (10s) | Protected |
| `Expected HTTP Status Code` Chips (`200`, `201`, `204`, `301`, `302`, `+ Custom Code`) | Multi-selects `expectedStatusCodes` | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.expectedStatusCodes` | Array (1..10) of ints `100..599` | Default `[200]` | Protected |
| `Custom Request Headers` Repeater (`Add Header`, key/value inputs, delete icon) | Adds/edits/removes `{ key, value }` pairs | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.headers` | Max 10 pairs; key 1..100, value 0..500 | Empty / N rows | Protected |
| `Keyword Assertion (Optional)` Input | Sets `keyword` substring to verify in response body | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.keyword` | Optional string, max 200 chars | Empty / Filled | Protected |
| `Tags` Input (optional comma/chip tags) | Sets `tags` array | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.tags` | Max 10 tags, each 1..32 chars | Empty / Tags | Protected |
| `SSL & Certificate Radar` Section (`30d / 14d / 7d`) | **Post-launch** (disabled preview card) | — | — | — | Disabled | Protected |
| `Incident Notification Mesh` (`Team Email Dispatch` active + `Slack` / `PagerDuty` / `SMS` **Post-launch**) | `Team Email Dispatch` displays logged-in user email (enabled by default when SMTP configured); Slack/PagerDuty/SMS disabled as **Post-launch** | — | `user.email` | — | Email active; others disabled | Protected |
| `Flapping Prevention Rule` (`Trigger incident alert only after N consecutive failed checks`) | Sets `failureThreshold` (`1`–`10`) | `POST /api/monitors` or `PUT /api/monitors/:id` | `monitor.failureThreshold` | Int `1..10` | Default `2` | Protected |
| `Cancel` / `Create Monitor` (or `Save Changes`) Footer Buttons | `Cancel` returns to `/monitors`; Submit validates with Zod, calls API, and navigates to `/monitors/:id` | `POST /api/monitors` or `PUT /api/monitors/:id` | Full monitor payload | Client Zod + server Zod + SSRF guard | Idle / Submitting / Validation error / Server error | Protected |

---

## 2. Backend Comparison & "Needs Approval"

### Already Supported
- All MVP fields (`name`, `url`, `method`, `intervalSec`, `timeoutMs`, `expectedStatusCodes`, `headers`, `keyword`, `failureThreshold`, `tags`) are already in `Monitor.js`, `monitor.Schema.js`, `ping.Service.js`, `POST /api/monitors`, `POST /api/monitors/test`, `GET /api/monitors/:id`, and `PUT /api/monitors/:id`.

### Needs Approval
- None required for Screen 06 — backend already supports the full MVP scope.

### Marked Post-Launch (Static / Disabled in MVP)
- `TCP Port`, `Ping (ICMP)`, `DNS`, `SSL Only` monitor types
- `30s PRO` check interval
- `Import cURL` & `View IPs` static edge IP list
- `SSL & Certificate Radar` alerts
- `Slack Webhook`, `PagerDuty Tier 1`, `SMS Emergency Broadcast` channels
