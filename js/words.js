/* Mission: Word tiles. A Scrabble-style game: build words from lettered tiles, every letter has a point
   value, long words score extra, and using every tile in one word is a "bingo" bonus.
   Each set of tiles comes with the list of words that can be made from it (js/wordlist.js). */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const W = cfg.words || {};
  const SETS = window.BEBI_WORDS || [];
  App.dbg = App.dbg || {};

  const TARGET = W.target || 40;
  const BINGO = W.bingo != null ? W.bingo : 50;
  const ROUNDS = Math.max(1, Math.min(W.rounds || 3, SETS.length || 1));
  // standard Scrabble letter values
  const VAL = {
    A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
    N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10
  };

  const tilesEl = $('#wd-tiles');
  const rackEl = $('#wd-rack');
  const msgEl = $('#wd-msg');
  const foundEl = $('#wd-found');
  const winEl = $('#wd-win');
  const nextBtn = $('#wd-next');

  let rounds = [];   // the sets used in this game
  let round = 0;     // 0-based
  let set = null;
  let valid = new Set();
  let tiles = [];    // { id, ch }
  let order = [];    // tile ids, in the order shown in the tray
  let rack = [];     // tile ids, in the order she picked them
  let found = [];    // { word, pts }, newest first
  let score = 0;     // this round
  let total = 0;     // finished rounds
  let reached = false;

  /* ---------- scoring ---------- */
  function points(word) {
    let s = 0;
    for (const ch of word.toUpperCase()) s += VAL[ch] || 0;
    s += Math.max(0, word.length - 3) * 2;       // longer words are worth extra
    if (word.length === tiles.length) s += BINGO; // every tile used
    return s;
  }

  // The last round is always the birthday one. The others are picked at random.
  function pickSets() {
    const fin = SETS.find((s) => s.letters.toUpperCase() === 'BIRTHDAY');
    const rest = App.shuffle(SETS.filter((s) => s !== fin));
    if (ROUNDS === 1) return [fin || rest[0]];
    const out = rest.slice(0, fin ? ROUNDS - 1 : ROUNDS);
    if (fin) out.push(fin);
    return out;
  }

  /* ---------- drawing ---------- */
  function tileEl(t, cls) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wd-tile' + (cls ? ' ' + cls : '');
    b.innerHTML = '<span class="wd-l">' + t.ch + '</span><sub class="wd-v">' + (VAL[t.ch] || 0) + '</sub>';
    b.setAttribute('aria-label', t.ch + ', ' + (VAL[t.ch] || 0) + ' points');
    return b;
  }

  function render() {
    tilesEl.innerHTML = '';
    order.forEach((id) => {
      const used = rack.indexOf(id) >= 0;
      const b = tileEl(tiles[id], used ? 'used' : '');
      b.disabled = used;
      b.addEventListener('click', () => pick(id));
      tilesEl.appendChild(b);
    });
    rackEl.innerHTML = '';
    if (!rack.length) {
      const ph = document.createElement('span');
      ph.className = 'wd-ph';
      ph.textContent = 'Tap tiles to spell a word';
      rackEl.appendChild(ph);
    }
    rack.forEach((id) => {
      const b = tileEl(tiles[id], 'in');
      b.setAttribute('aria-label', tiles[id].ch + ', tap to take it back');
      b.addEventListener('click', () => {
        rack = rack.filter((x) => x !== id);
        sfx.flip();
        render();
      });
      rackEl.appendChild(b);
    });
    $('#wd-round').textContent = round + 1 + '/' + rounds.length;
    $('#wd-score').textContent = score;
    $('#wd-goal').textContent = TARGET;
    $('#wd-count').textContent = found.length + '/' + valid.size;
    $('#wd-bar').style.width = Math.min(100, (score / TARGET) * 100) + '%';
    foundEl.innerHTML = found
      .map((f) => '<li><b>' + App.esc(f.word.toUpperCase()) + '</b><span>+' + f.pts + '</span></li>')
      .join('');
  }

  function setMsg(text, kind) {
    msgEl.textContent = text || '';
    msgEl.className = 'wd-msg' + (kind ? ' ' + kind : '');
  }
  function shake() {
    rackEl.classList.remove('shake');
    void rackEl.offsetWidth;
    rackEl.classList.add('shake');
  }

  /* ---------- playing ---------- */
  function pick(id) {
    if (rack.indexOf(id) >= 0 || rack.length >= tiles.length) return;
    rack.push(id);
    sfx.tick();
    setMsg('');
    render();
  }

  function back() {
    if (!rack.length) return;
    rack.pop();
    sfx.flip();
    render();
  }

  function clearRack() {
    rack = [];
    render();
  }

  function submit() {
    if (!rack.length) return;
    const word = rack.map((id) => tiles[id].ch).join('').toLowerCase();
    if (word.length < 3) {
      shake();
      sfx.bad();
      setMsg('Words need at least 3 letters.', 'bad');
      return;
    }
    if (found.some((f) => f.word === word)) {
      shake();
      sfx.miss();
      setMsg('You already found ' + word.toUpperCase() + '.', 'bad');
      App.emit('words:repeat');
      clearRack();
      return;
    }
    if (!valid.has(word)) {
      shake();
      sfx.bad();
      setMsg(word.toUpperCase() + ' is not in my word list. Try another!', 'bad');
      App.emit('words:bad');
      return;
    }
    const pts = points(word);
    const bingo = word.length === tiles.length;
    score += pts;
    found.unshift({ word: word, pts: pts });
    rack = [];
    sfx.match();
    setMsg(word.toUpperCase() + '  +' + pts + (bingo ? '  BINGO!' : ''), 'good');
    render();
    if (bingo) {
      App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.45, 70);
      App.emit('words:bingo', { word: word, points: pts });
    } else {
      App.emit('words:found', { word: word, points: pts });
    }
    if (!reached && score >= TARGET) {
      reached = true;
      roundDone();
    }
  }

  function shuffleTiles() {
    order = App.shuffle(order.slice());
    sfx.flip();
    render();
  }

  function hint() {
    const left = Array.from(valid).filter((w) => !found.some((f) => f.word === w));
    if (!left.length) {
      setMsg('You found every single word. Wow!', 'good');
      return;
    }
    const mid = left.filter((w) => w.length >= 4 && w.length <= 6);
    const pool = mid.length ? mid : left;
    const w = pool[(Math.random() * pool.length) | 0];
    const k = Math.min(3, w.length - 1);
    setMsg('Hint: a ' + w.length + '-letter word that starts with ' + w.slice(0, k).toUpperCase() + '...', 'hint');
    sfx.match();
    App.emit('puzzle:hint');
  }

  function roundDone() {
    const last = round + 1 >= rounds.length;
    winEl.hidden = false;
    $('#wd-win-text').textContent = last
      ? 'All ' + rounds.length + ' rounds done. ' + (total + score) + ' points in total!'
      : 'Round ' + (round + 1) + ' done with ' + score + ' points. Keep finding words, or move on.';
    nextBtn.textContent = last ? 'Next mission' : 'Next round';
    sfx.win();
    App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.5, 80);
    App.emit(last ? 'words:win' : 'words:round');
    winEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function startRound(i) {
    round = i;
    set = rounds[i];
    valid = new Set(set.words.trim().split(/\s+/));
    tiles = set.letters.toUpperCase().split('').map((ch, k) => ({ id: k, ch: ch }));
    order = App.shuffle(tiles.map((t) => t.id));
    if (order.map((id) => tiles[id].ch).join('') === set.letters.toUpperCase()) order.reverse();
    rack = [];
    found = [];
    score = 0;
    reached = false;
    winEl.hidden = true;
    setMsg('');
    render();
  }

  function startGame() {
    rounds = pickSets();
    total = 0;
    startRound(0);
  }

  $('#wd-back').addEventListener('click', back);
  $('#wd-clear').addEventListener('click', clearRack);
  $('#wd-shuffle').addEventListener('click', shuffleTiles);
  $('#wd-hint').addEventListener('click', hint);
  $('#wd-submit').addEventListener('click', submit);
  nextBtn.addEventListener('click', () => {
    sfx.click();
    total += score;
    if (round + 1 < rounds.length) startRound(round + 1);
    else App.next();
  });
  $('#wd-skip').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  document.addEventListener('keydown', (e) => {
    if (App.current !== 'words' || (App.viewer && App.viewer.isOpen())) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (/^[a-zA-Z]$/.test(e.key)) {
      const ch = e.key.toUpperCase();
      const t = order.map((id) => tiles[id]).find((x) => x.ch === ch && rack.indexOf(x.id) < 0);
      if (t) pick(t.id);
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      back();
      e.preventDefault();
    } else if (e.key === 'Enter' && !onButton) {
      submit();
      e.preventDefault();
    } else if (e.key === 'Escape') {
      clearRack();
    }
  });

  App.register('words', {
    enter() {
      startGame();
    }
  });

  // Hooks for the automated test pass
  App.dbg.words = {
    points: points,
    state: () => ({
      letters: set ? set.letters : '',
      valid: Array.from(valid),
      found: found.slice(),
      score: score,
      round: round,
      rounds: rounds.map((s) => s.letters),
      rack: rack.slice(),
      target: TARGET
    })
  };
})();
