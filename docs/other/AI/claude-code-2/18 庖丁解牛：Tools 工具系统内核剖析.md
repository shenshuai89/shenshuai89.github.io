---
title: 18｜庖丁解牛：Tools 工具系统内核剖析
date: 2026-12-28 16:29:24
permalink: /pages/aicd20b6a8/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

作者：黄佳

> 释题：庖丁解牛。庖丁之所以神，不是刀快，而是他知道牛的结构——骨节之间、筋络之处，刀刃游走其间，从无阻碍。理解 Claude Code 的工具系统也是一样：不需要记住每一个工具的参数，而是理解工具背后的设计哲学：五个原子操作、涌现的原理、权限的层次。理解了结构，用起来才能游刃有余。

你好，我是黄佳。

上一讲我们学习了 MCP，通过开放协议将 Claude Code 连接到外部世界。GitHub、Notion、数据库……MCP 让 Claude 的能力边界从本地文件系统扩展到了整个数字世界。

但有一个更根本的问题我们一直没有深入讨论：**Claude Code 内置的那些工具本身是怎么回事？** Read、Write、Bash、Grep、Glob、Edit、Agent……这十几个“原生工具”是怎么组织的？为什么偏偏是这几个？它们和 MCP 扩展的外部工具又是什么关系？

这一讲，我们庖丁解牛，把 Claude Code 的工具系统彻底拆开来看。按照重要程度，这一讲本应放在基础篇，不过，因为目前大家知识体系已经很全面了，我还是决定放在这里，我们理解起来更深入。

## Agentic Loop——工具驱动的智能循环

如果 Claude 没有工具，它只能做一件事：**输出文本**。

```
用户: 帮我修复 src/api.js 中的 bug
Claude:（思考）这应该是一个 JavaScript 文件...
       （继续思考）用户想让我修复 bug...
       （输出文本）"您好，请提供 src/api.js 的内容，我来帮您分析问题。"
```

它能思考、能分析、能给建议，但**不能行动**。

有了工具，情况完全不同，我们和 Claude 的交流可能是这样的。

```
用户: 帮我修复 src/api.js 中的 bug
Claude:（思考）让我先读取这个文件
       （调用 Read 工具）→ 获取文件内容
       （思考）我发现了问题，第 42 行的 null 检查缺失
       （调用 Edit 工具）→ 修改文件
       （思考）让我运行测试确认修复成功
       （调用 Bash 工具）→ 执行 npm test
       （输出）"我已经修复了问题，测试全部通过。"
```

**工具让 Claude 从顾问变成了执行者。**

Claude Code 的工作循环——Agentic Loop 可以分为三个阶段，根据任务需要灵活切换。

![教学配图](/assets/AI-images/docimg-cab77f13a43bfa1e0face80c46647ff8.webp)

![教学配图](/assets/AI-images/docimg-323ad72ad01370fd8184cf1998e5c336.webp)

简单任务可能只需要一轮，复杂任务可能循环几十次。**每一次工具调用的返回结果，都会反馈给 Claude，影响下一步的决策。**

Claude（模型）负责**推理**，Tools 负责**行动**。而 Claude Code 扮演的角色是 **Agentic Harness**，它把模型和工具连接起来，提供执行环境、上下文管理、权限控制等基础设施。

![教学配图](/assets/AI-images/docimg-152453b62b3d491e7b21e00580eb43af.webp)

理解这个架构很重要，因为**你配置的所有扩展（Skills、Hooks、MCP）都是在这个 Harness 上工作的，而不是直接修改 Claude 模型本身。**

## Claude Code 内置工具完整清单

早期，Claude Code 只是内置了十几个工具（目前逐渐增多，可能已经有 20 多个了，最新列表在这里），按功能分为六个类别。

**文件操作类**，Claude 与代码交互的最基本方式。Read 是只读的，不需要额外授权；Edit、Write、MultiEdit 会修改文件系统，因此需要用户确认。

