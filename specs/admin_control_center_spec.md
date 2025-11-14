# Admin Control Center Screen — Technical Specification

## 1. Overview

### 1.1 Purpose
Design and implement a consolidated admin-only screen that centralizes high-risk operational controls for Geledek888. The screen gives authorized staff the ability to moderate users, manage slot and lottery configurations, and approve financial requests without jumping between multiple modules.

### 1.2 Scope
- A single-page experience reachable only from the admin area (e.g., `/admin/control-center`).
- Covers the following workflows: suspend/ban accounts, configure RTP, create/edit/delete slot games, set min/max bets, enable/disable games, set jackpot amounts, execute draws, publish winning numbers, approve/reject withdrawal requests, approve/reject deposit requests.

### 1.3 Out of Scope
- General user dashboard (must never surface this screen).
- Detailed reporting or analytics (link out to existing dashboards).
- Payment gateway integrations (reuse existing deposit/withdraw services).

### 1.4 Actors
- **Super Admin**: full access to every widget, can override decisions.
- **Game Ops Admin**: manage games, RTP, jackpots, draws.
- **Finance Admin**: approve deposits/withdrawals.
Role-based permissions are enforced via backend policies and reflected in the UI (widgets hidden/disabled when unauthorized).

## 2. Objectives & KPIs
- Reduce average admin task time (goal: <2 minutes per action).
- Ensure all critical actions are audit-logged with before/after snapshots.
- Guarantee only admins can access the screen (role-checked API + route guard).
- Provide optimistic, real-time feedback (notification toasts, status badges).

## 3. Access Control & Navigation
- Route available only after admin login; guard using JWT role claims on frontend and middleware on backend.
- Navigation entry visible solely in the admin sidebar.
- Feature-level authorization: API rejects unauthorized roles; UI disables controls based on capability map.

## 4. Core Feature Breakdown

### 4.1 Account Moderation (Suspend/Ban)
- Searchable list (username/email/ID filters) with status badges.
- Actions: `Suspend`, `Restore`, `Permanent Ban`.
- Requires reason input; immediate feedback + audit entry.

### 4.2 RTP Configuration
- Dropdown to choose slot game → editable RTP% with validation (e.g., 85–99%).
- Versioning: display last change, author, timestamp.

### 4.3 Slot Game CRUD
- Table view with inline actions `Create`, `Edit`, `Delete`.
- `Create/Edit` modal collects name, theme, reels, paylines, RTP, bet limits.
- `Delete` uses soft-delete flag with confirmation.

### 4.4 Min/Max Bet Settings
- Separate component to adjust per-game or global bet ranges.
- Enforce constraints (`min < max`, currency-aware).

### 4.5 Enable/Disable Games
- Toggle control per game; disabled games hidden from players instantly (websocket event to invalidate caches).

### 4.6 Jackpot Management
- Fields for base amount, progressive increment, cap, seed time.
- Trigger manual reset/seed actions with confirmation.

### 4.7 Draw Execution & Winning Numbers
- Scheduler list of upcoming draws; `Execute Now` button for manual run (with double confirmation).
- Winning number entry panel supporting manual input or importing RNG output.
- Publishing pushes results to lottery ticket holders and updates public endpoints.

### 4.8 Withdrawal Requests (Approve/Reject)
- Queue showing pending withdrawals with amount, user, payment channel, KYC status.
- Actions require note input; status transitions broadcast to finance logs and notify users.

### 4.9 Deposit Requests (Approve/Reject)
- Similar queue but referencing deposit proofs.
- Supports bulk approval where allowed by policy.

### 4.10 Cross-Cutting Requirements
- Every widget exposes quick filters/search.
- Toast + inline status after each API call.
- All destructive actions use two-step confirmation.

## 5. Architecture Overview
- **Frontend**: React component composed of widgets, each backed by a dedicated Zustand slice or React Query hook for data fetching/mutations.
- **Backend**: REST (or GraphQL) endpoints served via Node.js/Express (or Nest). Actions wrapped in services that validate permissions, update domain tables, emit events, and append to `admin_action_logs`.
- **Real-time**: Socket.io channel `admin:status` to broadcast changes (e.g., draw executed, request processed) to keep widgets in sync.

