import { join } from 'node:path'
import { readConfig, removeSkillFromConfig } from '../core/config.js'
import { removeSkill } from '../core/skills.js'
import { logger } from '../utils/logger.js'

export async function removeCommand(skillName: string): Promise<void> {
  const config = await readConfig()

  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }

  const removed = await removeSkillFromConfig(skillName)
  if (!removed) {
    logger.warn(`Skill '${skillName}' not found in configuration`)
    return
  }

  const targetDir = join(process.cwd(), config.target)
  const fileRemoved = await removeSkill(skillName, targetDir)

  if (fileRemoved) {
    logger.success(`Removed ${skillName}`)
  } else {
    logger.success(`Removed ${skillName} from configuration (files not found)`)
  }
}
