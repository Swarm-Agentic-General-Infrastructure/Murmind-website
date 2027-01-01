---
title: Installation
description: Install Murmind from PyPI or from source, with the optional extras you need.
---

## Requirements

- Python 3.10 or newer.
- An NVIDIA GPU with CUDA for full speed. Murmind is built on [NVIDIA Warp](https://github.com/NVIDIA/warp) and also runs on the CPU: `device="cpu"` in `WorldConfig`, `--set world.device=cpu` for scenario files, `--device cpu` for the example scripts.

The core depends only on `warp-lang` and `numpy`.

## Install

```bash
pip install murmind
pip install "murmind[yaml,viz]"    # with scenario files in YAML and videos
```

## Install from source

For the examples, the tests or changes to Murmind itself:

```bash
git clone https://github.com/Swarm-Agentic-General-Infrastructure/Murmind.git
cd Murmind
pip install -e ".[yaml,viz]"
```

## Optional extras

Install what you need, for example `pip install "murmind[yaml,viz]"` (or `pip install -e ".[yaml,viz]"` from source).

| Extra | Installs | For |
|---|---|---|
| `yaml` | `pyyaml` | Scenario files in YAML (JSON works without it) |
| `viz` | `pillow`, `scipy`, `rerun-sdk` | Top-down videos and Rerun replay (`murmind.viz`); ffmpeg for MP4 and GIF |
| `rerun` | `rerun-sdk` | Export of recordings to Rerun `.rrd` files |
| `usd` | `usd-core` | Export of recordings to OpenUSD |
| `rl` | `torch` | Zero-copy tensors in `murmind.rl` (numpy otherwise) |
| `test` | `pytest`, `pillow`, `pyyaml` | The test suite |

## Check the install

The package installs one command, `murmind`, which is the same as `python -m murmind`:

```bash
murmind list      # everything registered, by kind, and the plugins
murmind schema    # the scenario file reference
```

## Run the tests

```bash
pip install -e ".[test]"
pytest              # fast tests on the CPU
pytest -m slow      # checkpoint round trips and reproducibility of the examples
pytest -m gpu       # tests that need CUDA
```

Next: the [quickstart](../quickstart/).
