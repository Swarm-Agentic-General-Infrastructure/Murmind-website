---
title: Scenarios and CLI
description: A whole experiment in one YAML or JSON file, run, swept and summarized from the murmind command.
---

A scenario file describes an experiment: the world, the environment (scene, obstacles, resources, fields), objects and regions, world extensions, the agent groups (count, body, placement, initial skill, sensors, controller), skills and playbooks, cognition (backends, latency, channel, wake events), which agents use which model, ecology and evolution, per-agent skill libraries and generations, timed changes to the world, the metrics to log, recording, checkpoints, failures, duration and outputs. Several populations of one scenario run side by side in one process. Everything that has a registry name is referred to by that name, so a third-party plugin listed under `plugins` works without code changes. Files are YAML (`pip install "murmind[yaml]"`) or JSON.

```yaml
name: flocking
seed: 0
vars: {n: 10000, density: 0.25, half: "${0.5 * sqrt(n / density)}"}
world: {half_size: "${half}"}
agents:
  - name: flock
    count: ${n}
    body: {radius: 0.15, k_nearest: 7, sense_radius: 3.0}
    placement: {shape: uniform, extent: 0.9}
    skill: {name: flock, params: [1.0, 0.05, 0.05, 0.4, 0.5, 0.05, 2.0]}
duration: 120
metrics: {every: 5.0, log: [order, groups]}
record: {fps: 25}
```

## The murmind command

```bash
murmind validate scenario.yaml [--set k=v ...]
murmind run scenario.yaml [--set k=v ...] [--out dir] [--resume checkpoint.mckpt]
murmind sweep scenario.yaml --grid k=v1,v2 ... [--set k=v ...] --seeds 3 --out runs.jsonl
murmind summary runs.jsonl                     # mean and 95% interval per grid point
murmind list [kind]                            # everything registered, by kind, and the plugins
murmind schema                                 # the full reference of the file format
```

`python -m murmind ...` is the same. `--set` and `--grid` take dotted keys into the file: `vars.n`, `environment.resources.length`, `agents.0.count` or `agents.flock.count`. Values are read as JSON when they parse. Sweeps are resumable: finished runs are skipped on restart.

`run --out dir` writes `metrics.jsonl`, `result.json`, `scenario.json` and, as configured, `run.mrec`, `decisions.jsonl`, `births.jsonl`, `state.npz`, checkpoints, and with generations `generations.jsonl`, the skill tree and `summary.json`. `murmind viz`, `export`, `bench`, `dataset`, `serve` and `loadtest` pass their arguments on to `python -m murmind.<module>`.

## From Python

```python
from murmind import scenario

sc = scenario.load("examples/scenarios/flocking.yaml", overrides={"vars.n": 2000})
run = sc.build()        # world, sensors, controllers, recorder ... (run.world, run.groups, run.sensors, run.cognition)
result = sc.run(out="runs/flocking")
```

## What a file declares

| Key | What it declares |
|---|---|
| `agents` | groups with count, body, placement, initial skill, sensors and controller; per-agent random `draws` and `{each: expr}` values; subsets that override any of these |
| `environment` | scene, boxes, named `obstacles` that may start switched off, and `navigation`: shortest-path fields to goals, one set per map |
| `objects` | sets of discs, boxes or registered shapes, with mass, friction, type and placement; `subsets` give part of a set other properties ([objects](../objects/)) |
| `regions` | named discs, boxes, polygons (with holes) or registered shapes; a region with `deliver` counts or removes the objects that enter |
| `extensions` | world extensions, installed in order |
| `skills` | learned skills (policy files), presets, composites, library files, playbooks and Agent Skills folders |
| `backends` | named model backends; `latency` (`fixed:2`, `tokens:0.3,0.02`, `recorded:<log>`) puts a backend in fast mode |
| `cognition` | wake rules, the local channel, the decision log (with images), sensors in observations, extra wake sources (`events`), new event kinds, the skills offered per decision, playbook mode |
| `models` | which agents ask which model or LoRA adapter of their backend, from the start or from a given time |
| `lifecycle` | births with inherited traits: genomes per skill, the reproduction rule (`ready`), the offspring's skill |
| `libraries` | a skill library per agent, its operators, selection, score, and `transfer` of skills between neighbors ([skill libraries](../skill-libraries/)) |
| `generations` | repeat the episode; libraries are selected, inherited and varied between episodes |
| `checkpoint` | save the world at given times ([checkpoints](../checkpoints/)) |
| `schedule` | timed actions: switch obstacles, give skills, kill or spawn agents, change fields, objects, regions or controllers, call any function |
| `populations` | variants of the scenario run side by side in one process, sharing the model backends |

A controller is `model` (a backend, a formatter, a parser), `rule`, or a registered controller with its options, per group or subset, so different agents can use different controllers and models. A chat formatter takes an image camera by name (`formatter: {type: chat, images: image}`).

```yaml
backends:
  vllm: {type: openai, servers: [http://localhost:8000/v1], model: Qwen/Qwen3-8B, latency: "fixed:2"}
regions:
  - {name: nest, center: [0, 0], radius: 1.5, deliver: remove}
libraries:
  base: [explore, search, pick_up, bring_home]
  transfer: {triggers: [model, {type: periodic, every: 30}], accept: lru}
models:
  - {at: 600, model: forager-lora-v1, version: v1}     # every model agent switches to the adapter at t = 600 s
checkpoint: {every: 60}
```

