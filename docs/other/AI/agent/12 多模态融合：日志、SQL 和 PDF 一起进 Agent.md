---
title: 10｜多模态融合：日志、SQL 和 PDF 一起进 Agent
date: 2026-12-28 16:29:24
permalink: /pages/ai890f52eb/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

![封面](/assets/AI-images/docimg-4be10545415fd1c1e9156e4fb5d79f7f.webp)

你好，我是黄佳。今天我们一起来谈谈多模态，这也是感知模块的最后一讲——**多模态融合（Multi-Modal Fusion）**。

前面三讲，我们一直在讲 Agent 怎么“看对东西”：第 7 讲学习哪些信息先进来，第 8 讲关注进来以后怎么压缩，第 9 讲讨论不知道在哪儿的信息怎么探索。今天这一讲再往前走一步：Agent 接收到的信息，很多时候一开始就不是同一种形态，我们需要想想如何整合。

一个老练的编辑产出一篇财经类稿件，他不会全做成纯文字。他知道什么该用图、什么该用表、什么该用文字。市场规模趋势用折线图（空间关系是信号）、财务数据用表格（结构是信号）、分析观点用文字（逻辑是信号）。

报纸编辑整理多模态信息的这种敏感度，Agent 工程师和 Agent 也需要好好学习😗。

![配图](/assets/AI-images/docimg-ec8f712b215267e2dc45e73cb51aaa80.webp)

人理解世界，从来不是只靠单一信息通道。我们看一份研报，不只是读文字，还会扫图表、看趋势线、对数字、找脚注；我们排查一次故障，只读日志不够，还会看监控曲线、trace、SQL 结果、服务拓扑；我们理解一个客户问题，也不只读一段话，还会综合截图、录音、工单历史和系统状态。

人的大脑有一个隐含的“世界模型”，会把不同感官来的信号拼在一起：文字告诉我们逻辑，图表告诉我们关系，表格告诉我们结构，声音告诉我们情绪，日志告诉我们过程。哪条通道里的信号更关键，大脑会自动调权重。

Agent 处理多路信息源时也需要这个世界模型。比方说一家券商需要做研报分析 Agent。具体要求是，给定一份 80 页的 PDF 行业研报，Agent 需要输出：核心论点摘要、所有数字结论的事实核查、给客户经理的销售要点提炼。

怎么做呢？先看看最容易想到的方式为什么不行。

我们可以走大一统（all in one prompt）路线：把 PDF 完整塞进 Claude。一份 80 页文本加上图表混合的 PDF，摘要部分可能还 OK，图表理解和数字核查部分很可能出问题。如果 Agent Agent 看到了图但没把 y 轴刻度看清，就有可能把研报里“市场规模 5800 亿”误报成“5800 万”。

我们也可以全转文本。用 OCR 加上 PDF 文本提取的方式，把 80 页内容全部转成 markdown 喂进去，但这样做之后所有图表的空间信息丢光了。Agent 看到“图 4.2 市场规模趋势图”这一行字，但看不到图本身。

上面场景和提示词够不够好、模型强不强关系不大，根因是数据形态不对。

所以这里我们需要重新设计一下细节，不同信息形态的内容分别处理。

文本部分，用 PDF 解析器抽取文本骨架，包括 TOC、章节摘要还有关键句子。解析器有很多，比如 RAG 训练营里我常用的就是 Unstructed 工具；表格用 Tabula 转成 markdown 格式；市场规模、增长趋势、市场份额这类关键图表保留为图片，通过 API 传给多模态模型；其他装饰图（公司 logo、模板图标）直接丢弃。

![配图](/assets/AI-images/docimg-6a7747e659ec99228395cd5203731943.webp)

在上面这个过程中，图、文、表这些信息还需要通过元数据来进行链接，让 Agent 知道它们之前的关联，这样才能让所有数字核查正确。只有“数据该长什么样”这个形态正确了，Agent 才更像一个懂研报的人。

## 多模态融合模式（Multi-Modal Fusion）

