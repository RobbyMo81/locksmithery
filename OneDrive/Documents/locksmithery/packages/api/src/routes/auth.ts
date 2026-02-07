import { Router } from 'express';
import { Vault } from '@llm-vault/core';
import { generateToken } from '../auth/jwt.js';
import { validate } from '../middleware/validation.js';
import { z } from 'zod';
import * as path from 'path';
import * as os from 'os';

const router = Router();

// Simple vault instance management for the API
export function getActiveVaultPath() {
  return process.env.VAULT_PATH || path.join(os.homedir(), '.llm-vault', 'vault.encrypted');
}

// In a real production app, this might be handled more robustly
export let globalVault = new Vault(getActiveVaultPath());

/**
 * Helper to reset vault instance (useful for tests)
 */
export function resetGlobalVault(newPath?: string) {
  if (newPath) process.env.VAULT_PATH = newPath;
  globalVault = new Vault(getActiveVaultPath());
}

const unlockSchema = z.object({
  password: z.string().min(1),
});

/**
 * POST /api/auth/unlock
 * Unlocks the vault and returns a JWT session token.
 */
router.post('/unlock', validate(unlockSchema), async (req, res, next) => {
  try {
    const { password } = req.body;
    await globalVault.unlock(password);

    const token = generateToken({
      unlocked: true,
      timestamp: Date.now(),
    });

    res.json({
      success: true,
      token,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_PASSWORD',
        message: 'Invalid master password or vault not found',
      },
    });
  }
});

/**
 * POST /api/auth/lock
 * Locks the vault and invalidates the session.
 */
router.post('/lock', (req, res) => {
  globalVault.lock();
  res.json({
    success: true,
    message: 'Vault locked successfully',
  });
});

export default router;
