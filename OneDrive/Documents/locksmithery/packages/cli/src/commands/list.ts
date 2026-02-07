import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import { getVaultPath, promptPassword, formatTable } from '../utils/helpers.js';

export async function listCommand() {
  const vaultPath = getVaultPath();

  const masterPassword = await promptPassword('Enter master password to unlock vault:');
  const vault = new Vault(vaultPath);

  try {
    await vault.unlock(masterPassword);
  } catch (error) {
    console.log(chalk.red('Error: Invalid master password.'));
    process.exit(1);
  }

  const spinner = ora('Fetching credentials...').start();

  try {
    const credentials = await vault.list();
    spinner.stop();

    console.log(chalk.blue('\nStored Credentials:'));
    formatTable(credentials);
  } catch (error) {
    spinner.fail(chalk.red(`Failed to list credentials: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
