/* Mission: Sudoku (easy). A fresh puzzle every time, and every puzzle has exactly one solution. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const S = cfg.sudoku || {};
  App.dbg = App.dbg || {};

  /* ---------- puzzle logic (no page code in this part) ---------- */
  const boxOf = (i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
  const bitCount = (m) => {
    let n = 0;
    while (m) {
      m &= m - 1;
      n++;
    }
    return n;
  };

  // Counts the solutions of a grid (0 = empty cell) and stops counting at `limit`.
  function countSolutions(grid, limit) {
    const a = grid.slice();
    const rows = new Array(9).fill(0);
    const cols = new Array(9).fill(0);
    const boxes = new Array(9).fill(0);
    for (let i = 0; i < 81; i++) {
      if (a[i]) {
        const bit = 1 << a[i];
        rows[(i / 9) | 0] |= bit;
        cols[i % 9] |= bit;
        boxes[boxOf(i)] |= bit;
      }
    }
    let count = 0;
    function rec() {
      let best = -1, bestMask = 0, bestN = 10;
      for (let i = 0; i < 81; i++) {
        if (a[i]) continue;
        const m = ~(rows[(i / 9) | 0] | cols[i % 9] | boxes[boxOf(i)]) & 0x3fe;
        const n = bitCount(m);
        if (n < bestN) {
          bestN = n;
          best = i;
          bestMask = m;
          if (n <= 1) break;
        }
      }
      if (best < 0) {
        count++;
        return count >= limit;
      }
      if (bestN === 0) return false;
      const r = (best / 9) | 0, c = best % 9, b = boxOf(best);
      for (let v = 1; v <= 9; v++) {
        const bit = 1 << v;
        if (!(bestMask & bit)) continue;
        a[best] = v; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        const stop = rec();
        a[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
        if (stop) return true;
      }
      return false;
    }
    rec();
    return count;
  }

  // A complete valid grid: a base pattern with rows, columns, bands and digits shuffled.
  function makeSolution() {
    const g3 = [0, 1, 2];
    const rows = [];
    const cols = [];
    App.shuffle(g3.slice()).forEach((g) => App.shuffle(g3.slice()).forEach((r) => rows.push(g * 3 + r)));
    App.shuffle(g3.slice()).forEach((g) => App.shuffle(g3.slice()).forEach((c) => cols.push(g * 3 + c)));
    const nums = App.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const out = new Array(81);
    rows.forEach((r, ri) => {
      cols.forEach((c, ci) => {
        out[ri * 9 + ci] = nums[(3 * (r % 3) + ((r / 3) | 0) + c) % 9];
      });
    });
    return out;
  }

  // Removes cells one by one, keeping a cell whenever removing it would allow a second solution.
  function makePuzzle(clues) {
    const target = Math.max(30, Math.min(60, clues || 42));
    const sol = makeSolution();
    const puz = sol.slice();
    const order = App.shuffle(Array.from({ length: 81 }, (_, i) => i));
    let left = 81;
    for (let k = 0; k < order.length && left > target; k++) {
      const i = order[k];
      const keep = puz[i];
      puz[i] = 0;
      if (countSolutions(puz, 2) === 1) left--;
      else puz[i] = keep;
    }
    return { puz: puz, sol: sol };
  }

  const GROUPS = (function () {
    const g = [];
    for (let k = 0; k < 9; k++) {
      const row = [], col = [], box = [];
      for (let j = 0; j < 9; j++) {
        row.push(k * 9 + j);
        col.push(j * 9 + k);
        box.push(((k / 3) | 0) * 27 + (k % 3) * 3 + ((j / 3) | 0) * 9 + (j % 3));
      }
      g.push(row, col, box);
    }
    return g;
  })();

  /* ---------- page ---------- */
  const board = $('#sd-board');
  const pad = $('#sd-pad');
  const cells = [];
  const padBtns = [];

  for (let i = 0; i < 81; i++) {
    const r = (i / 9) | 0, c = i % 9;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sd-cell' + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '');
    b.addEventListener('click', () => select(i));
    board.appendChild(b);
    cells.push(b);
  }
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sd-num';
    b.setAttribute('aria-label', 'Put ' + n);
    b.innerHTML = n + '<small></small>';
    b.addEventListener('click', () => setVal(n));
    pad.appendChild(b);
    padBtns.push(b);
  }

  let sol = [], cur = [], given = [], hinted = [];
  let sel = -1, hints = 0, t0 = 0, clock = 0, solved = false;

  const clockText = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function tick() {
    $('#sd-time').textContent = clockText(Math.floor((Date.now() - t0) / 1000));
  }

  function findConflicts() {
    const bad = new Set();
    GROUPS.forEach((grp) => {
      const seen = {};
      grp.forEach((i) => {
        const v = cur[i];
        if (v) (seen[v] = seen[v] || []).push(i);
      });
      Object.keys(seen).forEach((v) => {
        if (seen[v].length > 1) seen[v].forEach((i) => bad.add(i));
      });
    });
    return bad;
  }

  function paint() {
    const bad = findConflicts();
    const sv = sel >= 0 ? cur[sel] : 0;
    const sr = sel >= 0 ? (sel / 9) | 0 : -1;
    const sc = sel >= 0 ? sel % 9 : -1;
    const sb = sel >= 0 ? boxOf(sel) : -1;
    const counts = new Array(10).fill(0);
    let filled = 0;
    for (let i = 0; i < 81; i++) {
      const v = cur[i];
      if (v) {
        counts[v]++;
        filled++;
      }
      const el = cells[i];
      el.textContent = v || '';
      el.classList.toggle('given', given[i] && !hinted[i]);
      el.classList.toggle('hinted', !!hinted[i]);
      el.classList.toggle('sel', i === sel);
      el.classList.toggle('peer', sel >= 0 && i !== sel && (((i / 9) | 0) === sr || i % 9 === sc || boxOf(i) === sb));
      el.classList.toggle('same', !!sv && v === sv && i !== sel);
      el.classList.toggle('err', bad.has(i));
      el.setAttribute('aria-label', 'Row ' + (((i / 9) | 0) + 1) + ', column ' + ((i % 9) + 1) + (v ? ', ' + v : ', empty') + (given[i] ? ', fixed' : ''));
    }
    padBtns.forEach((b, k) => {
      const left = Math.max(0, 9 - counts[k + 1]);
      b.querySelector('small').textContent = left;
      b.classList.toggle('done', left === 0);
    });
    $('#sd-filled').textContent = filled + '/81';
    $('#sd-hints').textContent = hints;
    if (!solved && filled === 81 && bad.size === 0) win();
  }

  function select(i) {
    if (solved) return;
    sel = i;
    sfx.tick();
    paint();
  }

  function setVal(n) {
    if (solved || sel < 0 || given[sel]) return;
    cur[sel] = cur[sel] === n ? 0 : n; // the same number again takes it back out
    sfx.flip();
    paint();
  }

  function erase() {
    if (solved || sel < 0 || given[sel]) return;
    cur[sel] = 0;
    sfx.flip();
    paint();
  }

  function hint() {
    if (solved) return;
    let i = sel;
    if (i < 0 || given[i]) {
      const open = [];
      for (let k = 0; k < 81; k++) if (!given[k]) open.push(k);
      if (!open.length) return;
      i = open[(Math.random() * open.length) | 0];
    }
    cur[i] = sol[i];
    given[i] = true;
    hinted[i] = true;
    hints++;
    sel = i;
    sfx.match();
    App.emit('puzzle:hint');
    paint();
  }

  function win() {
    solved = true;
    clearInterval(clock);
    tick();
    $('#sd-win').hidden = false;
    sfx.win();
    App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.5, 90);
    App.emit('sudoku:win');
    $('#sd-win').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function start() {
    const g = makePuzzle(S.clues || 42);
    sol = g.sol;
    cur = g.puz.slice();
    given = g.puz.map((v) => v !== 0);
    hinted = new Array(81).fill(false);
    hints = 0;
    solved = false;
    sel = cur.findIndex((v) => !v);
    t0 = Date.now();
    clearInterval(clock);
    clock = setInterval(tick, 500);
    $('#sd-win').hidden = true;
    tick();
    paint();
  }

  $('#sd-erase').addEventListener('click', erase);
  $('#sd-hint').addEventListener('click', hint);
  $('#sd-new').addEventListener('click', () => {
    sfx.click();
    start();
  });
  $('#sd-skip').addEventListener('click', () => {
    sfx.click();
    App.next();
  });
  $('#sd-next').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  document.addEventListener('keydown', (e) => {
    if (App.current !== 'sudoku' || (App.viewer && App.viewer.isOpen())) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '9') {
      setVal(Number(e.key));
      e.preventDefault();
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      erase();
      e.preventDefault();
    } else if (e.key.indexOf('Arrow') === 0 && !solved) {
      const from = sel < 0 ? 0 : sel;
      let r = (from / 9) | 0, c = from % 9;
      if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
      if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
      if (e.key === 'ArrowLeft') c = Math.max(0, c - 1);
      if (e.key === 'ArrowRight') c = Math.min(8, c + 1);
      sel = r * 9 + c;
      paint();
      e.preventDefault();
    }
  });

  App.register('sudoku', {
    enter() {
      start();
    },
    leave() {
      clearInterval(clock);
    }
  });

  // Hooks for the automated test pass
  App.dbg.sudoku = {
    make: makePuzzle,
    count: countSolutions,
    solution: () => sol.slice(),
    cells: () => cur.slice(),
    given: () => given.slice()
  };
})();
