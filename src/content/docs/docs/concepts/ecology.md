---
title: Ecology and evolution
description: Resources in the environment, energy in the agents, and births with inherited traits.
---

## Ecology

A resource field is a grid. Each cell holds an amount that agents standing on it eat and that grows back toward the cell's capacity. Agents on the same cell share what is there in proportion to how much each asks for. An agent gains energy by eating and spends it to live and to move (the cost grows with the square of its speed). When its energy runs out it dies. All of this runs on the GPU at the skill rate.

```python
from murmind.ecology import EcologyConfig, patchy_resources
from murmind.environment import Environment

env = Environment(resources=patchy_resources(half_size=50.0, total=8000.0, patches=8))
world = World(WorldConfig(half_size=50.0, ecology=EcologyConfig()), agents, env)
```

- `EcologyConfig`: `intake_rate`, `base_cost`, `move_cost`, `max_energy`, `initial_energy`.
- Resource fields: `uniform_resources`, `patchy_resources` and `random_resources` (continuous in space and time, with a spatial scale, a time scale and a fixed total). Any `ResourceField` may change its capacity during the run through `update(t, dt)`.
- The ecology is a plugin built on [attributes](../attributes/) and [fields](../fields/): it adds the attributes `energy`, `eaten`, `age` and `generation`, and the fields `resource` and `resource_capacity`.

Agents sense resources only where they stand. The `forage` skill samples the cells around the agent and moves up the gradient.

## Evolution inside a run

The simulator provides the mechanism; the rule is yours. Deaths happen on the GPU when energy runs out. Births happen in `murmind.evolution.Lifecycle` a few times per simulated second: every living agent whose energy is at least `reproduce_at` may have one offspring beside it, in a free slot.

```python
from murmind.evolution import Lifecycle, forage_genome

life = Lifecycle(world, forage_genome(), reproduce_at=4.0, log_path="births.jsonl")
world.step(...)
life.stats()                  # traits of the living
```

- The traits are the agent's skill parameters. A `Genome` names them and gives their bounds and mutation sizes. `forage_genome()` covers the eight traits of `forage`.
- `reproduce(parent_params, parent_energy, rng) -> (child_params, child_energy, parent_energy)` decides the offspring's traits and how energy is split. The default copies the parent's traits with Gaussian mutation and halves the energy.
- Nothing global chooses a parent. An agent reproduces from its own energy, at its own position. Each birth is logged, so lineages can be rebuilt.

For evolution by generations instead, use `world.agent_state()` after a run and `world.spawn()` to start the next one.

See the [evolution example](../../examples/evolution/).
