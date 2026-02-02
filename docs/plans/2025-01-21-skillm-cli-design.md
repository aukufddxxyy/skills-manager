# Skillm CLI 设计文档

> 声明式管理 AI 编程助手 skills 的命令行工具

## 概述

### 工具名称
- **包名**: `skillm`
- **CLI 命令**: `skillm` (完整) / `skm` (别名)

### 核心功能
声明式管理 AI 编程助手的 skills，支持 OpenCode、Claude Code 等多种工具。通过 `skills.yaml` 定义依赖，一键同步到本地。

### 配置文件格式 (`skills.yaml`)

```yaml
# 目标目录（首次运行交互式选择后自动写入）
target: .opencode/skills

# Skills 来源仓库
source: anthropics/opencode-skills

# 要安装的 skills 列表
skills:
  - vue
  - nuxt
  - playwright
  - vitest
```

### 支持的 target 预设
交互式选择时提供常用选项：
- `.opencode/skills` - OpenCode
- `.claude/commands` - Claude Code
- 自定义路径

---

## CLI 命令设计

### 主要命令

```bash
# 初始化配置文件（交互式）
skm init

# 安装/同步所有 skills（根据 skills.yaml）
skm install

# 添加新的 skill 到配置并安装
skm add <skill-name>

# 移除 skill（从配置和本地目录）
skm remove <skill-name>

# 列出已安装的 skills
skm list

# 更新 skills（重新拉取最新版本）
skm update
```

### 常用选项

```bash
# 覆盖目标目录
skm install --target .claude/commands

# 指定配置文件路径
skm install --config ./my-skills.yaml

# 指定来源仓库（覆盖配置）
skm add vue --source anthropics/opencode-skills
```

### 命令行为说明

| 命令 | 行为 |
|------|------|
| `skm init` | 创建 skills.yaml，交互式询问 target 和 source |
| `skm install` | 克隆/更新 source 仓库，拷贝指定 skills 到 target |
| `skm add foo` | 将 foo 添加到 skills.yaml 并执行安装 |
| `skm remove foo` | 从 skills.yaml 移除并删除本地文件 |
| `skm update` | 重新拉取 source 仓库并覆盖本地 skills |

---

## 工作流程与文件结构

### 典型工作流程

```
1. 用户运行 skm init
   ↓
2. 交互式选择 target（提供预设 + 自定义）
   ↓
3. 输入 source 仓库地址
   ↓
4. 生成 skills.yaml 文件
   ↓
5. 用户运行 skm add vue / skm install
   ↓
6. 工具克隆 source 仓库到临时目录
   ↓
7. 拷贝指定 skills 到 target 目录
   ↓
8. 清理临时文件
```

### 项目文件结构

```
your-project/
├── skills.yaml              # 配置文件（提交到 git）
├── .opencode/
│   └── skills/              # target 目录
│       ├── vue/
│       │   └── skill.md
│       ├── nuxt/
│       │   └── skill.md
│       └── playwright/
│           └── skill.md
└── ...
```

### 缓存策略

```
~/.skillm/
└── cache/
    └── anthropics-opencode-skills/   # 缓存的仓库克隆
        └── .git/
```

- 首次安装：克隆仓库到缓存目录
- 后续安装：`git pull` 更新缓存
- `skm update`：强制重新拉取

---

## 技术选型与项目结构

### 技术栈

| 用途 | 选择 | 理由 |
|------|------|------|
| 运行时 | Node.js | npm 生态，用户已有环境 |
| 语言 | TypeScript | 类型安全，开发体验好 |
| CLI 框架 | `commander` | 轻量成熟，使用广泛 |
| 交互式提示 | `@inquirer/prompts` | 现代 API，支持 ESM |
| YAML 解析 | `yaml` | 功能完整，类型支持好 |
| Git 操作 | `simple-git` | Promise API，易于使用 |
| 终端美化 | `picocolors` | 零依赖，体积小 |

### 项目目录结构

```
skillm/
├── src/
│   ├── index.ts           # CLI 入口
│   ├── commands/
│   │   ├── init.ts
│   │   ├── install.ts
│   │   ├── add.ts
│   │   ├── remove.ts
│   │   ├── list.ts
│   │   └── update.ts
│   ├── core/
│   │   ├── config.ts      # 配置文件读写
│   │   ├── git.ts         # Git 操作封装
│   │   └── skills.ts      # Skills 安装逻辑
│   └── utils/
│       ├── logger.ts      # 日志输出
│       └── paths.ts       # 路径处理
├── package.json
├── tsconfig.json
└── README.md
```

### 构建与发布

- 使用 `tsup` 打包（快速，零配置）
- 输出 ESM 格式
- `bin` 字段注册 `skillm` 和 `skm` 两个命令

---

## 错误处理与边界情况

### 错误处理策略

| 场景 | 处理方式 |
|------|----------|
| skills.yaml 不存在 | 提示运行 `skm init` |
| source 仓库不存在 | 报错并显示仓库地址 |
| skill 在仓库中不存在 | 警告但继续安装其他 skills |
| 网络错误 | 重试一次，失败则报错 |
| target 目录无写入权限 | 报错并提示检查权限 |
| skill 已存在 | `install` 覆盖，`add` 跳过并提示 |

### 边界情况

```bash
# 空的 skills 列表
skills: []
# → 警告 "No skills defined"，不执行操作

# source 未配置就运行 install
# → 报错 "No source defined. Run 'skm init' first"

# 配置文件语法错误
# → 报错并显示具体行号
```

### 用户体验细节

- 所有操作显示进度（拉取仓库、拷贝文件）
- 成功/失败用颜色区分（绿色 ✓ / 红色 ✗）
- `--verbose` 选项显示详细日志
- `--dry-run` 选项预览操作不执行
