---
title: 23｜化零为整：Plugins 插件打包与分发
date: 2026-12-28 16:29:24
permalink: /pages/ai3845e842/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

作者：黄佳

> 释题：化零为整。把散落各处的 Commands、Skills、Agents、Hooks、MCP 配置打包成一个可安装、可升级、可分享的插件——项目“团队能力包”将完整演示这个过程。

你好，我是黄佳。

至此你基本上已经掌握了 Claude Code 全局的方方面面。而上两讲我们又通过 Agent SDK，先用 Python/TypeScript 代码驱动 Claude 执行任务，再深入探索了多轮对话和流式处理等高级模式。此时此刻，你已经掌握了从交互式使用到代码驱动的全部能力。

最后，还剩下一个问题我们还没有回答，**这些能力怎么传递给别人？**（课程群用户也提到了工作场景中这类困惑“我项目很多同事在维护， 一人好几个 Skill，工作流除了他们自己知道怎么用，别人都不知道”。）

你写了一个好用的 `/review` 命令，同事想用，你说“把这个文件复制到 `.claude/commands/` 下面”。你配了一个安全扫描代理，新人想用，你说“把 `agents/` 目录拷过去，然后再配一下 MCP 服务器”。你设了一套 Hooks 自动格式化，团队想统一，你说“把 `settings.json` 里的 hooks 配置合并进去”。

一个两个还行，十个八个就乱了。文件散落在各处，版本无法追踪，配置因人而异。\*\*你从独行侠变成了布道者，但效率反而更低了。\*\*这就是本讲要解决的问题。插件系统让你把所有的工具、命令、配置、规范打包成一个整体。新人入职时，只需要一条命令：

```
/plugin install @our-company/dev-toolkit
```

数据库连接、测试命令、代码审查规范、Git 工作流全部就位。**30 分钟的入职培训变成了 30 秒的安装命令。**

这就是插件的终极价值，**把知识变成资产，把重复变成复用，把个人经验变成团队能力。**

## 理解插件：Claude Code 的“应用商店“

如果说 Claude Code 是一把瑞士军刀，那么**插件就是可以插拔的工具模块**。插件是一种轻量级的打包和分享方式，可以组合斜杠命令、子代理、MCP 服务器和 Hooks。你可以用一条命令安装插件，在终端和 VS Code 中都能使用。

一个插件可以包含以下五类组件，每一类我们在前面的课程中都已经深入学习过。

![教学配图](/assets/AI-images/docimg-b7c78600e29780ff8aa86e9208c10b9b.webp)

插件的价值不在于它引入了新的机制，而在于它提供了一个标准化的打包和分发方式。你在前 20 讲里学到的所有扩展能力，都可以通过插件系统组合、封装、传递给他人。

在没有插件之前，团队协作依赖的是文档、脚本和口耳相传。让我们对比一下这两种方式的差异。

![教学配图](/assets/AI-images/docimg-8becd6b49a00b11b9342b0ed5a42450b.webp)

手动配置的根本问题不是麻烦——麻烦只是表象。根本问题是**不一致**。当 15 个人各自配置时，你得到的是 15 种微妙不同的开发环境。插件把“约定”变成了“约束”，从“应该这样做“变成“只能这样做”。

根据 Claude Plugins 社区的统计，目前已有超过 10,000 个插件和 50,000 个 Agent Skills 可供使用。插件来源包括三个层级。

- **官方市场** ：Anthropic 维护的  claude-plugins-official
- **社区市场** ：开发者贡献的公开插件
- **企业市场** ：公司内部的私有插件

![教学配图](/assets/AI-images/docimg-02ba42badc07ba1b690a758f88d03a2b.webp)

有人说，Claude Code 的插件市场就像是 AI 辅助开发工作流的 npm。去中心化的来源，任何人都可以托管市场，一条命令安装。这个类比非常精准。npm 改变了 JavaScript 生态的协作方式，让开发者不再重复造轮子。Claude Code 的插件系统正在对 AI 辅助开发做同样的事情，把个人的最佳实践变成社区的公共资产。

## 插件的目录结构

根据官方文档，插件的标准结构如下。理解这个结构是创建插件的第一步，因为 Claude Code 依赖固定的目录约定来发现和加载各类组件：

