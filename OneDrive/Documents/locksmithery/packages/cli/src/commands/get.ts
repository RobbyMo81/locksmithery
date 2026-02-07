import { Vault } from '@llm-vault/core';
import chalk from 'chalk';
import ora from 'ora';
import { getVaultPath, promptPassword } from '../utils/helpers.js';

export async function getCommand(domain: string) {
  const vaultPath = getVaultPath();

  const masterPassword = await promptPassword('Enter master password to unlock vault:');
  const vault = new Vault(vaultPath);

  try {
    await vault.unlock(masterPassword);
  } catch (error) {
    console.log(chalk.red('Error: Invalid master password.'));
    process.exit(1);
  }

  const spinner = ora('Retrieving credential...').start();

  try {
    const credential = await vault.get(domain);
    if (!credential) {
      spinner.fail(chalk.yellow(`No credential found for domain: ${domain}`));
      return;
    }

    spinner.succeed(chalk.green(`Credential found for ${domain}`));
    console.log('\n' + chalk.bold('Credential Details:'));
    console.log(`${chalk.blue('Domain:')}   ${credential.domain}`);
    console.log(`${chalk.blue('Username:')} ${credential.username}`);
    console.log(`${chalk.blue('Password:')} ${credential.password}`);
    console.log(`${chalk.blue('ID:')}       ${credential.id}`);
    console.log('');
  } catch (error) {
    spinner.fail(chalk.red(`Failed to retrieve credential: ${error instanceof Error ? error.message : 'Unknown error'}`));
    process.exit(1);
  }
}
