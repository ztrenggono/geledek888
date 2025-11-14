# Lottery/Slot Website - Technical Specification Document

## 1. Project Overview

### 1.1 Project Name
**Geledek888** - Online Lottery & Slot Gaming Platform

### 1.2 Purpose
A web-based platform where users can play lottery and slot games with real balance management, while administrators can manage games, configure settings, and monitor user activities.

### 1.3 Technology Stack
- **Frontend**: React.js 18+ with Tailwind CSS
- **Backend**: Node.js with Express.js/NestJS
- **Database**: PostgreSQL 14+
- **Authentication**: JWT (JSON Web Tokens)
- **Real-time**: Socket.io
- **ORM**: Prisma or TypeORM
- **Caching**: Redis (optional)

---

## 2. Core Features

### 2.1 User Features
1. **Account Management**
   - Registration and login
   - Profile management
   - Password reset
   - Two-factor authentication (2FA)

2. **Balance Management**
   - Deposit funds
   - Withdraw funds
   - View transaction history
   - Real-time balance updates

3. **Slot Games**
   - Multiple slot game themes
   - Adjustable bet amounts
   - Spin mechanism with RNG
   - Win/loss animations
   - Game history tracking

4. **Lottery Games**
   - Purchase lottery tickets
   - Select numbers (manual or quick pick)
   - View upcoming draws
   - Check winning numbers
   - Claim prizes automatically

5. **User Dashboard**
   - Current balance display
   - Recent game history
   - Win/loss statistics
   - Active lottery tickets

### 2.2 Admin Features
1. **User Management**
   - View all users
   - Suspend/activate accounts
   - View user transaction history
   - Manual balance adjustments

2. **Game Management**
   - Create/edit/delete slot games
   - Configure RTP (Return to Player) percentage
   - Set minimum/maximum bets
   - Enable/disable games

3. **Lottery Management**
   - Create lottery draws
   - Set jackpot amounts
   - Configure ticket prices
   - Schedule draw times
   - Execute draws (manual or automatic)
   - Publish winning numbers

4. **Financial Management**
   - Approve/reject withdrawal requests
   - View deposit history
   - Generate financial reports
   - Set withdrawal limits

5. **Analytics Dashboard**
   - Total revenue
   - Active users
   - Game popularity metrics
   - Win/loss ratios

---

## 3. User Flow Diagrams

### 3.1 User Registration & Login Flow
```
START → Landing Page
  ↓
  ├→ Register
  │   ↓
  │   ├→ Fill registration form (email, username, password)
  │   ├→ Email verification
  │   └→ Login
  │
  └→ Login
      ↓
      ├→ Enter credentials
      ├→ JWT token issued
      └→ Redirect to Dashboard
```

### 3.2 Deposit & Balance Management Flow
```
User Dashboard → Deposit
  ↓
  ├→ Select deposit method (Bank Transfer/E-wallet/Crypto)
  ├→ Enter amount
  ├→ Confirm transaction
  ├→ Payment gateway processing
  ├→ Admin approval (if required)
  └→ Balance updated → Notification sent
```

### 3.3 Slot Game Flow
```
Dashboard → Slot Games → Select Game
  ↓
  ├→ View game info (RTP, min/max bet)
  ├→ Set bet amount
  ├→ Click "SPIN"
  ├→ Balance deducted
  ├→ RNG generates result
  ├→ Display spin animation
  ├→ Calculate win/loss
  ├→ Update balance
  └→ Save game record
```

### 3.4 Lottery Game Flow
```
Dashboard → Lottery → View Available Draws
  ↓
  ├→ Select lottery
  ├→ Choose numbers (manual/quick pick)
  ├→ Purc hase ticket
  ├→ Balance deducted
  ├→ Ticket stored
  └→ Wait for draw
      ↓
      ├→ Draw executed (scheduled)
      ├→ Winning numbers generated
      ├→ Check all tickets
      ├→ Winners identified
      ├→ Prizes distributed automatically
      └→ Notifications sent
```

### 3.5 Withdrawal Flow
```
Dashboard → Withdraw
  ↓
  ├→ Enter withdrawal amount
  ├→ Select payment method
  ├→ Submit request
  ├→ Admin reviews request
  ├→ Approve/Reject
  ├→ If approved → Process payment
  └→ Update balance → Notification sent
```

### 3.6 Admin Game Management Flow
```
Admin Dashboard → Game Management
  ↓
  ├→ Slot Management
  │   ├→ Create new slot
  │   ├→ Set parameters (RTP, symbols, paylines)
  │   ├→ Set min/max bet
  │   ├→ Set jackpot (if applicable)
  │   └→ Activate/Deactivate
  │
  └→ Lottery Management
      ├→ Create lottery draw
      ├→ Set jackpot amount
      ├→ Set ticket price
      ├→ Set draw schedule
      ├→ Configure number range
      └→ Execute draw (manual/automatic)
```

