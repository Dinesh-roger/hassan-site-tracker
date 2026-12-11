# Deployment guide

Frontend: Netlify (static). Backend + MySQL: Railway. Check current prices on both sites before you start;
free tiers change often.

## 0. Database options (checked Dec 2026, prices change)
| Option | Cost | Notes |
|---|---|---|
| Railway MySQL (same project as the backend) | Hobby plan, usage based | Simplest. Private network, one dashboard. |
| TiDB Cloud Starter | Free (no card): 5 GiB storage and 50M request units per month per instance | MySQL-compatible, not MySQL. Scales to zero, so the first query after idle is slower. Untested with this app: create the database `hassan_tracker` by hand, connect on port 4000 with TLS (`sslMode=VERIFY_IDENTITY`), and the username has a prefix, copy it exactly from the console. |
| Aiven free MySQL | Retired | Not available for new accounts. |

## 1. Push to GitHub
```
cd hassan-tracker
git init
git add .
git commit -m "Site tracker"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## 2. Railway: database + backend
1. New Project > Database > MySQL. Keep the default name `MySQL`.
2. In the same project: New > GitHub Repo > pick the repo.
3. Backend service > Settings > Root Directory = `backend` (Railway finds the Dockerfile).
4. Backend service > Variables:

| Variable | Value |
|---|---|
| DB_URL | `jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata` |
| DB_USER | `${{MySQL.MYSQLUSER}}` |
| DB_PASSWORD | `${{MySQL.MYSQLPASSWORD}}` |
| JWT_SECRET | 40+ random characters (generate one, never reuse) |
| CORS_ORIGINS | your Netlify URL, no trailing slash (fill in after step 3) |
| SEED_DEMO | `true` for the first start only |
| SEED_PASSWORD | a strong password, min 8 characters |
| REGISTRATION_OPEN | `false` |
| DEMO_BILLING | `false` (default in prod). With `true`, an admin can switch plans without paying. |
| ANTHROPIC_API_KEY | optional. Without it the assistant answers from built-in rules. With it, the AI model answers from the same role-scoped project data. |
| AI_MODEL | optional, default `claude-haiku-5-5`. Check the current model names in the Anthropic docs before relying on it. |
| APP_TIMEZONE | optional, default `Asia/Kolkata` (servers run in UTC; "today" must follow the factory clock) |

5. Settings > Networking > Generate Domain (target port 8080).
6. Open `https://<domain>/api/health`. You should see `{"status":"ok"}`.
7. After the first successful start set `SEED_DEMO=false`.
   Accounts created: manager@, site1@, site2@ hassanbrothers.com, all with SEED_PASSWORD.
   Each person must use "Change password" in the sidebar.

## 3. Netlify: frontend
1. Add new site > Import from GitHub > same repo.
2. Base directory `frontend`. (Build command and publish dir come from netlify.toml.)
3. Environment variable: `VITE_API_URL` = `https://<railway-domain>/api`
4. Deploy. Copy the Netlify URL into `CORS_ORIGINS` on Railway and redeploy the backend.

## 4. Check
Sign in as the manager, create a project, assign site1, sign in as site1 in a private window,
submit a report with a photo, download the PDF.

## Notes
- Photos are stored in MySQL (no disk needed). Watch the database volume size.
- Tables are created by Hibernate (`ddl-auto=update`). Add Flyway migrations before changing the schema in production.
- Take regular backups: `mysqldump` from Railway's connection details.
- Free Railway services sleep when idle; the first request after a sleep is slow.
- Deleting a project leaves its photos in `stored_files` (small cleanup job still to do).
