/**
 * Core UI automation logic.
 */
import { evaluate, evaluateAsync, getClient } from '../connection.js';
import { withShellClient } from './tab.js';

// --- send_shortcut -----------------------------------------------------------

const MOD_BITS = { alt: 1, ctrl: 2, meta: 4, cmd: 4, win: 4, shift: 8 };

// Keys that are safe to send with no modifier — they don't type into the chart
// or trigger symbol search / interval change / a dialog.
const NAMED_KEYS = {
  Enter: { code: 'Enter', vk: 13 }, Escape: { code: 'Escape', vk: 27 }, Tab: { code: 'Tab', vk: 9 },
  Backspace: { code: 'Backspace', vk: 8 }, Delete: { code: 'Delete', vk: 46 }, Insert: { code: 'Insert', vk: 45 },
  ArrowUp: { code: 'ArrowUp', vk: 38 }, ArrowDown: { code: 'ArrowDown', vk: 40 },
  ArrowLeft: { code: 'ArrowLeft', vk: 37 }, ArrowRight: { code: 'ArrowRight', vk: 39 },
  Home: { code: 'Home', vk: 36 }, End: { code: 'End', vk: 35 },
  PageUp: { code: 'PageUp', vk: 33 }, PageDown: { code: 'PageDown', vk: 34 },
  Space: { code: 'Space', vk: 32 },
  F1: { code: 'F1', vk: 112 }, F2: { code: 'F2', vk: 113 }, F3: { code: 'F3', vk: 114 },
  F4: { code: 'F4', vk: 115 }, F5: { code: 'F5', vk: 116 }, F6: { code: 'F6', vk: 117 },
  F7: { code: 'F7', vk: 118 }, F8: { code: 'F8', vk: 119 }, F9: { code: 'F9', vk: 120 },
  F10: { code: 'F10', vk: 121 }, F11: { code: 'F11', vk: 122 }, F12: { code: 'F12', vk: 123 },
};

// Printable single-char keys, usable ONLY with a modifier held.
const PUNCT_KEYS = {
  '.': { code: 'Period', vk: 190 }, ',': { code: 'Comma', vk: 188 }, '/': { code: 'Slash', vk: 191 },
  '\\': { code: 'Backslash', vk: 220 }, '`': { code: 'Backquote', vk: 192 }, '-': { code: 'Minus', vk: 189 },
  '=': { code: 'Equal', vk: 187 }, ';': { code: 'Semicolon', vk: 186 }, "'": { code: 'Quote', vk: 222 },
  '[': { code: 'BracketLeft', vk: 219 }, ']': { code: 'BracketRight', vk: 221 },
};

const NAMED_KEY_LOOKUP = new Map(Object.keys(NAMED_KEYS).map(k => [k.toLowerCase(), k]));