多模态模式处理的是这样一类问题：Agent 接到的输入不再只是纯文本，而是同时包含图片、文字、表格、日志、PDF、截图，甚至音频和视频。工程师要做的是**先判断每一种数据最适合以什么形态被模型消化，再把它们带着关联关系合并到推理层**。

它在双轴图谱里的位置，落在**感知 × 并行**的交点。

- 认知功能上，它属于感知，因为它决定 Agent 最终看到什么。
- 执行拓扑上，它属于并行，因为多种异构数据源会同时进入系统，每一种都应该走最适合自己的处理路径。

也是它和前三讲的本质区别：上下文分诊、语义压缩、渐进发现，主要处理的是“哪些 token 进来、怎么压、怎么找”；而多模态融合处理的是更前面的一步：**数据在进入 Agent 之前，应该先变成什么形态。**

![配图](/assets/AI-images/docimg-161de28d932d0710dbd55011f5629e45.webp)

什么时候该用？只要 Agent 接到的输入不是干净纯文本，就应该考虑这个模式。比如金融研报分析、运维日志诊断、PDF 合同审阅、客户工单截图分析、代码评审中的架构图理解、医疗场景里的影像与病历联合分析。真实生产系统里，纯文本输入正在变少，混合形态输入才是常态。

什么时候不需要用？如果输入本身就是干净文本，比如简单客服问答、文本翻译、短代码补全，就可以直接进入推理。但要小心一种常见误判：很多看起来是文本任务的场景，实际运行时用户会上传截图、贴日志、转发邮件、附 PDF。只要这些异构材料出现，多模态融合就已经进入系统了。

简单来说：\*\*空间关系本身是信号，就保留为图；否则，尽量转成紧凑、可检索、易压缩的文本或者清晰的结构（如 Json Schema）。\*\*架构图、流程图、UI 设计稿 这类材料，价值往往在空间关系里，应该保留为图。表格、字段截图、错误日志、合同条款这类材料，核心价值在文字和结构里，通常应该转成 markdown、JSON 或结构化文本。不过，真正落到生产里，还需要更细的决策卡，判断每一种输入形态该走哪条处理路径。

## 工程现场切片

这一节挑两个最有代表性的工程切片。

第一，Claude Vision API 的 token 数学，帮你算清“保留为图”的真实成本；

第二，Hermes Agent 的多模态融合工程，重点看音频 STT 流水线和 lazy import；

### 切片一：Claude Vision API 的 token 数学

很多工程师对“保留为图”还是“转成文本”的成本判断并不准确。我们先把 Anthropic Vision API 的 token 计算方式摆出来。

图片 token 数可以粗略按下面公式估算：

tokens = width × height / 750

单图通常还有上限限制。以 1024×1024 的图片为例，大约是 1400 token 左右。

这个数字很有意思。对比一段 1500 字的中文 markdown，大约 800 token。一张 1024×1024 的图，差不多相当于 1.5 倍左右的同长度文本。这个比值和很多人的直觉不同：图片并没有想象中那么贵。

比如一张完整架构图，里面有 5 个组件、8 条连线和若干标注。如果强行转成文字描述，可能要写 800 到 1200 字才能说清楚。这样的图保留为图片，反而可能更划算，也更不容易丢空间关系。

PDF 的情况就不同。一份 30 页的文本密集型 PDF，通过 PDF API 处理可能消耗五六万 token，平均每页接近 2000 token。80 页研报如果整份暴力喂进去，很容易超过 15 万 token。大文档场景里，“整份 PDF 直接喂模型”往往会变成成本和稳定性的双重压力。

这里还有一个关键变量，提示词缓存（prompt caching）。重复使用的 PDF、图片或长上下文，如果能走 cache，后续调用成本会明显下降。对于合同审阅、研报分析这类场景，同一份文件往往会被多次问答、摘要、核查。把可复用内容放进 cache，可能直接改变这个 Agent 的经济模型。

工程师拿到这些数字以后，最该做的一件事是：统计你的 Agent 每天处理多少重复文档。如果同一份 PDF、合同、研报被反复调用，cache 通常值得优先接入。

