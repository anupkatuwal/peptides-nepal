#!/usr/bin/env python3
"""Split a full dataset (data/raw.jsonl) into train/val JSONL files.

Reads ``data/raw.jsonl`` (expected to contain 200-500 chat-format examples,
one JSON object per line), shuffles it with a fixed seed for reproducibility,
and writes a 90/10 split to ``data/train.jsonl`` and ``data/val.jsonl``.

Each line must be a JSON object of the form:
    {"messages": [{"role": "user", "content": "..."},
                   {"role": "assistant", "content": "..."}]}

Usage:
    python data/split_data.py
    python data/split_data.py --input data/raw.jsonl --val-ratio 0.1 --seed 42
"""
from __future__ import annotations

import argparse
import json
import os
import random
import sys


def load_jsonl(path: str) -> list[dict]:
    """Load and validate a JSONL file, returning a list of records."""
    records: list[dict] = []
    with open(path, "r", encoding="utf-8") as fh:
        for lineno, line in enumerate(fh, start=1):
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except json.JSONDecodeError as exc:
                raise SystemExit(f"[split_data] Invalid JSON on line {lineno}: {exc}")
            if not isinstance(obj, dict) or "messages" not in obj:
                raise SystemExit(
                    f"[split_data] Line {lineno} is missing a 'messages' key: {line[:80]}"
                )
            records.append(obj)
    return records


def write_jsonl(path: str, records: list[dict]) -> None:
    with open(path, "w", encoding="utf-8") as fh:
        for obj in records:
            fh.write(json.dumps(obj, ensure_ascii=False) + "\n")


def main(argv: list[str] | None = None) -> int:
    here = os.path.dirname(os.path.abspath(__file__))

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--input",
        default=os.path.join(here, "raw.jsonl"),
        help="Path to the full raw.jsonl dataset (default: data/raw.jsonl).",
    )
    parser.add_argument(
        "--train-out",
        default=os.path.join(here, "train.jsonl"),
        help="Output path for the training split (default: data/train.jsonl).",
    )
    parser.add_argument(
        "--val-out",
        default=os.path.join(here, "val.jsonl"),
        help="Output path for the validation split (default: data/val.jsonl).",
    )
    parser.add_argument(
        "--val-ratio",
        type=float,
        default=0.1,
        help="Fraction held out for validation (default: 0.1 = 10%%).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Fixed RNG seed for a reproducible shuffle (default: 42).",
    )
    args = parser.parse_args(argv)

    if not os.path.exists(args.input):
        print(
            f"[split_data] Input file not found: {args.input}\n"
            f"Create it with 200-500 chat-format examples (one JSON object per line) "
            f"before running this script.",
            file=sys.stderr,
        )
        return 1

    if not 0.0 < args.val_ratio < 1.0:
        print("[split_data] --val-ratio must be between 0 and 1.", file=sys.stderr)
        return 1

    records = load_jsonl(args.input)
    n = len(records)
    if n < 2:
        print(f"[split_data] Need at least 2 examples, found {n}.", file=sys.stderr)
        return 1

    rng = random.Random(args.seed)
    rng.shuffle(records)

    n_val = max(1, round(n * args.val_ratio))
    n_val = min(n_val, n - 1)  # always leave at least one training example
    val_records = records[:n_val]
    train_records = records[n_val:]

    write_jsonl(args.train_out, train_records)
    write_jsonl(args.val_out, val_records)

    print(
        f"[split_data] {n} examples (seed={args.seed}) -> "
        f"{len(train_records)} train, {len(val_records)} val"
    )
    print(f"[split_data] wrote {args.train_out}")
    print(f"[split_data] wrote {args.val_out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
