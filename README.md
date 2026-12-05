# ⚽ Football League Management & Live Player Auction System

A production-ready, full-stack **MERN + TypeScript** platform covering public player registration, commissioner vetting, franchise & budget governance, real-time Socket.IO live player auctions, team squad poster generation, and full tournament/league standings & fixture management.

---

## 📋 1. Project Overview

The system integrates seven development phases across **three decoupled applications** backed by a unified Express/TypeScript REST + Socket.IO API and shared MongoDB database (with automatic in-memory fallback for zero-dependency local testing):

| Application / Route | Local Port | Purpose |
| :--- | :--- | :--- |
| **`server`** | `5000` | Shared Express REST API, JWT/RBAC security, Socket.IO real-time auction engine, Mongoose persistence |
| **`admin-dashboard`** | `5173` | Executive Admin Console, Team & Manager Hub, Live Auction Deck, Poster Studio, League & Fixtures Admin, Public League Portal (`/league`), Projector (`/auction/live`), Manager Bidding Portal (`/auction/manager`) |
| **`player-registration`** | `5174` | Public Player Registration Form (`/`, `/register`) with photo upload and Application Status Tracker |

---

## ✨ 2. Features Across All Phases

### Phase 1 – Admin Dashboard
- Live KPI overview (`/api/dashboard/overview`), position distribution & franchise budget utilization charts
- Persistent responsive navigation sidebar across desktop, tablet, and mobile
- JWT Administrator authentication (`superadmin` / `admin`) + password rotation
- Real-time backend health check & database telemetry banner

### Phase 2 – Public Player Registration (`player-registration`)
- Football-themed dark & orange portal with 6 fields (Email optional)
- Client & server validation (`Zod` + `Multer` 5MB JPG/JPEG/PNG limits) with Cloudinary / local disk upload
- Duplicate email & phone conflict prevention (`409 Conflict`)
- Unique `PLR-2026-XXXXXX` registration ID generation and masked public status lookup

### Phase 3 – Team & Manager Management
- Create & edit franchise clubs (`POST/PUT /api/admin/teams`), upload club logos (`POST /api/admin/teams/:teamId/logo`)
- Allocate and track budgets, max squad sizes, coaches, and ownership metadata
- Create & manage **TEAM_MANAGER** accounts (`POST /api/admin/managers`) and reset manager passwords (`PATCH /api/admin/managers/:managerId/reset-password`)
- Live synced **Team Squads** inspector (`/squads`) and manager-scoped **My Squad** (`/manager`)

### Phase 4 – Live Player Auction System
- Admin Auction Deck (`/auction`): Start/pause/resume auction, call approved players to stage, configure base price & timer, declare **SOLD** or **UNSOLD**, inspect ledger
- Projector Live Screen (`/auction/live` or `/auction/live/:auctionId` or `/auction/projector`): Fullscreen cinema UI, zero private contact info leaked
- Team Manager Bidding Portal (`/auction/manager` or `/manager`): 1-click quick bids, custom bid validation, countdown clock, My Squad & Auction History tabs
- Concurrency mutex locks + MongoDB transaction-safe settlements preventing race conditions & double-selling

### Phase 5 – Team Squad Poster Generator (`/poster-generator`)
- 3 templates (`Modern`, `Announcement`, `Minimal`) with 4 aspect ratios (`1080×1350`, `1080×1080`, `1080×1920`, `1440×1800`)
- Instant PNG export via `html-to-image` and batched ZIP download of individual player cards via `jszip`

### Phase 6 – League & Competition Management
- League & Season management (`/leagues`): Single/Double Round-Robin configuration, customizable points rules (`win/draw/loss`), add/remove teams before fixtures finalize
- Automated Berger table round-robin generator (handles odd teams with automatic `BYE` rounds, prevents self-matches & round duplicates)
- Fixture management (`/fixtures`), Match Results & player stats logger (`/results`), automatic Points Table & Golden Boot / Assists / Discipline leaderboards (`/standings`)
- Unauthenticated Public League Portal (`/league`, `/league/:leagueId`) with zero private contact data exposure

### Phase 7 – Security, Reliability, Testing & Deployment
- Rate limiting, NoSQL `$`-operator/dot sanitization, XSS string stripping, Helmet security headers, configurable CORS origins
- Automated backup & non-destructive restore CLI scripts (`npm run backup` / `npm run restore`)
- 209 automated integration & Socket.IO tests (`npm test`)

---

## 🛠️ 3. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React, Socket.IO Client, `html-to-image`, `jszip`
- **Backend**: Node.js, Express, TypeScript, Socket.IO, Zod, Multer, Bcryptjs, JSONWebToken, Helmet, CORS, Morgan
- **Database**: MongoDB & Mongoose 8 (with indexed schemas and transactional settlement)
- **Media Storage**: Cloudinary SDK v2 (with automatic local `/uploads` fallback when unconfigured)

