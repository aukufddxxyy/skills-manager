import { readFile, writeFile, access } from 'node:fs/promises'
import { join } from 'node:path'
import { parse, stringify } from 'yaml'
import { CONFIG_FILE } from '../utils/paths.js'

export interface SkillmConfig {
  target?: string
  source?: string
  skills: string[]
}

const defaultConfig: SkillmConfig = {
  skills: [],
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
    const parsed = parse(content) as Partial<SkillmConfig>
    return {
      ...defaultConfig,
      ...parsed,
      skills: parsed.skills ?? [],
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

export async function addSkillToConfig(skillName: string, cwd: string = process.cwd()): Promise<boolean> {
  const config = await readConfig(cwd)
  if (config.skills.includes(skillName)) {
    return false
  }
  config.skills.push(skillName)
  await writeConfig(config, cwd)
  return true
}

export async function removeSkillFromConfig(skillName: string, cwd: string = process.cwd()): Promise<boolean> {
  const config = await readConfig(cwd)
  const index = config.skills.indexOf(skillName)
  if (index === -1) {
    return false
  }
  config.skills.splice(index, 1)
  await writeConfig(config, cwd)
  return true
}
