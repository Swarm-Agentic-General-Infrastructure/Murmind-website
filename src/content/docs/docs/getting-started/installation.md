---
title: Installation
description: Install Murmind from source, with the optional extras you need.
---

## Requirements

- Python 3.10 or newer.
- An NVIDIA GPU with CUDA for full speed. Murmind is built on [NVIDIA Warp](https://github.com/NVIDIA/warp), and several examples also run on the CPU with `--device cpu`.

The core depends only on `warp-lang` and `numpy`.

## Install from source

```bash
git clone https://github.com/Swarm-Agentic-General-Infrastructure/Murmind.git
cd Murmind
pip install -e .
```

## Optional extras

Install what you need, for example `pip install -e ".[yaml,viz]"`.

| Extra | Installs | For |
|---|---|---|
| `yaml` | `pyyaml` | Scenario files in YAML (JSON works without it) |
| `viz` | `pillow`, `scipy`, `rerun-sdk` | Top-down videos and Rerun replay (`murmind.viz`); ffmpeg for MP4 and GIF |
| `rerun` | `rerun-sdk` | Export of recordings to Rerun `.rrd` files |
| `usd` | `usd-core` | Export of recordings to OpenUSD |
| `rl` | `torch` | Zero-copy tensors in `murmind.rl` (numpy otherwise) |

## Check the install

The package installs one command, `murmind`, which is the same as `python -m murmind`:

```bash
murmind list      # registered skills, sensors, fields, backends, scenes, metrics, plugins
murmind schema    # the scenario file reference
```

Next: the [quickstart](../quickstart/).
