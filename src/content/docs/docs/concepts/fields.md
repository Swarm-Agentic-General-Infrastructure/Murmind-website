---
title: Fields
description: Values laid out on a grid over the arena, read locally by skills.
---

A field is a regular grid of square cells over the arena, scalar (float) or 2D vector (vec2), optionally with several layers (for example one navigation field per goal). It lives on the GPU as one flat array. It is static, or it changes during the run: `update(t, dt)` is called `update_hz` times per simulated second and returns the new values.

```python
from murmind import FieldGrid

g = FieldGrid.arena(half_size=50, cell=1.0)
world.add_field("food", g, init=capacity, update=my_update, update_hz=1.0)
world.fields["food"].numpy()     # (h, w) on the host
```

## Reading fields in kernels

Agents only read a field where they are. A skill declares the input `"field:<name>"` (or `"vfield:<name>"` for vec2 fields) and receives a `FieldView` (or `FieldView2`). Helpers in `murmind.fields`:

| Function | Returns |
|---|---|
| `field_sample(f, p)` | value in the cell containing p (clamped to the grid) |
| `field_sample_layer(f, k, p)` | the same in layer k |
| `field_delta(f, p)` | central difference over one cell on each side |
| `field_gradient(f, p)` | `field_delta / (2 cell)`, in value per meter |
| `field_add(f, p, amount)` | atomic add to the cell containing p (writable fields) |

## Writable fields

With `writable=True` agents may change a field, for example by consuming it. Writes are atomic adds, so no write is lost, and everything written is visible from the next kernel launch on. For bitwise reproducible results, add only equal amounts or integers in one launch, or do as the ecology does: agents post requests, the next launch resolves them per cell, and a third applies the result.

## Built-in fields

The environment's navigation fields and obstacle repulsion grid are fields too: `nav_direction`, `nav_distance` and `obstacle_repulsion`. The [ecology](../ecology/) adds `resource` and `resource_capacity`. Field generators are registered under the kind `"field"` (for example `uniform_resources`, `random_resources` and `patchy_resources`), so scenario files can name them.
