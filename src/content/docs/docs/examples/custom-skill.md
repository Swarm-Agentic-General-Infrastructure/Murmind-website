---
title: A skill of your own
description: One Warp function becomes a GPU kernel, a validator and a tool description for models.
---

A new skill is one Warp function with declared parameters and inputs. Registering it is enough: Murmind generates its GPU kernel, launches it inside the CUDA graph for the agents that run it, and generates the validator and the tool description that models get.

```python
@murmind.skill(
    name="orbit",
    params={"x": (-100.0, 100.0, 0.0), "y": (-100.0, 100.0, 0.0), "radius": (0.5, 50.0, 5.0),   # (low, high, default)
            "speed": Param(0.0, "max_speed", 0.5, kind="speed"), "separate": (0.0, 5.0, 0.3)},
    inputs=["neighbors"],
    description="Circle counterclockwise around (x, y) at the given radius, keeping clear of neighbors.",
)
def orbit(i: int, ctx: SkillContext, p: Params):
    ...                                   # p.x, p.radius, ...; ctx.pos, ctx.nbr, ... (see custom_skill.py)
    return v_des, RUNNING                 # or DONE / FAILED

world.set_skill(ids, orbit, {"radius": 15.0})          # or "orbit"; missing parameters take their defaults
skillkit.skill_schemas(["orbit"])                       # JSON schema for tool calling / constrained decoding
skillkit.validate_call("orbit", {"radius": 3}, ctx)     # what Cognition does with a model's call
```

- The function gets the agent index `i`, a `SkillContext` (own state, neighbor list, random seed, skill period) and a struct `p` with one field per declared parameter. Each declared input becomes one more argument: `"field:<name>"` gives a scalar field of the world as a `FieldView` (read it with `murmind.fields.field_sample`, `field_gradient`, ...), `"vfield:<name>"` a vec2 field such as `"vfield:obstacle_repulsion"` as a `FieldView2`. `"sensor:<sensor>.<output>"` gives a mounted sensor's output array, e.g. `"sensor:lidar.ranges"` (annotate the argument with its type, `wp.array2d(dtype=float)`), or one of its inputs a skill may write, e.g. `"sensor:range_bearing.tx"` to broadcast. New input kinds are added with `skillkit.register_input(kind, warp_struct, bind)`. A skill gets only the inputs it declares.
- Reusable pieces: `murmind.skills.flock_vector`, `wall_push`, `grid_value`, `obstacle_push`, `skillkit.skill_rng`, `safe_normalize`. The six built-in skills in `murmind/skills.py` are written the same way.
- Without a Warp function: `skillkit.preset(name, base, values)` names a parameter set of an existing skill, and `skillkit.composite(name, steps)` chains skill calls (each step ends when its skill is done, or on its timeout). Both can be registered while a world runs.

## Run

```bash
python examples/custom_skill/custom_skill.py --n 2000 --seconds 60
```

Half of the agents orbit the center, the other half flock. The output prints the tool description of `orbit` and then, every 10 s, the median distance of the orbiting agents from their circle. With 2000 agents it falls from 14.6 m at 10 s to 0.65 m at 60 s, while the flocking half keeps a local order of 0.99.

![Agents orbiting the center](../../../../assets/figures/custom_skill.png)

*The run with 2000 agents at 30 s. Teal agents run `orbit`, gray ones the built-in FLOCK, and trails show the last 10 s. Flocking agents near the ring fall in with the orbiting stream.*
