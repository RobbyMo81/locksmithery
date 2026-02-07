# LLM Vault - Project Context

**Version:** 0.1-MVP
**Status:** Planning Complete → Implementation Phase
**Target:** Autonomous Agent Password Manager for LLM Web Access
**Philosophy:** First-mover advantage, build fast, fail fast, document everything

---

## Vision Statement

Build an open-source password vault optimized for **LLM autonomous web access**. Traditional password managers (1Password, Bitwire) are human-first with APIs bolted on. LLM Vault is **LLM-first** - designed from the ground up for programmatic access by autonomous agents while maintaining bulletproof security.

**Core Innovation:** Session-based credential injection. LLMs never see actual passwords, only time-limited session tokens that automation layers use for credential injection into browsers/APIs. This prevents credential leakage through LLM context windows.

---

## Success Criteria

### Phase 1 MVP Complete When:
- ✅ Encrypted vault creation via CLI
- ✅ Full CRUD operations (add/get/update/delete credentials)
- ✅ API server with JWT authentication
- ✅ Session token generation and validation
- ✅ MCP server integration with Claude desktop
- ✅ Zero password exposure in LLM context windows
- ✅ All core operations have error handling
- ✅ Documentation covers installation and basic usage

### Quality Gates:
- TypeScript compiles in strict mode (zero errors)
- Core crypto functions have unit tests
- CLI commands are intuitive and documented
- API returns consistent response formats
- MCP server connects successfully to Claude

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Human Interface                       │
│                  (CLI + Future Web UI)                   │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────────┐
│              TypeScript Coordination Layer               │
│                                                          │
│  ┌────────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │  Vault Core    │  │  API Server  │  │ MCP Server  │ │
│  │  (Encryption)  │  │  (REST)      │  │ (Claude)    │ │
│  └────────────────┘  └──────────────┘  └─────────────┘ │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────┴──────────────────────────────────┐
│              Encrypted Storage Layer                     │
│         (JSON with AES-256-GCM encryption)              │
└─────────────────────────────────────────────────────────┘
```

---

## Security Architecture

### Encryption Flow
```
Master Password
    → Argon2 KDF (time: 3s, memory: 65536 KB, parallelism: 4)
    → 256-bit Encryption Key
    → AES-256-GCM per credential (unique IV each encryption)
    → Encrypted vault file (~/.llm-vault/vault.encrypted)
