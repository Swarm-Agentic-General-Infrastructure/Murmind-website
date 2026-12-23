---
title: Cognition
description: Event-driven wake-up, the inference gateway and local communication.
---

The cognitive layer (`murmind.cognition.Cognition`) wakes agents on events, asks their controllers and hands the chosen skills to the GPU. Agents without a controller keep running their skills.

## One decision cycle

1. Physics steps on; sensing updates the neighbor lists.
2. The event detector finds agents that should wake.
3. A local observation is built for each of them.
4. Controllers answer. Model controllers go through the inference gateway, batched.
5. The answer is parsed and validated: format, then local visibility, then safety.
6. The skill layer executes the skill on the GPU for many physics steps.
7. A skill that ends, fails or times out raises a new event.

## Events

An agent wakes on `SAFETY`, `MESSAGE`, `SKILL_FAILED`, `SKILL_DONE`, `TIMEOUT`, `NEIGHBORS` (the neighbor count jumped), `INVALID` (the previous answer failed validation; the error is in the observation), `HEARTBEAT` (the longest allowed gap between decisions), `START` (the first wake, a newborn's wake or a switch of controller), `SENSED` (raised by an event source) and `READ` (the agent asked to read a playbook).

More wake sources plug in with `cog.add_event_source(fn, kind)`, where `fn(now)` returns `[(agents, info), ...]`, for example `Regions.event_source` for an object delivered or a region entered. `murmind.agents.event_kind(name, priority)` defines a new kind of event, and `cog.raise_event(agents, kind, info)` wakes agents with it.

`CognitionConfig` sets the behavior:

| Field | Default | Meaning |
|---|---|---|
| `mode` | `"async"` | `"async"`: physics never waits; `"sync"`: the world pauses until every answer is in |
| `check_hz` | 10 | how often events are detected |
| `heartbeat` | 10 | longest gap between decisions [s] |
| `heartbeat_max`, `heartbeat_growth` | None, 2 | adaptive heartbeat: the gap grows while the agent keeps its decision |
| `cooldown` | 1 | no new wake within this time after the last one [s] |
| `neighbor_change` | 3 | wake when the neighbor count changed this much |
| `max_retries` | 2 | invalid answers sent back to the model before giving up |
| `max_neighbors_in_obs` | 8 | neighbors listed in an observation |
| `log_path` | None | decision log (JSON lines) |

## Controllers

A controller answers `on_event(agent_id, event, obs)` with a `Decision`: skill calls, messages and a memory update. `RuleController(fn)` wraps a Python function and answers at once. A `ModelController` hands back a pending result that the gateway fills in later.

```python
from murmind.agents import Decision, RuleController, SkillCall
from murmind.cognition import Cognition, CognitionConfig

rules = RuleController(lambda i, e, o: Decision([SkillCall("flock")]))
cog = Cognition(world, [(rule_ids, rules), (model_ids, ctrl)], CognitionConfig(heartbeat=10.0),
                max_speed=0.6, skill_defaults={"flock": {"speed": 0.5}})
world.step(50_000)     # Cognition is an observer of the world
```

## What a model is offered

`Cognition(..., offer=fn)` picks the skills offered per decision, `fn(agent, obs, event) -> names`: a `SceneRetriever` over a [skill library](../skill-learning/), or `libs.offer` of per-agent [skill libraries](../skill-libraries/). The schema, tools and validation follow that list. Playbooks among the offered names reach the model through the observation. With `transfer=SkillTransfer(...)` skills also pass between neighbors over the channel.

`sensors={name: fn}` adds sensor readings to observations, for example `{"lidar": lidar.describe}`. An on-demand [image camera](../sensors/) renders the woken robots in one batch before their observations are built.

## Births and deaths

A dead agent is not woken and sends nothing, and an answer still in flight for it is dropped. A slot brought to life by `world.spawn` starts with a fresh mind (memory, plans, inbox and pending answer cleared) and wakes with `START`. What a newborn inherits, such as a skill library, is set by whoever spawned it.

## Locality

Observations hold only the agent's own state, its current neighbors by local handle (`neighbor:0`, nearest first), its inbox and its memory. Skill calls that name a neighbor are checked against the current neighbor list.

## Local communication

```python
from murmind.comm import ChannelConfig, LocalChannel

channel = LocalChannel(world.n, ChannelConfig(range=3.0, delay=0.2, drop=0.1), seed=0)
cog = Cognition(world, controllers, cfg, channel=channel)
```

A broadcast reaches the sender's current neighbors within the channel range; a direct message goes to one neighbor. Messages arrive late and are sometimes lost, and every message is counted in tokens as a communication cost.

For fast signals between skills there is also the `RangeBearing` sensor, a GPU broadcast of small vectors with range and bearing (see [sensors](../sensors/)).
