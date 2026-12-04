# Secure Connect and Communication Platform (Lab 4, Web Dev III, Unit 4)

A backend built only with **Node.js, Express, jsonwebtoken, bcrypt, dotenv, Socket.IO and MongoDB**
(no boilerplate or starter kit). It provides signup/login, JWT-protected routes, role-based access control,
a secure Notes CRUD API, real-time chat and event-driven features using `EventEmitter`.

## 1. Run it locally (about 3 minutes)

Requirements: **Node.js 18 or newer** (check with `node -v`).

```bash
cd secure-connect
npm install
cp .env.example .env        # Windows (cmd): copy .env.example .env
npm start
```

Open **http://localhost:3000** in the browser. The demo page lets you sign up, log in, manage notes and chat.
Open the page in **two different browsers** (or one normal + one incognito window), log in as two users and chat.

Edit `.env` and set a real `JWT_SECRET` (see the comment inside the file).

### Database choice
* `MONGO_URI` empty -> data is stored in `data/db.json` (no installation needed, fine for the lab PC).
* `MONGO_URI` set -> MongoDB is used (local `mongodb://127.0.0.1:27017` or MongoDB Atlas).

### Quick API test
With the server running, in a second terminal: `npm run smoke` (runs 21 checks and prints PASS/FAIL lines;
use this output for **Fig 1 and Fig 2** screenshots).

## 2. Project structure

```
server.js                   entry point: Express + HTTP server + Socket.IO
src/config/env.js           dotenv loading and validation
src/config/db.js            MongoDB store and JSON-file store (same interface)
src/middleware/auth.js      JWT verify, authenticate, authorize(role) (RBAC), token revocation
src/middleware/common.js    security headers, request logger, 404 and error handler
src/routes/auth.js          signup, login, me, logout
src/routes/notes.js         protected Notes CRUD
src/routes/admin.js         admin-only routes
src/events/appEvents.js     EventEmitter bus and listeners (activity log, login lockout)
src/sockets/chat.js         Socket.IO chat (JWT-authenticated)
src/utils/validate.js       input validation
public/index.html           demo client
scripts/smoke-test.js       automated API test
```

## 3. API reference

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | public | body: `username, email, password, adminKey?` |
| POST | `/api/auth/login` | public | returns a JWT |
| GET | `/api/auth/me` | token | current user |
| POST | `/api/auth/logout` | token | revokes the token |
| POST | `/api/notes` | token | create note `{title, content}` |
| GET | `/api/notes` | token | list **my** notes |
| GET | `/api/notes/:id` | token (owner/admin) | one note |
| PUT | `/api/notes/:id` | token (owner/admin) | update |
| DELETE | `/api/notes/:id` | token (owner/admin) | delete |
| GET | `/api/admin/users` | **admin** | list users (no password hashes) |
| DELETE | `/api/admin/users/:id` | **admin** | delete user |
| GET | `/api/admin/notes` | **admin** | all notes |
| GET | `/api/admin/activity` | **admin** | events captured by EventEmitter |
| GET | `/api/health` | public | health check |

Send the token as `Authorization: Bearer <token>`.

### curl examples
```bash
curl -X POST localhost:3000/api/auth/signup -H "Content-Type: application/json" \
  -d '{"username":"farjan","email":"farjan@mail.com","password":"secret123"}'

curl -X POST localhost:3000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"farjan@mail.com","password":"secret123"}'

curl localhost:3000/api/notes                                   # 401 - no token
curl localhost:3000/api/notes -H "Authorization: Bearer <TOKEN>" # 200
```
To create an admin, add `"adminKey": "<ADMIN_SIGNUP_KEY from .env>"` in the signup body.

## 4. Socket.IO events

Connect with `io({ auth: { token } })`. A missing or invalid token is rejected.

| Client emits | Server emits | Purpose |
|---|---|---|
| `chat:join` (room) | `chat:history`, `chat:system` | join a room, get last 20 messages |
| `chat:message` `{room,text}` | `chat:message` | message to a room (saved in DB) |
| `chat:typing` `{room,typing}` | `chat:typing` | typing indicator |
| `chat:private` `{to,text}` | `chat:private` | private message |
| `admin:announce` (text) | `chat:system` | admin only (RBAC on sockets) |
| (automatic) | `users:online` | online user list |

## 5. Security features
* Passwords hashed with **bcrypt** (salted, `BCRYPT_ROUNDS`), never stored or returned in plain text.
* **JWT** with expiry and unique `jti`; logout revokes the token.
* Secrets only in `.env` (**dotenv**); `.env` is git-ignored.
* **RBAC** via `authorize('admin')` on routes and on a socket event.
* Ownership checks on notes, input validation and size limits, generic login error messages,
  constant-time style password check for unknown emails, and temporary lockout after 5 failed logins.

## 6. Event-driven features (EventEmitter)
Routes emit events (`user:signup`, `user:login`, `user:login_failed`, `note:created`, `chat:message`, ...).
Listeners in `src/events/appEvents.js` write an activity log (printed in the console, visible to admins) and
trigger a `security:alert` plus a 15-minute lock after 5 failed logins.

## 7. Deploy online (Render + MongoDB Atlas, both free)

1. **MongoDB Atlas:** create a free cluster -> *Database Access*: add a user with password ->
   *Network Access*: allow `0.0.0.0/0` -> *Connect -> Drivers*: copy the connection string
   (`mongodb+srv://user:pass@cluster.mongodb.net`). Replace `<password>` with your password.
2. **GitHub:** create a repository and push this folder (`.env` and `node_modules` are ignored automatically).
   ```bash
   git init && git add . && git commit -m "Lab 4" 
   git branch -M main && git remote add origin <your-repo-url> && git push -u origin main
   ```
3. **Render:** *New -> Web Service* -> connect the repo, then set
   * Runtime: **Node**, Build command: `npm install`, Start command: `npm start`
   * Environment variables: `JWT_SECRET` (long random text), `MONGO_URI` (Atlas string),
     `MONGO_DB_NAME`, `ADMIN_SIGNUP_KEY`, `JWT_EXPIRES_IN=1h` (do not set `PORT`; Render sets it).
4. Open the `https://<name>.onrender.com` URL. Socket.IO (WebSockets) works on Render without extra setup.
   The free plan sleeps after inactivity, so the first request can take ~50 seconds.

Do not use the JSON-file database on Render: its disk is reset on every deploy. Use Atlas there.
Railway, Cyclic-style hosts or a VPS (`npm start` behind a reverse proxy) work the same way.

## 8. Screenshots to take for the submission
1. Terminal after `npm start` showing "Server / Socket.IO: ready".
2. **Fig 1:** `npm run smoke` output (signup/login lines) or Postman signup + login responses.
3. **Fig 2:** Postman: `GET /api/notes` without token (401) and with token (200); or the smoke-test output.
4. **Fig 3:** server console showing `[socket]`, `[chat:general]` and `[event]` lines while two browsers chat,
   plus the browser chat window.