```

### Zero-Knowledge Design
- Master password **never stored** anywhere
- Encryption key derived on-demand from password
- Each credential encrypted with unique IV
- Authentication tags prevent tampering
- Even with database file, attacker needs master password

### Session Token Architecture
```typescript
interface SessionToken {
  tokenId: string;          // Unique identifier
  credentialId: string;     // Which credential this unlocks
  domain: string;           // For validation
  agentId: string;          // Which LLM agent requested
  issuedAt: number;         // Unix timestamp
  expiresAt: number;        // Typically 5-15 minutes
}
```

**Key Principle:** Tokens grant *access* without *exposure*. Automation layer uses token to retrieve and inject credentials without LLM seeing actual password.

---

## Technical Stack

### Core
- **Language:** TypeScript (strict mode)
- **Runtime:** Node.js 20+
- **Package Manager:** pnpm (monorepo)
- **Build:** tsup (fast ESM compilation)

### Storage
- **Format:** Encrypted JSON files
- **Encryption:** Node.js crypto module (AES-256-GCM)
- **Key Derivation:** argon2 (npm package)
- **Location:** `~/.llm-vault/vault.encrypted`

### API Layer
- **Framework:** Express.js + TypeScript
- **Auth:** JWT tokens (session management)
- **Validation:** Zod schemas
- **Security:** helmet, express-rate-limit, CORS

### MCP Integration
- **SDK:** @modelcontextprotocol/sdk
- **Transport:** stdio (local Claude desktop)
- **Tools:** get_credential_session, list_credentials, validate_token

---

## Package Structure

```
llm-vault/
├── .agent/                          # Agent operation files
│   ├── PROJECT.md                   # This file
│   ├── BUILD_CHECKLIST.md          # Sequential tasks
│   ├── AGENT_MEMORY.md             # Build journal
│   ├── ISSUES_LOG.md               # Problem tracking
│   ├── CURRENT_STATUS.md           # Live status
│   ├── AGENT_DIRECTIVES.md         # Operation rules
│   └── DECISION_MATRIX.md          # Pre-approved patterns
├── packages/
│   ├── core/                        # Encryption & vault logic
│   │   ├── src/
│   │   │   ├── crypto.ts           # Argon2 + AES-256-GCM
│   │   │   ├── vault.ts            # CRUD operations
│   │   │   ├── storage.ts          # File I/O
│   │   │   ├── types.ts            # Interfaces
│   │   │   └── index.ts            # Public API
│   │   ├── tests/
│   │   │   └── crypto.test.ts
│   │   └── package.json
│   ├── cli/                         # Command-line interface
│   │   ├── src/
│   │   │   ├── index.ts            # Entry point
│   │   │   ├── commands/
│   │   │   │   ├── init.ts
│   │   │   │   ├── unlock.ts
│   │   │   │   ├── add.ts
│   │   │   │   ├── get.ts
│   │   │   │   ├── list.ts
│   │   │   │   └── delete.ts
│   │   │   └── utils/
│   │   │       ├── prompts.ts
│   │   │       └── output.ts
│   │   └── package.json
│   ├── api/                         # REST API server
│   │   ├── src/
│   │   │   ├── server.ts           # Express app
│   │   │   ├── routes/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── credentials.ts
│   │   │   │   └── sessions.ts
│   │   │   ├── middleware/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── validation.ts
│   │   │   │   └── errors.ts
│   │   │   └── session-manager.ts  # Token lifecycle
│   │   └── package.json
│   └── mcp-server/                  # Claude integration
│       ├── src/
│       │   ├── index.ts            # MCP server
│       │   ├── tools.ts            # Tool definitions
│       │   └── types.ts
│       └── package.json
├── docs/
│   ├── architecture.md
│   ├── security.md
│   └── integration-guide.md
├── examples/
│   └── claude-desktop-config.json
├── pnpm-workspace.yaml
├── package.json                     # Root package
├── tsconfig.json                    # Shared TS config
├── .gitignore
└── README.md
```

---

## Key Design Decisions

### Why TypeScript as Coordination Layer?
- Type safety critical for security code
- Excellent tooling and IDE support
- Single language across all packages
- Strong ecosystem for CLI, API, crypto

### Why Encrypted JSON over Database?
**Phase 1 (MVP):**
- Simple: No database server needed
- Auditable: Human-readable structure
- Portable: Single file, easy backup
- Zero dependencies: Just Node.js crypto

**Future (Phase 2+):** Migrate to SQLCipher for:
- Better performance with 1000+ credentials
- Transaction support
- Concurrent access
- Query optimization

### Why Session Tokens over Direct Password Access?
**Problem:** If LLMs receive passwords, they appear in:
- Context windows (persisted)
- Tool call arguments (logged)
- Error messages (exposed)
- Multi-turn conversations (repeated)

**Solution:** Session tokens are:
- Time-limited (5-15 min expiry)
- Single-use capable
- Revocable instantly
- Scoped to specific domains
- Useless if intercepted after expiry

### Why Argon2 over PBKDF2/bcrypt?
- Winner of Password Hashing Competition (2015)
- Resistant to GPU/ASIC attacks
- Configurable memory hardness
- Recommended by OWASP for 2024+

### Why Monorepo with pnpm?
- Shared TypeScript types across packages
- Consistent dependency versions
- Easier to test cross-package changes
- Single git repo, atomic commits
- pnpm is fastest, most space-efficient

---

## Data Models

### Credential Schema
```typescript
interface Credential {
  id: string;                // UUID v4
  domain: string;            // github.com, aws.amazon.com
  username: string;          // Email or username
  password: string;          // Encrypted at rest
  notes?: string;            // Optional notes (encrypted)
  tags?: string[];           // Categorization
  createdAt: number;         // Unix timestamp
  updatedAt: number;         // Unix timestamp
  lastUsedAt?: number;       // Tracking usage
}
```

### Vault File Structure
```typescript
interface VaultFile {
  version: string;           // Schema version (1.0.0)
  salt: string;              // Base64 Argon2 salt
  credentials: {
    [id: string]: {
      domain: string;        // Plaintext for search
      username: string;      // Plaintext for listing
      encrypted: string;     // Base64 encrypted payload
      iv: string;            // Base64 initialization vector
      authTag: string;       // Base64 authentication tag
      createdAt: number;
      updatedAt: number;
    }
  };
}
```

### Session Token Storage (In-Memory)
```typescript
interface SessionStore {
  tokens: Map<string, {
    credentialId: string;
    domain: string;
    agentId: string;
    expiresAt: number;
  }>;
  cleanup(): void;  // Remove expired tokens
}
```

---

## API Specification

### Authentication Endpoints
```
POST /api/auth/unlock
  Body: { password: string }
  Returns: { success: true, token: string }

