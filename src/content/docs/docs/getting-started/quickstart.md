---
title: Quickstart
description: Run a flocking swarm from Python or from a scenario file, put a model in control, and render it.
---

## A swarm in Python

Each agent sees its 7 nearest neighbors within 3 m and runs the built-in `flock` skill.

```python
import numpy as np
from murmind import AgentSpec, Recorder, World, WorldConfig

n, half = 2000, 45.0                      # agents, half the arena side [m]
rng = np.random.default_rng(0)
agents = AgentSpec(pos=rng.uniform(-0.9 * half, 0.9 * half, (n, 2)),
                   radius=0.15, k_nearest=7, sense_radius=3.0)
world = World(WorldConfig(half_size=half, seed=0, device="cuda:0"), agents)

world.set_skill(slice(None), "flock", {"speed": 0.5})   # missing parameters take their defaults
rec = Recorder(world, "run.mrec", fps=25)                # optional: record for replay

for _ in range(12):
    world.step(int(5 * world.cfg.physics_hz))           # 5 simulated seconds
    print(round(world.time, 1), world.observe())        # observer-side metrics, e.g. polarization
rec.close()
```

- `World(cfg, agents, env=None)` holds every agent's state on the GPU. Physics runs at `physics_hz` (500 by default), sensing and skills at `skill_hz` (50).
- `world.set_skill(ids, skill, params)` takes a skill name, a `Skill` value or an id. Parameters are a list in declaration order, a dict by name, or one row per agent.
- `world.observe()` returns collective metrics computed from the global state.

Without a GPU, use `device="cpu"`.

## A model in control

Put 200 robots of the flock under a model controller. Here a few lines of Python stand in for the model: the mock backend gives each answer the timing of a GPU server.

```python
import json
from murmind.cognition import Cognition
from murmind.models import JsonFormatter, JsonParser, ModelController, make_backend

def respond(prompt):                       # the model's answer: a skill call
    obs = json.loads(prompt)["observation"]
    call = {"skill": "flock"} if obs["neighbors"] else {"skill": "navigate_to", "args": {"x": 0.0, "y": 0.0}}
    return json.dumps({"skill_calls": [call]})

backend = make_backend("mock", respond=respond)
ctrl = ModelController(backend, JsonFormatter(), parse=JsonParser())
cog = Cognition(world, [(np.arange(200), ctrl)])    # robots 0-199 ask the model, the rest keep their skill
world.step(int(30 * world.cfg.physics_hz))
print(cog.stats)                                     # wakes, decisions, invalid answers, wakes by event
```

The robot wakes on events (a skill done or failed, a message, a change of neighbors, a heartbeat), and the model gets its local observation as JSON. To use a real model, start vLLM servers and point an OpenAI-compatible backend at them:

```bash
murmind serve --model Qwen/Qwen3-8B --gpus 1 --urls-file urls.txt     # one vLLM server per GPU group
```

```python
backend = make_backend("openai", servers=open("urls.txt").read().strip().split(","), model="Qwen/Qwen3-8B")
```

See [models](../../concepts/models/) for formatters, parsers, fast mode and switching models while the world runs, and [cognition](../../concepts/cognition/) for events.

## The same run from a scenario file

A scenario file describes a whole experiment. The repository ships the flocking example as one:

```bash
pip install "murmind[yaml]"
git clone https://github.com/Swarm-Agentic-General-Infrastructure/Murmind.git && cd Murmind   # the example files
murmind validate examples/scenarios/flocking.yaml
murmind run examples/scenarios/flocking.yaml --set vars.n=2000 --out runs/flocking   # --set world.device=cpu without a GPU
```

`run --out` writes `metrics.jsonl`, `result.json`, `scenario.json` and, since the file asks for a recording, `run.mrec`. See [Scenarios and CLI](../../concepts/scenarios/).

## Watch it

```bash
pip install "murmind[viz]"
murmind viz render runs/flocking/run.mrec --out flocking.mp4   # top-down video
murmind viz replay runs/flocking/run.mrec                      # Rerun desktop viewer
```

## Next steps

- Follow the [tutorials](../../tutorials/world/): build a world, watch it as you build, write a controller and a skill, and run a collective transport task end to end.
- Write [a skill of your own](../../concepts/skills/).
- Give every robot a [skill library](../../concepts/skill-libraries/) that evolves.
- Browse the [examples](../../examples/flocking/).
