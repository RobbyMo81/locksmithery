import { Vault, vaultExists } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function initCommand() {
  const vaultPath = getVaultPath();

  if (vaultExists(vaultPath)) {
    console.log(chalk.red(`Error: Vault already exists at ${vaultPath}`));
    process.exit(1);
  }

  console.log(chalk.blue('Initialising new LLM Vault...'));

  const password = await promptPassword('Set your master password:');
  const confirm = await promptPassword('Confirm your master password:');

  if (password !== confirm) {
    console.log(chalk.red('Error: Passwords do not match.'));
    process.exit(1);
  }

  const spinner = ora('Creating encrypted vault...').start();

  try {
    const vault = new Vault(vaultPath);
    await vault.init(password);
    spinner.succeed(chalk.green(`Vault successfully created at ${vaultPath}`));
  } catch (error) {
    spinner.fail(chalk.red(`Failed to initialize vault: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
