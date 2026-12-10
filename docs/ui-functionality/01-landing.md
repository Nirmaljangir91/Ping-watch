# Screen 01 — Landing Page (`/`)

**Design Source:** Stitch project `15566517091151251011` (`Landing Page - PingWatch Desktop` / `PingWatch - Uptime Monitoring SaaS` mobile)
**Access:** Public (accessible to all visitors; authenticated users see a `Dashboard` CTA in addition to public marketing links)

---

## Visible Elements & Behavior
| Element | Action | API Call | Data | States |
|---|---|---|---|---|
| Top Navbar (`PingWatch` logo, `Features`, `How it works`, `Pricing`, `FAQ` anchor links, `Sign In` -> `/login`, `Start Free Monitoring` -> `/register` or `Dashboard` -> `/dashboard` when authenticated) | Scrolls to section or navigates to `/login`, `/register`, `/dashboard` | — | `isAuthenticated` | Public / Authenticated |
| Hero Section (Badge, Headline *"Know when your site goes down, before your customers do"*, Primary CTA -> `/register`, Secondary CTA -> `#how-it-works`, Trust bullets) | Navigates to `/register` or scrolls | — | Static | Default |
| Hero Live Telemetry Preview Card (static showcase of `Core API Cluster`, `99.98% Uptime`, `28ms P95 Latency`, 30-bar availability strip, and response curve preview) | Visual product preview | — | Static demo metrics | Responsive |
| Features Grid (6 cards: `1-Minute Cadence Checks`, `Instant Email Alerts`, `Branded Public Status Pages`, `Response-Time Telemetry`, `Flapping Prevention`, `Incident Root-Cause Logs`) | Informational cards | — | Static | Grid 1/2/3 cols |
| How It Works (3 steps: `01 Add Your Endpoint`, `02 Automated Synthetic Probing`, `03 Instant Alert & Status Page`) | Informational walkthrough | — | Static | Responsive |
| Pricing Section (`Monthly` / `Annual -20%` toggle + `Hobby & Starter $0`, `Pro Fleet $29/$23`, `Enterprise $99/$79`) | Toggle updates displayed static prices; `Get Started Free` navigates to `/register`; Pro/Enterprise buttons are **Post-launch** (disabled / static preview per `README.md`) | — | Static | Monthly / Annual |
| FAQ Accordion (5 questions) | Clicking question expands/collapses answer | — | Local state | Collapsed / Expanded |
| Final CTA Banner + Footer | Navigates to `/register` | — | Static | Default |

## Needs Approval / Post-Launch
- **Needs Approval:** None.
- **Post-Launch (Static Only per `README.md`):** Pro/Enterprise paid checkout plans, multi-region quorum badges, SSL radar & Slack/PagerDuty/SMS channel marketing copy.
