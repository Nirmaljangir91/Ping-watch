# Screen 08 — Incidents (`/incidents`)

**Design Source:** Stitch project `15566517091151251011` (`Incidents - PingWatch Desktop` / `Incidents Tracker` mobile)
**Access:** Protected (owner-only)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Status Filter Pills (`All`, `Ongoing`, `Acknowledged`, `Resolved`) | Filters incidents list | `GET /api/incidents?status=...&days=...` | `summary`, `incidents` | Active pill highlighted |
| Time Window Select (`Past 7 Days`, `Past 30 Days`, `Past 90 Days`) + Monitor Filter Select | Updates `days` and `monitorId` query params | `GET /api/incidents`, `GET /api/monitors` | `incidents`, `monitors` | Loading / Loaded |
| `Export Log (CSV)` Button | Exports filtered incidents to CSV | — | `incidents` | Disabled if empty |
| Active Incident Banner / Card (for ongoing/acknowledged incidents) | Shows monitor name, URL, `reason`, duration timer, `Acknowledge` (`PATCH /acknowledge`), `Resolve Incident` (`PATCH /resolve`) | `PATCH /api/incidents/:id/acknowledge`, `PATCH /api/incidents/:id/resolve` | `incident` | Ongoing / Acknowledged / Empty |
| Incidents Archive Table (Desktop) / Cards (Mobile) | Displays Monitor, Root Cause (`reason`), Detected At, Duration, Status, Actions | `GET /api/incidents` | `incidents` | Loading / Empty / List |

## Needs Approval / Post-Launch
- **Needs Approval:** None — supported by existing `/api/incidents` endpoints.
- **Post-Launch:** `Post Status Update` timeline notes, `Severity Classification` (`P1–P4`), `Incident Commander` assignment, and PDF post-mortem reports.
