import { cp, rm, readdir, access } from 'node:fs/promises'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { logger } from '../utils/logger.js'

export async function installSkill(
  skillName: string,
  repoDir: string,
  targetDir: string
): Promise<boolean> {
  const skillPath = await findSkillPath(skillName, repoDir)
  
  if (!skillPath) {
    logger.warn(`Skill '${skillName}' not found in repository`)
    return false
  }
  
  const destPath = join(targetDir, skillName)
  
  if (existsSync(destPath)) {
    await rm(destPath, { recursive: true, force: true })
  }
  
  await cp(skillPath, destPath, { recursive: true })
  
  return true
}

async function findSkillPath(skillName: string, repoDir: string): Promise<string | null> {
  const possiblePaths = [
    join(repoDir, skillName),
    join(repoDir, 'skills', skillName),
    join(repoDir, '.opencode', 'skills', skillName),
  ]
  
  for (const p of possiblePaths) {
    try {
      await access(p)
      return p
    } catch {
      continue
    }
  }
  
  return null
}

export async function removeSkill(skillName: string, targetDir: string): Promise<boolean> {
  const skillPath = join(targetDir, skillName)
  
  if (!existsSync(skillPath)) {
    return false
  }
  
  await rm(skillPath, { recursive: true, force: true })
  return true
}

export async function listInstalledSkills(targetDir: string): Promise<string[]> {
  if (!existsSync(targetDir)) {
    return []
  }
  
  try {
    const entries = await readdir(targetDir, { withFileTypes: true })
    return entries
      .filter(e => e.isDirectory())
      .map(e => e.name)
      .sort()
  } catch {
    return []
  }
}

export async function listAvailableSkills(repoDir: string): Promise<string[]> {
  const skillsDirs = [
    repoDir,
    join(repoDir, 'skills'),
    join(repoDir, '.opencode', 'skills'),
  ]
  
  for (const dir of skillsDirs) {
    try {
      await access(dir)
      const entries = await readdir(dir, { withFileTypes: true })
      const skills = entries
        .filter(e => e.isDirectory() && !e.name.startsWith('.'))
        .map(e => e.name)
        .sort()
      
      if (skills.length > 0) {
        return skills
      }
    } catch {
      continue
    }
  }
  
  return []
}
