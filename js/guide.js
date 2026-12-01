/* Guide: an original chibi who talks to her through the whole game.
   Other files announce what happened with App.emit('quiz:right') and so on.
   This file turns those into lines from js/config.js and a matching face. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const G = cfg.guide || {};
  const dock = $('#guide');
  if (!dock) return;
  if (!G.enabled) {
    dock.remove();
    return;
  }

  const av = $('#guide-av');
  const svg = $('#guide-svg');
  const img = $('#guide-img');
  const bubble = $('#guide-bubble');
  const textEl = $('#guide-text');
  const L = G.lines || {};
  const T = G.tips || {};

  $('#guide-name').textContent = App.fmt('{guide}');
  dock.hidden = false;
  document.body.classList.add('has-guide');

  // Optional: her own drawing instead of the built-in chibi
  if (G.image) {
    svg.setAttribute('hidden', ''); // no flash of the built-in chibi while her artwork loads
    img.addEventListener('load', () => {
      av.classList.add('has-img');
      img.removeAttribute('hidden');
    });
    img.addEventListener('error', () => {
      img.setAttribute('hidden', '');
      av.classList.remove('has-img');
      svg.removeAttribute('hidden');
      // the built-in chibi is not your artwork, so it goes by its own name
      G.name = 'Pip';
      $('#guide-name').textContent = 'Pip';
    });
    img.src = G.image;
  }

  let hideT = 0;
  let introT = 0;
  let helloT = 0;
  let mood = 'happy';
  let misses = 0;
  const cycle = {};

  function setMood(m) {
    mood = m;
    svg.setAttribute('class', 'chibi m-' + m);
  }
  function hop() {
    av.classList.remove('hop');
    void av.offsetWidth;
    av.classList.add('hop');
  }
  function hello() {
    av.classList.add('hello');
    clearTimeout(helloT);
    helloT = setTimeout(() => av.classList.remove('hello'), 2500);
  }
  function hide() {
    clearTimeout(hideT);
    bubble.classList.remove('on');
  }
  function away(on) {
    dock.classList.toggle('away', !!on);
    document.body.classList.toggle('guide-away', !!on);
    if (on) hide();
  }

  function say(text, m, opts) {
    if (!text || dock.classList.contains('away')) return;
    opts = opts || {};
    clearTimeout(hideT);
    textEl.textContent = text;
    setMood(m || 'happy');
    bubble.classList.add('on');
    hop();
    if (opts.hello) hello();
    if (!opts.quiet) sfx.pop();
    hideT = setTimeout(hide, opts.ms || Math.min(9000, Math.max(3400, 2400 + text.length * 55)));
  }

  function fill(s, ctx) {
    ctx = ctx || {};
    return App.fmt(String(s).replace(/\{(\w+)\}/g, (m, k) => (k in ctx ? ctx[k] : m)));
  }

  // Lines in a list are used in turn so she never hears the same one twice in a row.
  function line(key, ctx) {
    const v = L[key];
    if (!v) return '';
    const arr = Array.isArray(v) ? v : [v];
    const i = (cycle[key] || 0) % arr.length;
    cycle[key] = i + 1;
    return fill(arr[i], ctx);
  }
  const speak = (key, m, ctx, opts) => say(line(key, ctx), m, opts);

  /* ---------- reacting to the game ---------- */
  const SCREEN_MOOD = { welcome: 'happy', quiz: 'wink', aim: 'wink', memory: 'happy', sudoku: 'wink', crossmath: 'wink', words: 'wink', archives: 'happy', finale: 'cheer', letter: 'happy', music: 'happy' };

  App.on('screen', (d) => {
    clearTimeout(introT);
    away(false);
    hide();
    const n = d.name;
    if (n === 'confirm') return; // the guide speaks when the scan finishes
    const first = n === 'welcome';
    introT = setTimeout(
      () => speak(n, SCREEN_MOOD[n] || 'happy', null, first ? { hello: true, quiet: true, ms: 7500 } : null),
      first ? 900 : 550
    );
  });

  App.on('welcome:dodge', () => speak('welcomeDodge', 'wink'));
  App.on('welcome:giveup', () => speak('welcomeGiveUp', 'cheer', null, { hello: true }));
  App.on('quiz:right', () => speak('quizRight', 'cheer'));
  App.on('quiz:wrong', () => speak('quizWrong', 'sad'));
  App.on('quiz:hint', (d) => say(d.text, 'wink', { ms: 8000 }));
  App.on('confirm:done', () => speak('confirm', 'cheer', null, { hello: true, ms: 7500 }));

  App.on('aim:start', () => away(true));
  App.on('aim:end', (d) => {
    away(false);
    if (d.pass) speak('aimPass', 'cheer', d);
    else speak('aimFail', 'sad', d);
  });

  App.on('memory:match', (d) => speak('memoryMatch', 'happy', d));
  App.on('memory:miss', (d) => {
    misses++;
    if (misses % 3 === 0) speak('memoryMiss', 'wow', d);
  });
  App.on('memory:win', (d) => speak('memoryWin', 'cheer', d));

  // puzzle corner
  App.on('puzzle:hint', () => speak('puzzleHint', 'wink'));
  App.on('sudoku:win', () => speak('sudokuWin', 'cheer'));
  App.on('cross:bad', () => speak('crossmathBad', 'sad'));
  App.on('cross:win', () => speak('crossmathWin', 'cheer'));
  App.on('words:found', (d) => speak('wordsFound', 'happy', d));
  App.on('words:bad', () => speak('wordsBad', 'sad'));
  App.on('words:repeat', () => speak('wordsRepeat', 'wink'));
  App.on('words:bingo', () => speak('wordsBingo', 'wow', null, { ms: 5000 }));
  App.on('words:round', () => speak('wordsRound', 'cheer'));
  App.on('words:win', () => speak('wordsWin', 'cheer'));

  App.on('archive:open', (d) => speak('archivesOpen', 'wow', d));
  App.on('archive:done', () => speak('archivesDone', 'cheer'));

  App.on('finale:out', (d) => speak('finaleOut', 'wow', d));
  App.on('finale:done', () => speak('finaleDone', 'cheer', null, { ms: 6500 }));

  App.on('letter:open', () => speak('letterOpen', 'happy'));
  App.on('letter:done', () => speak('letterDone', 'happy'));

  let played = false;
  App.on('screen', (d) => {
    if (d.name === 'music') played = false;
  });
  App.on('music:play', () => {
    if (played) return;
    played = true;
    speak('musicPlay', 'happy');
  });
  App.on('music:error', () => {
    clearTimeout(introT); // don't let the screen's intro line talk over the error
    speak('musicError', 'sad', null, { ms: 9000 });
  });

  /* ---------- tap her for a tip ---------- */
  av.addEventListener('click', () => {
    const n = App.current;
    const arr = (T[n] && T[n].length ? T[n] : T.default) || [];
    if (!arr.length) return;
    const i = (cycle['tip:' + n] || 0) % arr.length;
    cycle['tip:' + n] = i + 1;
    say(App.fmt(arr[i]), 'wink', { ms: 6500 });
  });

  // Read-only hooks for the automated test pass
  App.dbg = App.dbg || {};
  App.dbg.guide = {
    text: () => textEl.textContent,
    on: () => bubble.classList.contains('on'),
    mood: () => mood,
    away: () => dock.classList.contains('away')
  };
})();
