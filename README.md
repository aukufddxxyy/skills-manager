# skillm

> Declarative skills manager for AI coding assistants

一个用于管理 AI 编程助手技能包的命令行工具，支持 OpenCode、Claude Code、Cursor 等。

## 特性

- 📦 **声明式配置** - 使用 `skills.yaml` 统一管理技能
- 🔄 **多源支持** - 从多个 Git 仓库安装技能
- 🎯 **交互式选择** - 浏览并选择需要的技能
- ⚡ **增量更新** - 只更新需要更新的技能

## 安装

```bash
# 使用 pnpm
pnpm add -g skillm

# 使用 npm
npm install -g skillm
```

## 快速开始

```bash
# 初始化配置
skm init

# 安装所有技能
skm install

# 添加新技能
skm add anthropics/opencode-skills

# 更新所有技能
skm update
```

## 命令

### `skm init`

初始化 `skills.yaml` 配置文件，交互式选择：
- 目标目录（OpenCode、Claude Code、Cursor 或自定义）
- 技能源仓库
- 要安装的技能

### `skm install`

根据配置文件安装所有技能到目标目录。

```bash
skm install                    # 使用配置中的目标目录
skm install --target ./skills  # 覆盖目标目录
```

### `skm add [source]`

从指定仓库添加技能。

```bash
skm add                           # 交互式输入仓库
skm add anthropics/opencode-skills  # 指定仓库
```

### `skm remove [target]` / `skm rm`

移除技能或整个仓库源。

```bash
skm rm                    # 交互式选择要移除的项目
skm rm skill-name         # 移除指定技能
skm rm owner/repo         # 移除整个仓库及其所有技能
```

### `skm list` / `skm ls`

列出所有配置的技能及其安装状态。

### `skm update` / `skm up`

更新所有技能到最新版本（强制重新克隆仓库）。

## 配置文件

`skills.yaml` 示例：

```yaml
target: .opencode/skills
sources:
  - repo: anthropics/opencode-skills
    skills:
      - playwright
      - git-master
      - frontend-ui-ux
  - repo: user/custom-skills
    skills:
      - my-skill
```

### 字段说明

| 字段 | 说明 |
|------|------|
| `target` | 技能安装目标目录 |
| `sources` | 技能源列表 |
| `sources[].repo` | Git 仓库（支持 `owner/repo` 或完整 URL） |
| `sources[].skills` | 要安装的技能名称列表 |

## 技能仓库结构

技能仓库中的每个技能目录必须包含 `SKILL.md` 文件作为标识：

```
my-skills-repo/
├── skill-one/
│   ├── SKILL.md      # 技能标识文件
│   └── ...
├── skill-two/
│   ├── SKILL.md
│   └── ...
└── category/
    └── skill-three/
        ├── SKILL.md
        └── ...
```

## 缓存

仓库会被缓存到 `~/.skillm/cache/` 目录，避免重复克隆。

- `skm install` - 增量更新缓存（git pull）
- `skm update` - 强制刷新缓存（重新克隆）

## 开发

```bash
# 安装依赖
pnpm install

# 开发模式
pnpm dev

# 构建
pnpm build

# 类型检查
pnpm typecheck

# 本地运行
pnpm start
# 或
node dist/index.js
```

## 许可证

MIT
