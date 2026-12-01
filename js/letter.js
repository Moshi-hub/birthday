/* Screen 8: personal letter with a typewriter reveal. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const L = cfg.letter;
  const stage = $('#l-stage');
  const paper = $('#l-paper');
  const textBox = $('#l-text');
  const sign = $('#l-sign');
  const actions = $('#l-actions');
  const skipBtn = $('#l-skip');
  const nextBtn = $('#l-next');
  const screen = $('#screen-letter');

  let timer = 0;
  let paras = [];
  let els = [];
  let pi = 0;
  let ci = 0;
  let finished = false;
  let hasSign = false;

  function reset() {
    clearTimeout(timer);
    stage.hidden = false;
    paper.hidden = true;
    sign.hidden = true;
    actions.hidden = true;
    skipBtn.hidden = false;
    nextBtn.hidden = true;
    textBox.innerHTML = '';
    finished = false;
    pi = 0;
    ci = 0;
    paras = L.paragraphs.map((p) => App.fmt(p));
    const greet = App.fmt(L.greeting).trim();
    $('#l-greet').textContent = greet;
    $('#l-greet').hidden = !greet;
    const off = App.fmt(L.signoff).trim();
    const sig = App.fmt(L.signature).trim();
    hasSign = !!(off || sig);
    sign.innerHTML = '';
    if (off) {
      const a = document.createElement('span');
      a.textContent = off;
      sign.appendChild(a);
    }
    if (sig) {
      const b = document.createElement('strong');
      b.textContent = sig;
      sign.appendChild(b);
    }
  }

  function open() {
    sfx.ok();
    App.emit('letter:open');
    stage.hidden = true;
    paper.hidden = false;
    actions.hidden = false;
    els = paras.map(() => {
      const p = document.createElement('p');
      textBox.appendChild(p);
      return p;
    });
    step();
  }

  function finish() {
    const wasDone = finished;
    finished = true;
    clearTimeout(timer);
    els.forEach((p, i) => {
      p.textContent = paras[i];
      p.classList.remove('typing');
    });
    sign.hidden = !hasSign;
    skipBtn.hidden = true;
    nextBtn.hidden = false;
    screen.scrollTo({ top: screen.scrollHeight, behavior: 'smooth' });
    if (!wasDone) App.emit('letter:done');
  }

  function step() {
    if (finished) return;
    if (pi >= paras.length) {
      finish();
      return;
    }
    const full = paras[pi];
    const p = els[pi];
    p.classList.add('typing');
    ci++;
    p.textContent = full.slice(0, ci);
    if (ci % 3 === 0) sfx.tick();
    if (ci >= full.length) {
      p.classList.remove('typing');
      pi++;
      ci = 0;
      timer = setTimeout(step, 520);
    } else {
      const ch = full.charAt(ci - 1);
      timer = setTimeout(step, /[.,!?]/.test(ch) ? 170 : 26);
    }
    screen.scrollTo({ top: screen.scrollHeight });
  }

  $('#l-envelope').addEventListener('click', open);
  skipBtn.addEventListener('click', () => {
    sfx.click();
    finish();
  });
  nextBtn.addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('letter', {
    enter() {
      reset();
    },
    leave() {
      clearTimeout(timer);
    }
  });
})();
