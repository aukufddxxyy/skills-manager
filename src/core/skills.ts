import { cp, rm, readdir, access } from 'node:fs/promises'
import { join, basename } from 'node:path'
import { existsSync } from 'node:fs'
import { logger } from '../utils/logger.js'

const SKILL_MARKER = 'SKILL.md'

interface SkillInfo {
  name: string
  path: string
}

async function isSkillDir(dirPath: string): Promise<boolean> {
  try {
    await access(join(dirPath, SKILL_MARKER))
    return true
  } catch {
    return false
  }
}

async function findSkillsRecursive(dir: string, skills: SkillInfo[]): Promise<void> {
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) {
        continue
      }
      
      const fullPath = join(dir, entry.name)
      
      if (await isSkillDir(fullPath)) {
        skills.push({ name: entry.name, path: fullPath })
      } else {
        await findSkillsRecursive(fullPath, skills)
      }
    }
  } catch {
    return
  }
}

export async function listAvailableSkills(repoDir: string): Promise<SkillInfo[]> {
  const skills: SkillInfo[] = []
  await findSkillsRecursive(repoDir, skills)
  return skills.sort((a, b) => a.name.localeCompare(b.name))
}

export async function findSkillByName(repoDir: string, skillName: string): Promise<string | null> {
  const skills = await listAvailableSkills(repoDir)
  const found = skills.find(s => s.name === skillName)
  return found?.path ?? null
}

export async function installSkill(
  skillName: string,
  repoDir: string,
  targetDir: string
): Promise<boolean> {
  const skillPath = await findSkillByName(repoDir, skillName)
  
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
  
  const skills: string[] = []
  
  try {
    const entries = await readdir(targetDir, { withFileTypes: true })
    
    for (const entry of entries) {
      if (entry.isDirectory() && await isSkillDir(join(targetDir, entry.name))) {
        skills.push(entry.name)
      }
    }
  } catch {
    return []
  }
  
  return skills.sort()
}
