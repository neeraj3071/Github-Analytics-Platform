# Deployment Guide

This guide covers deploying the GitHub Analytics Platform to production environments.

## Prerequisites

- GitHub Personal Access Token
- PostgreSQL database (managed service recommended)
- Redis instance (optional but recommended)
- Node.js hosting platform (Render, Railway, Fly.io, or AWS)
- Static hosting for frontend (Vercel, Netlify, or Cloudflare Pages)

## Environment Variables

### Backend (.env)

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/database?schema=public

# Redis (Optional but recommended)
REDIS_URL=redis://user:password@host:6379

# GitHub API
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx

# Server
PORT=4000
NODE_ENV=production

# GraphQL
GRAPHQL_INTROSPECTION=false
GRAPHQL_PLAYGROUND=false
GRAPHQL_MAX_DEPTH=10
GRAPHQL_MAX_COMPLEXITY=1000
```

### Frontend (.env)

```env
VITE_API_URL=https://your-api-domain.com/graphql
```

## Backend Deployment

### Option 1: Render

1. **Create PostgreSQL Database**
   - Go to Render Dashboard → New → PostgreSQL
   - Copy the Internal Database URL

2. **Create Redis Instance** (Optional)
   - Go to Render Dashboard → New → Redis
   - Copy the Internal Redis URL

3. **Deploy API**
   - Go to Render Dashboard → New → Web Service
   - Connect your GitHub repository
   - Settings:
     - Build Command: `cd apps/api && pnpm install && pnpm prisma generate && pnpm build`
     - Start Command: `cd apps/api && pnpm start`
     - Environment Variables: Add all from above
   - Click "Create Web Service"

4. **Run Migrations**
   - In Render Dashboard → Web Service → Shell
   - Run: `cd apps/api && pnpm prisma migrate deploy`

### Option 2: Railway

1. **Create New Project**
   - Go to Railway → New Project
   - Add PostgreSQL plugin
   - Add Redis plugin (optional)

2. **Deploy from GitHub**
   - Connect repository
   - Configure build:
     ```json
     {
       "build": {
         "builder": "NIXPACKS",
         "buildCommand": "cd apps/api && pnpm install && pnpm prisma generate && pnpm build"
       },
       "deploy": {
         "startCommand": "cd apps/api && pnpm start"
       }
     }
     ```

3. **Set Environment Variables**
   - Add DATABASE_URL (from PostgreSQL plugin)
   - Add REDIS_URL (from Redis plugin)
   - Add GITHUB_TOKEN and other vars

4. **Run Migrations**
   - In Railway dashboard → Service → Variables
   - Add one-time command: `cd apps/api && pnpm prisma migrate deploy`

### Option 3: Fly.io

1. **Install Fly CLI**
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login and Initialize**
   ```bash
   fly auth login
   cd apps/api
   fly launch
   ```

3. **Create PostgreSQL**
   ```bash
   fly postgres create
   fly postgres attach <postgres-app-name>
   ```

4. **Create Redis** (Optional)
   ```bash
   fly redis create
   ```

5. **Set Secrets**
   ```bash
   fly secrets set GITHUB_TOKEN=your_token
   fly secrets set NODE_ENV=production
   fly secrets set GRAPHQL_INTROSPECTION=false
   ```

6. **Deploy**
   ```bash
   fly deploy
   ```

7. **Run Migrations**
   ```bash
   fly ssh console
   cd apps/api && pnpm prisma migrate deploy
   ```

### Option 4: AWS (Elastic Beanstalk + RDS)

1. **Create RDS PostgreSQL Instance**
   - Go to AWS RDS → Create Database
   - Choose PostgreSQL, configure settings
   - Note down endpoint and credentials

2. **Create ElastiCache Redis** (Optional)
   - Go to AWS ElastiCache → Create
   - Choose Redis, configure settings

3. **Create Elastic Beanstalk Application**
   ```bash
   eb init -p node.js github-analytics-api
   ```

4. **Configure Environment**
   ```bash
   eb setenv DATABASE_URL=postgresql://... \
     REDIS_URL=redis://... \
     GITHUB_TOKEN=... \
     NODE_ENV=production
   ```

5. **Deploy**
   ```bash
   eb create production-env
   eb deploy
   ```

6. **Run Migrations**
   ```bash
   eb ssh
   cd /var/app/current/apps/api
   pnpm prisma migrate deploy
   ```

## Frontend Deployment

### Option 1: Vercel

1. **Connect Repository**
   - Go to Vercel → New Project
   - Import your GitHub repository

2. **Configure Build Settings**
   - Framework Preset: Vite
   - Root Directory: `apps/web`
   - Build Command: `pnpm build`
   - Output Directory: `dist`

3. **Set Environment Variables**
   ```
   VITE_API_URL=https://your-api-domain.com/graphql
   ```

4. **Deploy**
   - Click "Deploy"
   - Vercel will build and deploy automatically

### Option 2: Netlify

1. **Connect Repository**
   - Go to Netlify → New Site from Git
   - Choose your repository

2. **Configure Build Settings**
   - Base Directory: `apps/web`
   - Build Command: `pnpm build`
   - Publish Directory: `apps/web/dist`

3. **Set Environment Variables**
   - Go to Site Settings → Build & Deploy → Environment
   - Add: `VITE_API_URL=https://your-api-domain.com/graphql`

