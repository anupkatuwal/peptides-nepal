#!/usr/bin/env python3
"""LoRA fine-tune Qwen3-4B (4-bit) with Unsloth + TRL's SFTTrainer.

Fine-tunes ``unsloth/Qwen3-4B-unsloth-bnb-4bit`` on a small chat-format dataset
(``data/train.jsonl``) and evaluates each epoch on ``data/val.jsonl``. The
resulting LoRA adapter and tokenizer are saved to ``anabolics_friend_lora/``.

Designed to run locally on a single consumer GPU. The 4-bit base plus a small
rank-16 adapter keeps the memory footprint low; VRAM is the real constraint for
training (roughly 6-10 GB for this config), while the Q4_K_M GGUF produced by
export_gguf.py is what runs in ~12-20 GB system RAM in LM Studio.

Usage:
    python train_lora.py
    python train_lora.py --epochs 3 --lr 2e-4 --max-seq-length 2048
"""
from __future__ import annotations

import argparse
import os


def parse_args() -> argparse.Namespace:
    here = os.path.dirname(os.path.abspath(__file__))
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model-name", default="unsloth/Qwen3-4B-unsloth-bnb-4bit")
    p.add_argument("--train-file", default=os.path.join(here, "data", "train.jsonl"))
    p.add_argument("--val-file", default=os.path.join(here, "data", "val.jsonl"))
    p.add_argument("--output-dir", default=os.path.join(here, "anabolics_friend_lora"))
    p.add_argument("--max-seq-length", type=int, default=2048)
    p.add_argument("--epochs", type=float, default=2.0)
    p.add_argument("--lr", type=float, default=2e-4)
    p.add_argument("--batch-size", type=int, default=2)
    p.add_argument("--grad-accum", type=int, default=4)
    p.add_argument("--lora-r", type=int, default=16)
    p.add_argument("--lora-alpha", type=int, default=16)
    p.add_argument("--seed", type=int, default=3407)
    p.add_argument(
        "--logging-dir",
        default=None,
        help="Directory for training-run logs / checkpoints (default: <output-dir>/runs).",
    )
    return p.parse_args()


def main() -> None:
    args = parse_args()

    # Import Unsloth first so its optimizations patch transformers/TRL cleanly.
    from unsloth import FastLanguageModel
    from unsloth.chat_templates import get_chat_template, standardize_sharegpt
    from datasets import load_dataset
    from trl import SFTConfig, SFTTrainer

    if not os.path.exists(args.train_file):
        raise SystemExit(f"[train] Missing training file: {args.train_file}")
    if not os.path.exists(args.val_file):
        raise SystemExit(f"[train] Missing validation file: {args.val_file}")

    # ------------------------------------------------------------------ #
    # 1. Load the 4-bit base model + tokenizer
    # ------------------------------------------------------------------ #
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.model_name,
        max_seq_length=args.max_seq_length,
        load_in_4bit=True,
        dtype=None,  # auto-detect (bf16 on Ampere+, else fp16)
    )

    # ------------------------------------------------------------------ #
    # 2. Attach LoRA adapters (all linear projections)
    # ------------------------------------------------------------------ #
    model = FastLanguageModel.get_peft_model(
        model,
        r=args.lora_r,
        lora_alpha=args.lora_alpha,
        lora_dropout=0,
        bias="none",
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj",
        ],
        use_gradient_checkpointing="unsloth",
        random_state=args.seed,
    )

    # Qwen3 chat template so the ShareGPT->text formatting matches inference.
    tokenizer = get_chat_template(tokenizer, chat_template="qwen-3")

    # ------------------------------------------------------------------ #
    # 3. Load + format the datasets
    # ------------------------------------------------------------------ #
    def formatting(examples: dict) -> dict:
        convos = examples["messages"]
        texts = [
            tokenizer.apply_chat_template(
                convo, tokenize=False, add_generation_prompt=False
            )
            for convo in convos
        ]
        return {"text": texts}

    train_ds = load_dataset("json", data_files=args.train_file, split="train")
    val_ds = load_dataset("json", data_files=args.val_file, split="train")

    # standardize_sharegpt normalizes common chat key variants into "messages".
    train_ds = standardize_sharegpt(train_ds)
    val_ds = standardize_sharegpt(val_ds)

    train_ds = train_ds.map(formatting, batched=True)
    val_ds = val_ds.map(formatting, batched=True)

    # ------------------------------------------------------------------ #
    # 4. Configure + run SFT
    # ------------------------------------------------------------------ #
    logging_dir = args.logging_dir or os.path.join(args.output_dir, "runs")

    sft_config = SFTConfig(
        dataset_text_field="text",
        max_seq_length=args.max_seq_length,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        gradient_accumulation_steps=args.grad_accum,
        warmup_ratio=0.05,
        num_train_epochs=args.epochs,
        learning_rate=args.lr,
        fp16=True,
        logging_steps=1,
        optim="adamw_8bit",
        weight_decay=0.01,
        lr_scheduler_type="linear",
        seed=args.seed,
        output_dir=logging_dir,
        eval_strategy="epoch",
        save_strategy="epoch",
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        tokenizer=tokenizer,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        args=sft_config,
    )

    print(
        f"[train] Starting: {len(train_ds)} train / {len(val_ds)} val examples, "
        f"{args.epochs} epoch(s), lr={args.lr}"
    )
    trainer.train()

    # ------------------------------------------------------------------ #
    # 5. Save the adapter + tokenizer
    # ------------------------------------------------------------------ #
    os.makedirs(args.output_dir, exist_ok=True)
    model.save_pretrained(args.output_dir)
    tokenizer.save_pretrained(args.output_dir)
    print(f"[train] Saved LoRA adapter + tokenizer to {args.output_dir}")


if __name__ == "__main__":
    main()
