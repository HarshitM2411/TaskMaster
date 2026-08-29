# TaskMaster — Project Context

This document is the single source of truth for the TaskMaster backend project. It captures the original requirements, the technical decisions made, the architecture, and the implementation roadmap. Refer back to this file throughout the build.

---

## 1. Project Overview

TaskMaster is a backend system for a **task tracking and management application** that facilitates collaboration and organization within teams or projects. Users can create, assign, and track tasks, and collaborate with team members through comments and attachments.

**Scope:** Backend only. No frontend/UI is being built or planned as part of this project. The API will be tested via tools like Postman/Thunder Client.

Source requirements: `ProblemStatement.md`
See also:
- `architecture.md` — detailed system architecture, folder structure, data model, and request-flow design.
- `implementation-plan.md` — full phase-by-phase implementation checklist with steps, concepts, and verification criteria for each phase.
- `revision.md` — running log of concepts explained during implementation, organized by topic, for quick revision later.

---

## 2. Tech Stack Decisions

| Area | Decision |
|---|---|
| Runtime | Node.js (v22.13.0 installed) |
| Web framework | Express.js |
| Language | TypeScript |
| Database | MongoDB (via Mongoose ODM) |
| DB hosting | MongoDB Atlas (free M0 cluster) |
| Package manager | npm |
| Auth | JWT-based session management, bcrypt for password hashing |
| Architecture style | Layered: `routes → controllers → services → models`, plus `middleware`, `config`, `utils` |

### Build approach
Build all **core features** end-to-end first. Optional extensions (real-time notifications, AI-generated task descriptions) are tackled only after the core system is complete and working.

### Working method
**Updated (Phase 4, ~8:41 PM Aug 29) given time pressure:** the assistant now writes files directly rather than the user pasting each one, while still explaining every concept in depth. The user reviews/reads each file to understand it. Every change is still verified by running the server and testing endpoints before moving on.

**Optional phases 14/15 reinstated** (at user's request) but sequenced *after* all core phases (4-13) are fully complete and verified — core functionality takes priority if time runs short.

### Deadline
**Submission due:** Sunday, Aug 30, 2026, 11:30 PM. Available working budget: ~10-14 hours.

**Scope cuts made for the deadline:**
- Phases 14 & 15 (real-time notifications, AI-generated descriptions) — **dropped entirely.** Both are explicitly labeled optional in the problem statement.
- Phase 12 (validation) — folded into each phase as it's built (lightweight `validate` middleware + per-route schema written when that route is built), rather than a separate late-stage retrofit pass.
- Phase 13 (testing) — a working Postman collection covering all user stories, not a polished/documented one.
- Git commit after every completed phase, so a coherent, submittable state exists at any checkpoint.

---

## 3. Functional Requirements (from Problem Statement)

### 3.1 User Authentication & Management
- Secure user authentication and authorization
- Endpoints for registration, login, and profile management
- Secure password hashing
- JWT for session management

### 3.2 Task Management
- Data model for tasks: title, description, due date (+ status, assignee, etc.)
- Full CRUD operations for tasks
- Filtering, sorting, and searching tasks

### 3.3 Team/Project Collaboration
- Users can create or join teams/projects
- Task assignment within teams/projects
- Comments on tasks
- Attachments on tasks
- (Optional) Real-time updates and notifications

### 3.4 RESTful API Design
- Endpoints for auth, task management, and collaboration
- Proper validation and error handling
- Follows REST best practices

---

## 4. User Stories

1. As a user, I want to create a new account so that I can access the task tracking platform.
2. As a user, I want to log in to my account securely using my credentials.
3. As a user, I want to view my profile and update my personal information.
4. As a user, I want to create a new task with a title, description, and due date.
5. As a user, I want to view a list of all tasks assigned to me.
6. As a user, I want to mark a task as completed when I finish working on it.
7. As a user, I want to assign a task to another team member.
8. As a user, I want to filter tasks based on their status (e.g., open, completed).
9. As a user, I want to search for tasks by title or description.
10. As a user, I want to collaborate with team members by adding comments and attachments to tasks.
11. As a user, I want to create a new team or project and invite team members to join.
12. As a user, I want to securely log out of my account when I'm done using the platform.
13. *(Optional)* As a user, I want to receive notifications when a task is assigned to me or updated (WebSockets/SSE).
14. *(Optional)* As a user, I want to integrate a generative AI model to auto-generate task descriptions/summaries.

---

## 5. High-Level Data Model (to be refined during implementation)

- **User**: name, email, password (hashed), createdAt, etc.
- **Team**: name, owner (User ref), members (array of User refs), createdAt
- **Task**: title, description, dueDate, status (open/in-progress/completed), team (Team ref), createdBy (User ref), assignee (User ref), comments (array), attachments (array), createdAt/updatedAt
- **Comment**: task (Task ref), author (User ref), text, createdAt
- **Attachment**: task (Task ref), uploadedBy (User ref), fileUrl/fileName, createdAt

*(Exact schemas will be finalized in their respective phases.)*

---

## 6. Implementation Roadmap

| Phase | Topic | Status |
|---|---|---|
| 0 | Prerequisites: Node.js/npm verified, MongoDB Atlas cluster setup | In progress |
| 1 | Project init: `npm init`, TypeScript config, folder structure, git, `.gitignore`, env vars | **Done** |
| 2 | Express server bootstrap + health-check route | **Done** |
| 3 | MongoDB connection setup (Mongoose) | **Done** |
| 4 | User model + Auth: register, login, password hashing, JWT, profile, logout | **Done** |
| 5 | Auth middleware (protect routes, attach current user) | **Done** |
| 6 | Team model: create/join team, membership | **Done** |
| 7 | Task model + CRUD endpoints (scoped to a team) | **Done** |
| 8 | Task filtering, sorting, searching | **Done** |
| 9 | Task assignment within teams | **Done** |
| 10 | Comments on tasks | **Done** |
| 11 | Attachments on tasks (file upload handling) | **Done** |
| 12 | Validation (folded into each phase above) & error-handling middleware | **Done** |
| 13 | Manual API testing setup (Postman/Thunder Client collection) | **Done** — automated PowerShell E2E script (`scripts/e2e-test.ps1`) instead of Postman, given time constraints |
| 14 (optional) | Real-time notifications (WebSockets/SSE) | Deferred — after core phases 4-13 |
| 15 (optional) | AI-generated task descriptions | Deferred — after core phases 4-13 |

> **Note:** Order corrected from the original draft — Team/membership must exist before Task, since every Task is created within a Team (`team` is a required reference on the Task model, and task creation routes are nested under `/api/teams/:teamId/tasks`). See `implementation-plan.md` for the fully detailed, step-by-step breakdown of each phase.

---

## 7. Environment Setup Notes

- **Node.js**: v22.13.0, npm 10.9.2 (verified working)
- **MongoDB**: Atlas free-tier (M0) cluster. Connection string format:
  `mongodb+srv://<username>:<password>@<cluster-name>.mongodb.net/<db-name>?retryWrites=true&w=majority`
  Credentials are kept private (in a local `.env` file, never committed to git).

---

## 8. Open Questions / Future Decisions

- Validation library choice (Zod vs Joi vs express-validator) — decide in Phase 12
- File storage strategy for attachments (local disk vs cloud storage e.g. S3/Cloudinary) — decide in Phase 11
- Testing framework (Jest/Supertest) — decide in Phase 13
- Real-time transport choice (WebSockets vs Server-Sent Events) — decide in Phase 14, if pursued