### 切片二：Hermes Agent 多模态融合的最完整工程

第二个切片来自 Hermes Agent。它的价值不只在于能处理图文，还在于它把音频输入也纳入了 Agent 流水线：支持麦克风实时录音、mp3/wav 文件输入，以及 macOS、Linux、Windows、WSL 等环境下的音频设备适配。

更值得注意的是它规定音频相关依赖必须 lazy load，不能在 module 顶层直接 import。

```
Lazy audio imports -- never imported at module level to avoid crashing
in headless environments (SSH, Docker, WSL, no PortAudio).
```

这行注释背后，其实是多模态工程很容易踩的坑。

Agent 会运行在各种环境里：本机、CI、Docker、远程 SSH、WSL。很多环境没有音频设备，也没有 PortAudio。如果启动时就硬 import 音频库，Agent 可能在还没处理任何音频任务之前就直接崩掉。

Hermes 的做法是把这些非纯文本能力延迟加载。只有用户真的使用音频功能时，才加载相关库；如果当前环境不支持，就优雅降级，而不是影响整个 Agent 启动。

这个原则同样适用于 vision、PDF 解析、音频 STT、视频帧抽取等依赖。生产里常见的问题是，一个用户根本用不到的多模态库，因为写在 import 顶部，导致 Agent 在容器或 CI 里启动失败。

凡是 80% 用户不会用到、且对运行环境有依赖的库，比如 `cv2`、`pydub`、`pdfplumber`、`transformers`，都应该考虑放到函数内部 lazy import，或者用 `try-except` 做优雅降级处理。这一步看起来很小，但对 Agent 的部署兼容性非常关键。

## 8 框架横切：每家是怎么做多模态的

把 8 个 Agent Harness 放在一起看，多模态融合这一栏的差异非常明显。有些框架重投入，比如 Claude Code、Hermes、Gemini CLI；有些框架几乎不把多模态作为主线能力，比如 Codex CLI、Aider。这不是谁先进、谁落后，而是场景不同。

![配图](/assets/AI-images/docimg-a038ed5579ace30916a144e0158a2764.webp)

\*\*可以发现多模态投入和 Agent 场景强相关。\*\*编程 Agent 的主战场是代码、文件、终端、测试和 git diff，所以 Codex CLI、Aider 这类工具不一定需要重点关注多模态。它们更关心 repo search、edit loop、test loop。但通用助理、客服 Agent、研究分析 Agent、金融研报 Agent 就不一样。它们面对 PDF、截图、表格、图表、日志、邮件、音频，输入是天然混杂的。对这类 Agent 来说，多模态融合不是锦上添花，而是基础能力。

所以问题不是“框架有没有多模态”，而是**你的 Agent 面对的世界，是不是本来就是多模态的。**

Gemini CLI 的大上下文和视频能力代表了另一条路线，模型窗口足够大时，可以减少一部分预处理，让模型直接接收更多原始材料。这在视频、复杂图文混合材料里有价值，因为手工抽帧、切片、转写、对齐本身成本很高。但它不代表所有输入都该直接塞进大窗口。长日志、SQL 大结果集、海量表格、批量 PDF 仍然需要流水线处理。窗口变大，只是提高了上限，不会自动解决成本、噪声、延迟和可控性问题。

成熟的做法是先判断业务输入的形态，再决定多模态的投资深度。不要因为模型支持多模态，就把所有东西原样塞进去；也不要因为系统当前是文本 Agent，就假设用户永远不会上传截图、PDF 或日志。

## 工业级实现：可观测多模态融合的最小骨架

多模态融合不能只是一个 `parse_file()` 函数。生产里的融合器（fuser）至少要做三件事：

1. 识别输入形态；
2. 按形态分发到不同处理路径；
3. 记录每次处理的 trace，方便后续排查成本、延迟和质量问题。

下面是一个最小骨架实现。完整代码请参考这里。

首先定义输入形态：

