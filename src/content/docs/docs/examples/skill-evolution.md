---
title: Skill libraries that evolve
description: Model-controlled foragers carry their own skill libraries, inherited, varied and selected over generations, and passed between neighbors.
---

Every robot of a central-place [foraging](../foraging/) swarm is controlled by a foundation model and carries its own skill library. A robot is offered the base foraging skills and the learned skills of its library. Libraries are inherited from parent to offspring and varied on the way, and selection on the robots selects the libraries. A generation is one episode, so the library improves over hundreds of generations inside one run, with no separate A/B evaluation of each candidate skill.

Measured with 20 Qwen3-8B robots, the learned skills double deliveries per robot: see [learned skills and fine-tuning](../skills-finetune/).

The task is `murmind.bench.foraging`: the nest at the center, no pheromones, every robot forages, seeds placed by one of Hecker and Moses' distributions (`random`, `power_law`, `clustered`), fresh positions every generation (`--layouts L` cycles through L layouts instead; `--layouts 1` keeps one, which takes the layout out of the curve over generations).

## One generation

1. **Run** an episode of `--seconds` with the current libraries. The model is woken only on events: a skill done or failed (`search` is done when a free seed comes into sight, `pick_up` when the robot holds it, `bring_home` when the seed is dropped at home), a seed delivered, a free seed coming into sight while the robot carries nothing, a message, optionally a change in the number of neighbors (`--encounter k`), and a fallback heartbeat (`--heartbeat`, 60 s). A composite skill runs to its end without waking the model.
2. **Observe**: each robot's own decisions and outcomes join its lineage's evidence (the last `--memory` generations).
3. **Record** one line of `generations.jsonl`.
4. **Breed**: each slot of the next generation gets a parent by tournament (`--tournament`, 3) on the robots' own deliveries in the episode, inherits the parent's library, and the operators vary the copy:
   - `Forget`: drops learned skills the lineage has not called for `--forget-after` generations;
   - `Summarize` (probability `--p-summarize`): SequenceMiner and PresetMiner on the lineage's own evidence, validated; the first new proposal joins;
   - `Chain` (probability `--p-chain`): a composite of two skills the lineage called one after the other, a composite call counting as one unit, so composites nest generation by generation.

   A library holds at most `--max-skills` learned skills. Selection here is the experimenter's, between episodes; the robots decide from local information only. For selection inside one continuing world, `SkillLibraries.attach(lifecycle)` passes libraries on at the births of a `murmind.evolution.Lifecycle` (energy-based local reproduction).

A proposal is registered once (the skill registry is global) and offered only to the robots whose library holds it. A proposal with the definition of a skill in the pool joins under that name. Skills no library holds any more are unregistered.

## Skills passed between robots

With `--transfer`, skills also spread inside an episode, from robot to robot over the local channel (`murmind.skilllearn.SkillTransfer`), besides inheritance between generations. A skill message carries the skill's name, kind and definition, with the channel's range, delay and loss; a receiver whose pool no longer holds the skill registers it again from the definition.

- Who sends: `--transfer model` offers the model a `share_skill` field over its own learned skills (listed as "shareable skills" in the observation; the mock model sends its longest learned skill to the robots around it after each delivery); `--transfer periodic` is a rule, every `--transfer-every` seconds each robot sends the skill it called most; `--transfer both` uses both. `--transfer-cooldown` spaces a robot's sends.
- Who accepts: `--accept lru` (default) takes every skill, and a full library first drops the skill the robot used least recently; `--accept higher_score` takes a skill when the sender has delivered more seeds in the episode; `--accept probability` takes it with probability `--accept-p`.
- An accepted skill is offered from the receiver's next wake on and listed in that observation ("skills received").

Each line of `generations.jsonl` then has `transfers`: skills sent (`by` trigger), received and accepted, refused, already held, and the accepted transfers per skill. `skills.jsonl` has one line per accepted transfer (`"event": "transfer"`, time, generation, sender, receiver, skill), so spread by communication and spread by inheritance can be told apart.

```bash
python examples/skill_evolution/skill_evolution.py --generations 6 --n 50 --seconds 60 --half-size 12 --seeds 300 --device cpu \
    --transfer both --out runs/evo_transfer
```

In this mock run the first generation has no learned skills yet; from the second on, robots sent 50 to 178 skills per generation, 290 were accepted over the six generations, and skills summarized in one lineage reached all 50 robots within two generations.

## Fast mode

The run is not paced to wall time. A model answer lands after a declared latency (`--latency fixed:2`, `tokens:0.3,0.02` for 0.3 s plus 0.02 s per output token, or `recorded:<decision log>[,scale]` to draw from measured latencies), and the simulation waits for the answer before it passes that time. The results depend on the seed and the model's answers (temperature 0), not on the servers' speed; every record carries the latency model (`timing`). `--latency paced` with `--urls` runs paced to wall time instead.

## Model input

The system message is the same for every robot and decision: the task, the answer format and the base skills. The user message starts with the robot's own learned skills (base skills first, then its own, in registration order), so robots with the same library share it, and ends with the observation. A server with prefix caching (vLLM) reuses the shared part. `foragers.py` holds the prompt, the formatter, the controller and a mock model that reads the same text and calls the longest offered learned skill that starts with the skill it would call anyway.

## Usage

```bash
python examples/skill_evolution/skill_evolution.py --generations 20 --n 50 --seconds 60 --half-size 12 --seeds 300 --device cpu --out runs/evo_mock
python -m murmind.serve --model Qwen/Qwen3-8B --gpus 0,1,2,3 --urls-file urls.txt
python examples/skill_evolution/skill_evolution.py --urls $(cat urls.txt) --model Qwen/Qwen3-8B --latency fixed:2 \
    --distribution clustered --generations 300 --seconds 300 --out runs/evo_clustered
```

The same experiment as a scenario file, with the same results: `examples/scenarios/skill_evolution.yaml`.

```bash
murmind run examples/scenarios/skill_evolution.yaml --set vars.n=50 vars.half=12.0 vars.seeds=300 duration=60 world.device=cpu --out runs/evo_mock
murmind sweep examples/scenarios/skill_evolution.yaml --grid vars.distribution=random,power_law,clustered --seeds 3 --out evo.jsonl
```

Several populations run side by side, one process each, against the same servers: `--distribution random power_law clustered --replicates 3` runs nine, in `<out>/<distribution>_seed<k>/`.

## Speed

A population's simulation advances by at most the declared latency per round trip to the servers, so with servers that answer in about the declared latency one generation takes about `--seconds` of wall time, and with servers twice as fast, half of it. The requests in flight are about the decision rate times the declared latency (about 2.5 decisions per robot and minute with the mock model, so about 9 for 100 robots and 2 s). Populations side by side add their requests and fill the servers.

## Outputs

- `generations.jsonl`, one line per generation: the task metric (`delivered`, `delivered_per_min`, ...), model decisions, wakes by event, invalid answers, the robots' scores, library sizes, how many libraries hold each learned skill (`library.frequency`), skills that spread, shrank, appeared or died out, operator counts, the parent of every slot, wall time and the latency model.
- `skills.jsonl`, every learned skill each time it entered the pool (a skill that died out and was found again appears again): kind, definition, what it was built from (the steps of a composite, the base of a preset), generation, operator and the robot whose lineage proposed it. With `generations.jsonl` this is the skill tree. With `--transfer`, it also has a line for each accepted transfer.
- `summary.json`: the curve over generations, decisions, the final libraries and the server statistics; `run.json`: the settings. `--keep-logs` also writes each generation's decision log.

See [skill libraries and transfer](../../concepts/skill-libraries/) for the API.
