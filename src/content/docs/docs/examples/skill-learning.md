---
title: Skills learned from experience
description: Evolved traits and decision logs are summarized into presets and composites, A/B-tested, admitted and offered by scene.
---

Different environments give rise to different skills. This example runs the [skill learning](../../concepts/skill-learning/) loop twice: once on traits evolved in two environments, and once on the decision log of model agents.

## Run

```bash
python examples/skill_learning/skill_learning.py environments --genomes <folder> --seeds 1 2 3
python examples/skill_learning/skill_learning.py composite --seeds 1 2 3
```

`--genomes` is a folder with the trait files `g_L10_T0.npz` and `g_L10_T60.npz`, evolved with the [evolution example](../evolution/) in the `field` environment (food areas of 10 m that stay put, or move every 60 s).

## Environments

Traits evolved for 6 hours where food stays put and where it moves every 60 s are summarized into one `forage` preset each and named by their traits:

| Preset | From | speed | align | cohere |
|---|---|---|---|---|
| `settle_and_aggregate` | fixed food | 0.15 | 0.23 | 0.77 |
| `travel_with_the_food` | food moving every 60 s | 0.44 | 0.70 | 0.03 |

Each is evaluated in both environments: in a swarm of 2,000 agents with random ancestral traits, half switch to the preset, offspring inherit their parent's traits, and the metric is the share of the population descended from the switched half after 15 minutes (3 seeds; the baseline, where nobody switches, is about 0.5; admitted if better by at least 0.2):

| Share of the population after 15 min | Fixed food | Food moving every 60 s |
|---|---|---|
| Baseline (nobody switches) | 0.45 | 0.43 |
| `settle_and_aggregate` | **0.89** (admitted) | 0.00 |
| `travel_with_the_food` | 0.52 | **0.74** (admitted) |

![Share of the population after 15 minutes](../../../../assets/figures/skill_learning.png)

*The table above as a chart.*

Each preset takes over the ancestral swarm in its own environment and not in the other. The settling preset dies out completely where food moves.

Model agents are then offered skills by scene. With the same library, the 100 mock-model agents in the fixed-food world are offered `settle_and_aggregate` and those in the moving-food world `travel_with_the_food`, next to the base tools, and they call it.

## Composite

60 mock-model agents among 500 lead a flock to a goal (3 runs of 240 s). From the decision log, `SequenceMiner` finds the frequent successful sequences and a mock LLM, given the evidence as a prompt, proposes one more:

| Proposal | By | at_goal (base / with) | Decisions per agent-minute (base / with) | Admitted |
|---|---|---|---|---|
| `navigate_to_then_flock` | SequenceMiner (177 occurrences, all successful) | 0.15 / 0.12 | 4.18 ± 0.73 / 3.09 ± 0.08 | yes |
| `flock_then_navigate_to` | SequenceMiner (155 occurrences) | 0.15 / 0.14 | 4.18 ± 0.73 / 4.22 ± 0.55 | no |
| `go_to_then_flock` | mock LLM, from the evidence prompt | 0.15 / 0.13 | 4.18 ± 0.73 / 3.09 ± 0.18 | yes |

Admission rule of this example: fewer decisions with confidence intervals apart, and the share at the goal no more than 0.05 lower. Driving to the goal and then flocking as one skill saves about a quarter of the model's decisions.
