# Screen 07 — Monitor Detail (`/monitors/:id`)

**Design Source:** Stitch project `15566517091151251011` (`Monitor Detail - PingWatch Desktop` / `Monitor Detail - PingWatch` mobile)
**Access:** Protected (owner-only)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Breadcrumb (`Monitors / <Name>`) + Target URL external link + interval/last-ping subtitle + Status Badge | `Monitors` navigates to `/monitors` | `GET /api/monitors/:id` | `monitor` | Loading / Loaded / 404 |
| `Run Check Now`, `Pause/Resume Monitor`, `Edit Settings`, `Delete` buttons | Trigger probe, toggle `isPaused`, go to `/monitors/:id/edit`, or open Delete modal | `POST /api/monitors/:id/check`, `PATCH /pause\|resume`, `DELETE /:id` | `monitor` | Busy / Idle |
| 4 KPI Cards (`24h Uptime`, `7d Uptime`, `30d Uptime`, `Avg Latency` + computed `p95`) | Displays aggregated window stats | `GET /api/monitors/:id` | `stats` | Loading / `—` / Value |
| `Response Time Telemetry` Recharts AreaChart + Time Window Tabs (`24 Hours`, `7 Days`, `30 Days`) | Changes `hours` query (`24`, `168`, `720`) and plots `responseMs` over time (showing avg/peak/min) | `GET /api/monitors/:id/checks?hours=...&limit=200` | `checks` | Loading / Empty / Chart |
| `30-Day Continuous Availability` Ribbon | Displays daily/check health ticks from recent check history | `GET /api/monitors/:id/checks?hours=720&limit=500` | `checks` | Empty / Ribbon |
| `Live Probing Checks` Table (Desktop) / Cards (Mobile) | Lists recent checks (`checkedAt`, `ok`/`statusCode`, `responseMs`, `error`); `DNS Lookup`/`SSL Handshake`/`Multi-region` marked **Post-launch** | `GET /api/monitors/:id` | `recentChecks` | Empty / Populated |
| `Recent Incidents` Panel | Lists monitor's recent incidents with duration and status | `GET /api/monitors/:id` | `recentIncidents` | Empty / List |

## Needs Approval / Post-Launch
- **Needs Approval:** None — fully supported by `GET /api/monitors/:id` and `GET /api/monitors/:id/checks`.
- **Post-Launch:** Multi-region probe breakdown (Frankfurt, N. Virginia, Tokyo) and per-phase DNS/TLS handshake timing columns.
