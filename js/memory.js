/* Screen 5: memory match. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const M = cfg.memory;
  const grid = $('#m-grid');

  let first = null;
  let busy = false;
  let moves = 0;
  let found = 0;
  let total = 0;
  let t0 = 0;
  let clock = 0;
  let flipTimer = 0;

  const clockText = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const elapsed = () => (t0 ? Math.floor((Date.now() - t0) / 1000) : 0);

  function stats() {
    $('#m-moves').textContent = moves;
    $('#m-time').textContent = clockText(elapsed());
    $('#m-pairs').textContent = found + '/' + total;
  }

  function faceContent(p) {
    const holder = document.createDocumentFragment();
    const icon = () => {
      const s = document.createElement('span');
      s.className = 'micon';
      s.textContent = p.icon || '💗';
      return s;
    };
    if (p.image) {
      const img = new Image();
      img.alt = '';
      img.className = 'mimg';
      img.addEventListener('error', () => {
        img.replaceWith(icon());
      });
      img.src = p.image;
      holder.appendChild(img);
    } else {
      holder.appendChild(icon());
    }
    return holder;
  }

  function build() {
    clearInterval(clock);
    clearTimeout(flipTimer);
    const pairs = M.pairs.slice(0, 10);
    total = pairs.length;
    found = 0;
    moves = 0;
    first = null;
    busy = false;
    t0 = 0;
    const cols = total >= 10 ? 5 : 4;
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', Math.ceil((total * 2) / cols));
    const deck = App.shuffle(pairs.flatMap((p, i) => [{ p: p, i: i }, { p: p, i: i }]));
    grid.innerHTML = '';
    deck.forEach((d) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mcard';
      b.dataset.id = d.i;
      b.setAttribute('aria-label', 'Face-down card');
      const inner = document.createElement('span');
      inner.className = 'mcard-in';
      const back = document.createElement('span');
      back.className = 'mface mback';
      back.innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><use href="#i-reticle"/></svg>';
      const front = document.createElement('span');
      front.className = 'mface mfront';
      front.appendChild(faceContent(d.p));
      inner.appendChild(back);
      inner.appendChild(front);
      b.appendChild(inner);
      b.addEventListener('click', () => flip(b, d.p));
      grid.appendChild(b);
    });
    $('#m-win').hidden = true;
    $('#m-caption').textContent = '';
    stats();
  }

  function flip(b, p) {
    if (busy || b.classList.contains('up')) return;
    if (!t0) {
      t0 = Date.now();
      clock = setInterval(stats, 500);
    }
    b.classList.add('up');
    b.setAttribute('aria-label', p.label || 'Card');
    sfx.flip();
    if (!first) {
      first = b;
      return;
    }
    const a = first;
    first = null;
    moves++;
    if (a.dataset.id === b.dataset.id) {
      a.classList.add('done');
      b.classList.add('done');
      found++;
      sfx.match();
      App.emit('memory:match', { found: found, total: total });
      $('#m-caption').textContent = p.label || '';
      stats();
      if (found === total) win();
    } else {
      busy = true;
      App.emit('memory:miss', { moves: moves });
      stats();
      flipTimer = setTimeout(() => {
        a.classList.remove('up');
        b.classList.remove('up');
        a.setAttribute('aria-label', 'Face-down card');
        b.setAttribute('aria-label', 'Face-down card');
        busy = false;
      }, 780);
    }
  }

  function win() {
    clearInterval(clock);
    stats();
    $('#m-win-text').textContent =
      'All ' + total + ' pairs found in ' + moves + ' moves and ' + clockText(elapsed()) + '.';
    setTimeout(() => {
      $('#m-win').hidden = false;
      App.emit('memory:win', { moves: moves });
      sfx.win();
      App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.55, 80);
      $('#screen-memory').scrollTo({ top: 9999, behavior: 'smooth' });
    }, 650);
  }

  $('#m-shuffle').addEventListener('click', () => {
    sfx.click();
    build();
  });
  $('#m-next').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('memory', {
    enter() {
      build();
    },
    leave() {
      clearInterval(clock);
      clearTimeout(flipTimer);
    }
  });
})();
