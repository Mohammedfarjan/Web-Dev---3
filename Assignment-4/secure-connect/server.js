const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const cfg = require('./src/config/env'); // must be first: loads .env
const { createStore } = require('./src/config/db');
const { securityHeaders, requestLogger, notFound, errorHandler } = require('./src/middleware/common');
const registerChat = require('./src/sockets/chat');

async function main() {
  const db = createStore(cfg);
  await db.connect();
  console.log(`Database  : ${db.name}`);

  const app = express();
  app.use(securityHeaders);
  app.use(requestLogger);
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime(), database: db.name }));
  app.use('/api/auth', require('./src/routes/auth')(db));
  app.use('/api/notes', require('./src/routes/notes')(db));
  app.use('/api/admin', require('./src/routes/admin')(db));

  app.use(express.static(path.join(__dirname, 'public'))); // demo client
  app.use('/api', notFound);
  app.use(errorHandler);

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: cfg.clientOrigin } });
  registerChat(io, db);

  server.listen(cfg.port, () => {
    console.log(`Server    : http://localhost:${cfg.port}`);
    console.log('Socket.IO : ready');
  });

  const shutdown = () => {
    console.log('\nShutting down...');
    io.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
