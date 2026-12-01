/* Screens 1 to 3: welcome, identity check, access granted. */
(function () {
  'use strict';
  const { $, $$, cfg, sfx } = App;
  App.dbg = App.dbg || {};

  /* ---------- 1. Welcome ---------- */
  const W = cfg.welcome;
  const yes = $('#w-yes');
  const no = $('#w-no');
  const taunt = $('#w-taunt');
  const row = $('#w-btns');
  let dodges = 0;
  let gaveUp = false;
  let lastDodge = 0;
  let spacer = null;
  let accepting = false;

  function resetNo() {
    dodges = 0;
    gaveUp = false;
    accepting = false;
    no.classList.remove('floating', 'btn-primary');
    no.classList.add('btn-ghost');
    no.style.left = '';
    no.style.top = '';
    no.textContent = App.fmt(W.noLabel);
    if (spacer) {
      spacer.remove();
      spacer = null;
    }
    taunt.textContent = '';
  }

  function overlaps(x, y, w, h, r) {
    return x < r.right + 14 && x + w > r.left - 14 && y < r.bottom + 14 && y + h > r.top - 14;
  }

  function dodge() {
    if (gaveUp) return;
    const now = Date.now();
    if (now - lastDodge < 250) return;
    lastDodge = now;
    dodges++;
    sfx.click();
    taunt.textContent = App.fmt(W.noTaunts[Math.min(dodges - 1, W.noTaunts.length - 1)] || '');
    if (dodges >= W.dodgesBeforeGiveUp) {
      giveUp();
      return;
    }
    App.emit('welcome:dodge', { n: dodges });
    const r = no.getBoundingClientRect();
    if (!no.classList.contains('floating')) {
      spacer = document.createElement('span');
      spacer.className = 'btn-spacer';
      spacer.style.width = r.width + 'px';
      spacer.style.height = r.height + 'px';
      row.insertBefore(spacer, no);
      no.style.left = r.left + 'px';
      no.style.top = r.top + 'px';
      no.classList.add('floating');
      void no.offsetWidth; // let the browser register the start position
    }
    const yr = yes.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let x, y, tries = 0;
    do {
      x = 14 + Math.random() * Math.max(1, vw - r.width - 28);
      y = 76 + Math.random() * Math.max(1, vh - r.height - 96);
      tries++;
    } while (tries < 14 && overlaps(x, y, r.width, r.height, yr));
    no.style.left = x + 'px';
    no.style.top = y + 'px';
  }

  function giveUp() {
    gaveUp = true;
    no.classList.remove('floating', 'btn-ghost');
    no.classList.add('btn-primary');
    no.style.left = '';
    no.style.top = '';
    if (spacer) {
      spacer.remove();
      spacer = null;
    }
    no.textContent = App.fmt(W.giveUpLabel);
    App.emit('welcome:giveup');
  }

  function accept() {
    if (accepting) return;
    accepting = true;
    sfx.ok();
    App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.6, 70);
    setTimeout(() => App.go('quiz'), 380);
  }

  no.addEventListener('pointerenter', dodge);
  no.addEventListener('click', () => (gaveUp ? accept() : dodge()));
  yes.addEventListener('click', accept);

  App.register('welcome', {
    enter() {
      resetNo();
    }
  });

  /* ---------- 2. Identity check ---------- */
  const Q = cfg.quiz;
  const qs = Q.questions;
  const form = $('#q-form');
  const input = $('#q-input');
  const submit = $('#q-submit');
  const optsBox = $('#q-opts');
  const msg = $('#q-msg');
  let qi = 0;
  let wrong = 0;
  let locked = false;
  let qTimer = 0;

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const isText = (q) => Array.isArray(q.accept) && q.accept.length > 0;

  // lowercase, no accents, no punctuation, single spaces
  const norm = (s) =>
    String(s)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  function lev(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 1) return 2;
    let prev = [];
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // True when the typed text counts as one of the accepted answers.
  function matches(text, accept) {
    const n = norm(text);
    if (!n) return false;
    const sq = n.replace(/ /g, '');
    const padded = ' ' + n + ' ';
    return accept.some((a) => {
      const an = norm(a);
      if (!an) return false;
      const asq = an.replace(/ /g, '');
      if (sq === asq) return true; // "Pop-up" = "pop up" = "popup"
      if (padded.indexOf(' ' + an + ' ') > -1) return true; // answer sits inside a longer sentence
      if (asq.length >= 5 && lev(sq, asq) <= 1) return true; // one typo on a longer word
      return false;
    });
  }
  App.dbg.matchAnswer = matches;

  function setLocked(on) {
    locked = on;
    input.disabled = on;
    submit.disabled = on;
  }

  function renderQ() {
    const q = qs[qi];
    wrong = 0;
    $('#q-count').textContent = 'Question ' + (qi + 1) + ' of ' + qs.length;
    $('#q-bar').style.width = (qi / qs.length) * 100 + '%';
    $('#q-text').textContent = App.fmt(q.q);
    msg.textContent = '';
    msg.className = 'quiz-msg';
    optsBox.innerHTML = '';
    if (isText(q)) {
      optsBox.hidden = true;
      form.hidden = false;
      input.value = '';
      input.placeholder = q.placeholder || 'Type your answer';
      setLocked(false);
      if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        try { input.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      }
    } else {
      locked = false;
      form.hidden = true;
      optsBox.hidden = false;
      const items = q.options.map((t, i) => ({ t: t, ok: i === q.answer }));
      if (Q.shuffleOptions) App.shuffle(items);
      items.forEach((it) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt';
        b.textContent = App.fmt(it.t);
        b.addEventListener('click', () => chooseOption(b, it.ok));
        optsBox.appendChild(b);
      });
    }
  }

  function advance() {
    qi++;
    if (qi >= qs.length) {
      $('#q-bar').style.width = '100%';
      App.go('confirm');
    } else {
      renderQ();
    }
  }

  function onCorrect(q) {
    locked = true;
    sfx.ok();
    msg.className = 'quiz-msg good';
    msg.textContent = App.fmt(q.right || pick(Q.rightMsgs));
    App.emit('quiz:right', { i: qi, n: qs.length });
    qTimer = setTimeout(advance, 1100);
  }

  function onWrong(q) {
    wrong++;
    sfx.bad();
    msg.className = 'quiz-msg bad';
    msg.textContent = App.fmt(q.wrongMsg || pick(Q.wrongMsgs));
    const revealAt = Q.revealAfter || 4;
    if (q.reveal && wrong >= revealAt) {
      const t = App.fmt(q.reveal);
      msg.textContent += ' Clue: ' + t;
      App.emit('quiz:hint', { text: t });
    } else if (q.hint && wrong >= 2) {
      const t = App.fmt(q.hint);
      msg.textContent += ' Hint: ' + t;
      App.emit('quiz:hint', { text: t });
    } else {
      App.emit('quiz:wrong', { tries: wrong });
    }
  }

  function chooseOption(btn, ok) {
    if (locked || btn.disabled) return;
    const q = qs[qi];
    if (ok) {
      btn.classList.add('good');
      $$('#q-opts .opt').forEach((b) => (b.disabled = true));
      onCorrect(q);
    } else {
      btn.disabled = true;
      btn.classList.add('bad');
      onWrong(q);
    }
  }

  function shake() {
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (locked) return;
    const q = qs[qi];
    const v = input.value.trim();
    if (!v) {
      shake();
      input.focus();
      return;
    }
    if (matches(v, q.accept)) {
      onCorrect(q);
      setLocked(true);
    } else {
      shake();
      onWrong(q);
      input.select();
    }
  });

  App.register('quiz', {
    enter() {
      qi = 0;
      renderQ();
    },
    leave() {
      clearTimeout(qTimer);
    }
  });

  /* ---------- 3. Access granted ---------- */
  const C = cfg.confirm;
  let scanTimers = [];

  const MISSIONS = [
    ['Aim training', 'Warm up those reflexes.'],
    ['Memory match', 'Find every pair.'],
    ['Puzzle corner', 'Sudoku, cross math and word tiles. Skip any you like.'],
    ['Memory archives', 'Open the photos.'],
    ['Birthday finale', 'Make a wish.'],
    ['Letter', 'Words from my heart.'],
    ['Songs', 'Guitar and voice, just for you.']
  ];
  $('#c-missions').innerHTML = MISSIONS.map(
    (m, i) =>
      '<li><b>' + (i + 1) + '</b><span><strong>' + App.esc(m[0]) + '</strong>' + App.esc(m[1]) + '</span></li>'
  ).join('');

  $('#c-accept').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('confirm', {
    enter() {
      const texts = C.scanTexts;
      const bar = $('#c-scan-bar');
      const txt = $('#c-scan-text');
      $('#c-scan').hidden = false;
      $('#c-done').hidden = true;
      bar.style.width = '0%';
      txt.textContent = texts[0];
      texts.forEach((t, i) => {
        scanTimers.push(
          setTimeout(() => {
            txt.textContent = t;
            bar.style.width = Math.round(((i + 1) / texts.length) * 100) + '%';
            sfx.tick();
          }, 300 + i * 850)
        );
      });
      scanTimers.push(
        setTimeout(() => {
          $('#c-scan').hidden = true;
          $('#c-done').hidden = false;
          sfx.ok();
          App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.35, 100);
          App.emit('confirm:done');
        }, 300 + texts.length * 850 + 450)
      );
    },
    leave() {
      scanTimers.forEach(clearTimeout);
      scanTimers = [];
    }
  });
})();
