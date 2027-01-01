---
title: Export to OpenUSD
description: Turn a recording into an OpenUSD stage for Isaac Sim, Omniverse, Blender, Houdini or usdview.
---

For photoreal renders, export a recording to OpenUSD and render it in a USD-capable tool such as Isaac Sim. The export needs `usd-core` (`pip install "murmind[usd]"`).

```bash
python -m murmind.export run.mrec --usd run.usd                 # also .usdc or .usda
python -m murmind.export run.mrec --usd run.usd --stride 2      # keep every 2nd frame
python -m murmind.export run.mrec --rerun run.rrd               # a Rerun file, for quick inspection
```

From Python:

```python
from murmind.export.usd import to_usd

to_usd("run.mrec", "run.usd", stride=1)
```

## What the stage holds

- The swarm as one `UsdGeom.PointInstancer`: one prototype per agent type, per-agent scale from the recorded radius, and time-sampled positions and orientations.
- Units are meters, Z up, one time code per recorded frame.
- The arena floor and walls as plain geometry.
- Objects, if recorded, as a second PointInstancer with a cylinder and a box prototype, time-sampled sizes, positions and orientations, and removed objects hidden.

Swap the prototypes for robot models in your renderer. The flocking, informed flock and warehouse clips on this site were rendered this way.
