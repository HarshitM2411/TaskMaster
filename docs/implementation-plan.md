# TaskMaster — Phase-Wise Implementation Plan

This is our working checklist. Each phase lists: **Goal**, **Prerequisites**, **Steps** (in order), **Files/folders involved**, **Key concepts you'll learn**, **Definition of Done**, and **How we'll verify it manually**. We complete phases strictly in order — each one builds on the last.

Status legend: `Not started` / `In progress` / `Done`

---

## Phase 0 — Prerequisites
**Status:** In progress

**Goal:** Confirm the environment is ready before any project files exist.

**Steps:**
1. Verify Node.js and npm versions. *(Done — Node v22.13.0, npm 10.9.2)*
2. Create a MongoDB Atlas account, free M0 cluster, DB user, network access rule, and obtain the connection string. *(In progress)*

**Definition of Done:** You have a working Atlas connection string saved privately.

---

## Phase 1 — Project Initialization
**Status:** Done

**Deviation note:** Used `tsx` instead of `ts-node-dev` for the dev runner — `ts-node-dev`/`ts-node` isn't yet compatible with TypeScript 7's compiler API. `tsx` (esbuild-based type stripping) works cleanly. `npm run dev` → `tsx watch src/server.ts`. Installed versions: Express 5.2.1, Mongoose 9.9.4, TypeScript 7.0.2.

**Goal:** A running TypeScript Node.js project skeleton with the full folder structure, but no real logic yet.

**Steps:**
1. `npm init -y` → creates `package.json`.
2. Install runtime dependencies: `express`, `mongoose`, `dotenv`, `bcrypt`, `jsonwebtoken`, `cors`, `helmet`.
3. Install dev dependencies: `typescript`, `ts-node-dev` (or `nodemon` + `ts-node`), `@types/node`, `@types/express`, `@types/cors`, `@types/bcrypt`, `@types/jsonwebtoken`.
4. Initialize TypeScript config: `npx tsc --init`, then adjust key options (`rootDir`, `outDir`, `target`, `module`, `strict`, `esModuleInterop`).
5. Create the full folder skeleton under `src/` (empty files/folders for now): `config/`, `models/`, `routes/`, `controllers/`, `services/`, `middleware/`, `utils/`, `types/`.
6. Create `.env` (real secrets, private) and `.env.example` (documents required keys with placeholder values, safe to commit).
7. Create `.gitignore` (must include `node_modules`, `.env`, `dist`, etc.).
8. Add npm scripts to `package.json`: `dev` (run with ts-node-dev/nodemon + watch), `build` (tsc compile), `start` (run compiled JS).
9. `git init` (if not already a repo) and make an initial commit.

**Files/folders involved:** `package.json`, `tsconfig.json`, `.env`, `.env.example`, `.gitignore`, empty `src/` tree.

**Key concepts:** why `dependencies` vs `devDependencies` matters, what `tsconfig.json` options control, why secrets go in `.env` and never in git, why we separate `dev`/`build`/`start` scripts.

**Definition of Done:** `npm run dev` starts without errors (even with just a placeholder `console.log` in `src/server.ts`), folder structure matches `architecture.md` §3, git repo initialized with a first commit, `.env` is gitignored.

**Verify manually:** Run `npm run dev`, see console output with no errors. Run `git status` and confirm `.env` doesn't show as trackable.

---

## Phase 2 — Express App Bootstrap
**Status:** Done — verified: `/api/health` returns `{"status":"ok"}`, unmatched routes return custom 404 JSON, Helmet headers confirmed present.

**Goal:** A minimal Express server that responds to a health-check request. No database yet.

**Steps:**
1. In `src/app.ts`: create the Express app instance, wire global middleware (`express.json()`, `cors()`, `helmet()`), and mount a temporary `GET /api/health` route returning `{ status: "ok" }`.
2. Create `src/middleware/notFound.ts` — catches unmatched routes, returns 404 JSON.
3. Create `src/middleware/errorHandler.ts` — skeleton centralized error handler (returns `{ success: false, message }`), registered last.
4. In `src/server.ts`: import the app from `app.ts`, read `PORT` from env, call `app.listen(PORT, ...)`.
5. Wire `notFound` and `errorHandler` into `app.ts` in the correct order (after all routes, `notFound` before `errorHandler`).