/** Parse "Ctrl+Shift+Tab" → { modifiers:['ctrl','shift'], key:'Tab' }. */
function parseCombo(keys) {
  const parts = String(keys).split('+').map(p => p.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Empty shortcut');
  const keyTok = parts.pop();
  const modifiers = parts.map(p => p.toLowerCase());
  for (const m of modifiers) {
    if (!(m in MOD_BITS)) throw new Error(`Unknown modifier "${m}" — use ctrl, alt, shift, meta`);
  }
  return { modifiers, keyTok };
}

/** Resolve a key token to { key, code, vk }, enforcing the no-bare-key rule. */
function resolveKey(keyTok, hasModifier) {
  const named = NAMED_KEY_LOOKUP.get(keyTok.toLowerCase());
  if (named) return { key: named, ...NAMED_KEYS[named] };

  if (keyTok.length !== 1) throw new Error(`Unknown key "${keyTok}"`);

  const isAlnum = /^[a-z0-9]$/i.test(keyTok);
  const punct = PUNCT_KEYS[keyTok];
  if (!isAlnum && !punct) throw new Error(`Unsupported key "${keyTok}"`);

  if (!hasModifier) {
    throw new Error(
      `Bare "${keyTok}" is refused: single letter/number/punctuation keys with no modifier ` +
      `type into the chart (symbol search, interval change, or open a dialog). ` +
      `Add a modifier (e.g. "Ctrl+${keyTok}") or use a named key (Escape, Enter, ArrowDown, F5, …).`
    );
  }

  if (isAlnum) {
    const up = keyTok.toUpperCase();
    return /[0-9]/.test(up)
      ? { key: keyTok, code: `Digit${up}`, vk: up.charCodeAt(0) }
      : { key: keyTok.toLowerCase(), code: `Key${up}`, vk: up.charCodeAt(0) };
  }
  return { key: keyTok, ...punct };
}

/**
 * Pure: parse + validate a shortcut string into CDP key-event fields.
 * Throws on unknown keys/modifiers and on bare single-char keys.
 */
export function resolveShortcut(keys) {
  const { modifiers, keyTok } = parseCombo(keys);
  const resolved = resolveKey(keyTok, modifiers.length > 0);
  const mod = modifiers.reduce((m, name) => m | MOD_BITS[name], 0);
  return { modifiers, mod, key: resolved.key, code: resolved.code, vk: resolved.vk };
}

/**
 * Send a keyboard shortcut to TradingView Desktop.
 *
 * target 'chart' → the chart renderer (chart hotkeys: /, Alt+*, Ctrl+S, …)
 * target 'app'   → the shell window that owns the tab strip (Ctrl+T/W/PgUp/PgDn,
 *                  Ctrl+1-9, Ctrl+Tab, Ctrl+,) — these do nothing sent to 'chart'.
 *
 * Bare single alphanumeric / punctuation keys are refused (they hijack the
 * chart). Named keys and any modified combo are allowed.
 */
export async function sendShortcut({ keys, target = 'chart' }) {
  const { modifiers, mod, key, code, vk } = resolveShortcut(keys);
  const resolved = { key, code, vk };

  const down = {
    type: 'rawKeyDown', modifiers: mod, key: resolved.key,
    code: resolved.code, windowsVirtualKeyCode: resolved.vk, nativeVirtualKeyCode: resolved.vk,
  };
  const up = { ...down, type: 'keyUp' };

  if (target === 'app') {
    await withShellClient(async (c) => {
      // The shell renderer only handles the keystroke when it's the focused
      // target — bringToFront needs the Page domain enabled first.
      await c.Page.enable().catch(() => {});
      await c.Page.bringToFront().catch(() => {});
      await c.Input.dispatchKeyEvent(down);
      await c.Input.dispatchKeyEvent(up);
    });
  } else {
    const c = await getClient();
    // The chart renderer only handles the keystroke when its tab is frontmost.
    await c.Page.bringToFront().catch(() => {});
    await c.Input.dispatchKeyEvent(down);
    await c.Input.dispatchKeyEvent(up);
  }

  return {
    success: true,
    keys,
    target,
    resolved: { modifiers, key: resolved.key, code: resolved.code },
  };
}

export async function click({ by, value }) {
  const escaped = JSON.stringify(value);
  const result = await evaluate(`
    (function() {
      var by = ${JSON.stringify(by)};
      var value = ${escaped};
      var el = null;
      if (by === 'aria-label') el = document.querySelector('[aria-label="' + value.replace(/"/g, '\\\\"') + '"]');
      else if (by === 'data-name') el = document.querySelector('[data-name="' + value.replace(/"/g, '\\\\"') + '"]');
      else if (by === 'text') {
        var candidates = document.querySelectorAll('button, a, [role="button"], [role="menuitem"], [role="tab"]');
        for (var i = 0; i < candidates.length; i++) {
          var text = candidates[i].textContent.trim();
          if (text === value || text.toLowerCase() === value.toLowerCase()) { el = candidates[i]; break; }
        }
      } else if (by === 'class-contains') el = document.querySelector('[class*="' + value.replace(/"/g, '\\\\"') + '"]');
      if (!el) return { found: false };
      el.click();
      return { found: true, tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().substring(0, 80), aria_label: el.getAttribute('aria-label') || null, data_name: el.getAttribute('data-name') || null };
    })()
  `);
  if (!result || !result.found) throw new Error('No matching element found for ' + by + '="' + value + '"');
  return { success: true, clicked: result };
}

export async function openPanel({ panel, action }) {
  const isBottomPanel = panel === 'pine-editor' || panel === 'strategy-tester';
  if (isBottomPanel) {
    const widgetName = panel === 'pine-editor' ? 'pine-editor' : 'backtesting';
    // bwb.isVisible() is the reactive ground truth for the bottom bar; combine it
    // with a check that THIS panel's content is actually on screen. A bare
    // element-presence check lies -- the monaco element stays mounted (just
    // collapsed) after the panel closes, so it alone reports a stale "open".
    const readState = `
      (function() {
        var panel = ${JSON.stringify(panel)};
        var bwb = window.TradingView && window.TradingView.bottomWidgetBar;
        if (!bwb) return null;
        var barOpen;
        try { barOpen = !!bwb.isVisible().value(); } catch (e) {
          var bottomArea = document.querySelector('[class*="layout__area--bottom"]');
          barOpen = !!(bottomArea && bottomArea.offsetHeight > 50);
        }
        if (!barOpen) return false;
        if (panel === 'pine-editor') {
          var m = document.querySelector('.monaco-editor.pine-editor-monaco');
          return !!(m && m.offsetParent);
        }
        if (panel === 'strategy-tester') {
          var sp = document.querySelector('[data-name="backtesting"]')
            || document.querySelector('[class*="strategyReport"]');
          return !!(sp && sp.offsetParent);
        }
        return barOpen;
      })()`;
    const wasOpen = await evaluate(readState);
    if (wasOpen === null) throw new Error('bottomWidgetBar not available');

    const wantOpen = action === 'open' ? true : action === 'close' ? false : !wasOpen;
    if (wantOpen !== wasOpen) {
      await evaluate(`
        (function() {
          var bwb = window.TradingView.bottomWidgetBar;
          var panel = ${JSON.stringify(panel)};
          var widgetName = ${JSON.stringify(widgetName)};
          if (${wantOpen}) {
            if (panel === 'pine-editor' && typeof bwb.activateScriptEditorTab === 'function') bwb.activateScriptEditorTab();
            else if (typeof bwb.showWidget === 'function') bwb.showWidget(widgetName);
          } else {
            // try each close API this build might expose, in order of specificity
            if (typeof bwb.hideWidget === 'function') bwb.hideWidget(widgetName);
            else if (typeof bwb.hide === 'function') bwb.hide();
            else if (typeof bwb.close === 'function') bwb.close();
          }
        })()
      `);
    }

    // The bar animates; poll isVisible() until it settles or ~1s elapses.
    let isOpen = wasOpen;
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 100));
      isOpen = await evaluate(readState);
      if (isOpen === wantOpen) break;
    }
    const performed = isOpen === wasOpen ? 'no_change' : isOpen ? 'opened' : 'closed';
    return { success: true, panel, action, was_open: wasOpen, is_open: isOpen, performed };
  } else {
    // Newer TV builds renamed the right-rail buttons (watchlist is now
    // data-name="base", aria "Watchlist, details, and news"; alerts is
    // data-name="alerts") — keep legacy selectors as fallbacks.
    const selectorMap = {
      'watchlist': { dataNames: ['base-watchlist-widget-button', 'base'], ariaLabels: ['Watchlist', 'Watchlist, details, and news'] },
      'alerts': { dataNames: ['alerts-button', 'alerts'], ariaLabels: ['Alerts'] },
      'trading': { dataNames: ['trading-button'], ariaLabels: ['Trading Panel'] },
    };
    const sel = selectorMap[panel];
    const result = await evaluate(`
      (function() {
        var dataNames = ${JSON.stringify(sel.dataNames)};
        var ariaLabels = ${JSON.stringify(sel.ariaLabels)};
        var action = ${JSON.stringify(action)};
        var btn = null;
        for (var d = 0; d < dataNames.length && !btn; d++) btn = document.querySelector('[data-name="' + dataNames[d] + '"]');
        for (var a = 0; a < ariaLabels.length && !btn; a++) btn = document.querySelector('[aria-label="' + ariaLabels[a] + '"]');
        if (!btn) return { error: 'Button not found for panel: ' + ${JSON.stringify(panel)} };
        var isActive = btn.getAttribute('aria-pressed') === 'true' || btn.classList.contains('isActive') || btn.classList.toString().indexOf('active') !== -1 || btn.classList.toString().indexOf('Active') !== -1;
        var rightArea = document.querySelector('[class*="layout__area--right"]');
        var sidebarOpen = !!(rightArea && rightArea.offsetWidth > 50);
        var isOpen = isActive && sidebarOpen;
        var performed = 'none';
        if (action === 'open' && !isOpen) { btn.click(); performed = 'opened'; }
        else if (action === 'close' && isOpen) { btn.click(); performed = 'closed'; }
        else if (action === 'toggle') { btn.click(); performed = isOpen ? 'closed' : 'opened'; }
        else { performed = isOpen ? 'already_open' : 'already_closed'; }
        return { was_open: isOpen, performed: performed };
      })()
    `);
    if (result && result.error) throw new Error(result.error);
    return { success: true, panel, action, was_open: result?.was_open ?? false, performed: result?.performed ?? 'unknown' };
  }
}

