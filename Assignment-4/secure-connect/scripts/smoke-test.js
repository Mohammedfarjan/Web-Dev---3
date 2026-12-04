// End-to-end check of the REST API. Start the server first (npm start), then run: npm run smoke
// Needs Node 18+ (built-in fetch). Set BASE_URL to test a deployed server.
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const ADMIN_KEY = process.env.ADMIN_SIGNUP_KEY || 'lab4-admin-key';
const tag = Date.now().toString(36);

let passed = 0, failed = 0;
async function call(label, method, path, body, token, expectStatus) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  const ok = res.status === expectStatus;
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ->  HTTP ${res.status} (expected ${expectStatus})`);
  if (!ok) console.log('      ', JSON.stringify(data));
  return data;
}

(async () => {
  console.log(`Testing ${BASE}\n`);
  const u = { username: `user_${tag}`, email: `user_${tag}@mail.com`, password: 'secret123' };
  const a = { username: `admin_${tag}`, email: `admin_${tag}@mail.com`, password: 'secret123', adminKey: ADMIN_KEY };

  console.log('--- Fig 1: signup and login ---');
  await call('Signup user', 'POST', '/api/auth/signup', u, null, 201);
  await call('Signup duplicate email', 'POST', '/api/auth/signup', u, null, 409);
  await call('Signup weak password', 'POST', '/api/auth/signup', { ...u, username: 'x_' + tag, email: 'x@x.com', password: '1' }, null, 400);
  await call('Signup admin (with key)', 'POST', '/api/auth/signup', a, null, 201);
  await call('Login wrong password', 'POST', '/api/auth/login', { email: u.email, password: 'wrong' }, null, 401);
  const userLogin = await call('Login user', 'POST', '/api/auth/login', { email: u.email, password: u.password }, null, 200);
  const adminLogin = await call('Login admin', 'POST', '/api/auth/login', { email: a.email, password: a.password }, null, 200);
  const T = userLogin.token, AT = adminLogin.token;

  console.log('\n--- Fig 2: notes API (blocked without token, works with JWT) ---');
  await call('GET notes without token', 'GET', '/api/notes', null, null, 401);
  await call('GET notes with fake token', 'GET', '/api/notes', null, 'abc.def.ghi', 401);
  const created = await call('Create note', 'POST', '/api/notes', { title: 'First', content: 'Hello JWT' }, T, 201);
  const id = created.note && created.note.id;
  await call('Create note (invalid)', 'POST', '/api/notes', { title: '', content: 'x' }, T, 400);
  await call('List notes', 'GET', '/api/notes', null, T, 200);
  await call('Get one note', 'GET', `/api/notes/${id}`, null, T, 200);
  await call('Update note', 'PUT', `/api/notes/${id}`, { content: 'Updated' }, T, 200);

  console.log('\n--- RBAC ---');
  await call('User -> admin route (forbidden)', 'GET', '/api/admin/users', null, T, 403);
  await call('Admin -> admin route', 'GET', '/api/admin/users', null, AT, 200);
  await call('Admin -> event activity log', 'GET', '/api/admin/activity', null, AT, 200);

  console.log('\n--- cleanup and logout ---');
  await call('Delete note', 'DELETE', `/api/notes/${id}`, null, T, 200);
  await call('Get deleted note', 'GET', `/api/notes/${id}`, null, T, 404);
  await call('Logout (revoke token)', 'POST', '/api/auth/logout', null, T, 200);
  await call('Use revoked token', 'GET', '/api/notes', null, T, 401);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('Could not reach the server. Is it running?', e.message); process.exit(1); });
