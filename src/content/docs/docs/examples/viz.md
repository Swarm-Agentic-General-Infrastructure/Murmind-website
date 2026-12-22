---
title: Visualization
description: Top-down videos, GIFs and images from a recording, and replay in the Rerun viewer.
---

The simulator never renders: it records (`Recorder`, a `.mrec` file) and runs headless at full speed. `murmind.viz` turns a recording into a top-down video, GIF or image, or opens it in the Rerun desktop viewer to scrub through time and click on agents. It is optional, `pip install -e ".[viz]"` (Pillow, SciPy and rerun-sdk; ffmpeg for MP4 and GIF). For photoreal renders, export to OpenUSD (`python -m murmind.export run.mrec --usd run.usd`) and render in Isaac Sim.

![Two runs side by side](../../../../assets/figures/viz.png)

*Two runs of the evolution example side by side at the same simulated time, from the same starting swarm. Disc color marks groups moving together, gray the agents alone, and a group keeps its color from frame to frame. The green heat map on the right is the resource capacity, recorded with the run (`Recorder(..., maps=("resource_capacity",))`), which moves over time.*

## Render

```bash
python -m murmind.viz render run.mrec --out run.mp4                          # whole run, colored by cluster
python -m murmind.viz render run.mrec --out run.gif --every 10 --trails 5    # time-lapse GIF with trails
python -m murmind.viz render a.mrec --compare b.mrec --titles uniform patches --out cmp.mp4
python -m murmind.viz render run.mrec --out t30.png --at 30                  # one frame
python -m murmind.viz info run.mrec                                          # fields, maps and traits it holds
```

| Option | What it shows |
|---|---|
| `--color` | `cluster`, `type`, `heading`, `speed`, `#rrggbb`, any recorded field or attribute (`skill`, `energy`, `task`, ...), a column `params:3` or a trait name (`speed`, `cohere`, ...). Integer values get categories, floats a colormap (`--cmap`, `--vmin`, `--vmax`), with a legend |
| `--field` | heat map of a field snapshot in the recording, or of an `(h, w)` `.npy` over the arena |
| `--trails k` | the path of each agent over the last k frames drawn |
| `--every k`, `--start`, `--end`, `--fps` | time-lapse and time window; the HUD shows the playback speed |
| `--follow i --zoom m`, `--keys t cx cy w ...` | camera that follows an agent, or keyframes for a zoom or pullback |
| `--rays lidar.ranges --agents i`, `--wedge 120 8` | lidar beams and a camera field of view of selected agents, from outputs recorded with `Recorder(..., extra=lidar.record_fields())` |
| `--captions decisions.jsonl` | the latest skill call or message of model agents, from a `DecisionLog` |

Obstacles that switch on or off during the run follow the recorded events. Without ffmpeg the frames are written as PNGs. On a laptop CPU, a 720 px panel renders at about 66 frames/s with 3,000 agents and 40 frames/s with 10,000 (13 to 22 frames/s with trails).

In Python, a panel is a stack of layers and a camera, and new layers are small classes with a `draw(ctx)` method:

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

The viewer shows the arena in meters with a timeline to play and scrub. Selecting an agent shows its id and every recorded value of it at that time. A running simulation can be streamed the same way, at a whole number of physics ticks per frame, so the steps in between still run as CUDA graphs:

```python
from murmind.viz.replay import LiveViewer
viewer = LiveViewer(world, fps=10, fields=("resource",))
world.step(10_000)
```

Streaming 10,000 agents at 5 frames per simulated second slowed a run by about 13 percent.
