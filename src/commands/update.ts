import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig } from '../core/config.js'
import { forceUpdateRepo } from '../core/git.js'
import { installSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

export async function updateCommand(): Promise<void> {
  const config = await readConfig()

  if (!config.source) {
    logger.error(`No source defined. Run 'skm init' first.`)
    process.exit(1)
  }

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  if (config.skills.length === 0) {
    logger.warn('No skills defined in configuration')
    return
  }

  const targetDir = join(process.cwd(), config.target)
  await mkdir(targetDir, { recursive: true })

  logger.info(`Updating ${config.skills.length} skill(s) from ${config.source}...`)

  let repoDir: string
  try {
    repoDir = await forceUpdateRepo(config.source)
  } catch (err) {
    logger.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }

  let updated = 0
  let failed = 0

  for (const skillName of config.skills) {
    const success = await installSkill(skillName, repoDir, targetDir)
    if (success) {
      logger.success(`Updated ${skillName}`)
      updated++
    } else {
      failed++
    }
  }

  logger.log('')
  if (failed === 0) {
    logger.success(`All ${updated} skill(s) updated successfully`)
  } else {
    logger.warn(`Updated ${updated} skill(s), ${failed} failed`)
  }
}
