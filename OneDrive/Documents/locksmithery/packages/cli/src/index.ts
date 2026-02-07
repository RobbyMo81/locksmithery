#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { initCommand } from './commands/init.js';
import { unlockCommand } from './commands/unlock.js';
import { addCommand } from './commands/add.js';
import { getCommand } from './commands/get.js';
import { listCommand } from './commands/list.js';
import { updateCommand } from './commands/update.js';
import { deleteCommand } from './commands/delete.js';
import { lockCommand } from './commands/lock.js';

const program = new Command();

program
  .name('vault')
  .description('LLM Vault - Secure password manager for autonomous agents')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize a new encrypted vault')
  .action(initCommand);

program
  .command('unlock')
  .description('Verify master password and unlock vault')
  .action(unlockCommand);

program
  .command('add')
  .description('Add a new credential to the vault')
  .argument('<domain>', 'Domain for the credential (e.g., github.com)')
  .action(addCommand);

program
  .command('get')
  .description('Retrieve a credential from the vault')
  .argument('<domain>', 'Domain to retrieve')
  .action(getCommand);

program
  .command('list')
  .description('List all credentials in the vault')
  .action(listCommand);

program
  .command('update')
  .description('Update an existing credential')
  .argument('<domain>', 'Domain to update')
  .action(updateCommand);

program
  .command('delete')
  .description('Delete a credential from the vault')
  .argument('<domain>', 'Domain to delete')
  .action(deleteCommand);

program
  .command('lock')
  .description('Lock the vault (default state)')
  .action(lockCommand);

program
  .command('status')
  .description('Check vault status')
  .action(() => {
    console.log(chalk.blue('LLM Vault CLI is running. Use --help for commands.'));
  });

program.parse();