## 6. User Flow
```
Admin Login → Admin Dashboard → Control Center
  ↓
  Select Widget (e.g., Slot Games, Finance Queue, Draw Manager)
  ↓
  Review data (filters, search, detail drawer)
  ↓
  Perform action (edit, approve, execute) → Confirmation → API call
  ↓
  Receive success/error feedback → Audit log entry → Optional broadcast to end users
```

Individual flows reference existing services:
- **Account Ban**: fetch user → choose action → provide reason → confirm → update `users.status` + log.
- **RTP Update**: open game settings → adjust value → validation → save → bump version + notify game servers.
- **Jackpot Update**: edit amount/cap → confirm → update `jackpots` table → push to live game instances.
- **Draw Execution**: select draw → double confirm → backend generates results/payouts → admin inputs/publishes winning numbers → players notified.
- **Finance Approvals**: select request → view detail drawer (history, KYC) → approve/reject with note → transaction status updated + user notified.

## 7. UI & UX Considerations
- Split screen layout:
  - Left column: entity grids (Users, Slot Games).
  - Right column: high-risk widgets (Jackpot, Draw Manager, Finance).
- Sticky summary bar showing platform status (active games, pending approvals).
- Input validation inline; disable submit until clean.
- Loading skeletons for each widget to avoid blocking whole page.
- Keyboard shortcuts for power users (e.g., `/` to focus search, `Ctrl+Enter` to confirm modals).

## 8. API & Service Contracts

| Area | Method | Endpoint | Request Highlights | Response Highlights |
| --- | --- | --- | --- | --- |
| Account moderation | PATCH | `/api/admin/users/:id/status` | `{ status: 'SUSPENDED' \| 'ACTIVE' \| 'BANNED', reason }` | Updated user record + audit id |
| RTP config | PATCH | `/api/admin/slot-games/:id/rtp` | `{ rtp: number, note }` | `{ gameId, newRtp, version }` |
| Slot CRUD | POST/PUT/DELETE | `/api/admin/slot-games` | Game metadata payload | Created/updated game object |
| Bet limits | PATCH | `/api/admin/slot-games/:id/bet-limits` | `{ minBet, maxBet, currency }` | `{ gameId, limits }` |
| Enable/disable | PATCH | `/api/admin/slot-games/:id/status` | `{ isEnabled: boolean }` | `{ gameId, status }` |
| Jackpot | PATCH | `/api/admin/jackpots/:id` | `{ amount, cap, incrementRule }` | Updated jackpot entity |
| Draw execution | POST | `/api/admin/lottery/draws/:id/execute` | `{ trigger: 'MANUAL', overrideRng?: boolean }` | `{ drawId, results, payoutSummary }` |
| Publish winning numbers | POST | `/api/admin/lottery/draws/:id/publish` | `{ numbers, note }` | `{ drawId, publishedAt }` |
| Withdrawal approvals | POST | `/api/admin/finance/withdrawals/:id/decision` | `{ decision: 'APPROVE' \| 'REJECT', note }` | `{ status, processedBy }` |
| Deposit approvals | POST | `/api/admin/finance/deposits/:id/decision` | same as above | same as above |

All endpoints require admin JWT, 2FA verification token (header) for destructive actions, and emit events to `admin_action_logs`.

## 9. Database Schema

### 9.1 Tables

#### `users`
Existing table; ensure it includes:
- `id (PK, UUID)`
- `status ENUM('ACTIVE','SUSPENDED','BANNED')`
- `status_reason TEXT`
- `status_changed_by UUID (FK admin_users)`
- `status_changed_at TIMESTAMP`

#### `slot_games`
- `id (PK, UUID)`
- `name VARCHAR(120)`
- `theme VARCHAR(60)`
- `rtp NUMERIC(5,2)`
- `min_bet NUMERIC`
- `max_bet NUMERIC`
- `currency CHAR(3)`
- `is_enabled BOOLEAN`
- `deleted_at TIMESTAMP NULL`
- `updated_by UUID`

