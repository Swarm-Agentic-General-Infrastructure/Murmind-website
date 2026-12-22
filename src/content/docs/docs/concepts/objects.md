---
title: Objects and manipulation
description: Passive bodies that agents push, grasp and carry, alone or together.
---

Objects are a second kind of body next to the agents: discs or oriented boxes with their own mass, ground friction and type, stored per object on the GPU. They are added and removed during a run.

```python
from murmind.sensors.objects import ObjectSensor

ids = world.add_objects(pos, shape="disc", radius=0.4, mass=4.0, friction=0.3)   # or shape="box", size=(hx, hy)
world.set_skill(agents, "grasp", {"target": ids[0]})                             # then carry_to, carry_with, release, push
sensor = world.add_sensor(ObjectSensor(k=4, max_range=4.0))                       # nearest objects, holders, own grip
world.objects.state()                                                             # positions, angles, holders (observer side)
world.remove_objects(ids[:2])
```

## Physics

Contacts between agents and objects, objects and objects, and objects and walls or obstacle boxes are penalty contacts computed every physics tick. The ground acts on an object by Coulomb friction plus viscous damping. An agent pushes with its drive force, so an object whose static friction exceeds what one agent can push needs several agents.

An agent holds at most one object, by a stiff damped spring to the point where it grasped. Several holders carry one object together and its rotation follows their forces. A grip lets go when it is stretched too far, or when the object is removed or the agent dies. Every force between an agent and an object is computed by each side from the same state, so results are reproducible and the forces are equal and opposite.

A world without objects runs the same kernels as before and gives the same results.

## Manipulation skills

| Skill | Done when | Fails when |
|---|---|---|
| `grasp` | the agent holds the object | the object is removed or out of sight |
| `release` | at once | |
| `push` | the object's center is within `tolerance` of the goal | the object is removed or out of sight |
| `carry_to` | the held object is at the goal | the agent holds nothing, or the object is gone |
| `carry_with` | the partner (a neighbor holding the same object) lets go | the agent holds nothing, or the object is gone |

The skills are registered when the world gets its first objects, so models are offered them only in worlds with objects.

## Objects and models

Models see objects as local handles such as `object:0`, from what their sensors report (`ObjectSensor.describe` through `Cognition(sensors=...)`), never as global ids. The lidar and the semantic camera also see objects.

See the [collective transport example](../../examples/transport/).
