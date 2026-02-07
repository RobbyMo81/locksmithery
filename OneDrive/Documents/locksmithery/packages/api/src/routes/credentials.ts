import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { globalVault } from './auth.js';

const router = Router();

/**
 * GET /api/credentials
 * Lists all credentials (metadata only).
 */
router.get('/', authenticate, async (req, res, next) => {
  try {
    if (!globalVault.getIsUnlocked()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'VAULT_LOCKED',
          message: 'Vault must be unlocked before accessing credentials',
        },
      });
    }

    const credentials = await globalVault.list();
    res.json({
      success: true,
      credentials,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/credentials/:domain
 * Retrieves metadata for a specific domain.
 * Note: Does NOT return the password.
 */
router.get('/:domain', authenticate, async (req, res, next) => {
  try {
    if (!globalVault.getIsUnlocked()) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'VAULT_LOCKED',
          message: 'Vault must be unlocked before accessing credentials',
        },
      });
    }

    const { domain } = req.params;
    const credential = await globalVault.get(domain);

    if (!credential) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `No credential found for domain: ${domain}`,
        },
      });
    }

    // Remove password before returning
    const { password, ...metadata } = credential;

    res.json({
      success: true,
      credential: metadata,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
