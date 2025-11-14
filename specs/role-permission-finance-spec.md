# Role-Limited Admin Experience & Finance UX Overhaul – Technical Specification

## 1. Context & Objectives
- **Business goal**: reinforce separation between operational admins and real-money gameplay, and lift conversion by tightening the finance UX for regular users.
- **Current stack**: Node.js (Express 5), Prisma/PostgreSQL, Socket.IO, JWT auth. Prisma schema already supports `UserRole`, `FinanceRequest`, `Transaction`, etc. (see `prisma/schema.prisma`).
- **Success metrics**
  1. Admin accounts can no longer create deposits/withdrawals, place slot bets, lottery orders, or trigger finance transactions through the API/GUI.
  2. Regular users complete deposit/withdrawal flows from dedicated screens with < 3 primary actions and contextual status feedback.
  3. UI refresh produces higher engagement (target CTR +10% on key actions) through a high-energy theme.

## 2. Scope
| In Scope | Out of Scope |
| --- | --- |
| Role-based gating on backend & frontend | Creating new admin role tiers |
| Dedicated Deposit + Withdraw screens & APIs | Replacing payment providers |
| Analytics-only admin dashboard (real-time + historical) | Building full BI pipelines |
| Theme refresh for user + admin SPA shells | Mobile app design parody |
| Audit logging for blocked admin attempts | Consent / KYC rework |

## 3. Personas & Permissions
| Persona | Allowed | Blocked |
| --- | --- | --- |
| **Admin** (`UserRole.admin`) | View analytics, monitor live data, approve/reject finance requests, change global settings (`Setting` table) | Trigger deposits/withdrawals, initiate slot spins or lottery tickets, manually insert `Transaction` rows, access user-facing dashboards |
| **User** (`UserRole.user`) | Manage account, visit dashboard, place slot bets/lottery tickets, create finance requests through new dedicated screens | Access admin panels, edit site-wide settings |

Implementation detail:
- Introduce route-level metadata (`requiredRole`, `blockedRoles`) checked inside `auth.middleware.js`.
- Finance, slot, lottery controllers reject admin role early (`403` with `code=ROLE_BLOCKED`).
- Socket namespaces reused but drop events if `role !== user`.

## 4. Functional Requirements
### 4.1 Admin Restrictions
1. **API Guardrails**
   - `POST /finance/deposit`, `POST /finance/withdraw`, slot play routes, lottery ticket routes, and any `Transaction` mutators must return `403` for admins.
   - If an admin attempts a blocked action, create an `AdminLog` entry (`action=system_setting`, `metadata.blocked_action`).
2. **UI**
   - Hide CTA buttons for game play/finance across admin screens.
   - Admin navigation only shows: `Analytics`, `Finance Review`, `User Management (read-only balance)`, `Site Settings`.

### 4.2 User Finance Separation
1. **Information Architecture**
   - Remove deposit/withdraw widgets from the general dashboard.
   - Add `Deposit` and `Withdraw` entries to main nav; each route contains a linear wizard.
2. **Deposit Flow**
   - Step 1: show balance + promo banner.
   - Step 2: choose method (cards, bank transfer, e-wallet). Methods fetched from `GET /finance/methods?type=deposit`.
   - Step 3: amount input with quick chips and dopamine-style progress pulses.
   - Step 4: confirmation screen with reference number, plus CTA to go back to games.
3. **Withdraw Flow**
   - Step 1: show withdrawable balance (balance – locked funds) sourced from backend.
   - Step 2: pick destination (existing bank account, add new) stored under `FinanceRequest.metadata`.
   - Step 3: review compliance checklist (KYC, wagering requirement).
   - Step 4: submit `POST /finance/requests` (`type=withdrawal`).
4. **Notifications**
   - Push toast + in-app alert (Socket.IO channel) for status changes in `FinanceRequest`.

### 4.3 Admin Analytics & Settings
- Analytics dashboard pulls from read-only endpoints:
  - `GET /analytics/overview` → totals, ARPU, top games.
  - `GET /analytics/finance?range=` → aggregated `Transaction` + `FinanceRequest`.
  - `GET /analytics/live` (Socket) → live bets feed (read only).
- Settings editor writes into `Setting` table: theme palette, feature flags, daily limits.

### 4.4 Theme Refresh (User + Admin)
- Palette inspiration: deep space base `#050B24`, neon primary `#FF5F6D`, accent `#FFE156`, supportive greens `#12CBC4`.
- Buttons adopt gradient backgrounds, glassmorphism cards (blur + translucent surfaces).
- Micro interactions: loading shimmer on charts, subtle scale on deposit chips, confetti burst when deposit request is accepted.
- Typography: `Space Grotesk` headings, `Inter` body, 1.2 line-height minimum for readability.
- Dark theme default, but store palette JSON in `Setting` table under key `ui.theme`.

