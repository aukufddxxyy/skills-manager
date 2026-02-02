import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig, getAllSkills } from '../core/config.js'
import { forceUpdateRepo } from '../core/git.js'
import { installSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

export async function updateCommand(): Promise<void> {
  const config = await readConfig()

  if (config.sources.length === 0) {
    logger.warn(`No sources defined. Run 'skm init' first.`)
    return
  }

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  const allSkills = getAllSkills(config)
  if (allSkills.length === 0) {
    logger.warn('No skills defined in configuration')
    return
  }

  const targetDir = join(process.cwd(), config.target)
  await mkdir(targetDir, { recursive: true })

  logger.info(`Updating ${allSkills.length} skill(s)...`)

  let updated = 0
  let failed = 0

  for (const source of config.sources) {
    logger.dim(`\nFrom ${source.repo}:`)
    
    let repoDir: string
    try {
      repoDir = await forceUpdateRepo(source.repo)
    } catch (err) {
      logger.error(err instanceof Error ? err.message : String(err))
      failed += source.skills.length
      continue
    }

    for (const skillName of source.skills) {
      const success = await installSkill(skillName, repoDir, targetDir)
      if (success) {
        logger.success(`Updated ${skillName}`)
        updated++
      } else {
        failed++
      }
    }
  }

  logger.log('')
  if (failed === 0) {
    logger.success(`All ${updated} skill(s) updated successfully`)
  } else {
    logger.warn(`Updated ${updated} skill(s), ${failed} failed`)
  }
}
