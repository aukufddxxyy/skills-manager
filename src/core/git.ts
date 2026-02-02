import { mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import simpleGit from 'simple-git'
import { getRepoCacheDir, toGitUrl } from '../utils/paths.js'
import { logger } from '../utils/logger.js'

export async function ensureRepo(source: string): Promise<string> {
  const cacheDir = getRepoCacheDir(source)
  const gitUrl = toGitUrl(source)
  
  try {
    if (existsSync(cacheDir)) {
      logger.dim(`Updating cached repository...`)
      const git = simpleGit(cacheDir)
      try {
        await git.pull()
      } catch {
        logger.warn('Pull failed, trying fetch...')
        await git.fetch()
        await git.reset(['--hard', 'origin/HEAD'])
      }
    } else {
      logger.dim(`Cloning repository...`)
      await mkdir(cacheDir, { recursive: true })
      const git = simpleGit()
      await git.clone(gitUrl, cacheDir, ['--depth', '1'])
    }
  } catch (err) {
    await rm(cacheDir, { recursive: true, force: true }).catch(() => {})
    const message = err instanceof Error ? err.message : String(err)
    if (message.includes('not found') || message.includes('Repository not found')) {
      throw new Error(`Repository not found: ${source}`)
    }
    throw new Error(`Failed to clone repository: ${message}`)
  }
  
  return cacheDir
}

export async function forceUpdateRepo(source: string): Promise<string> {
  const cacheDir = getRepoCacheDir(source)
  const gitUrl = toGitUrl(source)
  
  if (existsSync(cacheDir)) {
    await rm(cacheDir, { recursive: true, force: true })
  }
  
  try {
    logger.dim(`Cloning repository (fresh)...`)
    await mkdir(cacheDir, { recursive: true })
    const git = simpleGit()
    await git.clone(gitUrl, cacheDir, ['--depth', '1'])
  } catch (err) {
    await rm(cacheDir, { recursive: true, force: true }).catch(() => {})
    const message = err instanceof Error ? err.message : String(err)
    if (message.includes('not found') || message.includes('Repository not found')) {
      throw new Error(`Repository not found: ${source}`)
    }
    throw new Error(`Failed to clone repository: ${message}`)
  }
  
  return cacheDir
}