```python
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Callable, Optional
from datetime import datetime

class ModalityType(Enum):
    TEXT = "text" # 直接进入上下文
    IMAGE = "image" # 空间关系是信号，保留为图
    TABLE = "table" # 转 markdown
    LOG = "log" # bash 预过滤 + sub-agent
    PDF = "pdf" # TOC + 关键页 + 抽取文本
    AUDIO = "audio" # STT 转文本
    SQL_RESULT = "sql_result" # 抽样 / compact table
```

每条输入都带一个业务提示。这个 `hint` 很重要，它告诉系统这份材料的业务含义，比如“市场规模图”“auth 服务日志”“用户上传截图”。

```
@dataclass
class ModalityInput:
 type: ModalityType
    payload: Any
    hint: str = ""
    keep_as_image: bool = False
```

然后定义融合事件。多模态融合一定要可观测，否则你只知道 token 涨了，却不知道是图片涨了、PDF 涨了，还是日志预过滤失效了。

```
@dataclass
class FusionEvent:
 modality: ModalityType
    tokens_out: int
    processing_ms: int
 method: str
 timestamp: str = field(
        default_factory=lambda: datetime.utcnow().isoformat()
    )
```

核心类只做一件事，按形态分发。

```
class MultiModalFuser:
 def __init__(
        self,
        ocr_tool: Optional[Callable] = None,
        stt_tool: Optional[Callable] = None,
        pdf_extract: Optional[Callable] = None,
        log_subagent: Optional[Callable] = None,
        bash_filter: Optional[Callable] = None,
    ):
 self.ocr = ocr_tool
 self.stt = stt_tool
 self.pdf_extract = pdf_extract
 self.log_subagent = log_subagent
 self.bash_filter = bash_filter
 self.events: list[FusionEvent] = []
```

这里用的是原子工具注入，而不是把 OCR、STT、PDF 解析、日志分析全部写死在类里。这样同一套融合器（fuser）可以跑在不同环境：本地 OCR、云端 OCR、企业内部 PDF 解析器，都可以替换。

核心分发逻辑如下：

```python
def fuse(self, inputs: list[ModalityInput]) -> dict:
    content_blocks = []

 for inp in inputs:
        t0 = datetime.utcnow()

 if inp.type == ModalityType.TEXT:
            output = {"type": "text", "text": inp.payload}
            method = "direct"

 elif inp.type == ModalityType.IMAGE or inp.keep_as_image:
            output = self._as_image_block(inp.payload)
            method = "vision"

 elif inp.type == ModalityType.TABLE:
            md = self._table_to_markdown(inp.payload)
            output = {"type": "text", "text": md}
            method = "table_to_md"

 elif inp.type == ModalityType.PDF:
            extracted = self.pdf_extract(inp.payload)
            text = self._build_pdf_summary(extracted, inp.hint)
            output = {"type": "text", "text": text}
            method = "pdf_extract"

 elif inp.type == ModalityType.LOG:
            filtered = self.bash_filter(inp.payload, inp.hint)
            structured = self.log_subagent(filtered)
            text = self._format_log_structured(structured)
            output = {"type": "text", "text": text}
            method = "bash_filter+subagent"

 elif inp.type == ModalityType.AUDIO:
            transcript = self.stt(inp.payload)
            output = {"type": "text", "text": transcript}
            method = "stt"

 else:
            text = str(inp.payload)[:5000]
            output = {"type": "text", "text": text}
            method = "fallback"

        content_blocks.append(output)
        tokens = len(str(output)) // 4

 self.events.append(FusionEvent(
            modality=inp.type,
            tokens_out=tokens,
            method=method,
            processing_ms=int(
                (datetime.utcnow() - t0).total_seconds() * 1000
            ),
        ))

 return {
 "content": content_blocks,
 "total_tokens_estimate": sum(e.tokens_out for e in self.events),
 "fusion_trace": self.events,
    }
```

这段代码里有几个关键决策。

第一，图片可以被强制保留。

```
keep_as_image=True
```

默认规则能覆盖大多数情况，但业务里一定会有例外。比如一张双 Y 轴图、一张架构图、一张 UI 设计稿，它的空间关系本身就是信号，不能简单转成文字。

