---
title: Sensors
description: Pluggable per-agent sensors that run on the GPU inside the step loop.
---

Sensors are mounted per agent or per type and run on the GPU inside `world.step()`, in the CUDA graph of each skill period. Their outputs are per-agent arrays that skills read by name and Python reads with `sensor.read(...)`.

```python
from murmind.sensors import Contact, Lidar, Neighbors, Proprioception, RangeBearing, SemanticCamera

world.add_sensor(Lidar(n_beams=32, max_range=8.0), types=[1])   # only agents of type 1 carry it
world.add_sensor(Contact())                                     # all agents
world.step(100)
world.sensors["lidar"].read("ranges")                           # numpy (N, 32)
world.add_sensor("semantic_camera", k=6)                        # by registered name
```

## Built-in sensors

| Sensor | Registered name | Outputs per agent |
|---|---|---|
| `Contact` | `contact` | force in 8 body sectors, bump flag |
| `Lidar` | `lidar` | ranges of N beams over a field of view |
| `Neighbors` | `neighbors` | ids, range, bearing, relative heading; field of view and occlusion |
| `RangeBearing` | `range_bearing` | up to k small messages, with range and bearing |
| `SemanticCamera` | `semantic_camera` | up to k visible robots, obstacles and objects, nearest first |
| `Proprioception` | `proprioception` | odometry, velocity, gyro, acceleration, own attributes |
| `ObjectSensor` | `objects` | nearest objects: range, bearing, size, type, holders, own grip |

Measured cost per reading with 100,000 agents on an A100: lidar 6.5 ms, neighbors with field of view and occlusion 6 ms, range and bearing 1.5 ms, semantic camera 24 ms, proprioception 0.1 ms. Contact is collected in the physics contact pass.

## Rates, noise and reproducibility

Every sensor has a rate, Gaussian noise and a dropout probability. Each sensor also has `valid`: 1 where the last update succeeded, 0 where the agent carries no sensor, is dead, or the update dropped out. Noise comes from a random stream seeded by the world seed, the sensor name and the reading count, so runs are reproducible and give the same readings with and without CUDA graphs. Without sensors the simulation gives the same results as before.

## Sensors in skills and models

- A skill declares `"sensor:<sensor>.<output>"`, for example `"sensor:lidar.ranges"`, and receives the array. A skill may also write a sensor's inputs, for example `"sensor:range_bearing.tx"` to broadcast.
- A model sees sensor readings through `Cognition(..., sensors={"camera": camera.describe})`. Agent ids in them become local handles and global positions are dropped.
- `Neighbors(override=True)` replaces the world's neighbor list with the visible one, so the built-in skills feel the sensor's limits.

## Writing a sensor

A sensor declares its outputs (name to dtype and per-agent shape), a rate, a noise model and a dropout probability. Every output has one row per agent of the world. See `murmind.sensors.base` for the framework and the [sensors example](../../examples/sensors/).
