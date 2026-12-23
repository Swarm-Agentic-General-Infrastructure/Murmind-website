---
title: Objects and manipulation
description: Passive bodies that agents push, grasp and carry, alone or together, and regions that count deliveries.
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

An agent holds at most one object, by a stiff damped spring to the point where it grasped. Several holders carry one object together and its rotation follows their forces. A grip lets go when it is stretched too far, or when the object is removed or the agent dies.

## Manipulation skills

| Skill | Done when | Fails when |
|---|---|---|
| `grasp` | the agent holds the object | the object is removed or out of sight |
| `release` | at once | |
| `push` | the object's center is within `tolerance` of the goal | the object is removed or out of sight |
| `carry_to` | the held object is at the goal | the agent holds nothing, or the object is gone |
| `carry_with` | the partner (a neighbor holding the same object) lets go | the agent holds nothing, or the object is gone |

The skills are registered when the world gets its first objects, so models are offered them only in worlds with objects.

## Many objects

Objects that no agent touches skip the agent pass, objects at rest skip the contact pass, and range queries go through a coarse object grid, so tasks with many objects run faster with the same results. On CPU, foraging with 1,000, 10,000 and 50,000 robots (4 seeds each) ran 2.8x, 3.7x and 4.6x faster than before.

## Objects and models

Models see objects as local handles such as `object:0`, from what their sensors report (`ObjectSensor.describe` through `Cognition(sensors=...)`). The lidar and the semantic camera also see objects.

## Regions

`murmind.regions.Regions` marks named areas of the arena on the GPU: discs, boxes, polygons (several rings, inner rings are holes) or a shape registered under the kind `region_shape`. It tracks which agents are in which region and raises events when an agent enters or leaves one. A region with `deliver` takes the objects whose center comes inside it: `"count"` counts each once, `"remove"` also removes it, as when a robot drops a seed in the nest. Each delivery is logged and credited to the agents that held the object.

```python
from murmind.regions import Region, Regions

regions = world.use(Regions([Region("nest", center=(0, 0), radius=3.0, deliver="remove", released=True),
                             Region("field", polygon=[(5, 5), (20, 5), (20, 15), (5, 15)])]))
world.step(...)
regions.delivered("nest")             # objects delivered so far
regions.agents_in("field")            # ids of the agents inside now
cog.add_event_source(regions.event_source())   # wake model agents on deliveries and region changes
```

New object geometries are registered as an `ObjectShape` under the kind `object_shape` and used with `world.add_objects(shape=name)`. In a scenario file, objects and regions are the `objects` and `regions` keys, and object `subsets` give part of a set another size, mass, friction or type ([scenarios](../scenarios/)).

See the [collective transport](../../examples/transport/) and [foraging](../../examples/foraging/) examples.
