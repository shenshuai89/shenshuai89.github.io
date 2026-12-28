---
title: 14｜进度追踪：长任务中别让 Agent 走丢
date: 2026-12-28 16:29:24
permalink: /pages/ai2f0a92e9/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

![封面](/assets/AI-images/docimg-3ad58d580a872e9e4af4476666090e1c.webp)

你好，我是黄佳。

上一讲 RAG 解决的是“取”：聚焦于这一轮的 Agent 该在外部大库里取回哪一点证据。这一讲要面对的问题则更加令人头疼。Agent 已经开始干活了，任务很长，中间要调工具、读文件、写代码、查资料、等人审、修错、再修错。**跑到一半以后，它怎么确保自己还在朝原来的目标走**？这就是记忆模式组的第三个具体模式，进度追踪（Progress Tracking）要解决的事儿。

## 人类团队的软件工程管控系统

在关心 Agent 怎么做之前，我们先看看传统人类团队的长周期软件工程任务都怎么处理。

周一早上，工程经理把团队叫进会议室，说这个月最重要的任务，是把薪酬系统里的异常核验流程补齐，让 6 月批次能顺利上线。会上大家分了工，有人去核对规则，有人负责接口联调，有人补测试，有人准备人审清单。会后，每个人都散开去忙自己的任务。

到了周三，写接口的人正在 debug 一个权限报错，越修发现问题越深，感觉整体设计有好多隐藏的漏洞待修补，不知不觉就花了半天时间；补测试的人发现历史数据里有一列字段命名不统一，于是开始顺手清洗数据；负责规则的人又临时被拉去开另一个会，回来后不翻会议纪要，根本想不起来上次讨论到哪一步。

如果这个团队没有任何外部项目管理工具，这个项目很快就会散掉。大家每个人都在勤奋工作，但勤奋不等于还朝同一个目标前进。人之所以没有那么容易彻底迷失，是因为我们的工作环境里已经有了一整套“防跑偏装置”。

![配图](/assets/AI-images/docimg-bb0016a6cd853aea8cf073374f840612.webp)

发现项目出问题之后，我们会通过会议纪要把原始目标重新固定下来，提醒大家“我们这周要交付的不是所有问题都解决，而是让 6 月薪酬批次能进入人审”；通过项目计划会把长目标拆成阶段，让人知道现在做的是“异常核验”，不是“完整规则治理”。任务清单会告诉你还有哪些事没做；测试清单会告诉你事情做完没有；审批节点会拦住那些不能直接进行的高风险动作；而同事的提醒、代码 review、晨会同步，又会不断把局部工作重新拉回到全局目标上。此外我们还有一整套业务系统和数据库，可以随时查阅数据的来源和状态。

## 为什么要有进度追踪

**人并不是只靠脑子记住一切。 人是靠一整套外部化支架，才把一个长项目稳稳推进下去的**。还记得导论里讲的草稿纸吗？工具刚返回、判断还没定、方案还没排除，这些都先落在草稿纸上。进度追踪做的，就是把草稿纸上那些值钱的判断，蒸馏成一份下一轮还能接着用的进度账单。

长程任务的 Agent 尤其需要进度追踪。因为真实工作流里，任务动辄几十轮、上百轮，Agent 一开始记得目标，走着走着被细节牵走。一个局部错误没纠正，后面十步都在这个错误上搭楼。它解决了一个小问题，却忘了原来要交付什么。最后日志很长、工具调用很多，结果离目标越来越远。

这也是为什么长程 Agent 里的进度追踪，不能只理解成一张 todo list。 它真正要补的，是人类工作里那些默认存在、但 Agent 天然缺失的工程支架。

- 一份像 **会议纪要** 一样的 **目标契约** ，反复提醒“这次到底要交付什么，不要交付什么”；
- 一份像 **项目计划** 一样的 **里程碑状态** ，告诉 Agent 现在推进到哪一段；
- 一份像 **工作日志** 一样的 **进度账本** ，记录关键决策、证据和下一步动作；
- 一套像 **测试清单和审批节点** 一样的 **验证闸门** ，防止任务“看起来完成了，其实没有验收”；
- 还要有一类机制比人类的提醒、领导的监控更加自动化：我们可以让 Agent 持续监控自己是不是已经偏离原目标，我把这个方法称为 **漂移哨兵** 。

