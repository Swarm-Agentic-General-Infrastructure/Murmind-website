---
title: Sensors
description: A mixed swarm with lidar, semantic camera, touch, odometry and a range-and-bearing radio, all on the GPU.
---

A mixed swarm with pluggable [sensors](../../concepts/sensors/). Legged robots carry touch, odometry and a neighbor sensor that only sees 240 degrees ahead and not through pillars or other robots. Wheeled robots carry a 32-beam lidar and a semantic camera. Every robot has a range-and-bearing radio, and a small Warp kernel, written like a skill, broadcasts what the lidar and the touch sensor report. All robots run `flock` among pillars.

Sensors are mounted per agent or per type with `world.add_sensor(sensor, types=[1])` and run on the GPU inside `world.step()`, in the CUDA graph of each skill period. Their outputs are per-agent arrays, `world.sensors[name].outputs[...]`, which skills read by name and Python reads with `sensor.read(...)`.

![Sensors](../../../../assets/figures/sensors.png)

*Left: what one wheeled robot senses at t = 29.5 s. Its lidar beams stop at the first robot or pillar. The camera lists the six nearest robots it can see in its 120 degree view (green rings) and does not list robots hidden behind them. Dashed lines lead to the four nearest robots whose radio messages it received. Right: odometry error of the legged robots, which grows with the distance they travel.*

## Run

```bash
python examples/sensors/sensors.py --n 400 --seconds 30
```

Useful flags: `--out snapshot.npz` (positions and sensor outputs at the last camera reading), `--device cpu`.

## What you get

```
wheeled robot 2
  lidar ranges [m]: [2.1, 1.4, 2.9, 5.3, 4.2, 3.1, 3.5, 6.0, ...]
  camera: [{"kind": "agent", "range": 0.92, "bearing_deg": -28.6, "id": 17, "type": "legged"}, ...]
  radio: [{"sender": 305, "range": 0.71, "bearing": -1.42, "msg": [0.0, -1.0, 0.43, 0.0]}, ...]
  touch [N]: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0] bumped 0

legged robots see 6.36 neighbors on average (the world's list without fov and occlusion: 6.92)
odometry error after 30 s: 1.41 m over 6.9 m traveled
```

| Sensor | Outputs per agent | Cost per reading, 100,000 agents on an A100 |
|---|---|---|
| `Contact` | force in 8 body sectors, bump flag | collected in the physics contact pass, under 2% of a physics tick |
| `Lidar` | 32 ranges up to 8 m | 6.5 ms |
| `Neighbors` with fov and occlusion | ids, range, bearing, relative heading | 6 ms |
| `RangeBearing` | up to 8 messages of 4 floats, with range and bearing | 1.5 ms |
| `SemanticCamera` | up to 8 visible robots and obstacles, nearest first | 24 ms |
| `Proprioception` | odometry, velocity, gyro, acceleration, own attributes | 0.1 ms |

A skill period of the plain swarm (10 physics ticks) took about 70 ms at this size on the same (shared) GPU, so a sensor that reads every period adds 0 to 10 percent, and the camera is meant to be read at a low rate, for example when a model agent wakes. Every sensor has a rate, Gaussian noise and a dropout probability. Noise is drawn from a random stream seeded by the world seed, the sensor name and the reading count, so runs are reproducible and give the same readings with and without CUDA graphs. Without sensors the simulation gives bitwise the same results as before.
