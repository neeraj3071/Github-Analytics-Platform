# Project Verification Checklist

Use this checklist to verify that the GitHub Analytics Platform is properly set up and all features are working.

## ✅ Initial Setup

- [ ] Node.js >= 18.0.0 installed
- [ ] pnpm >= 8.0.0 installed
- [ ] Docker Desktop installed and running
- [ ] GitHub Personal Access Token obtained
- [ ] Repository cloned
- [ ] Dependencies installed (`pnpm install`)

## ✅ Environment Configuration

- [ ] `.env` file created from `.env.example`
- [ ] `GITHUB_TOKEN` set in `.env`
- [ ] `DATABASE_URL` correctly configured
- [ ] `REDIS_URL` configured (optional)
- [ ] `PORT` set (default: 4000)
- [ ] `VITE_API_URL` set for frontend

## ✅ Infrastructure

- [ ] Docker containers started (`docker compose up -d`)
- [ ] PostgreSQL container running (`docker ps | grep postgres`)
- [ ] Redis container running (`docker ps | grep redis`)
- [ ] Containers healthy (green status in Docker Desktop)
- [ ] Database initialized (`pnpm db:push`)
- [ ] Prisma client generated (`pnpm --filter api prisma generate`)

## ✅ Backend API

- [ ] API starts without errors (`pnpm --filter api dev`)
- [ ] Server listening on port 4000
- [ ] Health check responds: `http://localhost:4000/health`
- [ ] GraphQL endpoint accessible: `http://localhost:4000/graphql`
- [ ] GraphQL playground loads (dev mode)
- [ ] No connection errors in logs
- [ ] Database connection successful
- [ ] Redis connection successful (if configured)

## ✅ Frontend Application

- [ ] Web app starts without errors (`pnpm --filter web dev`)
- [ ] App accessible at `http://localhost:5173`
- [ ] Home page loads correctly
- [ ] No console errors in browser
- [ ] Material-UI styles load properly
- [ ] Navigation works

## ✅ Core Functionality

### Repository Sync
- [ ] Can enter owner/name on home page
- [ ] Sync button enabled when fields filled
- [ ] Sync starts without errors
- [ ] Sync job ID returned
- [ ] Progress updates visible
- [ ] Commits stored in database
- [ ] Repository appears in "Recently Synced"

### Repository Overview
- [ ] Can navigate to synced repository
- [ ] Repository metadata displays
- [ ] Summary statistics show
- [ ] Top contributors list appears
- [ ] Navigation buttons work

### Commits View
- [ ] Commits list loads
- [ ] Date range filter works
- [ ] Author filter works
- [ ] Pagination works (Load More button)
- [ ] Commit details display correctly
- [ ] Export CSV works
- [ ] Export XLSX works
- [ ] Downloaded files contain correct data

### Contributors View
- [ ] Contributors list loads
- [ ] Bar chart displays
- [ ] Statistics accurate
- [ ] Date range filter works
- [ ] Export CSV works
- [ ] Export XLSX works

### Language Evolution
- [ ] Language snapshots display
- [ ] Line chart renders
- [ ] Interval toggle works (Weekly/Monthly)
- [ ] Export works

### Refactorings View
- [ ] Refactorings page loads
- [ ] Source comparison shows
- [ ] Filters work
- [ ] Pie chart displays
- [ ] Table shows data
- [ ] Export works

## ✅ GraphQL API Testing

### Queries
- [ ] `repository` query works
- [ ] `repositories` query works
- [ ] `commits` query with pagination works
- [ ] `contributors` query works
- [ ] `languageEvolution` query works
- [ ] `refactorings` query works
- [ ] `repoSummary` query works
- [ ] `syncJob` query works

### Mutations
- [ ] `syncRepository` mutation works
- [ ] `importRefactorings` mutation works
- [ ] `deleteRepositoryData` mutation works

### Features
- [ ] Date range filtering works
- [ ] Cursor pagination works
- [ ] Query depth limit enforced
- [ ] Query complexity limit enforced
- [ ] DataLoader prevents N+1 queries

## ✅ Export Functionality

### Endpoints
- [ ] `/export/commits` returns CSV
- [ ] `/export/commits` returns XLSX
- [ ] `/export/contributors` returns CSV
- [ ] `/export/contributors` returns XLSX
- [ ] `/export/refactorings` returns CSV
- [ ] `/export/refactorings` returns XLSX
- [ ] `/export/language-snapshots` returns CSV
- [ ] `/export/language-snapshots` returns XLSX

### Format Quality
- [ ] CSV files open correctly
- [ ] XLSX files open in Excel/LibreOffice
- [ ] Headers are bold in XLSX
- [ ] Columns auto-sized in XLSX
- [ ] Header row frozen in XLSX
- [ ] Data correctly formatted

## ✅ Error Handling

- [ ] Invalid repository shows error
- [ ] Network errors handled gracefully
- [ ] Rate limit errors handled
- [ ] Database errors logged
- [ ] GraphQL errors show useful messages
- [ ] Form validation works

## ✅ Performance

- [ ] API responses < 500ms (cached queries)
- [ ] Page loads < 2s
- [ ] No memory leaks
- [ ] Charts render smoothly
- [ ] Large datasets paginated
- [ ] DataLoader batching works

## ✅ Code Quality

- [ ] `pnpm lint` passes without errors
- [ ] `pnpm format:check` passes
- [ ] `pnpm test` passes all tests
- [ ] TypeScript compiles without errors
- [ ] No unused dependencies
- [ ] No security vulnerabilities (`pnpm audit`)

## ✅ Documentation

- [ ] README.md complete and accurate
- [ ] API.md has all endpoints documented
- [ ] DEPLOYMENT.md has deployment instructions
- [ ] CONTRIBUTING.md has contribution guidelines
- [ ] Code comments present where needed
- [ ] All example queries work

## ✅ Development Experience

- [ ] Hot reload works for backend
- [ ] Hot reload works for frontend
- [ ] TypeScript errors show in IDE
- [ ] Console logs structured and useful
- [ ] Error messages helpful
- [ ] Debugging possible

## ✅ Production Readiness

- [ ] Environment variables documented
- [ ] Database migrations work
- [ ] Build succeeds (`pnpm build`)
- [ ] Production build works locally
- [ ] Docker Compose production config
- [ ] Deployment guides accurate

## ✅ Optional Features

- [ ] Redis caching working (if enabled)
- [ ] Prisma Studio accessible (`pnpm db:studio`)
- [ ] Rate limiting working
- [ ] Background jobs complete successfully
- [ ] Language snapshots created

## 🐛 Known Issues

Document any issues found:

```
Issue: [Description]
Steps to reproduce:
1. 
2. 
3. 
Expected: [What should happen]
Actual: [What actually happens]
```

## 📝 Notes

Add any additional observations or notes:

---

## Final Verification

Once all items are checked:

1. [ ] All critical features working
2. [ ] No blocking issues
3. [ ] Documentation accurate
4. [ ] Ready for use/deployment

**Verified by**: ________________  
**Date**: ________________  
**Version**: 1.0.0

---

## Troubleshooting Quick Links

- Database issues: See README.md "Troubleshooting" section
- API errors: Check `docker compose logs api`
- Build errors: Clear node_modules and reinstall
- Port conflicts: Change PORT in .env

## Support

If you encounter issues not resolved by troubleshooting:

1. Check existing GitHub issues
2. Review documentation thoroughly
3. Open a new issue with details from this checklist
