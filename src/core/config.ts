import { readFile, writeFile, access } from 'node:fs/promises'
import { join } from 'node:path'
import { parse, stringify } from 'yaml'
import { CONFIG_FILE } from '../utils/paths.js'

export interface SourceConfig {
  repo: string
  skills: string[]
}

export interface SkillmConfig {
  target?: string
  sources: SourceConfig[]
}

interface LegacyConfig {
  target?: string
  source?: string
  skills?: string[]
  sources?: SourceConfig[]
}

const defaultConfig: SkillmConfig = {
  sources: [],
}

export async function configExists(cwd: string = process.cwd()): Promise<boolean> {
  try {
    await access(join(cwd, CONFIG_FILE))
    return true
  } catch {
    return false
  }
}

export async function readConfig(cwd: string = process.cwd()): Promise<SkillmConfig> {
  const configPath = join(cwd, CONFIG_FILE)
  try {
    const content = await readFile(configPath, 'utf-8')
    const parsed = parse(content) as LegacyConfig
    
    if (parsed.sources) {
      return {
        target: parsed.target,
        sources: parsed.sources,
      }
    }
    
    if (parsed.source && parsed.skills) {
      return {
        target: parsed.target,
        sources: [{ repo: parsed.source, skills: parsed.skills }],
      }
    }
    
    return {
      ...defaultConfig,
      target: parsed.target,
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`Config file not found. Run 'skm init' first.`)
    }
    throw err
  }
}

export async function writeConfig(config: SkillmConfig, cwd: string = process.cwd()): Promise<void> {
  const configPath = join(cwd, CONFIG_FILE)
  const content = stringify(config, { indent: 2 })
  await writeFile(configPath, content, 'utf-8')
}

export function findSkillSource(config: SkillmConfig, skillName: string): SourceConfig | undefined {
  return config.sources.find(s => s.skills.includes(skillName))
}

export function getAllSkills(config: SkillmConfig): Array<{ skill: string; repo: string }> {
  const result: Array<{ skill: string; repo: string }> = []
  for (const source of config.sources) {
    for (const skill of source.skills) {
      result.push({ skill, repo: source.repo })
    }
  }
  return result
}

export async function addSkillToSource(
  skillName: string,
  repo: string,
  cwd: string = process.cwd()
): Promise<boolean> {
  const config = await readConfig(cwd)
  
  const existingSource = config.sources.find(s => s.repo === repo)
  if (existingSource) {
    if (existingSource.skills.includes(skillName)) {
      return false
    }
    existingSource.skills.push(skillName)
  } else {
    config.sources.push({ repo, skills: [skillName] })
  }
  
  await writeConfig(config, cwd)
  return true
}

export async function removeSkillFromConfig(
  skillName: string,
  cwd: string = process.cwd()
): Promise<boolean> {
  const config = await readConfig(cwd)
  
  for (const source of config.sources) {
    const index = source.skills.indexOf(skillName)
    if (index !== -1) {
      source.skills.splice(index, 1)
      if (source.skills.length === 0) {
        const sourceIndex = config.sources.indexOf(source)
        config.sources.splice(sourceIndex, 1)
      }
      await writeConfig(config, cwd)
      return true
    }
  }
  
  return false
}
