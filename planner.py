#!/usr/bin/env python3
"""Anabolics_friend cycle / stack / dose planner.

A standalone, offline CLI that reads a JSON stack configuration and produces a
per-administration and per-week schedule. It performs only arithmetic on the
numbers you supply (weekly dose, injections per week, active weeks, optional
concentration); it does not invent doses, recommend compounds, or provide
medical advice. Treat the output as a worksheet for organizing a plan you have
already decided on, for research, record-keeping, or discussion with a
qualified clinician.

Config schema (JSON):
{
  "name": "My stack",
  "compounds": [
    {
      "name": "Testosterone Enanthate",   # required (str)
      "weekly_dose_mg": 250,               # required (number, mg/week)
      "injections_per_week": 2,            # required (int >= 1)
      "start_week": 1,                     # required (int >= 1)
      "end_week": 12,                      # required (int >= start_week)
      "concentration_mg_per_ml": 250       # optional (number > 0) -> enables mL
    }
  ]
}

Usage:
    python planner.py --config data/sample_stack.json --format markdown
    python planner.py --config data/sample_stack.json --format json
"""
from __future__ import annotations

import argparse
import dataclasses
import json
import sys
from dataclasses import dataclass, field
from typing import Optional


# --------------------------------------------------------------------------- #
# Data model
# --------------------------------------------------------------------------- #
@dataclass
class Compound:
    """One compound entry from the stack configuration."""

    name: str
    weekly_dose_mg: float
    injections_per_week: int
    start_week: int
    end_week: int
    concentration_mg_per_ml: Optional[float] = None

    # Derived fields (populated in __post_init__)
    mg_per_admin: float = field(init=False)
    ml_per_admin: Optional[float] = field(init=False, default=None)

    def __post_init__(self) -> None:
        self._validate()
        self.mg_per_admin = self.weekly_dose_mg / self.injections_per_week
        if self.concentration_mg_per_ml:
            self.ml_per_admin = self.mg_per_admin / self.concentration_mg_per_ml

    def _validate(self) -> None:
        if not self.name or not str(self.name).strip():
            raise ValueError("compound 'name' must be a non-empty string")
        if self.weekly_dose_mg < 0:
            raise ValueError(f"{self.name}: weekly_dose_mg must be >= 0")
        if self.injections_per_week < 1:
            raise ValueError(f"{self.name}: injections_per_week must be >= 1")
        if self.start_week < 1:
            raise ValueError(f"{self.name}: start_week must be >= 1")
        if self.end_week < self.start_week:
            raise ValueError(
                f"{self.name}: end_week ({self.end_week}) must be >= "
                f"start_week ({self.start_week})"
            )
        if self.concentration_mg_per_ml is not None and self.concentration_mg_per_ml <= 0:
            raise ValueError(f"{self.name}: concentration_mg_per_ml must be > 0")

    @property
    def active_weeks(self) -> int:
        return self.end_week - self.start_week + 1

    @property
    def total_mg(self) -> float:
        return self.weekly_dose_mg * self.active_weeks

    def is_active(self, week: int) -> bool:
        return self.start_week <= week <= self.end_week

    def to_summary_dict(self) -> dict:
        d = {
            "name": self.name,
            "weekly_dose_mg": round(self.weekly_dose_mg, 4),
            "injections_per_week": self.injections_per_week,
            "start_week": self.start_week,
            "end_week": self.end_week,
            "active_weeks": self.active_weeks,
            "mg_per_admin": round(self.mg_per_admin, 4),
            "total_mg": round(self.total_mg, 4),
            "concentration_mg_per_ml": self.concentration_mg_per_ml,
            "ml_per_admin": (
                round(self.ml_per_admin, 4) if self.ml_per_admin is not None else None
            ),
            "total_ml": (
                round(self.ml_per_admin * self.injections_per_week * self.active_weeks, 4)
                if self.ml_per_admin is not None
                else None
            ),
        }
        return d


