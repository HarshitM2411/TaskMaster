# TaskMaster — Revision Notes

A running log of concepts explained during implementation, for quick revision. Organized by topic, roughly in the order we encountered them. New concepts get appended as we build further phases.

---

## 1. Express middleware & `next()` — when to call it, when not to

**Core rule:** `next()` hands control to the *next* middleware in the chain, but only makes sense when there's still work left to do on the request. Once a response has been sent (`res.json()`/`res.send()`/`res.end()`), the request-response cycle is over — there's nothing left to hand off.

- Calling `next()` **after** already sending a response is actively harmful — Express will try to run another handler, and if that handler also tries to respond, you get: `Error: Cannot set headers after they are sent to the client`.
- **Middleware that doesn't respond itself** (e.g. `authenticate` — just verifies a token and attaches `req.user`) → calls `next()` to pass control forward.
- **Middleware/handler that *does* respond** (`notFound`, `errorHandler`, any controller) → does **not** call `next()` — the cycle is already complete.

Applied to our code:
- `notFound` responds directly with a 404 JSON — nothing downstream needs this request.
- `errorHandler` is deliberately the *last* middleware — the final destination for every error. Nothing is registered after it.

**How Express recognizes error-handling middleware specifically:** by counting its parameters. A middleware function with exactly **4 parameters** `(err, req, res, next)` is treated by Express as an error handler. Calling `next(someError)` anywhere in the app makes Express skip all normal middleware/routes and jump straight to the next 4-parameter middleware it finds.

