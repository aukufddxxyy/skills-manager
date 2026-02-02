import { select, input, checkbox } from '@inquirer/prompts'
import { configExists, writeConfig, type SkillmConfig, type SourceConfig } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { listAvailableSkills } from '../core/skills.js'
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

  const sources: SourceConfig[] = []
  let addMore = true

  while (addMore) {
    const repo = await input({
      message: 'Enter skills source repository (owner/repo):',
      default: sources.length === 0 ? 'anthropics/opencode-skills' : undefined,
    })

    if (!repo) break

    logger.dim('Fetching available skills...')
    
    let repoDir: string
    try {
      repoDir = await ensureRepo(repo)
    } catch (err) {
      logger.error(err instanceof Error ? err.message : String(err))
      continue
    }

    const availableSkills = await listAvailableSkills(repoDir)
    
    if (availableSkills.length === 0) {
      logger.warn(`No skills found in ${repo}`)
      continue
    }

    const selectedSkills = await checkbox({
      message: `Select skills from ${repo}:`,
      choices: availableSkills.map(s => ({ name: s.name, value: s.name })),
    })

    if (selectedSkills.length > 0) {
      sources.push({ repo, skills: selectedSkills })
      logger.success(`Added ${selectedSkills.length} skill(s) from ${repo}`)
    }

    addMore = await select({
      message: 'Add another source?',
      choices: [
        { name: 'No, finish setup', value: false },
        { name: 'Yes, add another source', value: true },
      ],
    })
  }

  const config: SkillmConfig = {
    target,
    sources,
  }

  await writeConfig(config)
  logger.success(`Created skills.yaml`)
  
  if (sources.length > 0) {
    const totalSkills = sources.reduce((sum, s) => sum + s.skills.length, 0)
    logger.dim(`\nConfigured ${totalSkills} skill(s) from ${sources.length} source(s)`)
  }
  
  logger.dim(`\nNext steps:`)
  logger.dim(`  skm install            Install all skills`)
  logger.dim(`  skm add <skill>        Add a skill from a source`)
}