---

## 📁 4. Folder Structure

```text
football leagu/
├── .env.example                    # Root environment variable template
├── .gitignore
├── package.json                    # Root monorepo scripts (dev, build, test, install:all)
├── render.yaml                     # Render backend blueprint
├── README.md
│
├── server/                         # Shared Backend API + Socket.IO Engine
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── app.ts                  # Express app, Helmet, CORS, Sanitizer, Rate Limiting
│       ├── server.ts               # HTTP + Socket.IO server & MongoDB initial seeders
│       ├── socket.ts               # Real-time auction WebSocket handlers & JWT verification
│       ├── test_runner.ts          # Automated 209-assertion API + Socket.IO test suite
│       ├── config/                 # env.ts, db.ts, cloudinary.ts
│       ├── controllers/            # auth, player, team, auction, poster, league, dashboard, health
│       ├── middleware/             # auth.ts, security.ts, upload.ts, validateRequest.ts, errorHandler.ts
│       ├── models/                 # Admin, Manager, Player, Team, Auction, Bid, AuctionResult, League, Season, Fixture, MatchResult, PlayerMatchStatistics
│       ├── routes/                 # Modular Express routers mounted under /api
│       ├── scripts/                # backup.ts & restore.ts
│       └── services/               # auctionEngine.ts, auctionRepository.ts, leagueRepository.ts, playerRepository.ts, adminRepository.ts, dashboard.service.ts
│
├── admin-dashboard/                # Admin Console, Manager Portal, Projector & Public League Hub
│   ├── .env.example
│   ├── vercel.json
│   └── src/
│       ├── components/             # common, dashboard, layout, poster
│       ├── hooks/                  # useDashboardData, useHealthCheck
│       ├── pages/                  # DashboardPage, PlayersPage, RegistrationsPage, TeamsPage, TeamSquadsPage, LiveAuctionPage, ManagerBiddingPage, ProjectorScreen, PosterGeneratorPage, LeagueManagementPage, FixturesPage, MatchResultsPage, PointsTablePage, PublicLeaguePage, SettingsPage
│       ├── services/               # api.ts, authService.ts, playerService.ts, teamService.ts, auctionService.ts, posterService.ts, leagueService.ts, socketService.ts
│       └── types/
│
└── player-registration/            # Public Player Registration Portal
    ├── .env.example
    ├── vercel.json
    └── src/
        └── components/             # Header, HeroSection, InstructionsCard, RegistrationForm, SuccessView, StatusChecker, Footer
```

---

## ⚙️ 5. Installation Instructions

```bash
# Install root tools and all 3 workspaces
npm run install:all
```

Or install individually:
```bash
npm install
cd server && npm install
cd ../admin-dashboard && npm install
cd ../player-registration && npm install
```

---

## 🔐 6. Environment Variable Examples

Copy each `.env.example` to `.env` (never commit real `.env` files to GitHub):

- **Server (`server/.env`)**:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<db_username>:<db_password>@cluster0.example.mongodb.net/football_league?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_64_character_secret_key
JWT_EXPIRES_IN=7d
ADMIN_NAME=League Commissioner
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=replace_with_strong_admin_password
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
ALLOWED_ORIGINS=https://yourdomain.com,https://admin.yourdomain.com,https://manager.yourdomain.com
```
- **Frontends (`admin-dashboard/.env` & `player-registration/.env`)**:
```env
# Use /api locally with Vite proxy; set full Render URL in production:
VITE_API_URL=https://api.yourdomain.com/api
VITE_SOCKET_URL=https://api.yourdomain.com
# Optional on admin-dashboard: 'full' | 'manager'
VITE_APP_MODE=full
```

---

## 🗄️ 7. MongoDB & ☁️ 8. Cloudinary Setup

### MongoDB Setup (Atlas or Local)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Add your application IP / Render egress IPs in **Network Access** and create a database user under **Database Access**.
3. Copy the SRV connection string into `MONGODB_URI` in `server/.env`.
4. Mongoose automatically creates unique/compound indexes and seeds the default Admin, 8 Franchises, 8 Team Managers, Auction session, and League/Season records on startup when collections are empty.

### Cloudinary Setup
1. Sign up at [Cloudinary](https://cloudinary.com/) and locate **Cloud Name**, **API Key**, and **API Secret** in your Programmable Media dashboard.
2. Add them to `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`.
3. Player profile photos (`football_league/players`) and club logos (`football_league/teams`) upload straight to Cloudinary CDN in production (with automatic local `/uploads/` fallback during offline dev).

---

## 🚀 9. Development & 📦 10. Production Build Commands

```bash
# Run Server (5000) + Admin Dashboard (5173) + Player Registration (5174) together
npm run dev

