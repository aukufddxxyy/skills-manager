import { join } from 'node:path'
import { readConfig } from '../core/config.js'
import { listInstalledSkills } from '../core/skills.js'
import { logger } from '../utils/logger.js'
import pc from 'picocolors'

export async function listCommand(): Promise<void> {
  const config = await readConfig()

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  const targetDir = join(process.cwd(), config.target)
  const installed = await listInstalledSkills(targetDir)
  const configured = new Set(config.skills)

  logger.info(`Skills in ${config.target}:\n`)

  if (config.skills.length === 0 && installed.length === 0) {
    logger.dim('  No skills configured or installed')
    return
  }

  const allSkills = new Set([...config.skills, ...installed])
  const sortedSkills = [...allSkills].sort()

  for (const skill of sortedSkills) {
    const inConfig = configured.has(skill)
    const isInstalled = installed.includes(skill)

    let status: string
    if (inConfig && isInstalled) {
      status = pc.green('installed')
    } else if (inConfig && !isInstalled) {
      status = pc.yellow('not installed')
    } else {
      status = pc.dim('orphaned')
    }

    logger.log(`  ${skill} ${pc.dim('─')} ${status}`)
  }
}