人做长项目，靠的是会议纪要、项目计划、任务清单、测试清单、审批节点和同事提醒。Agent 做长项目，也要有对应的外部支架，而且要更显式、更结构化、更可恢复。

![配图](/assets/AI-images/docimg-803aaa09ab94dab8fc778260b40567ee.webp)

这正是进度追踪的意义。**除了给 Agent 加一个“记录做了什么”的日志工具之外，我们还需要给它补上一整套“怎样在长任务里不迷失”的工程支架**。

## 进度追踪的来龙去脉

进度追踪在双轴框架里面落在记忆行、编排列。

![配图](/assets/AI-images/docimg-39100ed5c8ace9cc4611196bf0846bae.webp)

为什么是记忆？因为它保存的是一次任务的执行轨迹：原始目标、当前里程碑、已完成步骤、关键决策、阻塞点、验证结果、下一步动作。

为什么是编排，而不是链式？因为**进度状态不是某一步算完之后、把结果传给下一步那么简单，它更像一个横切在所有步骤之上的协调者，始终拥有一份任务台账。**（每一个编排模式都是该模式组中最复杂、最不好掌握的模式，还望大家认真学习、耐心去理解，同时多做讨论。）

长任务里的迷失，通常是一点点积累出来的，很少一步崩掉。常见问题有五种。

- 最常见的是 **目标漂移** 。原来要“完成可上线的 auth.py 重构”，跑着跑着可能变成“把当前这个 import error 修干净”。局部目标越来越具体，越来越占注意力，最后这个小目标做完了，Agent 却没有回到全局。
- 第二种是 **状态漂移** 。Agent 以为环境是 A，真实环境已经是 B；以为文件改完了，其实保存失败；以为测试跑过了，其实只跑了一部分。目标看着没错，但它对世界的记账错了。
- 第三种是 **错误放大** 。长任务是链式依赖，第一步误判了一个 schema 字段，后面的查询、验证、文档都会顺着这个误判长出来，最后是一整套看似完整、方向却错的产物。
- 第四种是 **细节过载** 。碰上一个不完美的设计、一条 Warning Message，Agent 容易围着它越钻越深，把预算耗在一个小坑里，忘了这个坑只是当前里程碑的一小部分。
- 还有一种很隐蔽，叫 **完成幻觉** 。Agent 把“计划上的 todo 都打勾了”当成“目标达成”。更新定价文档、通知销售、改 FAQ 都做了，却忘了验证真实报价系统有没有同步。

模型单步写代码、查资料、调用工具已经很强，但任务一拉长，规划错误、记忆受限、历史误差累积就会越来越显眼。

软件工程历史上有不少经典的进度追踪解决方案：

- 1987 年 Garcia-Molina 和 Salem 提出的 Saga，把一个长事务拆成一串可以交错执行的子事务，要么全部完成，要么用补偿动作回滚已经做的部分。这就是进度追踪里验证闸门加回滚的祖先。再往后，1992 年正式发表的 ARIES 把预写日志（write-ahead logging）做成工业标准：先把每一步写进日志，崩了再按日志恢复。今天我们让 Agent 先把每一步写入进度账、断了再从账本接上，用了一样的思路。
- 把“写日志”这件事抬到架构高度的，是 Martin Fowler 在 2005 年讲的事件溯源（Event Sourcing）：所有状态变更都以一串只追加的事件存下来，他打的比方正是会计账本，过往条目永不擦改，纠错靠追加补偿条目。后面我会反复强调“ **写账本，不是写流水账** ”，根源就在这里。
- 另外两条思路来自分布式系统，后面会各自对应到进度追踪的一个部件。崩溃恢复靠一致性快照，也就是今天 Agent 框架里的检查点（checkpoint）。不断比对“期望状态”和“真实状态”、有偏差就纠正的对账循环（reconciliation loop），则是我们后面要做的漂移哨兵的原型。到了 Agent 这一代，CoALA 框架把长期记忆分成情景、语义、程序三类，进度追踪所监控的正是情景记忆，也就是“这次任务到底发生了什么”。

