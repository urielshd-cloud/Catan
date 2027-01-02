# Tap test in a real browser (quick run before every merge to /dev, full run for big releases)

`tests/ui_taps.js` opens the game in headless Chromium at phone sizes (360, 393 and 412 px wide, touch on),
in every game mode (base, Cities & Knights, Seafarers, C&K + New World, Barbarian Attack, the combined
mode with 4 and 6 players, and 2 players with CATAN for Two in base, C&K, Barbarian Attack and the combined mode). It taps the side buttons, the settings button, the action buttons (build,
trade, city improvements), the build window, the board and the test-settings panel, and fails when:

- a button or panel of the screen is removed or swapped for a new copy during a tap (MutationObserver),
- a button that was on screen before the tap is not visible in any animation frame after it,
- a redraw with nothing changed touches the top bar, player panels, side buttons, action buttons or hand,
- (3.7) the harbor round on the random New World map or the knight activation bubble doesn't work by two taps, or the
  red "discarding" label makes a redraw touch the buttons,
- (4.0) a mode or rule tile, a room tab, the turn-timer + button or the points slider doesn't work by a real tap, or the home,
  room, lobby or settings screen is wider than the phone,
- (4.2) the fog tile in the room setup doesn't turn fog (and the New World map) on and off by a real tap, or the fog game
  (C&K on the random New World map, all land fogged) breaks any of the checks above,
- (4.1) the players table button on the home screen doesn't open the table by a real tap, or the table or the
  points cards on the win screen are wider than the phone,
- the zoomed combined map needs more than 75 graphics layers or more than 10.5 screens of layer area
  (too much for a phone's graphics memory; phones then drop layers for a frame and buttons blink).

## Run it

```
cd tests && npm install          # once: jsdom and puppeteer (puppeteer downloads its own Chromium)
cd ..
node tests/ui_taps.js            # full run (big releases), about 10 minutes, tests dev/index.html
node tests/ui_taps.js --quick    # every update: 393 px, home + room + lobby colour picker, base / C&K / combined / 2 players / fog, 3.7 checks, about 1.5 minutes
node tests/ui_taps.js index.html # another file, e.g. the open site
```

It prints `UI TAPS PASS` and exits 0 when everything holds. On failure it lists each failed check and
saves a screenshot of the moment to `tests/out/` (not committed).

## Rule

Uriel's choice (Dec 25, 2026): every update runs the quick run (`--quick`) and must pass it before it merges to `/dev`.
Big releases also run the full run and the whole jsdom suite (`node tests/run.js dev/index.html tests/t_*.js`).

## When you add screen parts

Draw buttons and panels that are redrawn on every `render()` with `setHTML(el, html)`, not
`el.innerHTML = html`. `setHTML` keeps the existing nodes and changes only the text and attributes that
differ, so the phone never sees a frame without them. If you add a new button or window, add a tap for
it in `tests/ui_taps.js`.

## What it can't see

Headless Chromium on a computer is not an iPhone. It catches buttons that are thrown away and rebuilt,
and it measures graphics load, but a blink that happens only inside a phone's graphics chip can still
pass here. A real-phone check stays part of testing.
