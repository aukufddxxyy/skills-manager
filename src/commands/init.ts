import { select, input } from '@inquirer/prompts'
import { configExists, writeConfig, type SkillmConfig } from '../core/config.js'
import { logger } from '../utils/logger.js'

const TARGET_PRESETS = [
  { name: 'OpenCode (.opencode/skills)', value: '.opencode/skills' },
  { name: 'Claude Code (.claude/commands)', value: '.claude/commands' },
  { name: 'Cursor (.cursor/skills)', value: '.cursor/skills' },
  { name: 'Custom path...', value: '__custom__' },
]

export async function initCommand(): Promise<void> {
  if (await configExists()) {
    logger.warn('skills.yaml already exists')
    return
  }

  logger.info('Initializing skillm configuration...\n')

  const targetChoice = await select({
    message: 'Select target directory:',
    choices: TARGET_PRESETS,
  })

  let target: string
  if (targetChoice === '__custom__') {
    target = await input({
      message: 'Enter custom target path:',
      default: '.skills',
    })
  } else {
    target = targetChoice
  }

  const source = await input({
    message: 'Enter skills source repository (owner/repo):',
    default: 'anthropics/opencode-skills',
  })

  const config: SkillmConfig = {
    target,
    source,
    skills: [],
  }

  await writeConfig(config)
  logger.success(`Created skills.yaml`)
  logger.dim(`\nNext steps:`)
  logger.dim(`  skm add <skill-name>   Add a skill`)
  logger.dim(`  skm install            Install all skills`)
}
