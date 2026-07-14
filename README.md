# Realtime Chat (Local, No External Backend)

A working MVP of a browser-based chat app. Two or more people on the same
machine or local network can sign in with just a username and exchange
text messages instantly, with conversations persisted to disk.

No Firebase, no cloud database, no external services — everything runs
as two local processes: an Express + Socket.io API server and a Vite
dev server for the React frontend.

---

## Quick start

You'll need **Node.js 22.5+** (the backend uses Node's built-in `node:sqlite`
module, which requires a recent Node 22).

```bash
# 1. Install and run the backend
cd server
npm install
npm run dev          # starts on http://localhost:4000

# 2. In a second terminal, install and run the frontend
cd client
npm install
npm run dev          # starts on http://localhost:5173
```

### Or: one command, two named windows

After running `npm install` in both `server/` and `client/` once, you can
start both at the same time with:

```bash
./run.sh
```

This opens two separate windows/panes named **back** and **front** —
using `tmux` if it's installed (works on macOS, Linux, and over SSH),
falling back to native Terminal/gnome-terminal/xterm windows, and
finally to two background jobs with `[back]`/`[front]`-prefixed logs in
one terminal if no terminal multiplexer is available at all.

- With tmux: switch windows with `Ctrl+b` then `n`/`p`, detach with `Ctrl+b d`, stop everything with `tmux kill-session -t chat-app`.
- Without tmux: `Ctrl+C` in the run.sh terminal stops both.

