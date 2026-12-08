# Screen 05 — Monitors List (`/monitors`)

**Design Source:** Stitch project `15566517091151251011` (`Monitors - PingWatch Desktop` / `Monitors List` mobile)
**Access:** Protected (owner-scoped monitors only)

---

## 1. Visible Elements & Behavior Mapping

| Element | Action | API Call | Data | Validation | States | Access |
|---|---|---|---|---|---|---|
| Page Title (`Monitors Fleet`), total count badge (`N monitors`) | Displays `summary.total` | `GET /api/monitors` | `summary.total` | — | Loading / Loaded | Protected |
| `Export Fleet` Button | Downloads current monitor list as CSV (client-side) | — | `monitors` | — | Disabled when 0 monitors | Protected |
| `+ New Monitor` Button | Navigate to `/monitors/new` | — | — | — | Default | Protected |
| Status Filter Pills: `All (N)`, `Up (N)`, `Down (N)`, `Paused (N)` | Filters table/cards via query param or client state | `GET /api/monitors?status=...` | `monitors`, `summary` | — | Active pill highlighted | Protected |
| `Tag` Dropdown Filter (`All Tags` + unique user tags) | Filters monitors by tag | `GET /api/monitors?tag=...` | `monitor.tags` | — | All / Tag selected | Protected |
| Search Input (top bar / mobile search) | Filters monitors by name or URL | `GET /api/monitors?search=...` | `monitor.name`, `monitor.url` | Max 100 chars | Empty / Filtered | Protected |
| Mini Summary Strip (4 cards): `Global Uptime (24h)`, `Mean Latency`, `Degraded / Unreachable`, `Probes Dispatched` | Displays fleet metrics from `summary` | `GET /api/monitors` | `summary.uptime24h`, `summary.avgResponseMs`, `summary.down + summary.degraded` | — | Loading / Loaded | Protected |
| Auto-refresh Indicator (`Auto-refreshing every 15s`) | Polls `GET /api/monitors` every 15s | `GET /api/monitors` | — | — | Active | Protected |
| Bulk Selection Checkboxes + Bulk Action Bar (`Selected X of N`: `Pause`, `Resume`, `Delete`, `Assign Tag`) | `Pause` / `Resume` / `Delete` execute existing single-item endpoints for selected IDs (with delete confirmation modal); `Assign Tag` **Post-launch** or via Edit | `PATCH /api/monitors/:id/pause`, `PATCH /api/monitors/:id/resume`, `DELETE /api/monitors/:id` | Selected monitor IDs | Confirm modal before bulk delete | 0 selected (hidden/disabled) / N selected | Protected |
| Monitors Table (Desktop) / Monitor Cards (Mobile) | Columns: Select, Status Badge (`UP`/`DOWN`/`DEGRADED`/`PAUSED`/`PENDING`), Monitor Name + Tag + URL, 24h Heartbeat Strip, 24h/30d Uptime, Avg Latency (or last error e.g. `HTTP 504`), Interval, Last Checked, Actions | `GET /api/monitors` | All monitor fields | — | Loading / Empty / Error / Populated | Protected |
| Row Action: Monitor Name Link | Navigate to `/monitors/:id` | — | `monitor._id` | — | Default | Protected |
| Row Action: `Investigate` (when `down`) | Navigate to `/monitors/:id` | — | `monitor._id` | — | Visible when `down` | Protected |
| Row Action: `Pause` / `Resume` Button | Toggles monitoring state immediately | `PATCH /api/monitors/:id/pause` or `/resume` | `monitor.isPaused` | — | Loading spinner / Updated | Protected |
| Row Action: `Edit` Button | Navigate to `/monitors/:id/edit` | — | `monitor._id` | — | Default | Protected |
| Row Action: `Delete` Button | Opens Screen 14 Delete Confirmation Modal; confirming deletes monitor | `DELETE /api/monitors/:id` | `monitor._id`, `monitor.name` | Confirmation required | Modal closed / Open / Deleting | Protected |
| Pagination Controls (Mobile/Desktop when >10 monitors) | Slices client list (10 per page) | — | Page index | — | Prev / Next disabled at bounds | Protected |

---

## 2. Backend Comparison & "Needs Approval"

### Already Supported
- `GET /api/monitors` (supports `status`, `tag`, `search` query params), `PATCH /api/monitors/:id/pause`, `PATCH /api/monitors/:id/resume`, `DELETE /api/monitors/:id`.

### Needs Approval (Optional Enhancements)
1. **24h heartbeat ticks & 30d uptime per monitor in `GET /api/monitors`**: Same enhancement noted in `04-dashboard.md` — adding `uptime30d` and last 24 `recentChecks` (`{ ok, checkedAt }`) per monitor to `GET /api/monitors` lets the table render real heartbeat bars without N+1 requests.
2. **Bulk monitor actions (`POST /api/monitors/bulk`)**: Optional; without it, the frontend can safely invoke existing single-item endpoints via `Promise.allSettled`.

### Marked Post-Launch (Static / Disabled in MVP)
- `Probes Dispatched (1h)` global cluster counter (`14,240`) and `Cluster: US-East Multi-AZ` subtitle
- `TCP` / `Redis` probe badges (`PostgreSQL Primary Cluster tcp-probe`) — MVP supports HTTP(S) monitors only
- Bulk `Assign Tag` toolbar button (tags are edited in Add/Edit Monitor)