## Per-agent values

A group's `draws` are random values per agent (`uniform`, `normal`, `integers`, `choice`). A body value, `type_id` or skill parameter given as `{each: expr}` is computed per agent from the draws, `index`, `count`, the body values and `vars`. Three body types with their own jitter of size, mass and speed, from `flocking_hetero.yaml`:

```yaml
agents:
  - name: flock
    count: ${n}
    draws:
      kind: {integers: [0, 3]}                 # 0 small and fast, 1 medium, 2 large and slow
      size_jitter: {uniform: [0.95, 1.05]}
    type_id: {each: kind}
    body:
      radius: {each: "[0.10, 0.15, 0.22][kind] * size_jitter"}
      k_nearest: {each: "[5, 7, 10][kind]"}
```

Object sets have subsets too: `count` objects or a `fraction` of a set get another size, mass, friction, damping, angle or type, such as heavy seeds that need several robots to carry.

## Obstacles, maps and the schedule

`environment.obstacles` are named boxes that may start switched off. `environment.navigation` computes shortest-path fields to its goals; with `maps`, one set of fields per map, each with the obstacles it lists, so an agent can follow what it believes about the environment and switch maps when it learns more. Field `k * len(goals) + g` leads to goal `g` on map `k`. The placement `free_cells` puts agents in free grid cells away from every box.

`schedule` lists timed actions, applied at the first step boundary at or after their time, before the hooks:

| Action | What it does |
|---|---|
| `obstacle` | switch a named obstacle on or off |
| `skill` | give agents a skill |
| `kill` | kill a share of agents |
| `spawn` | bring free slots of a group to life, placed by a placement |
| `field` | set, scale or add to a world field |
| `objects` | add an object set, or remove one |
| `region` | add a region, change one, or empty it |
| `controller` | give agents another controller |
| `call` | call any function of the run |

Actions are a plugin kind (`action`), so new ones are registered like any other plugin. The warehouse scenario blocks the main cross aisle at 40 s:

```yaml
environment:
  boxes: ${racks}
  obstacles:
    - {name: fallen_rack, box: [1.4, -5.0, 2.6, 5.0], active: false}
  navigation:
    goals: ${picks + docks}
    maps: [[], [fallen_rack]]        # map 0: as built; map 1: with the fallen rack
agents:
  - {name: amrs, count: ${n}, placement: {shape: free_cells, cell: 1.0, clearance: 0.6}, skill: field}
schedule:
  - {at: 40, do: obstacle, name: fallen_rack}
```

## Populations side by side

`populations` runs several variants of one scenario in one process. Each member has a `name` and dotted overrides (`set`, as `--set`), its own world and output subfolder. All members share the backends, one instance per backend configuration, so the model servers serve every population at once. The population furthest behind in simulated time steps next. With `paired: true` (the default) every population gets the same seeds, and so the same layouts, in every episode; with `generations`, every generation runs all populations, each with its own libraries. Final numbers are `<population>/<metric>`, and decision logs carry the population's name.

An evolving arm and a control arm on the same model servers:

```bash
murmind run examples/scenarios/skill_evolution.yaml --out runs/arms \
  --set 'populations=[{"name": "evolving"}, {"name": "control", "set": {"libraries.operators": []}}]'
```

## Rules

- Unknown keys and names are errors, with a suggestion (`unknown key 'durtion'; did you mean 'duration'?`).
- `"${expr}"` is an arithmetic expression over `vars`, `seed`, `pi`, `sqrt`, `min`, `max`, `radians` and more. It may build lists with comprehensions, slices, `range`, `len` and `sum`, such as a row of racks.
- Plugins with options: `name` or `{type: name, option: value}`. An option `{call: "module:attr", ...}` is replaced by the result of that call, `{ref: "module:attr"}` by the object, and `<option>_file: path` reads a text file such as a system prompt.
- Random draws use one generator, `default_rng(seed)`, in a fixed order: per group its subsets, placement and `draws`, then per object set its placement and subsets.
- Subsets pick agents of a group and override their type, body, skill, sensors, controller or memory.
- Every kind can be extended from a plugin ([extension points](../extensions/)): register under the kind and refer to the name, with options, in the file. A registered factory gets the `run` if it takes it.
- What is not configuration goes into a hook: a Python object with optional `every` and `on_step(run)`, `sample(run)`, `result(run)` and `close(run)`.

## Benchmarks

Standard collective-behavior tasks (`flocking`, `aggregation`, `informed`, `transport`, `foraging`) run over parameter grids and seeds through `murmind.bench`:

```bash
python -m murmind.bench list
python -m murmind.bench run flocking --grid coverage=0,0.1,0.2 --seeds 5 --out flocking.jsonl
python -m murmind.bench summary flocking.jsonl
```

Each result is saved with its parameters, scene and seed. A run can switch off a share of the agents mid-run to test robustness.

See the [scenarios example](../../examples/scenarios/) for the full schema reference.
