---
title: Sensors
description: Pluggable per-agent sensors that run on the GPU inside the step loop.
---

Sensors are mounted per agent or per type and run on the GPU inside `world.step()`, in the CUDA graph of each skill period. Their outputs are per-agent arrays that skills read by name and Python reads with `sensor.read(...)`.

```python
from murmind.sensors import Contact, FieldSensor, ImageCamera, Lidar, Neighbors, Proprioception, RangeBearing, SemanticCamera

world.add_sensor(Lidar(n_beams=32, max_range=8.0), types=[1])   # only agents of type 1 carry it
world.add_sensor(Contact())                                     # all agents
world.step(100)
world.sensors["lidar"].read("ranges")                           # numpy (N, 32)
world.add_sensor("semantic_camera", k=6)                        # by registered name
world.add_sensor(FieldSensor("food", patch=5))                  # samples of a field around the agent
cam = world.add_sensor(ImageCamera(size=(48, 48)), agents=ids)  # images for vision-language models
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
| `FieldSensor` | `field` | a field where the agent stands: value, gradient, optionally a P x P patch around it |
| `HomeVector` | `home_vector` | estimated position relative to home by path integration, distance and bearing home |
| `ImageCamera` | `image_camera` | a small top-down image around the agent, heading up |

Measured cost per reading with 100,000 agents on an A100: lidar 0.64 ms, neighbors with field of view and occlusion 0.65 ms, range and bearing 0.61 ms, semantic camera 2.6 ms, proprioception 0.02 ms. Contact is collected in the physics contact pass.

## Fields

`FieldSensor` samples one field (`world.add_field`, the ecology's resource, a vec2 field) around the agent: the value where it stands, the gradient over one cell on each side, and optionally a P x P patch of samples. Vectors are given in the body frame (forward, left) or, with `frame="compass"`, as (east, north).

## Images for vision-language models

`ImageCamera` renders a small top-down picture around the agent, heading up, on the GPU, one thread per pixel. It draws obstacles, the arena wall, other robots colored by type with a lighter front half, objects, regions and one field as a shade of the floor, and leaves black what is outside the field of view or hidden behind an obstacle. `mode="labels"` gives class ids instead of colors.

```python
from murmind.models import ChatFormatter, TextFormatter

cam = world.add_sensor(ImageCamera(size=(48, 48), extent=4.0, field="food"), agents=model_ids)
fmt = ChatFormatter(TextFormatter(), system=SYSTEM + cam.legend(), images=cam.images)
```

By default the camera renders on demand: nothing runs while the world steps, and `Cognition` renders the woken robots that carry it in one batch, so the cost follows the number of decisions. `ChatFormatter(images=cam.images)` attaches each robot's own image to its request, and the OpenAI-compatible backend sends it as an `image_url` part. `cam.legend()` explains the picture for the system prompt. With `on_demand=False` it renders every mounted robot at its rate into the output `image`, for pixel observations. On one CPU core, a 32 x 32 image on demand takes 0.11 ms (11 ms for 100 robots).

## Rates, noise and reproducibility

Every sensor has a rate, Gaussian noise and a dropout probability. Each sensor also has `valid`: 1 where the last update succeeded, 0 where the agent carries no sensor, is dead, or the update dropped out. Noise comes from a random stream seeded by the world seed, the sensor name and the reading count, so runs are reproducible.

## Sensors in skills and models

- A skill declares `"sensor:<sensor>.<output>"`, for example `"sensor:lidar.ranges"`, and receives the array. A skill may also write a sensor's inputs, for example `"sensor:range_bearing.tx"` to broadcast.
- Every built-in sensor has `describe(i)`, which turns one agent's reading into plain dicts for a prompt: `Cognition(..., sensors={"lidar": lidar.describe})`, or `cognition.observe_sensors` in a scenario file. Agent and object ids in them become local handles and global positions are dropped.
- `murmind.sensors.observation(world, ["lidar.ranges", "image.image"], ids)` gathers outputs into one float matrix, with images scaled to 0..1, for example for reinforcement learning.
- `Neighbors(override=True)` replaces the world's neighbor list with the visible one, so the built-in skills feel the sensor's limits.

## Writing a sensor

A sensor declares its outputs (name to dtype and per-agent shape), a rate, a noise model and a dropout probability. Every output has one row per agent of the world. See `murmind.sensors.base` for the framework and the [sensors example](../../examples/sensors/).
