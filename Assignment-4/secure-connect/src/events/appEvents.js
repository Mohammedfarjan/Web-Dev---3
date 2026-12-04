// Event-driven features built on Node's EventEmitter.
// Routes and sockets only *emit* events; the listeners below react to them.
// This keeps routes small and makes new features (logging, alerts) easy to plug in.
const { EventEmitter } = require('events');

const bus = new EventEmitter();

const ACTIVITY_LIMIT = 100;
const activity = []; // recent activity kept in memory (visible to admins)
const failedLogins = new Map(); // email -> { count, lockedUntil }

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

const stamp = () => new Date().toISOString();

function record(type, detail) {
  activity.push({ time: stamp(), type, detail });
  if (activity.length > ACTIVITY_LIMIT) activity.shift();
  console.log(`[event] ${type} ${JSON.stringify(detail)}`);
}

// ---- listeners ----
bus.on('user:signup', (u) => record('user:signup', { username: u.username, role: u.role }));

bus.on('user:login', (u) => {
  failedLogins.delete(u.email);
  record('user:login', { username: u.username });
});

bus.on('user:logout', (u) => record('user:logout', { username: u.username }));

bus.on('user:login_failed', ({ email }) => {
  const entry = failedLogins.get(email) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILED) {
    entry.lockedUntil = Date.now() + LOCK_MS;
    entry.count = 0;
    bus.emit('security:alert', { email, reason: `${MAX_FAILED} failed logins - account locked for 15 minutes` });
  }
  failedLogins.set(email, entry);
  record('user:login_failed', { email });
});

bus.on('security:alert', (a) => record('security:alert', a));
bus.on('note:created', (n) => record('note:created', { id: n.id, owner: n.ownerId }));
bus.on('note:updated', (n) => record('note:updated', { id: n.id, owner: n.ownerId }));
bus.on('note:deleted', (n) => record('note:deleted', { id: n.id, owner: n.ownerId }));
bus.on('chat:message', (m) => record('chat:message', { room: m.room, from: m.username }));
bus.on('chat:connect', (u) => record('chat:connect', { username: u.username }));
bus.on('chat:disconnect', (u) => record('chat:disconnect', { username: u.username }));

function lockRemainingMs(email) {
  const e = failedLogins.get(email);
  return e && e.lockedUntil > Date.now() ? e.lockedUntil - Date.now() : 0;
}

module.exports = { bus, activity, lockRemainingMs };