#### `slot_game_versions`
Tracks revisions for RTP/bet settings.
- `id (PK)`
- `slot_game_id (FK slot_games)`
- `rtp NUMERIC(5,2)`
- `min_bet NUMERIC`
- `max_bet NUMERIC`
- `change_reason TEXT`
- `changed_by UUID`
- `changed_at TIMESTAMP`

#### `jackpots`
- `id (PK)`
- `game_id (FK slot_games)`
- `current_amount NUMERIC`
- `base_amount NUMERIC`
- `cap_amount NUMERIC`
- `increment_rule JSONB`
- `last_reset_at TIMESTAMP`
- `updated_by UUID`

#### `lottery_draws`
- `id (PK)`
- `status ENUM('SCHEDULED','EXECUTED','PUBLISHED','CANCELLED')`
- `scheduled_for TIMESTAMP`
- `executed_at TIMESTAMP`
- `published_at TIMESTAMP`
- `executed_by UUID`
- `published_by UUID`
- `jackpot_id (FK jackpots)`

#### `draw_results`
- `id (PK)`
- `draw_id (FK lottery_draws)`
- `numbers JSONB`
- `rng_seed VARCHAR`
- `payout_summary JSONB`

#### `transaction_requests`
Existing table extended with:
- `type ENUM('DEPOSIT','WITHDRAWAL')`
- `status ENUM('PENDING','APPROVED','REJECTED')`
- `reviewed_by UUID`
- `review_note TEXT`
- `reviewed_at TIMESTAMP`

#### `admin_action_logs`
- `id (PK)`
- `admin_id UUID`
- `action VARCHAR(120)` (e.g., `USER_SUSPEND`, `DRAW_EXECUTE`)
- `entity_type VARCHAR(60)`
- `entity_id UUID`
- `before_state JSONB`
- `after_state JSONB`
- `ip_address INET`
- `created_at TIMESTAMP`

### 9.2 Relations & Constraints
- Foreign keys reference `admin_users` (or `users` with role) for accountability.
- Cascade soft deletes via flags instead of hard deletes.
- Use database check constraints for RTP ranges and bet limits.

## 10. Security & Compliance
- Force 2FA challenge for finance approvals and draw execution.
- CSRF protection on all POST/PATCH endpoints.
- Rate-limit admin APIs to prevent automated abuse.
- Encrypt sensitive payload sections at rest (e.g., KYC documents referenced by finance widgets).
- Maintain immutable audit trail (append-only logs, write-only role).

## 11. Notifications & Real-Time Updates
- Trigger websocket events:
  - `admin:user-status-changed`
  - `admin:slot-game-updated`
  - `admin:jackpot-updated`
  - `admin:draw-status`
  - `admin:finance-request-updated`
- User-facing notifications for withdrawals/deposits and published draws via existing notification service.

## 12. Edge Cases & Error Handling
- Prevent concurrent edits by using ETag/version headers; backend returns `409 Conflict` when stale.
- Safeguard against lowering max bet below active wagers by validating outstanding sessions.
- Disallow draw execution if prerequisites (ticket sales closed, RNG ready) are not met.
- Ensure finance approvals fail fast if user is banned/suspended.

## 13. Testing Strategy
- **Unit**: service-level validation for each action, permission checks.
- **Integration**: API tests covering happy/error paths, audit logging, transactional rollbacks.
- **E2E**: Cypress/Playwright scenario for each widget (suspend user, update RTP, approve withdrawal, etc.).
- **Load**: simulate concurrent admin actions to ensure websocket and DB locks behave.

## 14. Deployment & Rollout
- Feature flag `admin_control_center` to restrict release to internal accounts first.
- Run DB migrations for new tables/columns (`slot_game_versions`, `admin_action_logs`, extensions to `transaction_requests`).
- Backfill audit logs for existing actions if feasible.
- Provide training docs for admin teams before general availability.

## 15. Open Questions
1. Should jackpots be global or per-slot only? (affects DB relationships.)
2. Do finance admins need multi-approval (4-eyes) for large transactions?
3. Is there an SLA for publishing winning numbers after draw execution?
4. Should draw execution trigger automatic payouts or require manual confirmation?

Answering these will finalize behaviour before implementation.
