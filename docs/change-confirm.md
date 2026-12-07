# ChangeConfirm

New in maia-ui, 7 Dec 2026. A confirm dialog that names exactly what will change before anything does. Use it for
any action that changes something outside the page (a live site, a domain, a setting on a service); use
`ConfirmDialog` for a plain yes or no.

```tsx
<ChangeConfirm open={open} title="Roll back site-a" summary="The site serves the older deployment at once."
  changes={[{ label: 'Live deployment', from: 'a1b2c3d · 6 Dec', to: '9f8e7d6 · 4 Dec' }]}
  confirmLabel="Roll back site-a" busy={busy} busyLabel="Rolling back…" error={err}
  onConfirm={run} onCancel={() => setOpen(false)} />
```

- `changes`: one row per thing that changes, `from` (left out for something new, shown as "new") and `to`.
- `permanent`: adds a plain "This can't be undone." note (`permanentText` to reword) and marks the confirm button
  destructive.
- `confirmLabel` is required and should name the action; there is no "OK".
- Cancel has focus on open, so Return never says yes by accident; Escape and the backdrop cancel, except while `busy`.
- `busy` disables both buttons and shows `busyLabel`; `error` shows inside the dialog with `role="alert"`, so a failed
  change can be read and retried.
- `changeText(row)` gives the row in words, for logs or an announcement.