export async function fullscreen() {
  const result = await evaluate(`
    (function() {
      var btn = document.querySelector('[data-name="header-toolbar-fullscreen"]');
      if (!btn) return { found: false };
      btn.click();
      return { found: true };
    })()
  `);
  if (!result || !result.found) throw new Error('Fullscreen button not found');
  return { success: true, action: 'fullscreen_toggled' };
}

export async function layoutList() {
  const layouts = await evaluateAsync(`
    new Promise(function(resolve) {
      try {
        window.TradingViewApi.getSavedCharts(function(charts) {
          if (!charts || !Array.isArray(charts)) { resolve({layouts: [], source: 'internal_api', error: 'getSavedCharts returned no data'}); return; }
          var result = charts.map(function(c) { return { id: c.id || c.chartId || null, name: c.name || c.title || 'Untitled', symbol: c.symbol || null, resolution: c.resolution || null, modified: c.timestamp || c.modified || null }; });
          resolve({layouts: result, source: 'internal_api'});
        });
        setTimeout(function() { resolve({layouts: [], source: 'internal_api', error: 'getSavedCharts timed out'}); }, 5000);
      } catch(e) { resolve({layouts: [], source: 'internal_api', error: e.message}); }
    })
  `);
  return { success: true, layout_count: layouts?.layouts?.length || 0, source: layouts?.source, layouts: layouts?.layouts || [], error: layouts?.error };
}

