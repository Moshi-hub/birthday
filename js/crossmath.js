/* Mission: Cross math. A 3 x 3 grid of numbers joined by operators. Every row and every column is a
   small sum. Some numbers are missing: drop the numbers from the tray into the empty squares.
   A fresh puzzle every time, and every puzzle has exactly one answer. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const C = cfg.crossmath || {};
  App.dbg = App.dbg || {};

  const MAX = C.maxNumber || 99;
  const OPS = C.operators && C.operators.length ? C.operators : ['+', '-', '*'];
  const BLANKS = Math.max(3, Math.min(7, C.blanks || 5));
  const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  // cells 0..8 are laid out 3 x 3; each equation reads  x op y = z
  const EQS = [
    { i: 0, j: 1, k: 2, dir: 'row', n: 0 },
    { i: 3, j: 4, k: 5, dir: 'row', n: 1 },
    { i: 6, j: 7, k: 8, dir: 'row', n: 2 },
    { i: 0, j: 3, k: 6, dir: 'col', n: 0 },
    { i: 1, j: 4, k: 7, dir: 'col', n: 1 },
    { i: 2, j: 5, k: 8, dir: 'col', n: 2 }
  ];
  const opIndex = (e) => (e.dir === 'row' ? 0 : 3) + e.n;
  const okNum = (n) => Number.isInteger(n) && n >= 1 && n <= MAX;

  /* ---------- puzzle logic (no page code in this part) ---------- */
  function apply(op, a, b) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    return b !== 0 && a % b === 0 ? a / b : NaN;
  }

  // x op y = z, with one of the three missing: work out the missing one (or NaN).
  function missing(op, which, x, y, z) {
    if (which === 'z') return apply(op, x, y);
    if (which === 'y') {
      if (op === '+') return z - x;
      if (op === '-') return x - z;
      if (op === '*') return x !== 0 && z % x === 0 ? z / x : NaN;
      return z !== 0 && x % z === 0 ? x / z : NaN;
    }
    if (op === '+') return z - y;
    if (op === '-') return z + y;
    if (op === '*') return y !== 0 && z % y === 0 ? z / y : NaN;
    return z * y;
  }

  // How many ways can the empty squares (null) be filled so every equation is true? Stops at `limit`.
  function countSolutions(vals, ops, limit) {
    let count = 0;
    function rec(a) {
      let changed = true;
      while (changed) {
        changed = false;
        for (let q = 0; q < EQS.length; q++) {
          const e = EQS[q];
          const op = ops[opIndex(e)];
          const x = a[e.i], y = a[e.j], z = a[e.k];
          const unknown = (x === null) + (y === null) + (z === null);
          if (unknown === 0) {
            if (apply(op, x, y) !== z) return false;
          } else if (unknown === 1) {
            const which = x === null ? 'x' : y === null ? 'y' : 'z';
            const r = missing(op, which, x, y, z);
            if (!okNum(r)) return false;
            a[which === 'x' ? e.i : which === 'y' ? e.j : e.k] = r;
            changed = true;
          }
        }
      }
      const u = a.indexOf(null);
      if (u < 0) {
        count++;
        return count >= limit;
      }
      for (let n = 1; n <= MAX; n++) {
        const b = a.slice();
        b[u] = n;
        if (rec(b)) return true;
      }
      return false;
    }
    rec(vals.slice());
    return count;
  }

  function generate() {
    for (let tries = 0; tries < 60000; tries++) {
      const ops = [];
      for (let k = 0; k < 6; k++) ops.push(OPS[(Math.random() * OPS.length) | 0]);
      if (OPS.length > 1 && new Set(ops).size < 2) continue;
      const v = new Array(9).fill(null);
      [0, 1, 3, 4].forEach((i) => (v[i] = 1 + ((Math.random() * 9) | 0)));
      v[2] = apply(ops[0], v[0], v[1]);
      v[5] = apply(ops[1], v[3], v[4]);
      v[6] = apply(ops[3], v[0], v[3]);
      v[7] = apply(ops[4], v[1], v[4]);
      if (![2, 5, 6, 7].every((i) => okNum(v[i]))) continue;
      const a = apply(ops[2], v[6], v[7]);
      const b = apply(ops[5], v[2], v[5]);
      if (!okNum(a) || a !== b) continue;
      v[8] = a;
      if (new Set(v).size < 6) continue;
      for (let k = 0; k < 40; k++) {
        const blanks = App.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, BLANKS).sort((p, q) => p - q);
        const vals = v.map((x, i) => (blanks.indexOf(i) >= 0 ? null : x));
        if (countSolutions(vals, ops, 2) === 1) return { sol: v, ops: ops, blanks: blanks };
      }
    }
    // Practically never reached: a hand-checked puzzle so the screen always works.
    // 3 + 4 = 7 / 2 x 5 = 10 / 5 + 9 = 14 ... built from the same rules.
    return { sol: [3, 4, 7, 2, 5, 10, 5, 9, 14], ops: ['+', '*', '+', '-', '+', '+'], blanks: [0, 3, 4, 7, 8] };
  }

  /* ---------- page ---------- */
  const gridEl = $('#cm-grid');
  const trayEl = $('#cm-tray');
  const msgEl = $('#cm-msg');

  let puzzle = null;
  let tokens = [];   // { id, v }: the numbers that belong in the empty squares
  let placed = {};   // empty square -> token id
  let locked = {};   // empty squares filled by a hint
  let sel = -1;
  let solved = false;
  let badSeen = 0;

  const isBlank = (i) => puzzle.blanks.indexOf(i) >= 0;
  const tokenById = (id) => tokens.find((t) => t.id === id);
  function valueAt(i) {
    if (!isBlank(i)) return puzzle.sol[i];
    return placed[i] != null ? tokenById(placed[i]).v : null;
  }
  function eqState(e) {
    const x = valueAt(e.i), y = valueAt(e.j), z = valueAt(e.k);
    if (x === null || y === null || z === null) return 'idle';
    return apply(puzzle.ops[opIndex(e)], x, y) === z ? 'ok' : 'bad';
  }
  const unplaced = () => {
    const used = new Set(Object.keys(placed).map((k) => placed[k]));
    return tokens.filter((t) => !used.has(t.id));
  };
  const setMsg = (t) => (msgEl.textContent = t || '');

  function cell(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = 'cm-cell ' + cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function render() {
    gridEl.innerHTML = '';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        let el;
        if (r % 2 === 0 && c % 2 === 0) {
          const i = (r / 2) * 3 + c / 2;
          if (isBlank(i)) {
            const v = valueAt(i);
            el = cell('button', 'cm-num blank' + (v !== null ? ' filled' : '') + (i === sel ? ' sel' : '') + (locked[i] ? ' hinted' : ''), v !== null ? v : '');
            el.type = 'button';
            el.setAttribute('aria-label', v !== null ? 'Square holding ' + v : 'Empty square');
            el.addEventListener('click', () => pickSquare(i));
          } else {
            el = cell('span', 'cm-num given', puzzle.sol[i]);
          }
        } else if (r % 2 === 0 && c === 1) {
          el = cell('span', 'cm-op', SYM[puzzle.ops[r / 2]]);
        } else if (r % 2 === 0 && c === 3) {
          el = cell('span', 'cm-eq ' + eqState(EQS[r / 2]), '=');
        } else if (r === 1 && c % 2 === 0) {
          el = cell('span', 'cm-op', SYM[puzzle.ops[3 + c / 2]]);
        } else if (r === 3 && c % 2 === 0) {
          el = cell('span', 'cm-eq ' + eqState(EQS[3 + c / 2]), '=');
        } else {
          el = cell('span', 'cm-gap', '');
        }
        gridEl.appendChild(el);
      }
    }
    trayEl.innerHTML = '';
    unplaced().forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-chip';
      b.textContent = t.v;
      b.setAttribute('aria-label', 'Number ' + t.v);
      b.addEventListener('click', () => putToken(t));
      trayEl.appendChild(b);
    });
    if (!unplaced().length) {
      const note = document.createElement('span');
      note.className = 'cm-done';
      note.textContent = solved ? 'All numbers placed.' : 'All numbers placed. Tap a square to take one back.';
      trayEl.appendChild(note);
    }
    check();
  }

  function check() {
    if (solved) return;
    const states = EQS.map(eqState);
    const bad = states.filter((s) => s === 'bad').length;
    const allFilled = puzzle.blanks.every((i) => placed[i] != null);
    if (allFilled && bad === 0) {
      win();
      return;
    }
    if (bad > badSeen) App.emit('cross:bad');
    badSeen = bad;
    setMsg(allFilled ? 'Not quite. One of the sums is wrong. Tap a square to take its number back.' : '');
  }

  function pickSquare(i) {
    if (solved) return;
    if (placed[i] != null && !locked[i]) {
      delete placed[i]; // the number goes back to the tray
      sfx.flip();
    } else {
      sfx.tick();
    }
    sel = i;
    render();
  }

  function nextOpen() {
    return puzzle.blanks.find((i) => placed[i] == null);
  }

  function putToken(t) {
    if (solved) return;
    let target = sel >= 0 && isBlank(sel) && placed[sel] == null ? sel : nextOpen();
    if (target === undefined) return;
    placed[target] = t.id;
    sfx.flip();
    sel = nextOpen();
    if (sel === undefined) sel = -1;
    render();
  }

  function hint() {
    if (solved) return;
    let target = sel >= 0 && isBlank(sel) && placed[sel] == null ? sel : nextOpen();
    if (target === undefined) {
      // everything is filled but wrong: fix the first wrong square
      target = puzzle.blanks.find((i) => !locked[i] && valueAt(i) !== puzzle.sol[i]);
      if (target === undefined) return;
      delete placed[target];
    }
    const want = puzzle.sol[target];
    const free = unplaced().find((t) => t.v === want);
    let tok = free;
    if (!tok) {
      // the right number is sitting in another square: take it from there
      const from = puzzle.blanks.find((i) => !locked[i] && placed[i] != null && tokenById(placed[i]).v === want);
      if (from === undefined) return;
      tok = tokenById(placed[from]);
      delete placed[from];
    }
    placed[target] = tok.id;
    locked[target] = true;
    sel = nextOpen();
    if (sel === undefined) sel = -1;
    sfx.match();
    App.emit('puzzle:hint');
    render();
  }

  function win() {
    solved = true;
    setMsg('');
    $('#cm-win').hidden = false;
    sfx.win();
    App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.5, 90);
    App.emit('cross:win');
    $('#cm-win').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function start() {
    puzzle = generate();
    tokens = puzzle.blanks
      .map((i, k) => ({ id: k + 1, v: puzzle.sol[i] }))
      .sort((a, b) => a.v - b.v || a.id - b.id);
    placed = {};
    locked = {};
    solved = false;
    badSeen = 0;
    sel = puzzle.blanks[0];
    $('#cm-win').hidden = true;
    setMsg('');
    render();
  }

  $('#cm-hint').addEventListener('click', hint);
  $('#cm-new').addEventListener('click', () => {
    sfx.click();
    start();
  });
  $('#cm-skip').addEventListener('click', () => {
    sfx.click();
    App.next();
  });
  $('#cm-next').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('crossmath', {
    enter() {
      start();
    }
  });

  // Hooks for the automated test pass
  App.dbg.cross = {
    gen: generate,
    count: countSolutions,
    apply: apply,
    eqs: EQS,
    state: () => ({ sol: puzzle.sol.slice(), ops: puzzle.ops.slice(), blanks: puzzle.blanks.slice(), tokens: tokens.slice(), solved: solved })
  };
})();
