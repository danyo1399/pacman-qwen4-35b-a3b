# Pac-Man

A Pac-Man clone that runs entirely in the browser — no build step, no
dependencies, no server. Open `index.html` and play on desktop or mobile, or
install it as an app (PWA) for offline play.

**▶ Play it:** https://danyo1399.github.io/pacman-qwen4-35b-a3b/

## Features

- **Procedurally generated mazes** — every level builds a fresh maze from a
  randomized spanning tree on a cell lattice, with extra braided loops so the
  layout changes as you progress.
- **Dead-end free** — the generator eliminates every dead end, and re-links
  every single-entrance region so no area of the maze hangs off one corridor:
  the passage graph is 2-edge-connected, keeping chases flowing and no cheap
  corner traps or retraced detours.
- **Wrap-around tunnel** — a side tunnel lets Pac-Man (and the ghosts) loop
  from one edge of the maze to the other.
- **Ghost house** — a fortified central house with a door the ghosts can
  pass through and Pac-Man cannot.
- **Classic rules** — dots, power pellets, frightened/edible ghosts, lives,
  and escalating levels.
- **High score table** — the top 5 runs are saved between sessions
  (localStorage); the current best shows in the HUD and the full table
  appears on game over, with your new entry highlighted.
- **Responsive scaling** — the whole board scales to fit any window or screen
  size.
- **Touch controls** — swipe anywhere to steer (chain swipes without lifting
  your finger), tap to start or pause; on-screen pause/restart buttons appear
  on touch devices.
- **Installable PWA** — add it to your home screen / app grid and play offline;
  everything is cached by a service worker.

## Controls

| Keyboard | Touch | Action |
| --- | --- | --- |
| Arrow keys / WASD | Swipe | Move |
| P | Tap / ⏸ button | Pause |
| R | ↻ button | Restart |

## Installing as an app

The game ships with a web app manifest, icons, and an offline service worker.
Serve the folder over HTTPS (or `localhost`) and your browser will offer
"Install app" / "Add to Home Screen":

- **Chrome / Edge (desktop & Android):** install icon in the address bar.
- **iOS Safari:** Share → *Add to Home Screen*.

App icons can be regenerated with:

```sh
node scripts/gen-icons.mjs
```

## Running locally

Just open the file:

```sh
open index.html   # macOS
xdg-open index.html  # Linux
```

Or serve it (required for the service worker and PWA install):

```sh
python3 -m http.server
# then visit http://localhost:8000
```

## Tests

A headless smoke test extracts the game script, stubs the DOM, and generates
300 mazes to verify they are connected, dead-end free, free of
single-entrance regions, and structurally valid (correct ghost house, corner
power pellets, tunnel, door):

```sh
node test-maze.mjs
```

## GitHub Pages

The site is published from this repository with GitHub Pages (source: the
`main` branch). Since the game is a single static `index.html`, Pages serves
it directly.