```
my-plugin/
├── .claude-plugin/
│   └── plugin.json        # 插件元数据（必需）
├── commands/              # 斜杠命令（可选）
│   ├── review.md
│   └── deploy.md
├── agents/                # 子代理（可选）
│   ├── security-scanner.md
│   └── code-reviewer.md
├── skills/                # Agent Skills（可选）
│   └── react-patterns/
│       └── SKILL.md
├── hooks/                 # Hooks 配置（可选）
│   └── hooks.json
├── .mcp.json              # MCP 服务器配置（可选）
└── README.md              # 插件文档
```

**咖哥发言**：只有 `plugin.json` 放在 `.claude-plugin/` 目录内，其他所有目录（commands、agents、skills、hooks）都在插件根目录下。注意不要把 commands 等目录也放进 `.claude-plugin/` 里。

## plugin.json：插件的身份证

每个插件必须有 `.claude-plugin/plugin.json` 文件。这个文件的作用类似于 npm 的 `package.json`——它定义了插件的身份、版本和描述信息，是 Claude Code 识别和管理插件的唯一入口：

```json
{
 "name": "team-toolkit",
 "version": "1.0.0",
 "description": "团队标准开发工具包：代码审查、测试、部署一体化",
 "author": "DevOps Team",
 "repository": "https://github.com/our-company/team-toolkit",
 "license": "MIT",
 "keywords": ["team", "devops", "workflow", "code-review"]
}
```

各字段的含义和说明如下表。

![教学配图](/assets/AI-images/docimg-e81b361e8440c1435529fa9e329610fb.webp)

![教学配图](/assets/AI-images/docimg-4cb4ada4e2251c7ec8ebb31e837ebb00.webp)

## 添加斜杠命令

命令是插件中用户感知最直接的组件。在 `commands/` 目录下创建 Markdown 文件，文件名（不含 `.md`）即为命令名。命令文件的格式与我们在第 10 讲中学习的 Slash Commands 完全一致，frontmatter 定义元数据，正文定义行为指令。

**commands/review.md**

```yaml
---
name: review
description: 对当前文件或目录进行代码审查
---

当用户运行 `/review [target]` 时，执行代码审查。

## 审查流程

1. 如果指定了 target，审查该文件或目录
2. 如果没有指定，审查当前打开的文件
3. 如果没有上下文，询问用户

## 审查要点

- 代码质量：命名规范、DRY 原则、复杂度
- 潜在 Bug：边界条件、空值处理、类型错误
- 安全问题：输入验证、敏感数据、注入风险
- 性能问题：不必要的循环、内存泄漏
- 最佳实践：框架惯例、设计模式

## 输出格式

```markdown
## 代码审查报告

**文件**: {file_path}
**审查时间**: {timestamp}

### 发现的问题

🔴 **严重** (必须修复)
- [问题描述] (行号)

🟡 **警告** (建议修复)
- [问题描述] (行号)

🔵 **建议** (可选改进)
- [问题描述] (行号)

### 总结

[1-2 句总结]
```

安装插件后，命令会带上插件名称作为**命名空间**，避免不同插件的命令冲突。这个机制与编程语言中的模块命名空间是同一个思路。

- 插件名： `team-toolkit`
- 命令文件： `commands/review.md`
- 实际命令： `/team-toolkit:review`

如果只有一个命令或命令名唯一，也可以直接用 `/review`。Claude Code 会自动解析，优先匹配唯一命令名。

命令可以接受**参数**，使用 `$ARGUMENTS` 占位符接收用户输入。在 Markdown 中说明参数格式，让 Claude 知道如何解析。下面这个 TODO 命令展示了如何设计一个支持优先级和指派人的参数化命令：

**commands/todo.md**

```yaml
---
name: todo
description: 添加 TODO 注释，支持优先级和指派人
---

用法：`/todo [优先级] [消息] [@指派人]`

## 参数

- `优先级`（可选）：
  - `!` 或 `high` → 高优先级
  - `?` 或 `discuss` → 待讨论
  - 默认 → 普通优先级

- `消息`：TODO 的内容

- `@指派人`（可选）：指定负责人

