/* Screen 7: birthday finale. Cake, candles, optional microphone blowing, confetti, balloons. */
(function () {
  'use strict';
  const { $, $$, cfg, sfx } = App;
  const F = cfg.finale;
  const cakeBox = $('#f-cake');
  const balloons = $('#balloons');

  let total = 0;
  let out = 0;
  let done = false;
  let lastBlow = 0;
  let stream = null;
  let micCtx = null;
  let micTimer = 0;
  let timers = [];

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
  };

  /* ---------- cake drawing ---------- */
  function icing(x, y, w, fill) {
    const n = Math.max(3, Math.round(w / 26));
    const gap = (w - 20) / (n - 1);
    let o = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="8" fill="' + fill + '"/>';
    for (let i = 0; i < n; i++) {
      const cx = x + 10 + i * gap;
      const h = (i % 2 ? 10 : 22) + (i % 3) * 4;
      o += '<rect x="' + (cx - 6) + '" y="' + (y + 8) + '" width="12" height="' + h + '" rx="6" fill="' + fill + '"/>';
    }
    return o;
  }

  function cakeSvg(n) {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const sprinkleColors = ['#ff4d9d', '#fff0f7', '#9b5cff', '#ffc2e0'];
    const sprinkles = (x, y, w, h, k) => {
      let o = '';
      for (let i = 0; i < k; i++) {
        const cx = x + 14 + rnd() * (w - 28);
        const cy = y + 30 + rnd() * (h - 40);
        o += '<rect x="' + (cx - 4) + '" y="' + (cy - 1.5) + '" width="8" height="3" rx="1.5" fill="' +
          sprinkleColors[i % 4] + '" transform="rotate(' + Math.round(rnd() * 180) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')"/>';
      }
      return o;
    };
    const heart = (x, y, s) =>
      '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#fff0f7" d="M0 9C-12 0-11-9-5-9 -2-9 0-7 0-5 0-7 2-9 5-9 11-9 12 0 0 9z"/>';

    let s = '<svg class="cake-svg" viewBox="0 0 360 340" role="img" aria-label="Birthday cake with ' + n + ' candles">';
    s += '<defs>' +
      '<linearGradient id="cg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff86c0"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>' +
      '<linearGradient id="cg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b78bff"/><stop offset="1" stop-color="#7a3fe0"/></linearGradient>' +
      '<linearGradient id="cg3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3f3"/><stop offset="1" stop-color="#ffb3dc"/></linearGradient>' +
      '<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".55" stop-color="#ffb347"/><stop offset="1" stop-color="#ff4d9d"/></linearGradient>' +
      '<radialGradient id="fg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ff4d9d" stop-opacity="0"/></radialGradient>' +
      '</defs>';
    s += '<ellipse cx="180" cy="314" rx="164" ry="16" fill="#241046"/><ellipse cx="180" cy="309" rx="164" ry="14" fill="#3b1d70"/>';
    // bottom tier
    s += '<rect x="44" y="216" width="272" height="90" rx="16" fill="url(#cg1)"/>' + sprinkles(44, 216, 272, 90, 16) + icing(44, 216, 272, '#fff0f7');
    // middle tier
    s += '<rect x="82" y="146" width="196" height="78" rx="14" fill="url(#cg2)"/>' + heart(120, 196, 0.9) + heart(180, 204, 0.9) + heart(240, 196, 0.9) + icing(82, 146, 196, '#ffe3f3');
    // top tier
    s += '<rect x="120" y="84" width="120" height="70" rx="12" fill="url(#cg3)"/>' + sprinkles(120, 84, 120, 70, 8) + icing(120, 84, 120, '#ff86c0');

    const left = 142, right = 218;
    for (let i = 0; i < n; i++) {
      const cx = n === 1 ? 180 : left + (i * (right - left)) / (n - 1);
      const h = 30 + (i % 2) * 6;
      const top = 84 - h;
      s += '<g class="candle" data-i="' + i + '" tabindex="0" role="button" aria-label="Blow out candle ' + (i + 1) + '">' +
        '<circle class="glow" cx="' + cx.toFixed(1) + '" cy="' + (top - 14) + '" r="24" fill="url(#fg)"/>' +
        '<rect x="' + (cx - 4.5).toFixed(1) + '" y="' + top + '" width="9" height="' + (h + 3) + '" rx="2" fill="#fff0f7"/>' +
        '<rect x="' + (cx - 4.5).toFixed(1) + '" y="' + (top + 7) + '" width="9" height="5" fill="#ff4d9d"/>' +
        '<rect x="' + (cx - 4.5).toFixed(1) + '" y="' + (top + 18) + '" width="9" height="5" fill="#9b5cff"/>' +
        '<path class="flame" style="animation-delay:' + (i * 0.07).toFixed(2) + 's" fill="url(#fl)" d="M' + cx.toFixed(1) + ' ' + (top - 2) + ' c-7 -7 -6 -17 0 -25 c6 8 7 18 0 25z"/>' +
        '<path class="smoke" d="M' + cx.toFixed(1) + ' ' + (top - 8) + ' c6 -9 -6 -17 1 -28"/>' +
        '<rect class="hit" x="' + (cx - 14).toFixed(1) + '" y="' + (top - 40) + '" width="28" height="' + (h + 46) + '" fill="rgba(0,0,0,0)"/>' +
        '</g>';
    }
    return s + '</svg>';
  }

  /* ---------- blowing out candles ---------- */
  function blow(g) {
    if (done || g.classList.contains('out')) return;
    g.classList.add('out');
    g.setAttribute('aria-label', 'Candle ' + (Number(g.dataset.i) + 1) + ' is out');
    sfx.poof();
    out++;
    if (out >= total) celebrate();
    else App.emit('finale:out', { out: out, left: total - out, total: total });
  }

  function blowNext() {
    const g = $('#f-cake .candle:not(.out)');
    if (g) blow(g);
  }

  function setHint(t) {
    $('#f-hint').textContent = t;
  }

  async function startMic() {
    if (micCtx || done) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHint('This browser can\'t use the microphone. Tap the candles instead.');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
    } catch (e) {
      setHint('Microphone access was blocked. Tap the candles instead.');
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    micCtx = new AC();
    const src = micCtx.createMediaStreamSource(stream);
    const an = micCtx.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Uint8Array(an.fftSize);
    setHint('Listening. Blow toward your microphone.');
    $('#f-mic').disabled = true;
    micTimer = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      const now = Date.now();
      if (rms > F.blowThreshold && now - lastBlow > 320) {
        lastBlow = now;
        blowNext();
      }
    }, 90);
  }

  function stopMic() {
    clearInterval(micTimer);
    micTimer = 0;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    if (micCtx) {
      try { micCtx.close(); } catch (e) { /* ignore */ }
    }
    micCtx = null;
  }

  /* ---------- celebration ---------- */
  function launchBalloons() {
    const colors = ['#ff4d9d', '#9b5cff', '#ffc2e0', '#c9a6ff', '#ff86c0'];
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('span');
      b.className = 'balloon';
      b.style.left = 4 + Math.random() * 90 + '%';
      b.style.setProperty('--b', colors[i % colors.length]);
      b.style.setProperty('--d', 7 + Math.random() * 6 + 's');
      b.style.animationDelay = Math.random() * 3.2 + 's';
      balloons.appendChild(b);
    }
    later(() => (balloons.innerHTML = ''), 16000);
  }

  /* ---------- photos hanging above the cake ---------- */
  const garland = $('#f-garland');

  function buildGarland() {
    garland.innerHTML = '';
    garland.hidden = true;
    (F.photos || []).forEach((p, i) => {
      if (!p || !p.src) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gar-pic';
      b.style.setProperty('--r', (i % 2 ? 1 : -1) * (2 + (i % 3) * 1.5) + 'deg');
      b.style.setProperty('--d', (i * 0.16).toFixed(2) + 's');
      b.setAttribute('aria-label', 'Look at photo ' + (i + 1) + ' bigger');
      const img = new Image();
      img.alt = '';
      img.style.objectPosition = p.pos || '50% 50%';
      img.addEventListener('error', () => {
        b.remove();
        if (!garland.childElementCount) garland.hidden = true;
      });
      img.src = p.src;
      b.appendChild(img);
      b.addEventListener('click', () => App.viewer.open({ src: p.src, alt: 'Photo' }));
      garland.appendChild(b);
    });
  }

  function showGarland() {
    if (!garland.childElementCount) return;
    garland.hidden = false;
    garland.classList.remove('drop');
    void garland.offsetWidth;
    garland.classList.add('drop');
  }

  function celebrate() {
    done = true;
    App.emit('finale:done');
    stopMic();
    $('#f-title').textContent = App.fmt(F.doneTitle);
    $('#f-line').textContent = App.fmt(F.doneLine);
    $('#f-mic').hidden = true;
    setHint('');
    App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.45, 160);
    App.confetti.rain(3800);
    launchBalloons();
    showGarland();
    sfx.melody();
    later(() => {
      const nb = $('#f-next');
      nb.hidden = false;
      nb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 1300);
  }

  /* ---------- wiring ---------- */
  $('#f-mic').addEventListener('click', () => {
    sfx.click();
    startMic();
  });
  $('#f-next').addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('finale', {
    enter() {
      total = Math.max(1, Math.min(9, F.candles || 5));
      out = 0;
      done = false;
      lastBlow = 0;
      cakeBox.innerHTML = cakeSvg(total);
      $$('#f-cake .candle').forEach((g) => {
        g.addEventListener('click', () => blow(g));
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            blow(g);
          }
        });
      });
      $('#f-title').textContent = App.fmt(F.wishTitle);
      $('#f-line').textContent = App.fmt(F.wishLine);
      $('#f-mic').hidden = false;
      $('#f-mic').disabled = false;
      $('#f-next').hidden = true;
      setHint('');
      balloons.innerHTML = '';
      buildGarland();
    },
    leave() {
      garland.hidden = true;
      stopMic();
      timers.forEach(clearTimeout);
      timers = [];
      balloons.innerHTML = '';
      App.confetti.clear();
      sfx.stopMelody();
    }
  });
})();
