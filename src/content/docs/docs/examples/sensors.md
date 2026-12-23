---
title: Sensors
description: A mixed swarm with lidar, semantic camera, touch, odometry and a range-and-bearing radio, and images for vision-language models, all on the GPU.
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

A skill period of the plain swarm (10 physics ticks) took about 70 ms at this size on the same (shared) GPU, so a sensor that reads every period adds 0 to 10 percent, and the camera is meant to be read at a low rate, for example when a model agent wakes. Every sensor has a rate, Gaussian noise and a dropout probability. Noise is drawn from a random stream seeded by the world seed, the sensor name and the reading count, so runs are reproducible.

## Fields and images

`FieldSensor` samples one field (`world.add_field`, the ecology's resource, a vec2 field) around the agent: the value where it stands, the gradient over one cell on each side, and optionally a P x P patch of samples around it. Vectors are given in the body frame (forward, left) or, with `frame="compass"`, as (east, north). It has the same noise and dropout options as the other sensors.

`ImageCamera` renders a small top-down picture around the agent, heading up, on the GPU, one thread per pixel. It draws obstacles, the arena wall, other robots colored by type with a lighter front half, objects, regions and one field as a shade of the floor, and leaves black what is outside the field of view or hidden behind an obstacle. `mode="labels"` gives class ids instead of colors. By default it renders on demand: nothing runs while the world steps, and a `Cognition` renders the woken robots that carry the camera in one batch, so the cost follows the number of decisions. `ChatFormatter(images=cam.images)` attaches each robot's own image to its request, and `RemoteGateway` sends it as an `image_url` part. `cam.legend()` is a text for the system prompt that explains the picture. With `on_demand=False` it renders every mounted robot at its rate inside the step loop, into the output `image`, for pixel observations.

```bash
python examples/sensors/vlm_camera.py --n 400 --models 16 --seconds 20
python examples/sensors/vlm_camera.py --server http://localhost:8000/v1 --model Qwen/Qwen2.5-VL-7B-Instruct
```

![images received by the model](../../../../assets/figures/vlm_camera.png)

*Images that the stand-in model received, 48 x 48 pixels, 8 m across. White: the robot itself. Blue: robots that flock by rule. Red: other model robots. Orange: objects. Gray: pillars and, light gray, outside the arena. Green shading: food. Black: hidden behind a pillar.*

| Sensor | Outputs per agent | Cost on CPU (Apple M-series, one core), 10,000 agents |
|---|---|---|
| `FieldSensor` | value, gradient | under 1 ms per reading |
| `FieldSensor` with a 5 x 5 patch | value, gradient, 25 samples | under 1 ms per reading |
| `ImageCamera` 32 x 32, on demand | an image per woken robot | 0.11 ms per image, rendered in batches (11 ms for 100) |
| `ImageCamera` 32 x 32, `on_demand=False` | an image for every robot | 1.1 s per reading |

A skill period of the plain swarm (10 physics ticks) took about 85 ms at this size on the same CPU.

Every built-in sensor has `describe(i)`, which turns one agent's reading into plain dicts for a prompt (`Cognition(sensors={"lidar": lidar.describe})`, or `observe_sensors` in a scenario file); agent and object ids in it become local handles. `murmind.sensors.observation(world, ["lidar.ranges", "image.image"], ids)` gathers outputs into one float matrix, with images scaled to 0..1.

In a scenario file the new sensors are declared like the others, and a chat formatter takes the camera by name:

```yaml
sensors:
  - {type: field, field: food, patch: 5, agents: [scouts]}
  - {type: image_camera, size: [48, 48], extent: 4.0, field: food, agents: [scouts]}
cognition: {observe_sensors: [field_food]}
# a model controller of the scouts:
controller: {type: model, backend: vlm, formatter: {type: chat, images: image, system_file: system.txt}}
```