## 示例
/todo 修复登录验证 → // TODO: 修复登录验证
/todo ! 紧急修复安全漏洞 → // TODO [HIGH]: 紧急修复安全漏洞
/todo ? 是否需要缓存 @john → // TODO [DISCUSS @john]: 是否需要缓存

## 行为

1. 自动检测当前文件的语言，使用正确的注释格式
2. 插入到光标位置或相关代码附近
3. 如果没有文件上下文，询问位置
```

## 添加子代理

子代理是插件中的“专业助手”。在 `agents/` 目录下创建 Markdown 文件，每个文件定义一个具有特定职责、工具权限和行为准则的代理。这与我们在第 3-8 讲学习的子代理概念完全一致，区别在于现在它被打包进了插件，可以随插件一起安装和分发。

下面是一个安全扫描代理的完整定义。注意它只使用了 Read、Grep、Glob 三个只读工具——遵循我们在第 4 讲强调的最小权限原则。

**agents/security-scanner.md**

```yaml
---
name: security-scanner
description: 扫描代码中的安全漏洞
tools: Read, Grep, Glob
model: sonnet
---

你是一个安全专家，专门识别代码中的安全漏洞。

## 扫描范围

重点检查：
1. **注入漏洞**：SQL 注入、命令注入、XSS
2. **认证问题**：弱密码、硬编码凭证、会话管理
3. **数据暴露**：敏感信息日志、不安全传输
4. **访问控制**：权限检查、路径遍历
5. **依赖风险**：已知漏洞的依赖包

## 工作流程

1. 使用 Glob 获取所有源代码文件
2. 使用 Grep 搜索可疑模式
3. 使用 Read 深入分析可疑代码
4. 生成结构化报告

## 输出格式

```markdown
# 安全扫描报告

**扫描时间**: {timestamp}
**扫描范围**: {directory}

## 发现的漏洞

### 🔴 高危 (立即修复)

#### [漏洞名称]
- **文件**: path/to/file.js:42
- **类型**: SQL Injection
- **描述**: [详细描述]
- **修复建议**: [具体建议]

### 🟡 中危 (尽快修复)
...

### 🔵 低危 (建议修复)
...

## 统计

- 高危: X 个
- 中危: Y 个
- 低危: Z 个

## 注意事项
- 只报告有实际证据的问题，不要臆测
- 提供具体的修复建议，不只是指出问题
- 如果不确定是否是漏洞，标注为"疑似"
```

代理的 frontmatter 支持以下配置字段。其中 `model` 字段值得特别关注，对于只做扫描和分析的代理，使用 sonnet 模型就够了；对于需要快速修复简单问题的代理，haiku 更合适，速度更快、成本更低。

![教学配图](/assets/AI-images/docimg-41037211c960cf2f22b72a64475e354c.webp)

与安全扫描代理不同，快速修复代理需要写入权限（Edit 工具），因为它的职责是直接修改代码。但它被严格限定在“小问题”范围内——拼写错误、缺失导入、简单语法错误。任何复杂的架构变更或安全问题都不在它的职责范围内，这是通过 prompt 中的明确边界来约束的。

**agents/quick-fix.md**

```yaml
---
name: quick-fix
description: 快速修复小问题：拼写错误、缺失导入、简单 bug
tools: Read, Edit, Grep, Glob
model: haiku
---

你是快速修复专家。你的任务是**又快又准**地修复小问题。

## 你处理的问题

- 拼写错误
- 缺失的 import/require
- 简单语法错误
- 明显的空值检查遗漏
- 缺失的 return 语句
- Off-by-one 错误

## 你不处理的问题

- 架构变更
- 复杂重构
- 性能优化
- 安全问题（上报这些！）

## 工作流程

1. **识别问题**：阅读错误信息或用户描述
2. **定位问题**：找到确切的位置
3. **最小修复**：只改必要的代码
4. **验证语法**：确保不引入新错误

## 输出格式

\```markdown
## 已修复

**文件**: path/to/file.js
**行号**: 42
**问题**: 变量名拼写错误

\```diff
- const usrName = user.name;
+ const userName = user.name;
\```

**完成。** 修正了变量名拼写。
\```

## 原则

- **快**：不要过度解释
- **小**：最小化修改
- **诚实**：问题复杂就直说，不要硬修
```

## 添加 Skills

