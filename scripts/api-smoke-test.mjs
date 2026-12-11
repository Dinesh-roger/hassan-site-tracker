// End-to-end API checks against a RUNNING backend. Needs Node 18+, no packages.
//   node scripts/api-smoke-test.mjs
// Env: API_URL (default http://localhost:8080/api), SMOKE_PASSWORD (default Admin@123, the seeded accounts' password)
// Run it against a development database. It creates data tagged SMOKE-... and removes what it can.

const API = process.env.API_URL || 'http://localhost:8080/api';
const PASSWORD = process.env.SMOKE_PASSWORD || 'Admin@123';
const ACCOUNTS = { manager: 'manager@hassanbrothers.com', site1: 'site1@hassanbrothers.com', site2: 'site2@hassanbrothers.com' };
const tag = `SMOKE-${Date.now()}`;
const today = new Date().toLocaleDateString('en-CA');
const inDays = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA');

let passed = 0, failed = 0;
function check(name, ok, detail = '') {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `   <- ${detail}`}`);
}

async function req(token, method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  return { status: res.status, data };
}
const login = (email, password = PASSWORD) => req(null, 'POST', '/auth/login', { email, password });
const msg = (r) => `HTTP ${r.status} ${JSON.stringify(r.data)?.slice(0, 120)}`;

async function main() {
  const health = await req(null, 'GET', '/health');
  check('backend is up (GET /health)', health.status === 200 && health.data?.status === 'ok', msg(health));
  if (health.status !== 200) return;

  // ---- logins
  const t = {}, id = {};
  for (const [k, email] of Object.entries(ACCOUNTS)) {
    const r = await login(email);
    check(`login as ${k}`, r.status === 200 && !!r.data?.token, msg(r));
    if (r.status !== 200) { console.log('\nCannot continue: set SMOKE_PASSWORD to the seed password.'); return; }
    t[k] = r.data.token; id[k] = r.data.user.id;
  }
  check('wrong password is rejected', (await login(ACCOUNTS.manager, 'definitely-wrong')).status === 401);
  check('no token => 401', (await req(null, 'GET', '/projects')).status === 401);
  check('garbage token => 401', (await req('abc.def.ghi', 'GET', '/projects')).status === 401);

  // ---- projects: manager creates, site manager sees only his own
  const mk = (name, siteId) => req(t.manager, 'POST', '/projects', {
    name, customerName: 'Smoke Customer', description: '', priority: 'HIGH', stage: 'DESIGN',
    startDate: today, dueDate: inDays(10), budget: 1000, siteManagerId: siteId });
  const p1 = await mk(`${tag} P1`, id.site1);
  const p2 = await mk(`${tag} OTHER-SITE`, id.site2);
  check('manager creates a project for site 1', p1.status === 200 && !!p1.data?.id, msg(p1));
  check('manager creates a project for site 2', p2.status === 200 && !!p2.data?.id, msg(p2));
  if (!p1.data?.id || !p2.data?.id) return;
  const P1 = p1.data.id, P2 = p2.data.id;

  check('site 1 can open his project', (await req(t.site1, 'GET', `/projects/${P1}`)).status === 200);
  check("site 2 cannot open site 1's project (404)", (await req(t.site2, 'GET', `/projects/${P1}`)).status === 404);
  const l1 = await req(t.site1, 'GET', '/projects');
  check('site 1 list has P1 and not the other site\'s project',
    l1.data?.some((p) => p.id === P1) && !l1.data?.some((p) => p.id === P2));
  check('site manager cannot create a project (403)', (await req(t.site1, 'POST', '/projects', { name: 'x', priority: 'LOW' })).status === 403);
  check('site manager cannot delete a project (403)', (await req(t.site1, 'DELETE', `/projects/${P1}`)).status === 403);
  check('site manager cannot change status (403)', (await req(t.site1, 'PATCH', `/projects/${P1}/status`, { status: 'COMPLETED' })).status === 403);

  // ---- users: manager may add site managers only; password rules; change password
  const email = `smoke-${Date.now()}@example.com`;
  const mkUser = (role, password = 'Smoke#12345') => req(t.manager, 'POST', '/users', { name: `${tag} user`, email: `${role}-${email}`, password, role });
  const newUser = await mkUser('SITE_MANAGER');
  check('manager adds a site manager', newUser.status === 200, msg(newUser));
  check('manager cannot add an ADMIN (403)', (await mkUser('ADMIN')).status === 403);
  check('manager cannot add a MANAGER (403)', (await mkUser('MANAGER')).status === 403);
  check('password shorter than 8 is rejected (400)', (await mkUser('SITE_MANAGER', 'short')).status === 400);
  check('site manager cannot list users (403)', (await req(t.site1, 'GET', '/users')).status === 403);
  if (newUser.status === 200) {
    const nu = `SITE_MANAGER-${email}`;
    const nl = await login(nu, 'Smoke#12345');
    check('new site manager can log in', nl.status === 200, msg(nl));
    check('change password with wrong current password (400)', (await req(nl.data?.token, 'POST', '/auth/change-password', { currentPassword: 'nope', newPassword: 'Another#12345' })).status === 400);
    check('change password works', (await req(nl.data?.token, 'POST', '/auth/change-password', { currentPassword: 'Smoke#12345', newPassword: 'Another#12345' })).status === 200);
    check('login with the new password', (await login(nu, 'Another#12345')).status === 200);
    check('old password no longer works', (await login(nu, 'Smoke#12345')).status === 401);
    await req(t.manager, 'PATCH', `/users/${newUser.data.id}/active?value=false`);
  }

  // ---- workers belong to one site manager
  const w1 = await req(t.site1, 'POST', '/workers', { name: `${tag} W1`, trade: 'Welder', dailyWage: 700 });
  const w2 = await req(t.site2, 'POST', '/workers', { name: `${tag} W2`, trade: 'Fitter', dailyWage: 650 });
  check('site 1 adds a worker', w1.status === 200, msg(w1));
  check('site 2 adds a worker', w2.status === 200, msg(w2));
  check('manager cannot add a worker (403)', (await req(t.manager, 'POST', '/workers', { name: 'x', trade: 'x', dailyWage: 1 })).status === 403);
  const wl1 = await req(t.site1, 'GET', '/workers');
  check("site 1 sees only his own workers", wl1.data?.some((w) => w.id === w1.data?.id) && !wl1.data?.some((w) => w.id === w2.data?.id));
  const wlm = await req(t.manager, 'GET', '/workers');
  check('manager sees workers of both sites', wlm.data?.some((w) => w.id === w1.data?.id) && wlm.data?.some((w) => w.id === w2.data?.id));

  // ---- attendance
  const att = await req(t.site1, 'PUT', `/projects/${P1}/attendance`, { date: today, entries: [{ workerId: w1.data.id, status: 'PRESENT' }] });
  check('site 1 marks attendance', att.status === 200, msg(att));
  const day = await req(t.site1, 'GET', `/projects/${P1}/attendance?date=${today}`);
  check('attendance list shows PRESENT and only site 1 workers',
    day.data?.some((r) => r.workerId === w1.data.id && r.status === 'PRESENT') && !day.data?.some((r) => r.workerId === w2.data.id));
  check("cannot mark another site's worker (400)", (await req(t.site1, 'PUT', `/projects/${P1}/attendance`, { date: today, entries: [{ workerId: w2.data.id, status: 'PRESENT' }] })).status === 400);
  check('future date is rejected (400)', (await req(t.site1, 'PUT', `/projects/${P1}/attendance`, { date: inDays(3), entries: [{ workerId: w1.data.id, status: 'PRESENT' }] })).status === 400);
  check('manager cannot mark attendance (403)', (await req(t.manager, 'PUT', `/projects/${P1}/attendance`, { date: today, entries: [{ workerId: w1.data.id, status: 'PRESENT' }] })).status === 403);
  await req(t.site1, 'PUT', `/projects/${P1}/attendance`, { date: today, entries: [{ workerId: w1.data.id, status: 'HALF_DAY' }] });
  const sum = await req(t.manager, 'GET', `/projects/${P1}/attendance/summary`);
  const row = sum.data?.find((r) => r.workerId === w1.data.id);
  check('re-marking updates instead of duplicating (1 half day, 0 present, wage 350)', row && row.half === 1 && row.present === 0 && row.wage === 350, JSON.stringify(row));

  // ---- tasks: only to the project's own site manager
  check("task for the other site's manager is rejected (400)", (await req(t.manager, 'POST', `/projects/${P1}/tasks`, { title: 'bad', assigneeId: id.site2 })).status === 400);
  const task = await req(t.manager, 'POST', `/projects/${P1}/tasks`, { title: `${tag} task` });
  check('task defaults to the project site manager', task.status === 200 && task.data?.assigneeId === id.site1, msg(task));
  check("site 2 cannot touch site 1's task (404)", (await req(t.site2, 'PATCH', `/tasks/${task.data?.id}/status`, { status: 'DONE' })).status === 404);
  check('site 1 completes the task', (await req(t.site1, 'PATCH', `/tasks/${task.data?.id}/status`, { status: 'DONE' })).status === 200);

  // ---- photo + report, double submit
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const fd = new FormData();
  fd.append('files', new Blob([png], { type: 'image/png' }), 'a.png');
  const up = await fetch(`${API}/projects/${P1}/photos`, { method: 'POST', headers: { Authorization: `Bearer ${t.site1}` }, body: fd });
  const names = await up.json().catch(() => null);
  check('photo upload', up.status === 200 && Array.isArray(names) && names.length === 1, `HTTP ${up.status}`);
  const bad = new FormData();
  bad.append('files', new Blob(['not an image'], { type: 'text/plain' }), 'a.txt');
  check('non-image upload is rejected (400)', (await fetch(`${API}/projects/${P1}/photos`, { method: 'POST', headers: { Authorization: `Bearer ${t.site1}` }, body: bad })).status === 400);
  if (names?.[0]) {
    check('photo can be fetched with a token', (await fetch(`${API}/files/${names[0]}`, { headers: { Authorization: `Bearer ${t.site1}` } })).status === 200);
    check('photo needs a token (401)', (await fetch(`${API}/files/${names[0]}`)).status === 401);
  }
  const report = { workDone: `${tag} welded frames`, progressPercent: 40, workersPresent: 1, materialsUsed: 'rods', issues: 'power cut for 1 hour', stage: 'FABRICATION', photos: names || [], clientKey: tag };
  const r1 = await req(t.site1, 'POST', `/projects/${P1}/reports`, report);
  const r2 = await req(t.site1, 'POST', `/projects/${P1}/reports`, report);
  check('daily report accepted', r1.status === 200, msg(r1));
  check('same report sent twice returns the same record', r1.data?.id && r1.data?.id === r2.data?.id, `${r1.data?.id} vs ${r2.data?.id}`);
  const rl = await req(t.manager, 'GET', `/projects/${P1}/reports`);
  check('only one report stored, with its photo', rl.data?.length === 1 && rl.data[0].photos?.length === (names?.length || 0), JSON.stringify(rl.data)?.slice(0, 150));
  check('manager cannot submit a report (403)', (await req(t.manager, 'POST', `/projects/${P1}/reports`, report)).status === 403);
  check("site 2 cannot report on site 1's project (404)", (await req(t.site2, 'POST', `/projects/${P1}/reports`, { ...report, clientKey: tag + 'x' })).status === 404);
  check('progress 101% is rejected (400)', (await req(t.site1, 'POST', `/projects/${P1}/reports`, { ...report, progressPercent: 101, clientKey: tag + 'y' })).status === 400);
  const proj = await req(t.manager, 'GET', `/projects/${P1}`);
  check('project now shows 40%, in progress, fabrication, reported today',
    proj.data?.progress === 40 && proj.data?.status === 'IN_PROGRESS' && proj.data?.stage === 'FABRICATION' && proj.data?.lastReportDate === today, JSON.stringify(proj.data)?.slice(0, 200));

  // ---- notifications, dashboard
  const n = await req(t.manager, 'GET', '/notifications');
  check('manager got an issue notification', n.data?.items?.some((x) => /Issue reported/.test(x.message) && x.message.includes(tag)), msg(n));
  const n2 = await req(t.site1, 'GET', '/notifications');
  check('site 1 got "new project assigned" notification', n2.data?.items?.some((x) => /assigned to you/.test(x.message) && x.message.includes(tag)));
  const dash = await req(t.site1, 'GET', '/dashboard');
  check("dashboard of site 1 does not include the other site's project", dash.status === 200 && !JSON.stringify(dash.data).includes('OTHER-SITE'));

  // ---- assistant
  const bot = await req(t.site1, 'POST', '/assistant/chat', { message: 'What are the delivery dates?', history: [] });
  check('assistant answers', bot.status === 200 && typeof bot.data?.answer === 'string' && bot.data.answer.length > 0, msg(bot));
  check("assistant never leaks the other site's project to site 1", !String(bot.data?.answer).includes('OTHER-SITE'));
  check('assistant rejects an empty question (400)', (await req(t.site1, 'POST', '/assistant/chat', { message: '' })).status === 400);

  // ---- login throttle (a made-up email, so real accounts are not locked)
  const ghost = `ghost-${Date.now()}@example.com`;
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await login(ghost, 'wrong-password')).status;
  check('11th wrong login is throttled (429)', last === 429, `last status ${last}`);

  // ---- cleanup
  check('manager deletes project 1', (await req(t.manager, 'DELETE', `/projects/${P1}`)).status === 200);
  check('manager deletes project 2', (await req(t.manager, 'DELETE', `/projects/${P2}`)).status === 200);
  for (const w of [w1, w2]) if (w.data?.id) await req(t.manager, 'PATCH', `/workers/${w.data.id}/active?value=false`);
}

try {
  await main();
} catch (e) {
  failed++;
  console.log(`\nCould not reach the backend at ${API}\n${e.cause?.code || e.message}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
