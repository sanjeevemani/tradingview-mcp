/**
 * Unit tests for send_shortcut combo parsing + the no-bare-key rule.
 * No TradingView connection needed.
 *
 * Run: node --test tests/send_shortcut.test.js
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveShortcut } from '../src/core/ui.js';

describe('resolveShortcut — modified combos', () => {
  it('Ctrl+T', () => {
    const r = resolveShortcut('Ctrl+T');
    assert.deepEqual(r.modifiers, ['ctrl']);
    assert.equal(r.mod, 2);
    assert.equal(r.code, 'KeyT');
    assert.equal(r.vk, 84);
  });

  it('Ctrl+Shift+Tab', () => {
    const r = resolveShortcut('Ctrl+Shift+Tab');
    assert.deepEqual(r.modifiers, ['ctrl', 'shift']);
    assert.equal(r.mod, 2 | 8);
    assert.equal(r.code, 'Tab');
  });

  it('Alt+H', () => {
    const r = resolveShortcut('Alt+H');
    assert.equal(r.mod, 1);
    assert.equal(r.code, 'KeyH');
  });

  it('Ctrl+1 (digit with modifier is allowed)', () => {
    const r = resolveShortcut('Ctrl+1');
    assert.equal(r.code, 'Digit1');
    assert.equal(r.vk, 49);
  });

  it('Ctrl+, (punctuation with modifier is allowed)', () => {
    const r = resolveShortcut('Ctrl+,');
    assert.equal(r.code, 'Comma');
  });

  it('meta maps to bit 4', () => {
    assert.equal(resolveShortcut('Meta+T').mod, 4);
  });
});

describe('resolveShortcut — bare named keys allowed', () => {
  for (const k of ['Escape', 'Enter', 'ArrowDown', 'PageUp', 'F5', 'Home', 'Tab']) {
    it(k, () => {
      const r = resolveShortcut(k);
      assert.deepEqual(r.modifiers, []);
      assert.ok(r.code);
    });
  }
  it('is case-insensitive for named keys', () => {
    assert.equal(resolveShortcut('escape').code, 'Escape');
  });
});

describe('resolveShortcut — bare alphanumeric/punct refused', () => {
  for (const k of ['a', 'H', '5', '0', '.', '/', ',']) {
    it(`rejects bare "${k}"`, () => {
      assert.throws(() => resolveShortcut(k), /Bare .* refused/);
    });
  }
});

describe('resolveShortcut — errors', () => {
  it('unknown modifier', () => {
    assert.throws(() => resolveShortcut('Hyper+T'), /Unknown modifier/);
  });
  it('unknown key', () => {
    assert.throws(() => resolveShortcut('Ctrl+Nope'), /Unknown key/);
  });
  it('empty', () => {
    assert.throws(() => resolveShortcut(''), /Empty shortcut/);
  });
});