POST /api/auth/lock
  Headers: { Authorization: Bearer <jwt> }
  Returns: { success: true }
```

### Credential Endpoints
```
GET /api/credentials
  Headers: { Authorization: Bearer <jwt> }
  Returns: { credentials: Credential[] }  // No passwords

GET /api/credentials/:domain
  Headers: { Authorization: Bearer <jwt> }
  Returns: { credential: Credential }  // No password
```

### Session Token Endpoints
```
POST /api/sessions/request
  Headers: { Authorization: Bearer <jwt> }
  Body: { domain: string, agentId: string }
  Returns: {
    sessionToken: string,
    expiresAt: number,
    domain: string
  }

POST /api/sessions/validate
  Body: { sessionToken: string }
  Returns: {
    valid: boolean,
    credentialId?: string,
    domain?: string
  }

POST /api/sessions/use
  Body: { sessionToken: string }
  Returns: {
    username: string,
    password: string  // Only place password is exposed
  }
  Note: This endpoint used by automation layer, NOT LLM
```

---

## MCP Tools Specification

### Tool: get_credential_session
```typescript
{
  name: "get_credential_session",
  description: "Request a time-limited session token for a domain",
  inputSchema: {
    type: "object",
    properties: {
      domain: { type: "string", description: "Domain needing credentials" },
      purpose: { type: "string", description: "Why credentials are needed" }
    },
    required: ["domain"]
  }
}
// Returns: { sessionToken, expiresAt, domain }
```

### Tool: list_available_credentials
```typescript
{
  name: "list_available_credentials",
  description: "List domains with stored credentials",
  inputSchema: {
    type: "object",
    properties: {
      filter: { type: "string", description: "Optional domain filter" }
    }
  }
}
// Returns: { domains: string[] }
```

### Tool: validate_session_token
```typescript
{
  name: "validate_session_token",
  description: "Check if session token is still valid",
  inputSchema: {
    type: "object",
    properties: {
      sessionToken: { type: "string" }
    },
    required: ["sessionToken"]
  }
}
// Returns: { valid: boolean, expiresIn?: number }
```

---

## Security Constraints

### What Agent MUST Do
- Always use Argon2 for key derivation (no shortcuts)
- Always generate unique IV for each encryption
- Always verify authentication tags on decryption
- Always use constant-time comparison for sensitive data
- Always clear sensitive data from memory after use

### What Agent MUST NOT Do
- Never log passwords or encryption keys
- Never store master password anywhere
- Never transmit unencrypted credentials over network
- Never use weak random number generators
- Never skip authentication tag verification

### Threat Model
**In Scope:**
- Offline attacks on vault file (mitigated by Argon2)
- Prompt injection attacks on LLM (mitigated by session tokens)
- Token theft (mitigated by short expiry)
- Man-in-the-middle (mitigated by HTTPS in production)

**Out of Scope (Phase 1):**
- Hardware security module integration
- Multi-factor authentication
- Distributed storage
- Enterprise key management

---

## Development Workflow

### Git Strategy
- **main** branch: Stable, deployable code
- **develop** branch: Integration branch for features
- **feature/** branches: Individual features/tasks
- Commit frequently (every logical unit)
- Use conventional commit messages

### Testing Strategy
- Unit tests for crypto functions (critical)
- Integration tests for vault operations
- Manual testing for CLI UX
- Automated testing for API endpoints
- No tests for MCP (manual validation)

### Build Process
```bash
# Install dependencies
pnpm install

