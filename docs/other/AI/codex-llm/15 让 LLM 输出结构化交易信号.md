---
title: 13｜让 LLM 输出结构化交易信号
date: 2026-12-28 16:29:24
permalink: /pages/aie8734db3/
author: 
  name: 北鸟南游
  link: https://shenshuai89.github.io/
---

作者：袁从德

你好，我是袁从德。

第 12 讲我们完成了模型标准化输入搭建，这节课我们将聚焦模型输出层工程约束。市场上下文准备完成后，不能直接将“偏多”“谨慎观望”“可逢低关注” 这类自然语言定性结论作为标准化研究信号，所有模型判断必须收敛至固定枚举标签、有界数值分数、可溯源证据、任务状态、失败兜底逻辑、人工复核门禁六套可校验规则。

本讲 Codex 的核心职责，并非美化模型自然语言结论，而是把“LLM 合规输出标准”固化为可自动化校验的业务契约：读取信号生成逻辑、校验字段枚举与数据 Schema、执行结构化输出边界测试，并将非法字段、运行失败、人工复核标记完整落盘归档。LLM 仅负责产出候选信号，Codex 提供程序可强制执行的约束校验，证明候选信号具备标准化消费能力。

本讲的最终交付物为**一套完整结构化信号契约**，实现三大能力：程序全自动解析，研究员人工复核阻断，规则基线 / 风控流程 / 审稿流程多级拦截。一份合规入库信号契约必须同时覆盖：合法枚举集合、数值上下界、证据溯源链路、任务生命周期状态、异常回退策略、Web3 专属阻断规则、人工复核结论，任意一项缺失仅能标记为模型草稿，禁止写入正式研究库。

## 1. 先构建规则基线，再定义标准化契约

不要从零设计一套理想化信号格式。本讲复用仓库已有业务文件 `src/dashboard/signal_analysis.py`：该模块读取离线测试样本，聚合 K 线行情、市场情绪、资金持仓、交易执行计划四大维度数据，输出一套可被 LLM 接管、异常时自动回退的标准化基线信号。

规则基线承担两层核心作用：

- 不依赖大模型密钥、完全可复现，提供无模型干扰的客观基准。
- 为 LLM 输出划定最低合规边界：模型可在证据充足时补充推理说明，但不得篡改基线预设字段、枚举值域、风控约束。

关键边界说明：基线输出仅为离线样本驱动的计算结果，不代表我们对实时行情的主观判断，更不构成价格涨跌预测。

代码 13-1 运行当前 BTC 离线样本的规则基线。先把真实输出拿到手，再讨论字段契约。

```
$env:PYTHONPATH="src"
$env:DASHBOARD_DATA_MODE="offline"
$env:DASHBOARD_OFFLINE_SOURCE="fixture"
@'
from dashboard.signal_analysis import run_signal_analysis

payload = run_signal_analysis("BTC")
print(payload["engine"])
print(payload["signal"], payload["signalLabel"])
print(payload["confidence"], payload["score"])
print(payload["summary"])
print(payload["tradePlan"]["stopLoss"])
print(len(payload["logicFlow"]))
'@ | python -
```

**代码 13-1 离线 BTC 样本生成规则基线信号（可直接运行）**

执行离线教学样本后，实测输出示例：

```
sandbox-rule-based
WEAK_SELL 偏空观望
12.6 -10.5
偏空观望 · 置信度 12.6% · 得分 -10 多维证据尚未形成一致方向，保持观望。
58337.0
4
```

相较于模糊的自然语言判断，结构化输出一次性明确 6 项工程关键信息：计算来源、标准化信号标签、置信强度、方向量化分、止损失效阈值、完整推理链路；同时严格区分“研究观测信号”与“实盘交易指令”。

图 13-1 将代码输出拆解为五大标准化链路：行情快照采集、多维证据聚合、字段门禁校验、标准化研究输出、人工复核归档。

![教学配图](/assets/AI-images/docimg-7ef9ce4af6801eb6a625c62fdbbca90f.webp)

> ⚠️ 重点提醒：本条输出 `WEAK_SELL` 仅由当前离线 Fixture 样本计算得出，不代表中长期行情判断。更换数据源、样本切片、模型权重后，信号会同步变动；只要执行命令、输入样本、字段契约保持可复现，专栏无需固化单一静态市场结论。

