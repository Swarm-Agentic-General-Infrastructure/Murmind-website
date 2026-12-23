---
title: Learning in a shared world
description: 300 agents share one small policy that learns to bring the swarm together, with resets from checkpoints; a trained policy becomes a skill that models call.
---

300 agents start scattered over an 80 m arena and run the FLOCK skill. They all use one small policy (parameter sharing): from what each agent senses itself, the number of neighbors it sees and its own speed, the policy sets that agent's align, cohere, separate and speed twice per second. An agent's reward is how many neighbors it has, so the swarm is rewarded for coming together.

The environment is `murmind.rl.SwarmEnv`: one world in which all learning agents act at once. Observations come from each agent's own state and sensors; the reward may use more. Every episode starts from a checkpoint of the world ([checkpoints](../../concepts/checkpoints/)) that is restored and reseeded. The policy is trained with evolution strategies, and all candidates of one iteration start from the same state.

## Run

```bash
python examples/rl/aggregate.py --iterations 30 --out aggregate.jsonl
```

## What you get

Mean reward per agent and decision (neighbors / 7), over 16 candidates per iteration:

| Iteration | 0 | 1 | 2 | 4 | 9 | 29 |
|---|---|---|---|---|---|---|
| Reward | 0.45 | 0.59 | 0.69 | 0.73 | 0.71 | 0.71 |

On 5 starts not seen in training, the default FLOCK parameters reach 0.44 and the learned policy 0.72. The policy has learned to move at full speed (0.98 m/s instead of 0.5) and to align less once it is in a group. Training takes 490 episodes of 30 simulated seconds, about 7 minutes on a shared GPU.

![Learning curve](../../../../assets/figures/rl.png)

*A run of this script on a laptop CPU (`--device cpu`, 14 minutes, the same settings as above). The dotted line is the default FLOCK parameters on the 5 new starts, where the learned policy reaches 0.73.*

## A trained policy as a skill

`learned_skill.py` trains a small policy and registers it as the learned skill `gather` (`murmind.learned`). The policy is a multilayer perceptron from an agent's local observation, its 3 nearest neighbors in its body frame and how many neighbors it sees, to a velocity in its body frame. It is trained with evolution strategies in a `SwarmEnv` that observes the policy's own features, the Warp code the skill's kernel runs. The skill declares two parameters, `speed` and `count`, and reports DONE once the agent sees `count` neighbors. It is saved as a policy file and in a skill library, and then 100 agents with mock model controllers call it like any other skill.

```bash
python examples/rl/learned_skill.py --device cpu
```

On CPU (about one minute), 100 agents in a 40 m arena: the mean reward (neighbors / 7) on 3 starts not seen in training goes from 0.29 with the initial policy to 0.42 with the trained one. In the model-controlled run the share of agents with at least 4 neighbors goes from 0.15 to 0.61 in 40 simulated seconds.

`SwarmEnv` also takes `action="skill_choice:<skill>,<skill>,..."` (or `Choices([...])`), where each agent picks one of several skills, presets, composites or learned skills per decision, and reports `observation_space` and `action_space` (gymnasium spaces when gymnasium is installed).
