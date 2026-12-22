---
title: Decision logs and datasets
description: Record what every agent saw, asked and answered, and export it as fine-tuning data for external trainers.
---

## Decision logs

With `CognitionConfig(log_path=...)`, or `Cognition(..., log=DecisionLog(path, metrics=fn))`, every decision is written as one JSON line: the local observation, the model input, the raw answer, the parse and validation result, the skill calls, and the model name, version and backend. When a skill call ends, an outcome line follows.

| Line type | Contents |
|---|---|
| decision | time, agent, event, prompt, answer, error, decision, observation, controller, model, version, backend, latency, tokens |
| `outcome` | the decision it belongs to, the skill and arguments as called, the composite it belongs to, duration, status (done, failed, timeout, replaced, unfinished) and the change of local metrics |
| `model` | the controller and model, at their first use |
| `switch` | a model switch: time, agents, controller, what happened to answers in flight |
| `meta` | what the run was, for example the scene; the first line, if given |

Local metrics are the agent's own position and neighbor count by default; `metrics(cog, agent) -> dict` adds more. They label outcomes only and never enter the model input. Outcome lines are also the evidence for [skill learning](../skill-learning/).

## Training data

`murmind.dataset` joins every decision with the outcomes of the skill calls it started and exports what a model was given and what it answered. Inputs are exactly the logged model input, so a fine-tuned model sees exactly what the agent saw. Outcomes and metric changes select and score examples and never enter an input.

```bash
python -m murmind.dataset sft decisions.jsonl --out sft.jsonl --keep succeeded
python -m murmind.dataset preferences decisions.jsonl --out pairs.jsonl
python -m murmind.dataset trajectories decisions.jsonl --out best.jsonl --window 30 --top 0.1
```

```python
from murmind import dataset

recs = dataset.load("decisions.jsonl")
dataset.write_jsonl(dataset.sft(recs, keep=dataset.succeeded), "sft.jsonl")
dataset.write_jsonl(dataset.preferences(recs, score=dataset.default_score), "pairs.jsonl")
```

The outputs are JSON lines of chat messages, preference pairs and trajectories, ready for an external fine-tuning framework. The fine-tuned model then goes back in through any backend, and `cog.assign` can switch agents to it while the world runs (see [models](../models/)).
