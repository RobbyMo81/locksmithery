import { VaultFile, Credential, EncryptedCredential } from './types.js';
import { readVaultFile, writeVaultFile, vaultExists } from './storage.js';
import { deriveKey, encrypt, decrypt, generateSalt } from './crypto.js';
import { randomUUID } from 'crypto';

export class Vault {
  private vaultPath: string;
  private encryptionKey: Buffer | null = null;
  private isLocked: boolean = true;
  private vaultData: VaultFile | null = null;

  constructor(vaultPath: string) {
    this.vaultPath = vaultPath;
  }

  /**
   * Returns true if the vault is currently unlocked.
   */
  public getIsUnlocked(): boolean {
    return !this.isLocked && this.encryptionKey !== null;
  }

  /**
   * Initializes a new vault with the given master password.
   * Throws if vault already exists.
   */
  public async init(masterPassword: string): Promise<void> {
    if (vaultExists(this.vaultPath)) {
      throw new Error('Vault already exists at this path');
    }

    const salt = generateSalt();
    const key = await deriveKey(masterPassword, salt);

    const initialData: VaultFile = {
      version: '1.0.0',
      salt: salt.toString('base64'),
      credentials: {},
    };

    await writeVaultFile(this.vaultPath, initialData);

    // Automatically unlock after init
    this.encryptionKey = key;
    this.vaultData = initialData;
    this.isLocked = false;
  }

  /**
   * Unlocks the vault with the master password.
   * Throws if password is incorrect.
   */
  public async unlock(masterPassword: string): Promise<void> {
    const data = await readVaultFile(this.vaultPath);
    if (!data) {
      throw new Error('Vault file not found');
    }

    const salt = Buffer.from(data.salt, 'base64');
    const key = await deriveKey(masterPassword, salt);

    // Verify key by attempting to decrypt the first credential (if any)
    const credentialIds = Object.keys(data.credentials);
    if (credentialIds.length > 0) {
      const firstId = credentialIds[0];
      const encrypted = data.credentials[firstId];
      try {
        decrypt(encrypted.encrypted, key, encrypted.iv, encrypted.authTag);
      } catch (error) {
        throw new Error('Invalid master password');
      }
    }

    this.encryptionKey = key;
    this.vaultData = data;
    this.isLocked = false;
  }

  /**
   * Locks the vault and clears sensitive data from memory.
   */
  public lock(): void {
    this.encryptionKey = null;
    this.vaultData = null;
    this.isLocked = true;
  }

  /**
   * Adds a new credential to the vault.
   * Throws if vault is locked.
   */
  public async add(
    credential: Omit<Credential, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<string> {
    if (this.isLocked || !this.encryptionKey || !this.vaultData) {
      throw new Error('Vault is locked');
    }

    const id = randomUUID();
    const now = Date.now();

    const { encrypted, iv, authTag } = encrypt(credential.password, this.encryptionKey);

    const encryptedCred: EncryptedCredential = {
      domain: credential.domain,
      username: credential.username,
      encrypted,
      iv,
      authTag,
      createdAt: now,
      updatedAt: now,
    };

    this.vaultData.credentials[id] = encryptedCred;
    await writeVaultFile(this.vaultPath, this.vaultData);

    return id;
  }

  /**
   * Retrieves a credential by domain.
   * Returns decrypted credential or null if not found.
   */
  public async get(domain: string): Promise<Credential | null> {
    if (this.isLocked || !this.encryptionKey || !this.vaultData) {
      throw new Error('Vault is locked');
    }

    const entry = Object.entries(this.vaultData.credentials).find(
      ([, cred]) => cred.domain === domain
    );

    if (!entry) {
      return null;
    }

    const [id, cred] = entry;
    const password = decrypt(cred.encrypted, this.encryptionKey, cred.iv, cred.authTag);

    return {
      id,
      domain: cred.domain,
      username: cred.username,
      password,
      createdAt: cred.createdAt,
      updatedAt: cred.updatedAt,
    };
  }

  /**
   * Lists all credentials metadata.
   * Does NOT return passwords.
   */
  public async list(): Promise<Array<Omit<Credential, 'password'>>> {
    if (this.isLocked || !this.encryptionKey || !this.vaultData) {
      throw new Error('Vault is locked');
    }

    return Object.entries(this.vaultData.credentials).map(([id, cred]) => ({
      id,
      domain: cred.domain,
      username: cred.username,
      createdAt: cred.createdAt,
      updatedAt: cred.updatedAt,
    }));
  }

  /**
   * Updates an existing credential by ID.
   */
  public async update(id: string, updates: Partial<Credential>): Promise<void> {
    if (this.isLocked || !this.encryptionKey || !this.vaultData) {
      throw new Error('Vault is locked');
    }

    const cred = this.vaultData.credentials[id];
    if (!cred) {
      throw new Error(`Credential with ID ${id} not found`);
    }

    if (updates.domain) cred.domain = updates.domain;
    if (updates.username) cred.username = updates.username;

    if (updates.password) {
      const { encrypted, iv, authTag } = encrypt(updates.password, this.encryptionKey);
      cred.encrypted = encrypted;
      cred.iv = iv;
      cred.authTag = authTag;
    }

    cred.updatedAt = Date.now();

    await writeVaultFile(this.vaultPath, this.vaultData);
  }

  /**
   * Deletes a credential by ID.
   */
  public async delete(id: string): Promise<void> {
    if (this.isLocked || !this.encryptionKey || !this.vaultData) {
      throw new Error('Vault is locked');
    }

    if (!this.vaultData.credentials[id]) {
      throw new Error(`Credential with ID ${id} not found`);
    }

    delete this.vaultData.credentials[id];
    await writeVaultFile(this.vaultPath, this.vaultData);
  }
}
