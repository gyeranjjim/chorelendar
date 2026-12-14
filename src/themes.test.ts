import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS, DARK_THEMES, LIGHT_THEMES, makeTheme, type Palette } from './themes.ts';
import { DEFAULT_SETTINGS, TAG_COLORS } from './model.ts';

// WCAG contrast ratio between two #rrggbb colors.
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(i => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const palettes = [...Object.values(LIGHT_THEMES), ...Object.values(DARK_THEMES)] as Palette[];

test('text is readable on every background of every theme', () => {
  for (const p of palettes)
    for (const bg of [p.bg, p.side, p.off, p.hover])
      for (const [label, fg] of [['text', p.text], ['muted', p.muted], ['danger', p.danger]])
        assert.ok(contrast(fg, bg) >= 4.5, `${p.name}: ${label} ${fg} on ${bg} is ${contrast(fg, bg).toFixed(2)}`);
});

test('accent text is readable on every accent', () => {
  for (const a of Object.values(ACCENTS))
    assert.ok(contrast(a.onColor, a.color) >= 4.5, `${a.name}: ${contrast(a.onColor, a.color).toFixed(2)}`);
});

test('mode and presets are applied, and unknown ids fall back', () => {
  const s = { ...DEFAULT_SETTINGS, appearance: 'dark' as const, darkTheme: 'blue', accent: 'pink' };
  const t = makeTheme(s, false);
  assert.equal(t.dark, true);
  assert.equal(t.bg, DARK_THEMES.blue.bg);
  assert.equal(t.accent, ACCENTS.pink.color);
  assert.equal(makeTheme({ ...s, appearance: 'system' }, false).bg, LIGHT_THEMES.classic.bg);
  assert.equal(makeTheme({ ...s, darkTheme: 'gone', accent: 'gone' }, false).bg, DARK_THEMES.classic.bg);
});

test('tag colors show a white tick and stand out on every theme', () => {
  for (const { name, color } of Object.values(TAG_COLORS)) {
    assert.ok(contrast('#ffffff', color) >= 3, `${name} tick: ${contrast('#ffffff', color).toFixed(2)}`);
    for (const p of [...Object.values(LIGHT_THEMES), ...Object.values(DARK_THEMES)]) {
      assert.ok(contrast(color, p.side) >= 3, `${name} on ${p.name} sidebar: ${contrast(color, p.side).toFixed(2)}`);
    }
  }
});
