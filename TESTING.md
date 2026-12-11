# Testing before production

Do these in order. Use a development database, not the production one.

## 1. Automated API check (about 1 minute)
Start the backend (`mvn spring-boot:run`) with the three seeded accounts, then:
```
node scripts/api-smoke-test.mjs
```
Set `SMOKE_PASSWORD` if your seed password is not `Admin@123`. It prints PASS/FAIL per check and exits 1 on any failure.
It covers: login rules, roles (manager / site manager), a site manager seeing only his own projects and workers,
attendance rules, tasks only to the project's site manager, photo upload rules, a report sent twice stored once,
notifications, the assistant not leaking another site's data, password change, login lock after 10 wrong tries.
Every FAIL line shows the HTTP status and the response body. Send me those lines.

## 2. Manual checks in the browser
Manager (desktop):
- Create a project, assign Site Manager 1. Edit it. Change the site manager to Site Manager 2 and back.
- Add a task (the dropdown must offer only that project's site manager).
- Team page: add a site manager, disable him, enable him again. The Role list must offer Site Manager only.
- Download the PDF of a project that has photos, attendance and a report with a problem text.
Site manager (use a private window so both logins stay open):
- Only his projects show. Open a project of the other site by typing its URL: must say not found.
- Workers page: add workers. The other site manager must not see them.
- Attendance: mark, save, change one worker and save again, pick yesterday's date.
- Daily report with 3 photos. Tap Submit twice quickly: one report only. Switch the phone to airplane mode before
  submitting: an error shows and the form keeps what was typed.
- The manager window gets the bell notification within about 10 seconds.

## 3. Phone
- `npm run dev -- --host`, open `http://<your-pc-ip>:5173` on a phone on the same Wi-Fi (allow port 5173 in the firewall).
  Backend must be reachable too: the dev server proxies `/api` to `localhost:8080`, so this works unchanged.
- Check: no sideways scrolling on any page, bottom tab bar, inputs do not zoom the page, camera opens from the photo button,
  the assistant opens full screen.

## 4. Failure cases
- Stop the backend: pages show an error message, not a blank screen.
- Wrong password 10 times: the account is locked for 15 minutes (restart the backend to clear it).
- Delete `token` in browser storage: the next click goes to the login page.

## 5. Speed
`npm run build && npm run preview`, then Lighthouse in an Incognito window on `http://localhost:4173`.
Do not measure `npm run dev`, it is not a production build.

## 6. Before you switch to the real URL
- [ ] `SEED_PASSWORD` is strong, each person changed his password once
- [ ] `JWT_SECRET` is 40+ random characters, not the development one
- [ ] `CORS_ORIGINS` is exactly the Netlify URL (no trailing slash)
- [ ] `SEED_DEMO=false` after the first start, `REGISTRATION_OPEN=false`, `DEMO_BILLING=false`
- [ ] `/api/health` answers, Swagger is off (`/swagger-ui/index.html` must not open)
- [ ] A database backup was taken and a restore was tried once
- [ ] HTTPS everywhere (Netlify and Railway do this by default)

## Not covered yet
Unit/integration tests in Java (JUnit with an in-memory database), WhatsApp/SMS alerts that send by themselves,
a "forgot password" flow (a manager can add a new account, but nobody can reset a password).
