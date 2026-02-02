import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readConfig, addSkillToConfig } from '../core/config.js'
import { ensureRepo } from '../core/git.js'
import { installSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

interface AddOptions {
  source?: string
}

export async function addCommand(skillName: string, options: AddOptions): Promise<void> {
  const config = await readConfig()
  const source = options.source ?? config.source

  if (!source) {
    logger.error(`No source defined. Run 'skm init' or use --source option.`)
    process.exit(1)
  }

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  const added = await addSkillToConfig(skillName)
  if (!added) {
    logger.warn(`Skill '${skillName}' already exists in configuration`)
    return
  }

  const targetDir = join(process.cwd(), config.target)
  await mkdir(targetDir, { recursive: true })

  logger.info(`Adding skill '${skillName}'...`)

  let repoDir: string
  try {
    repoDir = await ensureRepo(source)
  } catch (err) {
    logger.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
  
  const success = await installSkill(skillName, repoDir, targetDir)

  if (success) {
    logger.success(`Added ${skillName}`)
  } else {
    logger.error(`Failed to add ${skillName}`)
    process.exit(1)
  }
}
