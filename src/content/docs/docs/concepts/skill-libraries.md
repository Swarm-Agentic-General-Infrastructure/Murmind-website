---
title: Skill libraries and transfer
description: Every robot carries its own skill library. Libraries are inherited, varied and selected, and skills pass between neighbors over the local channel.
---

In `murmind.skilllearn.SkillLibraries` every agent carries its own skill library: the learned skills (presets, composites, nested composites, playbooks, learned policies) it is offered besides the base skills. A library is a heritable property of the agent. Offspring start with their parent's library, variation operators change the copy, and selection on the agents selects the libraries they carry. Skills also pass between living agents as local messages (`SkillTransfer`).

```python
from murmind.skilllearn import SkillLibraries
from murmind.records import DecisionLog

libs = SkillLibraries(n, base=["explore", "search", "pick_up", "bring_home", "go_to_site"],
                      max_skills=8, log_path="generations.jsonl", tree_path="skills.jsonl")
cog = Cognition(world, controllers, offer=libs.offer, log=DecisionLog(None))   # base skills, then the agent's own
for g in range(generations):
    ...                                        # run an episode
    libs.observe(cog.log.rows)                 # each lineage's own decisions and outcomes
    libs.record(metric=result)                 # one line of generations.jsonl
    libs.next_generation(own_deliveries)       # select parents, inherit, vary
```

## Selection

- **Generation by generation.** `next_generation(scores)` picks a parent for every slot with a selection rule (`Tournament(k)` by default, or `Truncation`) on the agents' own scores, such as their own deliveries. The next episode starts with the inherited libraries.
- **Inside one continuing world.** `libs.attach(lifecycle)` copies the parent's library to the child at every birth of a [`Lifecycle`](../ecology/) and applies the operators to the child's copy.

## Variation operators

Each operator runs on a child's library with its own probability. Any callable `op(libs, agent, rng) -> [event dicts]` can be added.

| Operator | What it does |
|---|---|
| `Summarize` | runs a summarizer (`SequenceMiner`, `PresetMiner`, `LLMSummarizer`) on the lineage's own recent evidence, and the first new validated proposal joins |
| `Chain` | a composite of two skills the lineage already has, in an order it used them, so composites nest generation by generation |
| `Forget` | drops learned skills the lineage has not called for `after` generations |

A proposal is registered once (the skill registry is global) and offered only to the agents whose library holds it. A proposal with the definition of a skill already in the pool joins under that name. A library holds at most `max_skills` learned skills, and the one unused longest goes first. Skills no library holds any more are unregistered.

## Skills passed between neighbors

```python
from murmind.comm import LocalChannel
from murmind.skilllearn import LeastRecentlyUsed, ModelShares, Periodic, SkillTransfer

tr = SkillTransfer(libs, triggers=[ModelShares(), Periodic(every=30)], accept=LeastRecentlyUsed())
cog = Cognition(world, controllers, channel=LocalChannel(n), offer=libs.offer, transfer=tr)
```

A skill message carries the skill's name, kind and definition and travels over the local channel, with its range, delay and loss. A receiver whose pool no longer holds the skill registers it again from the definition. An accepted skill is offered from the receiver's next wake on and listed in that observation (`skills_received`). Skills travel only through neighbors, so separated groups can develop different repertoires.

| Who sends | |
|---|---|
| `ModelShares()` | model controllers get a `share_skill` tool over their own learned skills (listed as `shareable` in the observation), addressed like a message: every neighbor in range or one neighbor handle |
| `Periodic(every, pick)` | a rule: every `every` seconds of an agent's life it sends one skill (`most_used`, `newest` or `random`) |
| any callable | `trigger(transfer, agents, now, rng) -> [(agent, skill)]` |

| Who accepts | |
|---|---|
| `LeastRecentlyUsed()` | accept, and a full library first drops the skill used least recently (default) |
| `HigherScore(margin)` | accept when the sender's score exceeds the receiver's own (needs `SkillTransfer(score=...)`) |
| `Probability(p)` | accept with probability p |
| any callable | `rule(transfer, receiver, message, rng) -> bool` |

`max_tokens`, `per_decision` and `cooldown` limit what is sent. Dead agents send and receive nothing. Libraries and transfer state are saved in [checkpoints](../checkpoints/).

## Records

- `generations.jsonl`, one line per generation: library frequencies across the population, skills that spread, shrank, appeared or died out, operator counts, the parent of every slot, transfers (sent, accepted, refused, already held) and the task metric.
- The skill tree (`tree_path`): every learned skill each time it enters the pool, with what it was built from (the steps of a composite, the base of a preset), the generation, the operator and the agent. Each accepted transfer adds a line with `"event": "transfer"`, time, sender and receiver, so spread by communication and spread by inheritance can be told apart.

## In a scenario file

```yaml
libraries:
  base: [explore, search, pick_up, bring_home, go_to_site]
  max_skills: 8
  operators: [{type: forget, after: 3}, {type: summarize, p: 0.1}, {type: chain, p: 0.1}]
  selection: {type: tournament, k: 3}
  score: deliveries
  transfer: {triggers: [model, {type: periodic, every: 30}], accept: lru}
generations: {count: 20}
```

Operators, selection rules, scores, transfer triggers and acceptance rules are registry kinds, so plugins add their own ([extension points](../extensions/)). See the [skill evolution example](../../examples/skill-evolution/).
