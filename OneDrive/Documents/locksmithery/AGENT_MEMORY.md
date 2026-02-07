# Agent Memory - Build Journal

**Project:** LLM Vault
**Purpose:** Chronicle the build journey, decisions, lessons learned
**Update Frequency:** After each milestone or significant decision

---

## Session Log

### Session: 2026-02-06 - Milestone 2 Completion
**Status:** ✅ Milestone 2 Complete
**Milestone:** API Server & Session Management

#### What I Built
- Implemented `api` package with:
  - Express server with security middleware (helmet, cors, rate-limiting).
  - JWT-based authentication for session-level security.
  - Centralized error handling and zod-based request validation.
  - CRUD endpoints for managing credentials (metadata only).
  - Session token management system for time-limited, single-use access tokens.
  - Automatic cleanup of expired session tokens.

#### Decisions Made
- Used a global `Vault` instance within the API server to maintain state while running.
- Implemented tokens as UUIDs managed in-memory for the MVP, with a 10-minute default TTL.
- Ensured that passwords are ONLY returned by the `/api/sessions/use` endpoint, which also revokes the token immediately.

#### Lessons Learned
- Middleware order is critical in Express, especially for error handlers which must be registered last.
- Declarative validation with Zod simplifies route logic and provides better client feedback.

#### Blockers Encountered
- None during this milestone.

#### Next Session Goals
1. Implement MCP server for Claude desktop integration.
2. Define and implement tools for listing credentials and requesting session tokens via MCP.
3. Perform end-to-end validation of the entire system.

---

## Build Insights
- The monorepo structure with pnpm workspaces is already proving beneficial for managing shared dependencies between the core and CLI packages.

---

## Technical Discoveries
- Argon2id with 64MB memory and 3 iterations provides a strong balance of security and performance for a local vault application.

---

## Pattern Library
- **Stateless CLI Pattern:** Each CLI command independently unlocks the vault using the master password, maintaining zero-knowledge security without needing a long-running process for now.

---

**Last Updated:** 2026-02-06

**Total Sessions:** 2

**Milestones Complete:** 2/3
