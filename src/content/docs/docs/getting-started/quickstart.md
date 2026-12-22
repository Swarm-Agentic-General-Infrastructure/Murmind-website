---
title: Quickstart
description: Run a flocking swarm from Python or from a scenario file, then render it.
---

## A swarm in Python

Each agent sees its 7 nearest neighbors within 3 m and runs the built-in `flock` skill. There is no global coordinator.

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
- `world.observe()` returns collective metrics computed from the global state. They are for measurement only and never reach an agent.

## The same run from a scenario file

A scenario file describes a whole experiment. The repository ships the flocking example as one:

```bash
pip install -e ".[yaml]"
murmind validate examples/scenarios/flocking.yaml
murmind run examples/scenarios/flocking.yaml --set vars.n=2000 --out runs/flocking
```

`run --out` writes `metrics.jsonl`, `result.json`, `scenario.json` and, since the file asks for a recording, `run.mrec`. See [Scenarios and CLI](../../concepts/scenarios/).

## Watch it

```bash
pip install -e ".[viz]"
python -m murmind.viz render runs/flocking/run.mrec --out flocking.mp4   # top-down video
python -m murmind.viz replay runs/flocking/run.mrec                      # Rerun desktop viewer
```

## Next steps

- Put a [foundation model in control](../../concepts/cognition/) of some agents.
- Write [a skill of your own](../../concepts/skills/).
- Browse the [examples](../../examples/flocking/).
