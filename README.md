# 🏀 PickupPal

A modern pickup sports scheduling app built with Next.js 14+, Prisma, and Auth.js.

## Features

- 🎯 **Create & Join Games** — Schedule pickup games for any sport
- ⚖️ **Team Balancing** — Automatic skill-based team generation
- 💬 **Game Chat** — Real-time messaging with participants
- 👥 **Waitlist System** — Automatic promotion when spots open
- 🔐 **Google OAuth** — Secure authentication with Auth.js v5

## Live Demo

🌐 **[pickuppal.vercel.app](https://pickuppal.vercel.app)** *(Update with your URL)*

> **Try it out:**
> 1. Click "Sign in with Google"
> 2. Browse upcoming games on the dashboard
> 3. Create a game or join an existing one
> 4. Generate teams and chat with participants

## Screenshots

| Dashboard | Create Game | Game Details |
|-----------|-------------|--------------|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Create Game](docs/screenshots/create-game.png) | ![Game Details](docs/screenshots/game-details.png) |

| Teams | Chat |
|-------|------|
| ![Teams](docs/screenshots/teams.png) | ![Chat](docs/screenshots/chat.png) |

---

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Auth.js v5 (next-auth)
- **UI**: Tailwind CSS + shadcn/ui
- **Validation**: Zod
- **Testing**: Vitest

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js App Router                      │
├─────────────────────────────────────────────────────────────┤
│  Pages (RSC)          │  API Routes          │  Components   │
│  ├─ /dashboard        │  ├─ /api/games       │  ├─ UI        │
│  ├─ /games/[id]       │  ├─ /api/games/[id]  │  ├─ GameCard  │
│  └─ /sign-in          │  └─ /api/auth        │  └─ ChatBox   │
├─────────────────────────────────────────────────────────────┤
│                    Business Logic Layer                      │
│  ├─ lib/permissions.ts   (RBAC guards)                      │
│  ├─ lib/teamBalance.ts   (Team algorithm)                   │
│  └─ lib/validators.ts    (Zod schemas)                      │
├─────────────────────────────────────────────────────────────┤
│                      Data Layer (Prisma)                     │
│  └─ PostgreSQL                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Database Schema (ERD)

```
┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    User      │       │    Game      │       │    Team      │
├──────────────┤       ├──────────────┤       ├──────────────┤
│ id           │──────<│ hostId       │       │ id           │
│ email        │       │ title        │>──────│ gameId       │
│ name         │       │ sport        │       │ name         │
│ image        │       │ location     │       │ color        │
│ emailVerified│       │ startTime    │       └──────┬───────┘
└──────┬───────┘       │ maxPlayers   │              │
       │               │ status       │              │
       │               └──────┬───────┘              │
       │                      │                      │
       │    ┌─────────────────┴──────────────┐      │
       │    │                                │      │
       ▼    ▼                                ▼      ▼
┌──────────────────┐              ┌──────────────────┐
│  Participation   │              │   TeamMember     │
├──────────────────┤              ├──────────────────┤
│ gameId + userId  │ (unique)     │ teamId + userId  │ (unique)
│ status           │              │ isCaptain        │
│ waitlistRank     │              └──────────────────┘
└──────────────────┘
         │
         ▼
┌──────────────────┐
│    Message       │
├──────────────────┤
│ gameId + userId  │
│ content          │
│ createdAt        │
└──────────────────┘
```

**Key Relationships:**
- User → hosts many Games
- User → has many Participations
- Game → has many Participations, Teams, Messages
- Team → has many TeamMembers

---

## Engineering Highlights

### 🔄 Waitlist Promotion System
When a confirmed player leaves, the next waitlisted player is automatically promoted using a **Prisma transaction** to prevent race conditions. Waitlist ranks are re-sequenced atomically.

```typescript
await db.$transaction(async (tx) => {
  await tx.participation.delete({ where: { id } });
  const next = await tx.participation.findFirst({
    where: { gameId, status: "WAITLISTED" },
    orderBy: { waitlistRank: "asc" },
  });
  if (next) {
    await tx.participation.update({
      where: { id: next.id },
      data: { status: "CONFIRMED", waitlistRank: null },
    });
  }
});
```