export async function layoutSwitch({ name }) {
  const escaped = JSON.stringify(name);
  const result = await evaluateAsync(`
    new Promise(function(resolve) {
      try {
        var target = ${escaped};
        if (/^\\d+$/.test(target)) { window.TradingViewApi.loadChartFromServer(target); resolve({success: true, method: 'loadChartFromServer', id: target, source: 'internal_api'}); return; }
        window.TradingViewApi.getSavedCharts(function(charts) {
          if (!charts || !Array.isArray(charts)) { resolve({success: false, error: 'getSavedCharts returned no data', source: 'internal_api'}); return; }
          var match = null;
          for (var i = 0; i < charts.length; i++) { var cname = charts[i].name || charts[i].title || ''; if (cname === target || cname.toLowerCase() === target.toLowerCase()) { match = charts[i]; break; } }
          if (!match) { for (var j = 0; j < charts.length; j++) { var cn = (charts[j].name || charts[j].title || '').toLowerCase(); if (cn.indexOf(target.toLowerCase()) !== -1) { match = charts[j]; break; } } }
          if (!match) { resolve({success: false, error: 'Layout "' + target + '" not found.', source: 'internal_api'}); return; }
          var chartId = match.id || match.chartId;
          window.TradingViewApi.loadChartFromServer(chartId);
          resolve({success: true, method: 'loadChartFromServer', id: chartId, name: match.name || match.title, source: 'internal_api'});
        });
        setTimeout(function() { resolve({success: false, error: 'getSavedCharts timed out', source: 'internal_api'}); }, 5000);
      } catch(e) { resolve({success: false, error: e.message, source: 'internal_api'}); }
    })
  `);
  if (!result?.success) throw new Error(result?.error || 'Unknown error switching layout');

  // Handle "unsaved changes" confirmation dialog
  await new Promise(r => setTimeout(r, 500));
  const dismissed = await evaluate(`
    (function() {
      var btns = document.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var text = btns[i].textContent.trim();
        if (/open anyway|don't save|discard/i.test(text)) {
          btns[i].click();
          return true;
        }
      }
      return false;
    })()
  `);

  if (dismissed) await new Promise(r => setTimeout(r, 1000));
  return { success: true, layout: result.name || name, layout_id: result.id, source: result.source, action: 'switched', unsaved_dialog_dismissed: dismissed };
}

