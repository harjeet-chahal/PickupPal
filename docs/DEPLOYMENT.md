# Deploying PickupPal to Vercel

## Prerequisites

- GitHub repository with PickupPal code
- Vercel account ([vercel.com](https://vercel.com) — free tier works)
- PostgreSQL database (Neon or Supabase recommended)
- Google Cloud project with OAuth credentials

---

## Required Environment Variables

| Variable | Required | Example |
|----------|----------|---------|
| `DATABASE_URL` | ✅ | `postgresql://user:pass@host/db?sslmode=require` |
| `AUTH_SECRET` | ✅ | `openssl rand -base64 32` |
| `AUTH_URL` | ✅ | `https://your-app.vercel.app` |
| `GOOGLE_CLIENT_ID` | ✅ | `123456789.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | ✅ | `GOCSPX-xxxxx` |

---

## Step 1: Database Setup

### Option A: Neon (Recommended — Free Tier)

1. Go to [neon.tech](https://neon.tech) and sign up
2. Create a new project → Choose region closest to Vercel
3. Copy connection string from Dashboard:
   ```
   postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. **Important**: Use the **pooled connection** string for serverless

### Option B: Supabase (Free Tier)

1. Go to [supabase.com](https://supabase.com) and create project
2. Go to **Settings → Database → Connection string**
3. Copy the **URI** (with password):
   ```
   postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres
   ```

---

## Step 2: Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Select or create a project
3. **OAuth consent screen**:
   - User type: External
   - Add app name, email
   - Add scopes: `email`, `profile`, `openid`
4. **Credentials → Create OAuth 2.0 Client ID**:
   - Application type: Web application
   - Name: `PickupPal`
5. Add **Authorized JavaScript origins**:
   ```
   https://your-app.vercel.app
   ```
6. Add **Authorized redirect URIs**:
   ```
   https://your-app.vercel.app/api/auth/callback/google
   ```
7. Copy **Client ID** and **Client Secret**

> ⚠️ You'll update these URLs after your first Vercel deploy

---

## Step 3: Deploy to Vercel

### Via Vercel Dashboard (Easiest)

1. Push code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your GitHub repository
4. Framework: **Next.js** (auto-detected)
5. Click **Deploy**

### Via Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

---

## Step 4: Add Environment Variables

In Vercel Dashboard → **Settings → Environment Variables**:

| Name | Value |
|------|-------|
| `DATABASE_URL` | Your Neon/Supabase connection string |
| `AUTH_SECRET` | Run: `openssl rand -base64 32` |
| `AUTH_URL` | `https://your-app.vercel.app` |
| `GOOGLE_CLIENT_ID` | From Google Console |
| `GOOGLE_CLIENT_SECRET` | From Google Console |

Click **Save** → **Redeploy** for changes to take effect.

---

## Step 5: Run Database Migrations

### Option A: Vercel Build Command (Automatic)

Create or update `vercel.json`:

```json
{
  "buildCommand": "prisma generate && prisma migrate deploy && next build"
}
```

### Option B: Manual Migration (One-time)

```bash
# Pull env vars locally
vercel env pull .env.local

# Run migrations
npx prisma migrate deploy

# Optional: Seed production data
npm run db:seed
```

---

## Step 6: Update Google OAuth URLs

After first deploy, get your Vercel URL (e.g., `pickuppal.vercel.app`) and update:

1. Google Cloud Console → Credentials → Edit your OAuth client
2. Update **Authorized JavaScript origins**:
   ```
   https://pickuppal.vercel.app
   ```
3. Update **Authorized redirect URIs**:
   ```
   https://pickuppal.vercel.app/api/auth/callback/google
   ```

---

## Post-Deployment Checklist

- [ ] Home page loads
- [ ] Google sign-in works
- [ ] Dashboard shows after login
- [ ] Create a game works
- [ ] Join/leave game works
- [ ] Team generation works
- [ ] Chat messaging works
- [ ] Sign out works

---

## Troubleshooting

### "Prisma Client not found"

Add to build command:
```json
{
  "buildCommand": "prisma generate && next build"
}
```

### Database connection errors

- Ensure `?sslmode=require` is in DATABASE_URL
- Check IP allowlist in Neon/Supabase (allow all: `0.0.0.0/0`)
- Use pooled connection string for serverless

### OAuth redirect errors

- Verify `AUTH_URL` matches your Vercel domain exactly
- Check trailing slashes match in Google Console
- Wait 5 minutes for Google changes to propagate

### Build fails locally but works on Vercel

```bash
# Clean and rebuild
rm -rf .next node_modules
npm install
npm run build
```

---

## Custom Domain (Optional)

1. Vercel Dashboard → Settings → Domains
2. Add your domain
3. Update DNS records as instructed
4. Update `AUTH_URL` env var
5. Update Google OAuth URLs

---

## Monitoring (Optional)

### Vercel Analytics

```bash
npm install @vercel/analytics
```

Add to `app/layout.tsx`:

```tsx
import { Analytics } from '@vercel/analytics/react';

// In body:
<Analytics />
```

### Error Tracking

- [Sentry](https://sentry.io) — Error monitoring
- [Axiom](https://axiom.co) — Logging
