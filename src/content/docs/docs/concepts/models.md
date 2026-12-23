---
title: Models
description: Foundation models as controllers. Backends, observation formatters and decision parsers, and switching models while the world runs.
---

A model controller (`murmind.inference.ModelController`) has three replaceable parts:

| Part | What it does | Built in |
|---|---|---|
| `ModelBackend` | takes requests, returns answers later in simulated time | `mock` (cost model of a GPU server), `openai` (any OpenAI-compatible server, several replicas and models), `function` (any blocking Python call) |
| `ObservationFormatter` | local observation to model input | `JsonFormatter`, `TextFormatter`, `ChatFormatter` (system message, images from an [image camera](../sensors/)) |
| `DecisionParser` | model output to skill calls, messages and memory | `JsonParser` (optionally with a constrained-decoding schema), `ToolCallParser` |

```python
from murmind.models import ChatFormatter, JsonParser, ModelController, TextFormatter, make_backend

backend = make_backend("openai", servers=["http://gpu1:8000/v1", "http://gpu2:8000/v1"], model="Qwen/Qwen3-8B")
ctrl = ModelController(backend, ChatFormatter(TextFormatter(), system=MY_PROMPT), parse=JsonParser(schema=True),
                       max_tokens=256, name="planner", version="v3")
```

Each part can be replaced on its own. Backends, formatters and parsers are registered in `murmind.registry` (kinds `backend`, `formatter`, `parser`), so scenario files can name them.

## Prompts

Any function `(agent_id, event, obs) -> str | messages | ModelInput` is a formatter. The JSON schema for constrained decoding (`decision_schema()`) and the tool definitions (`skill_tools()`) are built from the skills registered in `murmind.skillkit`, so a new skill, preset or composite reaches the models without further work.

Sensor readings can go into the observation with `Cognition(..., sensors={"camera": camera.describe, "radio": radio.received})`. Agent ids in them become local handles (`neighbor:k`, or `seen:k` for an agent that is not among the neighbors) and global positions are dropped.

## Backends

- **Mock.** In `MockBackend` a Python function writes the answer, and a cost model of a GPU server decides how long it takes. This tests scheduling, batching and back-pressure at scale.
- **OpenAI-compatible.** `RemoteGateway` sends requests to vLLM, SGLang or any OpenAI-compatible server, to the least busy replica.
- **Function.** `FunctionBackend(lambda request: my_client.chat(request.prompt))` wraps any blocking call.
- **Your own.** Subclass `murmind.inference.ThreadedBackend` and implement `complete(request)`. Calls run in a thread pool and each answer lands in simulated time after the wall time it took. Register it with `murmind.models.register_backend(name, factory)`.

In asynchronous mode latency is mapped to simulated time and a decision lands late.

## Fast mode

By default an answer that took L seconds of wall time lands L x `time_scale` simulated seconds after the request, so a run with a real server is paced to wall time. With a latency model the run is not paced: each answer lands after the latency the model declares, and the simulation waits for that answer before it passes its landing time.

```python
from murmind.inference import FixedLatency, RecordedLatency, RemoteGateway, TokenLatency

backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=FixedLatency(2.0))         # every answer: 2 s
backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=TokenLatency(0.3, 0.02))   # 0.3 s + 0.02 s per output token
backend = RemoteGateway(urls, "Qwen/Qwen3-8B", latency=RecordedLatency.from_log("decisions.jsonl", seed=1))
```

A run in fast mode depends on its seed and on the model's answers (temperature 0), and the simulation runs as fast as the servers answer. `backend.timing` describes the mode, and decision records carry it. `latency_model("fixed:2")` builds one from a short text, which is also the form scenario files use (`latency: "fixed:2"`). `FunctionBackend` takes the same `latency` argument, and checkpoints save fast-mode requests in flight.

## Serving and load testing

```bash
python -m murmind.serve --model Qwen/Qwen3-8B --gpus 1,2,3 --urls-file urls.txt -- --max-model-len 4096
python -m murmind.loadtest --url $(cat urls.txt) --model Qwen/Qwen3-8B --agents 1000 --interval 5
```

`murmind.serve` starts one vLLM server per GPU group and prints their URLs. Keep the simulation on its own GPU. `murmind.loadtest` measures how many model-controlled agents a set of servers can carry.

## Switching models while the world runs

```python
cog = Cognition(world, [(rule_ids, rules), (model_ids, ctrl)], cfg)
world.step(10_000)
cog.assign(model_ids[:500], other_ctrl)                 # another controller for these agents
cog.assign(model_ids[500:], model="Qwen/Qwen3-32B")     # same controller, another model of its backend
cog.assign(new_ids, ctrl, pending="land", wake=True)    # let answers in flight arrive; wake at once
cog.assign(some_ids, None)                              # release: they keep running their skill
```

`pending="drop"` (default) forgets answers still in flight for switched agents and wakes them again. Every switch goes to `world.events` and to the decision log. Rules, mock models and remote models run side by side.

A scenario file declares which agents ask which model of their backend, and when that changes:

```yaml
models:
  - {agents: [scouts], model: forager-lora-v1, version: v1}   # a subset on a LoRA adapter from the start
  - {at: 20, model: forager-lora-v1, version: v1}             # every model agent from t = 20 s
```

Each switch keeps the agents' formatter and parser, is written to the decision log and survives checkpoints. `model: null` returns to the declared model.

See the [models example](../../examples/models/), [decision logs and datasets](../datasets/) and [fine-tuning](../finetune/).
