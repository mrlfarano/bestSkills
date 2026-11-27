# Review page contract

`review-server.py` serves `report.html` and stores what the user writes. `report.html` is
yours to design — in the site's own palette, fonts and stills, so the plan already looks like
the film. Only the comment wiring is fixed.

## API

- `GET /api/review` → `{hash, token, scopes, comments}`. `hash` is a digest of
  `direction.json` + `report.html` as served; `scopes` is `general`, `style`, `music`,
  `references` plus every shot id in `direction.json`.
- `POST /api/comments` with `{scope, kind, text, hash, token}` → `201` and the stored record.
  `kind` is `comment`, `change` or `approve`; `approve` also needs `scope: "general"` and
  `confirm: true`.
- `409` means the plan changed under them: reload, keep the text in the box, let them resend.

Served paths: `report.html`, `direction.json`, `DIRECTION.lock.json`, and anything under
`assets/`, `references/`, `stills/`. Put shot stills in `stills/`.

## Minimum client

One `<form data-scope="NN">` per shot section plus one scoped `general`. Fetch the token and
hash once on load, refresh both after any `409`.

```html
<form class="note" data-scope="03">
  <select name="kind"><option>comment</option><option>change</option></select>
  <textarea name="text" maxlength="4000" required placeholder="What should change in this shot?"></textarea>
  <button>Save note</button><span class="status" aria-live="polite"></span>
</form>
<script>
let review = await (await fetch('/api/review')).json();
for (const form of document.querySelectorAll('form.note')) form.addEventListener('submit', async event => {
  event.preventDefault();
  const status = form.querySelector('.status');
  const body = {scope: form.dataset.scope, kind: form.kind.value, text: form.text.value,
                hash: review.hash, token: review.token};
  const response = await fetch('/api/comments', {method: 'POST', headers: {'Content-Type': 'application/json'},
                                                 body: JSON.stringify(body)});
  if (response.status === 201) { form.text.value = ''; status.textContent = 'Saved.'; return; }
  const error = await response.json();
  status.textContent = error.error;
  if (response.status === 409) review = await (await fetch('/api/review')).json();   // text stays in the box
});
</script>
```

## Reading them back

`comments.jsonl`, one record per line. Reply in the same file with
`{"author":"agent","reply_to":"<their id>","kind":"comment","scope":"<same>","text":"..."}`
so the proposed revision sits next to the note that asked for it, then bump
`direction.json`'s `version` and rewrite the affected shots. The user reloads and sees both.
