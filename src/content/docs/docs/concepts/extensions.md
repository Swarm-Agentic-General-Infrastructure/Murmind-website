---
title: Extension points
description: Every extension point has a kind in the plugin registry. Your plugins register under it and scenario files refer to them by name.
---

Every extension point of the simulator has a kind in `murmind.registry`, and every plugin, built in or your own, is registered under a (kind, name) pair. Scenario files refer to plugins by name, with their options, and `murmind list` shows what is registered.

```python
from murmind import registry

@registry.register("field", "ring")
def ring_field(half_size, seed=0, inner=5.0, outer=10.0):
    ...                                                  # values (h, w) over the arena, one per cell

registry.register("attribute", "battery", AttributeSpec("battery", wp.float32, 1.0))
```

```yaml
plugins: [my_package.plugins]           # or a .py file next to the scenario
fields:
  ring: {type: ring, cell: 1.0, inner: 3.0}
```

## Kinds

| Kind | What is registered |
|---|---|
| `skill` | a skill ([skills](../skills/)) |
| `sensor` | a sensor ([sensors](../sensors/)) |
| `attribute` | a per-agent quantity ([attributes](../attributes/)) |
| `field` | a callable building a field's values |
| `extension` | a class whose instances `install(world)` and may contribute GPU ops, such as the ecology |
| `scene` | a scene generator, `generator(half_size, ..., seed) -> Scene` |
| `placement` | positions for agents or objects, `fn(n, [half_size, seed, rng,] **options) -> (n, 2)` |
| `object_shape` | an `ObjectShape` for `world.add_objects(shape=name)` |
| `region_shape` | a `RegionShape` that turns a region into a disc, box or polygon |
| `channel` | a communication channel |
| `backend`, `formatter`, `parser` | the three parts of a model controller ([models](../models/)) |
| `latency` | a latency model for fast mode |
| `controller` | a controller factory for scenario files, `factory([run,] **options)` |
| `event` | a wake source for model controllers, `factory([run,] **options) -> fn(now) -> [(agents, info)]` |
| `event_kind` | a kind of event, defined with `murmind.agents.event_kind(name, priority)` |
| `action` | a timed action for the `schedule` of scenario files, such as switching an obstacle or spawning agents ([scenarios](../scenarios/)) |
| `metric` | an observer-side measurement for scenario runs, `fn(run, **options) -> dict` |
| `operator`, `selection`, `score` | variation operators, parent selection and per-agent scores of [skill libraries](../skill-libraries/) |
| `transfer_trigger`, `transfer_accept` | when an agent sends a skill to its neighbors, and whether a receiver accepts it |
| `task` | a benchmark task (`murmind.bench.register`) |
| `foraging_controller` | a controller for the foraging benchmark |

A name is registered once per kind, and `replace=True` replaces it. Extra keyword arguments are kept as the entry's metadata, for descriptions, parameter ranges or declared inputs. In a scenario file, a registered factory gets the `run` when it takes it, and plugin options are checked against their signatures.

## Third-party packages

A package makes its plugins available through the entry point group `murmind.plugins`:

```toml
[project.entry-points."murmind.plugins"]
my_plugins = "my_package.plugins"            # a module: importing it registers its plugins
more = "my_package.extra:register"           # a callable: called with the registry
```

Entry points are loaded on the first lookup of a name that is not registered yet, or with `registry.discover()`.

## Rules outside the registry

Evolution rules (who reproduces, the offspring's skill, the traits) are arguments of `Lifecycle` ([ecology and evolution](../ecology/)), and anything else that is not configuration goes into a scenario hook ([scenarios](../scenarios/)).
