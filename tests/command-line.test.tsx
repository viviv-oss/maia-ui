// CommandLine: a prompt, Enter runs, the arrows walk the history.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CommandLine, historyStep } from '../src/components/CommandLine';

describe('CommandLine', () => {
  test('renders the prompt and a labelled input', () => {
    const html = renderToStaticMarkup(<CommandLine label="Shell" prompt="ozo$" onRun={() => {}} />);
    expect(html).toContain('ozo$');
    expect(html).toContain('aria-label="Shell"');
    expect(html).toContain('class="command-line"');
  });
  test('history: up walks back to the oldest and stops; down returns to the fresh line', () => {
    let i = -1;
    i = historyStep(i, 'up', 3); expect(i).toBe(0);
    i = historyStep(i, 'up', 3); i = historyStep(i, 'up', 3); i = historyStep(i, 'up', 3); expect(i).toBe(2);
    i = historyStep(i, 'down', 3); i = historyStep(i, 'down', 3); i = historyStep(i, 'down', 3); expect(i).toBe(-1);
    expect(historyStep(-1, 'up', 0)).toBe(-1);
  });
});
