# Pac-Man

A single-file Pac-Man clone that runs entirely in the browser — no build step,
no dependencies, no server. Open `index.html` and play.

**▶ Play it:** https://danyo1399.github.io/pacman-qwen4-35b-a3b/

## Features

- **Procedurally generated mazes** — every level builds a fresh maze from a
  randomized spanning tree on a cell lattice, with extra braided loops so the
  layout changes as you progress.
- **Dead-end free** — the generator eliminates every dead end, keeping chases
  flowing and no cheap corner traps.
- **Wrap-around tunnel** — a side tunnel lets Pac-Man (and the ghosts) loop
  from one edge of the maze to the other.
- **Ghost house** — a fortified central house with a door the ghosts can
  pass through and Pac-Man cannot.
- **Classic rules** — dots, power pellets, frightened/edible ghosts, lives,
  and escalating levels.
- **Responsive scaling** — the whole board scales to fit any window size.

## Controls

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| P | Pause |
| R | Restart |

## Running locally

Just open the file:

```sh
open index.html   # macOS
xdg-open index.html  # Linux
```

Or serve it:

```sh
python3 -m http.server
# then visit http://localhost:8000
```

## Tests

A headless smoke test extracts the game script, stubs the DOM, and generates
300 mazes to verify they are connected, dead-end free, and structurally
valid (correct ghost house, corner power pellets, tunnel, door):

```sh
node test-maze.mjs
```

## GitHub Pages

The site is published from this repository with GitHub Pages (source: the
`main` branch). Since the game is a single static `index.html`, Pages serves
it directly.