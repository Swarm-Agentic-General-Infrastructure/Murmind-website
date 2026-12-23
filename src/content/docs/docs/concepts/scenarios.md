---
title: Scenarios and CLI
description: A whole experiment in one YAML or JSON file, run, swept and summarized from the murmind command.
---

A scenario file describes an experiment: the world, the environment (scene, obstacles, resources, fields), objects and regions, world extensions, the agent groups (count, body, placement, initial skill, sensors, controller), skills and playbooks, cognition (backends, latency, channel, wake events), which agents use which model, ecology and evolution, per-agent skill libraries and generations, the metrics to log, recording, checkpoints, failures, duration and outputs. Everything that has a registry name is referred to by that name, so a third-party plugin listed under `plugins` works without code changes. Files are YAML (`pip install -e ".[yaml]"`) or JSON.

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
| `objects` | sets of discs, boxes or registered shapes, with mass, friction, type and placement ([objects](../objects/)) |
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

## Rules

- Unknown keys and names are errors, with a suggestion (`unknown key 'durtion'; did you mean 'duration'?`).
- `"${expr}"` is an arithmetic expression over `vars`, `seed`, `pi`, `sqrt`, `min`, `max`, `radians` and more.
- Plugins with options: `name` or `{type: name, option: value}`. An option `{call: "module:attr", ...}` is replaced by the result of that call, `{ref: "module:attr"}` by the object, and `<option>_file: path` reads a text file such as a system prompt.
- Random draws use one generator, `default_rng(seed)`, in a fixed order per group.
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