---

## 4. Database Schema

### 4.1 Entity Relationship Diagram (ERD) Description
```
users (1) ──< (many) transactions
users (1) ──< (many) slot_game_records
users (1) ──< (many) lottery_tickets
users (1) ──< (many) withdrawal_requests

slot_games (1) ──< (many) slot_game_records
lottery_draws (1) ──< (many) lottery_tickets
```

### 4.2 Database Tables

#### **users**
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    phone_number VARCHAR(20),
    balance DECIMAL(15, 2) DEFAULT 0.00,
    role ENUM('user', 'admin') DEFAULT 'user',
    status ENUM('active', 'suspended', 'banned') DEFAULT 'active',
    email_verified BOOLEAN DEFAULT FALSE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
```

#### **transactions**
```sql
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    type ENUM('deposit', 'withdrawal', 'bet', 'win', 'refund', 'adjustment') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    balance_before DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    payment_method VARCHAR(50),
    reference_id VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
```

#### **slot_games**
```sql
CREATE TABLE slot_games (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    theme VARCHAR(50),
    rtp_percentage DECIMAL(5, 2) NOT NULL, -- e.g., 96.50
    min_bet DECIMAL(10, 2) NOT NULL,
    max_bet DECIMAL(10, 2) NOT NULL,
    reels INTEGER DEFAULT 5,
    paylines INTEGER DEFAULT 20,
    symbols JSONB, -- Array of symbols and their values
    jackpot_amount DECIMAL(15, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_slot_games_is_active ON slot_games(is_active);
```

#### **slot_game_records**
```sql
CREATE TABLE slot_game_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    slot_game_id INTEGER REFERENCES slot_games(id) ON DELETE SET NULL,
    bet_amount DECIMAL(10, 2) NOT NULL,
    win_amount DECIMAL(10, 2) DEFAULT 0.00,
    result JSONB, -- Spin result (symbols on reels)
    balance_before DECIMAL(15, 2) NOT NULL,
    balance_after DECIMAL(15, 2) NOT NULL,
    is_jackpot BOOLEAN DEFAULT FALSE,
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_slot_game_records_user_id ON slot_game_records(user_id);
CREATE INDEX idx_slot_game_records_slot_game_id ON slot_game_records(slot_game_id);
CREATE INDEX idx_slot_game_records_played_at ON slot_game_records(played_at);
```

#### **lottery_draws**
```sql
CREATE TABLE lottery_draws (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    ticket_price DECIMAL(10, 2) NOT NULL,
    jackpot_amount DECIMAL(15, 2) NOT NULL,
    number_range_min INTEGER NOT NULL, -- e.g., 1
    number_range_max INTEGER NOT NULL, -- e.g., 50
    numbers_to_pick INTEGER NOT NULL, -- e.g., 6
    draw_date TIMESTAMP NOT NULL,
    status ENUM('upcoming', 'open', 'closed', 'drawn', 'completed') DEFAULT 'upcoming',
    winning_numbers JSONB, -- Array of winning numbers
    total_tickets_sold INTEGER DEFAULT 0,
    total_prize_pool DECIMAL(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    drawn_at TIMESTAMP
);

CREATE INDEX idx_lottery_draws_draw_date ON lottery_draws(draw_date);
CREATE INDEX idx_lottery_draws_status ON lottery_draws(status);
```

#### **lottery_tickets**
```sql
CREATE TABLE lottery_tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    lottery_draw_id INTEGER REFERENCES lottery_draws(id) ON DELETE CASCADE,
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    selected_numbers JSONB NOT NULL, -- Array of selected numbers
    purchase_amount DECIMAL(10, 2) NOT NULL,
    winning_amount DECIMAL(15, 2) DEFAULT 0.00,
    matched_numbers INTEGER DEFAULT 0,
    is_winner BOOLEAN DEFAULT FALSE,
    status ENUM('active', 'checked', 'claimed') DEFAULT 'active',
    purchased_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    checked_at TIMESTAMP
);

CREATE INDEX idx_lottery_tickets_user_id ON lottery_tickets(user_id);
CREATE INDEX idx_lottery_tickets_lottery_draw_id ON lottery_tickets(lottery_draw_id);
CREATE INDEX idx_lottery_tickets_ticket_number ON lottery_tickets(ticket_number);
```

#### **withdrawal_requests**
```sql
CREATE TABLE withdrawal_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(15, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    payment_details JSONB, -- Bank account, wallet address, etc.
    status ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled') DEFAULT 'pending',
    admin_notes TEXT,
    approved_by INTEGER REFERENCES users(id),
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
);

CREATE INDEX idx_withdrawal_requests_user_id ON withdrawal_requests(user_id);
CREATE INDEX idx_withdrawal_requests_status ON withdrawal_requests(status);
```

#### **admin_logs**
```sql
CREATE TABLE admin_logs (
    id SERIAL PRIMARY KEY,
    admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50), -- 'user', 'game', 'withdrawal', etc.
    target_id INTEGER,
    details JSONB,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_admin_logs_admin_id ON admin_logs(admin_id);
CREATE INDEX idx_admin_logs_created_at ON admin_logs(created_at);
```

#### **settings**
```sql
CREATE TABLE settings (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Example settings:
-- min_withdrawal_amount, max_withdrawal_amount, 
-- withdrawal_fee_percentage, site_maintenance_mode, etc.
```

---

## 5. API Endpoints

### 5.1 Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh-token` - Refresh JWT token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-email` - Verify email address

### 5.2 User Management
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user/balance` - Get current balance
- `GET /api/user/transactions` - Get transaction history
- `POST /api/user/enable-2fa` - Enable 2FA
- `POST /api/user/verify-2fa` - Verify 2FA code

### 5.3 Balance & Transactions
- `POST /api/transaction/deposit` - Create deposit request
- `POST /api/transaction/withdraw` - Create withdrawal request
- `GET /api/transaction/history` - Get transaction history
- `GET /api/transaction/:id` - Get transaction details

### 5.4 Slot Games
- `GET /api/slots` - Get all active slot games
- `GET /api/slots/:id` - Get slot game details  `
- `POST /api/slots/:id/spin` - Play slot game
- `GET /api/slots/history` - Get user's slot game history
- `GET /api/slots/:id/leaderboard` - Get game leaderboard

### 5.5 Lottery
- `GET /api/lottery/draws` - Get available lottery draws
- `GET /api/lottery/draws/:id` - Get lottery draw details
- `POST /api/lottery/draws/:id/purchase` - Purchase lottery ticket
- `GET /api/lottery/tickets` - Get user's lottery tickets
- `GET /api/lottery/results` - Get lottery results
- `GET /api/lottery/draws/:id/winners` - Get draw winners

### 5.6 Admin - User Management
- `GET /api/admin/users` - Get all users (paginated)
- `GET /api/admin/users/:id` - Get user details
- `PUT /api/admin/users/:id/status` - Update user status
- `POST /api/admin/users/:id/adjust-balance` - Manual balance adjustment
- `GET /api/admin/users/:id/activity` - Get user activity log

### 5.7 Admin - Game Management
- `POST /api/admin/slots` - Create new slot game
- `PUT /api/admin/slots/:id` - Update slot game
- `DELETE /api/admin/slots/:id` - Delete slot game
- `PUT /api/admin/slots/:id/toggle` - Enable/disable game
- `POST /api/admin/lottery/draws` - Create lottery draw
- `PUT /api/admin/lottery/draws/:id` - Update lottery draw
- `POST /api/admin/lottery/draws/:id/execute` - Execute lottery draw

### 5.8 Admin - Financial Management
- `GET /api/admin/withdrawals` - Get all withdrawal requests
- `PUT /api/admin/withdrawals/:id/approve` - Approve withdrawal
- `PUT /api/admin/withdrawals/:id/reject` - Reject withdrawal
- `GET /api/admin/deposits` - Get all deposits
- `GET /api/admin/financial-report` - Get financial reports

### 5.9 Admin - Analytics
- `GET /api/admin/analytics/overview` - Dashboard overview
- `GET /api/admin/analytics/revenue` - Revenue analytics
- `GET /api/admin/analytics/users` - User analytics
- `GET /api/admin/analytics/games` - Game performance analytics

---

## 6. Security Considerations

### 6.1 Authentication & Authorization
- JWT tokens with expiration (15-30 minutes)
- Refresh tokens (7-30 days)
- Role-based access control (RBAC)
- Rate limiting on authentication endpoints
- Account lockout after failed login attempts

### 6.2 Data Protection
- Password hashing using bcrypt (cost factor: 12)
- Encrypted storage for sensitive data
- HTTPS/TLS for all communications
- SQL injection prevention (parameterized queries)
- XSS protection (input sanitization)
- CSRF tokens for state-changing operations

### 6.3 Financial Security
- Transaction atomicity (database transactions)
- Balance verification before deductions
- Double-entry accounting for audit trails
- Withdrawal verification (email/2FA)
- Suspicious activity monitoring
- Daily reconciliation reports

### 6.4 Game Fairness
- Cryptographically secure RNG (Random Number Generator)
- Provably fair algorithms (hash verification)
- RTP auditing and reporting
- Game result logging (immutable records)
- Third-party certification (if applicable)

### 6.5 Compliance
- Responsible gambling features:
  - Deposit limits
  - Loss limits
  - Session time limits
  - Self-exclusion options
- GDPR compliance (data privacy)
- Terms of service acceptance
- Privacy policy

---

## 7. Non-Functional Requirements

### 7.1 Performance
- API response time < 200ms (95th percentile)
- Slot game spin processing < 100ms
- Real-time balance updates (WebSocket)
- Support 1000+ concurrent users
- Database query optimization (indexing)

### 7.2 Scalability
- Horizontal scaling capability
- Load balancing (multiple server instances)
- Database connection pooling
- Caching strategy (Redis)
- CDN for static assets

### 7.3 Availability
- 99.9% uptime target
- Automated backup (daily, hourly)
- Disaster recovery plan
- Health check endpoints
- Monitoring and alerting (Prometheus, Grafana)

### 7.4 Maintainability
- Clean code architecture
- Comprehensive logging
- API documentation (Swagger/OpenAPI)
- Code comments and documentation
- Version control (Git)
- CI/CD pipeline

---

## 8. Development Phases

### Phase 1: Foundation (Weeks 1-3)
- Project setup and configuration
- Database schema implementation
- User authentication system
- Basic frontend layout
- Admin panel structure

### Phase 2: Core Features (Weeks 4-6)
- Balance management system
- Transaction processing
- Basic slot game implementation
- Lottery ticket purchase system
- User dashboard

### Phase 3: Game Features (Weeks 7-9)
- Advanced slot game mechanics
- Multiple slot game themes
- Lottery draw execution
- Winner calculation and payout
- Game history and statistics

### Phase 4: Admin Features (Weeks 10-11)
- Game management interface
- User management tools
- Financial management
- Analytics dashboard
- Reporting system

### Phase 5: Security & Testing (Weeks 12-13)
- Security audit
- Penetration testing
- Load testing
- Bug fixes
- Performance optimization

### Phase 6: Deployment (Week 14)
- Production environment setup
- Database migration
- Monitoring setup
- Documentation finalization
- Launch

---

## 9. Technology Dependencies

### 9.1 NPM Packages (Backend)
```json
{
  "express": "^4.18.2",
  "prisma": "^5.0.0",
  "@prisma/client": "^5.0.0",
  "jsonwebtoken": "^9.0.2",
  "bcrypt": "^5.1.1",
  "socket.io": "^4.6.2",
  "dotenv": "^16.3.1",
  "cors": "^2.8.5",
  "helmet": "^7.0.0",
  "express-rate-limit": "^6.10.0",
  "winston": "^3.10.0",
  "joi": "^17.9.2",
  "crypto": "^1.0.1"
}
```

### 9.2 NPM Packages (Frontend)
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.15.0",
  "axios": "^1.5.0",
  "socket.io-client": "^4.6.2",
  "tailwindcss": "^3.3.3",
  "framer-motion": "^10.16.0",
  "react-icons": "^4.11.0",
  "react-hot-toast": "^2.4.1",
  "zustand": "^4.4.1"
}
```

---

## 10. Deployment Architecture

```
┌─────────────────┐
│   CloudFlare    │ (CDN + DDoS Protection)
└────────┬────────┘
         │
┌────────▼────────┐
│  Load Balancer  │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼────┐
│ App 1 │ │ App 2 │ (Node.js Instances)
└───┬───┘ └──┬────┘
    │         │
    └────┬────┘
         │
┌────────▼────────┐
│   PostgreSQL    │ (Primary + Replica)
└─────────────────┘
         │
┌────────▼────────┐
│     Redis       │ (Caching + Sessions)
└─────────────────┘
```

---

## 11. Monitoring & Logging

### 11.1 Application Logging
- Error logs (database errors, API errors)
- Access logs (API requests)
- Transaction logs (all financial operations)
- Game logs (every game played)
- Security logs (login attempts, suspicious activity)

### 11.2 Monitoring Metrics
- Server CPU and memory usage
- Database performance
- API response times
- Error rates
- Active user count
- Transaction volume
- Game play frequency

### 11.3 Alerting
- Server downtime
- Database connection failures
- High error rates
- Suspicious withdrawal patterns
- Balance discrepancies
- Failed payment processing

---


## 12. Conclusion

This technical specification provides a comprehensive blueprint for building a lottery and slot gaming platform. The chosen technology stack (React + Tailwind + Node.js + PostgreSQL) is modern, scalable, and well-suited for this type of application.

**Next Steps:**
1. Set up development environment
2. Initialize database with schema
3. Implement authentication system
4. Build core features iteratively
5. Conduct thorough testing
6. Deploy with proper security measures

**Estimated Timeline**: 14-16 weeks for MVP (Minimum Viable Product)
**Recommended Team Size**: 
- 2 Backend Developers
- 2 Frontend Developers
- 1 UI/UX Designer
- 1 QA Engineer
- 1 DevOps Engineer
- 1 Project Manager
