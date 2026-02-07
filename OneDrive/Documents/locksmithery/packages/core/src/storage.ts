import * as fs from 'fs/promises';
import { existsSync } from 'fs';
import * as path from 'path';
import { VaultFile } from './types.js';

/**
 * Reads a vault file from disk.
 * Returns null if the file doesn't exist.
 */
export async function readVaultFile(filePath: string): Promise<VaultFile | null> {
  if (!vaultExists(filePath)) {
    return null;
  }

  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data) as VaultFile;
  } catch (error) {
    console.error(`Error reading vault file at ${filePath}:`, error);
    throw new Error('Failed to read vault file');
  }
}

/**
 * Writes a vault file to disk.
 * Creates parent directories if they don't exist.
 */
export async function writeVaultFile(filePath: string, data: VaultFile): Promise<void> {
  try {
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing vault file to ${filePath}:`, error);
    throw new Error('Failed to write vault file');
  }
}

/**
 * Checks if a vault file exists at the given path.
 */
export function vaultExists(filePath: string): boolean {
  return existsSync(filePath);
}
