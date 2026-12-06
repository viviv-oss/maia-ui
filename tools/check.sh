#!/bin/sh
# maia-ui: the one check command, types and tests. Run `bun install` once first.
cd "$(dirname "$0")/.." && bun run check