但是我们不能直接照搬这些方法，因为传统系统的状态是确定的。一个 dashboard 请求要写哪张表、哪个字段，设计时就定死了。Agent 不一样，它的状态一半是基于当前语义叙事状态的（不是明确的字段值或 Yes / No），会被压缩、被改写、被重新解释，而且它每一步真正需要哪段记忆是不确定的。所以我们不能只搬结果，还要专门防范目标和判断在时间里漂移。

微软的 Magentic-One 的编排器会维护两本账，外层任务账本（Task Ledger）记事实、猜测和计划，内层进度账本（Progress Ledger）记当前进度、各 Agent 的分工和“任务完成没有”的判断，专家 Agent 只负责执行单步。

Anthropic 的多智能体 SubAgents 系统也类似，主 Agent 先把计划写进持久记忆，再派生几个子 Agent，每个子 Agent 在自己独立的上下文窗口里干活，只回传一两千 token 的蒸馏摘要，主 Agent 负责综合，而不去接管子 Agent 的工作轨迹。

这就是 Agent 时代的工业界解决进度追踪问题的主流方案，也是编排和链式的分界。如果让子 Agent 把自己的本地消息、重试、中间失败一股脑灌回共享上下文，主 Agent 很快就会被污染。所以进度状态要由一个协调者集中维护，让每一步的局部噪音被隔离在子上下文里，目标、状态和机械参数不随链式传递漂移。

## 三平面分治：把“迷失”拆成三件事

我在设计模式之美专栏上线的直播分享中介绍过东方屹腾团队的金融 / 薪酬 SaaS 案例。其中提到，执行型 Agent 跑偏的代价比内容生成型严重得多。内容型跑偏，结果是报告不准、摘要偏题。执行型跑偏，做的是薪酬、报销、入职、代发、报税这些异构 API 编排，要传业务实体 id、金额、账号、税号、批次号，一个参数串错就是业务交付失败，甚至误操作。

这里最有价值的设计是把“会话状态”分成三个平面，不让它们混在一个上下文里。

```
SessionWorkspace  调度态：任务 DAG，ready / blocked / completed
SessionNarrative  叙事态：锚、账、集
SessionState      机械态：API 入参的可审计真值（带 Provenance）
```

很多长任务跑偏，就是把这三件事混在了一起：自然语言摘要里夹着业务 id，工具结果里夹着目标解释，然后又要求 LLM 从一堆文本里自己找出下一步该传哪个参数。分平面，就是先把责任分清楚。

下面我们一件一件看。

![配图](/assets/AI-images/docimg-e1d4fec3321c4a27119c55fb3e384a7e.webp)

## 叙事状态平面：锚、账、集

**叙事态可以收束为三个关键词：锚、账、集。锚锁住原始目标和边界，账记录里程碑级的进展和关键决策，集是每一步从账里投影出来的当前最该看的工作集。锚用于预防目标漂移，账用于预防历史断片，集用于预防上下文过载。**

先说**锚**。长任务不能只靠一句自然语言目标。用户说“帮我把这个月薪资跑一下”其实太过宽泛，Agent 会把它理解成建薪资组、改规则、同步考勤、核对社保、生成代发表、准备报税一大堆方向。所以要把目标冻结成一份可引用的契约（Spec）。

```
goal_id: payroll-run-shanghai-sales-202606
user_goal: 为上海市场部准备 2026 年 6 月薪资批次，按上月规则生成快照，核验异常后提交人审

success_criteria:
  - 员工范围为上海市场部 6 月在职员工
  - 复用 5 月规则，并记录本月差异
  - 创建薪资组和批次，相关 id 由 SessionState 托管
  - 生成快照，完成异常核验
  - 代发、报税、正式提交前进入人工 review

non_goals:
  - 不修改员工主数据
  - 不改规则模板
  - 不直接发起银行付款或税局申报

constraints:
  - 金额、账号、员工 id 只从工具返回和 SessionState 读取
  - 业务 API 入参需要记录 Provenance
  - 发现规则缺口或金额异常时暂停并请求人审
```

