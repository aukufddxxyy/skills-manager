import { join } from 'node:path'
import { checkbox, confirm } from '@inquirer/prompts'
import { readConfig, writeConfig, type SourceConfig } from '../core/config.js'
import { removeSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'
import pc from 'picocolors'

interface RemoveTarget {
  type: 'skill' | 'repo'
  name: string
  repo?: string
  skills?: string[]
}

function parseTarget(target: string, config: { sources: SourceConfig[] }): RemoveTarget | null {
  if (target.includes('/')) {
    const source = config.sources.find(s => s.repo === target)
    if (source) {
      return { type: 'repo', name: target, skills: source.skills }
    }
    return null
  }

  for (const source of config.sources) {
    if (source.skills.includes(target)) {
      return { type: 'skill', name: target, repo: source.repo }
    }
  }
  return null
}

async function removeSkillFromSource(
  skillName: string,
  config: { sources: SourceConfig[] }
): Promise<boolean> {
  for (const source of config.sources) {
    const index = source.skills.indexOf(skillName)
    if (index !== -1) {
      source.skills.splice(index, 1)
      return true
    }
  }
  return false
}

function cleanEmptySources(config: { sources: SourceConfig[] }): void {
  config.sources = config.sources.filter(s => s.skills.length > 0)
}

async function removeRepoWithSkills(
  repoName: string,
  skills: string[],
  targetDir: string,
  config: { sources: SourceConfig[] }
): Promise<void> {
  for (const skill of skills) {
    await removeSkill(skill, targetDir)
  }
  config.sources = config.sources.filter(s => s.repo !== repoName)
  logger.success(`Removed repo ${repoName} (${skills.length} skills)`)
}

async function removeSingleSkill(
  skillName: string,
  targetDir: string,
  config: { sources: SourceConfig[] }
): Promise<void> {
  await removeSkillFromSource(skillName, config)
  const fileRemoved = await removeSkill(skillName, targetDir)
  if (fileRemoved) {
    logger.success(`Removed ${skillName}`)
  } else {
    logger.success(`Removed ${skillName} from configuration (files not found)`)
  }
}

async function interactiveRemove(config: { target: string; sources: SourceConfig[] }): Promise<void> {
  const targetDir = join(process.cwd(), config.target)
  const choices: Array<{ name: string; value: RemoveTarget }> = []

  for (const source of config.sources) {
    choices.push({
      name: pc.bold(`📦 ${source.repo}`) + pc.dim(` (${source.skills.length} skills)`),
      value: { type: 'repo', name: source.repo, skills: source.skills },
    })
    for (const skill of source.skills) {
      choices.push({
        name: `   └─ ${skill}`,
        value: { type: 'skill', name: skill, repo: source.repo },
      })
    }
  }

  const selected = await checkbox<RemoveTarget>({
    message: 'Select items to remove:',
    choices,
  })

  if (selected.length === 0) {
    logger.info('Nothing selected')
    return
  }

  const repos = selected.filter(s => s.type === 'repo')
  const skills = selected.filter(s => s.type === 'skill')
  const repoNames = new Set(repos.map(r => r.name))
  const independentSkills = skills.filter(s => !repoNames.has(s.repo!))

  const summary: string[] = []
  if (repos.length > 0) summary.push(`${repos.length} repo(s)`)
  if (independentSkills.length > 0) summary.push(`${independentSkills.length} skill(s)`)

  const shouldProceed = await confirm({
    message: `Remove ${summary.join(' and ')}?`,
    default: true,
  })

  if (!shouldProceed) {
    logger.info('Cancelled')
    return
  }

  for (const repo of repos) {
    await removeRepoWithSkills(repo.name, repo.skills!, targetDir, config)
  }

  for (const skill of independentSkills) {
    await removeSingleSkill(skill.name, targetDir, config)
  }

  cleanEmptySources(config)
  await writeConfig(config)
}

export async function removeCommand(target?: string): Promise<void> {
  const config = await readConfig()

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  if (config.sources.length === 0) {
    logger.warn('No skills configured')
    return
  }

  if (!target) {
    await interactiveRemove(config as { target: string; sources: SourceConfig[] })
    return
  }

  const targetDir = join(process.cwd(), config.target)
  const parsed = parseTarget(target, config)

  if (!parsed) {
    logger.error(`'${target}' not found in configuration`)
    logger.info('Use "skm list" to see configured skills and repos')
    process.exit(1)
  }

  if (parsed.type === 'repo') {
    const source = config.sources.find(s => s.repo === parsed.name)!
    await removeRepoWithSkills(parsed.name, source.skills, targetDir, config)
  } else {
    await removeSingleSkill(parsed.name, targetDir, config)
    cleanEmptySources(config)
  }

  await writeConfig(config)
}
