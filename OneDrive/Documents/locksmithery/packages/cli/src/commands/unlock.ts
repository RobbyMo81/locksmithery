import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function unlockCommand() {
  const vaultPath = getVaultPath();

  const password = await promptPassword('Enter master password:');
  const spinner = ora('Unlocking vault...').start();

  try {
    const vault = new Vault(vaultPath);
    await vault.unlock(password);
    spinner.succeed(chalk.green('Vault unlocked successfully.'));
  } catch (error) {
    spinner.fail(chalk.red(`Failed to unlock vault: ${error instanceof Error ? error.message : 'Invalid password'}`));
    process.exit(1);
  }
}
