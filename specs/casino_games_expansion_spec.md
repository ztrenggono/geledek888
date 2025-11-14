# Geledek888 Casino Experience Expansion – Technical Specification

## 1. Overview
- **Goal**: Extend Geledek888 beyond slots/lottery into a premium casino hub featuring interactive slot animations plus table games (Blackjack, Poker, Roulette, and future classics like Baccarat, Sic Bo).
- **Deliverables**: Frontend experiences, backend services, and database extensions that support immersive gameplay, fair outcomes, and seamless navigation from landing → registration → lobby → game.
- **Assumptions**: Core auth, wallet, and RNG services exist from base platform; this spec focuses on feature additions & integrations.

## 2. Success Metrics
- Increase average session duration by 30% through interactive slot UX.
- Achieve 10k daily active table-game rounds within 3 months.
- Maintain RTP variance within ±0.5% of configured targets per game type.
- Keep multiplayer latency <150 ms roundtrip for Blackjack/Poker.

## 3. User Personas
1. **Casual Spinner**: Enjoys animated slots, values bonuses and visual flair.
2. **Strategic Player**: Prefers Blackjack/Poker, expects transparency and quick decisions.
3. **High Roller**: Seeks VIP tables, higher limits, live-host feel.
4. **Dealer/Host (system)**: Automated logic (dealers, RNG, game master).
5. **Admin/Game Designer**: Configures RTP, animations, table limits, monitors risk.

## 4. Feature Breakdown
### 4.1 Interactive Slot Engine
- **Animation System**:
  - WebGL/Canvas-based reels; physics-driven inertia; multi-layer particle effects (lightning arcs).
  - Input handling for mouse drag (manual reel nudge) and keyboard shortcuts (`Space` for spin, arrow keys to adjust bet lines).
  - “Spin Now” triggers timeline of states (`Ready → Spin → Reveal → Celebrate`).
- **Modifiers**:
  - Bonus mini-games, cascading reels, jackpot wheel overlay.
  - Responsive to user interactions (e.g., hold reel to add multiplier).
- **RTP & RNG**:
  - Config per slot theme with volatility bucket (Low/Medium/High).
  - Real-time RTP display fed from analytics service; fallback to last known value.

### 4.2 Blackjack Module
- Supports up to 7 seats per table; single/multi-hand per user.
- Features: Hit/Stand/Double/Split/Surrender, insurance, shoe penetration config.
- Dealer automation with reveal timing; animations for card dealing (flip, slide).
- Table tiers (Classic, VIP, Lightning Blackjack variant with multipliers).

### 4.3 Poker Module
- Variants: Texas Hold’em (cash + Sit & Go), short-deck future support.
- Lobby listing with blinds, player count, status.
- State machine: `Waiting → Dealing → Betting Rounds (Preflop/Flop/Turn/River) → Showdown → Settlement`.
- Chat, emotes, quick actions; timer for decisions with auto-fold.

### 4.4 Roulette Module
- European wheel (37 slots) baseline; future American variant toggle.
- Interactive 3D wheel + betting layout; support for inside/outside bets, racetrack view.
- Spin animation triggered by `Spin Now` button; results broadcast via WebSocket.

### 4.5 Additional Casino Titles (Future-ready)
- Baccarat, Sic Bo, Dragon Tiger; share table framework (bet windows, round resolution, result broadcast).

### 4.6 Shared Features
- Unified game lobby with filters (Slots, Blackjack, Poker, Roulette, Featured, High RTP, Live Hosts).
- Session reconnection + state recovery.
- Responsible gaming overlays (session timer, cooldown prompts).
- In-game customer support widget.

## 5. User Flows
### 5.1 High-Level Journey
`Landing Page → Register → Login → Casino Lobby → Select Game (Slot/Blackjack/Poker/Roulette) → Gameplay → Cashout/Repeat`.

### 5.2 Slot Spin Flow
```
Player selects slot → Loads theme assets → Sets bet/lines → Presses "Spin Now"
  ↓
  Client triggers animation timeline + sends spin request with seed → RNG service returns outcome
  ↓
  Reels animate, interactive gestures allowed during spin (nudge/stop) but outcome locked
  ↓
  Result reveal + bonus triggers → RTP telemetry logged → Balance update → Offer re-spin/auto-spin
```

