# Screen 12 — User Profile & Workspace Settings (`/settings`, `/profile`)

**Design Source:** Stitch project `15566517091151251011` (`Settings - PingWatch Desktop` / `Settings - PingWatch` mobile)
**Access:** Protected (owner-only)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Horizontal Tab Strip (`General & Profile`, `Notification Channels`, `Workspace & Usage`, `Danger Zone`) | Focuses section or shows full mosaic grid | — | — | Tabbed |
| Avatar & Identity Quickstrip (80px avatar, camera overlay, `Change Photo`, `Remove`, user name, `ID: usr_...`, email) | File picker crops/resizes PNG/JPEG/WebP to 160×160 JPEG client-side; `Remove` clears `avatar` | `PUT /api/me` | `user.avatar` | Initials / Photo |
| Profile Form (`Full Name`, `Email Address` verified, `Timezone`, `Date & Time Format`, `Console Language`, `Cancel`, `Save Changes`) | Validates with Zod and persists profile & regional preferences in MongoDB + `AuthContext` | `PUT /api/me` | `name`, `avatar`, `timezone`, `dateFormat`, `language` | Idle / Saving / Validation error |
| Notification Channels (`Email Dispatcher` active; Slack/PagerDuty/Webhooks **Post-launch**) | Displays connected user email channel | — | `user.email` | Active / Post-launch |
| Starter Workspace Quota & Probing Geographies | Displays monitor count (`/ 50`), status pages (`/ 10`), and worker status | `GET /api/monitors`, `GET /api/status-pages` | `summary.total`, `statusPages.length` | Loaded |
| Session & Danger Zone (`Sign Out`, `Delete Account` + `ConfirmModal`) | `Sign Out` logs out; `Delete Account` cascade-deletes account and telemetry | `POST /api/logout`, `DELETE /api/me` | — | Idle / Confirming / Deleting |
