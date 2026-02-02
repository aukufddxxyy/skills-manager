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
  const installed = new Set(await listInstalledSkills(targetDir))

  logger.info(`Skills in ${config.target}:\n`)

  if (config.sources.length === 0) {
    logger.dim('  No sources configured')
    return
  }

  const configuredSkills = new Set<string>()

  for (const source of config.sources) {
    logger.log(pc.bold(`  ${source.repo}`))
    
    if (source.skills.length === 0) {
      logger.dim('    (no skills)')
    } else {
      for (const skill of source.skills) {
        configuredSkills.add(skill)
        const isInstalled = installed.has(skill)
        const status = isInstalled ? pc.green('installed') : pc.yellow('not installed')
        logger.log(`    ${skill} ${pc.dim('─')} ${status}`)
      }
    }
    logger.log('')
  }

  const orphaned = [...installed].filter(s => !configuredSkills.has(s))
  if (orphaned.length > 0) {
    logger.log(pc.dim('  Orphaned (not in config):'))
    for (const skill of orphaned) {
      logger.log(`    ${skill} ${pc.dim('─')} ${pc.dim('orphaned')}`)
    }
  }
}
