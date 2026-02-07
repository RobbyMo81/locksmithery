# Decision Matrix - Pre-Approved Patterns

**Purpose:** Fast decisions without escalation
**Updates:** Add patterns as they emerge from ISSUES_LOG
**Usage:** Check here BEFORE making decisions

---

## Dependency Selection

### Crypto Libraries
| Need | Approved Package | Rationale |
|------|-----------------|-----------|
| Key Derivation | `argon2` | Node-gyp version, better platform compatibility |
| Encryption | Node.js `crypto` | Built-in, zero dependencies, well-tested |
| Hashing | Node.js `crypto` | Built-in, sufficient for our needs |
| Random Generation | Node.js `crypto` | Cryptographically secure, built-in |

**Fallback:** If `argon2` native module fails, document in ISSUES_LOG and escalate

### CLI Libraries
| Need | Approved Package | Rationale |
|------|-----------------|-----------|
| Argument Parsing | `commander` | Simple, well-documented, 40M+ downloads/week |
| Interactive Prompts | `inquirer` | Battle-tested, rich features |
| Terminal Colors | `chalk` | Ubiquitous, tiny footprint |
| Spinners/Progress | `ora` | Clean API, good UX |

### API Libraries
| Need | Approved Package | Rationale |
|------|-----------------|-----------|
| Web Framework | `express` | Industry standard, extensive middleware |
| Validation | `zod` | TypeScript-first, great DX, type inference |
| JWT | `jsonwebtoken` | Standard implementation |
| Rate Limiting | `express-rate-limit` | Simple, effective |
| Security Headers | `helmet` | Express middleware, comprehensive |
| CORS | `cors` | Standard middleware |

### Testing Libraries
| Need | Approved Package | Rationale |
|------|-----------------|-----------|
| Test Runner | `vitest` | Fast, TypeScript native, good API |
| Assertions | Built-in vitest | Sufficient for unit tests |

---

## File Format Choices

### Configuration Files
| Type | Format | Example |
|------|--------|---------|
| Package config | JSON | `package.json` |
| TypeScript config | JSON with comments | `tsconfig.json` |
| Build config | TS/JS | `tsup.config.ts` |
| Workspace config | YAML | `pnpm-workspace.yaml` |
| Agent docs | Markdown | `.agent/*.md` |

### Data Storage
| Type | Format | Rationale |
|------|--------|-----------|
| Vault data | Encrypted JSON | Simple, auditable, portable |
| Session tokens | In-memory Map | Ephemeral, no persistence needed |
| Logs | JSONL or text | Streamable, parseable |
| Config | JSON | Standard, TypeScript support |

---

## Error Handling Patterns

### API Errors
```typescript
// Pattern: Wrap async handlers
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

app.get('/api/endpoint', asyncHandler(async (req, res) => {
  // Implementation
}));

// Pattern: Centralized error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Internal server error'
    }
  });
});
```

### Crypto Errors
```typescript
// Pattern: Explicit error types
class DecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecryptionError';
  }
}

// Pattern: Try-catch with specific handling
try {
  return decrypt(data, key);
} catch (err) {
  if (err instanceof DecryptionError) {
    throw new Error('Invalid password or corrupted data');
  }
  throw err;
}
```

### CLI Errors
```typescript
// Pattern: User-friendly messages
import chalk from 'chalk';

try {
  await vault.unlock(password);
} catch (err) {
  console.error(chalk.red('❌ Failed to unlock vault'));
  console.error(chalk.yellow('Hint: Check your master password'));
  process.exit(1);
}
```

---

## Code Organization Patterns

### Module Structure
```typescript
// Pattern: Named exports for related functions
export const crypto = {
  deriveKey,
  encrypt,
  decrypt,
  generateIV,
  generateSalt
};

// Pattern: Class for stateful objects
export class Vault {
  private isLocked: boolean = true;
  private encryptionKey: Buffer | null = null;

  public async unlock(password: string): Promise<void> { }
  public async add(credential: Credential): Promise<void> { }
  public lock(): void { }
}
```

### Type Organization
```typescript
// Pattern: Co-locate types with implementation
// packages/core/src/types.ts
export interface Credential {
  id: string;
  domain: string;
  username: string;
  password: string;
  notes?: string;
  tags?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface VaultFile {
  version: string;
  salt: string;
  credentials: Record<string, EncryptedCredential>;
}

export type CredentialId = string;
```

### Zod Schemas for Validation
```typescript
// Pattern: Zod schemas mirror TypeScript types
import { z } from 'zod';

export const CredentialSchema = z.object({
  domain: z.string().url(),
  username: z.string().min(1),
  password: z.string().min(1),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional()
});

// Use for validation
export type CredentialInput = z.infer<typeof CredentialSchema>;
```

---

## Testing Patterns

### Unit Test Structure
```typescript
// Pattern: Describe-it blocks with clear hierarchy
describe('crypto', () => {
  describe('deriveKey', () => {
    it('should generate 32-byte key from password', async () => {
      const key = await crypto.deriveKey('password123', salt);
      expect(key).toHaveLength(32);
    });

    it('should be deterministic with same inputs', async () => {
      const salt = crypto.generateSalt();
      const key1 = await crypto.deriveKey('password', salt);
      const key2 = await crypto.deriveKey('password', salt);
      expect(key1).toEqual(key2);
    });

    it('should produce different keys for different passwords', async () => {
      const salt = crypto.generateSalt();
      const key1 = await crypto.deriveKey('password1', salt);
      const key2 = await crypto.deriveKey('password2', salt);
      expect(key1).not.toEqual(key2);
    });
  });
});
```

