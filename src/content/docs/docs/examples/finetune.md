---
title: Fine-tuning
description: Decision logs train a LoRA adapter for Qwen3-8B with an external trainer, and the adapter is served back to the robots and evaluated on the same task.
---

Murmind produces the training data, gives external trainers (TRL, verl, OpenRLHF) a rollout and reward interface, serves the trained LoRA adapter back to the robots and evaluates it on the same task. The algorithm and its settings are yours. The scripts here are one example on the informed flock (`flock.yaml`: 2,000 agents, 100 of them driven by Qwen3-8B, 30 of those told the goal).

![Base model and LoRA adapter](../../../../assets/figures/finetune.png)

*Qwen3-8B and its LoRA adapter on the informed flock, mean of 3 new seeds of 120 s each, from the results table below.*

## Loop

```bash
# 1. collect decision logs with the base model (vLLM; LoRA enabled so adapters can be added later)
python -m murmind.serve --model Qwen/Qwen3-8B --gpus 0 --port 8000 --runtime-lora --max-lora-rank 16 -- --max-model-len 4096
python examples/finetune/finetune_flock.py collect --url http://127.0.0.1:8000/v1 --seeds 0 1 2 --out ft

# 2. export SFT data, keeping decisions that are valid, make up no goal and, for agents that knew a far goal, moved toward it
python examples/finetune/finetune_flock.py export --out ft          # -> ft/sft_trl.jsonl (TRL prompt / completion)

# 3. train a LoRA adapter (TRL here; any trainer that reads chat data works)
python examples/finetune/train_sft.py --data ft/sft_trl.jsonl --model Qwen/Qwen3-8B --out ft/adapter --max-examples 1600

# 4. serve base and adapter side by side, 5. evaluate both on new seeds
python -m murmind.serve --model Qwen/Qwen3-8B --gpus 0 --port 8000 --lora flock-lora-v1=ft/adapter --max-lora-rank 16 -- --max-model-len 4096
python examples/finetune/finetune_flock.py eval --url http://127.0.0.1:8000/v1 --adapter flock-lora-v1=ft/adapter --seeds 10 11 12 --out ft
```

`--mock` runs collect, export and eval with the mock model, without a server.

Switching agents to the adapter in your own code:

```python
gw = RemoteGateway(urls, "Qwen/Qwen3-8B", adapters={"flock-lora-v1": "ft/adapter"})
cog.assign(ids, model="flock-lora-v1", version="v1")   # while the world runs; recorded as a switch event
gw.load_adapter("flock-lora-v2", "ft/adapter2")         # a new adapter into running servers (--runtime-lora)
```

Decision records then carry `model`, `version`, `adapter` and `base`, and with `RemoteGateway(logprobs=True)` also the log probability of each output token.

## Data formats

`python -m murmind.dataset sft decisions.jsonl --out sft.jsonl --format trl` (or `dataset.trl(rows)`) writes what `trl.SFTTrainer` and `trl.DPOTrainer` read directly:

| kind | columns |
|---|---|
| SFT | `prompt` (system and user messages, exactly as the model got them), `completion` (the assistant answer), `meta` |
| preferences | `prompt`, `chosen`, `rejected` (assistant messages), `margin`, `meta` |
| RL prompts (`Situations.dataset()`) | `prompt`, `situation` (id passed to the reward function) |

## Reinforcement learning

`murmind.finetune` has two entry points:

- `Rollouts(build, seeds, agents, model=...)` runs whole episodes with a served model and returns one sample per decision: input, output, logprobs, and a reward from your `reward(record, episode)`.
- `Situations.collect(...)` captures decision points (the model input and a checkpoint), and `Scorer(build, situations, reward)` scores any completion by replaying the situation with that answer and running the world on. `scorer.reward_func()` is a TRL reward function. The same callable fits verl's `compute_score` (`to_verl` writes its data format) and OpenRLHF's `reward_func`.

```bash
python examples/finetune/grpo_smoke.py --model Qwen/Qwen3-0.6B --steps 4 --out grpo   # TRL GRPOTrainer, a few steps
```

## What you get

Qwen3-8B (bf16) and the LoRA adapter served by one vLLM on one A100 40GB, simulation on the same GPU. Collect: 3 seeds of 120 s, 3,773 model decisions, and the base model made up a goal (usually its own position) in 1,534 of them. Export kept 2,222 and training used 1,600 (rank 16, one epoch, 100 steps, 12 minutes). Evaluation: 3 new seeds of 120 s each for base and adapter, all 100 model agents on one model.

| per run, mean of 3 seeds | base | adapter |
|---|---|---|
| decisions that store or send a made-up goal | 34% | 0% |
| model agents holding a wrong goal at the end | 48.7 | 0 |
| model agents holding the true goal at the end | 38.7 | 38.0 |
| median distance of the swarm to the goal (157 m at start) | 129.0 m | 125.6 m |
| share of the swarm at the goal | 0 | 0 |
| invalid answers, all seeds | 0 of 3,913 | 1 of 3,738 |
| decisions per minute | 652 | 623 |
| latency p50 | 2.5 s | 3.1 s |

The adapter stops the made-up goals entirely. In 120 s the swarm moves only slightly further toward the goal and does not reach it, and the true goal does not spread to more agents. Serving the adapter adds about 0.6 s of latency.

GRPO smoke test (`grpo_smoke.py`, Qwen3-0.6B with LoRA, 16 situations, 4 steps of 8 completions): every completion was scored by replaying its situation (0.37 s of simulation each), and every replay matched the captured model input.
