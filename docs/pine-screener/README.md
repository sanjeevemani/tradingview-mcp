# Pine Screener — feature reference + automation

TradingView's **Pine Screener** runs one indicator across every symbol in a
watchlist and returns the indicator's plot/output values as sortable, filterable
columns. Beta as of 2026-08.

Verified end-to-end against the live Desktop app (3.4.0.8149) on 2026-08-28 by
driving it over CDP. Screenshots of every step were reviewed. Where the current
UI differs from TradingView's 2024 tutorial video (`hllVOzIMxHs`), this doc
follows the current UI.

Concise version for agents: [`skills/pine-screener/SKILL.md`](../../skills/pine-screener/SKILL.md).

---

## 1. What it is

- Separate page (`https://www.tradingview.com/pine-screener/`), **not** a chart
  tab. In the desktop app it opens as its own tab from the landing-page
  **Screeners · Pine** tile.
- Left panel = the screener table. Right panel = a normal watchlist widget.
- Same calculation engine as a chart indicator — the output is just rendered as a
  table instead of a plot.

## 2. Access

| Context | Path |
|---|---|
| Web | tradingview.com → Products → Screeners → Pine |
| Desktop app | new tab (`+` / Ctrl+T) → **Screeners · Pine** tile |

## 3. Prerequisites

### Watchlist
Runs on the watchlist selected top-left (`futures ▾`). Build it via *Watchlist
details and news* → `+` for symbols, or the watchlist dropdown → *Import list*
for a bulk symbol file. Mixed asset classes allowed.

### Indicator
Click **"Add indicator"** (next to the watchlist selector). Opens an
**"Indicators"** dialog:

| Group | Items |
|---|---|
| PERSONAL | Favorites (default view), My scripts, Purchased |
| BUILT-IN | Technicals |
| COMMUNITY | Editors' picks, Top, Trending, Store |

Plus a Search box. Any of these is selectable here — favoriting on a chart (star
icon) only populates the Favorites list, it is not a required step.

> Video says "Choose indicator" and implies favorites-only. Both changed.

## 4. Workflow (verified step by step)

| # | Action | Result |
|---|---|---|
| 1 | Select watchlist → **Add indicator** → pick e.g. *Relative Strength Index* | dialog closes, toolbar appears |
| 2 | — | columns auto-added (RSI, RSI-based MA 1/2, RSI Upper/Middle/Lower Band, RSI Extreme High/Low). **Not populated** — computed cols show `—`, band cols show static config values |
| 3 | inspect toolbar | `watchlist ▾ · indicator name · 1D pill · ⚙ gear · RSI ▾ · Midline Plot ▾ · Above RSI Plot ▾ · Below RSI Plot ▾ · Regular Bullish ▾ · …Label ▾ · Regular Bearish ▾ · …Divergence ▾`; row 2: `RSI-based MA 1 ▾ · RSI-based MA 2 ▾ · + · Scan` |
| 4 | click **Scan** | computed columns fill (RSI 50.56, RSI-based MA 54.94, …), 115 symbols |
| 5 | click `RSI ▾` | menu: **Manual setup…** / **Remove** |
| 6 | **Manual setup…** | panel: operator dropdown (**Above**/Below/…), value-type dropdown (**Value**/…), number field, **Cancel** / **Apply** |
| 7 | set `55`, **Apply** | dropdown now reads `RSI › 55`; toast **"Rescan to update the results"** + **Rescan** button; list still 115 (stale) |
| 8 | click **Rescan** | list → **31 symbols**, all RSI > 55 |
| 9 | click **`+`** (row 2, left of Scan) | menu: **Plots** (submenu) / **Alert conditions** |

- **Plots** = every indicator parameter you can add as a filter (for plots not
  already a toolbar dropdown).
- **Alert conditions** = the indicator's alert conditions (e.g. RSI regular
  bullish/bearish divergence) as screenable criteria.

### Controls detail

- **`1D` pill** — timeframe the indicator is computed on (1 min … 1 month).
- **⚙ gear** — settings dialog identical to the chart indicator's (length, MA
  type, source, std dev, …).
- Column headers sort. Columns can be added/removed like any TV screener.
- Swap indicator = remove it, add another.
- **Every settings/filter change requires a Scan / Rescan** to take effect.

> Video shows filter dropdowns on the column headers; they are in the toolbar.

## 5. Automating it over CDP

The screener page is a CDP page target the chart-bound MCP tools never attach to.
Reaching and driving it:

1. **Open a tab** — `Input.dispatchKeyEvent` Ctrl+T (`modifiers: 2`) against the
   **shell window** target (the `app/window/index.html` page whose DOM contains
   the tab strip). Ctrl+T against the *chart* target does nothing — new-tab is an
   Electron menu accelerator there — but the shell renderer has a page-level
   handler that responds to injected keys.
2. **Navigate it** — `Page.navigate` the new tab's target to the screener URL.
   Browser-initiated, so it does **not** fire the app's `will-navigate`
   interception (which blocks `window.location.assign` / link clicks).
3. **Track the target** — the target id may swap on the `file://` → `https://`
   transition; poll `/json/list` for the `pine-screener` URL, then attach.
4. **Drive it** — `Runtime.evaluate` for reads/locating elements; **real
   `Input.dispatchMouseEvent`** (mouseMoved → mousePressed → mouseReleased at the
   element's `getBoundingClientRect` centre) for clicks. Synthetic
   `element.click()` does **not** fire the React menus (Manual setup, the `+`
   menu, Apply).

Dead ends: `window.open` (blocked), `location.assign` (intercepted), Ctrl+T into
the chart target, `Target.createTarget` (orphan target, no tab).

### Not yet an MCP tool

Suggested implementation (Fable): add a `url` option to `tab_new` in
[`src/core/tab.js`](../../src/core/tab.js) — run the existing shell-click path to
get a landing target, then `Page.navigate` + target-swap poll + `reconnectTo`
instead of the layout-picker branch (~25 lines, reuses `withShell`,
`findLandingTarget`, the swap loop). Also replace the stale
`[class*="create-new-tab"]` selector (verified on Desktop 3.1.0, broken on 3.4.0)
with a resilient finder.