# Build all packages
pnpm -r build

# Run tests
pnpm -r test

# Run CLI locally
cd packages/cli
pnpm dev init

# Start API server
cd packages/api
pnpm dev

# Run MCP server
cd packages/mcp-server
pnpm dev
```

---

## Future Roadmap (Post-MVP)

### Phase 2: Enhanced Security & UX
- Web UI for vault management
- SQLCipher migration
- Hardware key support (YubiKey)
- Automated credential rotation
- Browser extension

### Phase 3: Multi-User & Sync
- Encrypted cloud sync (S3, GitHub)
- Shared vaults (team credentials)
- Permission inheritance
- Audit log export

### Phase 4: Ecosystem Integration
- LangChain integration examples
- AutoGPT integration
- OpenAI Assistants API support
- Zapier/Make.com connectors

### Phase 5: Enterprise Features
- SAML/SSO integration
- Compliance reporting (SOC2, HIPAA)
- Role-based access control
- Vault policies and governance

---

## Open Source Strategy

### License
**MIT License** - Maximum adoption, minimal restrictions

### Community Engagement
- GitHub Issues for bug reports
- GitHub Discussions for feature requests
- Discord/Slack for real-time help
- Monthly contributor calls
- Bug bounty program (post security audit)

### Contribution Guidelines
- Security-focused code review for core packages
- All PRs require tests for new features
- Documentation must be updated
- Follow existing code style (prettier/eslint)
- Sign commits (security best practice)

### Marketing & Growth
- Reddit (r/selfhosted, r/homelab, r/LocalLLaMA)
- Hacker News (Show HN post)
- Product Hunt launch
- Blog posts on integration patterns
- YouTube tutorials

---

## Critical Success Factors

### Technical Excellence
✅ Bulletproof encryption (no compromise)
✅ Clean, auditable code (public scrutiny)
✅ Comprehensive documentation (easy adoption)
✅ Stable APIs (backward compatibility)

### Developer Experience
✅ Simple installation (npm install -g)
✅ Intuitive CLI (follows Unix conventions)
✅ Clear error messages (helpful diagnostics)
✅ Integration examples (copy-paste ready)

### Security Posture
✅ Third-party security audit (post-MVP)
✅ Responsible disclosure policy
✅ Timely security patches
✅ Transparent threat model

### Community Health
✅ Active maintenance (weekly updates)
✅ Responsive to issues (24-48h response)
✅ Welcoming to contributors
✅ Clear roadmap (public visibility)

---

## Known Limitations (Phase 1)

1. **Single-user only** - No multi-user support
2. **Local storage only** - No cloud sync
3. **Manual backups** - User responsible for vault backup
4. **Limited MFA** - No 2FA integration for stored credentials
5. **Basic audit log** - No comprehensive logging yet
6. **English only** - No internationalization

These are acceptable for MVP. Address in future phases based on user feedback.

---

## Reference Architecture Documents

For deeper dives, see:
- `/docs/architecture.md` - Technical architecture details
- `/docs/security.md` - Cryptographic implementation
- `/docs/integration-guide.md` - LLM integration patterns
- `BUILD_CHECKLIST.md` - Sequential implementation tasks
- `DECISION_MATRIX.md` - Pre-approved patterns

---

## Agent Notes Section

*This section reserved for agent to add architectural insights discovered during implementation*

---

**Last Updated:** 2026-02-06
**Status:** Ready for Implementation
**Next Action:** Begin Milestone 1.1 (Project Setup)
