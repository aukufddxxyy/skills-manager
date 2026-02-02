# AGENTS.md

> Guidelines for AI coding agents working in this repository.

## Project Overview

**skillm** - Declarative skills manager CLI for AI coding assistants (OpenCode, Claude Code, Cursor).
Manages skill packages from Git repositories, installing them to target directories.

- **Language**: TypeScript (ES2022, ESM modules)
- **Build**: tsup → dist/
- **CLI Framework**: commander.js
- **Runtime**: Node.js >= 18

## Commands

```bash
pnpm build          # Build with tsup
pnpm dev            # Watch mode
pnpm typecheck      # tsc --noEmit
pnpm start          # Run CLI
```

**No test framework** - If adding tests, prefer Vitest.

## Project Structure

```
src/
├── index.ts           # CLI entry (commander setup)
├── commands/          # CLI command handlers (init, install, add, remove, list, update)
├── core/              # Business logic (config.ts, git.ts, skills.ts)
└── utils/             # Utilities (logger.ts, paths.ts)
```

## Code Style

### Import Order

```typescript
// 1. Node.js built-ins (with 'node:' prefix)
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

// 2. External packages
import { Command } from 'commander'
import pc from 'picocolors'

// 3. Internal modules (with .js extension)
import { logger } from '../utils/logger.js'
import { readConfig } from '../core/config.js'
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Variables/Functions | camelCase | `configPath`, `readConfig` |
| Interfaces/Types | PascalCase | `SkillInfo`, `SourceConfig` |
| Constants | SCREAMING_SNAKE_CASE | `CONFIG_FILE` |
| Files | kebab-case | `skills.ts` |

### TypeScript Patterns

```typescript
// Interfaces inline, export when shared
interface SkillInfo {
  name: string
  path: string
}

// Explicit return types on async functions
async function isSkillDir(dirPath: string): Promise<boolean> {
  // ...
}
```

### Error Handling

```typescript
// Type-narrow errors
try {
  await operation()
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)
  logger.error(message)
  process.exit(1)
}

// Silent cleanup
await rm(dir, { recursive: true }).catch(() => {})

// Return null for recoverable failures
async function find(name: string): Promise<string | null> {
  const item = items.find(i => i.name === name)
  return item?.path ?? null
}
```

### Logging

Use centralized logger from `utils/logger.ts`:

```typescript
import { logger } from '../utils/logger.js'

logger.info('Info')        // Blue ℹ
logger.success('Done')     // Green ✓
logger.warn('Warning')     // Yellow ⚠
logger.error('Error')      // Red ✗
logger.dim('Status')       // Dimmed
```

### CLI Command Pattern

```typescript
export async function commandName(arg?: string): Promise<void> {
  const config = await readConfig()
  
  if (!config.target) {
    logger.error(`No target defined. Run 'skm init' first.`)
    process.exit(1)
  }
  
  // ... perform operations
  logger.success('Done')
}
```

### Interactive Prompts

```typescript
import { select, input, checkbox, confirm } from '@inquirer/prompts'

const choice = await select({
  message: 'Select:',
  choices: [{ name: 'Option', value: 'opt' }],
})
```

## Dependencies

**commander** (CLI), **@inquirer/prompts** (interactive), **simple-git** (git ops), **yaml** (config), **picocolors** (colors)

## Configuration

Uses `skills.yaml`:

```yaml
target: .opencode/skills
sources:
  - repo: anthropics/opencode-skills
    skills:
      - skill-name
```

## Git Commits

Use conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`
