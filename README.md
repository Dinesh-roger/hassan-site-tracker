# Hassan Project Tracker (Multi-tenant SaaS)

Project status tracking for manufacturing companies. First customer: **Hassan Brothers Manufacturing**.
Any other company can sign up and gets its own isolated workspace (multi-tenancy).

**Stack:** Java 17, Spring Boot 3, Spring Security + JWT, Spring Data JPA/Hibernate, MySQL, Swagger,
React 18 + TypeScript + Vite + Tailwind CSS.

## Features
- Company self-signup, 14-day free trial, BASIC / PRO plans with user and project limits
- Multi-tenancy: every table carries `company_id`; the id comes from the JWT, never from the client
- Roles: ADMIN (owner), MANAGER (creates projects, assigns a Site Manager), SITE_MANAGER (posts daily site reports; sees only assigned projects)
- Live notifications (8 s polling) and auto-refreshing screens
- Projects with status, priority, 6 production stages (Design > Material > Fabrication > Assembly > QC > Dispatch)
- Tasks with assignees; progress % auto-calculated; delayed projects flagged
- Timeline of status changes and progress notes
- Dashboard: totals, delayed, by-stage chart, upcoming deadlines, recent updates
- Team management, Subscription page (demo upgrade; plug Razorpay in `SubscriptionService.upgrade`)

- Assistant chat (built-in answers; AI model when ANTHROPIC_API_KEY is set), bottom tab bar on phones, evening reminder job for missing reports
- Each Site Manager owns his workers; attendance and worker lists show only that site's people. Managers assign tasks only to the project's site manager
- Site photos (camera upload, auto-shrunk), WhatsApp/SMS share buttons, PDF report export (browser), worker attendance with wage estimate

## Testing
See `TESTING.md`. Quick API check against a running backend: `node scripts/api-smoke-test.mjs`.

## Demo logins (password for all: `Admin@123`)
| Role | Email |
|---|---|
| Manager | manager@hassanbrothers.com |
| Site Manager 1 | site1@hassanbrothers.com |
| Site Manager 2 | site2@hassanbrothers.com |

## Run it (see the step-by-step in chat)
1. MySQL running, set password in `backend/src/main/resources/application.properties`
   (or env var `DB_PASSWORD`).
2. Backend: `cd backend && mvn spring-boot:run`  -> http://localhost:8080 (Swagger: /swagger-ui/index.html)
3. Frontend: `cd frontend && npm install && npm run dev` -> http://localhost:5173

## Structure
```
backend/src/main/java/com/hassan/tracker
  config/    SecurityConfig, DemoDataSeeder
  domain/    entities + enums
  repo/      Spring Data repositories
  security/  JwtService, JwtAuthFilter, CurrentUser
  service/   business logic (tenant checks, plan limits)
  web/       REST controllers + global error handler
frontend/src
  pages/ components/ api.ts auth.tsx types.ts
```

## Going to production
- Set `JWT_SECRET`, `DB_PASSWORD`, `CORS_ORIGINS`, and `app.seed-demo=false`
- `spring.jpa.hibernate.ddl-auto=validate` with Flyway migrations
- Frontend: `npm run build`, host `dist/` (Netlify/Vercel); backend on Railway/Render; MySQL on Aiven/Railway
