#!/usr/bin/env python3
"""Export the fine-tuned Anabolics_friend adapter to a Q4_K_M GGUF for LM Studio.

Loads the LoRA adapter in ``anabolics_friend_lora/`` with Unsloth, merges it with
the base weights, and writes a 4-bit (q4_k_m) GGUF into ``anabolics_friend_gguf/``.
That single GGUF file is what you import into LM Studio; Q4_K_M keeps a 4B model
comfortably within ~12-20 GB of system RAM.

Requirements:
    - A built llama.cpp quantizer. Unsloth will attempt to clone/build it on first
      run; a C/C++ toolchain (cmake, make, gcc/clang) must be available.

Usage:
    python export_gguf.py
    python export_gguf.py --adapter anabolics_friend_lora --out anabolics_friend_gguf
"""
from __future__ import annotations

import argparse
import os


def parse_args() -> argparse.Namespace:
    here = os.path.dirname(os.path.abspath(__file__))
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--adapter", default=os.path.join(here, "anabolics_friend_lora"))
    p.add_argument("--out", default=os.path.join(here, "anabolics_friend_gguf"))
    p.add_argument("--max-seq-length", type=int, default=2048)
    p.add_argument("--quantization-method", default="q4_k_m")
    return p.parse_args()


def main() -> None:
    args = parse_args()

    from unsloth import FastLanguageModel

    if not os.path.isdir(args.adapter):
        raise SystemExit(
            f"[export] Adapter directory not found: {args.adapter}. "
            f"Run train_lora.py first."
        )

    # ------------------------------------------------------------------ #
    # Load the adapter (base + LoRA) with Unsloth.
    # ------------------------------------------------------------------ #
    print(f"[export] Loading adapter from {args.adapter}")
    model, tokenizer = FastLanguageModel.from_pretrained(
        model_name=args.adapter,
        max_seq_length=args.max_seq_length,
        load_in_4bit=True,
        dtype=None,
    )

    # ------------------------------------------------------------------ #
    # Merge + quantize to GGUF. Unsloth handles the llama.cpp conversion
    # and quantization and writes the .gguf plus a tokenizer into --out.
    # ------------------------------------------------------------------ #
    os.makedirs(args.out, exist_ok=True)
    print(
        f"[export] Writing {args.quantization_method} GGUF to {args.out} "
        f"(this builds llama.cpp on first run and can take a while)..."
    )
    model.save_pretrained_gguf(
        args.out,
        tokenizer,
        quantization_method=args.quantization_method,
    )

    print(f"[export] Done. Import the .gguf file under {args.out} into LM Studio.")
    for fn in sorted(os.listdir(args.out)):
        if fn.endswith(".gguf"):
            print(f"[export]   GGUF: {os.path.join(args.out, fn)}")


if __name__ == "__main__":
    main()