@dataclass
class Stack:
    """A full stack: a name plus a list of compounds."""

    name: str
    compounds: list[Compound]

    @property
    def total_weeks(self) -> int:
        if not self.compounds:
            return 0
        return max(c.end_week for c in self.compounds)

    # ----------------------------------------------------------------- #
    # Loading
    # ----------------------------------------------------------------- #
    @classmethod
    def from_config(cls, cfg: dict) -> "Stack":
        if not isinstance(cfg, dict):
            raise ValueError("config root must be a JSON object")
        raw_compounds = cfg.get("compounds")
        if not isinstance(raw_compounds, list) or not raw_compounds:
            raise ValueError("config must contain a non-empty 'compounds' list")

        allowed = {f.name for f in dataclasses.fields(Compound) if f.init}
        compounds: list[Compound] = []
        for i, entry in enumerate(raw_compounds):
            if not isinstance(entry, dict):
                raise ValueError(f"compounds[{i}] must be an object")
            unknown = set(entry) - allowed
            if unknown:
                raise ValueError(
                    f"compounds[{i}] ({entry.get('name', '?')}) has unknown "
                    f"field(s): {', '.join(sorted(unknown))}"
                )
            required = {
                "name",
                "weekly_dose_mg",
                "injections_per_week",
                "start_week",
                "end_week",
            }
            missing = required - set(entry)
            if missing:
                raise ValueError(
                    f"compounds[{i}] ({entry.get('name', '?')}) missing required "
                    f"field(s): {', '.join(sorted(missing))}"
                )
            compounds.append(
                Compound(
                    name=str(entry["name"]),
                    weekly_dose_mg=float(entry["weekly_dose_mg"]),
                    injections_per_week=int(entry["injections_per_week"]),
                    start_week=int(entry["start_week"]),
                    end_week=int(entry["end_week"]),
                    concentration_mg_per_ml=(
                        float(entry["concentration_mg_per_ml"])
                        if entry.get("concentration_mg_per_ml") is not None
                        else None
                    ),
                )
            )
        return cls(name=str(cfg.get("name", "Unnamed stack")), compounds=compounds)

    # ----------------------------------------------------------------- #
    # Schedule building
    # ----------------------------------------------------------------- #
    def weekly_schedule(self) -> list[dict]:
        """Return a list of per-week rows describing each active compound."""
        rows: list[dict] = []
        for week in range(1, self.total_weeks + 1):
            week_entries = []
            for c in self.compounds:
                if c.is_active(week):
                    entry = {
                        "compound": c.name,
                        "weekly_dose_mg": round(c.weekly_dose_mg, 4),
                        "injections_per_week": c.injections_per_week,
                        "mg_per_admin": round(c.mg_per_admin, 4),
                        "ml_per_admin": (
                            round(c.ml_per_admin, 4)
                            if c.ml_per_admin is not None
                            else None
                        ),
                    }
                    week_entries.append(entry)
            rows.append({"week": week, "compounds": week_entries})
        return rows

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "total_weeks": self.total_weeks,
            "compounds": [c.to_summary_dict() for c in self.compounds],
            "weekly_schedule": self.weekly_schedule(),
        }


# --------------------------------------------------------------------------- #
# Rendering
# --------------------------------------------------------------------------- #
def _fmt_num(value: float) -> str:
    """Format a number without a trailing .0 when it is an integer."""
    if value == int(value):
        return str(int(value))
    return f"{value:.4g}"


def render_json(stack: Stack) -> str:
    return json.dumps(stack.to_dict(), indent=2, ensure_ascii=False)


def render_markdown(stack: Stack) -> str:
    lines: list[str] = []
    lines.append(f"# {stack.name}")
    lines.append("")
    lines.append(f"**Total duration:** {stack.total_weeks} weeks")
    lines.append("")

    # Per-compound summary table
    lines.append("## Compound summary")
    lines.append("")
    lines.append(
        "| Compound | Weeks | Weekly mg | Inj/wk | mg/inj | mL/inj | Total mg |"
    )
    lines.append("| --- | --- | ---: | ---: | ---: | ---: | ---: |")
    for c in stack.compounds:
        ml = _fmt_num(c.ml_per_admin) if c.ml_per_admin is not None else "-"
        lines.append(
            f"| {c.name} | {c.start_week}-{c.end_week} | "
            f"{_fmt_num(c.weekly_dose_mg)} | {c.injections_per_week} | "
            f"{_fmt_num(c.mg_per_admin)} | {ml} | {_fmt_num(c.total_mg)} |"
        )
    lines.append("")

    # Weekly schedule table
    lines.append("## Weekly schedule")
    lines.append("")
    header = "| Week | " + " | ".join(c.name for c in stack.compounds) + " |"
    sep = "| --- | " + " | ".join("---" for _ in stack.compounds) + " |"
    lines.append(header)
    lines.append(sep)
    for week in range(1, stack.total_weeks + 1):
        cells = []
        for c in stack.compounds:
            if c.is_active(week):
                cell = f"{_fmt_num(c.mg_per_admin)} mg"
                if c.ml_per_admin is not None:
                    cell += f" ({_fmt_num(c.ml_per_admin)} mL)"
                cell += f" x{c.injections_per_week}"
            else:
                cell = "-"
            cells.append(cell)
        lines.append(f"| {week} | " + " | ".join(cells) + " |")
    lines.append("")
    lines.append(
        "_Figures are arithmetic from the supplied configuration and are not a "
        "dosing recommendation._"
    )
    lines.append("")
    return "\n".join(lines)


# --------------------------------------------------------------------------- #
# CLI
# --------------------------------------------------------------------------- #
def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Cycle / stack / dose planner (arithmetic only).",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument(
        "--config",
        "-c",
        required=True,
        help="Path to a JSON stack configuration file.",
    )
    parser.add_argument(
        "--format",
        "-f",
        choices=["markdown", "json"],
        default="markdown",
        help="Output format.",
    )
    parser.add_argument(
        "--output",
        "-o",
        default=None,
        help="Write output to this file instead of stdout.",
    )
    args = parser.parse_args(argv)

    try:
        with open(args.config, "r", encoding="utf-8") as fh:
            cfg = json.load(fh)
    except FileNotFoundError:
        print(f"[planner] Config file not found: {args.config}", file=sys.stderr)
        return 1
    except json.JSONDecodeError as exc:
        print(f"[planner] Invalid JSON in {args.config}: {exc}", file=sys.stderr)
        return 1

    try:
        stack = Stack.from_config(cfg)
    except ValueError as exc:
        print(f"[planner] Invalid configuration: {exc}", file=sys.stderr)
        return 1

    output = render_json(stack) if args.format == "json" else render_markdown(stack)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as fh:
            fh.write(output + "\n")
        print(f"[planner] Wrote {args.format} output to {args.output}", file=sys.stderr)
    else:
        print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
