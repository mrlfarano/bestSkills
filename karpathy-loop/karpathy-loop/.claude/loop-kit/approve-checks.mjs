// Moves approved checks from drafts/ into the locked checks/ folder.
// Only ever adds: it refuses to replace a check that's already there, so nothing
// (including the loop) can swap a check for an easier one.
// Usage: node approve-checks.mjs <feature> <feature> ...
import { existsSync, mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";

// split-bill.test.ts, test_split_bill.py, split_bill_test.py → "split-bill"
const featureOf = (n) => n.replace(/^test_/, "").replace(/([._](test|spec))?\.[^.]+$/, "").replace(/_/g, "-");

mkdirSync("checks", { recursive: true });
const drafts = existsSync("drafts") ? readdirSync("drafts") : [];
const locked = readdirSync("checks").map(featureOf);

for (const feature of process.argv.slice(2)) {
  const draft = drafts.find((n) => featureOf(n) === feature);
  if (locked.includes(feature)) console.log(`${feature}: already locked, left as it is`);
  else if (!draft) console.log(`${feature}: no draft to approve`);
  else {
    renameSync(join("drafts", draft), join("checks", draft));
    console.log(`${feature}: locked in (checks/${draft})`);
  }
}