*(Possible future refinement, not yet done: `notFound` could instead call `next(new AppError('Not found', 404))` and let `errorHandler` be the *only* place in the app that ever sends an error response, for perfect consistency. Skipped for now since `AppError` didn't exist yet when `notFound` was built.)*

---

## 2. What Helmet does

`helmet()` is a middleware that sets a batch of security-related HTTP response headers on every response. It doesn't add functionality — it nudges clients/browsers toward safer defaults. Key headers it sets:

- `X-Content-Type-Options: nosniff` — stops MIME-sniffing (browser guessing content type).
- `X-Frame-Options: SAMEORIGIN` — prevents embedding your site in another site's `<iframe>` (clickjacking protection).
- Removes `X-Powered-By: Express` — hides framework fingerprint from casual recon.
- `Strict-Transport-Security` — tells browsers to only use HTTPS after the first secure connection.
- Plus `Content-Security-Policy`, `Referrer-Policy`, etc. with sane defaults.

For a pure JSON API (no server-rendered HTML), this is essentially free hardening — no configuration burden, no trade-offs. One line: `app.use(helmet())`.

---

## 3. `AppError` — why we need a custom error class

A plain JS `Error` only has `message` + `stack` — **no concept of an HTTP status code.** But services need to tell the response layer *which* status code an error should produce (401 for bad credentials, 400 for duplicate email, 404 for not found, 500 for a genuine bug).

**Without `AppError`**, the controller/error-handler would have to guess the right status code after the fact — usually via fragile string-matching on `err.message`. That logic would have to be repeated (or centralized clumsily) everywhere.

**With `AppError`**, the status code travels *with* the error, attached exactly where we know what went wrong:
```typescript
throw new AppError('Invalid email or password', 401);
```
The centralized `errorHandler` just reads `err.statusCode` off whatever it catches — defaulting to `500` if that property doesn't exist (which correctly signals "an unexpected bug," not a deliberate business-rule rejection).

```typescript
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);              // sets `this.message` (inherited from Error)
    this.statusCode = statusCode; // our custom addition — carries the intended HTTP status
    this.isOperational = true;    // marks this as an "expected" error (vs. a genuine bug) — used later in Phase 12
    Object.setPrototypeOf(this, AppError.prototype); // fixes `instanceof AppError` checks after compilation
  }
}
```

**Is it necessary?** You could invent some other mechanism, but you need *some* way to carry "this error → this HTTP status" from the service layer to the response. `AppError` is the simplest, standard way. Skipping it means reinventing this logic ad hoc in every controller — strictly worse.

---

## 4. `asyncHandler` — why we wrap controllers in it

**The historical problem (Express 4 and earlier):** if an `async` function threw or returned a rejected Promise, Express did **not** catch it automatically — the error would crash the process or just hang the request with no response, unless every controller manually did:
```typescript
export const loginHandler = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err); // manual forwarding, repeated everywhere
  }
};
```
`asyncHandler` wraps this once so every controller doesn't need its own try/catch:
```typescript
export function asyncHandler(fn: RequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

**The Express 5 twist:** we're on Express 5.2.1, which **automatically** forwards rejected promises from registered async route handlers/middleware to `next(err)` — natively, no wrapper needed. So technically, `asyncHandler` is **redundant** for our specific Express version.

We're keeping it anyway because:
- It's **explicit** — readable proof that error-forwarding happens, rather than relying on an Express-version-specific implicit behavior.
- It's **portable** — works the same regardless of Express version, or if reused outside a directly-registered handler context.
- It's **free** — one extra function call per file, no real cost, and removing it now would just be wasted time touching every file with zero functional benefit.

---

## 5. The full error "wiring" — from `throw` to HTTP response

Traced step by step using our real `login()` example (throwing `AppError('Invalid email or password', 401)` on a bad password):

1. **Throw site (`auth.service.ts`)**: `throw new AppError(...)` inside the `async login()` function. Because the function is `async`, this throw turns into **a rejected Promise** returned by `login()`, carrying the `AppError` object as the rejection reason.

2. **Inside the `AppError` constructor**: `super(message)` sets `this.message`; we add `this.statusCode = 401`. The object now carries both pieces of info together.

3. **The rejection bubbles up through `await` (`auth.controller.ts`)**: `await authService.login(req.body)` inside `loginHandler` re-throws that same object. Since `loginHandler` is also `async`, its own returned promise now rejects too, with the exact same `AppError` instance — untouched.

4. **`asyncHandler` catches it**: `Promise.resolve(fn(req,res,next)).catch(next)` — calling `fn` (our `loginHandler`) returns the rejected promise from step 3; `.catch(next)` catches it and calls `next(theAppErrorObject)`.

5. **Express sees `next(err)` called with a truthy argument** → switches from "find the next normal middleware" to "find the next 4-parameter (error-handling) middleware," skipping everything else.

6. **Express finds `errorHandler`** (registered last via `app.use(errorHandler)`) and invokes it with the *same* `AppError` object as `err`.

7. **`errorHandler` reads the properties off it**: `err.statusCode` → `401` (set in step 2), `err.message` → `'Invalid email or password'` (set via `super()` in step 2). Sends `res.status(401).json({ success: false, message })`.

**One-sentence summary:** `AppError` is a data container (message + statusCode) created where we know what went wrong; `asyncHandler` is the transport that catches a rejection and hands the container to Express via `next(err)`; Express's 4-parameter arity check routes it to `errorHandler`; `errorHandler` is the single place that unwraps the container into an actual HTTP response. The same object travels the whole trip, unmodified.

---

## 6. Password security details (User model)

- **`select: false`** on the `password` schema field means Mongoose never returns it on normal queries (`User.findOne(...)`) — you must explicitly opt in with `.select('+password')`, which we only do inside `login()` where we actually need to compare it.
- **`toJSON` transform** strips `password` from anything ever serialized to JSON, as a second layer of protection on top of `select: false` — belt and suspenders.
- **The `pre('save')` hook only re-hashes if `this.isModified('password')`** — otherwise, updating a user's `name` would accidentally re-hash the *already-hashed* password, corrupting it.
- **`authenticate` middleware re-fetches the user from the DB on every request** (via `User.findById(payload.userId)`) rather than trusting the JWT payload alone — so a user deleted after their token was issued gets correctly rejected on their next request, instead of being treated as still valid.

---

## 7. Mongoose 9.x dropped callback-style `pre()` hooks

Older Mongoose docs/tutorials show:
```typescript
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  ...
  next();
});
```
On Mongoose 9.9.4 this throws `next is not a function` at runtime — Mongoose no longer injects a callback into hook functions. The fix is the modern, callback-free style: just make the function `async` and don't declare/call `next` at all — returning (or the promise resolving) is what signals completion:
```typescript
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  ...
});
```

---

## 8. MongoDB connection string without a database name silently defaults to `test`

A connection string like `mongodb+srv://user:pass@cluster.mongodb.net/?appName=X` has **nothing between the host and the `?`** — no database name. When that happens, the MongoDB driver connects to a database literally named `test` instead of failing loudly. This caused two confusing symptoms:
- Data went into `test.users` instead of our intended `taskmaster.users`.
- A **leftover unique index on a `username` field** (from an unrelated earlier experiment on the same Atlas cluster) already existed in `test.users`. Since our schema has no `username` field, every insert implicitly has `username: undefined`, and the second such document collides with the first on that stale unique index → `E11000 duplicate key error ... dup key: { username: null }`.

