import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_THEMES } from '../themes/presets.js';
import { contrastRatio } from '../themes/contrast.js';

test('all Studio themes satisfy WCAG AA (>= 4.5:1) contrast for text, muted, and semantic colors on surfaces', () => {
  for (const theme of STUDIO_THEMES) {
    const t = theme.tokens;
    for (const surface of [t.bg, t.panel, t.panel2]) {
      const textRatio = contrastRatio(t.text, surface);
      assert.ok(textRatio >= 7.0, `${theme.id} text contrast on ${surface} too low: ${textRatio.toFixed(2)}`);

      for (const [label, fg] of [
        ['muted', t.muted],
        ['accent', t.accent],
        ['violet', t.violet],
        ['green', t.green],
        ['amber', t.amber],
        ['red', t.red]
      ] as const) {
        const ratio = contrastRatio(fg, surface);
        assert.ok(ratio >= 4.5, `${theme.id} ${label} (${fg}) on ${surface} failed AA: ${ratio.toFixed(2)}`);
      }
    }
  }
});
