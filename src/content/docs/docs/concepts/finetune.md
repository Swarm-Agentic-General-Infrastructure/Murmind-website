---
title: Fine-tuning
description: Data for external trainers, rollouts and simulated rewards, LoRA adapters served back to the robots, and evaluation on the same task.
---

Murmind works with external trainers such as TRL, verl and OpenRLHF, which own the algorithm and its settings. The simulator produces the data, gives the trainer a rollout and reward interface, serves the trained LoRA adapter back to the robots, and evaluates it on the same task.

## The loop

1. **Collect.** Run episodes with the base model and a [decision log](../datasets/). Each record holds the exact input the model got: chat messages, the tools offered to that robot at that decision, playbooks and images.
2. **Export.** `murmind dataset sft decisions.jsonl --format trl` writes prompt and completion data, with `tools` and `images` columns. Outcomes and metric changes select and score examples.
3. **Train** with the trainer of your choice.
4. **Serve.** `murmind serve --model Qwen/Qwen3-8B --gpus 0 --lora forager-lora-v1=adapter/` starts vLLM with the adapter beside the base model. `--runtime-lora` lets `gw.load_adapter(name, path)` add adapters to running servers.
5. **Switch and evaluate.** `cog.assign(ids, model="forager-lora-v1", version="v1")` moves robots to the adapter while the world runs, or the `models` key of a scenario file does it from the start or at a given time. Decision records carry `model`, `version`, `adapter` and `base`.

## Rollouts and rewards

`murmind.finetune` gives trainers two entry points. `build(seed)` makes one simulation: a scenario run, any object with `.world` and `.cognition`, or a `(world, cognition)` pair.

```python
from murmind.finetune import Rollouts, Scorer, Situations

ro = Rollouts(build, seeds=[0, 1], agents="models", model="forager-lora-v1", seconds=120,
              reward=lambda rec, ep: ...)
samples = ro.run()          # one sample per decision: prompt, completion, tools, images, logprobs, reward

sit = Situations.collect(build, seeds=[0, 1], times=[30, 60, 90], agents=8)   # model inputs and checkpoints
scorer = Scorer(build, sit, horizon=10.0, reward=my_reward)
scorer.score([situation_id], [completion_text])        # replay, act on the completion, run on, reward
trl.GRPOTrainer(model, reward_funcs=[scorer.reward_func()], train_dataset=Dataset.from_list(sit.dataset()))
```

- **Rollouts** run whole episodes with a served model and return one sample per decision.
- **Situations** capture decision points: the model input an agent got and a [checkpoint](../checkpoints/) to replay it from. **Scorer** replays a situation, lets the agent act on a completion in place of the model's answer, runs the world on for `horizon` seconds and calls `reward(result)`. The reward function is a plain callable, so it is a TRL reward function, fits verl's `compute_score` (`to_verl` writes its data format) and OpenRLHF's `reward_func`. Rewards may use global state.
- Replays restore the world bitwise. `result.matched` tells whether the replayed model input (messages, tools and images) equals the captured one.

## Fast mode

With a backend in [fast mode](../models/), a run depends only on its seed and the answers, so rollouts run unpaced. With `others="keep"` in `Situations.collect` and `Scorer`, the other robots keep asking their own model during a replay, and the scored answer lands after the latency the backend declares. Replaying a situation with the answer the model gave then reproduces the live run bitwise.

See the [fine-tuning example](../../examples/finetune/) and [decision logs and datasets](../datasets/).