**Files/folders involved:** `src/app.ts`, `src/server.ts`, `src/middleware/notFound.ts`, `src/middleware/errorHandler.ts`.

**Key concepts:** Express middleware order matters (top-to-bottom execution); why `app.ts`/`server.ts` are split (testability — app is importable without binding a port); what `express.json()` actually does (parses request body into `req.body`); the purpose of `helmet`/`cors` at a basic level.

**Definition of Done:** Server starts on a configurable port; hitting `/api/health` returns 200 with JSON; hitting an unknown route returns a clean 404 JSON (not Express's default HTML).

**Verify manually:** `curl http://localhost:<port>/api/health` and `curl http://localhost:<port>/api/nonexistent` — check status codes and JSON bodies (or use Postman).

---

## Phase 3 — MongoDB Connection
**Status:** Done — verified: console shows "MongoDB connected successfully" followed by "Server is running on port 5000".

**Goal:** The app connects to MongoDB Atlas on startup, before accepting requests.

**Steps:**
1. `src/config/env.ts` — centralize reading/validating required env vars (`PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`), fail fast with a clear error if any are missing.
2. `src/config/db.ts` — export an async `connectDB()` function using Mongoose's `mongoose.connect(...)`, with connection success/error logging.
3. In `src/server.ts` — call `connectDB()` first; only call `app.listen(...)` once the DB connection succeeds (or handle failure by exiting the process with a clear log).

**Files/folders involved:** `src/config/env.ts`, `src/config/db.ts`, `src/server.ts`.

**Key concepts:** why we validate env vars at startup instead of failing deep inside random code later; why DB connection happens before the server starts accepting traffic; basic Mongoose connection lifecycle/events.

**Definition of Done:** On `npm run dev`, console shows a successful MongoDB connection log before "server listening" log. Deliberately breaking the connection string produces a clear error and the server does not silently start broken.

**Verify manually:** Check Atlas dashboard for an active connection, and check console logs locally.

---

## Phase 4 — User Model & Core Auth (Register / Login / Profile / Logout)
**Status:** Done (combined with Phase 5 in one implementation pass) — verified: register (201, no password leaked), login (200), login with wrong password (401), profile without token (401), profile with valid token (200). Fixed a Mongoose 9.x issue along the way — see `revision.md` §7.

**Goal:** Users can register, log in, view/update their profile, and log out. Passwords are hashed; JWTs are issued.

**Steps:**
1. `src/utils/AppError.ts` — a small custom error class carrying an HTTP status code.
2. `src/utils/asyncHandler.ts` — wraps async controller functions so thrown errors reach `next()` automatically.
3. `src/models/user.model.ts` — Mongoose schema: `name`, `email` (unique, required), `password` (required, hashed), timestamps. Add a `pre('save')` hook to hash the password with bcrypt when it's new/changed. Add an instance method `comparePassword(candidate)`.
4. `src/utils/jwt.ts` — `signToken(payload)` and `verifyToken(token)` helpers using `jsonwebtoken` and the env-configured secret/expiry.
5. `src/services/auth.service.ts` — `register({name, email, password})` (check email uniqueness, create user, sign token) and `login({email, password})` (find user, compare password, sign token). Throw `AppError` on failure (e.g. duplicate email, wrong credentials) with correct status codes (400/401).
6. `src/controllers/auth.controller.ts` — thin wrappers calling the service, sending `201`/`200` with `{ user, token }` (never return the password field — exclude it in the schema's `toJSON` or explicitly).
7. `src/routes/auth.routes.ts` — `POST /register`, `POST /login`, `POST /logout` (logout can simply be a documented client-side action returning a success message, given stateless JWTs — discuss token expiry strategy here).
8. `src/services/user.service.ts` + `src/controllers/user.controller.ts` + `src/routes/user.routes.ts` — `GET /me` (profile) and `PATCH /me` (update name, etc. — not email/password here; keep simple for now).
9. Mount `auth.routes.ts` at `/api/auth` and `user.routes.ts` at `/api/users` in `src/routes/index.ts`, mounted into `app.ts`.

**Files/folders involved:** `src/models/user.model.ts`, `src/utils/*`, `src/services/auth.service.ts`, `src/services/user.service.ts`, `src/controllers/auth.controller.ts`, `src/controllers/user.controller.ts`, `src/routes/auth.routes.ts`, `src/routes/user.routes.ts`, `src/routes/index.ts`.

**Key concepts:** bcrypt salt+hash and why it's slow by design; Mongoose schema hooks; never returning password hashes in API responses; what a JWT payload should (and shouldn't) contain; stateless auth trade-offs (why "logout" is mostly client-side here).

**Definition of Done:** Can register a new user (get back a token), log in with correct credentials (get a token), get a 401 on wrong password, get a 400 on duplicate email registration.

**Verify manually:** Postman requests — register, then login, inspect the token and response shape. Confirm the password field never appears in any response.

---

## Phase 5 — Auth Middleware (Protecting Routes)
**Status:** Done (built together with Phase 4, since profile routes are meaningless without knowing "who is me" — see note above)

**Goal:** Certain routes require a valid JWT; the current user is available as `req.user` inside any protected handler.

**Steps:**
1. `src/types/express.d.ts` — augment Express's `Request` type to include an optional `user` field (TypeScript module augmentation).
2. `src/middleware/authenticate.ts` — reads `Authorization: Bearer <token>` header, verifies it via `verifyToken`, loads the corresponding `User` from the DB, attaches to `req.user`; calls `next(new AppError('Unauthorized', 401))` on any failure (missing header, invalid/expired token, user no longer exists).
3. Apply `authenticate` to `GET /api/users/me` and `PATCH /api/users/me` (profile routes should require login).

**Files/folders involved:** `src/types/express.d.ts`, `src/middleware/authenticate.ts`, updates to `user.routes.ts`.

**Key concepts:** TypeScript declaration merging/module augmentation; why we re-fetch the user from DB rather than trusting the JWT payload blindly (e.g., user could be deleted after token issued); Bearer token convention.

**Definition of Done:** Calling `/api/users/me` without a token → 401. With a valid token → 200 with the correct user's data. With a tampered/invalid token → 401.

**Verify manually:** Postman — try the profile endpoint with no `Authorization` header, with a garbage token, and with a real token from Phase 4's login response.

---

## Phase 6 — Team Model & Membership
**Status:** Done — verified: create team (owner auto-added as member), member can view team, non-member gets 403, non-owner member is forbidden from adding members (owner-only rule enforced at service layer). Also fixed a critical MONGO_URI missing-db-name bug and zombie dev-server processes along the way — see `revision.md` §8-9.

**Goal:** Users can create teams and add/remove members. This must come before tasks, since tasks are always scoped to a team.

**Steps:**
1. `src/models/team.model.ts` — schema: `name`, `description` (optional), `owner` (ref User), `members` (array of `{ user: ref User, joinedAt }` — the owner is automatically also a member).
2. `src/services/team.service.ts` — `createTeam(name, description, ownerId)`, `getTeamsForUser(userId)` (teams where user is owner or member), `getTeamById(teamId)`, `addMember(teamId, userId, requestingUserId)` (only owner can add — business rule enforced here), `removeMember(teamId, userId, requestingUserId)`.
3. `src/controllers/team.controller.ts` + `src/routes/team.routes.ts` — `POST /`, `GET /`, `GET /:teamId`, `POST /:teamId/members`, `DELETE /:teamId/members/:userId`. All routes require `authenticate`.
4. `src/middleware/authorize.ts` — a reusable `requireTeamMember` middleware: loads the team by `:teamId` param, checks `req.user` is owner or in `members`, else 403. Also useful later for task/comment/attachment routes.
5. Mount `team.routes.ts` at `/api/teams`.

**Files/folders involved:** `src/models/team.model.ts`, `src/services/team.service.ts`, `src/controllers/team.controller.ts`, `src/routes/team.routes.ts`, `src/middleware/authorize.ts`.

**Key concepts:** modeling many-to-many relationships in MongoDB (array of subdocuments/refs); enforcing "only the owner can do X" as a service-layer business rule vs. a middleware-layer access check — where each belongs; designing reusable authorization middleware parameterized by resource type.

**Definition of Done:** A user can create a team (becomes owner+member automatically), list their teams, view a team's details, add another registered user as a member, remove a member. Non-members get 403 on team detail/member actions where appropriate.

**Verify manually:** Postman — register two users, create a team as user A, add user B as a member, confirm user B can now `GET /api/teams/:teamId`, confirm a third unrelated user gets 403.

---

## Phase 7 — Task Model & CRUD (Scoped to a Team)
**Status:** Done — verified: create/list/get/update(status)/delete all work; team-member-only access enforced on both nested (`/teams/:teamId/tasks`) and flat (`/tasks/:taskId`) routes; outsider gets 403; invalid enum and malformed ObjectId now correctly return 400 (fixed `errorHandler` — see `revision.md` §10).

**Goal:** Full create/read/update/delete for tasks, always within the context of a team.

**Steps:**
1. `src/models/task.model.ts` — schema: `title` (required), `description`, `dueDate`, `status` (enum: `open` | `in-progress` | `completed`, default `open`), `team` (ref Team, required), `createdBy` (ref User, required), `assignee` (ref User, nullable), timestamps.
2. `src/services/task.service.ts` — `createTask(teamId, data, creatorId)`, `getTaskById(taskId)`, `updateTask(taskId, data, requestingUser)`, `deleteTask(taskId, requestingUser)`, `listTasksForTeam(teamId)` (basic version, no filters yet — those come in Phase 8).
3. `src/controllers/task.controller.ts` + `src/routes/task.routes.ts`. Two route groupings per `architecture.md`: nested `POST /api/teams/:teamId/tasks`, `GET /api/teams/:teamId/tasks` (mounted under team routes or a dedicated router with `mergeParams: true`), and top-level `GET /api/tasks/:taskId`, `PATCH /api/tasks/:taskId`, `DELETE /api/tasks/:taskId`.
4. Apply `authenticate` + `requireTeamMember` (from Phase 6) on the team-scoped routes; for the top-level `:taskId` routes, look up the task's team internally and apply the same membership check inside the middleware/service.

**Files/folders involved:** `src/models/task.model.ts`, `src/services/task.service.ts`, `src/controllers/task.controller.ts`, `src/routes/task.routes.ts`.

**Key concepts:** Express nested routers and `mergeParams`; designing a resource that's addressable both nested (`/teams/:teamId/tasks`) and flat (`/tasks/:taskId`) for convenience; enum fields in Mongoose; deciding which fields are client-settable on create vs. update.

**Definition of Done:** Full CRUD works, is restricted to team members, and `status` only accepts the three valid enum values (invalid value rejected with a clear error).

**Verify manually:** Postman — create a task in a team you belong to, fetch it, update its title/status, delete it. Attempt task creation in a team you're not a member of → 403.

---

## Phase 8 — Task Filtering, Sorting, Searching
**Status:** Done — verified: `?status=open` filters correctly, `?search=bug` matches both title and description (case-insensitive, regex-escaped), `?sortBy=title&order=asc` sorts correctly, pagination metadata (`total`, `page`, `limit`, `totalPages`) included in response.

**Goal:** `GET /api/teams/:teamId/tasks` supports query params for practical list views.

**Steps:**
1. Extend `listTasksForTeam` in `task.service.ts` to accept an options object: `{ status?, search?, sortBy?, order?, page?, limit? }`.
2. Build the Mongoose query dynamically: `status` → exact match filter; `search` → case-insensitive regex (or MongoDB text index, discussed as an alternative) across `title`/`description`; `sortBy`/`order` → `.sort({ [sortBy]: order === 'desc' ? -1 : 1 })`; add basic pagination (`page`/`limit` → `.skip()`/`.limit()`).
3. Controller parses `req.query`, validates allowed values for `sortBy` (whitelist fields, don't pass raw user input directly), passes to service.

**Files/folders involved:** updates to `task.service.ts`, `task.controller.ts`.

**Key concepts:** building dynamic Mongoose queries safely (avoiding letting users sort/filter by arbitrary/internal fields); regex search trade-offs vs. full-text search indexes; basic pagination pattern.

**Definition of Done:** `?status=open`, `?search=bug`, `?sortBy=dueDate&order=asc`, and combinations thereof all return correctly filtered/sorted results.

**Verify manually:** Create several tasks with varying titles/statuses/due dates, then hit the list endpoint with different query combinations and manually confirm the results.

---

## Phase 9 — Task Assignment Within Teams
**Status:** Done — verified: assigning to a valid team member succeeds, assigning to an outsider correctly returns 400, `GET /api/users/me/tasks` correctly returns tasks assigned to the current user.

**Goal:** A task can be assigned to a specific team member, with validation that the assignee actually belongs to the task's team.

**Steps:**
1. Extend `updateTask` (or add a dedicated `assignTask(taskId, assigneeId, requestingUser)`) in `task.service.ts`: verify `assigneeId` is a member of the task's team before allowing the update; throw `AppError(400/403)` otherwise.
2. Decide route shape: reuse `PATCH /api/tasks/:taskId` with an `assignee` field in the body (consistent with our earlier REST convention decision), rather than a separate `/assign` endpoint.
3. Add a `GET /api/users/me/tasks` endpoint — tasks across all teams where `assignee === req.user._id` — satisfies the "view tasks assigned to me" user story directly.

**Files/folders involved:** updates to `task.service.ts`, `task.controller.ts`, `task.routes.ts`, plus a new route in `user.routes.ts` for `/me/tasks`.

**Key concepts:** cross-collection validation (checking team membership before writing a task update); querying across teams for "my tasks" (a query on Task filtered by `assignee`, no team scoping needed since it's a user-centric view).

**Definition of Done:** Assigning a task to a non-team-member fails with a clear error; assigning to a valid member succeeds; `/api/users/me/tasks` returns exactly the tasks assigned to the logged-in user regardless of team.

**Verify manually:** Postman — assign a task to a valid teammate (succeeds), attempt assigning to an outsider (fails), check `/api/users/me/tasks` reflects assignments correctly.

---

## Phase 10 — Comments on Tasks
**Status:** Done — verified: team members can add/list comments via `requireTaskAccess`; deletion rule (author-only) enforced — non-author gets 403, author succeeds.

**Goal:** Team members can discuss a task via comments.

**Steps:**
1. `src/models/comment.model.ts` — schema: `task` (ref Task, required), `author` (ref User, required), `text` (required), timestamps.
2. `src/services/comment.service.ts` — `addComment(taskId, text, authorId)` (verify author is a member of the task's team first), `getCommentsForTask(taskId)`, `deleteComment(commentId, requestingUser)` (only the author, or maybe team owner, can delete — decide and document the rule).
3. `src/controllers/comment.controller.ts` + `src/routes/comment.routes.ts` — `POST /api/tasks/:taskId/comments`, `GET /api/tasks/:taskId/comments`, `DELETE /api/comments/:commentId`.

**Files/folders involved:** `src/models/comment.model.ts`, `src/services/comment.service.ts`, `src/controllers/comment.controller.ts`, `src/routes/comment.routes.ts`.

**Key concepts:** reusing the "verify team membership via the parent task" pattern established in Phase 9; deciding and enforcing "who can delete a comment" as an explicit, documented rule rather than an afterthought.

**Definition of Done:** Team members can add/view comments on a task; non-members are rejected; only the appropriate user(s) can delete a comment.

**Verify manually:** Postman — add comments as two different team members, list them, attempt deletion as a non-author (should fail per the rule you set), then as the author (should succeed).

---

## Phase 11 — Attachments on Tasks
**Status:** Done — verified: multipart upload via multer works, file lands correctly in `uploads/` (gitignored), metadata stored in DB, listing works, uploader-only delete rule enforced (403 for others), file correctly removed from disk on delete.

**Goal:** Team members can upload a file attachment to a task.

**Steps:**
1. Decide storage approach for now: local disk storage via `multer` (simplest for development), noting cloud storage (S3/Cloudinary) as a future swap-in behind the same service interface.
2. Install `multer` (+ `@types/multer`).
3. `src/models/attachment.model.ts` — schema: `task` (ref Task), `uploadedBy` (ref User), `fileName`, `filePath` (or URL), `mimeType`, `size`, timestamps.
4. Configure `multer` (storage destination, filename strategy, file size limit, allowed MIME types) as middleware for the upload route.
5. `src/services/attachment.service.ts` — `addAttachment(taskId, fileMeta, uploaderId)` (team-membership check, same pattern as comments), `getAttachmentsForTask(taskId)`, `deleteAttachment(attachmentId, requestingUser)` (also remove the file from disk).
6. `src/controllers/attachment.controller.ts` + `src/routes/attachment.routes.ts` — `POST /api/tasks/:taskId/attachments` (multipart/form-data), `GET /api/tasks/:taskId/attachments`, `DELETE /api/attachments/:attachmentId`.

**Files/folders involved:** `src/models/attachment.model.ts`, `src/services/attachment.service.ts`, `src/controllers/attachment.controller.ts`, `src/routes/attachment.routes.ts`, a new `uploads/` folder (gitignored).

**Key concepts:** handling `multipart/form-data` in Express via multer; validating file type/size server-side (never trust the client); storing file metadata in the DB separately from the file bytes on disk; cleanup-on-delete discipline (don't leave orphaned files).

**Definition of Done:** Can upload a file to a task as a team member, list attachments, download/verify it was stored, delete it (and confirm the file is removed from disk too).

**Verify manually:** Postman — send a `form-data` request with a file field to the upload endpoint, confirm the file lands in `uploads/`, list attachments, delete one and confirm the file disappears.

---

## Phase 12 — Centralized Validation & Error-Handling Hardening
**Status:** Done — Zod schemas added for register/login, profile update, team create/add-member, task create/update, comment create. Generic `validate(schema)` middleware wired into each route. Verified: invalid email format and missing required fields both return 400 with field-level `errors` array; valid requests pass through with cleaned/coerced `req.body`.

**Goal:** Every route validates its input via a shared mechanism, and error responses are fully consistent across the whole API.

**Steps:**
1. Choose a validation library (we'll decide together at this phase — Zod is a strong default for TypeScript projects due to type inference).
2. Define a schema per endpoint that accepts a body (register, login, profile update, team create, task create/update, comment create).
3. `src/middleware/validate.ts` — generic middleware factory: `validate(schema)` parses `req.body` (or `query`/`params` as needed), attaches parsed/typed data back to `req`, or calls `next(new AppError(...))` with field-level details on failure.
4. Retrofit `validate(schema)` onto every route created in Phases 4–11.
5. Revisit `errorHandler.ts` to ensure it distinguishes operational errors (`AppError`, expected — e.g. validation, 404, 403) from programming errors (unexpected exceptions — log full details server-side, return a generic message to the client), and always returns the consistent `{ success, message, errors? }` shape.

**Files/folders involved:** `src/middleware/validate.ts`, new schema files (e.g. `src/validation/*.schema.ts`), updates to every route file, `src/middleware/errorHandler.ts`.

**Key concepts:** schema-based validation vs. manual `if` checks; type inference from schemas (Zod can generate TS types from the same schema used for validation, avoiding duplication); operational vs. programmer errors distinction; not leaking stack traces/internal details to API clients in production.

**Definition of Done:** Sending malformed input to any endpoint returns a clear 400 with field-level detail; unexpected server errors never leak internals to the client but are logged fully server-side.

**Verify manually:** Deliberately send bad payloads (missing fields, wrong types, invalid enum values) to several endpoints and confirm consistent, helpful error responses.

---

## Phase 13 — Manual API Testing Setup
**Status:** Done — built `scripts/e2e-test.ps1` instead of a Postman collection (faster to author and re-run given the deadline). Covers the full user-story chain in one run: register (owner/member/outsider) → login → get profile → create team → add member → outsider denied team access (403) → create task → filter → search → assign to member → member sees it in "my tasks" → update status → add comment → list comments → non-author denied comment delete (403) → outsider denied task access (403) → invalid registration rejected (400) → remove member → removed member loses task access (403) → delete task. **Result: 22/22 checks passed.** Re-run anytime with `powershell -ExecutionPolicy Bypass -File scripts/e2e-test.ps1` while the dev server is running.

**Goal:** A reusable Postman (or Thunder Client) collection covering the full API, and a documented end-to-end walkthrough.

**Steps:**
1. Create a Postman collection with folders per resource (Auth, Users, Teams, Tasks, Comments, Attachments), and a Postman environment with variables (`baseUrl`, `token`, ids captured from responses).
2. Use Postman's "save response value to variable" (or manual copy) so the collection can be run as a connected story: register → login (capture token) → create team → add member → create task → assign → comment → attach → filter/search → delete.
3. Document any non-obvious request requirements (headers, body shape) directly in each Postman request's description, or in a short `docs/api-testing-guide.md` if useful.
4. Do a full manual run-through of the entire user journey from the user stories list in `context.md`, confirming each one is actually satisfied end-to-end.

**Files/folders involved:** a Postman collection export (e.g. `docs/postman/TaskMaster.postman_collection.json`), optionally `docs/api-testing-guide.md`.

**Key concepts:** structuring API test collections for repeatable manual regression checks; tracing user stories to concrete request sequences to confirm real coverage (not just "the endpoint exists" but "the actual story works").

**Definition of Done:** Every user story in `context.md` §4 (excluding the two optional ones) can be demonstrated via a sequence of Postman requests, and the collection is saved for reuse.

---

## Phase 14 (Optional) — Real-Time Notifications
**Status:** Done — implemented with `socket.io` attached to the same HTTP server/port as Express. Sockets authenticate once at connect time via the existing JWT (`io.use()` middleware), then join a room named after their `userId`. `task.service.ts`'s `updateTask()` emits `task:assigned` (new assignee) or `task:updated` (existing assignee, other field changed) right after a successful save. Verified with `scripts/realtime-test.js` (connect as member → assign task via REST as owner → member's socket receives `task:assigned` with the task payload) and a second check confirming an unauthenticated socket connection is rejected with "Authentication required." Both passed.

---

## Phase 15 (Optional) — AI-Generated Task Descriptions
**Status:** Done — `ai.service.ts` wraps the official `openai` SDK pointed at Groq's OpenAI-compatible endpoint (`GROQ_API_KEY`, model `openai/gpt-oss-20b`). `createTaskSchema` accepts an optional `autoGenerateDescription` boolean; `task.service.ts`'s `createTask()` calls the AI service only when that flag is true *and* no `description` was explicitly given (explicit input always wins). Not required at server startup — missing key just makes that one feature return a clear 503 instead of crashing the app. Verified with 3 consecutive real calls, all returning clean 1-2 sentence descriptions; also verified explicit descriptions correctly skip the AI call. Along the way: fixed a wrong/deprecated model name (checked `/v1/models` to find a valid one) and a "response cut off with empty content" issue caused by `gpt-oss`'s internal reasoning trace consuming the token budget — see `revision.md` §13.

---

## How We'll Work Through Each Phase

For every phase:
1. I explain the relevant concepts and exactly what to build (files, function signatures/shapes, logic outline) — you write the actual code.
2. You implement it and run it locally.
3. We verify against that phase's "Definition of Done" using the manual verification steps (curl/Postman).
4. If something breaks, you share the error/behavior, and I help you reason through the fix conceptually — you make the edit.
5. Once verified, we mark the phase's status as `Done` in this file and in `context.md`, then move to the next phase.

Ready to begin **Phase 1 — Project Initialization** whenever you are.