## 5. User Flows
### 5.1 Admin (Web)
1. Sign in → `role=admin` in token.
2. Redirect to `/admin/analytics`.
3. Browses charts, filters timeframes; attempts deposit triggers disabled button with tooltip (“Admin role cannot deposit”).
4. Visits `/admin/settings`, edits theme JSON → API `PATCH /settings/theme`.
5. Audits finance requests via `/admin/finance-review`, approves/rejects; actions logged in `AdminLog`.

### 5.2 User Deposit
1. User lands on dashboard, hits `Deposit`.
2. Deposit screen fetches quick stats + available promos.
3. User selects method & amount → preview fees/bonuses.
4. Submits request, sees success animation, redirect CTA to slots/lottery.

### 5.3 User Withdraw
1. User opens `Withdraw`.
2. App shows withdrawable amount and requirements (progress bars).
3. User selects destination, enters amount, reviews summary.
4. Submit → pending state with timeline component; real-time status updates via Socket.

## 6. API & Backend Changes
| Endpoint/Module | Change |
| --- | --- |
| `middleware/auth.js` | export helper `enforceRole({allow, deny})`. Use in finance, slot, lottery routes. |
| `routes/finance.js` | Split resources: `GET /finance/methods`, `POST /finance/requests` (deposit or withdrawal), `GET /finance/requests`. Add guard `deny: ['admin']`. |
| `controllers/financeController.js` | Update to branch by `type`. When admin hits deposit/withdraw, throw `ForbiddenError`. |
| `routes/admin.js` | Provide analytics endpoints only accessible to `admin`. Bind to read-only service functions. |
| `services/transactionService.js` | Ensure creation functions require `context.user.role === 'user'`. Move admin-only adjustments into separate service requiring multi-factor approval. |
| `socket/live.js` | Filter outgoing events by role; admin receives analytics feed but events flagged as read-only. |
| `lib/theme.js` | New helper to load/store palette entries from `Setting` table with caching. |

## 7. Database Schema Impact
| Table / Model | Usage in Feature | Change |
| --- | --- | --- |
| `User` (`UserRole`, `status`) | Determine auth guards | No schema change; ensure seed data marks non-player admins properly. |
| `Transaction` | Records bets/wins/deposits/withdrawals | No change; just block admin writes. |
| `FinanceRequest` | Single source of truth for deposit/withdraw flows | Extend `metadata` to store method-specific payload (already `Json`). Add validation to ensure `type` matches screen. |
| `AdminLog` | Record blocked attempts + approvals | Add new `metadata.blocked_action` entries when admin tries finance/game operation. |
| `Setting` | Persist UI themes + feature toggles | Store `ui.theme` (palette, gradients) and `ui.behavior` (microinteraction toggles). |

> **Note**: No migration needed; leverage existing flexible columns. If analytics requires historical snapshots, consider a materialized view later (out of scope).

## 8. UI / UX Implementation Notes
- **Layout**: adopt split-pane layout for finance screens (form left, contextual tips right). Keep CTA buttons large + full width on mobile.
- **Feedback loops**: animated progress rings for deposit steps; gradient status pills for finance requests (pending/approved/rejected).
- **Accessibility**: maintain 4.5:1 contrast even with neon palette; provide “Calm Mode” toggle to fallback to neutral palette for sensitive users.
- **Localization**: copy strings stored in i18n bundle with placeholders for dynamic values.

## 9. Logging, Monitoring & Testing
- Add unit tests for `enforceRole` middleware (user allowed, admin blocked).
- Integration tests for finance endpoints verifying admin receives 403 + log entry.
- UX QA checklist for deposit/withdraw screens (loading states, error states, responsive).
- Track key metrics via existing monitoring (attach tags: `feature=finance-screen`).

## 10. Risks & Mitigations
- **Hidden Admin Paths**: legacy endpoints might still allow admin to trigger transactions → run `rg` for finance routes and patch all entry points; monitor logs for `ROLE_BLOCKED`.
- **User Confusion From Re-layout**: provide clearly-labeled nav links and first-run tooltips.
- **Theme Fatigue**: store palette server-side to toggle quickly if conversions drop; run A/B test once telemetry is ready.

## 11. Rollout Plan
1. Implement backend guards + tests (feature flag `finance_split_enabled`).
2. Build new front-end finance pages behind route guards.
3. Ship admin UI limited nav and analytics-only panels.
4. Toggle feature flag for internal QA; confirm metrics/logs.
5. Release to production, monitor finance completion rate & admin audit logs for anomalies.