Open `http://localhost:5173` in two different browser windows (or one
normal + one incognito window, so localStorage doesn't collide), sign in
as two different usernames, and start a conversation between them from
the "New conversation" button.

Messages persist in `server/data/chat.db` — close and reopen the browser
and your conversations are still there.

---

## Architecture decisions

### Why this stack, and what was compared

| Layer | Choice | Why | Rejected alternatives |
|---|---|---|---|
| Realtime transport | **WebSockets via Socket.io** | Full duplex, instant delivery, automatic reconnection, built-in "rooms" (used per-conversation) | **Polling**: wastes requests, adds latency. **Long polling**: half-measure, more complex than just using WS. **SSE**: server→client only, chat needs both directions. |
| Server runtime | **Node.js + Express** | Mature ecosystem, simplest mental model for an MVP, first-class Socket.io support | **Bun / Deno**: faster in places, but no concrete benefit at this scale and less battle-tested tooling |
| Database | **SQLite** (via Node's built-in `node:sqlite`) | Zero external services, real SQL (joins, indexes, transactions), file-based persistence that survives restarts | **LowDB / flat JSON**: no real concurrency safety, no indexing, breaks under simultaneous writes. **MongoDB/Postgres/etc.**: explicitly excluded by the "no external backend" constraint. |
| Realtime architecture | **Client–server**, not peer-to-peer | One server is simpler to reason about, persists history centrally, and matches how the UI (unread counts, search, multi-device) already needs a source of truth | **WebRTC/P2P**: still needs a signaling server to exchange connection info, and solves none of the persistence/search requirements — added complexity for no benefit here |
| Auth | **Username-only** (no password) | Explicit product decision for this MVP — fastest to use, no credential storage/hashing surface to get wrong in v1 | Username + hashed password — deferred; see Future Scalability below |

### A note on `node:sqlite` vs `better-sqlite3`

`better-sqlite3` is the more commonly recommended package for embedded
SQLite in Node, but it's a native addon that must be compiled per platform.
Node 22+ ships an experimental built-in SQLite driver (`node:sqlite`) with
a very similar synchronous, prepared-statement API and **zero native
dependencies to install or rebuild** — which removes an entire class of
"works on my machine" install failures for an MVP meant to just run.
If you outgrow SQLite, the migration target is Postgres either way, so
this choice doesn't cost you anything later (see Future Scalability).

You'll see an `ExperimentalWarning: SQLite is an experimental feature`
log line on server start — this is expected and harmless; it's Node
telling you the API surface could still change in a future Node version.

---

## Project structure

```
server/
  src/
    config/        # environment constants (port, db path, CORS origin)
    db/             # SQLite connection + schema (CREATE TABLE, indexes)
    models/         # typed query functions per table (User, Conversation, Message)
    services/       # business logic (validation, "find or create", permission checks)
    controllers/    # HTTP request handlers — thin, call services, format JSON
    routes/         # Express route definitions, map URL + method -> controller
    middleware/      # requireAuth (reads x-user-id header), centralized error handler
    sockets/         # Socket.io event handlers (presence, messages, typing, read receipts)
    index.ts         # wires it all together: Express app, Socket.io server, HTTP listen
  data/              # chat.db lives here (gitignored, created on first run)

client/
  src/
    api/             # fetch wrapper, attaches x-user-id header to every request
    hooks/           # useChatSocket (the one Socket.io connection), useNotifications
    context/         # AuthContext (current user), SettingsContext (theme, notifications)
    components/      # Sidebar, ChatWindow, MessageBubble, Composer, TypingIndicator,
                      # NewConversationModal, SettingsPanel, SearchOverlay
    pages/           # LoginPage, ChatPage (orchestrates everything once logged in)
    types/           # shared TypeScript interfaces mirroring backend response shapes
    utils/           # time formatting helpers
```

**Why this split:** every folder maps to one responsibility, so a future
feature (say, group chats) touches a predictable, small set of files —
a new model method, a new service function, a new socket event, a new
component — rather than one giant file.

---

## Database schema

```
users
  id            TEXT PRIMARY KEY
  username      TEXT UNIQUE NOT NULL
  created_at    TEXT
  last_seen_at  TEXT

conversations
  id          TEXT PRIMARY KEY
  is_group    INTEGER   -- 0 today; group chat support later flips this to 1
  title       TEXT      -- null for 1:1 conversations
  created_at  TEXT

conversation_members      -- join table: who belongs to which conversation
  conversation_id  TEXT REFERENCES conversations(id)
  user_id          TEXT REFERENCES users(id)
  joined_at        TEXT
  PRIMARY KEY (conversation_id, user_id)

messages
  id              TEXT PRIMARY KEY
  conversation_id TEXT REFERENCES conversations(id)
  sender_id       TEXT REFERENCES users(id)
  body            TEXT
  created_at      TEXT
  status          TEXT  -- 'sent' | 'delivered' | 'read'

-- Indexes:
idx_messages_conversation_time  ON messages(conversation_id, created_at)
idx_members_user                ON conversation_members(user_id)
idx_messages_body               ON messages(body)   -- supports search
```

**Why `conversation_members` instead of `messages(from, to)`:** a
conversation has its own id and a list of members, so adding a third
(fourth, fifth...) member later for group chats is just inserting more
rows into `conversation_members` — the `messages` table never changes.

---

## REST API

All `/api/chat/*` routes require an `x-user-id` header (set after login).

| Method | Path | Body / Query | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | `{ username }` | Logs in, creating the user if new |
| GET | `/api/chat/conversations` | — | Sidebar list: peer info, last message, unread count |
| POST | `/api/chat/conversations` | `{ username }` | Starts (or resumes) a 1:1 conversation |
| GET | `/api/chat/conversations/:id/messages` | — | Full message history for a conversation |
| POST | `/api/chat/conversations/:id/messages` | `{ body }` | Sends a message over REST (the socket path is primary; this exists for non-socket clients) |
| GET | `/api/chat/search?q=` | — | Full-text-ish substring search across the user's messages |
| GET | `/api/chat/users` | — | Lists other users, for the "new conversation" picker |

## Socket.io events

```
Client -> Server
  joinConversation   { conversationId }
  leaveConversation   { conversationId }
  sendMessage          { conversationId, body }
  typingStart           { conversationId }
  typingStop            { conversationId }
  messageRead           { conversationId }

Server -> Client
  presenceUpdate        { userId, status: 'online' | 'offline' }
  newMessage             Message
  userTyping             { conversationId, userId, isTyping }
  messagesRead           { conversationId, readerId }
  errorEvent             { error: string }
```

Rooms (`conversation:<id>`) scope `newMessage`/`userTyping`/`messagesRead`
broadcasts to only the people in that conversation — this is also exactly
the mechanism that makes group chats free later: joining a room works
the same whether 2 or 50 people are in it.

---

## Security measures implemented

- **Helmet**: sets safe default HTTP headers.
- **CORS**: restricted to the configured frontend origin only.
- **Rate limiting**: 120 requests/minute/IP on the whole API.
- **Input validation**: username pattern check, message length cap, empty-message rejection.
- **SQL injection prevention**: every query uses parameterized prepared statements (`?` placeholders) — no string-concatenated SQL anywhere.
- **XSS prevention**: React escapes all rendered text by default; the app never uses `dangerouslySetInnerHTML`.
- **Authorization**: every conversation/message operation checks the requester is actually a member of that conversation before reading or writing.

What's **not** implemented (intentionally, for this MVP): password hashing
and JWTs, since v1 auth is username-only by product decision. See below
for the upgrade path.

---

## Performance notes

- **Database indexes** on `(conversation_id, created_at)` and `(user_id)` match the two query patterns the app actually runs (messages-in-a-conversation, conversations-for-a-user), so lookups stay fast as data grows.
- **WAL mode** (`journal_mode = WAL`) lets reads and writes happen concurrently instead of blocking each other.
- **Socket rooms** mean broadcasts only reach sockets that joined that conversation, not every connected client.
- **Debounced search** (250ms) avoids firing a request per keystroke.
- **Message grouping** in the UI is computed client-side from already-fetched data, not a separate query.

---

## Future scalability

The current structure was chosen so each of these is an additive change,
not a rewrite:

- **Group chats / channels**: `conversation_members` already supports >2 members; `is_group` flag already exists on `conversations`.
- **Images / files / voice**: add a `media_url` + `media_type` column to `messages`, add an upload endpoint, store files on disk (or S3 later) — the chat/socket plumbing doesn't change.
- **Reactions / replies / threads / mentions**: each is a new small table referencing `messages.id`, following the same model/service/controller pattern already in place.
- **Real password auth / JWT**: `AuthService.login` and the `requireAuth` middleware are the *only* two places that know how a "session" is identified — swapping username-only for hashed-password + JWT touches those two files, not controllers or the frontend's API calls (which already just attach an id-bearing header/token).
- **Postgres**: the `db/` and `models/` folders are the only places that know SQL is SQLite-flavored; the rest of the app talks to models, not to SQL.
- **Redis + horizontal scaling**: once there's more than one server process, Socket.io's Redis adapter lets `io.to(room).emit()` work across processes with one extra package — application code doesn't change.
- **Docker / Kubernetes**: both `server/` and `client/` are already separate deployable units with their own `package.json`; containerizing each is a Dockerfile per folder.

---

## Development phases (as built)

1. **Project setup** — folder structure, TypeScript configs, Tailwind design tokens.
2. **Database + models** — schema, indexes, User/Conversation/Message query layers (verified with a standalone smoke test before building anything on top).
3. **Services + REST API** — AuthService, ChatService, controllers, routes, error handling middleware (verified live with curl against a running server).
4. **Realtime layer** — Socket.io event handlers for presence, messaging, typing, read receipts (verified live with a multi-client socket integration test).
5. **Frontend foundation** — API client, auth/settings context, socket hook, notification hook.
6. **UI** — login page, sidebar, chat window with message grouping, composer, typing indicator, new-conversation modal, settings panel, search overlay.
7. **Build verification** — type-check and production build both run clean; backend and built frontend both verified serving correctly together.

---

## Known limitations of this MVP

- Auth is username-only; anyone who knows a username can "be" that user. Fine for a trusted local network, not for the open internet.
- No images/files/voice/groups yet — see Future Scalability for how each gets added.
- `node:sqlite` is an experimental Node API; stable but may change interface in a future Node major version.
- Light theme is wired into Settings as a preference toggle but not yet visually designed — dark mode is the complete v1 experience.
