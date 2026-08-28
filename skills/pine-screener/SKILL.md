---
name: pine-screener
description: How TradingView's Pine Screener works — run any indicator across a watchlist and filter its output as columns. Use when the user mentions the Pine Screener, screening a watchlist with a custom/community indicator, or "scan my watchlist with <indicator>".
---

# Pine Screener

TradingView feature (beta as of 2026-08). Runs one indicator across every symbol
in a watchlist and returns the indicator's plot/output values as sortable,
filterable columns.

Verified end-to-end against the live app 2026-08-28 (Desktop 3.4.0). Where the
current UI differs from TradingView's 2024 tutorial video (`hllVOzIMxHs`), the
notes below reflect the current UI.

## Access

- **Web:** tradingview.com → Products → Screeners → Pine
- **Desktop app:** new tab (`+` / Ctrl+T) → **Screeners · Pine** tile on the
  landing page. Runs as its own page, *not* inside a chart tab.

## Two prerequisites

1. **A watchlist.** The screener runs on the watchlist picked in the top-left
   selector (shows e.g. `futures ▾`). Build via *Watchlist details and news* →
   `+` to add symbols, or the watchlist dropdown → *Import list* to bulk-load a
   symbol file. Can mix equities, crypto, forex, futures, commodities.
2. **An indicator.** Click **"Add indicator"** (top-left, next to the watchlist
   selector). Opens an **"Indicators"** dialog with a left nav:
   - **PERSONAL** — Favorites (default view), My scripts, Purchased
   - **BUILT-IN** — Technicals
   - **COMMUNITY** — Editors' picks, Top, Trending, Store
   - plus a Search box
   You can pick from any of these here. Favoriting an indicator on a chart (its
   star icon) just adds it to the Favorites list — it is one route, not required.

## Workflow

1. Select watchlist → **Add indicator** → pick one (e.g. Relative Strength Index).
2. The dialog closes and a toolbar appears. Columns auto-populate with that
   indicator's plots/outputs (RSI → RSI, RSI-based MA 1/2, RSI Upper/Middle/Lower
   Band, RSI Extreme High/Low). **Data is not filled in yet** — band columns show
   static config values, computed columns show `—`.
3. Toolbar controls, left to right:
   - watchlist selector · indicator name · **timeframe pill** (e.g. `1D`, click
     to change 1 min … 1 month — changes the interval the indicator is computed
     on) · **settings gear ⚙** (same settings dialog as the chart's version of
     the indicator: length, MA type, source, etc.)
   - then one **dropdown per plot/output** (`RSI ▾`, `Midline Plot ▾`,
     `Above RSI Plot ▾`, divergence conditions, …) — these are the filters.
   - second row: extra plot dropdowns · **`+`** · **Scan**
4. Click **Scan** → computed columns fill in (RSI 50.56, RSI-based MA 54.94, …).
5. **Filter:** click a plot dropdown (e.g. `RSI ▾`) → **Manual setup…**
   (the other option is *Remove*). The Manual setup panel:
   - operator dropdown (**Above** / Below / …)
   - value-type dropdown (**Value** / … — compare against a number or another plot)
   - number field
   - **Cancel** / **Apply**
   After **Apply**, the dropdown shows the condition (`RSI › 55`) and a toast
   appears: **"Rescan to update the results"** with a **Rescan** button. The list
   does not filter until you rescan.
6. Click **Rescan** → list narrows to matches (115 → 31 for RSI Above 55).
7. **`+`** (second row, left of Scan) opens a menu:
   - **Plots** — every indicator parameter you can add as a filter (use when a
     plot isn't already shown as a dropdown)
   - **Alert conditions** — the indicator's alert conditions (e.g. RSI regular
     bullish/bearish divergence) as screenable criteria
8. **Sort** by any column header; add/remove columns like any TV screener.
   Swap the indicator by removing it and adding another.

## Mental model

Changing the timeframe pill or settings gear is identical to changing them on the
chart — same calc engine, output shown as a screener table instead of a plot.
Every settings/filter change needs a **Scan / Rescan** to take effect.

## Automating it (this MCP)

The Pine Screener page is a separate CDP target the MCP's chart-bound tools never
attach to. To reach it programmatically:
1. `Input.dispatchKeyEvent` Ctrl+T (modifiers:2) against the **shell window**
   target (the `app/window/index.html` page whose DOM has the tab strip) — opens
   a new tab. (Ctrl+T against the chart target does nothing — it's an Electron
   accelerator; but the shell renderer has a page-level handler that works.)
2. `Page.navigate` that new tab's target to
   `https://www.tradingview.com/pine-screener/` — browser-initiated, so it
   bypasses the app's `will-navigate` interception.
3. Poll `/json/list` for the `pine-screener` target, then drive it with
   `Runtime.evaluate` + `Input.dispatchMouseEvent`. React menus need real
   `Input.dispatchMouseEvent` (mousePressed/mouseReleased) — synthetic
   `element.click()` does not fire them.

Not currently wired into an MCP tool.