### 5.3 Blackjack Round Flow
`Join table → Seat assignment → Bet countdown → Cards dealt → Player decisions (hit/stand/etc) → Dealer resolves → Payouts → Next round`.

### 5.4 Poker Flow (Texas Hold’em Cash Table)
`Enter lobby → Pick table → Buy-in → Waiting for blinds → Dealing → Betting rounds with timer + chat → Showdown → Pot distribution → Repeat / Exit`.

### 5.5 Roulette Flow
`Join table → Place chips on layout (drag-drop) during bet window → “No more bets” → Wheel animation/spin → Result highlight on board → Payout broadcast`.

## 6. Functional Requirements
- **Real-time Service**: Socket.io channels per table/game; presence + seat state synchronization.
- **Game Logic Microservices**: Separate bounded contexts per game type with shared wallet integration and audit logging.
- **Animation Framework**: Reusable React+GSAP (or PixiJS) components; timeline editor in admin panel for designers.
- **Configuration UI**: Admin screens to set RTP targets, table limits, animation parameters, jackpot pools.
- **Fairness & Audit**: Every round stamped with RNG seed, hash stored for verification.
- **Localization**: ID/EN text, localized dealer voice lines for future live-host upgrade.
- **Compliance**: Age gating, session history export, fraud monitoring hooks.

## 7. Non-Functional Requirements
- **Performance**: 60 FPS target on modern browsers; degrade gracefully on low-power devices (reduced effects mode).
- **Scalability**: Horizontal scaling of game services via Kubernetes; state stored in Redis clusters for session continuity.
- **Security**: WebSocket auth tokens refreshed every 15 minutes; encrypted player actions; DDoS protection via Cloudflare.
- **Observability**: Metrics per game type (round duration, drop-offs), distributed tracing for round lifecycle.
- **Disaster Recovery**: Warm standby region, RPO 5 min for game/ticket data.

## 8. Technology Stack
- **Frontend**: Next.js + React 18, Tailwind, Zustand for state, PixiJS/Three.js for slots & roulette animations, GSAP for micro-interactions.
- **Backend**: Node.js (NestJS) microservices, TypeScript, Prisma ORM.
- **Databases**: PostgreSQL (game config + rounds), Redis (sessions, seat locks), Kafka/BullMQ (event streaming, jackpot accumulations).
- **RNG**: Dedicated service (C++/Rust) accessible via gRPC/REST.

## 9. API & Service Contracts (Summary)
- `GET /api/casino/lobby?type=` – returns list of games/tables with status, limits, RTP.
- `POST /api/slots/spin` – payload `{game_id, bet, lines, client_seed}`; response includes outcome matrix, wins, RTP snapshot.
- `POST /api/blackjack/:table_id/action` – actions `bet`, `hit`, `stand`, `double`, etc.
- `WS /ws/casino` – namespaces: `/slots`, `/blackjack`, `/poker`, `/roulette`; events `round_start`, `state_update`, `result`, `chat`.
- `POST /api/poker/tables/:table_id/buyin` – handles wallet debits & seat assignment.
- `GET /api/casino/history?game_type=` – returns recent rounds for fairness review.