这份契约比 todo 稳定得多。todo 可以随便增删，目标契约不能，要改也得写一条 `goal_changed` 事件说明谁改的、为什么；它还同时写了 `success_criteria` 和 `non_goals`。很多 Agent 跑偏，就是因为只知道要做什么，不知道现在哪些事不要做；`non_goals` 是防止细节过载的一道护栏：Agent 看到薪资项名称不统一，可能花十几轮去做完整薪资科目治理，而当前任务只是生成可审核快照。

再说**账**。账不等同于日志，要记的不只是“做了什么”。它的英文是 ledger 而不是 log。log 像是流水账，ledger 像则会计账本，账本要能对账，这正和前面提到过的事件溯源概念对应。一条进度账至少记四样：发生了什么（event）、为什么这么做（decision）、根据什么判断（evidence）、状态发生了什么变化（state\_delta）。

```
event: 创建 2026 年 6 月上海市场部薪资组
decision: 复用 5 月薪资规则模板
reason: 用户要求"按上月规则"，本月规则变更未确认
evidence_refs:
 - tool:create_payroll_group#20260612-1005
 - policy/payroll-rule-2026-05.md
state_delta:
  write: [STATE.payroll_group_id]
 scope: company:acme / org:shanghai-sales / month:2026-06
next_action: 生成薪资批次，绑定 STATE.payroll_group_id
```

这样写，Agent 恢复时不用读完整对话，只读目标契约、当前里程碑以及最近几笔账就够了。在人进行审核的时候，也能一眼看出究竟是哪个决策把任务带偏了。而错误也不会悄悄放大，因为每个关键判断都有 evidence\_refs 进行证据的溯源，证据错了可以沿链路回滚。

最后说**集**。账会越来越长，不能每一步都塞进上下文。集就是从账里再蒸馏、裁剪出当前这一步最相关的一小包材料，和锚一起注入模型。它同时解决两件事：每次注入都带着锚，Agent 不会忘原始目标。每次只给当前子任务要的材料，Agent 也不会被全部历史淹没。这就是长任务里的“接手包”，**新一轮 Agent 先读锚和集，再按需回账本查证**。

这个锚、账、集的设计，比普通 todo 更接近长程任务的真实需要。Agent 每一步不需要看全部历史，只需要看当前步骤相关的那一小包“集”。但这个“集”必须带着锚，否则它会越来越像最近几轮聊天的摘要，慢慢脱离原目标。

![配图](/assets/AI-images/docimg-de1cc43cf555271a3dee7f1e6ab9310d.webp)

在这张架构图中，长任务的状态被拆成三个平面：`SessionWorkspace` 管“接下来该做什么”，也就是任务依赖和执行顺序；`SessionNarrative` 管“为什么这么做、当前做到哪”，用锚、账、集保存目标、进展和当前工作集；`SessionState` 管员工 id、金额、批次号等机械真值，并记录它们的来源（Provenance）。

每次推理时，模型不需要重读全部历史。编排器只把当前目标、当前工作集、下一步任务以及经过程序绑定的机械真值交给它。这样既能防止上下文过载，也能避免目标漂移和参数串错。

## 机械状态平面：别让 LLM 拼接真值

叙事态和机械态不是两套互不相干的记录，也不是把同一件事重复保存两遍。

叙事态用于服务模型推理。它告诉 Agent 原始目标是什么，当前进行到哪个里程碑，刚才为什么做出这个判断，下一步准备做什么。它保存的是任务的意义和脉络，所以由锚、账、集组成。

机械态则用于服务确定性执行。它告诉系统：当前薪资组的真实 id 是什么，批次属于哪个租户、部门和月份，金额是多少，这些值来自哪一次工具调用。它保存的是 API 真正需要的精确参数，所以由程序维护，不让模型在自然语言中复制和拼接。

