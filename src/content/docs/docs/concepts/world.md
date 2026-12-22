---
title: World and physics
description: Agent state on the GPU, 2.5D disc physics, obstacles and the multi-rate step loop.
---

The `World` holds every agent's state on the GPU as a structure of arrays, so a homogeneous swarm is just the case where every agent has the same values.

```python
from murmind import AgentSpec, World, WorldConfig

world = World(WorldConfig(half_size=50.0, seed=0), AgentSpec(pos=pos, radius=0.15, k_nearest=7))
world.step(500)        # physics ticks
world.time             # simulated seconds
```

## Configuration

`WorldConfig` fields: `half_size` (the arena is the square `[-half_size, half_size]²` with walls), `physics_hz` (500), `skill_hz` (50), `neighbor_capacity` (16), the contact stiffness and damping `k_contact` and `c_contact`, the velocity tracking gain `k_drive`, `ground_damping`, `seed`, `device` (`"cuda:0"`), `ecology` and `cuda_graph` (on by default).

`AgentSpec` gives per-agent properties, each an array of length N or a scalar: `pos` (N, 2), `radius`, `mass`, `sense_radius`, `turn_rate` (max heading change in rad/s), `k_nearest`, `heading` and `type_id`.

## The step loop

- Physics runs every tick: 2.5D discs with penalty contacts against each other, the walls and obstacle boxes. Each agent's drive tracks the desired velocity its skill gives.
- Sensing and skills run every `physics_hz // skill_hz` ticks.
- Neighbor sensing gives each agent at most `k_nearest` nearest agents within its own `sense_radius`. A large k with a radius gives metric neighbors, a small k such as 7 gives topological neighbors as in starling flocks.
- On CUDA devices one skill period (sensing, skills and its physics ticks) is captured once as a CUDA graph and replayed. Results are the same with far fewer kernel launches.

Observers such as a `Recorder` or the cognition layer attach with `world.attach(observer)`. An observer with an integer `every` runs only at those ticks, which lets the steps in between run as CUDA graphs.

## Environment and scenes

`Environment(boxes=..., active=..., fields=..., resources=...)` holds axis-aligned obstacle boxes `(xmin, ymin, xmax, ymax)`. Each box can be switched during a run with `world.set_box_active(index, active)`, so the environment itself can change (a blocked aisle, a closed door). The switch is recorded in `world.events`.

Navigation fields (`murmind.environment.nav_fields`) give, for every cell of a grid, the direction of the shortest obstacle-free path to a goal and the remaining path length. Different agents may hold different fields for the same goal, an outdated map and an updated one, which is how knowledge enters the swarm locally.

Scenes are environments generated from a few parameters and a seed (`murmind.scenes`: `open_arena`, `pillars`, `wall_with_gaps`, `combine`). The same parameters and seed always give the same scene.

```python
from murmind.scenes import pillars

scene = pillars(half_size=60, coverage=0.15, size=3.0, seed=1, keep_clear=[(0, 0, 10)])
pos = scene.sample_free(2000, rng)
world = World(WorldConfig(half_size=scene.half_size), AgentSpec(pos=pos), scene.env)
```

## Population

`world.kill(ids)` removes agents (they stop and are no longer sensed or collided with). `world.spawn(ids, pos, skill, params, ...)` brings dead slots back to life. `world.agent_state()` returns per-agent state for analysis on the observer side.

## Extending the world

The core holds what every agent has. Everything else is added: per-agent [attributes](../attributes/), [fields](../fields/) over the arena, and extensions with their own GPU work through `world.use(extension)` (the [ecology](../ecology/) is one). Built-in and third-party plugins register under a kind and a name in `murmind.registry`. Third-party packages are found through the entry point group `murmind.plugins`.
