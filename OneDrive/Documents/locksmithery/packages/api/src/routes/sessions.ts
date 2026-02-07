import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';
import { z } from 'zod';
import { globalSessionManager } from '../session-manager.js';
import { globalVault } from './auth.js';

const router = Router();

const requestSchema = z.object({
  domain: z.string().min(1),
  agentId: z.string().min(1),
});

const tokenSchema = z.object({
  sessionToken: z.string().uuid(),
});

/**
 * POST /api/sessions/request
 * Creates a time-limited session token for a domain.
 */
router.post('/request', authenticate, validate(requestSchema), async (req, res, next) => {
  try {
    if (!globalVault.getIsUnlocked()) {
      return res.status(403).json({
        success: false,
        error: { code: 'VAULT_LOCKED', message: 'Vault is locked' },
      });
    }

    const { domain, agentId } = req.body;
    const credential = await globalVault.get(domain);

    if (!credential) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Credential not found' },
      });
    }

    const session = globalSessionManager.createSession(credential.id, domain, agentId);

    res.json({
      success: true,
      sessionToken: session.tokenId,
      expiresAt: session.expiresAt,
      domain: session.domain,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/sessions/validate
 * Validates a session token.
 */
router.post('/validate', validate(tokenSchema), (req, res) => {
  const { sessionToken } = req.body;
  const session = globalSessionManager.validateSession(sessionToken);

  if (!session) {
    return res.json({ success: true, valid: false });
  }

  res.json({
    success: true,
    valid: true,
    domain: session.domain,
    expiresIn: Math.max(0, session.expiresAt - Date.now()),
  });
});

/**
 * POST /api/sessions/use
 * Retrieves the actual credential using a session token.
 * SECURITY: This should only be accessible by the automation layer.
 */
router.post('/use', validate(tokenSchema), async (req, res, next) => {
  try {
    const { sessionToken } = req.body;
    const session = globalSessionManager.validateSession(sessionToken);

    if (!session) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Token is invalid or expired' },
      });
    }

    if (!globalVault.getIsUnlocked()) {
      return res.status(403).json({
        success: false,
        error: { code: 'VAULT_LOCKED', message: 'Vault is locked' },
      });
    }

    const credential = await globalVault.get(session.domain);
    if (!credential) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Credential no longer exists' },
      });
    }

    // Single-use token: revoke after use
    globalSessionManager.revokeSession(sessionToken);

    res.json({
      success: true,
      username: credential.username,
      password: credential.password,
    });
  } catch (error) {
    next(error);
  }
});

// Automatic cleanup every 60 seconds
setInterval(() => {
  globalSessionManager.cleanup();
}, 60000);

export default router;
