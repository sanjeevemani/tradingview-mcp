# TradingView Desktop — keyboard shortcuts

Compiled 2026-08-28 from TradingView's official docs + cross-referenced aggregators
(see Sources). Windows/Linux keys shown; on macOS `Ctrl`→`Cmd` and `Alt`→`Option`
unless noted. The in-app list is under the **?** (help) icon → *Keyboard shortcuts*,
or the top-left hamburger → *Keyboard shortcuts*. Shortcuts are user-customisable
in Settings → Hotkeys.

---

## Application / window / tab  (desktop app only)

| Action | Windows/Linux | macOS |
|---|---|---|
| Open Settings dialog | `Ctrl + ,` | `Cmd + ,` |
| New tab | `Ctrl + T` | `Cmd + T` |
| Duplicate tab | `Ctrl + U` | `Cmd + U` |
| New window | `Ctrl + N` | `Cmd + N` |
| Reload tab | `Ctrl + R` / `F5` | `Cmd + R` |
| Close window/tab | `Ctrl + W` | `Cmd + W` |
| Reopen last closed tab/window | `Shift + Ctrl + T` | `Shift + Cmd + T` |
| Next / previous tab | `Ctrl + PgDn` / `PgUp`  ·  `Ctrl + Tab` / `Ctrl + Shift + Tab` | `Cmd + PgDn` / `PgUp`  ·  `Ctrl + Tab` / `Ctrl + Shift + Tab` |
| Go to tab 1–8 | `Ctrl + 1`…`8` | `Cmd + 1`…`8` |
| Go to rightmost tab | `Ctrl + 9` | `Cmd + 9` |
| Quit, preserving window/tab layout | `Shift + Ctrl + Q` | `Cmd + Q` |

## Chart navigation

| Action | Key |
|---|---|
| Open indicators dialog | `/` |
| Load chart layout | `.` |
| Save chart layout | `Ctrl + S` |
| Symbol search | start typing any letter, or `Double-Shift` |
| Change interval | type a number, then `Enter` (e.g. `15↵`); or `,` then value |
| Move 1 bar left / right | `←` / `→` |
| Jump further left / right | `Ctrl + ←` / `Ctrl + →` |
| Scroll to most recent bar | `End` |
| Undo / redo | `Ctrl + Z` / `Ctrl + Y` |
| Switch active chart (multi-chart layout) | `Tab` / `Shift + Tab` |
| Toggle maximise chart in layout | `Alt + Enter` |
| Toggle maximise pane | double-click the pane |
| Focused zoom | `Ctrl + mouse wheel` |

## Alerts & annotations

| Action | Key |
|---|---|
| Create alert | `Alt + A` |
| Go to date | `Alt + G` |
| Add text note | `Alt + N` |
| Take snapshot | `Alt + S` |
| Reset chart | `Alt + R` |
| Add symbol to watchlist | `Alt + W` |

## Price-scale

| Action | Key |
|---|---|
| Invert scale | `Alt + I` |
| Logarithmic scale on/off | `Alt + L` |
| Percent scale on/off | `Alt + P` |

## Drawing tools

| Action | Key |
|---|---|
| Trend line | `Alt + T` |
| Horizontal line | `Alt + H` |
| Vertical line | `Alt + V` |
| Cross line | `Alt + C` |
| Fib retracement | `Alt + F` |
| Constrain to square / circle / 45° | hold `Shift` while drawing rectangle / ellipse / trend line |
| Copy / paste selected object | `Ctrl + C` / `Ctrl + V` |
| Clone drawing | `Ctrl + drag` |
| Multi-select drawings | `Ctrl + click` |
| Move drawing on one axis | `Shift + drag` |
| Temporary magnet mode | `Shift` while dragging |
| Partial erase | `Ctrl` + eraser |
| Delete selected object | `Delete` / `Backspace` |
| Hide all drawings | `Ctrl + Alt + H` |
| Measure tool | `Shift + click` on the chart |

