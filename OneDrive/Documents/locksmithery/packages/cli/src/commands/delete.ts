import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function deleteCommand(domain: string) {
  const vaultPath = getVaultPath();

  const masterPassword = await promptPassword('Enter master password to unlock vault:');
  const vault = new Vault(vaultPath);

  try {
    await vault.unlock(masterPassword);
  } catch (error) {
    console.log(chalk.red('Error: Invalid master password.'));
    process.exit(1);
  }

  const credential = await vault.get(domain);
  if (!credential) {
    console.log(chalk.yellow(`No credential found for domain: ${domain}`));
    return;
  }

  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Are you sure you want to delete the credential for ${domain} (${credential.username})?`,
      default: false,
    },
  ]);

  if (!confirm) {
    console.log(chalk.blue('Deletion cancelled.'));
    return;
  }

  const spinner = ora('Deleting credential...').start();

  try {
    await vault.delete(credential.id);
    spinner.succeed(chalk.green(`Credential deleted successfully for ${domain}`));
  } catch (error) {
    spinner.fail(chalk.red(`Failed to delete credential: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
