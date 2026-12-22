---
title: Checkpoints
description: Save everything that decides a world's future, restore it, and fork from it.
---

A checkpoint holds state, not code. The world is rebuilt by the same code that built it, and the checkpoint is then restored into it in place.

```python
world.save("t600.mckpt")                  # or blob = world.snapshot()
...                                       # later, possibly in another process:
world = build()                           # the same construction code
world.restore("t600.mckpt")               # tick, GPU state, host state; the run goes on as if never stopped
```

Running 2T ticks in one go, or T ticks, save, restore in a fresh process and T more, gives bitwise identical states, metrics and recordings.

**Forking.** Restore the same checkpoint several times with a different seed each, `world.restore(src, seed=s)`, for counterfactual experiments and fast resets in reinforcement learning.

## What is saved

- Every GPU array the world owns: core state, neighbor lists, obstacles, spatial grids, attributes, fields, sensor state (including odometry, gyro bias and radio delay lines) and the arrays of extensions.
- Host state: the tick, skills in use, obstacle switches, events, the seed, the state of time-varying fields, and presets and composites registered at run time. Code skills must be registered by the rebuilding code; their names and ids are checked.
- Any extension or observer with `state_dict()` / `load_state_dict(d)`, such as the lifecycle and the cognition layer (memory, plans, the local channel, the decision log, and requests in flight at a mock gateway).
- `extra`: your own objects whose state matters, as a numpy `Generator` or an object with `state_dict` / `load_state_dict`.

## Model requests in flight

A mock gateway is a deterministic simulation, so its queue is saved and the run continues bitwise. A backend that talks to a real server cannot be saved: with requests in flight `in_flight="error"` (default) refuses to save, and `in_flight="drop"` forgets them and wakes those agents again after the restore.

Not saved: recorders and logs (attach new ones after restoring), compiled kernels and CUDA graphs (rebuilt), and Python callables.

The file format (`.mckpt`) is a zip of `meta.json` and compressed `.npy` arrays.
