# Screens 09 & 10 — Status Pages List & Editor (`/status-pages`, `/status-pages/new`, `/status-pages/:id`)

**Design Source:** Stitch project `15566517091151251011` (`Status Pages - PingWatch Desktop` / `Status Pages - PingWatch` mobile)
**Access:** Protected (owner-only)

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Header + Search + `+ Create Status Page` CTA | Search filters pages; CTA navigates to `/status-pages/new` | `GET /api/status-pages` | `statusPages` | Loading / Empty / List |
| Summary KPI Cards (`Total Pages`, `Public Pages`, `Attached Monitors`) | Computed from user's status pages | `GET /api/status-pages` | `statusPages` | Loaded |
| Status Page Cards | Shows title, public/private badge, `/s/:slug` link (`Copy URL` + `Preview`), attached monitors with live statuses, `Edit Page` (`/status-pages/:id`), `Delete` (`ConfirmModal`) | `DELETE /api/status-pages/:id` | `statusPage` | Public / Private |
| Status Page Editor (`/status-pages/new`, `/status-pages/:id`) | Form with `Title`, `Slug` (auto-slugify helper, lowercase `[a-z0-9-]`), `Description`, `Public` toggle, and multi-select checkboxes for user's monitors; validated with Zod | `POST /api/status-pages`, `PUT /api/status-pages/:id`, `GET /api/status-pages/:id`, `GET /api/monitors` | `title`, `slug`, `description`, `monitors`, `isPublic` | Loading / Submitting / Validation error |

## Needs Approval / Post-Launch
- **Needs Approval:** None — supported by existing `/api/status-pages` endpoints.
- **Post-Launch:** Active email/SMS/webhook subscribers count (`1,248`), Custom Domain SSL (`status.acmecloud.com`), Whitelabel toggle, Password/SSO private page protection.
