# PickupPal Database Setup

## Quick Start Options

### Option 1: Local Docker (Recommended for Development)

Create a `docker-compose.yml` in the project root:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16
    container_name: pickuppal-db
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: pickuppal
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

Then run:
```bash
docker-compose up -d
cp .env.example .env
npx prisma migrate dev --name init
```

### Option 2: Neon (Free Cloud Postgres)

1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project called "pickuppal"
3. Copy the connection string from the dashboard
4. Update your `.env`:
   ```
   DATABASE_URL="postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/pickuppal?sslmode=require"
   ```
5. Run migrations:
   ```bash
   npx prisma migrate dev --name init
   ```

### Option 3: Supabase (Free Cloud Postgres)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Go to Settings → Database → Connection string (URI)
4. Update your `.env`:
   ```
   DATABASE_URL="postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres"
   ```
5. Run migrations:
   ```bash
   npx prisma migrate dev --name init
   ```

## Schema Models

| Model | Description |
|-------|-------------|
| User | User accounts with email, name, image |
| UserSport | User's preferred sports with skill levels |
| Game | Pickup games with location, timing, capacity |
| Participation | User-game join table with status |
| Team | Teams within a game |
| TeamMember | User-team assignments |
| Message | Game chat messages |

## Useful Commands

```bash
# Validate schema
npx prisma validate

# Generate client after schema changes
npx prisma generate

# Create a migration
npx prisma migrate dev --name <migration-name>

# Reset database (destructive!)
npx prisma migrate reset

# Open Prisma Studio (GUI)
npx prisma studio
```
