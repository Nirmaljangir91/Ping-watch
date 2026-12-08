# Screen 11 — Public Status Page (`/s/:slug`)

**Design Source:** Stitch project `15566517091151251011` (`Public Status Page - Acme Cloud Desktop` / mobile)
**Access:** Public (no authentication required; only serves pages where `isPublic: true`)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Public Header (`PingWatch` badge, Page `title`, `description`, `Login` / `Dashboard` link) | Navigates to `/login` or `/dashboard` | `GET /api/public/status/:slug` | `title`, `description` | Loading / 404 Not Found / Loaded |
| Overall System Status Banner (`All Systems Operational` / `Partial Degradation` / `Service Outage`) | Reflects `overallStatus` | `GET /api/public/status/:slug` | `overallStatus` | Operational (green) / Degraded (amber) / Down (red) |
| Attached Service Cards | Lists each monitor's `name`, `url`, `status`, `24h uptime %`, `lastResponseMs`, `HeartbeatStrip` (`recentChecks`), and `lastCheckedAt` | `GET /api/public/status/:slug` | `monitors[]` | Empty / List |
| Recent Incidents History | Lists last 10 sanitized incidents (`monitorName`, `reason`, `status`, `startedAt`, `resolvedAt`) | `GET /api/public/status/:slug` | `recentIncidents[]` | Empty ("No recent incidents") / List |

## Needs Approval / Post-Launch
- **Needs Approval:** None — fully supported by `GET /api/public/status/:slug`.
- **Post-Launch:** `Subscribe to Updates` (Email/Slack/Webhook/RSS feed), multi-region probe breakdowns, and Scheduled Maintenance windows.
