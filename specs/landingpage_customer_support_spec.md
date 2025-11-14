# Geledek888 Landing Page & Customer Support System – Technical Specification

## 1. Overview
- **Objective**: Deliver a high-converting marketing/operational landing page for Geledek888 that showcases available slot & lottery games (with RTP transparency), communicates brand story, and funnels users into account creation or support.
- **Scope**: Public landing page experience (desktop/mobile), supporting APIs/services that feed dynamic content, and a lightweight but structured customer support system (ticketing + live chat + knowledge base).
- **Out of Scope**: Gameplay mechanics, payment rails, deep CRM automation (covered in core platform spec).

## 2. Goals & Success Metrics
- Increase new registrations by 25% within 3 months after launch.
- Surface real-time RTP/game info with 99% accuracy (<5 min freshness).
- Resolve 90% of customer inquiries within 24 hours through support system.
- Maintain Core Web Vitals (LCP <2.5s, CLS <0.1) on 4G mobile.

## 3. User Personas & Roles
1. **New Visitor**: Browses games, checks RTP, reads About, may contact support pre-signup.
2. **Returning Player**: Confirms new promos, verifies RTP updates, requests assistance.
3. **Support Agent**: Handles incoming tickets/chats, updates FAQ, escalates issues.
4. **Marketing/Admin**: Manages landing content, promotional banners, monitors analytics and SLA.

## 4. Core Landing Page Features
- **Hero Section**: Tagline, CTA buttons (`Register`, `Play Demo`, `Join Telegram`), background animation referencing lightning/slot theme.
- **Game Highlights**:
  - Cards per game showing thumbnail, type (slot/lottery/live), volatility tag, live RTP percentage, popularity indicator.
  - Filter chips (All, Hot, High RTP, New).
  - “View Details” modal/section with payline summary & provider.
- **RTP Transparency Panel**:
  - Aggregated stats (Avg RTP, Daily Top Winners).
  - Table view with search, sortable columns.
  - Badge showing last update timestamp.
- **Promotions & Bonus Carousel**: Configurable badges (Welcome Bonus, Daily Cashback, Tournaments).
- **About Geledek888**: Narrative + trust indicators (licenses, payment partners, uptime).
- **Customer Support Entry Points**: Floating widget, “Need Help?” section, CTA to knowledge base/contact form.
- **Testimonials & Social Proof**: Optional slider fed by CMS.
- **Footer**: Compliance links, responsible gaming, download app prompts.

## 5. Customer Support System Features
- **Omni-channel Intake**:
  - Live chat widget (web/mobile) with bot-assisted triage.
  - Email/contact form → ticket.
  - Telegram/WhatsApp bridge (optional via webhook).
- **Ticket Lifecycle**:
  - Statuses: `Open`, `Awaiting User`, `In Progress`, `Resolved`, `Closed`.
  - Priority levels: `Low`, `Medium`, `High`, `Critical`.
  - SLA timers with breach alerts for High+ tickets.
- **Knowledge Base (KB)**:
  - Markdown articles, categories (Account, Payments, Games, Promotions).
  - Inline suggestions when user types question.
- **Agent Console**:
  - Unified inbox for tickets + chats.
  - Macros/canned responses.
  - Internal notes, attachments, tagging.
- **User Portal**:
  - Authenticated users view ticket history, update requests, upload documents.
  - Non-authenticated channel receives email updates.
- **Analytics & Reporting**:
  - Volume per channel, response/resolution times, satisfaction score (CSAT).
  - Export to CSV / push to BI through webhook.

## 6. User Flows
### 6.1 Landing Page Navigation Flow
`Visitor lands → Hero CTA / scroll nav → Game Highlights (filter interactions) → RTP panel (trust) → Promotions (conversion) → About → Support → Registration/Login`

### 6.2 Support Request Flow
```
Landing Widget → Select Help Topic
  ↓
  ├→ Suggested KB articles
  └→ "Contact Support"
        ↓
        ├→ Capture user info (email/phone/username optional)
        ├→ Auto-assign priority via rules (e.g., payment keywords = High)
        ├→ Ticket created → agent queue
        ├→ Agent responds → user notified (email/push/widget)
        └→ Resolution confirmation → CSAT survey → Close
```

### 6.3 Agent Workflow
`Login → Dashboard (Open tickets, SLA alerts) → Pick ticket → Review context (user profile, game logs, payment status) → Respond/resolve or escalate → Log resolution code`

## 7. Functional Requirements
- **Dynamic Content Management**: Landing sections (hero copy, promo tiles, testimonials) editable via CMS microservice or admin UI.
- **Game Catalog Sync**:
  - Cron or webhook from core game service supplies game metadata & RTP values.
  - Cached upstream (Redis) and invalidated on change.
- **Localization**: ID & EN languages; support right-to-left layout placeholder.
- **Support Widget SDK**: Reusable component embedded on marketing pages & app.
- **Notifications**: Email (SMTP/SendGrid), optional push (OneSignal) for ticket updates.
- **Analytics**: GA4 + Meta Pixel + custom events (CTA clicks, chat opens, ticket submissions).
- **Access Control**: Role-based (Agent, Lead, Admin) with audit logs for ticket edits.
- **Compliance**: Consent checkbox before contact submission; log acceptance of T&C.

