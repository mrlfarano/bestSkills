# Project Instructions

## Model routing

Use the `model-router` skill on every prompt, before starting substantive work. It decides whether the task splits into independently-runnable units and which model each unit belongs on. Most prompts resolve to "work locally" in seconds — that is the expected outcome, not a failure of the skill.

The `model-router` and `advisor` skills authorize spawning a subagent with an explicit model (and reasoning effort when the harness supports it). Nothing else does; do not delegate outside them unless I ask.

When you override the model, history control must be `"none"` or a positive integer string if the harness supports it. A full-history subagent inherits the parent model and silently discards the override.

## Advisor

The `advisor` skill consults a stronger reviewer model (`gpt-5.6-sol` at `high` reasoning effort) that returns a plan, a correction, or a stop signal. Use it before committing to an approach on any task longer than a few steps, when stuck, when considering a change of approach, and once before declaring done — making the deliverable durable first.
