import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig, getAllSkills } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { installSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

interface InstallOptions {
  target?: string
}

export async function installCommand(options: InstallOptions): Promise<void> {
  const config = await readConfig()
  
  if (config.sources.length === 0) {
    logger.warn(`No sources defined. Run 'skm init' first.`)
    return
  }

  const allSkills = getAllSkills(config)
  if (allSkills.length === 0) {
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

  logger.info(`Installing ${allSkills.length} skill(s)...`)

  const repoCache = new Map<string, string>()
  let installed = 0
  let failed = 0

  for (const source of config.sources) {
    let repoDir = repoCache.get(source.repo)
    
    if (!repoDir) {
      logger.dim(`\nFrom ${source.repo}:`)
      try {
        repoDir = await ensureRepo(source.repo)
        repoCache.set(source.repo, repoDir)
      } catch (err) {
        logger.error(err instanceof Error ? err.message : String(err))
        failed += source.skills.length
        continue
      }
    }

    for (const skillName of source.skills) {
      const success = await installSkill(skillName, repoDir, targetDir)
      if (success) {
        logger.success(`Installed ${skillName}`)
        installed++
      } else {
        failed++
      }
    }
  }

  logger.log('')
  if (failed === 0) {
    logger.success(`All ${installed} skill(s) installed successfully`)
  } else {
    logger.warn(`Installed ${installed} skill(s), ${failed} failed`)
  }
}