## 10. Database Schema (New/Updated Tables)
| Table | Fields (key ones) | Purpose |
|-------|-------------------|---------|
| `casino_categories` | `id`, `name`, `slug`, `icon`, `order` | Lobby filters (Slots, Blackjack, etc). |
| `slot_games` | `id`, `name`, `theme`, `rtp_target`, `volatility`, `reel_config_json`, `animation_preset_id`, `is_featured`, `status` | Extended slot metadata. |
| `slot_animation_presets` | `id`, `name`, `timeline_json`, `input_bindings_json`, `designer_id`, `updated_at` | Stores interactive animation sequences. |
| `slot_rounds` | `id`, `game_id`, `user_id`, `bet_amount`, `lines`, `seed_hash`, `outcome_json`, `win_amount`, `rtp_snapshot`, `created_at` | Round audit. |
| `blackjack_tables` | `id`, `name`, `min_bet`, `max_bet`, `deck_count`, `penetration_pct`, `status`, `variant` | Table config. |
| `blackjack_rounds` | `id`, `table_id`, `shoe_state_json`, `dealer_hand_json`, `round_state`, `started_at`, `ended_at` | Round tracking. |
| `blackjack_player_hands` | `id`, `round_id`, `user_id`, `seat_no`, `hand_json`, `bet_amount`, `payout_amount`, `status` | Player decisions/outcomes. |
| `poker_tables` | `id`, `name`, `variant`, `min_buy_in`, `max_buy_in`, `small_blind`, `big_blind`, `max_players`, `status` | Lobby entries. |
| `poker_sessions` | `id`, `table_id`, `user_id`, `seat_no`, `stack_amount`, `state`, `last_action_at` | Player presence info. |
| `poker_hands` | `id`, `table_id`, `hand_no`, `community_cards`, `pot_size`, `winner_summary_json`, `created_at` | Hand audit. |
| `poker_actions` | `id`, `hand_id`, `player_session_id`, `action_type`, `amount`, `order_index`, `timestamp` | Betting sequence. |
| `roulette_tables` | `id`, `name`, `min_bet`, `max_bet`, `wheel_type`, `status` | Config. |
| `roulette_rounds` | `id`, `table_id`, `spin_result`, `winning_number`, `started_at`, `ended_at` | Round log. |
| `roulette_bets` | `id`, `round_id`, `user_id`, `bet_type`, `bet_detail_json`, `amount`, `payout` | Individual bets. |
| `casino_jackpots` | `id`, `name`, `pool_amount`, `contribution_rate`, `linked_games`, `last_hit_at` | Progressive jackpots. |
| `casino_telemetry` | `id`, `event_type`, `entity_id`, `payload_json`, `created_at` | KPI/analytics events. |

**Indexes**:
- `slot_rounds (game_id, created_at)` for history queries.
- `blackjack_player_hands (round_id, user_id)` for fast resolution.
- `poker_actions (hand_id, order_index)` to replay hands.
- `roulette_bets (round_id)` for payouts.
- Partial indexes on active tables (`status='open'`).

## 11. UI/UX Guidelines
- Slot UI emphasizes lightning theme, tactile reel controls, haptic feedback mapping (mobile).
- Table games use cinematic camera angles; allow switching between 2D tactical view and immersive view.
- Decision panels highlight countdown timers; accessible color codes for bet outcomes.
- Support multi-window view (watch one table, play another).

## 12. Analytics & Telemetry
- Track `slot_spin_interactive`, `blackjack_decision_latency`, `poker_hand_duration`, `roulette_spin_view`.
- RTP monitoring dashboards with alerting when deviation > threshold.
- Conversion funnel: `Lobby View → Table Join → Bet Placed`.

## 13. Deployment & Rollout
1. **Phase A (Weeks 1-3)**: Build interactive slot framework + sample theme.
2. **Phase B (Weeks 4-6)**: Blackjack service & UI, integrate wallets.
3. **Phase C (Weeks 7-9)**: Poker lobby and table flows, multiplayer sync.
4. **Phase D (Weeks 10-11)**: Roulette module, shared telemetry.
5. **Phase E (Weeks 12-13)**: QA, security audit, load testing, staged rollout.
6. **Phase F (Week 14)**: Global launch + monitoring & tuning.

## 14. Risks & Mitigations
- **Animation Performance**: heavy assets may hurt low-end devices → detect capabilities and downgrade effects dynamically.
- **Multiplayer Sync Issues**: implement authoritative server state with reconciliation & lag compensation.
- **Regulatory Constraints**: Table games may require jurisdictional approvals → feature flag per region.
- **RNG Fairness Perception**: provide provably fair hash verification UI; publish RTP reports.

---

**Outcome**: This spec equips Geledek888 with a roadmap for delivering highly interactive slots and a full casino suite (Blackjack, Poker, Roulette, and more), supporting immersive UX, fair gameplay, and scalable backend infrastructure.