**Fix:** always include the database name explicitly in the path: `.../taskmaster?appName=X`. Lesson: a missing database name is a silent failure mode worth double-checking early, since the app still "works" (connects, no error) — it just quietly uses the wrong database.

## 9. Killing a dev server process — the shell PID may not be the real process

`npm run dev` runs `tsx watch src/server.ts`. This spawns a **chain of processes**: `npm` → `tsx watch` (the file watcher) → an actual `node` process running the server. Killing only the top-level reported PID (e.g. via `Stop-Process`) doesn't necessarily kill the nested child processes on Windows — they can keep running as orphaned "zombies," still holding the port and still using whatever environment variables were loaded when *they* started (so editing `.env` and "restarting" doesn't actually take effect if the old process is still alive underneath).

Symptom this caused: after fixing the `MONGO_URI`, requests kept behaving as if the *old* value was still active — because a zombie process from an earlier run was still bound to port 5000, unaffected by the `.env` edit or by killing the wrapper PID.

**Fix:** find and kill by matching the actual command line / project path (e.g. `Get-CimInstance Win32_Process | Where-Object CommandLine -like "*TaskMaster*"`) rather than trusting a single reported PID, especially after any `.env` change that requires a true restart.

---

## 10. `errorHandler` must recognize Mongoose's own error types, not just `AppError`

Our own `AppError` carries `statusCode`, but errors thrown by **Mongoose itself** (not by us) don't — so they fell through to the `500` default, incorrectly treating bad client input as a server crash:
- **`ValidationError`** (`err.name === 'ValidationError'`) — e.g. sending an invalid enum value like `status: "bogus"` when the schema only allows `open`/`in-progress`/`completed`. This is a client mistake → should be `400`, not `500`.
- **`CastError`** (`err.name === 'CastError'`) — e.g. passing a malformed value where Mongoose expected an `ObjectId` (like `/api/tasks/not-a-valid-id`). Also a client mistake → `400`.
- **Duplicate key error** (`err.code === 11000`) — a MongoDB-level unique index violation. Also effectively a client mistake (they tried to create something that already exists) → `400`.

**Fix:** `errorHandler` now checks `err.name`/`err.code` for these specific Mongoose/MongoDB error shapes and maps them to `400` before falling back to the generic `err.statusCode || 500` logic. This is the same principle as `AppError` (carry the right status code to the response layer) applied to errors we didn't create ourselves.

---

## 11. Zod validation middleware — catching bad input before it reaches the database

Mongoose schema validation (`required`, `enum`, etc.) only runs once a query actually reaches MongoDB — and its error messages are generic ("Path `email` is required"). A `validate(schema)` middleware factory using **Zod** runs *before* the controller/service even executes:

```typescript
export function validate(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      const err = new AppError('Validation failed', 400);
      (err as any).errors = details;
      return next(err);
    }
    req.body = result.data; // replaced with the parsed/coerced/trimmed version
    next();
  };
}
```

Key ideas:
- `schema.safeParse()` (vs `.parse()`) never throws — it returns a `{ success, data }` or `{ success: false, error }` object, which fits our `asyncHandler`-free synchronous middleware style cleanly.
- Reassigning `req.body = result.data` means downstream code gets the **cleaned** version (trimmed strings, lowercased email, etc.) — validation and normalization happen in one pass.
- The middleware is generic — one function, reused for every route by just passing a different schema (`validate(registerSchema)`, `validate(createTaskSchema)`, etc.), each defined once in `src/validation/*.schema.ts`.
- `errorHandler` was extended to spread an optional `errors` array onto the JSON response, so field-level messages (e.g. `{ field: "email", message: "Must be a valid email address" }`) reach the client alongside the generic message.