### Integration Test Pattern
```typescript
// Pattern: Setup/teardown with temp vault
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { Vault } from '../src/vault';

describe('Vault integration', () => {
  let vault: Vault;
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync('/tmp/vault-test-');
    vault = new Vault(path.join(tempDir, 'test.vault'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('should complete full lifecycle', async () => {
    await vault.init('password123');
    await vault.unlock('password123');

    const credId = await vault.add({
      domain: 'github.com',
      username: 'user@example.com',
      password: 'secret'
    });

    const cred = await vault.get('github.com');
    expect(cred).toBeDefined();
    expect(cred?.password).toBe('secret');

    vault.lock();
    await expect(vault.get('github.com')).rejects.toThrow();
  });
});
```

---

## API Design Patterns

### REST Endpoints
```
Pattern: Resource-based naming
✅ GET    /api/credentials
✅ GET    /api/credentials/:domain
✅ POST   /api/credentials
✅ PUT    /api/credentials/:id
✅ DELETE /api/credentials/:id

❌ GET /api/getCredentials
❌ POST /api/createNewCredential
```

### Response Format
```typescript
// Pattern: Consistent success response
{
  "success": true,
  "data": { ... }
}

// Pattern: Consistent error response
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Session token has expired"
  }
}
```

### Middleware Order
```typescript
// Pattern: Security → Parsing → Rate Limiting → Auth → Routes → Error
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(rateLimiter);
// Routes with auth middleware
app.use(errorHandler);
```

---

## TypeScript Patterns

### Strict Mode Configuration
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

### Type Guard Pattern
```typescript
// Pattern: Type guards for runtime validation
function isCredential(obj: unknown): obj is Credential {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'id' in obj &&
    'domain' in obj &&
    'username' in obj &&
    'password' in obj
  );
}

// Usage
if (isCredential(data)) {
  // TypeScript knows data is Credential here
  console.log(data.domain);
}
```

---

## Async Patterns

### Async/Await (Preferred)
```typescript
// ✅ Use async/await
async function unlockVault(password: string): Promise<void> {
  const key = await crypto.deriveKey(password, salt);
  const valid = await validateKey(key);
  if (!valid) {
    throw new Error('Invalid password');
  }
}
```

### Promise Chains (Avoid)
```typescript
// ❌ Don't use promise chains
function unlockVault(password: string): Promise<void> {
  return crypto.deriveKey(password, salt)
    .then(key => validateKey(key))
    .then(valid => {
      if (!valid) throw new Error('Invalid password');
    });
}
```

---

## File Naming Conventions

### Source Files
```
kebab-case.ts         // Multiple words
lowercase.ts          // Single word
PascalCase.ts         // Classes (if file exports single class)
```

### Test Files
```
module-name.test.ts   // Unit tests
module-name.spec.ts   // Integration tests
```

### Configuration Files
```
tsconfig.json
package.json
tsup.config.ts
vitest.config.ts
```

---

## Environment Variables

### Pattern: Env Variable Access
```typescript
// Pattern: Centralized config with defaults
export const config = {
  vaultPath: process.env.VAULT_PATH || '~/.llm-vault/vault.encrypted',
  apiPort: parseInt(process.env.API_PORT || '3000', 10),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  sessionTTL: parseInt(process.env.SESSION_TTL || '900', 10), // 15 min
  nodeEnv: process.env.NODE_ENV || 'development'
};

// Pattern: Validation on startup
if (config.nodeEnv === 'production' && config.jwtSecret === 'dev-secret-change-in-production') {
  throw new Error('JWT_SECRET must be set in production');
}
```

---

## When to Deviate

### Override Decision Matrix If:

1. **Security Concern** - If pattern has vulnerability, fix first, document later
2. **Performance Issue** - If pattern causes >2x slowdown, optimize and document
3. **Platform Incompatibility** - If pattern fails on target platform, find alternative
4. **Better Pattern Emerges** - If superior approach discovered, update matrix

### Process to Deviate:

1. Document reason in AGENT_MEMORY.md
2. Note what pattern was overridden
3. Explain new approach and why it's better
4. Update DECISION_MATRIX.md with new pattern
5. Update ISSUES_LOG.md if problem was encountered
6. Commit with clear message explaining change

---

## Pattern Discovery

### Adding New Patterns:

When you discover a pattern worth documenting:

1. **Identify the Pattern**
   - What problem does it solve?
   - When should it be used?
   - What are the alternatives?

2. **Document the Pattern**
   - Add to appropriate section in this file
   - Include code example
   - Explain rationale
   - Note any gotchas

3. **Update AGENT_MEMORY.md**
   - Add note about pattern discovery
   - Reference this file for details

4. **Commit the Change**
   ```
   docs(decision-matrix): add pattern for [X]

   Discovered during [task]. This pattern solves [problem]
   by [approach]. Alternative approaches [A, B] were considered
   but [reason for choosing this pattern].
   ```

---

## Remember

### This is a Living Document

As you encounter new decisions and patterns, update this matrix. Every pattern you document here saves decision time for future agents.

### Patterns Over Rules

These are proven patterns, not rigid rules. If you find a better way, document it here and explain why it's better.

### Context Matters

Not every pattern fits every situation. Use judgment. When in doubt, document your reasoning.

---

**Last Updated:** 2026-02-06
**Total Patterns:** 25+
**Status:** Active Reference
**Next Review:** After Milestone 1 Complete
