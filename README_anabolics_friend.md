# Anabolics_friend — local Qwen3-4B fine-tuning & planner toolkit

A small, self-contained toolchain to fine-tune a **Qwen3-4B** model with LoRA
(via [Unsloth](https://github.com/unslothai/unsloth) + TRL), compare it against
the base model, export a **Q4_K_M GGUF** for [LM Studio](https://lmstudio.ai),
and plan/organize dose schedules with a standalone CLI.

> The repository's main `README.md` documents the Peptides Nepal website. These
> fine-tuning files live alongside it; this file documents only the
> `Anabolics_friend` toolkit.

## What it's for

The model is tuned toward a **clear, neutral, educational** Q&A style about
compounds, esters, half-lives, and related pharmacology — factual explanation
and evidence-quality framing, not personalized medical instructions. The
`planner.py` tool does arithmetic only (it turns numbers you supply into a
schedule); it does not recommend compounds or doses.

## Hardware

- **Training**: a CUDA GPU (QLoRA 4-bit keeps this ~6–10 GB VRAM for a 4B model).
  bitsandbytes requires Linux/CUDA or WSL2.
- **Inference in LM Studio**: the exported Q4_K_M GGUF runs in roughly
  **12–20+ GB system RAM** — no GPU required.
- `planner.py` runs anywhere Python 3.9+ is installed (standard library only).

## Files

| Path | Purpose |
| --- | --- |
| `data/train.jsonl` | 5 seed training examples (chat format) |
| `data/val.jsonl` | 2 held-out validation examples |
| `data/split_data.py` | Shuffle `data/raw.jsonl` (fixed seed) → 90/10 train/val |
| `data/sample_stack.json` | Example config for `planner.py` |
| `train_lora.py` | LoRA fine-tune → `anabolics_friend_lora/` |
| `eval_compare.py` | Base vs. tuned side-by-side → `outputs/eval_report.md` |
| `export_gguf.py` | Merge + quantize → `anabolics_friend_gguf/` (Q4_K_M) |
| `planner.py` | CLI cycle/stack/dose planner (JSON + Markdown output) |
| `requirements.txt` | Python dependencies |

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

(`planner.py` needs none of this — skip straight to the planner section if that's
all you want.)

## 1. Prepare data

The repo ships with 5 train + 2 val seed examples so the pipeline runs
immediately. To build a real dataset, create `data/raw.jsonl` with **200–500**
examples in the same chat format:

```json
{"messages":[{"role":"user","content":"..."},{"role":"assistant","content":"..."}]}
```

Then split it (shuffled with a fixed seed, 90% train / 10% val):

```bash
python data/split_data.py
# or customize:
python data/split_data.py --input data/raw.jsonl --val-ratio 0.1 --seed 42
```

## 2. Train the LoRA adapter

```bash
python train_lora.py
# common overrides:
python train_lora.py --epochs 3 --lr 2e-4 --batch-size 2 --grad-accum 4
```

Defaults: `unsloth/Qwen3-4B-unsloth-bnb-4bit`, `max_seq_length=2048`,
4-bit load, LoRA `r=16` / `alpha=16` / `dropout=0` on all linear modules
(`q,k,v,o,gate,up,down_proj`), 2 epochs, `lr=2e-4`, batch 2 × grad-accum 4,
`optim=adamw_8bit`, `fp16=True`, per-epoch eval on `data/val.jsonl`.
Adapter + tokenizer are saved to `anabolics_friend_lora/`.

## 3. Compare base vs. fine-tuned

```bash
python eval_compare.py
# e.g. longer answers:
python eval_compare.py --max-new-tokens 512 --temperature 0.7
```

Runs every `data/val.jsonl` prompt through both models, prints them side by
side, and writes `outputs/eval_report.md`.

## 4. Export to GGUF for LM Studio

```bash
python export_gguf.py
```

Writes a `q4_k_m` GGUF into `anabolics_friend_gguf/`. (First run builds
llama.cpp's quantizer, so a C/C++ toolchain — `cmake`, `make`, `gcc`/`clang` —
must be installed.)

### Load in LM Studio

1. Copy the `.gguf` file from `anabolics_friend_gguf/` into LM Studio's models
   folder, e.g.
   `~/.lmstudio/models/Anabolics_friend/anabolics_friend.Q4_K_M.gguf`
   (one model per subfolder).
2. In LM Studio, open **My Models** → it appears as `Anabolics_friend`. Or use
   **Search → Import** and point it at the file.
3. Load it, pick the **Qwen3 / ChatML** prompt template if not auto-detected,
   and chat.

## 5. Planner (standalone, no ML deps)

```bash
# Markdown weekly schedule (default):
python planner.py --config data/sample_stack.json

# JSON output:
python planner.py --config data/sample_stack.json --format json

# write to a file:
python planner.py --config data/sample_stack.json -f markdown -o outputs/schedule.md
```

Config lists compounds with `name`, `weekly_dose_mg`, `injections_per_week`,
`start_week`, `end_week`, and optional `concentration_mg_per_ml`. The planner
computes **mg per administration** and, when a concentration is given,
**mL per administration**, plus per-compound totals and a week-by-week table.

## Scope note

The seed data and model style aim at factual, educational pharmacology. The
planner performs arithmetic on user-supplied numbers only. None of this is
medical advice or an individualized protocol; lab monitoring and qualified
clinical oversight are the appropriate way to act on any real plan.
