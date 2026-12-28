---
title: 阶段作业｜让你的 Agent 学会“慢思考 + 动手做事”
date: 2026-12-28 16:29:24
permalink: /pages/ai2aaf55b5/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

课程更新到第 06 讲，我们已经一起完成了：

- Main Loop（Agent 如何持续运行）
- 慢思考（Thinking 阶段拆分）
- Provider 抽象（接入大模型）
- Tool Registry（工具注册与分发）
- YOLO 工具哲学（用最少工具完成最多事情）

接下来，是时候把这些能力“合起来用一次”了👇

## 🎯 **作业目标（当前阶段）**

基于你已有的 Agent Harness，实现一个：

👉 **“能慢思考、会用工具、能推进任务”的 Agent**

---

### 🟢 **Level 1（目前可以完成｜基于前 6 讲）**

让你的 Agent 具备以下能力：

1️⃣ **慢思考（Thinking 阶段）**

- 在 Main Loop 中，显式区分 Thinking / Acting
- 先思考“下一步做什么”，再执行

2️⃣ **工具调用（Tool Registry）**

- 至少接入 1 个工具（如：文件读取 / 简单编辑）
- 通过统一注册与分发机制调用（而不是写死）

3️⃣ **YOLO 执行一次完整任务**

- 给定一个目标（如：读取一个文件并总结）
- Agent 自己决定调用工具并完成任务

👉 关键词：**慢思考 → 动手做 → 得到结果**

---

### 🟡 **Level 2（进阶｜可提前探索）**

在 Level 1 基础上尝试：

- 让 Thinking 阶段更结构化（比如输出“计划”而不是一句话）
- 支持多步执行（一次任务不一定一步完成）
- 尝试让 Agent 根据情况选择不同工具（而不是固定一个）

👉 关键词：**让 Agent 开始“连续行动”**

---

### 🔴 **Level 3（挑战｜对标业界 Claude Code 最佳实践）**

如果你有兴趣，可以结合 Claude Code 设计思路，尝试：

- 做一个更清晰的循环：Thinking → Acting → Observation → 再思考
- 让 Agent 根据执行结果调整下一步行为
- 尝试优化 Prompt 结构（思考 vs 执行分离）

👉 关键词：**让 Agent 开始“像一个系统在运转”**

\*\*Claude Code 源码泄漏存档：\*\*[https://github.com/FlyAIBox/civil-engineering-cloud-claude-code-source-v2.1.88](https://github.com/FlyAIBox/civil-engineering-cloud-claude-code-source-v2.1.88)

---

## 📦 如何**提交 & 提交内容与格式**

按以下结构提交到本讲留言区（缺一不可）：

1️⃣ **代码仓库（必需）**

- 提供 GitHub / Gitee 链接
- 至少包含：Main Loop、Thinking、Tool 调用核心代码

2️⃣ **运行演示（必需）**

- 一段真实任务执行过程（建议贴日志）
- 示例格式：
- 用户输入
- Thinking 输出
- Tool 调用
- 最终结果

3️⃣ **设计说明（必需）**

请用 3～5 句话说明：

- 你的 Main Loop 是怎么设计的？
- Thinking 和 Acting 是如何拆分的？
- Tool Registry 是如何组织的？

👉 不要求长，但要讲“你的取舍”

---

## 🧪 **我们会重点关注什么？（评分标准）**

不是看“功能多不多”，而是看这 3 点：

✅ **结构是否清晰**（有没有真正拆出 Thinking）

✅ **是否解耦**（Tool 有没有通过 Registry 管理）

✅ **是否可扩展**（能不能自然加新工具 / 新步骤）

💬 **加分项（可选）**

- 有清晰的日志输出（能看到 Agent 的“思考过程”）
- 有失败案例（以及你是怎么修的）
- 有自己的小优化（哪怕很简单）

📌 **说明**

- 不要求一步到位，可以随着课程进度不断升级
- 欢迎把你的执行过程（Thinking / Tool 调用 / 输出）贴出来
- 我们会挑选一些实现做点评（重点看“设计”，不只是结果）

**课程结课后一周，我们会选择其中最佳的 5 个设计方案，给予奖励并在课程内公示。**

**奖励：价值 99 元的课程阅码，现有课程任选**

好记性不如烂笔头！如果你已经学完更新的内容，希望你可以好好完成以上作业，**以输出倒逼输入**，相信会有意想不到的收获～

也欢迎大家在评论区说说目前卡在哪一块，我们会优先在后面的内容里重点补上。

👉 **好课推荐**：《AI 原生开发工作流实战》**Tony Bai 出品，已完结**

——Claude Code + SDD，打造你的自动化 AI 工作流

![image-1](/assets/AI-images/docimg-6143fb1643c904e9f332e553dac8a5bd.webp)
