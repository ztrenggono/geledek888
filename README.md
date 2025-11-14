# Geledek888 Platform

Full-stack implementation of the Geledek888 lottery & slot specification. The backend provides secure account, balance, slot, lottery, and admin management APIs on Express + Prisma/PostgreSQL. The frontend delivers a Tailwind-powered React dashboard for both players and admins with real-time balance updates over Socket.io.

## Technology
- **Backend**: Node.js/Express, Prisma ORM, PostgreSQL, Socket.io, Joi validation, JWT auth, Winston logging
- **Frontend**: React 19 (CRA), React Router, Axios, Zustand, Tailwind CSS, React Hot Toast, Socket.io client

## Backend
1. **Environment**
   ```bash
   cd backend
   cp .env.example .env
   # update DATABASE_URL, JWT secrets, etc.
   ```
2. **Database**
   ```bash
   npx prisma migrate dev --name init
   npm run seed   # optional sample admin, slot, lottery
   ```
3. **Run**
   ```bash
   npm run dev
   ```

### API Highlights
- `/api/auth/*` – registration, login, refresh, logout, password + email verification
- `/api/user/*` – profile, balance, transactions, 2FA provisioning
- `/api/transaction/*` – deposits & withdrawal requests
- `/api/slots/*` – game catalogue, spins, history, leaderboards
- `/api/lottery/*` – draws, tickets, quick-pick purchases, results
- `/api/admin/*` – user controls, slot & lottery management, withdrawals, analytics

Prisma schema models all entities from the spec (users, transactions, slot/lottery artifacts, withdrawals, settings, logs). Game actions emit `balance:update`/`lottery:win` socket events so the UI stays in sync.

## Frontend
1. **Environment**
   ```bash
   cd frontend
   cp .env.example .env
   # adjust REACT_APP_API_URL if backend hosts elsewhere
   ```
2. **Run**
   ```bash
   npm start
   ```

### UI Features
- Auth page with login/registration flows tied to the API
- Player dashboard showing balance, deposit/withdrawal widgets, slot + lottery shortcuts, and transaction history
- Slot centre with adjustable bets plus recent spin history
- Lottery centre for manual or quick-pick tickets, ticket tracking, and draw results
- Admin analytics dashboard (guarded route) with user/game/financial metrics
- Zustand-powered auth/session store with automatic JWT refresh and local persistence
- Tailwind-based layout with reusable cards, tables, and forms

## Testing & Notes
- CRA test updated (`App.test.tsx`) to cover the auth landing page. Full E2E/API tests are out-of-scope.
- Commands were not executed here because the required Postgres instance/environment variables are unavailable in this workspace. Run `npm test` / `npm run dev` locally once the environment is configured.
- Remember to provision SMTP/OTP providers before enabling real email verification/2FA delivery in production.