# Or run individually
npm run dev:server
npm run dev:admin
npm run dev:player

# Build all three workspaces for production
npm run build

# Run full automated test suite (209 tests)
npm test
```

Production start (backend):
```bash
cd server && npm run build && npm start
```

---

## 📡 11. API Documentation

### Auth & Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB health check |
| `POST` | `/api/auth/login` | Public | Admin login (returns JWT) |
| `GET` | `/api/auth/me` | ADMIN | Authenticated admin profile |
| `PATCH` | `/api/auth/change-password` | ADMIN | Rotate admin password |
| `GET` | `/api/dashboard/overview` | ADMIN | Real-time stats, position counts & team budgets |

### Player Registration (Phase 2)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/players/register` | Public | Submit 6-field registration + photo (`multipart/form-data`) |
| `GET` | `/api/players/status/:identifier` | Public | Masked status lookup by Registration ID or email |
| `GET` | `/api/players` | ADMIN | Search & paginate players (`?status=&position=&search=&page=&limit=`) |
| `GET` | `/api/players/stats` | ADMIN | Registration counts & breakdown |
| `PATCH` | `/api/players/:id/approve` | ADMIN | Approve candidate into auction pool |
| `PATCH` | `/api/players/:id/reject` | ADMIN | Reject candidate with optional reason |

### Teams, Managers & Squads (Phase 3)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/franchises` | ADMIN | Full franchise list with budgets & coaches |
| `POST` | `/api/admin/teams` | ADMIN | Create new franchise team |
| `PUT` | `/api/admin/teams/:teamId` | ADMIN | Edit team details, budget, max squad size |
| `POST` | `/api/admin/teams/:teamId/logo` | ADMIN | Upload team logo (`logo` image field) |
| `GET` | `/api/admin/teams/:teamId/squad` | ADMIN | Inspect full team squad roster |
| `GET` | `/api/admin/managers` | ADMIN | List all manager accounts (no password hashes) |
| `POST` | `/api/admin/managers` | ADMIN | Create & assign a manager to a team |
| `PATCH` | `/api/admin/managers/:managerId/reset-password` | ADMIN | Securely reset manager password |
| `GET` | `/api/manager/squad` | TEAM_MANAGER | View strictly own assigned team & squad |

### Live Auction (Phase 4)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auctions/active` | Public | Sanitized active auction state (zero PII) |
| `GET` | `/api/auctions/:id/live` | Public | Sanitized projector live display state |
| `POST` | `/api/auth/manager/login` | Public | Team Manager login |
| `GET` | `/api/auth/manager/me` | TEAM_MANAGER | Own manager profile & team purse |
| `POST` | `/api/manager/auctions/:id/bid` | TEAM_MANAGER | Place bid (locked & validated) |
| `GET` | `/api/manager/auctions/:id/history` | TEAM_MANAGER | View auction SOLD/UNSOLD history |
| `GET` | `/api/admin/auctions/active` | ADMIN | Full admin auction state |
| `PATCH` | `/api/admin/auctions/:id/start` | ADMIN | Start live auction |
| `PATCH` | `/api/admin/auctions/:id/pause` | ADMIN | Pause live auction & clock |
| `PATCH` | `/api/admin/auctions/:id/resume` | ADMIN | Resume live auction |
| `PATCH` | `/api/admin/auctions/:id/next-player` | ADMIN | Stage approved player with base price & timer |
| `PATCH` | `/api/admin/auctions/:id/start-bidding` | ADMIN | Start bidding countdown |
| `PATCH` | `/api/admin/auctions/:id/sold` | ADMIN | Atomic SOLD settlement & budget deduction |
| `PATCH` | `/api/admin/auctions/:id/unsold` | ADMIN | Mark current lot UNSOLD |

### Poster Studio (Phase 5) & League Management (Phase 6)
- **Posters**: `GET /api/admin/teams`, `GET /api/admin/teams/:teamId/poster-data`, `GET /api/admin/teams/:teamId/player-cards`, `POST /api/admin/teams/:teamId/poster-export`
- **Admin League**: `GET/POST /api/admin/leagues`, `PUT /api/admin/leagues/:leagueId`, `GET/POST /api/admin/seasons`, `PUT /api/admin/seasons/:seasonId`, `POST /api/admin/seasons/:seasonId/generate-fixtures`, `GET/POST /api/admin/fixtures`, `PUT /api/admin/fixtures/:fixtureId`, `POST /api/admin/fixtures/:fixtureId/result`, `POST /api/admin/fixtures/:fixtureId/confirm-result`, `POST /api/admin/fixtures/:fixtureId/player-stats`
- **Public League**: `GET /api/public/leagues`, `GET /api/public/leagues/:leagueId`, `GET /api/public/seasons/:seasonId`, `GET /api/public/fixtures`, `GET /api/public/fixtures/:fixtureId`, `GET /api/public/standings/:seasonId`, `GET /api/public/leaderboards/:seasonId`, `GET /api/public/teams`

