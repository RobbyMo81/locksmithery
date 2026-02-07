import chalk from 'chalk';

export async function lockCommand() {
  // In a stateless CLI, the vault is locked by default between commands.
  // This command serves as a confirmation and future-proofing for session management.
  console.log(chalk.green('Vault is secured.'));
}