大模型擅长生成流畅文字解释，但量化研究禁止将自然语言直接作为信号。例如“短线偏多，等待突破确认”，人可主观解读，程序无法映射至 `BUY/WEAK_BUY/HOLD` 任一合法枚举。字段契约的核心价值，就是将模糊自然语言转化为机器可校验、可统计的标准化字段。

表 13-1 是本讲使用的最小字段契约。它不追求覆盖所有交易研究场景，而是先保证输出能被解析、复核和拒绝。

| 字段 | 作用 | 合法范围 | 失败处理 |
| --- | --- | --- | --- |
| `signal` | 方向标签 | `STRONG_BUY` 到 `STRONG_SELL` 的枚举 | 非法时回退规则基线 |
| `signalLabel` | 中文显示标签 | 与 `signal` 语义一致 | 缺失时使用基线 |
| `confidence` | 输出强度 | 0 到 100 | 越界时降级复核 |
| `score` | 方向强弱 | -100 到 100 | 越界时人工复核 |
| `summary` | 简短解释 | 只引用已有证据 | 补造事实则停止 |
| `logicFlow` | 推理路径 | 固定步骤数组 | 不完整时不进入结论 |

**表 13-1 结构化交易研究信号的最小字段契约**

标准合法信号 JSON 模板：

```json
{
 "engine": "llm",
 "signal": "WEAK_SELL",
 "signalLabel": "偏空观望",
 "confidence": 12.6,
 "score": -10.5,
 "summary": "多维资金、K线、情绪指标未形成多头共识，维持观望",
 "logicFlow": [
 "1. 1h级别均线拐头向下",
 "2. 永续资金费率无多头支撑",
 "3. 市场恐慌情绪小幅抬升"
  ],
 "tradePlan": {
 "stopLoss": 58337.0
  },
 "reviewFlags": []
}
```

非法输出对照样例（系统自动拦截）：

```json
{
 "signal": "BUY_NOW",
 "confidence": 130,
 "summary": "未来3小时币价将大幅上涨"
}
```

处理逻辑：非法枚举回退基线、置信度超限标记复核、摘要包含未来信息直接阻断入库。

> 关键界定：结构化信号仅作为研究观测载体，必须经过复核、实验设计后，才可进入回测或人工审稿流程，严禁对接实盘下单。`confidence=80` 不代表上涨概率 80%，该数值仅在独立样本外校准后才可用于概率换算。

`confidence` 与 `score` 职责严格拆分：

- confidence：模型对当前推理结论的确信强度，非涨跌概率。
- score：多空方向量化编码，非预期收益预测。拆分两个字段，从根源规避“置信度高 = 预期收益高”的常见误读。

`summary` 字段强制绑定输入证据：摘要提及“资金大幅流入”，必须可追溯至快照时间、资金指标字段、数据源；若新增原始输入不存在的事实，判定为模型幻觉，直接阻断结论生成。

## 2. 搭建 JSON 多层校验门禁，约束模型输出

文件 `src/dashboard/llm_signal.py` 中常量 `SIGNAL_KEYS` 固化 7 类唯一合法信号枚举：`STRONG_BUY`、`BUY`、`WEAK_BUY`、`HOLD`、`WEAK_SELL`、`SELL`、`STRONG_SELL`。相比无约束自由文本，固定枚举可实现批量统计、批量回测、自动化复核，完全适配量化工程体系。

### 2.1 清洗模型文本，安全提取 JSON 对象

代码 13-2 展示 `_extract_json`。它处理模型常见输出：有时模型会把 JSON 包在 Markdown 代码块里，这里先清理外层代码块，再用 `json.loads` 解析。

```python
import re
import json
from typing import Any, Dict

def _extract_json(text: str) -> Dict[str, Any]:
 try:
        cleaned = text.strip()
 # 剥离markdown json代码块标记
 if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        payload = json.loads(cleaned)
 return payload if isinstance(payload, dict) else {}
 except json.JSONDecodeError:
 # JSON解析失败，直接返回空字典，触发基线兜底
 return {}
```

**代码 13-2 通用 JSON 提取工具（含异常捕获）**

JSON 解析成功仅代表输出可读，不代表信号合规。我们需明确区分“可解析 JSON”与“合格入库信号”两个概念，避免概念混淆。

### 2.2 非法枚举、超限数值强制回退基线，留存复核标记

