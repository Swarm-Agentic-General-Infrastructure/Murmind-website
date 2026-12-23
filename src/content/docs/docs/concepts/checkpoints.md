---
title: Checkpoints
description: Save all simulation state, resume a run where it stopped, and fork it with new seeds.
---

A checkpoint holds state. The world is rebuilt by the same code that built it (the same agents, sensors, extensions, fields, observers and skills, in the same order), and the checkpoint is then restored into it in place.

```python
world.save("t600.mckpt")                  # or blob = world.snapshot()
...                                       # later, possibly in another process:
world = build()                           # the same construction code
world.restore("t600.mckpt")               # tick, GPU state, host state; the run goes on
```

Running 2T ticks in one go, or T ticks, save, restore in a fresh process and T more, gives bitwise identical states, metrics and recordings.

**Forking.** Restore the same checkpoint several times with a different seed each, `world.restore(src, seed=s)`, for counterfactual experiments and fast resets in reinforcement learning. `murmind.checkpoint.fork(build, src, seeds)` yields one fresh world per seed.

## From a scenario file

```yaml
checkpoint: {every: 60}                   # or at: [300, 600]; path: "checkpoints/t{t}.mckpt"
```

```bash
murmind run scenario.yaml --out runs/a                                   # runs/a/checkpoints/t60.mckpt, ...
murmind run scenario.yaml --resume runs/a/checkpoints/t60.mckpt --out runs/b
```

Checkpoints are taken after the measurements at those times, and a resumed run gives the same results as the uninterrupted one. Hooks are saved when they have `state_dict` and `load_state_dict`. A scenario with `generations` starts a new episode each generation and takes no checkpoints.

## What is saved

- **GPU state.** Every array the world owns: positions, velocities, headings, skills, parameters, status, neighbor lists, alive flags, obstacles, spatial grids, attributes (also those added during the run), fields (also writable ones), sensor state (odometry error, gyro bias, radio delay lines), objects and grips, and the arrays of extensions such as the ecology and the regions' membership and delivery counters.
- **Host state.** The tick, skills in use, obstacle switches, events, the seed and each sensor's noise seed, objects added or removed during the run, and the state of time-varying fields.
- **Skills registered at run time.** Presets, composites, learned skills (with their policy weights) and playbooks, in registration order. Restoring makes the registered skills those of the checkpoint. Code skills are registered by the rebuilding code; their names and ids are checked.
- **The cognitive layer.** Memory, plans, wake bookkeeping, the skills offered at each agent's latest wake, playbooks read, the local channel with messages in transit, the decision log's open records and requests in flight.
- **Skill libraries and transfer.** The per-agent `SkillLibraries` reached through `Cognition(offer=libs.offer)` or `libs.attach(lifecycle)` (libraries, lineage evidence, the pool, the generation, the operators' state), and the `SkillTransfer` of `Cognition(transfer=...)`.
- **Lifecycle and regions.** The lifecycle's random generator and birth counts, the regions' delivery log.
- **`extra`.** Your own objects whose state matters: a numpy `Generator` or any object with `state_dict` / `load_state_dict`.

## Model requests in flight

- A mock gateway is a deterministic simulation, so its queue and computed answers are saved and the run continues bitwise.
- A backend in fast mode (a latency model, see [models](../models/)) waits until every request in flight has its answer, then saves requests, answers and the latency model's state. The run continues bitwise for a model that answers the same input the same way.
- A backend paced to wall time cannot save requests in flight. `in_flight="error"` (default) refuses to save, and `in_flight="drop"` forgets them and wakes those agents again after the restore.

Not saved: recorders and log files (attach new ones after restoring), compiled kernels and CUDA graphs (rebuilt), Python callables, and wall-clock measurements.

The file format (`.mckpt`) is a zip of `meta.json` and compressed `.npy` arrays.