**搜索类**，Claude 的“眼睛”——在动手之前先看清楚代码库的全貌。Glob 按文件名模式定位文件，Grep 按内容搜索定位代码行，两者都是只读操作，无需授权。

![教学配图](/assets/AI-images/docimg-7f5fb58a92ee24308124d21a0fb0e872.webp)

**执行类**，整个工具集里能力最强也最危险的一个。Bash 可以执行操作系统能做的一切。正因如此，它始终需要用户授权。

![教学配图](/assets/AI-images/docimg-5cd6d55677af45e9049f7fbeb87746d5.webp)

\*\*网络类，\*\*让 Claude 突破本地文件系统的边界，访问互联网上的信息。查文档、搜报错、获取 API 响应都靠这两个工具。

![教学配图](/assets/AI-images/docimg-2745de710fd84e9ca3006aa75611a145.webp)

**编排类**，这组工具不直接操作代码，而是管理 Agent 的工作流程：把复杂任务委派给子代理、在需要时向用户提问、用任务清单跟踪多步骤进度。

![教学配图](/assets/AI-images/docimg-934f9fff4d503aaa7c7fad4fc847985a.webp)

**辅助类**，支撑性工具，用于管理后台任务和系统状态切换。日常使用中不常直接接触，但在自动化场景下不可或缺。

![教学配图](/assets/AI-images/docimg-d0a6a8b088e0f44432146a14e208f5d9.webp)

## 工具的风险等级

为什么要这样分类？因为不同类别的工具有不同的**风险等级**：

![教学配图](/assets/AI-images/docimg-62ff2af2da56b5b18aca0ddf20514d21.webp)

理解这个分类，你就能：

- 为子代理配置 **最小权限** （只读任务只给 Read/Grep/Glob）
- 设计 **防护机制** （高风险工具加 Hook 检查）
- 理解 **权限提示的逻辑** （低风险工具不弹窗，高风险工具要确认）

## 从原语到涌现——工具设计哲学

看完工具清单，你可能会问：只有十几个内置工具，凭什么覆盖几乎所有软件工程任务？为什么没有看到重构工具、调试工具、部署工具这些高级工具？

答案指向同一个工程哲学：**Claude Code 的工具集是一组精心选择的原语（primitives），而不是一组特化的高级能力。**

### 软件工程的五个原子操作

一个开发者每天做的所有事情，无论多么复杂，都可以分解为五种原子操作。

![教学配图](/assets/AI-images/docimg-2c1d7c7e6eb70e81a6718e3c5fa0e2b6.webp)

想想你的一天都会哪些动作？

- 你打开文件看代码 → **感知**
- 你搜索某个函数在哪里被调用 → **搜索**
- 你修改代码修复一个 bug → **修改**
- 你运行 `npm test` 验证修复 → **执行**
- 你上 Stack Overflow 查错误信息 → **获取**

任何复杂任务，无论是“重构整个模块”还是“搭建 CI/CD 流水线”，都是这五种操作的不同排列组合。

![教学配图](/assets/AI-images/docimg-309571a868d7dbf95bf974e93c55e951.webp)

**这就是 Claude Code 工具设计的核心洞察：不需要为每种任务造一个专用工具，只需要把原子操作做好。**

### 类比：为什么编程语言只需要几条指令

这个设计哲学并不新鲜，我们回顾一些优秀的产品，就能发现它们的思路都是这样。

![教学配图](/assets/AI-images/docimg-513a376300ebc4727a48df64ae0a2077.webp)

Unix 的设计哲学是“做好一件事”（Do One Thing Well），然后通过管道组合。Claude Code 的工具设计完全继承了这个思想，但比 Unix 管道强大得多。Unix 管道是预定义的、线性的。而 Claude Code 的组合是**动态的、分支的、自适应的**，Claude 在每次工具调用后，根据返回的结果**重新推理**下一步该做什么。

### 涌现：为什么 1+1 远大于 2

**为什么这些简单工具组合在一起，能产生远超其各自能力之和的效果？**

