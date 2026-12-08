# Screen 04 — Dashboard (`/dashboard`)

**Design Source:** Stitch project `15566517091151251011` (`Dashboard - PingWatch Desktop` / `PingWatch Dashboard` mobile)
**Access:** Protected (requires authenticated user; owner-scoped data only)

---

## 1. Visible Elements & Behavior Mapping

### Persistent Shell (AppLayout — Sidebar + Topbar + Mobile Bottom Nav)
| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Brand Header (`PingWatch`) | Navigate to `/dashboard` | — | — | — | Static | Protected |
| Sidebar Nav: `Dashboard`, `Monitors`, `Incidents`, `Status Pages`, `Settings` | Navigate to route (`/dashboard`, `/monitors`, `/incidents`, `/status-pages`, `/settings`) | — | Active route highlight | — | Active/Idle | Protected |
| User Profile Footer (name, avatar initial, role/plan label, Logout button) | `Logout` calls `logout()` and redirects to `/login` | `POST /api/logout` | `user.name`, `user.email` | — | Loading / Idle | Protected |
| Topbar Search Input (`Search monitors, incidents...`) | Filters visible dashboard monitor cards & recent incidents locally (or navigates to `/monitors?search=...` on Enter) | — | Search query string | Max 100 chars | Empty / Filtered | Protected |
| Topbar System Health Pill (`All Systems Operational` / `Degraded` / `Outage Detected`) | Reflects live fleet summary (`summary.down`, `summary.degraded`) | `GET /api/monitors` | `summary` | — | Loading / Operational / Degraded / Down | Protected |
| Topbar `+ New Monitor` Button | Navigate to `/monitors/new` | — | — | — | Default | Protected |
| Mobile Header + Drawer / Bottom Tab Bar (`<768px`) | Toggle navigation / switch top-level routes | — | — | — | Open / Closed | Protected |

### Page Header & Alert Banner
| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Title (`System Telemetry`) + Live pulse badge (`Live Ingestion` / `Updated Xs ago`) | Auto-polls every 15s (or manual refresh) | `GET /api/monitors`, `GET /api/incidents` | Last fetched timestamp | — | Polling / Error | Protected |
| `Configure Thresholds` Button | **Post-launch** (disabled / tooltip in MVP; per-monitor thresholds configured in Monitor Edit) | — | — | — | Disabled | Protected |
| `+ Add Monitor` Button | Navigate to `/monitors/new` | — | — | — | Default | Protected |
| Critical Breach Banner (shown only when `ongoing` incident exists) | Shows affected monitor name, `reason`, `startedAt` relative time; `Investigate Incident` navigates to `/incidents` or `/monitors/:id`; `×` dismisses banner for current session | `GET /api/incidents?status=ongoing` | `incident.monitor.name`, `incident.reason`, `incident.startedAt` | — | Hidden (when 0 active) / Visible / Dismissed | Protected |

### KPI Summary Cards (4 Cards)
| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Card 1: `Total Fleet` | Displays total monitors count (`summary.total`) | `GET /api/monitors` | `summary.total` | — | Loading skeleton / `0` / Count | Protected |
| Card 2: `Healthy Monitored` | Displays `summary.up / summary.total` and `% operational` | `GET /api/monitors` | `summary.up`, `summary.total` | — | Loading / Calculated | Protected |
| Card 3: `Degraded & Down` | Displays `summary.down + summary.degraded`; clicking filters/navigates to down monitors | `GET /api/monitors` | `summary.down`, `summary.degraded` | — | Loading / `0` (green) / `>0` (red) | Protected |
| Card 4: `Fleet Reliability (24h / 30d)` | Displays `summary.uptime24h` (and `summary.avgResponseMs`) | `GET /api/monitors` | `summary.uptime24h`, `summary.avgResponseMs` | — | Loading / `—` (no checks yet) / `%` | Protected |

### Fleet Filter Bar & Monitor Cards Grid / List
| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Status Filter Tabs: `All (N)`, `Up (N)`, `Down (N)`, `Paused (N)` | Filters displayed monitor cards by status | `GET /api/monitors` | `monitors`, `summary` | — | Active tab highlighted | Protected |
| View Toggle (`grid_view` / `view_list`) | Toggles between card grid and compact list layout | — | Local UI state | — | Grid / List | Protected |
| Monitor Card (per monitor) | Clicking card title/body opens `/monitors/:id`; `Investigate` (when `down`) opens `/monitors/:id`; `...` menu allows Pause/Resume, Run Check Now, Edit, Delete | `GET /api/monitors`, `PATCH /api/monitors/:id/pause`, `PATCH /api/monitors/:id/resume`, `POST /api/monitors/:id/check`, `DELETE /api/monitors/:id` | `name`, `url`, `status`, `isPaused`, `uptime24h`, `lastResponseMs`, `lastCheckedAt`, `lastError` | — | Up / Down / Degraded / Paused / Pending / Empty state | Protected |
| Empty State (when `summary.total === 0`) | Shows onboarding card with `+ Add Monitor` CTA to `/monitors/new` | — | — | — | Visible when 0 monitors | Protected |

### Recent Incidents Table & Probing Nodes Card
| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| `Recent Incidents Log` Table (Mobile: Incident Cards) | Lists latest 5 incidents; `View Incident Archives` navigates to `/incidents`; clicking row opens `/monitors/:id` | `GET /api/incidents?days=7` | `monitor.name`, `reason`, `startedAt`, `resolvedAt`, `status` | — | Loading / Empty ("No incidents in last 7 days") / List | Protected |
| `Download CSV Audit` Button | Exports currently loaded incidents as client-side CSV (or **Post-launch** if server PDF/audit) | — | `incidents` | — | Disabled when empty | Protected |
| `Probing Nodes` Card | **Post-launch** (multi-region edge probes are post-launch; MVP displays single local PingWatch worker node status as static/informational) | — | — | — | Static MVP notice | Protected |

---

## 2. Backend Comparison & "Needs Approval"

### Already Supported
- `GET /api/monitors` returns `monitors` + `summary` (`total`, `up`, `down`, `degraded`, `paused`, `pending`, `avgResponseMs`, `uptime24h`).
- `GET /api/incidents?days=7` returns `incidents` + `summary`.
- `PATCH /api/monitors/:id/pause`, `PATCH /api/monitors/:id/resume`, `POST /api/monitors/:id/check`, `DELETE /api/monitors/:id`.

### Needs Approval (Optional Enhancements)
1. **30-day fleet uptime (`summary.uptime30d`) in `GET /api/monitors`**: The Stitch Dashboard card labels reliability as `30d Fleet Reliability`, while `GET /api/monitors` currently aggregates `uptime24h`. Approve adding `uptime30d` aggregation to `GET /api/monitors` (or keep `24h` label for MVP)?
2. **24h mini heartbeat bar ticks per monitor in `GET /api/monitors`**: Monitor cards show a 24h status bar strip. Approve including the last 24 check outcomes (`recentChecks: [{ ok, checkedAt }]` capped at 24) per monitor in `GET /api/monitors`?

### Marked Post-Launch (Static / Disabled in MVP)
- Multi-region probing nodes (`us-east-1`, `eu-central-1`, `ap-southeast-1` latency breakdown)
- `Configure Thresholds` global modal
- `Pro Account` / billing-cycle delta labels (`+2 this billing cycle`)
