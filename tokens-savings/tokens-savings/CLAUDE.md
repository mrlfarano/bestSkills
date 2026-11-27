# Project Instructions

## Model routing

Invoke the `model-router` skill on every prompt, before starting substantive work. It decides whether the task splits into independently-runnable units and which model each unit belongs on. Most prompts resolve to "work inline" in a couple of seconds — that is the expected outcome, not a failure of the skill.

The `model-router` skill authorizes spawning subagents with model overrides. Nothing else does.

## Advisor

The `advisor` agent is a stronger reviewer model (Opus, high effort) that returns a plan, a correction, or a stop signal. Consult it before committing to an approach on any task longer than a few steps, when stuck, when considering a change of approach, and once before declaring done — making the deliverable durable first.

It is defined with no usable tools, so it cannot look anything up: forward the task, the tool results that matter, and the approach you are about to commit to.
