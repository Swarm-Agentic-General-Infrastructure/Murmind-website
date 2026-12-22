---
title: Visualization and recording
description: Record runs headless at full speed, then render top-down videos or replay them in Rerun.
---

The simulator never renders. It records, and runs headless at full speed. A recording is the single source of truth for replay, analysis and export.

## Recording

```python
from murmind import Recorder, Recording

rec = Recorder(world, "run.mrec", fps=25)        # frames are captured inside world.step()
world.step(...)
rec.close()

r = Recording("run.mrec")
r.n_agents, r.n_frames, r.fps
frame = r.frame(0)                               # field arrays of one frame
```

- `fields` picks built-in fields and attribute names (default: the standard fields and the attributes added with `record=True`). `extra` adds per-agent fields from callables.
- `maps=("resource",)` snapshots world fields every `map_every` frames, for heat maps.
- A world with objects also records the objects.
- The `.mrec` file is an uncompressed zip that is appended to while the run is going. If a run dies before `close()`, the reader rebuilds the index from the chunks on disk.

## Top-down video

`murmind.viz` is optional: `pip install -e ".[viz]"` (Pillow, SciPy and rerun-sdk; ffmpeg for MP4 and GIF).

```bash
python -m murmind.viz render run.mrec --out run.mp4                          # whole run, colored by cluster
python -m murmind.viz render run.mrec --out run.gif --every 10 --trails 5    # time-lapse GIF with trails
python -m murmind.viz render a.mrec --compare b.mrec --titles uniform patches --out cmp.mp4
python -m murmind.viz render run.mrec --out t30.png --at 30                  # one frame
python -m murmind.viz info run.mrec                                          # fields, maps and traits it holds
```

Color by `cluster`, `type`, `heading`, `speed`, a fixed color, or any recorded field, attribute or trait. Add a field heat map, trails, a camera that follows an agent or keyframes, lidar beams and camera wedges, and captions from a decision log.

In Python a panel is a stack of layers and a camera, and new layers are small classes with a `draw(ctx)` method:

```python
from murmind.viz import FieldLayer, Follow, Panel, Rays, Renderer

Renderer([Panel("a.mrec", color="energy", field=FieldLayer("resource"), trails=8, title="A"),
          Panel("b.mrec", camera=Follow(17, half_width=8), extra=[Rays("lidar.ranges", agents=[17])], title="B")],
         size=720).render("out.mp4", every=2, fps=15)
```

## Replay in Rerun

```bash
python -m murmind.viz replay run.mrec --color energy --captions decisions.jsonl   # opens the desktop viewer
python -m murmind.viz replay run.mrec --save run.rrd                              # or a file for `rerun run.rrd`
```

The viewer shows the arena in meters with a timeline to play and scrub. Selecting an agent shows its id and every recorded value at that time. A running simulation can be streamed the same way:

```python
from murmind.viz.replay import LiveViewer

viewer = LiveViewer(world, fps=10, fields=("resource",))
world.step(10_000)
```

See the [visualization example](../../examples/viz/).
