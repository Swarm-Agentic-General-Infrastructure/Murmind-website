---
title: Learned skills
description: A policy trained with reinforcement learning, registered as a skill that rules, policies and models call by name.
---

A learned skill is a registered skill like any other: it has declared parameters, a tool description, an id and a GPU kernel, and rules, RL policies and model controllers call it by name. What it does each skill period is computed by a trained policy from the agent's own local observation (`murmind.learned`).

```python
from murmind.learned import Policy, learned_skill
from murmind.skillkit import Param

policy = Policy.init(["neighbors:3", "self:nbr_count", "self:vel_body"], world, hidden=(16,))
...                                                       # train it, e.g. in murmind.rl.SwarmEnv
learned_skill("gather", policy,
              params={"speed": Param(0.1, "max_speed", 0.5, "speed"), "count": Param(1, 8, 3, "int")},
              scale="$speed", termination=[{"when": "self:nbr_count", "op": ">=", "value": "$count"}],
              description="Move toward nearby robots until you see at least `count` of them.")
```

## The policy

`Policy` is a small multilayer perceptron from local features to a velocity (forward, left) in the body frame, in [-1, 1]. The observation is normalized with the policy's mean and standard deviation, and hidden layers use tanh or relu. The skill drives with that velocity times `scale`, a number in m/s or `"$<param>"`. `Policy.save` and `Policy.load` use one JSON file. Policies are stored inline in skill libraries and [checkpoints](../checkpoints/), so both are self-contained. `policy.set_weights(w)` changes a registered skill's weights in place for worlds that are running it.

## Features

All features are local. The same Warp code computes them for training and inside the skill's kernel, so a policy sees at run time what it saw in training.

| Feature | Value | Width |
|---|---|---|
| `self:vel_body`, `self:speed`, `self:nbr_count` | own velocity in the body frame, speed, neighbor count | 2, 1, 1 |
| `neighbors:<k>` | the k nearest neighbors' positions in the body frame | 2k |
| `objects:<k>:<range>` | the k nearest objects within range: position in the body frame and a presence flag | 3k |
| `field:<name>`, `field_grad:<name>` | a field's value and gradient where the agent is | 1, 2 |
| `sensor:<sensor>.<output>` | a sensor output | its width |
| `attr:<name>` | an agent attribute | its width |
| `param:<name>` | a parameter of the learned skill, such as a target the caller sets | 1 |

## Termination

Conditions on scalar features, checked every skill period: `{"when": key, "op": ">=", "value": number or "$param", "status": "done" or "failed"}`. The skill reports DONE or FAILED when a condition holds, and RUNNING otherwise.

## Executors

- `"warp"` (default): the policy runs inside the skill's kernel, one thread per agent, as part of the world's CUDA graph.
- `"batch"`: `BatchExecutor(world, skill, controller)`, attached to the world, evaluates every agent running the skill in one call between skill periods. The controller is any object with `act(obs_batch, mask) -> (N, 2)`, for example the `Policy` itself or a PyTorch module wrapped for it. Actions apply in the next skill period.

## Training

Observe the policy's own features in [`SwarmEnv`](../rl/) (`obs=[policy.features(params)]` or `obs=["skill:gather"]`), drive with `action="velocity"`, and register the skill when training is done. A `SwarmEnv` reset restores its start checkpoint, which holds registered learned skills with their weights.

## In libraries and scenario files

Learned skills are a [skill learning](../skill-learning/) proposal kind (`learned`), so they go through validation, A/B tests and libraries like presets and composites. A scenario file registers them under `skills.learned`:

```yaml
skills:
  learned:
    - {name: gather, policy: gather.json, params: {speed: [0.1, 1.0, 0.5]}, scale: $speed, description: "..."}
```

See the [learning example](../../examples/rl/).
