---
title: Skill learning
description: The swarm writes its own skills. Evidence, summarizers, validation, A/B tests, a library and retrieval by scene.
---

Different environments give rise to different skills. `murmind.skilllearn` turns experience from runs and training into new skills, checks them, tests them, keeps them in a library and offers each agent the ones that fit its scene. Every skill it produces is named, explainable and reusable.

Any callable can summarize. The summarizers in the package are defaults.

```python
from murmind.skilllearn import (PresetMiner, SequenceMiner, LLMSummarizer, SkillLibrary, SceneRetriever,
                                evaluate, from_genomes, from_log)

ev = from_log("decisions.jsonl")                       # DecisionLog: calls, outcomes, local situations, scene
ev = ev.merge(from_genomes("evolved.npz", scene={"food_change_s": 60}))   # traits that survived selection
lib = SkillLibrary()
for p in SequenceMiner()(ev) + PresetMiner()(ev) + LLMSummarizer(backend)(ev):
    lib.add(p)                                          # validated: ranges, registered skills only, local inputs, no duplicates
for r in evaluate([e.proposal for e in lib.with_status("candidate")], make_episode, scenes, seeds=[1, 2, 3], metric="share"):
    lib.add_eval(r)                                     # A/B: baseline skill set vs with the proposal, mean and 95% CI
lib.admit(name)                                         # registered: models can call it
cog = Cognition(world, controllers, offer=SceneRetriever(lib, scene={"food_change_s": 60}, k=2))
lib.save("skills.jsonl")                                # versions, provenance, scenes, evaluations, usage
```

## The loop

| Step | What it does |
|---|---|
| Evidence | Reads decision logs (every skill execution with arguments, duration, end status, local metric change and the local observation it came from) and saved trait sets. Each source carries a scene descriptor. |
| Summarize | `summarize(evidence) -> [SkillProposal]`. Built in: `PresetMiner` (clusters parameter sets that worked into presets), `SequenceMiner` (frequent successful call sequences into composite skills, with a composite call counted as one unit, so learned composites become steps of larger ones), `LLMSummarizer` (a prompt from the evidence, any model backend, a JSON answer, template replaceable; `mode="playbooks"` writes playbooks). |
| Validate | Format and parameter ranges, composites reference registered skills only, locality (only declared local inputs, no fixed neighbor), no duplicate or near-duplicate. |
| Evaluate | A/B on your episodes or a bench task, several seeds, your metric. The admission rule is replaceable: `BetterThanBaseline` (default), `UsedAtLeast(k, then=...)` (the candidate arm called the proposal at least k times), or any callable. |
| Library | Versions, provenance (sources, summarizer, model), scene, evaluations, usage, and retirement of unused or failing skills. A skill that an admitted composite still uses is kept. Saved in the `skillkit` library format, so `skillkit.load_library` registers admitted skills. |
| Retrieve | Per decision, each model agent is offered the base tools plus the top-k library skills for its scene. Schema, tools and validation follow that list. Off by default. |

## Proposal kinds

| Kind | What it is |
|---|---|
| `preset` | a registered skill with a named set of parameter values |
| `composite` | a sequence of registered skills, composites included |
| `playbook` | guidance in plain language on when and how to use the skills and messaging |
| `learned` | a trained policy run as a skill executor ([learned skills](../learned-skills/)) |

## Evaluation episodes

An A/B test runs the same episodes, scene and seeds twice, once with the baseline skill set and once with the proposal added. Episodes come from your factory

```python
make_episode(scene: dict, skills: list[str], seed: int, device: str) -> murmind.bench.Episode
```

or from a registered bench task with `murmind.skilllearn.evaluation.from_task`.

## Library entries

Statuses are `candidate` (validated, not yet evaluated), `admitted` (registered and offered to controllers), `rejected` and `retired`. A new proposal under a taken name becomes the next version of it. `export_skills` and `import_skills` write and read playbooks as Agent Skills folders with a `SKILL.md`.

## Generations

The loop runs again on the episodes of each generation, with the library of the one before. Each generation adds skills, replaces some with new versions, and retires the ones no longer used. Composites learned in one generation are the steps the next one chains into longer ones.

## One library per agent

The library above is shared by the swarm. With `SkillLibraries` every agent carries its own library, inherited by its offspring, varied by operators that summarize from the lineage's own evidence, and passed between neighbors over the local channel. Selection on the agents selects the libraries, inside one run and with no separate A/B test of each skill. See [skill libraries and transfer](../skill-libraries/).

See the [skill learning example](../../examples/skill-learning/).
