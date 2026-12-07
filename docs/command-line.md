# CommandLine: one line of a shell

New in maia-ui, 7 Dec 2026. A prompt and a monospace input on near-black glass: Enter runs the line, the up and down arrows walk the history, Escape clears. Keys typed here never reach the page's shortcuts.

```tsx
const [history, setHistory] = useState<string[]>([]);
<CommandLine label="folof shell" prompt="ozo@folof:~$" history={history}
  onRun={(line) => { setHistory((h) => [...h, line]); run(line); }} />
```

- The caller keeps the history, so other surfaces (a remote, a director) can add to it.
- `historyStep(index, 'up' | 'down', length)` is the pure cursor logic (-1 is the fresh line).
- First used by ozo's folof shader shell.
