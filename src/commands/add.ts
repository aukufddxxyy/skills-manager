import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { select, checkbox, input } from '@inquirer/prompts'
import { readConfig, addSkillToSource, getAllSkills } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { installSkill, listAvailableSkills } from '../core/skills.js'
import { logger } from '../utils/logger.js'

interface AddOptions {
  source?: string
}

export async function addCommand(skillName: string | undefined, options: AddOptions): Promise<void> {
  const config = await readConfig()

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  let repo: string
  
  if (options.source) {
    repo = options.source
  } else if (config.sources.length === 1) {
    repo = config.sources[0].repo
  } else if (config.sources.length > 1) {
    repo = await select({
      message: 'Select source repository:',
      choices: [
        ...config.sources.map(s => ({ name: s.repo, value: s.repo })),
        { name: '+ Add new source...', value: '__new__' },
      ],
    })
  } else {
    repo = '__new__'
  }

  if (repo === '__new__') {
    repo = await input({
      message: 'Enter source repository (owner/repo):',
    })
  }

  logger.dim('Fetching available skills...')
  
  let repoDir: string
  try {
    repoDir = await ensureRepo(repo)
  } catch (err) {
    logger.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }

  const availableSkills = await listAvailableSkills(repoDir)
  const existingSkills = new Set(getAllSkills(config).map(s => s.skill))
  const newSkills = availableSkills.filter(s => !existingSkills.has(s))

  if (newSkills.length === 0) {
    logger.warn('No new skills available to add')
    return
  }

  let skillsToAdd: string[]

  if (skillName) {
    if (!availableSkills.includes(skillName)) {
      logger.error(`Skill '${skillName}' not found in ${repo}`)
      process.exit(1)
    }
    if (existingSkills.has(skillName)) {
      logger.warn(`Skill '${skillName}' already exists in configuration`)
      return
    }
    skillsToAdd = [skillName]
  } else {
    skillsToAdd = await checkbox({
      message: `Select skills to add from ${repo}:`,
      choices: newSkills.map(s => ({ name: s, value: s })),
    })
  }

  if (skillsToAdd.length === 0) {
    logger.warn('No skills selected')
    return
  }

  const targetDir = join(process.cwd(), config.target)
  await mkdir(targetDir, { recursive: true })

  let added = 0
  for (const skill of skillsToAdd) {
    await addSkillToSource(skill, repo)
    const success = await installSkill(skill, repoDir, targetDir)
    if (success) {
      logger.success(`Added ${skill}`)
      added++
    } else {
      logger.error(`Failed to install ${skill}`)
    }
  }

  if (added > 0) {
    logger.success(`\nAdded ${added} skill(s) from ${repo}`)
  }
}
