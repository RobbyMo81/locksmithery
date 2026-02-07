import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Vault } from '../src/vault.js';
import * as fs from 'fs/promises';
import { existsSync } from 'fs';
import * as path from 'path';

const TEST_VAULT_PATH = './test.vault.encrypted';

describe('Vault Integration', () => {
  beforeEach(async () => {
    if (existsSync(TEST_VAULT_PATH)) {
      await fs.unlink(TEST_VAULT_PATH);
    }
  });

  afterEach(async () => {
    if (existsSync(TEST_VAULT_PATH)) {
      await fs.unlink(TEST_VAULT_PATH);
    }
  });

  it('should initialize a new vault', async () => {
    const vault = new Vault(TEST_VAULT_PATH);
    await vault.init('master-password');

    expect(existsSync(TEST_VAULT_PATH)).toBe(true);
    expect(vault.getIsUnlocked()).toBe(true);
  });

  it('should lock and unlock the vault', async () => {
    const vault = new Vault(TEST_VAULT_PATH);
    await vault.init('master-password');

    vault.lock();
    expect(vault.getIsUnlocked()).toBe(false);

    await vault.unlock('master-password');
    expect(vault.getIsUnlocked()).toBe(true);
  });

  it('should fail unlock with wrong password', async () => {
    const vault = new Vault(TEST_VAULT_PATH);
    await vault.init('master-password');

    // Add a credential so unlock can verify the password
    await vault.add({
      domain: 'test.com',
      username: 'user',
      password: 'password123'
    });

    vault.lock();

    const secondVault = new Vault(TEST_VAULT_PATH);
    await expect(secondVault.unlock('wrong-password')).rejects.toThrow();
  });

  it('should perform CRUD operations on credentials', async () => {
    const vault = new Vault(TEST_VAULT_PATH);
    await vault.init('master-password');

    // CREATE
    const id = await vault.add({
      domain: 'github.com',
      username: 'robby',
      password: 'secure-password'
    });
    expect(id).toBeDefined();

    // READ
    const cred = await vault.get('github.com');
    expect(cred).not.toBeNull();
    expect(cred?.username).toBe('robby');
    expect(cred?.password).toBe('secure-password');

    // LIST
    const list = await vault.list();
    expect(list.length).toBe(1);
    expect(list[0].domain).toBe('github.com');
    expect((list[0] as any).password).toBeUndefined();

    // UPDATE
    await vault.update(id, { password: 'new-password' });
    const updatedCred = await vault.get('github.com');
    expect(updatedCred?.password).toBe('new-password');

    // DELETE
    await vault.delete(id);
    const deletedCred = await vault.get('github.com');
    expect(deletedCred).toBeNull();
  });

  it('should fail operations when locked', async () => {
    const vault = new Vault(TEST_VAULT_PATH);
    await vault.init('master-password');
    vault.lock();

    await expect(vault.add({ domain: 'x.com', username: 'u', password: 'p' })).rejects.toThrow();
    await expect(vault.list()).rejects.toThrow();
    await expect(vault.get('x.com')).rejects.toThrow();
  });
});