答案是**涌现**（Emergence）：

```
涌现能力 = 原语工具 × LLM 推理 × 反馈循环
```

- **原语工具** 提供行动能力（感知、搜索、修改、执行、获取）
- **LLM 推理** 提供决策能力（理解任务 → 分解步骤 → 选择工具 → 解读结果）
- **反馈循环** 让二者持续交互（工具输出 → 新的理解 → 新的行动）

![教学配图](/assets/AI-images/docimg-7424dc108a87843626a46306420ab844.webp)

我们用一个具体例子说明。比方说，我们要完成“修复用户登录时偶尔出现的 500 错误”这任务，虽然没有任何一个工具能“修复 bug”，但看看它们是怎么组合的。

```
第 1 步：Grep("500", "error", "login")
         → 找到 3 个文件中有相关错误日志
         → Claude 推理："日志显示错误出现在 auth-service.js"

第 2 步：Read("src/auth-service.js")
         → 读取 200 行代码
         → Claude 推理："第 87 行的 token 验证没有 null 检查"

第 3 步：Grep("validateToken", type: "files_with_matches")
         → 找到 5 个文件引用了这个函数
         → Claude 推理："需要同时检查调用方是否有防御性处理"

第 4 步：Read("src/middleware/auth.js")
         → 读取调用方代码
         → Claude 推理："调用方也没有 null 检查，需要在源头修复"

第 5 步：Edit("src/auth-service.js", line 87)
         → 添加 null 检查

第 6 步：Bash("npm test -- --grep 'auth'")
         → 运行测试，2 个失败
         → Claude 推理："测试用例需要更新"

第 7 步：Edit("tests/auth.test.js")
         → 更新测试用例

第 8 步：Bash("npm test")
         → 全部通过
```

单独看每一步，只是读文件、搜索文本、编辑文件、执行命令——极其简单。但组合起来看，Claude 完成了一次完整的 bug 调查、定位、修复、验证，还处理了跨文件依赖和测试更新。

这就是涌现——**复杂的智能行为从简单工具的交互中自然产生**。

### “高级工具”是涌现出来的，不是内置的

这是一个非常重要的观点，首先我们拆解一下所谓的“高级能力”，实际是哪些工具的组合。

![教学配图](/assets/AI-images/docimg-550dae239949c66281040675ce2f5aad.webp)

**给 Claude 一个“重构工具”反而是有害的。** 因为“重构”不是原子操作，它是一系列决策的集合。把决策权交给 Claude 的推理能力，比交给一个固定逻辑的工具更灵活。

### Bash：图灵完备的万能逃逸舱

在所有工具中，**Bash 最特殊**。它是唯一一个“不确定做什么”的工具——其他工具都有明确职责，但 Bash 能做操作系统能做的一切。

从理论上说，仅凭 Bash 一个工具，Claude 就能完成所有任务：用 `cat` 读文件、`sed` 改文件、`find` 搜索。那为什么还需要 Read、Edit、Glob、Grep？

我认为有**三个原因**。

1.**结构化交互**：Read 返回的文件内容带行号、受长度控制；Bash `cat` 返回原始文本。结构化返回值让 Claude 更准确地理解和定位代码。

2.**权限精细控制**：你可以允许 Read 但禁止 Bash，这样 Claude 能看代码但不能执行任意命令。如果只有 Bash，权限就是全有或全无。

3.**Token 效率**：Bash 输出通常包含大量冗余信息。专用工具返回精简的、Claude 直接需要的信息。

**背后的设计原则是，****Bash 提供****能力的完备性**，专用工具提供**交互的效率和安全的可控性**。二者缺一不可。

![教学配图](/assets/AI-images/docimg-d9942af7f86cd4b2b4cbf06a05b0d971.webp)

## 权限控制体系

如果说工具定义了“Claude 能做什么”，那么权限系统决定了“Claude 可以做到什么程度”。 同一组原语工具，在不同权限边界下，其行为能力和风险等级会呈现出完全不同的形态，这也是 Agent 系统从“可用”走向“可控”的关键一环。

