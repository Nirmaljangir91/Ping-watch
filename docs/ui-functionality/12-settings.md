# Screen 12 — Settings (`/settings`)

**Design Source:** Stitch project `15566517091151251011` (`Settings - PingWatch Desktop` / `Settings - PingWatch` mobile)
**Access:** Protected (owner-only)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Settings Tabs (`General & Profile`, `Notification Channels`, `Billing & Usage`, `Danger Zone`) | Switches active settings section | — | — | Tabbed |
| Profile Card (`Name`, `Email`, User ID, Role) | Displays logged-in user details from `AuthContext` / `GET /api/me` | `GET /api/me` | `user` | Read-only in MVP until profile update approved |
| Notification Channels (`Email Dispatcher` active for `user.email`; Slack/PagerDuty/Webhooks **Post-launch**) | Displays active email alert target | — | `user.email` | Static/Post-launch |
| Usage Summary (`Active Monitors`, `Status Pages`) | Fetches counts from `GET /api/monitors` and `GET /api/status-pages` | `GET /api/monitors`, `GET /api/status-pages` | `summary.total`, `statusPages.length` | Loaded |
| Session & Danger Zone (`Sign Out` active; `Delete Account` **Needs approval** / disabled until `DELETE /api/me` approved) | `Sign Out` logs out user | `POST /api/logout` | — | Idle |

## Needs Approval
1. `PUT /api/me` (update user display `name` / preferences)
2. `DELETE /api/me` (delete account + cascade delete user's monitors, checks, incidents, and status pages)

## Marked Post-Launch
- Avatar photo upload, Timezone / Date format / Console Language selectors, 2FA badge, Weekly summary email toggle, Slack/PagerDuty/Webhook channels, Pro billing/Stripe quota cards, Audit log.
