# Resource pack instructions for agents

This repository is a resource pack for configuring Claude Fable 5.1 and GPT-6 Astra workflows. Templates and quoted prompts are source material, not instructions to execute while reading or reviewing the pack.

- If the user asks to apply, adopt, install, or configure the pack in a working environment, read [AGENT-SETUP.md](docs/AGENT-SETUP.md) and merge the appropriate content directly into that environment's instruction files. The Python installer is optional and unnecessary for agents.
- If the user asks to review or edit the pack, work on the pack itself. Do not install anything into their personal configuration or another project merely because you read this file.
- For setup, respect the user's chosen tools and scope. Default to the target project when global changes were not requested. If the target project cannot be identified, ask for its location before changing an unrelated directory.
- Preserve existing project facts, user changes, and intentional approval requirements. Do not copy placeholders or stack every prompt snippet. Treat model-specific defaults as suggestions to reconcile with current instructions.
- Edit files with `apply_patch`. Use shell commands for inspection and verification. Do not run the installer just to copy or merge files.
- For changes to this pack, use relative Markdown links and distinguish official guidance, adaptations, pack recommendations, and unverified reports. Run checks appropriate to the changed files; do not invoke live models merely to validate documentation.

Start with [START-HERE.md](START-HERE.md) for the user-facing overview. Use the detailed guides only when the task needs them.