---

## 12. Real-time notifications with Socket.IO — auth, rooms, and hooking into the service layer

**The core idea:** REST is request/response — the server can't "push" anything to a client unless the client asks. WebSockets (via `socket.io`) keep a persistent connection open so the server can push events whenever it wants, e.g. "you were just assigned a task."

**Sharing one port with Express.** `app.listen()` is shorthand for `http.createServer(app).listen()`. We made that explicit in `server.ts` so Socket.IO could attach to the *same* `http.Server` instance — meaning WebSocket traffic and normal HTTP/REST traffic both flow through port 5000, no second port needed:
```typescript
const httpServer = http.createServer(app);
initSocket(httpServer); // socket.io attaches here
httpServer.listen(env.port, ...);
```

**Authenticating a socket.** Unlike HTTP, a socket connection isn't a one-off request with headers per-call — it's authenticated *once*, at connection time, via `io.use()` (a "socket middleware", conceptually identical to Express middleware):
```typescript
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const payload = verifyToken(token); // reuses the same JWT util from Phase 4
    socket.data.userId = payload.userId;
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
});
```
The client passes the token once, in the `auth` option, when first connecting: `io(url, { auth: { token: jwt } })`.

**Rooms — "who do I send this to?"** Socket.IO lets any socket `.join()` a named "room." We join every authenticated socket to a room named after their own `userId`. That means we can push an event to a user (even if they have multiple tabs/devices open, each with its own socket) with one line, without tracking individual socket ids ourselves:
```typescript
socket.join(userId);          // on connect
io.to(userId).emit(event, payload); // from anywhere else in the app
```

**Hooking into the service layer, not the controller.** The notification fires from inside `task.service.ts`'s `updateTask()`, right after `task.save()` succeeds — not from the controller. This keeps the controller (HTTP concerns) and route unaware that real-time even exists; the service layer is the single place that "knows" a task was actually, successfully assigned, so it's the right place to trigger a side effect like this.

---

## 13. AI-generated descriptions — provider-compatible SDKs, and "reasoning model" token budgets

**Groq key, OpenAI SDK.** The API key we're using starts with `gsk_`, which is Groq's format, not OpenAI's (`sk-...`). Groq deliberately exposes an **OpenAI-compatible** API — same request/response JSON shape — at a different base URL. That means we don't need a separate Groq SDK; we just point the official `openai` npm package at Groq's endpoint instead:
```typescript
new OpenAI({ apiKey: env.groqApiKey, baseURL: 'https://api.groq.com/openai/v1' })
```
This is a common pattern across many LLM providers (Groq, Together, Fireworks, local Ollama, etc.) — "OpenAI-compatible" has become a de facto standard API shape, decoupling the *client library* you use from the *actual provider* serving the request.

**Not all models on a provider are valid — check first.** Hardcoding a model name (e.g. `llama-3.1-8b-instant`) failed with `404 ... does not exist`, because providers frequently deprecate/rename models. Calling the `/models` endpoint (or checking provider docs) first avoids guessing.

**Reasoning models "think" using part of your token budget.** `openai/gpt-oss-20b` is a *reasoning* model — before writing the final answer, it generates an internal `reasoning` trace (visible in the response as `message.reasoning`, separate from `message.content`). Both count against `max_tokens`. With `max_tokens: 150`, the model sometimes spent the entire budget on reasoning and returned `content: ""` (empty) — an intermittent-looking failure that was actually deterministic once you understand where the tokens went. Fix: give enough headroom (`max_tokens: 400`) for both the reasoning trace and the actual short answer.

**Debugging AI integrations: go through your own code, not raw `curl` with the secret.** Rather than crafting a manual request with the raw API key, we added a temporary `console.log` of the full response inside our own `ai.service.ts` and triggered it through the app's own `/tasks` endpoint we were already testing — same result, without ever needing to handle the secret key outside of `.env`.

---

*(This file will keep growing as we cover more concepts, if there's time — otherwise this is the final entry for this build.)*