4. **Deploy**
   - Click "Deploy Site"

### Option 3: Cloudflare Pages

1. **Connect Repository**
   - Go to Cloudflare Pages → Create a Project
   - Connect to Git

2. **Configure Build**
   - Framework Preset: Vite
   - Build Command: `cd apps/web && pnpm build`
   - Build Output Directory: `apps/web/dist`

3. **Set Environment Variables**
   ```
   VITE_API_URL=https://your-api-domain.com/graphql
   ```

4. **Deploy**
   - Save and Deploy

## Database Management

### Running Migrations

Always run migrations after deploying backend changes:

```bash
# Production migration
pnpm --filter api prisma migrate deploy
```

### Backup Strategy

**Automated Backups:**
- Render: Automatic daily backups
- Railway: Point-in-time recovery
- AWS RDS: Automated backups with configurable retention

**Manual Backup:**
```bash
pg_dump $DATABASE_URL > backup.sql
```

**Restore:**
```bash
psql $DATABASE_URL < backup.sql
```

## Monitoring

### Logs

**Render:**
```bash
# View logs in dashboard or CLI
render logs -f
```

**Railway:**
```bash
# View logs in dashboard
```

**Fly.io:**
```bash
fly logs
```

### Health Checks

Configure health check endpoint: `GET /health`

**Expected Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-06T12:00:00.000Z"
}
```

### Performance Monitoring

Consider integrating:
- **Sentry**: Error tracking
- **DataDog**: Performance monitoring
- **New Relic**: Application monitoring

Example Sentry integration:
```typescript
// apps/api/src/index.ts
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

## Scaling Considerations

### Horizontal Scaling

1. **API Servers**: Deploy multiple instances behind a load balancer
2. **Database**: Use read replicas for queries
3. **Redis**: Use Redis Cluster for high availability

### Vertical Scaling

Start with:
- **API**: 512MB RAM, 1 CPU
- **Database**: 1GB RAM, 1 CPU
- **Redis**: 256MB RAM

Scale up based on:
- Response times > 500ms
- CPU usage > 70%
- Memory usage > 80%

### Database Optimization

1. **Indexes**: Already configured in Prisma schema
2. **Connection Pooling**: Configure in DATABASE_URL
   ```
   postgresql://user:pass@host:5432/db?connection_limit=10
   ```
3. **Query Optimization**: Use DataLoader (already implemented)

## Security Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Disable GraphQL introspection (`GRAPHQL_INTROSPECTION=false`)
- [ ] Disable GraphQL playground (`GRAPHQL_PLAYGROUND=false`)
- [ ] Use strong database passwords
- [ ] Enable SSL for database connections
- [ ] Set up CORS properly
- [ ] Rate limit API endpoints
- [ ] Keep dependencies updated
- [ ] Use secrets management (AWS Secrets Manager, etc.)
- [ ] Enable HTTPS (automatic with most platforms)
- [ ] Set up monitoring and alerts

## CI/CD Pipeline

Example GitHub Actions workflow:

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 8
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install
      
      - name: Build API
        run: pnpm --filter api build
      
      - name: Run tests
        run: pnpm --filter api test
      
      - name: Deploy to Render
        run: |
          # Add deployment script here

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 8
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install
      
      - name: Build Web
        run: pnpm --filter web build
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

## Post-Deployment

1. **Test All Endpoints**
   - GraphQL queries
   - Export endpoints
   - Health check

2. **Monitor Performance**
   - Response times
   - Error rates
   - Database queries

3. **Set Up Alerts**
   - High error rates
   - Slow queries
   - High resource usage

4. **Documentation**
   - Update API docs with production URL
   - Document any environment-specific configuration

## Rollback Procedure

If deployment fails:

1. **Revert Code**
   ```bash
   git revert HEAD
   git push
   ```

2. **Restore Database** (if schema changed)
   ```bash
   psql $DATABASE_URL < backup.sql
   ```

3. **Redeploy Previous Version**
   - Use platform-specific rollback feature
   - Or deploy from previous Git tag

## Troubleshooting

### Common Issues

**Database Connection Errors:**
- Check DATABASE_URL format
- Verify network access
- Check SSL requirements

**GraphQL Errors:**
- Check CORS configuration
- Verify environment variables
- Check logs for stack traces

**Build Failures:**
- Clear node_modules and reinstall
- Check Node.js version compatibility
- Verify all dependencies are listed

## Cost Estimation

### Starter Plan (Small Projects)
- **Render**: $7/month (PostgreSQL) + $7/month (API)
- **Vercel**: Free tier sufficient
- **Total**: ~$14/month

### Production Plan (Medium Traffic)
- **Render**: $25/month (PostgreSQL) + $25/month (API) + $10/month (Redis)
- **Vercel**: Free tier or $20/month
- **Total**: ~$60-80/month

### Enterprise Plan (High Traffic)
- **AWS RDS**: $50-200/month
- **AWS ElastiCache**: $30-100/month
- **AWS Elastic Beanstalk**: $50-150/month
- **Cloudflare**: $20/month
- **Total**: ~$150-470/month