## Watchlist & screener

| Action | Key |
|---|---|
| Next / previous symbol | `↓` (or `Space`) / `↑` (or `Shift + Space`) |
| Flag / unflag symbol | `Alt + Enter` |
| Select all symbols | `Ctrl + A` |
| Extend selection to next / previous | `Shift + ↓` / `Shift + ↑` |

> Sources disagree on select-next (`Shift + ↓` vs `Ctrl + ↓`) — verify in-app if it matters.

## Bar replay

| Action | Key |
|---|---|
| Play / pause | `Shift + ↓` |
| Step forward | `Shift + →` |

## Pine Editor

| Action | Key |
|---|---|
| New script | `Ctrl + I` |
| Save script | `Ctrl + S` |
| Open script | `Ctrl + O` |
| Add script to chart | `Ctrl + Enter` |
| Open Pine reference for symbol under cursor | `Ctrl + click` |
| Toggle console | `` Ctrl + ` `` |
| Autocomplete | `Ctrl + Space` |
| Toggle line/block comment | `Ctrl + /` |
| Indent right / left | `Tab` / `Shift + Tab`  (or `Ctrl + ]` / `Ctrl + [`) |
| Remove line | `Ctrl + D` |
| Move lines up / down | `Alt + ↑` / `Alt + ↓` |
| Copy lines up / down | `Alt + Shift + ↑` / `Alt + Shift + ↓` |
| Add cursor above / below | `Ctrl + Alt + ↑` / `Ctrl + Alt + ↓` |
| Word left / right | `Ctrl + ←` / `Ctrl + →` |
| Delete word left / right | `Ctrl + Backspace` / `Ctrl + Delete` |
| Delete to line start / end | `Alt + Backspace` / `Alt + Delete` |
| Line start / end | `Home` / `End` |
| Document start / end | `Ctrl + Home` / `Ctrl + End` |
| Select to line start / end | `Shift + Home` / `Shift + End` |
| Select line up / down | `Shift + ↑` / `Shift + ↓` |

## Trading (DOM / chart)

| Action | Key |
|---|---|
| Market buy | `Shift + B` |
| Market sell | `Shift + S` |
| Limit order | click a DOM price cell |
| Stop order | `Ctrl + click` a DOM price cell |

---

## Driving shortcuts over CDP (this MCP)

Use the **`send_shortcut`** tool:

```
send_shortcut { keys: "Ctrl+T", target: "app" }     # new tab
send_shortcut { keys: "/",       target: "chart" }   # -> refused: bare key
send_shortcut { keys: "Alt+H",   target: "chart" }   # horizontal line tool
send_shortcut { keys: "Escape",  target: "chart" }   # named key, ok bare
```

- `target: "app"` routes to the **shell window** (tab/window shortcuts).
- `target: "chart"` (default) routes to the **chart** renderer.
- Bare single letter/number/punctuation keys are **refused** — they type into
  the chart (symbol search / interval change / dialog). Use a modifier or a
  named key (`Escape`, `Enter`, `ArrowDown`, `PageUp`, `F5`, …).

### Smoke test (2026-08-28, via the MCP tool)

| Shortcut | Works? |
|---|---|
| bare `b` / `/` | ✅ refused with a clear error |
| `Escape` (chart) | ✅ closes dialogs |
| `Alt+G`, `/`, `.` (chart) | ✅ open their dialogs |
| `Ctrl+1`–`Ctrl+9` (app) | ✅ jump to that tab |
| `Ctrl+Tab`, `Ctrl+PageDown`/`Up` (app) | ❌ do **not** switch — synthetic Ctrl+Tab isn't honoured; use `Ctrl+1`–`9` |
| `Alt+H` and other **drawing-tool** hotkeys (chart) | ❌ don't arm the tool — the handler needs element-level focus CDP injection can't give. Use `draw_shape` instead. |

Rule of thumb: **dialog-opening** and **tab-number** shortcuts work; **stateful
tool/mode** shortcuts (drawing tools, `Ctrl+Tab`) don't. For those, use the
dedicated MCP tools (`draw_shape`, `tab_switch`).

### Why the target matters

Verified 2026-08-28 (Desktop 3.4.0). TradingView Desktop routes shortcuts through
**web content**, not native OS menu accelerators — but each shortcut is only
handled by *one* window's renderer, so the keystroke must reach the right page:

| Shortcut group | Handled by |
|---|---|
| App / window / **tab** management (`Ctrl+T`, `Ctrl+W`, `Ctrl+PgUp/PgDn`, `Ctrl+1-9`, `Ctrl+Shift+Tab`) | the **shell window** (`app/window/index.html`, holds the tab strip) → `target: "app"` |
| Chart hotkeys (`/`, `Alt+*`, arrows, `Ctrl+S`, …) | the **chart** page → `target: "chart"` |
| Pine Editor hotkeys | the chart page, editor focused → `target: "chart"` |

`Input.dispatchKeyEvent` needs `{ modifiers, key, code, windowsVirtualKeyCode }`
(Ctrl = modifiers `2`, Shift `8`, Alt `1`). For letter/number/`.` keys also send a
`char` event (`text`, `unmodifiedText`) or chart hotkeys may not register.

### Test-run results (2026-08-28, isolated scratch layout)

| Shortcut | Target | Result |
|---|---|---|
| `Ctrl+T` / `Ctrl+W` / `Ctrl+Shift+Tab` / `Ctrl+1` / `Ctrl+3` / `Ctrl+PgUp` / `Ctrl+PgDn` | shell | **works** — tab created / closed / switched |
| `Ctrl+T` | chart | no-op (wrong renderer) |
| `/` | chart | **works** — Indicators dialog |
| `.` | chart | **works** — Layouts dialog |
| `Alt+G` | chart | **works** — Go-to-date dialog |
| `Alt+N` | chart | **works** — Notes panel opens |
| `Alt+T` / `Alt+H` / `Alt+V` / `Alt+C` / `Alt+F` | chart | **works** — a line tool activates (properties toolbar appears); which tool not separately confirmed |
| letter keys | chart | **works** — triggers symbol search (moves the chart) |
| `Alt+A` (alert) | chart | not confirmed — dialog did not open in the test harness |
| `Alt+S` / `Alt+W` / `Alt+I` / `Alt+L` / `Alt+P` / `Alt+R` / `Ctrl+S` / `Ctrl+Z` / `Ctrl+Y` | chart | not verified — no reliable post-action signal in the harness (not a "doesn't work", just unconfirmed) |
| Pine Editor shortcuts | chart | not reached (editor-open step failed in the harness) |

Bottom line: **keystroke injection reaches TradingView Desktop shortcuts** — chart
hotkeys via the chart target, tab/window hotkeys via the shell target. Per-shortcut
certification of the toggle-style ones needs visual/state verification the simple
DOM-probe harness couldn't do reliably.

⚠️ Injecting number keys / `.` / letters into a focused **chart** acts as chart
input (change interval, load-layout picker, symbol search) — it **will** move the
user's chart, watchlist, and layout. Batch-testing chart hotkeys live is
disruptive even on a scratch layout; do it there or not at all, and expect to
clean up afterward.

---

## Sources

- [Desktop app keyboard shortcuts — TradingView](https://www.tradingview.com/support/solutions/43000623399-desktop-app-keyboard-shortcuts/)
- [TradingView Keyboard Shortcuts — Hotkey List](https://www.tradingview.com/support/shortcuts/)
- [71 TradingView Keyboard Shortcuts — tutorialtactic](https://tutorialtactic.com/blog/tradingview-shortcuts/)
- [TradingView Hotkeys — tradamaker](https://tradamaker.com/tradingview-hotkeys/)