从工程角度看，Claude Code 并不是简单地“给或不给权限”，而是构建了一套分层的权限控制体系：既保证低风险操作的流畅执行，又对高风险行为进行精细约束，从而在效率与安全之间取得平衡。

### 权限分层

Claude Code 使用分层权限系统来平衡能力和安全。

![教学配图](/assets/AI-images/docimg-e448a89e96b7c14aac2263d59bf8830b.webp)

**关键区别**是，Bash 命令点“Yes, don’t ask again”后**永久生效**（该项目目录下），文件编辑的授权**只在当前会话有效**。

### 权限模式

Claude Code 支持多种权限模式，通过 `Shift+Tab` 循环切换。

![教学配图](/assets/AI-images/docimg-33dac22a37699bd62b379b74484c4a2f.webp)

### 权限规则语法

在 `settings.json` 中可以精细配置工具权限：

```json
{
 "permissions": {
 "allow": [
 "Bash(npm run *)",
 "Bash(git status)",
 "Bash(git diff *)",
 "Read"
    ],
 "deny": [
 "Bash(rm -rf *)",
 "Bash(curl *)",
 "Edit(.env)"
    ]
  }
}
```

**规则评估顺序**：`deny` → `ask` → `allow`。deny 规则总是优先。

**Bash 规则通配符**：

```
Bash(npm run build)     # 精确匹配 "npm run build"
Bash(npm run *)         # 匹配 "npm run" 后跟任意内容
Bash(git * main)        # 匹配 "git checkout main", "git merge main" 等
```

注意空格边界：`Bash(ls *)` 匹配 `ls -la` 但不匹配 `lsof`；`Bash(ls*)` 两者都匹配。

**Read/Edit 规则路径语法**：

```json
{
 "permissions": {
 "allow": [
 "Read",
 "Edit(/src/**/*.ts)"
    ],
 "deny": [
 "Read(./.env)",
 "Edit(//etc/passwd)",
 "Read(~/.ssh/*)"
    ]
  }
}
```

![教学配图](/assets/AI-images/docimg-44f5340805a90658f53036486f42cf48.webp)

**WebFetch 和 MCP 工具规则**：

```json
{
 "permissions": {
 "allow": [
 "WebFetch(domain:github.com)",
 "mcp__puppeteer",
 "mcp__database__query"
    ],
 "deny": [
 "WebFetch(domain:internal.company.com)",
 "mcp__database__drop_table"
    ]
  }
}
```

### 配置文件层级

权限配置可以在多个层级设置，按从高到低的优先级排序，如下表所示。

![教学配图](/assets/AI-images/docimg-15b072d945b6fb86b88b30be4c8c48be.webp)

高优先级的配置覆盖低优先级。如果项目配置禁止了某个操作，用户配置无法覆盖。

### CLI 工具控制

除了配置文件，还可以通过 CLI 参数临时控制工具：

```
# 限制可用工具集
claude --tools "Read,Grep,Glob"

# 预授权特定命令（执行时不弹窗）
claude --allowedTools "Bash(npm run *)" "Bash(git diff *)" "Read"

# 禁用特定工具（从上下文中完全移除）
claude --disallowedTools "Bash(curl *)" "Edit"
```

![教学配图](/assets/AI-images/docimg-00e9b5483debb8e72d202f5e30732a05.webp)

这些控制机制同样适用于子代理配置：

```yaml
---
name: code-reviewer
description: Review code for security and quality issues
tools: Read, Grep, Glob          # 只给只读工具
model: sonnet
---
```

## 工具扩展与架构定位

下面来看工具扩展的部分。

### 工具能力的三个层次

内置工具覆盖了大部分编码任务，但连接外部系统时需要扩展。工具能力可以分为三个层次——从内置原语到 Bash 可达到 MCP 扩展，每一层都在前一层的基础上拓展能力边界。

