# rtk

- **Kind:** pack
- **Harness:** portable
- **Skills:** rtk
- **Updated:** 2026-11-27

Prefix supported shell commands with `rtk` so the model sees filtered output (`rtk cargo test` returns failures, not the whole log). The Hermes plugin is one optional install path. Any harness can prefix by hand; rtk does not double-wrap a command that already starts with `rtk`. Frontmatter extras (`version`, `author`, `platforms`) moved under `metadata`.

Source: `rtk/rtk/SKILL.md`.
