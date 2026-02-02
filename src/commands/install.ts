import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { installSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

interface InstallOptions {
  target?: string
  config?: string
}

export async function installCommand(options: InstallOptions): Promise<void> {
  const config = await readConfig()
  
  if (!config.source) {
    logger.error(`No source defined. Run 'skm init' first.`)
    process.exit(1)
  }

  if (config.skills.length === 0) {
    logger.warn('No skills defined in configuration')
    return
  }

  const target = options.target ?? config.target
  if (!target) {
    logger.error(`No target defined. Run 'skm init' or use --target option.`)
    process.exit(1)
  }

  const targetDir = join(process.cwd(), target)
  await mkdir(targetDir, { recursive: true })

  logger.info(`Installing ${config.skills.length} skill(s) from ${config.source}...`)

  let repoDir: string
  try {
    repoDir = await ensureRepo(config.source)
  } catch (err) {
    logger.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }

  let installed = 0
  let failed = 0

  for (const skillName of config.skills) {
    const success = await installSkill(skillName, repoDir, targetDir)
    if (success) {
      logger.success(`Installed ${skillName}`)
      installed++
    } else {
      failed++
    }
  }

  logger.log('')
  if (failed === 0) {
    logger.success(`All ${installed} skill(s) installed successfully`)
  } else {
    logger.warn(`Installed ${installed} skill(s), ${failed} failed`)
  }
}