![教学配图](/assets/AI-images/docimg-921c81bc3bd14aa2b4491ad44b5485f7.webp)

通过 Bash，Claude 已经可以运行任何命令行工具。那为什么还需要 MCP？三个理由：**结构化输入输出**（MCP 返回结构化数据，不需要解析文本）、**工具发现**（连接一个 MCP Server，所有工具自动可用）、**安全隔离**（MCP 在 Server 端做访问控制，比 `Bash(curl *)` 精细得多）。这些正是上一讲（第 17 讲）详细讲解的内容。

### 工具是基础，其他机制是上层建筑

回顾一下 Tools 与其他扩展机制的关系。

![教学配图](/assets/AI-images/docimg-9a968e98b1902b93056314afaf93519d.webp)

![教学配图](/assets/AI-images/docimg-c295f4911e6b52b2f6bea7c68ef0412d.webp)

这种分层设计让你可以在不同粒度上精确控制 Claude 的能力边界。所有你在前面学过的扩展机制 SubAgents、Skills、Commands、Hooks、MCP，都建立在 Tools 基础上。理解了工具系统，就理解了整座大厦的地基。

## 总结一下

这一讲我们像庖丁解牛般，把 Claude Code 的工具系统彻底拆开来看了看。

**Agentic Loop** 是 Claude Code 的工作核心：收集上下文 → 采取行动 → 验证结果，循环往复。工具是行动的载体，没有工具的 Claude 只能输出文本。Claude Code 作为 Agentic Harness，把模型和工具连接起来。

**工具设计哲学**遵循 Unix 原则——十几个精选的原语工具覆盖了五个原子操作：感知（Read）、搜索（Glob/Grep）、修改（Edit/Write）、执行（Bash）、获取（Web）。涌现公式：原语工具 × LLM 推理 × 反馈循环 = 无限复杂能力。重构、调试、部署这些高级能力不需要专门的工具，它们是原语工具在 LLM 推理驱动下的涌现行为。

**权限控制**分层相当精细。权限模式从 default 到 bypassPermissions 六档可调；规则语法支持通配符、路径模式、域名限制；配置层级从 Managed（组织级）到 User（个人级）四层叠加。

**工具扩展**分三个层次：内置原语 → Bash 可达 → MCP 扩展。Tools 是基础层，Sub-Agents、Skills、Hooks、MCP 这些上层建筑， 都建立在 Tools 层之上。

## 思考题

1. 如果你要设计一个“只能读代码、不能修改任何东西”的子代理，应该给它配置哪些工具？
2. 我们说“重构”不是一个工具，而是多个原语工具在 LLM 推理驱动下的涌现行为。请选择你工作中的一项复杂任务（如“数据库迁移”、“API 版本升级”），分解它由哪些原子操作组成。
3. 为什么 Bash 命令的“不再询问”授权是永久的，而文件编辑的授权只在会话内有效？这种设计背后的安全考量是什么？
4. 如果你担心 Claude 通过 Bash 执行 `curl` 访问不该访问的 URL，有哪些防护手段？
5. 课程里提到 Claude Code 选择了“~15 个原语工具”这个平衡点。如果让你为某个特定领域（比如数据科学、运维、前端开发）设计一个 AI Agent 的工具集，你会选择哪些原语？为什么？

## 下一讲预告

工具系统定义了 Claude Code **能做什么**，但到目前为止，我们一直有一个前提：你得坐在终端前面，实时和 Claude 对话。如果 Claude 能在没有人的情况下自动工作呢？

下一讲，我们将学习 **Headless 模式与 CI/CD 集成**——让 Claude Code 在无人值守的情况下静默运行。你将学会如何在 GitHub Actions 中配置 Claude Code、如何用 Headless 模式实现自动化代码审查，以及如何将 Claude Code 嵌入持续集成流水线，让它成为团队 DevOps 工作流的一部分。

欢迎你在留言区参与讨论，如果这节课对你有启发，别忘了分享给身边更多朋友。
