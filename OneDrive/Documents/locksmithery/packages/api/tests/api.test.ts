import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/server.js';
import { globalVault, resetGlobalVault } from '../src/routes/auth.js';
import * as fs from 'fs/promises';
import { existsSync } from 'fs';

describe('API End-to-End', () => {
  const TEST_VAULT_PATH = './api-test.vault.encrypted';

  beforeEach(async () => {
    if (existsSync(TEST_VAULT_PATH)) {
      await fs.unlink(TEST_VAULT_PATH);
    }
    resetGlobalVault(TEST_VAULT_PATH);
    // Re-initialize vault for testing
    await globalVault.init('test-pass');
  });

  afterEach(async () => {
    globalVault.lock();
    if (existsSync(TEST_VAULT_PATH)) {
      await fs.unlink(TEST_VAULT_PATH).catch(() => {});
    }
  });

  it('should health check', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('should unlock and list credentials', async () => {
    // 1. Unlock
    const unlockRes = await request(app)
      .post('/api/auth/unlock')
      .send({ password: 'test-pass' });

    expect(unlockRes.status).toBe(200);
    const token = unlockRes.body.token;

    // 2. Add a credential via globalVault directly
    await globalVault.add({ domain: 'test.com', username: 'user', password: 'secret-password' });

    // 3. List credentials
    const listRes = await request(app)
      .get('/api/credentials')
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.credentials.length).toBe(1);
    expect(listRes.body.credentials[0].domain).toBe('test.com');
  });

  it('should handle session tokens', async () => {
    // 1. Unlock
    const unlockRes = await request(app)
      .post('/api/auth/unlock')
      .send({ password: 'test-pass' });
    const token = unlockRes.body.token;

    // 2. Add credential
    await globalVault.add({ domain: 'github.com', username: 'rob', password: 'pwd' });

    // 3. Request session token
    const sessReqRes = await request(app)
      .post('/api/sessions/request')
      .set('Authorization', `Bearer ${token}`)
      .send({ domain: 'github.com', agentId: 'test-agent' });

    expect(sessReqRes.status).toBe(200);
    const sessionToken = sessReqRes.body.sessionToken;

    // 4. Validate session token
    const valRes = await request(app)
      .post('/api/sessions/validate')
      .send({ sessionToken });

    expect(valRes.status).toBe(200);
    expect(valRes.body.valid).toBe(true);

    // 5. Use session token (retrieves password)
    const useRes = await request(app)
      .post('/api/sessions/use')
      .send({ sessionToken });

    expect(useRes.status).toBe(200);
    expect(useRes.body.password).toBe('pwd');

    // 6. Verify token is revoked (single use)
    const valRes2 = await request(app)
      .post('/api/sessions/validate')
      .send({ sessionToken });
    expect(valRes2.body.valid).toBe(false);
  });
});
