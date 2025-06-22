# UltraNeuron Deployment Guide for Render.com

## Quick Setup

### 1. Repository Settings
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment:** `Node`
- **Node Version:** `20.x`

### 2. Environment Variables (Required)
Set these in Render dashboard:
```
DATABASE_URL=postgresql://username:password@host:port/database
OPENAI_API_KEY=sk-your-openai-api-key
NODE_ENV=production
SESSION_SECRET=your-random-session-secret-here
```

Note: PORT is automatically set by Render, no need to configure manually.
Generate SESSION_SECRET with: `openssl rand -hex 32`

### 3. Database Setup
- Use Render PostgreSQL or external Neon Database
- Run migrations after deployment: `npm run db:push`

## Detailed Configuration

### Entry Point
- **Main file:** `server/index.ts`
- **Production build:** `dist/index.js` (auto-generated)

### Build Process
The build script does:
1. `vite build` - Builds React frontend to `dist/public`
2. `esbuild server/index.ts` - Bundles Node.js server to `dist/index.js`

### Port Configuration
Server automatically binds to:
- Dynamic PORT from environment (Render assigns this)
- Host 0.0.0.0 (required for Render)
- Fallback to port 5000 for local development

### Static Files
Frontend is served from `dist/public` in production mode.

## File Structure After Build
```
dist/
├── index.js          # Server bundle (entry point)
└── public/           # Frontend assets
    ├── index.html
    ├── assets/
    └── ...
```

## Deployment Steps

1. **Connect Repository**
   - Link your GitHub repository to Render
   - Select "Web Service"

2. **Configure Build**
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`

3. **Set Environment Variables**
   - Add DATABASE_URL (PostgreSQL connection string)
   - Add OPENAI_API_KEY
   - Add NODE_ENV=production

4. **Deploy**
   - Render will automatically build and deploy
   - Access your app at the provided URL

## Database Migration
After setting up DATABASE_URL and successful deployment, run:
```bash
npm run db:push
```
This creates all necessary tables: users, prompt_templates, dictations, abbreviations, sessions.

## Troubleshooting
If you get "DATABASE_URL must be set" error:
1. Add DATABASE_URL environment variable in Render dashboard
2. Use Render PostgreSQL or external database connection string
3. Redeploy the service

## Features Supported
- AI medical dictation
- Mobile QR code interface
- Real-time synchronization
- Multi-user authentication
- Template management
- File uploads (audio processing)

## Performance Notes
- Frontend is pre-built and served statically
- Server handles API routes and WebSocket connections
- Optimized for production with proper caching headers