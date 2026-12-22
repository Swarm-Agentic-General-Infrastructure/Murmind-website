---
title: Collective transport
description: 400 robots carry heavy discs to a goal, discs that need several carriers to move.
---

400 robots carry heavy discs to a goal in the center of a 63 m x 63 m arena. Each disc has so much ground friction that fewer than `carriers` robots pulling together cannot move it. Robots use only local information and the [manipulation skills](../../concepts/objects/): one that holds nothing grasps the nearest disc its object sensor sees, preferring discs others already hold. A holder carries toward the goal and lets go if it has not come closer for 8 s. A delivered disc is removed and a new one appears elsewhere, so 40 discs are always waiting.

![Collective transport](../../../../assets/figures/transport.png)

*Left: the run with discs that need 4 carriers, at 300 s. Discs are orange when held, dark orange when enough robots hold them to move. Right: discs delivered over time, the same swarm and seed for each requirement.*

## Run

```bash
python examples/transport/transport.py --n 400 --objects 40 --carriers 1 2 3 4 --seconds 300 --out transport.jsonl --snapshot snap.npz
```

The same task is a benchmark: `python -m murmind.bench run transport --set n=1000 objects=100 carriers=3`.

## What you get

| Carriers needed | Delivered in 300 s | Mean delivery time [s] | Robots holding a disc |
|---|---|---|---|
| 1 | 59 | 84 | 16% |
| 2 | 41 | 92 | 19% |
| 3 | 30 | 128 | 21% |
| 4 | 19 | 177 | 20% |

About 4 to 5 times real time on one shared A100.

## API

```python
ids = world.add_objects(pos, shape="disc", radius=0.4, mass=4.0, friction=0.3)   # or shape="box", size=(hx, hy)
world.set_skill(agents, "grasp", {"target": ids[0]})                             # then carry_to, carry_with, release, push
sensor = world.add_sensor(ObjectSensor(k=4, max_range=4.0))                       # nearest objects, holders, own grip
world.remove_objects(world.objects.inside(goal, radius))                          # delivered
```

Models see objects as handles such as `object:0` (`ObjectSensor.describe` through `Cognition(sensors=...)`), never as global ids.
