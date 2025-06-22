# Render Database Setup for UltraNeuron

## Error Fix: DATABASE_URL must be set

The deployment failed because DATABASE_URL is missing. Here's how to fix it:

## Option 1: Use Render PostgreSQL (Recommended)

1. **Create a PostgreSQL Database:**
   - In Render dashboard, click "New +"
   - Select "PostgreSQL"
   - Choose a name (e.g., "ultraneuron-db")
   - Select region (same as your web service)
   - Click "Create Database"

2. **Get Connection String:**
   - After creation, go to your database dashboard
   - Copy the "External Database URL"
   - Format: `postgresql://user:password@host:port/database`

3. **Add to Environment Variables:**
   - Go to your web service settings
   - Add environment variable:
     - NAME: `DATABASE_URL`
     - VALUE: (paste the External Database URL)

## Option 2: Use External Database (Neon/Supabase)

If you prefer external database:

1. **Create database at:**
   - Neon: console.neon.tech
   - Supabase: supabase.com
   - ElephantSQL: elephantsql.com

2. **Get connection string and add to Render environment variables**

## Complete Environment Variables Setup

After setting up database, ensure you have all three:

```
DATABASE_URL=postgresql://user:password@host:port/database
OPENAI_API_KEY=sk-your-openai-api-key
NODE_ENV=production
SESSION_SECRET=your-random-session-secret-here
```

## After Database Setup

1. **Redeploy your service** (it will restart automatically)
2. **Run database migration** via Render shell:
   ```bash
   npm run db:push
   ```

## Database Migration

The migration creates these tables:
- users (authentication)
- prompt_templates (AI templates)
- dictations (audio recordings/reports)
- abbreviations (medical abbreviations)
- sessions (user sessions)

Your UltraNeuron app will then be fully functional with all features working.