---

## 👥 12. User Roles & Seeded Demo Accounts

1. **`ADMIN`** (`superadmin` / `admin`): Full access to player approvals, team & manager management, live auction arbitration, poster exports, and league/fixture/score confirmation.
   - Default Email: `admin@football.league` / Default Password: `Admin@123456`
2. **`TEAM_MANAGER`** (`manager`): Scoped strictly to their assigned franchise (`GET /api/manager/squad`, `GET /api/auth/manager/me`, live bidding). Blocked (`403 Forbidden`) from all `/api/admin/*` routes.
   - Pre-seeded Franchise Managers (Password: `Manager@123`):
     - `manager.thunder@football.league` (**Thunder Strikers FC**)
     - `manager.apex@football.league` (**Apex Predators**)
     - `manager.metro@football.league` (**Metro City United**)
     - `manager.dragons@football.league` (**Red Dragons SC**)
     - `manager.emerald@football.league` (**Emerald Warriors**)
     - `manager.vipers@football.league` (**Coastal Vipers FC**)
     - `manager.ironclad@football.league` (**Ironclad Athletic**)
     - `manager.solar@football.league` (**Solar Flare SC**)
3. **`PUBLIC_USER`**: Register players, check masked registration status, view `/league` standings/fixtures/leaderboards, view `/auction/live` projector display (zero private contact data).

---

## 🔌 13. Auction Workflow & Socket.IO Events

| Event Name | Direction | Description |
| :--- | :--- | :--- |
| `join:auction` | Client ➔ Server | Subscribes client to `auction:<id>` and emits sanitized `auction:state` |
| `leave:auction` | Client ➔ Server | Unsubscribes client from auction room |
| `bid:place` | Manager ➔ Server | Submits bid `{ auctionId, amount, token }`; JWT verified & mutex-locked |
| `auction:state` | Server ➔ Room | Authoritative snapshot of stage player, highest bid, leader, queue, and purses |
| `bid:placed` | Server ➔ Room | Real-time bid broadcast; automatically resets countdown clock |
| `bid:accepted` / `bid:rejected` | Server ➔ Client | Direct acknowledgment or rejection reason to bidding manager |
| `timer:tick` / `timer:ended` / `timer:reset` | Server ➔ Room | 1s server countdown ticks and hammer lock |
| `player:next` / `player:sold` / `player:unsold` | Server ➔ Room | Lot lifecycle transitions |
| `auction:paused` / `auction:resumed` | Server ➔ Room | Arbitration pause/resume broadcasts |

---

## 🌐 14. Deployment & Domain Structure Instructions

### Backend on Render (using `render.yaml`)
1. Connect your GitHub repository to Render and select **Blueprint** (auto-detects `render.yaml`, `rootDir: server`).
2. Configure environment variables (`MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `ALLOWED_ORIGINS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
3. Verify `/api/health` returns `200 OK`.

### Frontends on Vercel / Netlify
Deploy two Vercel projects from the same repository (both include `vercel.json` SPA rewrites):
1. **`player-registration`** (e.g. `https://yourdomain.com` / `/register`): Set `VITE_API_URL=https://api.yourdomain.com/api`.
2. **`admin-dashboard`**:
   - Primary Admin + Public League + Projector (`https://admin.yourdomain.com`, `/league`, `/auction/live`): Set `VITE_API_URL` and `VITE_SOCKET_URL`, `VITE_APP_MODE=full`.
   - Dedicated Manager Portal (`https://manager.yourdomain.com`): Deploy another Vercel target pointing to `admin-dashboard` with `VITE_APP_MODE=manager` so `/` routes directly to the Manager Bidding Portal!

---

## 💾 15. Backup & Recovery Instructions

Create a timestamped non-destructive snapshot of all 12 MongoDB collections:
```bash
npm --prefix server run backup
# Writes JSON collections + manifest.json into server/backups/backup-<timestamp>/
```

Verify a backup (dry-run) and restore non-destructively (upserts by `_id` without wiping existing data):
```bash
# Dry-run inspection
npm --prefix server run restore -- backups/backup-<timestamp>

# Apply non-destructive restore
npm --prefix server run restore -- backups/backup-<timestamp> --confirm
```

### Recovery & Monitoring Notes
- Check `GET /api/health` for uptime, memory usage, and MongoDB connection state.
- Failed auction sales roll back automatically via the per-auction mutex lock and MongoDB transaction wrapper (`AuctionEngine.declareSold`) without leaving partial budget deductions or double-SOLD records.

---

## 🧪 Automated Test Suite Verification

```bash
npm test
# 📊 TEST SUITE SUMMARY: 209 PASSED, 0 FAILED
```