第二，日志必须走流水线。

```
bash_filter → log_subagent → structured summary
```

长日志不能直接进主上下文。先用便宜工具粗过滤，再用低成本 Sub-Agent 提炼结构化摘要，最后只把摘要交给主控 Agent。

第三，PDF 不应该默认整份塞进去。

```
TOC + key_pages + business_hint
```

大多数 PDF 任务并不需要全文原样进入上下文。先提取目录、关键页、章节摘要，再按任务选择关键图表和表格，通常更稳也更便宜。

最后加一个最小健康检查。它不判断答案对不对，只监控 fusion 有没有异常膨胀。

```python
def health_check(self) -> dict[str, str]:
 if not self.events:
 return {"status": "no fusion events"}

    report = {}
    total = sum(e.tokens_out for e in self.events) or 1

 for modality in ModalityType:
        tokens = sum(
            e.tokens_out for e in self.events
 if e.modality == modality
        )
        ratio = tokens / total

 if modality == ModalityType.IMAGE and ratio > 0.5:
            report["image_token_overshoot"] = (
 f"image tokens = {ratio:.1%}, "
 "check whether some charts should be tables or markdown"
            )

 if modality == ModalityType.LOG and ratio > 0.4:
            report["log_token_overshoot"] = (
 f"log tokens = {ratio:.1%}, "
 "bash filtering may not be working"
            )

 return report
```

这个 `health_check` 的价值在于提前发现形态异常。

- 如果某天 image token 占比突然超过 50%，可能是有大量表格或装饰图被当成图片保留了。
- 如果 log token 占比突然超过 40%，可能是 bash 预过滤没有生效。
- 如果 PDF token 持续过高，可能是关键页抽取规则太松。

所以，这段代码真正表达的是\*\*多模态融合要按形态分发、计量、排障。\*\*没有 `FusionEvent`，多模态融合就是黑盒。出了问题以后，你只知道 Agent 变贵、变慢、变不准，却不知道是哪一种输入形态在拖垮系统。

## 业务级实现：金融研报分析 Agent 的多模态融合流水线

前面的骨架版代码说明了 Multi-Modal Fusion 的基本结构。现在把它放进一个真实业务场景：金融研报分析 Agent。

![配图](/assets/AI-images/docimg-8244ebecc0bed9c00f9d15a5ef7539c5.webp)

假设客户经理上传一份 80 页 PDF 研报，文件大约 14MB。Agent 要输出三类结果：

```
核心论点摘要
数字结论核查
给客户经理的销售要点
```

这类任务最容易犯的错误，是把整份 PDF 原样交给模型。这样做看起来简单，但成本高、噪声大，而且图表和数字核查容易出错。正确做法是先做多模态拆解，把不同形态的数据转成最适合推理的表示。

这套流程可以分三步。

### 步骤一 融合层分发

Agent 接到 PDF 后，先由 `MultiModalFuser` 拆分输入。

```
PDF 主体：
抽取 TOC、章节摘要和关键页。
例如 TOC 约 120 token，关键页 3 页 × 2K，约 6K token。

关键图表：
识别市场规模、市占率、增长趋势、估值、渗透率等图表。
假设保留 5 张关键图，每张约 1.4K token，合计约 7K token。

表格：
全部转成 markdown。
假设 12 张表，每张约 200 token，合计约 2.4K token。

装饰图：
公司 logo、模板图标、章节封面、页脚装饰，直接丢弃。
```

这样处理后，Fusion 总产出大约 16K token。如果暴力全喂，可能接近 90K token。差距不只是成本，也直接影响模型能否稳定抓住关键证据。

业务对象可以很简单：

```
@dataclass
class ResearchReport:
    pdf_path: str
    report_type: str # industry / company / macro
    industry: str
    target_audience: str # institutional / retail / broker
```

真正体现业务知识的，是关键图表识别规则：

```
@dataclass
class CriticalChartSpec:
    pattern_keywords: list[str] = field(default_factory=lambda: [
 "市场规模", "市占率", "增长趋势",
```