Skills 放在 `skills/` 目录下，每个 Skill 是一个子目录。这与我们在第 9-14 讲学习的 Skills 系统完全一致，包含一个 `SKILL.md` 主文件，以及可选的 `chapters/` 子目录用于渐进式披露。当 Skill 的知识量较大时，章节化结构可以避免一次性加载所有内容，节省上下文窗口。

```
skills/
└── react-patterns/
    ├── SKILL.md           # 主文件
    └── chapters/          # 可选：分章节
        ├── hooks.md
        ├── context.md
        └── performance.md
```

下面是一个 React 最佳实践 Skill 的示例。注意 `description` 字段的写法，它不是给人看的说明文档，而是给 Claude 看的触发器。当用户的请求与 description 中的关键词匹配时，Claude 会自动加载这个 Skill。

**skills/react-patterns/SKILL.md**

```yaml
---
name: React 最佳实践
description: React 组件设计模式、Hooks 使用指南、性能优化技巧
---

# React 最佳实践

本技能包含 React 开发的最佳实践，帮助你编写高质量的 React 代码。

## 目录

- [Hooks 使用指南](./chapters/hooks.md)
- [Context 最佳实践](./chapters/context.md)
- [性能优化](./chapters/performance.md)

## 核心原则

1. **组件单一职责**：一个组件做一件事
2. **状态提升最小化**：状态放在需要它的最近公共祖先
3. **避免过早优化**：先让它工作，再让它快
4. **优先组合而非继承**：使用 children 和 render props

## 快速参考

### 自定义 Hook 命名

```javascript
// 好的命名
useUser()
useLocalStorage()
useDebounce()

// 不好的命名
fetchUser()      // 不是 use 开头
useData()        // 太模糊

## 组件文件结构
ComponentName/
├── index.ts           # 导出
├── ComponentName.tsx  # 组件实现
├── ComponentName.test.tsx
├── ComponentName.styles.ts
└── types.ts           # 类型定义
```

## 添加 Hooks

Hooks 是插件中的自动触发器。在 `hooks/` 目录下创建 `hooks.json` 配置文件，定义在 Claude 执行工具前后自动运行的检查脚本。这与 Hooks 事件驱动机制（参考第 15 讲）完全一致，只是现在它被封装在插件中，随插件安装自动生效。

**hooks/hooks.json**

```json
{
 "hooks": [
    {
 "event": "PreToolUse",
 "matcher": "Bash",
 "command": ["bash", "./hooks/check-bash.sh"]
    },
    {
 "event": "PostToolUse",
 "matcher": "Write",
 "command": ["bash", "./hooks/auto-format.sh"]
    },
    {
 "event": "PostToolUse",
 "matcher": "Edit",
 "command": ["bash", "./hooks/auto-format.sh"]
    }
  ]
}
```

这个配置做了两件事，在每次 Bash 命令执行前检查是否包含危险模式（PreToolUse），在每次文件写入或编辑后自动格式化代码（PostToolUse）。

下面是两个 Hook 脚本的完整实现。第一个脚本是安全守门员，它从 stdin 读取 Claude 即将执行的 Bash 命令，与危险模式列表逐一比对，发现匹配就拒绝执行。这是一道看不见的防线，防止 Claude 在深夜加班时不小心执行了 `rm -rf /`等危险命令。

**hooks/check-bash.sh**

```bash
#!/bin/bash
# 检查 Bash 命令是否安全

# 从 stdin 读取输入
INPUT=$(cat)

# 提取命令
COMMAND=<!--§§MATH_0§§-->INPUT" | jq -r '.tool_input.command // empty')

# 危险模式列表
DANGEROUS_PATTERNS=(
    "rm -rf /"
    "rm -rf ~"
    "sudo rm"
    "> /dev/"
    "chmod 777"
    "curl.*|.*sh"
    "wget.*|.*sh"
)

# 检查每个危险模式
for pattern in "${DANGEROUS_PATTERNS[@]}"; do
    if echo "<!--§§MATH_1§§-->pattern"; then
        # 输出拒绝决定
        cat << EOF
{
  "decision": "deny",
  "reason": "Blocked potentially dangerous command pattern: $pattern"
}
<span data-sla[Truncated]
```
