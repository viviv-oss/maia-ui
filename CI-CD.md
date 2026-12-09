# CI

`.github/workflows/ci.yml` runs on every push to `dev` and `main` and every pull request, on GitHub's included Actions minutes
(free: 2,000 a month for private repos; this takes about 1 to 2 minutes a run, and a newer push cancels the older run).

- **Typecheck, test, build**: bun install (cached), `bun run check` (tsc and `bun test`), `bun run build`.
- **Umbra privacy scan**: a pinned copy of Umbra scans the repo with its generic rules (home paths, keys, private
  addresses, never-distribute lists). The private terms stay on the owner's machine, so the full scan stays the local
  commit and push hooks. It needs one secret (repo → Settings → Secrets and variables → Actions):
  `VIVIV_IO_READ_TOKEN`, a fine-grained token from this account with **Contents: Read-only** on `umbra` and `maia-ui`
  only, with an expiry. Without it the job prints a yellow warning and skips the scan.

Nothing here deploys.
