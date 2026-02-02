import { Command } from 'commander'
import { initCommand } from './commands/init.js'
import { installCommand } from './commands/install.js'
import { addCommand } from './commands/add.js'
import { removeCommand } from './commands/remove.js'
import { listCommand } from './commands/list.js'
import { updateCommand } from './commands/update.js'

const program = new Command()

program
  .name('skillm')
  .description('Declarative skills manager for AI coding assistants')
  .version('0.1.0')

program
  .command('init')
  .description('Initialize skills.yaml configuration')
  .action(initCommand)

program
  .command('install')
  .description('Install all skills from configuration')
  .option('-t, --target <path>', 'Override target directory')
  .option('-c, --config <path>', 'Path to config file')
  .action(installCommand)

program
  .command('add [source]')
  .description('Add skills from a source repository')
  .action(addCommand)

program
  .command('remove [target]')
  .alias('rm')
  .description('Remove a skill or repo (interactive if no target specified)')
  .action(removeCommand)

program
  .command('list')
  .alias('ls')
  .description('List configured and installed skills')
  .action(listCommand)

program
  .command('update')
  .alias('up')
  .description('Update all skills to latest version')
  .action(updateCommand)

program.parse()