## 8. Non-Functional Requirements
- **Performance**: Use static generation (Next.js/React SSR) + CDN caching; hydrate dynamic areas client-side.
- **Availability**: 99.5% uptime target, failover for support API.
- **Security**: HTTPS everywhere, WAF/Cloudflare, rate limiting on forms, captcha for anonymous submissions, encrypt PII at rest.
- **Privacy**: GDPR/PDPA compliant data retention (auto-delete closed tickets after 18 months unless regulated).
- **Accessibility**: WCAG 2.1 AA (keyboard nav, screen reader labels on RTP table, contrast).
- **Scalability**: Support up to 5k concurrent visitors; queueing for chat when agents exceed capacity.

## 9. Technology Stack & Integration
- **Frontend**: Next.js 14 (app router) + Tailwind + Framer Motion. Deploy on Vercel/Netlify behind Cloudflare.
- **Backend**: Node.js (NestJS) service for landing content + support API; integrate with existing Geledek888 auth.
- **Database**: PostgreSQL (support + CMS tables) + Redis cache.
- **Messaging/Queues**: BullMQ for SLA reminders & escalations.
- **3rd Parties**: SendGrid (email), AWS S3 (attachments), optional Intercom/LiveChat SDK fallback.

## 10. API Contracts (High-level)
- `GET /api/public/games`: returns `{ id, name, provider, type, rtp, volatility, tags, updated_at }`.
- `GET /api/public/promos`: list landing promos with effective dates.
- `POST /api/support/tickets`: create ticket; requires rate limit + captcha token.
- `GET /api/support/tickets/:id`: authenticated user/agent view.
- `POST /api/support/messages`: append message (supports attachments).
- `GET /api/support/kb?query=`: search articles, returns ranked snippets.
- WebSocket channel `/ws/support`: live chat events (`user_message`, `agent_message`, `typing`, `status`).

## 11. Database Schema (Support & Landing)
### 11.1 Tables
| Table | Fields | Notes |
|-------|--------|-------|
| `landing_sections` | `id`, `slug`, `title`, `content_json`, `locale`, `status`, `updated_by`, `updated_at` | Stores editable content blocks (hero, about, footer). |
| `games` | `id`, `name`, `provider`, `type`, `rtp`, `volatility`, `is_hot`, `is_new`, `thumbnail_url`, `last_sync_at` | Synced from core game service; read-only for CMS. |
| `promotions` | `id`, `title`, `description`, `bonus_type`, `value`, `terms`, `start_at`, `end_at`, `is_active`, `priority` | Drives promo carousel/cards. |
| `support_tickets` | `id`, `ticket_code`, `user_id (nullable)`, `channel`, `subject`, `description`, `priority`, `status`, `sla_due_at`, `closed_at`, `csat_score`, `created_at`, `updated_at` | Core ticket entity. |
| `support_messages` | `id`, `ticket_id`, `sender_type`, `sender_id`, `message`, `attachments`, `created_at` | Stores conversation timeline. |
| `support_agents` | `id`, `user_id`, `role`, `display_name`, `status`, `assigned_team` | Maps platform users to agent roles. |
| `kb_articles` | `id`, `slug`, `title`, `content_md`, `category`, `tags`, `is_published`, `created_by`, `updated_at` | Markdown-based KB content. |
| `ticket_tags` | `id`, `ticket_id`, `tag` | Enables reporting/filtering. |
| `ticket_events` | `id`, `ticket_id`, `event_type`, `payload_json`, `created_at`, `created_by` | Audit log (status changes, SLA breaches). |

### 11.2 Indexing & Performance
- Index `games.rtp`, `games.type` for quick filtering.
- Full-text search on `kb_articles` and `support_messages`.
- Composite index on `support_tickets(status, priority)` for queue querying.

## 12. UI/UX Guidelines
- **Visual Direction**: Dark background with electric blue/yellow accents referencing lightning (geledek). Soft neon glow on CTA buttons.
- **RTP Table UX**: Sticky header, color-coded RTP (green ≥97%, amber 94-96%, red <94%).
- **Support Widget**: Minimizable bubble bottom-right, shows agent availability state.
- **Responsive Behavior**: Collapse filters into dropdown on mobile; chat widget expands to full screen overlay.
- **Trust Elements**: Display regulator badges, payment logos, SSL lock near form inputs.

## 13. Analytics & Telemetry
- Events: `hero_cta_click`, `game_filter_select`, `game_detail_open`, `support_widget_open`, `ticket_created`, `kb_article_viewed`, `csat_submitted`.
- Funnel tracking for `Landing → Support → Registration`.
- SLA monitoring via Prometheus/Grafana dashboards (ticket volume, breach count).

## 14. Deployment & Release Plan
1. **Phase 1 (Week 1-2)**: Design system, CMS schema, support API scaffolding.
2. **Phase 2 (Week 3-5)**: Implement landing components, integrate game/promotions data.
3. **Phase 3 (Week 6-7)**: Build support ticketing backend + agent console MVP.
4. **Phase 4 (Week 8)**: QA, load test, accessibility fixes, localization.
5. **Phase 5 (Week 9)**: Soft launch, monitor analytics, add KB content, iterate.

## 15. Risks & Mitigations
- **Data Freshness**: RTP feed delays could erode trust → implement health checks & fallback banner when data stale >10 min.
- **Support Overload**: Launch promos may spike inquiries → implement chatbot triage + queue indicator + temporary staffing.
- **Security**: Support attachments might carry malware → virus scanning (ClamAV/Lambda) before storage; restrict file types.
- **Compliance**: Displaying RTP might conflict with certain jurisdictions → geofence content blocks if needed.

---

**Deliverable**: A cohesive landing experience tightly integrated with transparent game stats and a robust support workflow that reinforces trust and accelerates user onboarding for Geledek888.
