---
title: Models
description: Plug in backends, formatters and parsers, switch models while the world runs, and learn from the log.
---

A model controller has three replaceable parts (`murmind.models`):

| Part | What it does | Built in |
|---|---|---|
| `ModelBackend` | takes requests, returns answers later in simulated time | `mock` (cost model of a GPU server), `openai` (any OpenAI-compatible server, several replicas and models), `function` (any blocking Python call) |
| `ObservationFormatter` | local observation -> model input | `JsonFormatter`, `TextFormatter`, `ChatFormatter` (system message, images) |
| `DecisionParser` | model output -> skill calls, messages, memory | `JsonParser` (optionally with a constrained-decoding schema), `ToolCallParser` |

```python
from murmind.models import ChatFormatter, JsonParser, ModelController, TextFormatter, make_backend

backend = make_backend("openai", servers=["http://gpu1:8000/v1", "http://gpu2:8000/v1"], model="Qwen/Qwen3-8B")
ctrl = ModelController(backend, ChatFormatter(TextFormatter(), system=MY_PROMPT), parse=JsonParser(schema=True),
                       max_tokens=256, name="planner", version="v3")
```

Sensor readings can go into the observation: `Cognition(..., sensors={"camera": camera.describe, "radio": radio.received})`. Agent ids in them become the local handles the agent uses elsewhere (`neighbor:k`, or `seen:k` for an agent that is not among its neighbors) and global positions are dropped.

Any function `(agent_id, event, obs) -> str | messages | ModelInput` is a formatter. The schema for constrained decoding and the tool definitions come from the skills registered in `murmind.skillkit` (`decision_schema()`, `skill_tools()`), so a new skill, preset or composite reaches the models without further work. Outcome lines of composite skills list each step, so they are also the evidence for summarizing new skills.

## A new backend in 20 lines

Subclass `ThreadedBackend` and implement `complete`. Calls run in a thread pool and the answer lands in simulated time after the wall time it took. For example, a local Transformers model:

```python
from murmind.inference import Completion, ThreadedBackend
from murmind.models import register_backend


class TransformersBackend(ThreadedBackend):
    name = "transformers"

    def __init__(self, model_id: str, device: str = "cuda:1", **kw):
        super().__init__(max_concurrency=1, model=model_id, **kw)
        from transformers import AutoModelForCausalLM, AutoTokenizer
        self.tok = AutoTokenizer.from_pretrained(model_id)
        self.lm = AutoModelForCausalLM.from_pretrained(model_id, torch_dtype="auto").to(device)

    def complete(self, r):
        msgs = r.messages or [{"role": "user", "content": r.prompt}]
        ids = self.tok.apply_chat_template(msgs, add_generation_prompt=True, return_tensors="pt").to(self.lm.device)
        out = self.lm.generate(ids, max_new_tokens=r.max_tokens, do_sample=False)
        text = self.tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
        return Completion(text, ids.shape[1], out.shape[1] - ids.shape[1])


register_backend("transformers", TransformersBackend)
```

For a one-off, `FunctionBackend(lambda request: my_client.chat(request.prompt))` is enough. A backend that batches itself (like the mock) implements `submit`, `poll`, `drain`, `busy` and `close` directly.

## Fast mode: not paced to wall time

By default an answer that took L seconds of wall time lands L x `time_scale` simulated seconds after the request, so a run with a real server is paced to wall time. With a latency model the run is not paced: the answer lands after the latency the model declares, and the simulation waits until that answer has arrived before it passes its landing time.

```python
from murmind.inference import FixedLatency, RecordedLatency, RemoteGateway, TokenLatency

backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=FixedLatency(2.0))         # every answer: 2 s
backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=TokenLatency(0.3, 0.02))   # 0.3 s + 0.02 s per output token
backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=RecordedLatency.from_log("decisions.jsonl", seed=1))
```

`RecordedLatency` draws from the latencies of an earlier decision log, one per request in submission order, with its own seed. A run in fast mode depends on its seed and on the model's answers (temperature 0), not on how fast the servers are; the simulation runs as fast as the servers answer. `backend.timing` describes the mode (`{"mode": "fast", "latency": {...}}` or `{"mode": "paced", ...}`), and decision records carry it as `timing`. `latency_model("fixed:2")` builds one from a short text. `FunctionBackend` takes the same `latency` argument.

## Switching models while the world runs

```python
cog = Cognition(world, [(rule_ids, rules), (model_ids, ctrl)], cfg)
world.step(10_000)
cog.assign(model_ids[:500], other_ctrl)                 # another controller for these agents
cog.assign(model_ids[500:], model="Qwen/Qwen3-32B")     # same controller, another model of its backend
cog.assign(new_ids, ctrl, pending="land", wake=True)    # let answers in flight arrive; wake at once
cog.assign(some_ids, None)                              # release: they keep running their skill
```

`pending="drop"` (default) forgets answers still in flight for switched agents and wakes them again. Every switch goes to `world.events` (so a `Recorder` keeps it) and to the decision log. Rules, mock models and remote models run side by side; the cognition layer polls every backend in use.

## Decision records and training data

With `CognitionConfig(log_path=...)` (or `Cognition(..., log=DecisionLog(path, metrics=fn))`) every decision is written with the local observation, the model input, the raw answer, the parse and validation result, the skill calls, and the model name, version and backend. When a skill call ends, an outcome line follows: status (done, failed, timeout, replaced), duration and the change of local metrics (own position, neighbor count, plus whatever `metrics(cog, agent)` returns). See `murmind/records.py` for the line types.

```bash
python -m murmind.dataset sft decisions.jsonl --out sft.jsonl --keep succeeded
python -m murmind.dataset preferences decisions.jsonl --out pairs.jsonl
python -m murmind.dataset trajectories decisions.jsonl --out best.jsonl --window 30 --top 0.1
```

In Python, `dataset.sft(recs, keep=...)`, `dataset.preferences(recs, score=..., key=...)` and `dataset.trajectories(recs, score=...)` take your own filters and score functions. Exported inputs are the logged model inputs.

`switch_models.py` runs all of this with mock models:

```bash
python examples/models/switch_models.py --out runs/switch_models
```

The run switches 50 agents to model B at 30 s, dropping the answers still in flight for them, and makes about 6,000 decisions in 60 s. The log gives about 1,150 SFT examples and a few dozen preference pairs.

![Agents by controller](../../../../assets/figures/models.png)

*The run at 60 s, trails over the last 30 s. Gray agents follow the flocking rule, teal ones model A, and orange ones switched from model A to model B at 30 s.*