两者通过状态引用衔接。前面锚、账、集管的是叙事态。执行型 Agent 还要单独管机械态。

叙事态不会把一个薪资批次的 ID `pg_84721` 直接塞进进度摘要，而是会写：

```
下一步创建薪资批次，需要 STATE.payroll_group_id。
```

执行前，编排器再从 SessionState 中解析这个引用，把真实值绑定到工具参数。工具执行成功后，新的机械真值写回 SessionState；与此同时，进度账本追加一条事件，记录这一步为什么执行、使用了什么证据、读写了哪些状态键、下一步是什么。

因此，一次完整动作会形成下面这条闭环：

```
叙事态提出动作意图
  ↓
调度态确认动作 ready
  ↓
编排器解析状态引用
  ↓
机械态提供精确参数
  ↓
工具执行
  ↓
机械态写入新真值
  ↓
叙事账本追加事件
  ↓
验证闸门对账
  ↓
调度态推进到下一步
```

可以把三者记成一句话：**叙事态管意义，机械态管真值，调度态管顺序，编排器负责把三者对齐。**

![配图](/assets/AI-images/docimg-2a39f5073539f783662edc85ddc7d9f9.webp)

机械平面、叙事平面和调度平面的交互

薪酬场景里，员工 id、薪资批次 id、银行账号、税号、金额、审批单号这些值，更像机械参数，要按位准确。让 LLM 从上下文里复制、改写、拼接它们，风险是很高的。这里的实操做法，是把这类值放进 SessionState，由程序维护，每个值都带一份数据的来源。之后再通过调度平面传递给 API 或者 Tools 来处理。

```
key: payroll_batch_id
scope: company:acme / org:shanghai-sales / month:2026-06
provider: create_payroll_batch
runtime_layer: plan_exec.M3.step1
value_ref: STATE.payroll_batch_id
trust: tool_output
```

LLM 可以说“下一步提交 6 月的薪资批次”，但真正传给 API 的 `payroll_batch_id`，由程序按坐标从 SessionState 读取。这样进度追踪才能回答执行型系统里最关键的问题：这个参数从哪来、在哪一步产生、后来被哪些工具用了。如果目标没偏、但参数串了，任务也一样会失败。叙事态靠锚账集，机械态靠状态平面和数据来源（Provenance）。

## 三个调度收敛器：复诵、哨兵、闸门

在调度平面中，还要有三个动作持续把任务往回收。

第一个是**复诵（Recitation）**。Manus 在文章指出：一个典型复杂任务平均要调大约五十次工具，这么长的循环，Agent 很容易偏题。Manus 的做法是不断重写 `todo.md`，把全局计划反复推回上下文的尾部。

![配图](/assets/AI-images/docimg-51f3a738a44c2981713654b01c859c13.webp)

第二个是**漂移哨兵（Drift Watchdog）**。光让 Agent 自己写进度还不够，要有一个哨兵定期问：你现在做的事，还跟原目标有关吗？

它可以先做得很简单，每隔固定步数或每个里程碑结束，用一个便宜模型或几条规则看几个分数：当前动作和原目标的相关度、当前里程碑有没有推进、关键结论有没有证据、最近错误是不是在累积。信号异常时不一定要终止任务，可以分级处理：相关度下降就触发复诵，里程碑停滞就要求缩小范围，证据变差就禁止汇报完成，错误压力上升就暂停进入诊断。

![配图](/assets/AI-images/docimg-06f29dc1802b121654198e9ed91967f0.webp)

第三个是**验证闸门（Verification Gate）**。长任务最怕“看起来很努力，结果没验收”。闸门要把每个里程碑的验收条件落成具体检查：快照人数等于员工范围吗，金额波动在可解释范围内吗，异常项都标出了吗，关键 id 都有 Provenance 吗，高风险动作还 blocked 吗，待人审清单生成了吗。不通过就置成 needs\_rework，写一条 failed\_gate 事件，回到对应里程碑，不许进入下一阶段。

