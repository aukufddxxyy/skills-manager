import { homedir } from 'node:os'
import { join } from 'node:path'

export const CONFIG_FILE = 'skills.yaml'

export function getCacheDir(): string {
  return join(homedir(), '.skillm', 'cache')
}

export function getRepoCacheDir(source: string): string {
  const normalized = source
    .replace(/^https?:\/\/github\.com\//, '')
    .replace(/\.git$/, '')
    .replace(/\//g, '-')
  return join(getCacheDir(), normalized)
}

export function toGitUrl(source: string): string {
  if (source.startsWith('http://') || source.startsWith('https://') || source.startsWith('git@')) {
    return source
  }
  return `https://github.com/${source}.git`
}
