const { verifyToken } = require('../middleware/auth');
const { bus } = require('../events/appEvents');

const DEFAULT_ROOM = 'general';
const MAX_LEN = 500;

const reply = (ack, payload) => typeof ack === 'function' && ack(payload);

module.exports = function registerChat(io, db) {
  // ---- Authentication: the client must send its JWT in the handshake ----
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = verifyToken(token);
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  const online = new Map(); // userId -> { username, sockets:Set }

  const broadcastOnline = () => {
    io.emit('users:online', [...online.entries()].map(([id, u]) => ({ id, username: u.username })));
  };

  io.on('connection', (socket) => {
    const { id: userId, username, role } = socket.user;

    // personal room lets us deliver private messages to every tab of the same user
    socket.join(`user:${userId}`);
    if (!online.has(userId)) online.set(userId, { username, sockets: new Set() });
    online.get(userId).sockets.add(socket.id);

    console.log(`[socket] ${username} connected (${socket.id})`);
    bus.emit('chat:connect', socket.user);
    broadcastOnline();

    // ---- join a room and receive the last 20 messages ----
    socket.on('chat:join', async (room, ack) => {
      try {
        room = String(room || DEFAULT_ROOM).slice(0, 30);
        socket.join(room);
        const history = await db.find('messages', { room }, { desc: true, limit: 20 });
        socket.emit('chat:history', { room, messages: history.reverse() });
        socket.to(room).emit('chat:system', { room, text: `${username} joined ${room}` });
        console.log(`[socket] ${username} joined room "${room}"`);
        reply(ack, { ok: true, room });
      } catch (err) {
        console.error(err);
        reply(ack, { ok: false, error: 'Could not join room' });
      }
    });

    socket.on('chat:leave', (room) => {
      room = String(room || '');
      if (room === DEFAULT_ROOM || !socket.rooms.has(room)) return;
      socket.leave(room);
      socket.to(room).emit('chat:system', { room, text: `${username} left ${room}` });
    });

    // ---- room message ----
    socket.on('chat:message', async (data, ack) => {
      try {
        const { room = DEFAULT_ROOM, text } = data || {};
        if (typeof text !== 'string' || !text.trim() || text.length > MAX_LEN) {
          return reply(ack, { ok: false, error: `Message must be 1-${MAX_LEN} characters` });
        }
        if (!socket.rooms.has(room)) return reply(ack, { ok: false, error: 'Join the room first' });
        const msg = await db.insert('messages', { room, userId, username, text: text.trim() });
        io.to(room).emit('chat:message', msg);
        bus.emit('chat:message', msg);
        console.log(`[chat:${room}] ${username}: ${msg.text}`);
        reply(ack, { ok: true });
      } catch (err) {
        console.error(err);
        reply(ack, { ok: false, error: 'Message could not be sent' });
      }
    });

    // ---- typing indicator ----
    socket.on('chat:typing', (data) => {
      const { room = DEFAULT_ROOM, typing = true } = data || {};
      if (socket.rooms.has(room)) socket.to(room).emit('chat:typing', { room, username, typing: !!typing });
    });

    // ---- private message to another online user (by username) ----
    socket.on('chat:private', (data, ack) => {
      const { to, text } = data || {};
      const target = [...online.entries()].find(([, u]) => u.username === to);
      if (!target || typeof text !== 'string' || !text.trim()) {
        return reply(ack, { ok: false, error: 'User offline or message empty' });
      }
      const payload = { from: username, to, text: text.trim().slice(0, MAX_LEN), time: new Date().toISOString() };
      io.to(`user:${target[0]}`).emit('chat:private', payload);
      if (target[0] !== userId) socket.emit('chat:private', payload);
      console.log(`[private] ${username} -> ${to}: ${payload.text}`);
      reply(ack, { ok: true });
    });

    // ---- admin-only event (RBAC over sockets) ----
    socket.on('admin:announce', (text, ack) => {
      if (role !== 'admin') return reply(ack, { ok: false, error: 'Admins only' });
      io.emit('chat:system', { room: 'all', text: `ANNOUNCEMENT from ${username}: ${String(text).slice(0, MAX_LEN)}` });
      reply(ack, { ok: true });
    });

    socket.on('disconnect', () => {
      const entry = online.get(userId);
      if (entry) {
        entry.sockets.delete(socket.id);
        if (entry.sockets.size === 0) online.delete(userId);
      }
      console.log(`[socket] ${username} disconnected`);
      bus.emit('chat:disconnect', socket.user);
      broadcastOnline();
    });
  });
};