export async function keyboard({ key, modifiers }) {
  const c = await getClient();
  let mod = 0;
  if (modifiers) {
    if (modifiers.includes('alt')) mod |= 1;
    if (modifiers.includes('ctrl')) mod |= 2;
    if (modifiers.includes('meta')) mod |= 4;
    if (modifiers.includes('shift')) mod |= 8;
  }
  const keyMap = {
    'Enter': { code: 'Enter', vk: 13 }, 'Escape': { code: 'Escape', vk: 27 }, 'Tab': { code: 'Tab', vk: 9 },
    'Backspace': { code: 'Backspace', vk: 8 }, 'Delete': { code: 'Delete', vk: 46 },
    'ArrowUp': { code: 'ArrowUp', vk: 38 }, 'ArrowDown': { code: 'ArrowDown', vk: 40 },
    'ArrowLeft': { code: 'ArrowLeft', vk: 37 }, 'ArrowRight': { code: 'ArrowRight', vk: 39 },
    'Space': { code: 'Space', vk: 32 }, 'Home': { code: 'Home', vk: 36 }, 'End': { code: 'End', vk: 35 },
    'PageUp': { code: 'PageUp', vk: 33 }, 'PageDown': { code: 'PageDown', vk: 34 },
    'F1': { code: 'F1', vk: 112 }, 'F2': { code: 'F2', vk: 113 }, 'F5': { code: 'F5', vk: 116 },
  };
  const mapped = keyMap[key] || { code: 'Key' + key.toUpperCase(), vk: key.toUpperCase().charCodeAt(0) };
  await c.Input.dispatchKeyEvent({ type: 'keyDown', modifiers: mod, key, code: mapped.code, windowsVirtualKeyCode: mapped.vk });
  await c.Input.dispatchKeyEvent({ type: 'keyUp', key, code: mapped.code });
  return { success: true, key, modifiers: modifiers || [] };
}

export async function typeText({ text }) {
  const c = await getClient();
  await c.Input.insertText({ text });
  return { success: true, typed: text.substring(0, 100), length: text.length };
}

export async function hover({ by, value }) {
  const coords = await evaluate(`
    (function() {
      var by = ${JSON.stringify(by)};
      var value = ${JSON.stringify(value)};
      var el = null;
      if (by === 'aria-label') {
        el = document.querySelector('[aria-label="' + value.replace(/"/g, '\\\\"') + '"]');
        if (!el) el = document.querySelector('[aria-label*="' + value.replace(/"/g, '\\\\"') + '"]');
      }
      else if (by === 'data-name') el = document.querySelector('[data-name="' + value.replace(/"/g, '\\\\"') + '"]');
      else if (by === 'text') {
        var candidates = document.querySelectorAll('button, a, [role="button"], [role="menuitem"], [role="tab"], span, div');
        for (var i = 0; i < candidates.length; i++) { var text = candidates[i].textContent.trim(); if (text === value || text.toLowerCase() === value.toLowerCase()) { el = candidates[i]; break; } }
      } else if (by === 'class-contains') el = document.querySelector('[class*="' + value.replace(/"/g, '\\\\"') + '"]');
      if (!el) return null;
      var rect = el.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, tag: el.tagName.toLowerCase() };
    })()
  `);
  if (!coords) throw new Error('Element not found for ' + by + '="' + value + '"');
  const c = await getClient();
  await c.Input.dispatchMouseEvent({ type: 'mouseMoved', x: coords.x, y: coords.y });
  return { success: true, hovered: { by, value, tag: coords.tag, x: coords.x, y: coords.y } };
}

