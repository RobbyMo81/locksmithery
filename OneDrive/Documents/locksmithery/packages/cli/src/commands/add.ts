import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function addCommand(domain: string) {
  const vaultPath = getVaultPath();

  const masterPassword = await promptPassword('Enter master password to unlock vault:');
  const vault = new Vault(vaultPath);

  try {
    await vault.unlock(masterPassword);
  } catch (error) {
    console.log(chalk.red('Error: Invalid master password.'));
    process.exit(1);
  }

  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'username',
      message: 'Enter username:',
      validate: (input) => input.length > 0 || 'Username is required',
    },
    {
      type: 'password',
      name: 'password',
      message: 'Enter password:',
      mask: '*',
      validate: (input) => input.length > 0 || 'Password is required',
    },
  ]);

  const spinner = ora('Adding credential...').start();

  try {
    const id = await vault.add({
      domain,
      username: answers.username,
      password: answers.password,
    });
    spinner.succeed(chalk.green(`Credential added successfully for ${domain} (ID: ${id})`));
  } catch (error) {
    spinner.fail(chalk.red(`Failed to add credential: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
