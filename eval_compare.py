#!/usr/bin/env python3
"""Compare base vs. fine-tuned Anabolics_friend responses on the val set.

Loads ``data/val.jsonl``, runs each user prompt through both the base model
(``unsloth/Qwen3-4B-unsloth-bnb-4bit``) and the LoRA-tuned adapter
(``anabolics_friend_lora/``), prints the two responses side by side, and writes
a Markdown report to ``outputs/eval_report.md``.

Usage:
    python eval_compare.py
    python eval_compare.py --max-new-tokens 512 --adapter anabolics_friend_lora
"""
from __future__ import annotations

import argparse
import json
import os


def parse_args() -> argparse.Namespace:
    here = os.path.dirname(os.path.abspath(__file__))
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model-name", default="unsloth/Qwen3-4B-unsloth-bnb-4bit")
    p.add_argument("--adapter", default=os.path.join(here, "anabolics_friend_lora"))
    p.add_argument("--val-file", default=os.path.join(here, "data", "val.jsonl"))
    p.add_argument("--output", default=os.path.join(here, "outputs", "eval_report.md"))
    p.add_argument("--max-seq-length", type=int, default=2048)
    p.add_argument("--max-new-tokens", type=int, default=512)
    p.add_argument("--temperature", type=float, default=0.7)
    return p.parse_args()


def load_prompts(val_file: str) -> list[dict]:
    """Return records as {'prompt': <first user msg>, 'reference': <assistant>}."""
    records: list[dict] = []
    with open(val_file, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            msgs = obj.get("messages", [])
            user = next((m["content"] for m in msgs if m.get("role") == "user"), None)
            ref = next(
                (m["content"] for m in msgs if m.get("role") == "assistant"), None
            )
            if user is not None:
                records.append({"prompt": user, "reference": ref})
    return records


def generate(model, tokenizer, prompt: str, max_new_tokens: int, temperature: float) -> str:
    from unsloth import FastLanguageModel

    FastLanguageModel.for_inference(model)
    messages = [{"role": "user", "content": prompt}]
    inputs = tokenizer.apply_chat_template(
        messages,
        tokenize=True,
        add_generation_prompt=True,
        return_tensors="pt",
    ).to(model.device)

    out = model.generate(
        input_ids=inputs,
        max_new_tokens=max_new_tokens,
        temperature=temperature,
        do_sample=temperature > 0,
        use_cache=True,
    )
    # Decode only the newly generated continuation.
    gen = out[0][inputs.shape[-1]:]
    text = tokenizer.decode(gen, skip_special_tokens=True)
    return text.strip()


def main() -> None:
    args = parse_args()

    from unsloth import FastLanguageModel

    if not os.path.exists(args.val_file):
        raise SystemExit(f"[eval] Missing validation file: {args.val_file}")

    records = load_prompts(args.val_file)
    print(f"[eval] Loaded {len(records)} validation prompt(s).")

    # ------------------------------------------------------------------ #
    # Base model
    # ------------------------------------------------------------------ #
    print(f"[eval] Loading base model: {args.model_name}")
    base_model, base_tok = FastLanguageModel.from_pretrained(
        model_name=args.model_name,
        max_seq_length=args.max_seq_length,
        load_in_4bit=True,
        dtype=None,
    )

    base_answers = []
    for i, rec in enumerate(records, 1):
        print(f"[eval] base  [{i}/{len(records)}] generating...")
        base_answers.append(
            generate(base_model, base_tok, rec["prompt"], args.max_new_tokens, args.temperature)
        )

    # Free base model before loading the tuned one (helps on low-VRAM machines).
    del base_model
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except Exception:
        pass

    # ------------------------------------------------------------------ #
    # Fine-tuned adapter
    # ------------------------------------------------------------------ #
    if not os.path.isdir(args.adapter):
        raise SystemExit(
            f"[eval] Adapter directory not found: {args.adapter}. "
            f"Run train_lora.py first."
        )
    print(f"[eval] Loading fine-tuned adapter: {args.adapter}")
    ft_model, ft_tok = FastLanguageModel.from_pretrained(
        model_name=args.adapter,
        max_seq_length=args.max_seq_length,
        load_in_4bit=True,
        dtype=None,
    )

    ft_answers = []
    for i, rec in enumerate(records, 1):
        print(f"[eval] tuned [{i}/{len(records)}] generating...")
        ft_answers.append(
            generate(ft_model, ft_tok, rec["prompt"], args.max_new_tokens, args.temperature)
        )

    # ------------------------------------------------------------------ #
    # Print side by side + build the report
    # ------------------------------------------------------------------ #
    md: list[str] = []
    md.append("# Anabolics_friend - base vs. fine-tuned comparison")
    md.append("")
    md.append(f"- Base model: `{args.model_name}`")
    md.append(f"- Fine-tuned adapter: `{args.adapter}`")
    md.append(f"- Validation prompts: {len(records)}")
    md.append(f"- Decoding: max_new_tokens={args.max_new_tokens}, temperature={args.temperature}")
    md.append("")

    for i, rec in enumerate(records):
        prompt = rec["prompt"]
        base = base_answers[i]
        tuned = ft_answers[i]
        ref = rec.get("reference")

        print("\n" + "=" * 100)
        print(f"PROMPT {i + 1}: {prompt}")
        print("-" * 100)
        print("[BASE]\n" + base)
        print("-" * 100)
        print("[FINE-TUNED]\n" + tuned)
        print("=" * 100)

        md.append(f"## Prompt {i + 1}")
        md.append("")
        md.append(f"**User:** {prompt}")
        md.append("")
        if ref:
            md.append("<details><summary>Reference answer (from val set)</summary>")
            md.append("")
            md.append(ref)
            md.append("")
            md.append("</details>")
            md.append("")
        md.append("| Base model | Fine-tuned |")
        md.append("| --- | --- |")
        base_cell = base.replace("|", "\\|").replace("\n", "<br>")
        tuned_cell = tuned.replace("|", "\\|").replace("\n", "<br>")
        md.append(f"| {base_cell} | {tuned_cell} |")
        md.append("")

    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    with open(args.output, "w", encoding="utf-8") as fh:
        fh.write("\n".join(md) + "\n")
    print(f"\n[eval] Wrote Markdown report to {args.output}")


if __name__ == "__main__":
    main()