很多企业长程 Agent 失败，就是因为没有闸门，从一个阶段自然滑到下一个，上一阶段的错误也自然跟着传递过去。这就是 Agent 时代的 Saga 补偿思路的具体实现。

![配图](/assets/AI-images/docimg-6ccdadd8d1a50c965c450bb915a1c9bf.webp)

## 一份可执行的长程任务状态

我们用一个真实的 Schema 来解释上面出现的许多新名词吧，通过这个 schema，普通的 TaskState 就变成了长程任务状态。

```python
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Any

class TaskStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    BLOCKED = "blocked"
    NEEDS_REVIEW = "needs_review"
    NEEDS_REWORK = "needs_rework"
    COMPLETED = "completed"

class DriftLevel(str, Enum):
    OK = "ok"
    WATCH = "watch"
    RECENTER = "recenter"
    PAUSE = "pause"

@dataclass
class GoalContract:
 """目标契约：把目标、边界和验收标准冻结下来。"""

    goal_id: str
    user_goal: str
    success_criteria: list[str]
    non_goals: list[str]
    constraints: list[str]
    version: int = 1

@dataclass
class Milestone:
 """里程碑：把远目标拆成可验收的近目标。"""

    milestone_id: str
    title: str
    acceptance: list[str]
    status: TaskStatus = TaskStatus.PENDING
    active_subgoal: str | None = None

@dataclass
class ProgressEvent:
 """
    进度账本中的一条事件。

    账本只追加，不覆盖。每一条记录都应说明：
    发生了什么、为什么这样决策、依据是什么、状态发生了什么变化。
    """

    event: str
    decision: str | None = None
    reason: str | None = None
    evidence_refs: list[str] = field(default_factory=list)
    state_delta: dict[str, list[str]] = field(default_factory=dict)
    next_action: str | None = None
    created_at: str = field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )

@dataclass
class MechanicalValue:
 """机械态：每个可复用的真值都带来源、层级和信任信息。"""

    key: str
    scope: str
    value_ref: str
    provider: str
    runtime_layer: str
    trust: str

@dataclass
class DriftSignal:
 """漂移哨兵：判断当前执行是否偏离目标、证据或里程碑。"""

    level: DriftLevel
    goal_relevance: float
    milestone_progress: float
    evidence_health: float
    error_pressure: float
    reason: str

@dataclass
class LongHorizonTaskState:
 """长程任务状态：保存恢复任务所需的最小可靠上下文。"""

    task_id: str
    goal: GoalContract
    milestones: list[Milestone]
    current_milestone_id: str
    status: TaskStatus

    ledger: list[ProgressEvent] = field(default_factory=list)
    working_collection: dict[str, Any] = field(default_factory=dict)
    mechanical_state: dict[str, MechanicalValue] = field(default_factory=dict)
    open_blockers: list[str] = field(default_factory=list)
    next_action: str | None = None
    last_drift_signal: DriftSignal | None = None

 def current_milestone(self) -> Milestone:
 """返回当前正在推进的里程碑。"""

 for milestone in self.milestones:
 if milestone.milestone_id == self.current_milestone_id:
 return milestone

 raise ValueError(
 f"Current milestone not found: {self.current_milestone_id}"
        )

 def resume_packet(self) -> dict[str, Any]:
 """
        生成恢复包。

        任务中断后，新一轮 Agent 不需要翻完整聊天记录，
        只读取这个包，就能知道目标、当前近目标、最近账本、开放阻塞和机械态索引。
        """

 return {
 "goal": self.goal,
 "current_milestone": self.current_milestone(),
 "working_collection": self.working_collection,
 "recent_ledger": self.ledger[-5:],
 "open_blockers": self.open_blockers,
 "mechanical_state_keys": sorted(self.mechanical_state.keys()),
 "last_drift_signal": self.last_drift_signal,
 "next_action": self.next_action,
        }

 def recitation_prompt(self) -> str:
 """
        生成复诵提示。

        每次继续执行前，把目标锚、当前里程碑和下一步动作推回上下文尾部，
        降低长程任务中的目标漂移。
        """

        milestone = self.current_milestone()

 return "\n".join(
```
