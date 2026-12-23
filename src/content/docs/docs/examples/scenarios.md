---
title: Scenarios
description: A whole experiment in one file, with validation, sweeps and summaries, and the full schema reference.
---

A scenario file describes an experiment: the world, the environment (scene, obstacles, resources, fields), objects and regions, world extensions, the agent groups (count, body, placement, initial skill, sensors, controller), skills and playbooks, cognition (backends, latency, channel, wake events), ecology and evolution, per-agent skill libraries and generations, the metrics to log, recording, checkpoints, failures, duration and outputs. Everything that has a registry name is referred to by that name, so a third-party plugin listed under `plugins` works without code changes. Files are YAML (`pip install 'murmind[yaml]'`) or JSON.

```yaml
name: flocking
seed: 0
vars: {n: 10000, density: 0.25, half: "${0.5 * sqrt(n / density)}"}
world: {half_size: "${half}"}
agents:
  - name: flock
    count: ${n}
    body: {radius: 0.15, k_nearest: 7, sense_radius: 3.0}
    placement: {shape: uniform, extent: 0.9}
    skill: {name: flock, params: [1.0, 0.05, 0.05, 0.4, 0.5, 0.05, 2.0]}
duration: 120
metrics: {every: 5.0, log: [order, groups]}
record: {fps: 25}
```

## Run

```bash
murmind validate examples/scenarios/flocking.yaml                       # or python -m murmind ...
murmind run examples/scenarios/flocking.yaml --set vars.n=2000 --out runs/flocking
murmind sweep examples/scenarios/evolution_field.yaml --grid vars.length=3,10,30 --seeds 3 --out field.jsonl
murmind summary field.jsonl                                             # mean and 95% interval per grid point
murmind list                                                            # skills, sensors, fields, backends, scenes, metrics, plugins
murmind schema                                                          # the reference below
murmind run examples/scenarios/flocking.yaml --set 'checkpoint={"every":60}' --out runs/f   # checkpoints/t60.mckpt, ...
murmind run examples/scenarios/flocking.yaml --resume runs/f/checkpoints/t60.mckpt --out runs/f2
murmind viz replay runs/flocking/run.mrec                               # also: export, bench, dataset, serve, loadtest
```

`--set` and `--grid` take dotted keys into the file: `vars.n`, `environment.resources.length`, `agents.0.count` or `agents.flock.count`. Values are read as JSON when they parse. Sweeps go through `murmind.bench` (same result rows, resumable: finished runs are skipped on restart). `run --out dir` writes `metrics.jsonl`, `result.json`, `scenario.json` and, as configured, `run.mrec`, `decisions.jsonl`, `births.jsonl`, `state.npz`, checkpoints, and with generations `generations.jsonl`, the skill tree and `summary.json`. `murmind viz`, `export`, `bench`, `dataset`, `serve` and `loadtest` pass their arguments on to `python -m murmind.<module>`.

![Flocking scenario](../../../../assets/figures/scenarios.png)

*`murmind run flocking.yaml --set vars.n=2000` at 40 s, drawn from its `run.mrec` with `python -m murmind.viz render run.mrec --color cluster --trails 100`. Each color is a group moving together. Local order passes 0.9 within 5 s.*

From Python:

```python
from murmind import scenario
sc = scenario.load("examples/scenarios/flocking.yaml", overrides={"vars.n": 2000})
run = sc.build()        # world, sensors, controllers, recorder ... (run.world, run.groups, run.sensors, run.cognition)
result = sc.run(out="runs/flocking")
```

## Rules

