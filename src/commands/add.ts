import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { checkbox, input } from '@inquirer/prompts'
import { readConfig, addSkillToSource, getAllSkills } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { installSkill, listAvailableSkills } from '../core/skills.js'
import { logger } from '../utils/logger.js'
import pc from 'picocolors'

export async function addCommand(source?: string): Promise<void> {
  const config = await readConfig()

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  let repo = source
  
  if (!repo) {
    repo = await input({
      message: 'Enter source repository (owner/repo):',
    })
  }

  if (!repo) {
    logger.error('Source repository is required')
    process.exit(1)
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
  
  if (availableSkills.length === 0) {
    logger.warn(`No skills found in ${repo}`)
    return
  }

  const existingSkills = new Set(getAllSkills(config).map(s => s.skill))
  const newSkills = availableSkills.filter(s => !existingSkills.has(s.name))

  if (newSkills.length === 0) {
    logger.info(`All ${availableSkills.length} skills from ${repo} are already added`)
    logger.dim('Use "skm update" to update existing skills')
    return
  }

  const choices = availableSkills.map(s => {
    const isExisting = existingSkills.has(s.name)
    return {
      name: isExisting ? pc.dim(`${s.name} (already added)`) : s.name,
      value: s.name,
      disabled: isExisting,
    }
  })

  const selectedSkills = await checkbox({
    message: `Select skills from ${repo}: (${newSkills.length} available, ${availableSkills.length - newSkills.length} already added)`,
    choices,
  })

  if (selectedSkills.length === 0) {
    logger.warn('No skills selected')
    return
  }

  const targetDir = join(process.cwd(), config.target)
  await mkdir(targetDir, { recursive: true })

  let added = 0
  for (const skill of selectedSkills) {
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