### ⚖️ Greedy Team Balancing
The `balanceTeams()` algorithm sorts players by skill (descending), then assigns each player to the team with the lower total skill. This produces balanced teams in O(n log n) time.

```
Input:  Players with skills [10, 8, 6, 4]
Output: Team A = [10, 4], Team B = [8, 6]
Result: Both teams = 14 points (perfect balance)
```

### 🛡️ Role-Based Access Control (RBAC)
The `lib/permissions.ts` module provides composable auth guards:

| Guard | Response | Use Case |
|-------|----------|----------|
| `requireAuth()` | 401 | Any authenticated action |
| `requireHost(gameId)` | 403 | Host-only actions |
| `requireGameAccess(gameId)` | 403 | Participant-only |

### ⚡ Real-time Chat with Polling
MVP approach using 5-second polling with optimistic updates. Messages are sanitized with `escapeHtml()` to prevent XSS.

---

## System Design Notes

Key design decisions and trade-offs:

- **Waitlist Transactions**: Join/leave operations use `db.$transaction()` to atomically check capacity, insert participation, and re-rank waitlist — preventing race conditions where two users could claim the last spot.

- **Overbooking Prevention**: Before confirming a join, we `COUNT` confirmed participants within the same transaction. If `count >= maxPlayers`, the user is waitlisted. No optimistic locking needed due to serializable transaction behavior.

- **Waitlist Promotion**: When a confirmed player leaves, we query the waitlisted user with `MIN(waitlistRank)` and promote them atomically. Remaining ranks are decremented in a single `UPDATE` statement.

- **Chat Polling vs WebSockets**: Polling (5s interval) chosen for MVP simplicity — no WebSocket infrastructure needed. Path to WebSockets: integrate Socket.io or Pusher, broadcast on `POST /messages`, and subscribe clients on mount.

- **RBAC Enforcement**: All protected routes call `requireAuth()` or `requireHost()` at the top of handlers. Guards return early with 401/403 responses, ensuring consistent enforcement without middleware complexity.

- **Database Indexing**: Composite indexes on `(gameId, status)` and `(gameId, waitlistRank)` optimize participation queries. Sports/status/time index supports filtered game listings on the dashboard.

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/pickuppal.git
cd pickuppal
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
```

### 3. Database Setup

```bash
# Start PostgreSQL (Docker)
docker run --name pickuppal-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=pickuppal \
  -p 5432:5432 -d postgres:16

# Run migrations + seed
npm run db:migrate
npm run db:seed
```

### 4. Start Development

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Demo Mode

For showcasing the app without requiring Google OAuth setup, you can enable Demo Mode:

### Enable Demo Mode

```bash
# Add to your .env file
DEMO_MODE=true
```

This adds a "Continue as Demo User" button on the sign-in page that creates a demo session without OAuth.

### How It Works

1. User clicks "Continue as Demo User"
2. API creates/finds a `demo@pickuppal.app` user
3. Session cookie is set, user is redirected to dashboard

### Security Notes

> ⚠️ **WARNING**: Only enable Demo Mode on demo/preview deployments!

- Demo Mode bypasses OAuth authentication
- The demo user has full access to create games, join, chat, etc.
- **Never enable in production** with real user data
- For Vercel: Use Preview deployments with `DEMO_MODE=true`

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests with Vitest |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio |

---

## Documentation

- [Security Checklist](docs/SECURITY.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Database Setup](docs/DATABASE.md)
- [Participation Test Plan](docs/PARTICIPATION_TEST_PLAN.md)

---

## API Reference

### Games
| Method | Endpoint | Auth |
|--------|----------|------|
| GET | `/api/games` | ❌ |
| POST | `/api/games` | ✅ |
| GET | `/api/games/:id` | ❌ |
| PATCH | `/api/games/:id` | Host |
| DELETE | `/api/games/:id` | Host |

### Participation
| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/games/:id/join` | ✅ |
| POST | `/api/games/:id/leave` | ✅ |

### Teams & Chat
| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/games/:id/teams` | Host |
| GET | `/api/games/:id/messages` | ❌ |
| POST | `/api/games/:id/messages` | ✅ |

---

## License

MIT