- Unknown keys and names are errors, with a suggestion (`unknown key 'durtion'; did you mean 'duration'?`). Options of plugins are checked against their signatures.
- `"${expr}"` is an arithmetic expression over `vars`, `seed`, `pi`, `sqrt`, `min`, `max`, `radians`, ... It may build lists with comprehensions, slices, `range`, `len` and `sum`, e.g. a row of racks: `"${[[x - 0.6, 5.0, x + 0.6, 30.0] for x in rack_x]}"`.
- Plugins with options: `name` or `{type: name, option: value}`. An option `{call: "module:attr", ...}` is replaced by the result of that call (it gets the scenario's `rng` if it takes one), `{ref: "module:attr"}` by the object, and `<option>_file: path` reads a text file (e.g. a system prompt).
- Random draws use one generator, `default_rng(seed)`, in a fixed order per group: `fraction` subsets, random initial parameters, placement, `count` subsets, then the group's `draws`. Then each object set: its placement, then its subsets. Scene and resource generators get `seed`.
- Per-agent values: a group's `draws` are random values per agent (`uniform`, `normal`, `integers`, `choice`), and a body value, `type_id` or skill parameter (list form) given as `{each: expr}` is computed per agent from them, `index`, `count`, the body values and `vars`, elementwise (`where`, `min`, `max`, `sqrt`, ...). `flocking_hetero.yaml` draws a type and a size, mass and speed jitter for every agent.
- Subsets pick agents of a group (`count` at random or the parent's `first`, or each with probability `fraction`) and override its type, body, skill, sensors, controller or memory.
- Objects (`objects`) are sets of discs or boxes with their own mass, friction, type and placement; `run.objects[name]` holds their indices. An object set's `subsets` pick `count` objects or a `fraction` of them (a random permutation, from the scenario's generator or from `default_rng(seed)`) and give them another size, mass, friction, damping, angle or type, e.g. heavy seeds. Regions (`regions`) are named discs or boxes; a region with `deliver` counts (or removes) the objects that come in. Placements are the built-in shapes or a registered placement: `sunflower` (packed in a disc), `distribution` (Hecker and Moses' `random`, `clustered`, `power_law`), `scatter` (a Thomas process with one clustering knob), `random_field`, `piles`.
- `environment.obstacles` are named boxes that may start switched off. `environment.navigation` computes shortest-path fields to its goals (a goal is a point or a list of points); with `maps`, one set of fields per map, each map with the obstacles it lists, so an agent can switch between what it believes about the environment: field `k * len(goals) + g` leads to goal `g` on map `k`. The placement `free_cells` puts agents in free grid cells away from every box.
- `schedule` lists timed actions: `obstacle` (switch on or off), `skill` (a skill for agents), `kill` (a share of agents), `spawn` (free slots of a group come to life, placed by a placement), `field` (set, scale or add to a world field), `objects` (add a set, or remove one), `region` (add one, change one, or empty it), `controller` (another controller for agents) and `call` (any function of the run). An action applies at the first step boundary at or after its time, before the hooks. Actions are a plugin kind (`action`).
- `populations` runs several variants of the scenario side by side in one process: each member has a `name` and dotted overrides (`set`, as `--set`), its own world and output subfolder, and all share the backends (one instance per backend configuration), so the model servers serve every population at once. The population furthest behind in simulated time steps next. `paired: true` (the default) gives every population the same seeds, and so the same layouts, in every episode; with `generations`, every generation runs all populations, each with its own libraries. Final numbers are `<population>/<metric>`; decision logs carry the population's name.
- Each agent is controlled on its own. A group or subset names its controller: `model` (a backend, a formatter, a parser, a model of that backend), `rule`, or a registered controller with its options. Subsets with different controllers or models give per-agent model assignment.
- Backends take `latency` for fast mode: `fixed:2`, `tokens:0.3,0.02`, `recorded:<decision log>[,scale]` or a registered latency model; the simulation then waits for each answer, which lands after the declared latency.
- `cognition.events` adds wake sources (`regions`: entered, left, delivered; `object_seen`; registered ones); `cognition.offer` picks the skills offered per decision. Playbooks come inline (`skills.playbooks`) or from Agent Skills folders (`skills.folders`).
- `libraries` gives every agent its own skill library, offered after the base skills. With a `lifecycle`, offspring inherit their parent's library at birth. With `generations`, the episode runs again and again: each agent slot gets a parent by `selection` on `score`, inherits its library, and the `operators` vary it.
- `checkpoint` saves the world after the measurements at the given times; `murmind run --resume` continues from one, with the same results as the uninterrupted run. Hooks are saved if they have `state_dict` and `load_state_dict`.
- Every kind can be extended from a plugin (`murmind list` shows them): register under the kind and refer to the name, with options, in the file. A registered factory gets the `run` if it takes it.
- What is not configuration goes into a hook: a Python object with optional `every` and `on_step(run)`, `sample(run)`, `result(run)`, `close(run)`.

## The examples as scenarios

| File | Script | Same result |
|---|---|---|
| `flocking.yaml` | `flocking/flocking.py` (without `--hetero`) | recording bitwise identical, same metrics |
| `informed_flock.yaml` | `informed_flock/informed_flock.py --backend mock` | recording and decision log bitwise identical |
| `evolution_field.yaml` | `evolution/evolution.py --env field` | recording (with energy and traits) and birth log bitwise identical |
| `sensors.yaml` + `sensors_hook.py` | `sensors/sensors.py` | sensor snapshot bitwise identical; the radio kernel and readouts are the hook |
| `foraging.yaml` | `foraging/foraging.py` | final positions, velocities, objects, holders, delivery log and final numbers bitwise identical; the rule controllers of `rules.py` are the hook |
| `skill_evolution.yaml` + `skill_evolution_plugin.py` | `skill_evolution/skill_evolution.py` (mock model) | `generations.jsonl` and `skills.jsonl` identical; the prompt and the pick-up notes are the plugin |
| `flocking_hetero.yaml` | `flocking/flocking.py --hetero` | recording bitwise identical, same metrics |
| `foraging.yaml --set vars.heavy_fraction=0.2` | `foraging/foraging.py --set heavy_fraction=0.2` | heavy seeds, object properties and final state bitwise identical |
| `warehouse.yaml` + `warehouse/warehouse_hook.py` | `warehouse/warehouse.py` | final positions, velocities and skill parameters bitwise identical, same report rows; the task logic and the spread of the news are the hook |

The foraging benchmark measures one physics tick after each multiple of the measurement interval, scenarios on the multiples, so the time-averaged carrying share differs between the two; the runs themselves are the same.

An evolving arm and a control arm of `skill_evolution.yaml` on the same model servers, with the same seed layouts in every generation:

```bash
murmind run examples/scenarios/skill_evolution.yaml --out runs/arms \
  --set 'populations=[{"name": "evolving"}, {"name": "control", "set": {"libraries.operators": []}}]'
```

Not in a file: the informed example's recorded `role` field and the remote backend's pacing to wall time.

## Schema reference

Generated by `murmind schema`.

#### top level

| key | type | default | |
|---|---|---|---|
| `world` | dict | required | WorldConfig fields except seed and ecology: half_size (required), physics_hz, skill_hz, neighbor_capacity, k_contact, c_contact, k_drive, ground_damping, device, cuda_graph |
| `agents` | list[Group] | required | agent groups, in id order |
| `duration` | float | required | simulated seconds |
| `name` | str | "scenario" |  |
| `description` | str | "" |  |
| `seed` | int | 0 |  |
| `vars` | dict | {} | named values for ${expressions} |
| `plugins` | list | [] | modules (or .py files) to import first; they register their plugins |
| `environment` | Environment | {} |  |
| `fields` | dict[str, FieldSpec] | {} | extra fields over the arena, name -> field |
| `objects` | list[ObjectSet] | [] | objects agents push, grasp and carry (murmind.objects), in index order |
| `object_config` | dict or None | null | objects.ObjectConfig fields (capacity defaults to the objects declared) |
| `regions` | RegionsSpec or None | null | named areas with membership events and object delivery (murmind.regions); a list is the areas |
| `extensions` | list | [] | world extensions (kind extension), installed in order; each gets run if it takes it |
| `skills` | Skills | {} | learned skills, presets, composites and libraries to register |
| `sensors` | list | [] | sensors; components with extra keys agents (names) or types (type ids) |
| `backends` | dict[str, Component] | {} | named model backends shared by controllers |
| `cognition` | Cognition or None | null | event-driven controllers (created when some agents have a controller) |
| `ecology` | dict or None | null | ecology.EcologyConfig fields (energy); {} for the defaults |
| `lifecycle` | Lifecycle or None | null |  |
| `libraries` | Libraries or None | null | per-agent skill libraries (murmind.skilllearn.SkillLibraries), offered to the model controllers; inherited at births with a lifecycle |
| `generations` | Generations or None | null | repeat the episode; libraries evolve between episodes |
| `checkpoint` | Checkpoint or None | null | save the world at measurement times (murmind.checkpoint); `murmind run --resume` continues from one |
| `metrics` | Metrics | {} |  |
| `record` | Record or None | null |  |
| `failures` | list[Failure] | [] |  |
| `models` | list[ModelSwitch] | [] | which agents use which model of their backend, from the start and at given times (in order; a later entry wins) |
| `schedule` | list[Action] | [] | timed actions, in time order (entries at the same time in file order) |
| `populations` | Populations or None | null | several populations of this scenario run side by side in one process, sharing the backends; a list is the members |
| `hooks` | list | [] | 'module', 'module:factory' or {call: ..., options}; see the module docstring |
| `outputs` | Outputs | {} |  |

#### environment

| key | type | default | |
|---|---|---|---|
| `scene` | Component or None | null | scene generator (kind scene: open_arena, pillars, wall_with_gaps, ...); gets half_size and seed |
| `boxes` | list | [] | extra obstacles [[x0, y0, x1, y1], ...] |
| `resources` | Component or None | null | resource field for the ecology (kind field: uniform_resources, random_resources, patchy_resources; short: uniform, random, patchy) |
| `obstacles` | list[Obstacle] | [] | named boxes after `boxes`, which may start switched off and be switched by the schedule (action obstacle) |
| `navigation` | dict or None | null | shortest-path fields to goals: {goals: [[x, y] or [[x, y], ...], ...], cell, clearance, maps}; maps: lists of obstacle names, one map each (scene boxes and boxes are on every map); field k * len(goals) + g leads to goal g on map k; default one map with every box |

#### environment.obstacles[]

| key | type | default | |
|---|---|---|---|
| `box` | list | required | [x0, y0, x1, y1] |
| `name` | str or None | null | default obstacle<k> |
| `active` | bool | true | false: switched off at the start |

#### fields.<name>

| key | type | default | |
|---|---|---|---|
| `type` | str | required | field generator (kind field); returns values (h, w) or a ResourceField |
| `cell` | float | 1.0 | cell size [m] when the generator returns plain values |
| `update_hz` | float or None | null | how often a time-varying field is updated (default the generator's) |
| `writable` | bool | false | agents may change it (field_add) |
| `description` | str | "" |  |
| `options` | dict | {} | generator options (any other key) |

#### agents[]

| key | type | default | |
|---|---|---|---|
| `count` | int | required | agent slots |
| `name` | str or None | null | default group<k> |
| `alive` | int or None | null | alive at the start (the rest are free slots, e.g. for offspring); default all |
| `type_id` | int or dict or None | null | default: the group's index; or {each: expr} |
| `body` | Body | {} | values or {each: expr} |
| `placement` | Placement | {} |  |
| `draws` | dict | {} | per-agent random values, name -> {uniform: [lo, hi]} | {normal: [mean, sd]} | {integers: [lo, hi]} | {choice: [values], p: [weights]}, drawn in order after the placement and the count subsets; {each: expr} values (body, type_id, skill params) use them |
| `skill` | str or SkillRef | "stop" | initial skill |
| `sensors` | list | [] | sensors (names or components) on these agents |
| `controller` | Controller or None | null | none: the agents just run their skill |
| `memory` | dict or None | null |  |
| `subsets` | list[Subset] | [] |  |

#### agents[].body

| key | type | default | |
|---|---|---|---|
| `radius` | float or dict | 0.15 |  |
| `mass` | float or dict | 1.0 |  |
| `sense_radius` | float or dict | 3.0 |  |
| `turn_rate` | float or dict | 3.0 | max heading change [rad/s] |
| `k_nearest` | int or dict | 7 |  |

#### agents[].placement

| key | type | default | |
|---|---|---|---|
| `shape` | str | "uniform" | uniform | disc | free | points | a registered placement (kind placement: sunflower, distribution, scatter, random_field, piles) |
| `extent` | float | 1.0 | uniform: square of this fraction of half_size |
| `box` | list or None | null | uniform / free: [x0, y0, x1, y1] instead |
| `center` | list | [0.0, 0.0] | disc / free: center [x, y] |
| `radius` | float or None | null | disc / free: radius |
| `clearance` | float | 0.3 | free: distance kept from obstacles and walls |
| `points` | list or str or None | null | points: [[x, y], ...] or a .npy file |
| `options` | dict | {} | registered placement: its options (any other key); it gets n, half_size, seed and rng unless given |

#### skill (mapping form)

| key | type | default | |
|---|---|---|---|
| `name` | str | required | registered skill, preset (or model-facing tool name) |
| `params` | list or dict or str or None | null | list (positional, rest 0), dict by name (rest default), 'genome' (random from the lifecycle genome) or {sample: file.npz, key} |

#### agents[].subsets[]

| key | type | default | |
|---|---|---|---|
| `name` | str | required | name, usable in sensors.agents, failures.agents and hooks (run.groups) |
| `count` | int or None | null | this many agents of the parent |
| `fraction` | float or None | null | each agent of the group with this probability (groups only) |
| `select` | str | "random" | count: random (rng.choice) | first (the parent's first ones, in its order) |
| `type_id` | int or dict or None | null | a type or {each: expr} |
| `body` | dict | {} | body overrides |
| `skill` | str or SkillRef or None | null |  |
| `sensors` | list | [] | sensors on these agents |
| `controller` | Controller or None | null |  |
| `memory` | dict or None | null | initial memory of model-controlled agents |
| `subsets` | list[Subset] | [] | nested subsets |

#### controller

| key | type | default | |
|---|---|---|---|
| `type` | str | "model" | model | rule | a registered controller (kind controller; its options are the other keys, and it gets run if it takes it) |
| `backend` | str or Component or None | null | model: name in `backends` or a backend {type: mock|openai|function, ...} |
| `formatter` | Component or None | null | model: observation formatter (kind formatter: json, text, chat); default json; chat takes images: <sensor name> (e.g. an image_camera) |
| `parser` | Component or None | null | model: decision parser (kind parser: json, tool_calls); default plain JSON |
| `max_tokens` | int | 128 |  |
| `model` | str or None | null | model: which model of the backend |
| `name` | str or None | null | label in decision records |
| `version` | str or None | null |  |
| `call` | str or None | null | rule: 'module:fn', fn(agent_id, event, obs) -> Decision |
| `skill` | str or None | null | rule: always answer with this skill call |
| `options` | dict | {} | registered controller: its options (any other key) |

#### objects[]

| key | type | default | |
|---|---|---|---|
| `count` | int | required | objects in this set |
| `name` | str or None | null | default objects<k>; run.objects[name] holds their indices |
| `shape` | str | "disc" | disc | box | a registered object shape (kind object_shape) |
| `shape_args` | dict | {} | options of a registered object shape |
| `radius` | float or list | 0.2 | disc radius [m] (one value or one per object) |
| `size` | list or None | null | box half extents [hx, hy] (or one pair per object) |
| `mass` | float or list | 1.0 | [kg] |
| `friction` | float or list | 0.5 | Coulomb coefficient against the ground |
| `damping` | float or list | 1.0 | viscous [1/s] |
| `angle` | float or list | 0.0 | [rad] |
| `fixed` | bool | false | fixed objects do not move |
| `type_id` | int or list | 0 | object type (regions and sensors can tell types apart) |
| `placement` | Placement | {} | as for agents; drawn after the agents' placements |
| `subsets` | list[ObjectSubset] | [] | objects of this set with other properties (e.g. heavy ones), picked after its placement, in order |

#### objects[].subsets[]

| key | type | default | |
|---|---|---|---|
| `name` | str | required | run.objects[name] holds their indices |
| `count` | int or None | null | this many objects of the set |
| `fraction` | float or None | null | round(fraction * count) objects of the set |
| `select` | str | "random" | random (the first of a random permutation) | first |
| `seed` | int or None | null | draw from default_rng(seed) instead of the scenario's generator |
| `radius` | float or None | null |  |
| `size` | list or None | null |  |
| `mass` | float or None | null |  |
| `friction` | float or None | null |  |
| `damping` | float or None | null |  |
| `angle` | float or None | null |  |
| `type_id` | int or None | null |  |

#### regions

| key | type | default | |
|---|---|---|---|
| `areas` | list[RegionArea] | [] | the regions (a list given for `regions` is this list) |
| `credit_window` | float | 2.0 | a delivery is credited to the agents that held the object this recently [s] |
| `log_capacity` | int | 65536 | deliveries logged on the device between reads |

#### regions.areas[]

| key | type | default | |
|---|---|---|---|
| `name` | str | required | unique |
| `center` | list | [0.0, 0.0] | disc center [x, y] |
| `radius` | float | 1.0 | disc radius [m] |
| `box` | list or None | null | [x0, y0, x1, y1]: a box instead of a disc |
| `polygon` | list or None | null | [[x, y], ...], or a list of such rings (even-odd rule: inner rings are holes) |
| `shape` | str or None | null | a registered region shape (kind region_shape), with its options in args |
| `args` | dict | {} | options of a registered region shape |
| `deliver` | str or None | null | null | count (count objects that enter) | remove (count and remove them) |
| `released` | bool | false | deliver only objects nobody holds |
| `types` | list or None | null | object types delivered (default all) |

#### skills

| key | type | default | |
|---|---|---|---|
| `learned` | list | [] | murmind.learned.learned_skill arguments: {name, policy (a policy file), params, description, scale, termination, executor}; registered first, so presets may use them |
| `presets` | list | [] | skillkit.preset arguments: {name, base, values, description, expose} |
| `composites` | list | [] | skillkit.composite arguments: {name, steps, params, description}; a step may name a composite listed before it |
| `library` | list | [] | skill library files (JSON lines, skillkit.save_library) |
| `playbooks` | list | [] | skillkit.playbook arguments: {name, description, instructions, uses} |
| `folders` | list | [] | Agent Skills folders (SKILL.md): a folder of skill folders, one skill folder or a SKILL.md |

#### cognition

| key | type | default | |
|---|---|---|---|
| `mode` | str | "async" |  |
| `check_hz` | float | 10.0 |  |
| `heartbeat` | float | 10.0 |  |
| `heartbeat_max` | float or None | null |  |
| `heartbeat_growth` | float | 2.0 |  |
| `cooldown` | float | 1.0 |  |
| `neighbor_change` | int | 3 |  |
| `max_retries` | int | 2 |  |
| `max_neighbors_in_obs` | int | 8 |  |
| `log` | bool or str or dict | false | decision log: true (decisions.jsonl in the output dir), a path, or {path, observations, outcomes, meta, images: count | inline | files} (records.DecisionLog) |
| `channel` | dict or None | null | message channel: comm.ChannelConfig fields (range, delay, drop, max_tokens), or {type: <kind channel>, ...}; it gets n_agents and seed |
| `max_speed` | float | 1.0 |  |
| `skill_defaults` | dict | {} | skill -> parameters used when a model omits them |
| `observe_sensors` | list | [] | sensors whose readings go into observations |
| `events` | list | [] | wake sources (kind event: regions, object_seen, ...), in order; each gets run; `kind`: the event kind they raise (default sensed) |
| `event_kinds` | list | [] | event kinds to define: names, or {name, priority, description} (murmind.agents.event_kind) |
| `offer` | dict or None | null | skills offered per decision: {call: ...} or {ref: ...}, fn(agent, obs, event) -> names; default every tool, or the agent's library (libraries) |
| `playbooks` | str | "full" | offered playbooks: full (their text) | progressive (read_skill on request) |
| `playbook_keep` | float | 0.0 | progressive: seconds a read playbook stays in observations |

#### lifecycle

| key | type | default | |
|---|---|---|---|
| `genome` | str or dict | "forage" | 'forage', 'declared' (the skill's declared parameters and bounds), {sigma_scale, fixed, bounds} (the same with options) or {call: 'module:fn', ...} returning an evolution.Genome |
| `genomes` | dict or None | null | one genome per skill for a population running several skills: {skill: genome as above} |
| `ready` | str or dict or None | null | reproduction rule (default energy >= reproduce_at): {attribute, at_least}, 'module:fn' or {call: ...} / {ref: ...}: fn(world) -> (N,) bool |
| `offspring_skill` | str or dict or None | null | the children's skill (default `skill`): 'inherit' (the parent's), 'module:fn' or {call: ...} / {ref: ...}: fn(world, parents, rng) -> skill per child |
| `skill` | str | "forage" |  |
| `reproduce_at` | float | 4.0 |  |
| `birth_radius` | float | 0.6 |  |
| `rate_hz` | float | 2.0 |  |
| `reproduce` | str or dict or None | null | {call: ...} or 'module:fn': (params, energy, rng) -> (child, e_child, e_parent) |
| `log` | bool or str | false | birth log: true (births.jsonl in the output dir) or a path |

#### libraries

| key | type | default | |
|---|---|---|---|
| `base` | list | required | tools and playbooks every agent is offered |
| `initial` | list | [] | learned skills every library starts with |
| `max_skills` | int | 8 | most learned skills per library |
| `memory` | int | 2 | generations of a lineage's own evidence the operators see |
| `operators` | list or None | null | variation operators (kind operator: forget, summarize, chain), applied in order; default [forget, summarize, chain] |
| `selection` | Component or None | null | generations: parent selection (kind selection: tournament, truncation); default tournament (k 3) |
| `score` | Component or None | null | generations: each agent's score (kind score: deliveries, attribute); default deliveries |
| `seed` | int or None | null | random draws of selection and operators (default the scenario seed) |
| `near` | float | 0.05 | proposals closer than this to a registered skill are duplicates |
| `bounds` | dict or None | null | parameter bounds for validating proposals |
| `max_name` | int | 64 |  |
| `prune` | bool | true | unregister skills no library holds |
| `log` | bool or str | true | one line per generation: true (generations.jsonl in the output dir), a path or false |
| `tree` | bool or str | true | every skill that enters the pool: true (skill_tree.jsonl), a path or false |
| `transfer` | Transfer or None | null | skills sent between neighbors over the channel (murmind.skilllearn.SkillTransfer); needs cognition.channel |

#### libraries.transfer

| key | type | default | |
|---|---|---|---|
| `enabled` | bool | true | false: no skill transfer (the section is kept) |
| `triggers` | list | ["model"] | who sends (kind transfer_trigger): model (a share_skill tool for model controllers), periodic {every, pick} |
| `accept` | Component or None | null | acceptance rule (kind transfer_accept): lru {evict}, higher_score {margin}, probability {p}; default lru |
| `max_tokens` | int | 512 | a skill whose message is longer is not sent |
| `per_decision` | int | 1 | skills one decision (or one trigger) sends per agent |
| `cooldown` | float | 0.0 | simulated seconds between two sends of an agent |
| `wake` | bool | false | an accepted skill wakes the receiver (a message event) |
| `score` | Component or None | null | each agent's own score, carried in its skill messages (kind score; for higher_score); default libraries.score, else deliveries |
| `seed` | int or None | null | random draws of triggers and acceptance (default the episode seed) |

#### generations

| key | type | default | |
|---|---|---|---|
| `count` | int | required | episodes; libraries are selected, inherited and varied between them |
| `seed` | str or int | "seed * 100000 + generation" | episode seed, an expression over seed, generation and vars |
| `keep` | bool | false | write each episode's outputs (record, decision log) to g<k>/ in the output dir |

#### metrics

| key | type | default | |
|---|---|---|---|
| `every` | float | 1.0 | simulated seconds between measurements |
| `log` | list | ["order"] | metrics (kind metric: order, groups, lifecycle, food, cognition, goal, ...) |
| `summary` | dict | {} | final numbers: name -> last | mean | tail_mean | max | min | {metric, reduce} | {metric, time_to: x}; default: last of every metric |

#### record

| key | type | default | |
|---|---|---|---|
| `fps` | float | 25.0 |  |
| `fields` | list or None | null | recorded fields (default: recording.DEFAULT_FIELDS and recorded attributes) |
| `sensors` | list | [] | sensors whose outputs are recorded |
| `path` | str | "run.mrec" | relative to the output dir |
| `maps` | list | [] | world fields snapshotted (float16) with the frames |
| `map_every` | int | 1 | a map snapshot every this many frames |

#### failures[]

| key | type | default | |
|---|---|---|---|
| `at` | float | required | simulated time [s] |
| `fraction` | float | required | share of the agents that fail |
| `agents` | list or None | null | group or subset names (default all) |
| `action` | str | "stop" | stop (skill STOP) | kill |

#### models[]

| key | type | default | |
|---|---|---|---|
| `agents` | list or None | null | group or subset names (default every agent with a model controller) |
| `model` | str or None | null | a model of the agents' backend (e.g. a LoRA adapter, backends.<name>.adapters); null: the model the controller was declared with |
| `version` | str or None | null | label in decision records |
| `at` | float | 0.0 | simulated time [s]; 0: from the start |
| `pending` | str | "drop" | answers in flight at the switch: drop (asked again) | land |
| `wake` | bool | false | wake the switched agents at once |

#### schedule[]

| key | type | default | |
|---|---|---|---|
| `at` | float | required | simulated time [s]; applied at the first step boundary at or after it, before the hooks |
| `do` | str | required | action (kind action): obstacle, skill, kill, spawn, field, objects, region, controller, call |
| `options` | dict | {} | the action's options (any other key) |

#### populations

| key | type | default | |
|---|---|---|---|
| `members` | list[Population] | [] | the populations (a list given for `populations` is this list) |
| `paired` | bool | true | the same seed (and so the same layouts) for every population in every episode; false: population k runs with seed + k |

#### populations.members[]

| key | type | default | |
|---|---|---|---|
| `name` | str | required | output subfolder and prefix of its final numbers |
| `set` | dict | {} | dotted overrides of the scenario for this population (as --set) |

#### checkpoint

| key | type | default | |
|---|---|---|---|
| `every` | float or None | null | save every this many simulated seconds (a multiple of metrics.every) |
| `at` | list | [] | save at these simulated times (multiples of metrics.every) |
| `path` | str | "checkpoints/t{t}.mckpt" | relative to the output dir; {t} is the time in seconds |
| `in_flight` | str | "error" | model requests in flight at a real backend: error | drop (murmind.checkpoint) |

#### outputs

| key | type | default | |
|---|---|---|---|
| `dir` | str or None | null | output directory (the CLI's --out) |
| `metrics` | str | "metrics.jsonl" |  |
| `result` | str | "result.json" |  |
| `state` | bool | false | save the final agent state (state.npz) |
| `skills` | bool | false | save the skill library (skills.jsonl) |
