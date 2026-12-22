---
title: Reinforcement learning
description: A multi-agent environment over one shared world, with batched observations and fast resets.
---

A `SwarmEnv` is a multi-agent environment on one world, not one copy per agent: every learning agent acts in the same simulation and interacts with the others physically and through its sensors.

```python
from murmind.rl import SwarmEnv

env = SwarmEnv(build, agents=np.arange(200),
               obs=["sensor:neighbors.range", "sensor:neighbors.count", "self:vel_body"],
               action="skill_params:flock:align,cohere,separate,speed",
               reward=lambda w, ids: ..., horizon=100, decision_hz=5)
obs = env.reset(seed=0)
obs, reward, done, info = env.step(policy(obs))
```

- **Locality.** Observations are built per agent from its own state and its sensors only. Rewards and termination may use global information, since they are never shown to the agents.
- **Batched.** Observations `(n_agents, obs_dim)`, actions `(n_agents, act_dim)`, rewards and dones `(n_agents,)`.
- **Fast resets.** `build()` returns a fresh world. The environment takes a [checkpoint](../checkpoints/) of it once, and every reset restores and reseeds it. `reset_fn(world, rng)` may randomize the start, and `reset(from_=checkpoint)` starts from any saved state.

## Observations

| Spec | Value per agent |
|---|---|
| `"sensor:<sensor>.<output>"` | a sensor output, or `"sensor:<sensor>.valid"` |
| `"attr:<name>"` | an agent attribute |
| `"self:vel_body"` | own velocity in the body frame (forward, left) |
| `"self:speed"`, `"self:status"`, `"self:skill"`, `"self:nbr_count"` | own state |
| `"self:heading"`, `"self:pos"`, `"self:vel"` | own heading and self-localization (world frame) |
| `callable(world, ids)` | anything else; its locality is your responsibility |

## Actions

| Spec | Action |
|---|---|
| `"velocity"` | (forward, left) in m/s in the body frame, clipped to `max_speed` |
| `"skill_params:<skill>"` | all parameters of a skill, clipped to their declared bounds |
| `"skill_params:<skill>:<p1>,<p2>"` | only these parameters; the others keep the values set by `build` |

With PyTorch installed (`pip install -e ".[rl]"`), `backend="torch"` returns CUDA tensors that share memory with the world where possible and takes tensors as actions. `VecSwarmEnv` runs K independent worlds side by side, and `ParallelSwarmEnv` gives a PettingZoo-parallel-style view with dicts keyed by agent name.

See the [learning example](../../examples/rl/).
