# PingWatch Data Model

All user-owned collections (`Monitor`, `Check`, `Incident`, `StatusPage`) store a `user` ObjectId reference to `User` and must filter by `req.user.userId` on every authenticated read, update, and delete.

---

## 1. User (`Server/Src/models/User.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `name` | String | required, trim, lowercase, unique, sparse | Display / account handle |
| `email` | String | required, trim, lowercase, unique, email regex | Login & alert recipient |
| `password` | String | required unless `googleId`, `select: false`, bcrypt hashed | Min 8 chars in Zod |
| `googleId` | String | unique, sparse, indexed | Reserved for OAuth |
| `refreshTokenHash` | String | default `null`, `select: false` | SHA-256 hash of active refresh token |
| `role` | String | enum `['user', 'admin']`, default `'user'` | Authorization role |
| `avatar` | String | default `null` | Base64 PNG/JPEG/WebP data URI (max ~220 KB) |
| `timezone` | String | default `'America/New_York'`, max 80 chars | Display timezone preference |
| `dateFormat` | String | enum `['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY']`, default `'YYYY-MM-DD'` | Date formatting preference |
| `language` | String | enum `['en-US', 'de-DE', 'ja-JP', 'fr-FR']`, default `'en-US'` | Console locale preference |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Auto-managed |

**Indexes:**
- `email`: unique
- `name`: unique, sparse
- `googleId`: unique, sparse

---

## 2. Monitor (`Server/Src/models/Monitor.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `user` | ObjectId (ref `User`) | required, indexed | Owner of the monitor |
| `name` | String | required, trim, 1..100 chars | Friendly monitor name |
| `url` | String | required, trim, HTTP/HTTPS only | Validated by SSRF guard |
| `method` | String | enum `['GET', 'HEAD', 'POST', 'PUT']`, default `'GET'` | HTTP verb for synthetic check |
| `intervalSec` | Number | allowed `[60, 300, 600, 1800]`, default `300` | Check cadence in seconds |
| `timeoutMs` | Number | min `3000`, max `30000`, default `10000` | Per-request abort timeout |
| `expectedStatusCodes` | `[Number]` | default `[200]`, each 100..599 | HTTP codes treated as healthy |
| `headers` | `[{ key, value }]` | default `[]`, max 10 pairs | Optional custom request headers |
| `keyword` | String | trim, max 200 chars, default `null` | Optional body substring check (case-sensitive) |
| `failureThreshold` | Number | min `1`, max `10`, default `2` | Consecutive failures before `down` + incident |
| `tags` | `[String]` | default `[]`, max 10 tags | Organizational labels (e.g., `prod`, `api`) |
| `isPaused` | Boolean | default `false` | Skipped by ping worker when `true` |
| `status` | String | enum `['up', 'down', 'degraded', 'pending']`, default `'pending'` | Latest computed state |
| `consecutiveFailures` | Number | default `0` | Reset to `0` on healthy check |
| `lastCheckedAt` | Date | default `null` | Timestamp of last executed probe |
| `lastStatusChangeAt` | Date | default `null` | Timestamp when `status` last changed |
| `lastStatusCode` | Number | default `null` | Last HTTP status code received |
| `lastResponseMs` | Number | default `null` | Last latency in milliseconds |
| `lastError` | String | default `null` | Last failure reason if any |
| `nextCheckAt` | Date | default `Date.now` | Next scheduled probe timestamp |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Auto-managed |

**Indexes:**
- `{ user: 1, createdAt: -1 }` — owner fleet listing
- `{ isPaused: 1, nextCheckAt: 1 }` — worker due-monitor polling

---

## 3. Check (`Server/Src/models/Check.js`)

Individual synthetic probe results. Automatically purged after 30 days via TTL index.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `monitor` | ObjectId (ref `Monitor`) | required | Parent monitor |
| `user` | ObjectId (ref `User`) | required | Denormalized owner for direct scoping |
| `ok` | Boolean | required | `true` if check passed status + keyword assertions |
| `statusCode` | Number | default `null` | HTTP status code (`null` on network/timeout/SSRF error) |
| `responseMs` | Number | required | End-to-end probe duration in ms |
| `error` | String | default `null` | Error summary when `ok === false` |
| `checkedAt` | Date | default `Date.now` | Probe completion time |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Auto-managed |

**Indexes:**
- `{ monitor: 1, checkedAt: -1 }` — recent checks & latency chart queries
- `{ checkedAt: 1 }` with `{ expireAfterSeconds: 2592000 }` (30 days TTL)

---

## 4. Incident (`Server/Src/models/Incident.js`)

Opened automatically by the ping worker when `consecutiveFailures >= failureThreshold` and closed automatically when a monitor recovers (`ok === true`).

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `monitor` | ObjectId (ref `Monitor`) | required | Affected monitor |
| `user` | ObjectId (ref `User`) | required | Owner |
| `status` | String | enum `['ongoing', 'acknowledged', 'resolved']`, default `'ongoing'` | Incident lifecycle state |
| `startedAt` | Date | default `Date.now` | When outage threshold was breached |
| `acknowledgedAt` | Date | default `null` | When user acknowledged |
| `resolvedAt` | Date | default `null` | `null` while active |
| `reason` | String | default `null` | Failure description (e.g., `HTTP 504`, `Timeout`) |
| `statusCode` | Number | default `null` | Triggering HTTP code if applicable |
| `alertSent` | Boolean | default `false` | Whether alert email was dispatched |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Auto-managed |

**Indexes:**
- `{ user: 1, startedAt: -1 }` — user incident history
- `{ monitor: 1, resolvedAt: 1 }` — active incident lookup per monitor

---

## 5. StatusPage (`Server/Src/models/StatusPage.js`)

Public or private status pages exposing selected monitors by slug.

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `user` | ObjectId (ref `User`) | required | Owner |
| `slug` | String | required, unique, lowercase, trim | Public URL slug `/s/:slug` |
| `title` | String | required, trim, max 100 chars | Page heading |
| `description` | String | trim, max 500 chars, default `''` | Optional subtitle |
| `monitors` | `[ObjectId]` (ref `Monitor`) | default `[]` | Monitors displayed on page |
| `isPublic` | Boolean | default `true` | Visibility toggle |
| `createdAt`, `updatedAt` | Date | `timestamps: true` | Auto-managed |

**Indexes:**
- `{ slug: 1 }` (unique)
- `{ user: 1, createdAt: -1 }`
