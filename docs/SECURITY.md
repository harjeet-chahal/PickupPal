# Security Checklist

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `AUTH_SECRET` | ✅ | Random secret for session encryption |
| `AUTH_URL` | ✅ | Application URL for OAuth callbacks |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth client secret |

### Best Practices
- Never commit `.env` files (they're in `.gitignore`)
- Use different credentials for dev/staging/production
- Rotate `AUTH_SECRET` periodically
- Set environment variables in hosting platform (Vercel, etc.)

---

## API Route Protection

### Protected Endpoints (require authentication)

| Endpoint | Method | Protection |
|----------|--------|------------|
| `/api/games` | POST | `requireAuth()` |
| `/api/games/:id` | PATCH | `requireHost()` |
| `/api/games/:id` | DELETE | `requireHost()` |
| `/api/games/:id/join` | POST | `requireAuth()` |
| `/api/games/:id/leave` | POST | `requireAuth()` |
| `/api/games/:id/teams` | POST | `requireHost()` |
| `/api/games/:id/teams` | DELETE | `requireHost()` |
| `/api/games/:id/messages` | POST | `requireAuth()` |
| `/api/users/me` | GET | `requireAuth()` |

### Public Endpoints (no auth required)

| Endpoint | Method | Notes |
|----------|--------|-------|
| `/api/games` | GET | List public games |
| `/api/games/:id` | GET | View game details |
| `/api/games/:id/messages` | GET | Read chat (public) |

### Protected Pages

| Page | Protection |
|------|------------|
| `/dashboard` | Redirect to `/sign-in` if not authenticated |
| `/games/new` | Client-side auth check |

---

## Input Validation

- All API inputs validated with **Zod** schemas
- Maximum message length: 500 characters
- Maximum title length: 100 characters
- Maximum description length: 1000 characters

---

## Rate Limiting

- Chat messages: 2-second cooldown per user (in-memory)
- Consider adding Redis-based rate limiting for production

---

## XSS Prevention

- Chat messages escaped with `escapeHtml()` before rendering
- React automatically escapes JSX content

---

## CSRF Protection

- Auth.js handles CSRF tokens for auth flows
- API routes use session-based auth (cookies)

---

## Database Security

- Prisma prevents SQL injection by design
- `onDelete: Cascade` ensures orphaned records are cleaned up
- Unique constraints prevent duplicate entries

---

## Production Recommendations

1. **Enable HTTPS** via hosting platform
2. **Set secure cookies** in production
3. **Add Content-Security-Policy headers**
4. **Monitor error rates** in production
5. **Set up database backups**
6. **Add request rate limiting** (Redis/Upstash)
