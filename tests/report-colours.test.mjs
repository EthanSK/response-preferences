// Coloured reports: reply-palette LaTeX stays readable in both themes, and table rows are easy to follow. — Claude Opus 5.5
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {renderMarkdown, selectPassage} from '../src/markdown.js';

const css = fs.readFileSync(new URL('../src/viewer.css', import.meta.url), 'utf8');
// The reply palette from the response preferences, and the light-mode colour each should become. — Claude Opus 5.5
const palette = {'#67e8f9': '#0e7490', '#22c55e': '#157a3a', '#fb923c': '#c2410c', '#ef4444': '#b91c1c', magenta: '#a21caf'};

function variables(selector) {
  const block = css.match(new RegExp(selector.replace(/[[\]]/g, '\\$&') + '\\{([^}]*)\\}'))[1];
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):([^;]+)/g)].map(match => [match[1], match[2].trim()]));
}
const dark = variables(':root'), light = {...dark, ...variables(':root[data-theme=light]')};

// Accepts CSS source values and jsdom's normalised rgb()/rgba() strings. — Claude Opus 5.5
function rgb(value) {
  value = value.trim().toLowerCase();
  if (value === 'magenta') return [255, 0, 255, 1];
  if (/^#[0-9a-f]{3}$/.test(value)) value = '#' + [...value.slice(1)].map(digit => digit + digit).join('');
  const hex = value.match(/^#([0-9a-f]{6})$/);
  if (hex) return [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)).concat(1);
  const parts = value.match(/^rgba?\(([^)]+)\)$/)[1].split(',').map(Number);
  return parts.length === 4 ? parts : parts.concat(1);
}
const same = (a, b) => rgb(a).slice(0, 3).join() === rgb(b).slice(0, 3).join();
// Paint a translucent row/target colour over the opaque page colour. — Claude Opus 5.5
function over(top, base) {
  const [r, g, b, a] = rgb(top), under = rgb(base);
  return [r, g, b].map((channel, i) => channel * a + under[i] * (1 - a));
}
function luminance(channels) {
  const [r, g, b] = channels.map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(text, background) {
  const [a, b] = [luminance(rgb(text).slice(0, 3)), luminance(background)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
function surfaces(theme) {
  return {
    page: rgb(theme['--bg']).slice(0, 3), header: rgb(theme['--chrome']).slice(0, 3),
    stripe: over(theme['--row-stripe'], theme['--bg']), hover: over(theme['--row-hover'], theme['--bg']),
    selected: over(theme['--target'], theme['--bg']),
  };
}

function page(theme, source) {
  const dom = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style></head><body><article id="preview">${renderMarkdown(source)}</article></body></html>`);
  const rules = [...dom.window.document.styleSheets[0].cssRules].filter(rule => rule.style?.getPropertyPriority('color') === 'important');
  // The colour a reader sees: an !important viewer rule beats KaTeX's inline style, otherwise the inline colour stays.
  const shown = element => rules.filter(rule => element.matches(rule.selectorText)).at(-1)?.style.color || element.style.color;
  return {dom, document: dom.window.document, shown};
}

const report = [
  '| Place | Access | Note |',
  '| --- | --- | --- |',
  '| One | \\(\\textsf{\\color{#22c55e}Confirmed}\\) | \\(\\textsf{\\color{#67e8f9}Key}\\) |',
  '| Two | \\(\\textsf{\\color{#FB923C}Unverified}\\) | \\(\\underline{\\textsf{\\color{#ef4444}Blocked}}\\) |',
  '',
  'Skill \\(\\textrm{\\color{magenta}name}\\), \\(\\textcolor{#22c55e}{\\textsf{Saved}}\\) and \\(\\textsf{\\color{#123456}custom}\\).',
  '',
  'Box \\(\\colorbox{#ef4444}{\\textsf{label}}\\).',
].join('\n');

test('light theme swaps every reply palette colour, including table cells, for an AA-contrast equivalent', () => {
  const {dom, document, shown} = page('light', report);
  try {
    const coloured = [...document.querySelectorAll('#preview .katex-html [style^="color:"]')];
    const seen = new Set();
    for (const element of coloured) {
      const key = Object.keys(palette).find(colour => same(colour, element.style.color));
      if (!key) continue;
      seen.add(key);
      assert.ok(same(shown(element), palette[key]), `${key} in "${element.textContent}" uses the light-mode equivalent`);
      for (const [surface, background] of Object.entries(surfaces(light))) {
        assert.ok(contrast(palette[key], background) >= 4.5, `${palette[key]} on the light ${surface} keeps 4.5:1 contrast`);
      }
    }
    assert.deepEqual([...seen].sort(), Object.keys(palette).sort(), 'Every palette colour was rendered and checked');
    assert.ok(document.querySelector('td .katex'), 'Coloured labels render inside table cells');
  } finally { dom.window.close(); }
});

test('dark theme, custom colours and \\colorbox backgrounds keep their authored inline colour', () => {
  const darkPage = page('dark', report);
  try {
    for (const element of darkPage.document.querySelectorAll('#preview .katex-html [style*="color"]')) {
      assert.equal(darkPage.shown(element), element.style.color, `Dark mode leaves "${element.textContent}" as authored`);
    }
  } finally { darkPage.dom.window.close(); }
  const lightPage = page('light', report);
  try {
    const custom = [...lightPage.document.querySelectorAll('.katex-html [style]')].find(element => element.textContent === 'custom');
    assert.equal(lightPage.shown(custom), custom.style.color, 'A non-palette colour is not remapped');
    const box = lightPage.document.querySelector('.katex-html [style*="background-color"]');
    assert.ok(box, 'The \\colorbox rendered a background');
    assert.equal(lightPage.shown(box), box.style.color, 'A red background does not get its text recoloured red');
  } finally { lightPage.dom.window.close(); }
});

test('the authored dark-mode palette keeps AA contrast on dark page, header, striped and hovered rows', () => {
  const {page: base, header, stripe, hover} = surfaces(dark);
  for (const colour of Object.keys(palette)) {
    for (const [surface, background] of Object.entries({base, header, stripe, hover})) {
      assert.ok(contrast(colour, background) >= 4.5, `${colour} on the dark ${surface} keeps 4.5:1 contrast`);
    }
  }
});

test('zebra rows skip the header and never cover the selected source row', () => {
  const source = '| A | B |\n| --- | --- |\n| 1 | one |\n| 2 | two |\n| 3 | three |\n| 4 | four |\n';
  const {dom, document} = page('light', source);
  try {
    const sheet = [...document.styleSheets[0].cssRules];
    const stripe = sheet.find(rule => rule.style?.background === 'var(--row-stripe)');
    const hover = sheet.find(rule => rule.style?.background === 'var(--row-hover)');
    assert.ok(stripe && hover, 'Striped and hover row rules exist');
    const rows = [...document.querySelectorAll('tbody tr')];
    assert.deepEqual(rows.map(row => row.matches(stripe.selectorText)), [false, true, false, true]);
    assert.equal(document.querySelector('thead tr').matches(stripe.selectorText), false);
    // The viewer marks a selected table line on its row, so the row rules must yield to it.
    const selected = selectPassage(document.querySelector('#preview'), 4);
    assert.equal(selected.tagName, 'TR');
    selected.classList.add('selected');
    assert.equal(selected.matches(stripe.selectorText), false);
    assert.match(hover.selectorText, /:not\(\.selected\)/, 'Hover also yields to the selected row');
  } finally { dom.window.close(); }
});