export async function scroll({ direction, amount }) {
  const c = await getClient();
  const px = amount || 300;
  const center = await evaluate(`
    (function() {
      var el = document.querySelector('[data-name="pane-canvas"]') || document.querySelector('[class*="chart-container"]') || document.querySelector('canvas');
      if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      var rect = el.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()
  `);
  let deltaX = 0, deltaY = 0;
  if (direction === 'up') deltaY = -px; else if (direction === 'down') deltaY = px;
  else if (direction === 'left') deltaX = -px; else if (direction === 'right') deltaX = px;
  await c.Input.dispatchMouseEvent({ type: 'mouseWheel', x: center.x, y: center.y, deltaX, deltaY });
  return { success: true, direction, amount: px };
}

export async function mouseClick({ x, y, button, double_click }) {
  const c = await getClient();
  const btn = button === 'right' ? 'right' : button === 'middle' ? 'middle' : 'left';
  const btnNum = btn === 'right' ? 2 : btn === 'middle' ? 1 : 0;
  await c.Input.dispatchMouseEvent({ type: 'mouseMoved', x, y });
  await c.Input.dispatchMouseEvent({ type: 'mousePressed', x, y, button: btn, buttons: btnNum, clickCount: 1 });
  await c.Input.dispatchMouseEvent({ type: 'mouseReleased', x, y, button: btn });
  if (double_click) {
    await new Promise(r => setTimeout(r, 50));
    await c.Input.dispatchMouseEvent({ type: 'mousePressed', x, y, button: btn, buttons: btnNum, clickCount: 2 });
    await c.Input.dispatchMouseEvent({ type: 'mouseReleased', x, y, button: btn });
  }
  return { success: true, x, y, button: btn, double_click: !!double_click };
}

export async function findElement({ query, strategy }) {
  const strat = strategy || 'text';
  const results = await evaluate(`
    (function() {
      var query = ${JSON.stringify(query)};
      var strategy = ${JSON.stringify(strat)};
      var results = [];
      if (strategy === 'css') {
        var els = document.querySelectorAll(query);
        for (var i = 0; i < Math.min(els.length, 20); i++) {
          var rect = els[i].getBoundingClientRect();
          results.push({ tag: els[i].tagName.toLowerCase(), text: (els[i].textContent || '').trim().substring(0, 80), aria_label: els[i].getAttribute('aria-label') || null, data_name: els[i].getAttribute('data-name') || null, x: rect.x, y: rect.y, width: rect.width, height: rect.height, visible: els[i].offsetParent !== null });
        }
      } else if (strategy === 'aria-label') {
        var els = document.querySelectorAll('[aria-label*="' + query.replace(/"/g, '\\\\"') + '"]');
        for (var i = 0; i < Math.min(els.length, 20); i++) {
          var rect = els[i].getBoundingClientRect();
          results.push({ tag: els[i].tagName.toLowerCase(), text: (els[i].textContent || '').trim().substring(0, 80), aria_label: els[i].getAttribute('aria-label') || null, data_name: els[i].getAttribute('data-name') || null, x: rect.x, y: rect.y, width: rect.width, height: rect.height, visible: els[i].offsetParent !== null });
        }
      } else {
        var all = document.querySelectorAll('button, a, [role="button"], [role="menuitem"], [role="tab"], input, select, label, span, div, h1, h2, h3, h4');
        for (var i = 0; i < all.length; i++) {
          var text = all[i].textContent.trim();
          if (text.toLowerCase().indexOf(query.toLowerCase()) !== -1 && text.length < 200) {
            var rect = all[i].getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              results.push({ tag: all[i].tagName.toLowerCase(), text: text.substring(0, 80), aria_label: all[i].getAttribute('aria-label') || null, data_name: all[i].getAttribute('data-name') || null, x: rect.x, y: rect.y, width: rect.width, height: rect.height, visible: all[i].offsetParent !== null });
              if (results.length >= 20) break;
            }
          }
        }
      }
      return results;
    })()
  `);
  return { success: true, query, strategy: strat, count: results?.length || 0, elements: results || [] };
}

export async function uiEvaluate({ expression }) {
  const result = await evaluate(expression);
  return { success: true, result };
}
