import * as path from 'path';
import * as os from 'os';
import inquirer from 'inquirer';
import chalk from 'chalk';

/**
 * Returns the default path for the vault file.
 */
export function getVaultPath(): string {
  if (process.env.VAULT_PATH) {
    return path.resolve(process.env.VAULT_PATH);
  }
  const homeDir = os.homedir();
  return path.join(homeDir, '.llm-vault', 'vault.encrypted');
}

/**
 * Prompts the user for a password with hidden input.
 */
export async function promptPassword(message: string): Promise<string> {
  const result = await inquirer.prompt([
    {
      type: 'password',
      name: 'password',
      message: message,
      mask: '*',
    },
  ]);
  return result.password;
}

/**
 * Simple table formatter for credential listing.
 */
export function formatTable(data: any[]): void {
  if (data.length === 0) {
    console.log(chalk.yellow('No credentials found.'));
    return;
  }

  console.log('\n' + chalk.bold('Domain'.padEnd(30) + 'Username'.padEnd(30) + 'Created At'));
  console.log('-'.repeat(80));

  data.forEach((item) => {
    const date = new Date(item.createdAt).toLocaleDateString();
    console.log(
      item.domain.padEnd(30) +
      item.username.padEnd(30) +
      date
    );
  });
  console.log('');
}
