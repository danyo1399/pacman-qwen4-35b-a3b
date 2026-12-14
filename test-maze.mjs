// Headless smoke test: extract the game script, stub the DOM, and verify
// that generated mazes are connected, dead-end-free, and game-compatible.
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

// ---- DOM stubs ----
const noop = () => {};
const ctxStub = new Proxy({}, { get: (t, p) => (p === "canvas" ? {} : noop), set: () => true });
globalThis.Path2D = class { moveTo(){} lineTo(){} quadraticCurveTo(){} };
const canvasStub = { getContext: () => ctxStub, width: 568, height: 596, style: {} };
globalThis.document = {
  getElementById: (id) =>
    id === "game" ? canvasStub : { textContent: "", innerHTML: "", style: {}, offsetHeight: 0, addEventListener: noop },
  addEventListener: noop,
};
globalThis.window = { innerWidth: 1200, innerHeight: 800, addEventListener: noop };
globalThis.requestAnimationFrame = noop; // stop the loop after init

// expose internals for testing
const exportLines = `
globalThis.__test = { state, makeMazeGrid, GHOST_DEFS, PAC_START, COLS, ROWS, bfsStep, tile };
`;
eval(script + exportLines);

const { state, makeMazeGrid, GHOST_DEFS, PAC_START, COLS, ROWS } = globalThis.__test;

const wrap = (c) => ((c % COLS) + COLS) % COLS;
let failures = 0;
const fail = (msg) => { console.error("FAIL:", msg); failures++; };

for (let trial = 0; trial < 300; trial++) {
  const grid = makeMazeGrid();
  state.grid = grid;

  const walkable = (r, c) => {
    const t = grid[r]?.[wrap(c)];
    return t !== undefined && t !== "#";
  };

  // 1. start & power pellet tiles walkable; ghost spawns walkable
  if (!walkable(PAC_START.r, PAC_START.c)) fail(`pac start not walkable (trial ${trial})`);
  for (const [r, c] of [[1,1],[1,17],[19,1],[19,17]]) {
    if (grid[r][c] !== "o") fail(`corner ${r},${c} is '${grid[r][c]}' not 'o'`);
  }
  if (grid[17][19] !== "#" || grid[1][19] !== "#") fail("power pellet leaked into border");
  for (const g of GHOST_DEFS) {
    if (!walkable(g.r, g.c)) fail(`ghost spawn ${g.name} at ${g.c},${g.r} not walkable`);
  }
  if (grid[8][9] !== "-") fail("door tile missing at (8,9)");
  if (grid[9][9] !== " " || grid[9][10] !== " " || grid[9][11] !== " ")
    fail("house interior wrong");
  if (grid[9][8] !== "#" || grid[9][12] !== "#") fail("house side shell wrong");
  if (walkable(8, 8) || walkable(8, 10) || walkable(8, 11) || walkable(8, 12))
    fail("house top shell breached");
  if (walkable(10, 8) || walkable(10, 9) || walkable(10, 10) || walkable(10, 11) || walkable(10, 12))
    fail("house bottom shell breached");

  // 2. all pellet tiles reachable from pac-man start (through the door too)
  const start = [PAC_START.r, PAC_START.c];
  const seen = new Set([start.join(",")]);
  const q = [start];
  while (q.length) {
    const [r, c] = q.pop();
    for (const [dc, dr] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      const nr = r + dr, nc = wrap(c + dc);
      if (nr < 0 || nr >= ROWS) continue;
      const k = nr + "," + nc;
      if (seen.has(k) || !walkable(nr, nc)) continue;
      seen.add(k);
      q.push([nr, nc]);
    }
  }
  let pellets = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c];
    if (t === "." || t === "o") {
      pellets++;
      if (!seen.has(r + "," + c)) fail(`pellet at ${r},${c} unreachable (trial ${trial})`);
    }
  }
  if (pellets < 150) fail(`suspiciously few pellets: ${pellets}`);

  // 3. no dead ends: every walkable tile except house-interior tiles must
  //    have >= 2 walkable neighbours (counting wrap)
  const inHouse = (r, c) => r === 9 && c >= 9 && c <= 11;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!walkable(r, c) || inHouse(r, c)) continue;
    let deg = 0;
    for (const [dc, dr] of [[0,-1],[0,1],[-1,0],[1,0]]) {
      const nr = r + dr;
      if (nr < 0 || nr >= ROWS) continue;
      if (walkable(nr, wrap(c + dc))) deg++;
    }
    if (deg < 2) fail(`dead end at tile ${c},${r} '${grid[r][c]}' deg=${deg} (trial ${trial})`);
  }

  // 4. wrap tunnel present on row 19
  if (!walkable(19, 0) || !walkable(19, 18) || !walkable(19, 19)) fail("tunnel missing on row 19");

  // 5. no single-entrance regions: no passage slot may be the only link to
  //    part of the maze — removing any slot tile must not disconnect the
  //    remaining walkable tiles. (Cell tiles are exempt: a region may hang
  //    off one cell as long as that cell offers 2+ distinct exits.)
  const inHouseArea = (r, c) =>
    (r === 8 && c >= 8 && c <= 12) || (r === 9 && c >= 8 && c <= 12) || (r === 10 && c >= 8 && c <= 12);
  const connectedWithout = (blocked) => {
    const seen = new Set([start.join(",")]);
    const q2 = [start];
    while (q2.length) {
      const [r, c] = q2.pop();
      for (const [dc, dr] of [[0,-1],[0,1],[-1,0],[1,0]]) {
        const nr = r + dr, nc = wrap(c + dc);
        if (nr < 0 || nr >= ROWS) continue;
        const k = nr + "," + nc;
        if (seen.has(k) || (nr === blocked[0] && nc === blocked[1])) continue;
        if (!walkable(nr, nc) || inHouseArea(nr, nc)) continue;
        seen.add(k);
        q2.push([nr, nc]);
      }
    }
    return seen;
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!walkable(r, c) || inHouseArea(r, c)) continue;
    const isSlot = ((r % 2) === 1) !== ((c % 2) === 1);
    if (!isSlot) continue;
    const seen = connectedWithout([r, c]);
    let orphans = 0;
    for (let r2 = 0; r2 < ROWS; r2++) for (let c2 = 0; c2 < COLS; c2++) {
      if (!walkable(r2, c2) || inHouseArea(r2, c2)) continue;
      if (r2 === r && c2 === c) continue;
      if (!seen.has(r2 + "," + c2)) orphans++;
    }
    if (orphans > 0) {
      fail(`single-entrance region: blocking tile ${c},${r} orphans ${orphans} tiles (trial ${trial})`);
    }
  }
}

console.log(failures === 0 ? "ALL CHECKS PASSED (300 trials)" : `${failures} failures`);
process.exit(failures === 0 ? 0 : 1);