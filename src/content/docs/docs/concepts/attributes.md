---
title: Agents and attributes
description: Named per-agent quantities on the GPU, such as battery, energy or age.
---

An attribute is one GPU array with one entry per agent slot. It is allocated once when the attribute is added and its address never changes, so kernels and captured CUDA graphs that use it stay valid.

```python
import warp as wp

world.add_attribute("battery", wp.float32, default=1.0)
world.attr["battery"]        # wp.array of length N (shape (N, *shape) for array-valued ones)
world.battery                # the same array, as long as the name is not taken by the World
```

- **Spawn.** `world.spawn(..., battery=0.5)` sets an attribute by name. Otherwise `on_spawn` decides: `"default"` resets it, `"keep"` leaves what the slot held, and a callable `(world, ids) -> values` computes it.
- **Kill.** `on_kill="keep"` (default) leaves the value, `"default"` resets it.
- **Recording.** `world.agent_state()` includes every attribute. A `Recorder` can record any attribute by name and records those added with `record=True` unless its fields are given explicitly.

Kernels read and write attributes like any other per-agent array. Attributes with a fixed meaning can be registered as an `AttributeSpec` in `murmind.registry` (kind `"attribute"`), so that `world.add_attribute(name)` finds them by name.

The `Proprioception` sensor can copy an agent's own attributes into its readings, so a skill or a model can see, for example, its own energy.
