# TaskMaster — System Architecture

> **Scope note:** This project is **backend-only**. There is no frontend/UI being built or planned. Everything below describes the server-side system (API, database, business logic). We will test the API using tools like Postman/Thunder Client, not a browser UI.

This document explains *how* TaskMaster is structured internally, *why* it's structured that way, and *how a request travels through the system* from the moment it hits the server to the moment a response goes back. Read this after `context.md` (which covers *what* we're building and *what decisions* we made) — this doc covers *how the pieces fit together*.

---

## 1. The Big Picture

At the highest level, TaskMaster is a single Node.js process exposing a REST API, backed by a MongoDB database:

```
                     ┌─────────────────────┐
                     │   API Client        │
                     │ (Postman/curl/etc.) │
                     └──────────┬───────────┘
                                │  HTTPS/HTTP JSON requests
                                ▼
                     ┌─────────────────────┐
                     │   Express.js App    │
                     │  (Node.js runtime)  │
                     │                     │
                     │  Middleware chain   │
                     │  Routes             │
                     │  Controllers        │
                     │  Services           │
                     │  Models (Mongoose)  │
                     └──────────┬───────────┘
                                │  Mongoose driver (TCP)
                                ▼
                     ┌─────────────────────┐
                     │   MongoDB Atlas     │
                     │   (cloud cluster)   │
                     └─────────────────────┘
```

There is no server-rendered HTML, no templating engine, no static frontend assets. Every response is JSON. Every request is authenticated via a token, not a browser session/cookie-based login page.

---

## 2. Layered Architecture — Why Layers?

We chose: **routes → controllers → services → models**, plus cross-cutting `middleware`, `config`, and `utils`.

The core idea is **separation of concerns**: each layer has exactly one job, and doesn't know about the internal details of the others. This matters because:

- It makes code **testable** — you can test business logic (services) without spinning up an HTTP server.
- It makes code **easier to change** — swapping MongoDB for another DB later would only touch the `models` layer, not controllers or routes.
- It avoids the single biggest beginner pitfall: cramming DB queries, validation, business rules, and response formatting all into one giant route handler function.

Here's what each layer is responsible for — and explicitly, what it is *not* responsible for:

### 2.1 Routes (`src/routes/`)
- **Job:** Declare "this HTTP method + this URL path maps to this controller function," and attach any route-specific middleware (auth guard, validation schema).
- **Not responsible for:** any logic. A route file should read almost like a table of contents.