核心原则：不自动美化模型错误，所有异常完整留痕，便于后续模型缺陷统计。代码 13-3 展示 `_merge_llm` 的门禁逻辑。如果模型给出非法 `signal`，代码回到规则基线信号；如果 `confidence` 或 `score` 越界，代码保留基线数值，并写入 `reviewFlags`，提醒人工复核。

```python
from typing import Any, List, Dict

def _bounded_number(
    val: Any,
    default: float,
    low: float,
    high: float,
    flag: str,
    review_flags: List[str]
) -> float:
 """数值边界约束，超限写入复核标记并返回默认基线值"""
 if val is None:
 return default
 try:
        num = float(val)
 if low <= num <= high:
 return num
        review_flags.append(flag)
 return default
 except (ValueError, TypeError):
        review_flags.append(flag)
 return default

def _merge_llm(baseline: Dict[str, Any], llm: Dict[str, Any], model: str) -> Dict[str, Any]:
    merged = dict(baseline)
    review_flags: List[str] = []
 # 校验信号枚举
    SIGNAL_KEYS = {"STRONG_BUY", "BUY", "WEAK_BUY", "HOLD", "WEAK_SELL", "SELL", "STRONG_SELL"}
    signal = str(llm.get("signal") or baseline.get("signal") or "HOLD").upper()
 if signal not in SIGNAL_KEYS:
        signal = str(baseline.get("signal") or "HOLD").upper()
        review_flags.append("INVALID_SIGNAL_FALLBACK")
 # 约束置信度、方向得分值域
    confidence = _bounded_number(
        llm.get("confidence"),
        default=baseline.get("confidence") or 0,
        low=0, high=100,
        flag="CONFIDENCE_OUT_OF_RANGE",
        review_flags=review_flags,
    )
    score = _bounded_number(
        llm.get("score") if llm.get("score") is not None else baseline.get("score"),
        default=baseline.get("score") or 0,
        low=-100, high=100,
        flag="SCORE_OUT_OF_RANGE",
        review_flags=review_flags,
    )
    merged.update({
 "ok": True,
 "engine": "llm",
 "signal": signal,
 "signalLabel": llm.get("signalLabel") or baseline.get("signalLabel"),
 "confidence": confidence,
 "score": score,
 "summary": llm.get("summary") or baseline.get("summary"),
    })
 # 合并基线与新增复核标记
 if review_flags:
        merged["reviewFlags"] = [*(baseline.get("reviewFlags") or []), *review_flags]
 return merged
```

**代码 13-3 业务源码：非法信号和越界数值进入复核标记**

若模型输出非法标签 `BUY_NOW`、超限置信度 `130`，系统不会自动修正美化，而是强制复用基线数值，并写入 `reviewFlags` 作为可审计的研究证据。

复核标记是模型评估核心指标：评估模型版本时，除方向命中率外，必须统计非法枚举、数值越界、证据缺失的触发频次。频繁触发兜底回退的模型，不能判定为具备更强行情洞察力。

## 3. 让异步任务状态可解释

结构化约束不仅作用于信号字段，同样覆盖异步分析任务状态。文件 `src/dashboard/signal_tasks.py` 将 LLM 行情分析封装为后台异步任务，定义四类互斥状态：`pending`、`running`、`done`、`failed`。

前端仅展示空数据，无法区分三类场景：任务未启动、计算中、模型执行报错。标准化状态将模糊区间完全拆分：未完成仅代表计算链路运行中，不等于无行情结论；任务失败代表链路异常，仅 `done` 状态才可读取完整信号数据。

### 3.1 提交任务并轮询结果

代码 13-4 是 `submit_task` 和 `poll_task` 的核心路径。`submit_task` 创建任务并启动后台线程；`poll_task` 根据任务状态返回结果、错误或进行中状态。

```python
import threading
from dashboard.task_store import create_task, get_task, _run_task

def submit_task(symbol: str, model: str) -> Dict[str, Any]:
    task_id = create_task(symbol, model)
 # 后台守护线程执行分析逻辑
    thread = threading.Thread(target=_run_task, args=(task_id, symbol, model), daemon=True)
    thread.start()
 return {"ok": True, "taskId": task_id, "status": "pending"}

def poll_task(task_id: str) -> Dict[str, Any]:
    task = get_task(task_id)
 if not task:
 return {"ok": False, "message": "task not found"}
    status = task.get("status", "pending")
 if status == "done":
 return {"ok": True, "status": "done", "data": task.get("result") or {&#125;&#125;
 if status == "failed":
 return {"ok": False, "status": "failed", <span class=[Truncated]
```
