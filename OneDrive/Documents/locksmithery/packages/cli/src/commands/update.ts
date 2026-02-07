import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function updateCommand(domain: string) {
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

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'field',
      message: `What would you like to update for ${domain}?`,
      choices: [
        { name: 'Username', value: 'username' },
        { name: 'Password', value: 'password' },
        { name: 'Cancel', value: 'cancel' },
      ],
    },
  ]);

  if (answers.field === 'cancel') {
    return;
  }

  let newValue: string;
  if (answers.field === 'password') {
    newValue = await promptPassword('Enter new password:');
    const confirm = await promptPassword('Confirm new password:');
    if (newValue !== confirm) {
      console.log(chalk.red('Error: Passwords do not match.'));
      return;
    }
  } else {
    const result = await inquirer.prompt([
      {
        type: 'input',
        name: 'value',
        message: `Enter new ${answers.field}:`,
        default: (credential as any)[answers.field],
      },
    ]);
    newValue = result.value;
  }

  const spinner = ora('Updating credential...').start();

  try {
    await vault.update(credential.id, { [answers.field]: newValue });
    spinner.succeed(chalk.green(`Credential updated successfully for ${domain}`));
  } catch (error) {
    spinner.fail(chalk.red(`Failed to update credential: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