Example shape (illustrative, not literal code you'll type yet):
```
router.post('/register', validate(registerSchema), authController.register)
router.get('/me', authenticate, userController.getProfile)
```

### 2.2 Controllers (`src/controllers/`)
- **Job:** Translate HTTP ↔ business logic. Read data out of `req` (params, query, body, the authenticated user attached by middleware), call the appropriate service function, and translate the service's return value (or thrown error) into an HTTP response (status code + JSON body).
- **Not responsible for:** talking to the database directly, or containing business rules like "a task can only be reassigned by the team owner." That belongs in services.

### 2.3 Services (`src/services/`)
- **Job:** The actual business logic. E.g., "to register a user: check the email isn't taken, hash the password, create the user record, generate a token." Services call Models to read/write data, and enforce business rules that don't belong at the HTTP layer.
- **Not responsible for:** knowing anything about `req`/`res`/HTTP status codes. A service function should be callable from anywhere (a controller, a script, a test) — this is what makes it framework-agnostic and unit-testable.

### 2.4 Models (`src/models/`)
- **Job:** Define the shape of data (Mongoose schemas), DB-level validation (e.g., "email is required and must be unique"), and any data-level hooks (e.g., "hash the password automatically before saving").
- **Not responsible for:** business rules that span multiple entities (e.g., "only team owners can delete a team" belongs in a service, not the model).

### 2.5 Middleware (`src/middleware/`)
Cross-cutting concerns that apply *across* many routes:
- `authenticate` — verifies the JWT on incoming requests, attaches the current user to `req.user`.
- `authorize` (team-membership checks) — verifies the current user has permission to act on a given team/task.
- `validate` — validates request bodies against a schema before the controller ever runs.
- `errorHandler` — a single centralized place that catches every error thrown anywhere in the app and turns it into a consistent JSON error response.
- `notFound` — catches requests to routes that don't exist (404).

### 2.6 Config (`src/config/`)
Environment variable loading, database connection setup, and any constants (JWT expiry time, etc.) — the "knobs" of the app, centralized instead of scattered.

### 2.7 Utils (`src/utils/`)
Small reusable helpers with no business meaning of their own: a custom `AppError` class, an `asyncHandler` wrapper (so we don't repeat try/catch in every controller), JWT sign/verify helpers.

---

## 3. Folder Structure

```
TaskMaster/
├── docs/
│   ├── ProblemStatement.md
│   ├── context.md
│   └── architecture.md          ← this file
├── src/
│   ├── config/
│   │   ├── db.ts                 # Mongoose connection setup
│   │   └── env.ts                # loads & validates environment variables
│   ├── models/
│   │   ├── user.model.ts
│   │   ├── team.model.ts
│   │   ├── task.model.ts
│   │   ├── comment.model.ts
│   │   └── attachment.model.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── team.routes.ts
│   │   ├── task.routes.ts
│   │   ├── comment.routes.ts
│   │   ├── attachment.routes.ts
│   │   └── index.ts              # mounts all route modules onto the app
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── user.controller.ts
│   │   ├── team.controller.ts
│   │   ├── task.controller.ts
│   │   ├── comment.controller.ts
│   │   └── attachment.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── team.service.ts
│   │   ├── task.service.ts
│   │   ├── comment.service.ts
│   │   └── attachment.service.ts
│   ├── middleware/
│   │   ├── authenticate.ts
│   │   ├── authorize.ts
│   │   ├── validate.ts
│   │   ├── errorHandler.ts
│   │   └── notFound.ts
│   ├── utils/
│   │   ├── AppError.ts
│   │   ├── asyncHandler.ts
│   │   └── jwt.ts
│   ├── types/                    # shared TypeScript types/interfaces
│   ├── app.ts                    # Express app: middleware wiring + route mounting (no server.listen here)
│   └── server.ts                 # entry point: connects DB, then starts HTTP server
├── .env                           # secrets (never committed)
├── .env.example                   # documents required env vars, safe to commit
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

**Why separate `app.ts` from `server.ts`?** `app.ts` builds and configures the Express application object but doesn't start listening on a port. `server.ts` imports that app, connects to the database, and *then* starts the server. This split makes the app importable/testable (e.g., for future automated tests with Supertest) without needing a real running server or live port.

---

## 4. Data Model & Relationships

Five core entities, all living in MongoDB as separate collections, linked by ObjectId references (similar in spirit to foreign keys in SQL, but enforced at the application/schema level rather than by the DB engine):

```
┌────────────┐        owns         ┌────────────┐
│    User    │ ───────────────────▶│    Team    │
│            │                     │            │
│ name       │◀───────────┐        │ name       │
│ email      │  member of │        │ description│
│ password   │        (N:M)        │ owner ──┐  │
└─────┬──────┘                     │ members │  │
      │                            └────┬────┘  │
      │ createdBy / assignee            │        │
      │ (1:N each)                      │ has many
      ▼                                 ▼
┌────────────┐                    ┌────────────┐
│    Task    │◀───────────────────│  (Team ref)│
│            │                            
│ title      │
│ description│
│ dueDate    │
│ status     │
│ team ──────┼──▶ Team
│ createdBy ─┼──▶ User
│ assignee ──┼──▶ User (nullable)
└─────┬──────┘
      │ has many                 has many
      ├──────────────┐      ┌──────────────┐
      ▼              │      ▼              │
┌────────────┐        │┌────────────┐       │
│  Comment   │        ││ Attachment │       │
│            │        ││            │       │
│ task ──────┼─▶Task  ││ task ──────┼─▶Task │
│ author ────┼─▶User  ││ uploadedBy─┼─▶User │
│ text       │        ││ fileName   │       │
│ createdAt  │        ││ fileUrl    │       │
└────────────┘        │└────────────┘       │
                       └──────────────────────┘
```

**Relationship summary:**
- A **User** can own multiple **Teams**, and be a member of multiple **Teams** (many-to-many via a `members` array on Team).
- A **Team** has many **Tasks**.
- A **Task** belongs to exactly one **Team**, has exactly one creator (**User**), and optionally one assignee (**User**) — a task can be unassigned.
- A **Task** has many **Comments** and many **Attachments**.
- **Comments** and **Attachments** each belong to exactly one **Task** and record which **User** created them.

This is a **1:N / N:M relational shape modeled in a document database**. We use references (ObjectIds) rather than embedding, because:
- Tasks, comments, and attachments can each grow unboundedly over a team's lifetime — embedding them inside the Team or Task document would hit MongoDB's 16MB document size limit eventually and make queries (like "find task by ID") inefficient.
- We frequently need to query these entities independently (e.g., "get all comments for task X", "search tasks by title across a team") — separate collections with references support this naturally via Mongoose's `.populate()`.

---

## 5. Authentication & Authorization Architecture

Two distinct concerns, often confused:
- **Authentication** = "who are you?" → handled via JWT.
- **Authorization** = "are you allowed to do this?" → handled via team-membership/ownership checks.

### 5.1 Authentication flow (JWT)

```
Register:
  Client → POST /api/auth/register {name, email, password}
         → Service: check email uniqueness
         → Service: hash password (bcrypt)
         → Model: save User document
         → Service: sign JWT {userId} with secret + expiry
         → Response: 201 { user (no password field), token }

Login:
  Client → POST /api/auth/login {email, password}
         → Service: find user by email
         → Service: bcrypt.compare(inputPassword, storedHash)
         → Service: sign JWT
         → Response: 200 { user, token }

Subsequent authenticated requests:
  Client → any protected route, header: Authorization: Bearer <token>
         → `authenticate` middleware: verify JWT signature & expiry
         → middleware: decode payload → fetch User from DB → attach to req.user
         → if invalid/expired/missing → 401 Unauthorized (request stops here)
         → otherwise → proceed to next middleware/controller
```

**Why JWT instead of server-side sessions?** JWTs are stateless — the server doesn't need to store session data anywhere (no session store/DB lookup just to check "is this session valid"). The token itself, once verified by signature, proves identity until it expires. This fits a pure API backend well, especially since there's no server-rendered login page needing cookie-based session tracking.

**Password hashing:** We use bcrypt, which is deliberately slow (computationally expensive) and includes a random salt per password automatically, making precomputed "rainbow table" attacks impractical and ensuring two users with the same password get different stored hashes.

**Logout, with stateless JWTs:** Since JWTs are self-verifying and the server holds no session state, "logout" is primarily a client-side action (discard the token). We'll discuss token expiry strategy and optional server-side token invalidation (e.g., a short-lived token + blocklist, or simply short expiry times) when we reach Phase 4.

### 5.2 Authorization flow (team membership / ownership)

Being authenticated only proves *who* you are — it doesn't mean you can touch *any* task in the system. Authorization middleware/service checks answer questions like://
- "Is this user a member of the team this task belongs to?" (required to view/comment)
- "Is this user the team owner, or the task's assignee, or the task creator?" (required for certain mutations, e.g. reassigning a task)

These checks happen **after** `authenticate` (we need to know who the user is first) and typically **before** the controller's core logic runs, often as a dedicated middleware for team-scoped routes, or as an explicit check inside the service layer when the rule is more nuanced (e.g., "only the creator or an assignee can mark a task complete").

---

## 6. Request Lifecycle (End-to-End Example)

Let's trace one concrete request — **"assign a task to a teammate"** — through every layer:

```
1. Client sends:
   PATCH /api/tasks/64f.../assign
   Headers: Authorization: Bearer <jwt>
   Body: { "assigneeId": "64a..." }

2. Express receives it, passes through global middleware:
   - express.json() → parses body
   - cors() → checks origin headers
   - (later) helmet(), rate limiter, request logger

3. Router matches PATCH /api/tasks/:taskId/assign
   → runs `authenticate` middleware:
       - extracts token from Authorization header
       - verifies signature + expiry using JWT secret
       - loads User from DB, attaches as req.user
       - if any step fails → 401, chain stops here

   → runs `validate` middleware:
       - checks body has a valid assigneeId (correct format)
       - if invalid → 400, chain stops here

   → runs task-specific authorization check:
       - loads the Task, finds its Team
       - confirms req.user is a member of that Team
       - confirms assigneeId is also a member of that Team
       - if either check fails → 403, chain stops here

4. Controller (task.controller.ts):
   - reads taskId from req.params, assigneeId from req.body
   - calls taskService.assignTask(taskId, assigneeId, req.user)

5. Service (task.service.ts):
   - business rule checks (e.g., can't assign to someone outside the team —
     already covered by middleware, but service may double check /
     encapsulate the rule so it's reusable outside HTTP too)
   - calls Task model to update the `assignee` field
   - (Phase 14, optional) would trigger a notification here

6. Model (task.model.ts / Mongoose):
   - executes the actual MongoDB update operation
   - returns the updated document

7. Response bubbles back up:
   Service → Controller → controller sends:
   200 OK { success: true, data: { ...updatedTask } }

8. If anything threw an error anywhere in steps 3–6 (e.g., task not found,
   DB connection issue), it's caught by asyncHandler and forwarded to the
   centralized `errorHandler` middleware, which formats a consistent error
   JSON response and picks the right status code.
```

This same pattern (`middleware chain → controller → service → model → response`) repeats for every single endpoint in the system — auth, tasks, teams, comments, attachments. Once you build it correctly for one resource, the rest are largely the same shape with different business rules.

---

## 7. REST API Surface (Planned Endpoints)

Resource-oriented, nested where a resource logically belongs to a parent (e.g., tasks belong to teams; comments belong to tasks). Exact paths may be refined slightly as we implement, but this is the target shape:

| Resource | Method | Path | Purpose |
|---|---|---|---|
| Auth | POST | `/api/auth/register` | Create account |
| Auth | POST | `/api/auth/login` | Log in, get token |
| Auth | POST | `/api/auth/logout` | Log out |
| User | GET | `/api/users/me` | View own profile |
| User | PATCH | `/api/users/me` | Update own profile |
| Team | POST | `/api/teams` | Create a team |
| Team | GET | `/api/teams` | List teams you belong to |
| Team | GET | `/api/teams/:teamId` | View team details |
| Team | POST | `/api/teams/:teamId/members` | Add/invite a member |
| Team | DELETE | `/api/teams/:teamId/members/:userId` | Remove a member |
| Task | POST | `/api/teams/:teamId/tasks` | Create task in a team |
| Task | GET | `/api/teams/:teamId/tasks` | List tasks (supports `?status=`, `?search=`, `?sortBy=`, `?order=`) |
| Task | GET | `/api/tasks/:taskId` | View a task |
| Task | PATCH | `/api/tasks/:taskId` | Update task (title/desc/dueDate/status/assignee) |
| Task | DELETE | `/api/tasks/:taskId` | Delete a task |
| Task | GET | `/api/users/me/tasks` | List tasks assigned to current user (across teams) |
| Comment | POST | `/api/tasks/:taskId/comments` | Add a comment |
| Comment | GET | `/api/tasks/:taskId/comments` | List comments on a task |
| Comment | DELETE | `/api/comments/:commentId` | Delete own comment |
| Attachment | POST | `/api/tasks/:taskId/attachments` | Upload an attachment |
| Attachment | GET | `/api/tasks/:taskId/attachments` | List attachments |
| Attachment | DELETE | `/api/attachments/:attachmentId` | Delete an attachment |

Notes on REST conventions we'll follow:
- Nouns, not verbs, in paths (`/tasks`, not `/getTasks`).
- HTTP methods carry meaning: GET (read, no side effects), POST (create), PATCH (partial update), DELETE (remove). We use PATCH rather than PUT since updates will typically be partial (e.g., just changing `status`).
- Plural resource names (`/teams`, `/tasks`).
- Status changes (e.g. marking complete) go through the same generic `PATCH /api/tasks/:taskId` rather than inventing one-off endpoints like `/complete` — keeps the API surface smaller and more predictable. (We may revisit this if a dedicated action endpoint proves clearer.)

---

## 8. Validation & Error Handling Architecture

- **Input validation** happens as early as possible — a `validate` middleware runs a schema check (library choice deferred to Phase 12) against `req.body`/`req.query`/`req.params` *before* any controller code executes. Invalid input never reaches business logic.
- **Business-rule errors** (e.g., "email already registered", "you are not a member of this team") are raised as a custom `AppError(message, statusCode)` from the service layer.
- **Every controller is wrapped** in an `asyncHandler` utility so that any thrown error (sync or async/Promise rejection) is automatically passed to `next(err)` instead of crashing the process or requiring repetitive try/catch blocks in every controller.
- **One centralized `errorHandler` middleware**, registered last in the middleware chain, catches everything and returns a consistent shape:
  ```json
  { "success": false, "message": "Human readable message", "errors": [ ... optional field-level details ... ] }
  ```
- **Unmatched routes** fall through to a `notFound` middleware returning a clean 404 instead of Express's default HTML error page.

This means individual controllers stay clean — they mostly just call a service and respond; they don't need defensive error-handling boilerplate scattered everywhere.

---

## 9. Security Considerations Baked Into the Architecture

- Passwords hashed with bcrypt, never stored or logged in plain text.
- JWT secret and DB credentials live only in `.env` (never committed to git — enforced via `.gitignore`).
- `helmet` middleware sets safe HTTP headers by default.
- `cors` configured explicitly rather than left wide open.
- Mongoose schema-level validation guards against malformed data reaching the DB.
- Authorization checks (team membership/ownership) enforced server-side on every mutating request — never trust the client to only send requests it's "supposed to."
- (Good practice to layer in later) rate limiting on auth endpoints to slow down brute-force login attempts.

---

## 10. How This Supports the Optional Extensions Later

Because business logic lives in the **service layer**, not scattered in controllers, adding the optional features later is additive rather than a rewrite:
- **Real-time notifications (Phase 14):** the task service already has a single choke point (e.g., `assignTask`, `updateTaskStatus`) where we can emit a WebSocket/SSE event after the DB write succeeds — no need to touch routes or controllers.
- **AI-generated descriptions (Phase 15):** a new small service (e.g., `ai.service.ts`) that the task controller optionally calls when creating a task with an "auto-generate" flag — plugs into the existing flow without restructuring it.

This is *why* we're investing in this layered structure now, even though it's more upfront setup than "just write everything in the route handler": it keeps the door open for these extensions without rework.

---

## 11. What Happens Next

With this architecture as the blueprint, implementation proceeds phase-by-phase per the roadmap in `context.md`, starting with **Phase 1: Project Initialization** (npm project setup, TypeScript config, the folder structure above, git, and environment variable scaffolding).
