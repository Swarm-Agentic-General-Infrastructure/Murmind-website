---
title: Skills
description: Skills are Warp functions with declared parameters and inputs. Presets and composites name and chain them.
---

A skill turns an agent's local situation into a desired velocity, which the physics tracks. Every agent has an active skill and its own parameter vector, so a heterogeneous swarm runs in one pass. Skills are what foundation models call.

## Built-in skills

| Skill | Tool name for models | What it does |
|---|---|---|
| `stop` | `stop` | Stand still. |
| `navigate` | `navigate_to` | Drive to absolute coordinates (x, y); done within `tolerance` meters. |
| `follow` | `follow` | Follow a visible neighbor at a distance; fails when it is out of sight. |
| `flock` | `flock` | Move together with your neighbors (align, cohere, separate). |
| `field` | not offered | Follow a navigation field to its goal, keeping right in crowds. |
| `forage` | not offered | Flock and move up the local resource gradient; slow down where food is plentiful. |

Worlds with [objects](../objects/) add `grasp`, `release`, `push`, `carry_to` and `carry_with`.

```python
world.set_skill(ids, "flock", {"align": 1.0, "speed": 0.5})   # name, Skill value or id
```

## Declaring a skill

A new skill is one Warp function with declared parameters and inputs. Registering it is enough: Murmind generates its GPU kernel, launches it inside the CUDA graph for the agents that run it, and generates the validator and the tool description that models get.

```python
import warp as wp
import murmind
from murmind.skillkit import RUNNING, Param, Params, SkillContext

@murmind.skill(
    name="orbit",
    params={"x": (-100.0, 100.0, 0.0), "y": (-100.0, 100.0, 0.0), "radius": (0.5, 50.0, 5.0),   # (low, high, default)
            "speed": Param(0.0, "max_speed", 0.5, kind="speed"), "separate": (0.0, 5.0, 0.3)},
    inputs=["neighbors"],
    description="Circle counterclockwise around (x, y) at the given radius, keeping clear of neighbors.",
)
def orbit(i: int, ctx: SkillContext, p: Params):
    ...                                   # p.x, p.radius, ...; ctx.pos, ctx.nbr, ...
    return v_des, RUNNING                 # or DONE / FAILED
```

- The function gets the agent index `i`, a `SkillContext` (own state, neighbor list, random seed, skill period) and a struct `p` with one field per declared parameter.
- Each declared input becomes one more argument: `"field:<name>"` gives a `FieldView`, `"vfield:<name>"` a `FieldView2`, and `"sensor:<sensor>.<output>"` a mounted sensor's output array (annotate the argument with its Warp type). A skill gets only the inputs it declares. New input kinds are added with `skillkit.register_input`.
- `Param(low, high, default, kind, model, doc)`: bounds and defaults may name the agent's context (`"half_size"`, `"max_speed"`, `"0.8*max_speed"`). Kinds are `"float"`, `"int"`, `"speed"` (clamped to the body's max speed), `"neighbor"` (a model gives a local handle such as `neighbor:0`) and `"object"`. With `model=False` the parameter is hidden from models and its default is used.
- Reusable pieces: `murmind.skills.flock_vector`, `wall_push`, `grid_value`, `obstacle_push`, and `skillkit.skill_rng`, `safe_normalize`.

## The model side

The same declarations give what models need:

```python
from murmind import skillkit

skillkit.skill_schemas(["orbit"])                       # JSON schema for tool calling / constrained decoding
skillkit.validate_call("orbit", {"radius": 3}, ctx)     # what Cognition does with a model's call
```

`validate_call` checks types and ranges, clamps speeds to the body's max speed, and checks that neighbor handles are still locally visible.

## Presets and composites

Neither needs compilation, and both can be registered while a world runs.

```python
skillkit.preset("cruise", "flock", {"align": 1.5, "speed": 0.8}, expose=["speed"])
skillkit.composite("go_then_flock", [
    {"skill": "navigate", "args": {"x": "$x", "y": "$y"}, "timeout": 60, "on_timeout": "next"},
    {"skill": "flock"},
], params={"x": (-100.0, 100.0, 0.0), "y": (-100.0, 100.0, 0.0)})
```

- A **preset** names a parameter set of an existing skill (for example evolved `forage` traits). Models may set only the parameters in `expose`.
- A **composite** chains skill calls. Arguments may refer to the composite's parameters as `"$name"`. Each step ends when its skill is done; on its timeout it moves on (`"next"`) or wakes the controller (`"wake"`).
- A step may itself be a composite, up to 8 levels. Its timeout covers its whole sequence. A composite may not reach itself. Steps refer to skills by name, so a new version of a sub-skill is used by every composite that calls it. `skillkit.dependents(name)` lists the composites that use a skill.
- `skillkit.save_library(path)` and `skillkit.load_library(path)` store and load presets, composites and playbooks as JSON lines, sub-composites first. [Skill learning](../skill-learning/) uses the same format.

## Learned skills

A policy trained with reinforcement learning is registered with `murmind.learned.learned_skill` as a skill with declared parameters, a tool description and its own GPU kernel. See [learned skills](../learned-skills/).

## Playbooks

A playbook is guidance for model controllers, in the form of [Agent Skills](https://agentskills.io): a name, a description of when to use it, and instructions in plain language on how to use the registered skills and messaging. It adds no motion primitive and is not a tool.

```python
skillkit.playbook("relay_the_goal",
    "Use when you know where the goal is and neighbors do not.",
    "Move toward the goal and tell the neighbors you pass where it is ...",
    uses=["navigate", "send_message"])
```

Playbooks reach models through the observation. With `CognitionConfig(playbooks="full")` each offered playbook carries its instructions. With `"progressive"` only names and descriptions are offered, and a model reads a playbook's instructions with the `read_skill` tool when it needs them.

See the [custom skill example](../../examples/custom-skill/).
