---
title: Scenarios and CLI
description: A whole experiment in one YAML or JSON file, run, swept and summarized from the murmind command.
---

A scenario file describes an experiment: the world, the environment (scene, obstacles, resources, fields), the agent groups (count, body, placement, initial skill, sensors, controller), ecology and evolution, the metrics to log, recording, failures, duration and outputs. Everything that has a registry name is referred to by that name, so a third-party plugin listed under `plugins` works without code changes. Files are YAML (`pip install -e ".[yaml]"`) or JSON.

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
murmind run scenario.yaml [--set k=v ...] [--out dir]
murmind sweep scenario.yaml --grid k=v1,v2 ... [--set k=v ...] --seeds 3 --out runs.jsonl
murmind summary runs.jsonl                     # mean and 95% interval per grid point
murmind list [kind]                            # skills, sensors, fields, backends, scenes, metrics, plugins
murmind schema                                 # the full reference of the file format
```

`python -m murmind ...` is the same. `--set` and `--grid` take dotted keys into the file: `vars.n`, `environment.resources.length`, `agents.0.count` or `agents.flock.count`. Values are read as JSON when they parse. Sweeps are resumable: finished runs are skipped on restart.

`run --out dir` writes `metrics.jsonl`, `result.json`, `scenario.json` and, as configured, `run.mrec`, `decisions.jsonl`, `births.jsonl` and `state.npz`.

## From Python

```python
from murmind import scenario

sc = scenario.load("examples/scenarios/flocking.yaml", overrides={"vars.n": 2000})
run = sc.build()        # world, sensors, controllers, recorder ... (run.world, run.groups, run.sensors, run.cognition)
result = sc.run(out="runs/flocking")
```

## Rules

- Unknown keys and names are errors, with a suggestion (`unknown key 'durtion'; did you mean 'duration'?`).
- `"${expr}"` is an arithmetic expression over `vars`, `seed`, `pi`, `sqrt`, `min`, `max`, `radians` and more.
- Plugins with options: `name` or `{type: name, option: value}`. An option `{call: "module:attr", ...}` is replaced by the result of that call, `{ref: "module:attr"}` by the object, and `<option>_file: path` reads a text file such as a system prompt.
- Random draws use one generator, `default_rng(seed)`, in a fixed order per group.
- Subsets pick agents of a group and override their type, body, skill, sensors, controller or memory.
- What is not configuration goes into a hook: a Python object with optional `every` and `on_step(run)`, `sample(run)`, `result(run)` and `close(run)`.

## Benchmarks

Standard collective-behavior tasks (`flocking`, `aggregation`, `informed`, `transport`) run over parameter grids and seeds through `murmind.bench`:

```bash
python -m murmind.bench list
python -m murmind.bench run flocking --grid coverage=0,0.1,0.2 --seeds 5 --out flocking.jsonl
python -m murmind.bench summary flocking.jsonl
```

Each result is saved with its parameters, scene and seed. A run can switch off a share of the agents mid-run to test robustness.

See the [scenarios example](../../examples/scenarios/) for the full schema reference.
