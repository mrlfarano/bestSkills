# Features

The feature list the loop builds from. One section per feature: the rules only, in plain
words, no code. `/write-checks` turns each rule into checks.

Feature names are kebab-case (`guest-ordering`, `shared-projects`); they become the check
file names. Optionally group features in the table below so `/build <group>` or
`/autoloop <group>` runs several in order.

| Group | Features (built left to right) |
|---|---|
| first | example-feature |

---

### example-feature
- One rule per line, the way you'd explain it to a new teammate.
- Say what must always be true ("shares always add up to the exact total").
- Say what must be rejected ("an order that can't be made in full is rejected, and nothing changes").
- Name the edge cases you already know about (empty input, midnight, the last cent).
