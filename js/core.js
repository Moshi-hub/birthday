/* Core: screen router, sound effects, confetti, helpers. */
(function () {
  'use strict';

  const cfg = window.BEBI_CONFIG || {};
  const App = (window.App = {
    cfg: cfg,
    screens: {},
    current: null,
    order: ['welcome', 'quiz', 'confirm', 'aim', 'memory', 'sudoku', 'crossmath', 'words', 'archives', 'finale', 'letter', 'music'],
    names: {
      welcome: 'Welcome',
      quiz: 'Verification',
      confirm: 'Access granted',
      aim: 'Aim training',
      memory: 'Memory match',
      sudoku: 'Sudoku',
      crossmath: 'Cross math',
      words: 'Word tiles',
      archives: 'Memory archives',
      finale: 'Birthday finale',
      letter: 'Letter',
      music: 'Songs'
    }
  });

  /* ---------- helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  App.$ = $;
  App.$$ = $$;

  // Tiny event bus: screens announce what happened (App.emit), the guide listens (App.on).
  App.events = {};
  App.on = (name, fn) => {
    (App.events[name] = App.events[name] || []).push(fn);
  };
  App.emit = (name, data) => {
    (App.events[name] || []).forEach((fn) => {
      try {
        fn(data || {});
      } catch (e) {
        if (window.console) console.error(e);
      }
    });
  };

  App.get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  App.fmt = (s) =>
    String(s == null ? '' : s)
      .replace(/\{her\}/g, cfg.herName || 'Bebi')
      .replace(/\{you\}/g, cfg.yourName || '')
      .replace(/\{guide\}/g, (cfg.guide && cfg.guide.name) || 'Pip');
  App.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  };
  App.store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? d : v;
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) {
        /* storage blocked: ignore */
      }
    }
  };
  // Heart outline centred on (0,0). Caller sets fillStyle and calls fill().
  App.heartPath = (c, s) => {
    c.beginPath();
    c.moveTo(0, s * 0.4);
    c.bezierCurveTo(-s * 1.0, -s * 0.2, -s * 0.55, -s * 0.95, 0, -s * 0.4);
    c.bezierCurveTo(s * 0.55, -s * 0.95, s * 1.0, -s * 0.2, 0, s * 0.4);
    c.closePath();
  };

  /* ---------- screen router ---------- */
  App.register = (name, hooks) => {
    App.screens[name] = hooks || {};
  };

  App.go = (name, opts) => {
    const next = $('#screen-' + name);
    if (!next) return;
    if (App.current && App.screens[App.current] && App.screens[App.current].leave) {
      App.screens[App.current].leave();
    }
    const prev = App.current && $('#screen-' + App.current);
    if (prev) prev.classList.remove('active');
    next.classList.add('active');
    next.scrollTop = 0;
    App.current = name;
    updateHud();
    const s = App.screens[name];
    if (s && s.enter) s.enter(opts || {});
    App.emit('screen', { name: name });
  };

  App.next = () => {
    const i = App.order.indexOf(App.current);
    if (i >= 0 && i < App.order.length - 1) App.go(App.order[i + 1]);
  };

  function updateHud() {
    const i = App.order.indexOf(App.current);
    $$('#hud-steps i').forEach((n, k) => {
      n.className = k < i ? 'done' : k === i ? 'on' : '';
    });
    $('#hud-name').textContent = App.names[App.current] || '';
    $('#hud-count').textContent = 'Step ' + (i + 1) + ' of ' + App.order.length;
  }

  /* ---------- sound effects (generated, no audio files needed) ---------- */
  App.sfx = (function () {
    let ctx = null;
    let master = null;
    let muted = App.store.get('bebi_muted', '0') === '1';
    let melodyGain = null;

    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function tone(freq, dur, type, vol, when, slideTo, dest) {
      if (muted) return;
      const c = ensure();
      if (!c) return;
      const t = c.currentTime + (when || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(dest || master);
      o.start(t);
      o.stop(t + dur + 0.03);
    }

    function noise(dur, vol) {
      if (muted) return;
      const c = ensure();
      if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      const filt = c.createBiquadFilter();
      const g = c.createGain();
      filt.type = 'highpass';
      filt.frequency.value = 900;
      g.gain.value = vol || 0.15;
      src.buffer = buf;
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start();
    }

    return {
      ensure: ensure,
      get muted() {
        return muted;
      },
      setMuted(v) {
        muted = !!v;
        App.store.set('bebi_muted', muted ? '1' : '0');
        if (muted) this.stopMelody();
      },
      click() { tone(660, 0.07, 'triangle', 0.12); },
      tick() { tone(1000, 0.05, 'square', 0.05); },
      pop() { tone(720, 0.07, 'sine', 0.07, 0, 1050); },
      go() { tone(1250, 0.28, 'sine', 0.2); },
      flip() { tone(420, 0.06, 'triangle', 0.09); },
      hit() { tone(880, 0.1, 'sine', 0.22, 0, 1400); tone(1320, 0.09, 'triangle', 0.1, 0.04); },
      miss() { tone(150, 0.1, 'square', 0.05, 0, 95); },
      bad() { tone(190, 0.24, 'sawtooth', 0.1, 0, 95); },
      ok() { tone(523, 0.1, 'sine', 0.17); tone(659, 0.1, 'sine', 0.17, 0.09); tone(784, 0.18, 'sine', 0.17, 0.18); },
      match() { tone(784, 0.1, 'sine', 0.17); tone(988, 0.18, 'sine', 0.17, 0.09); },
      win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.18, i * 0.1)); },
      poof() { noise(0.26, 0.17); tone(300, 0.12, 'sine', 0.06, 0, 120); },
      // "Happy birthday" on a soft triangle wave. Returns nothing; stop with stopMelody().
      melody() {
        if (muted) return;
        const c = ensure();
        if (!c) return;
        this.stopMelody();
        melodyGain = c.createGain();
        melodyGain.gain.value = 1;
        melodyGain.connect(master);
        const G4 = 392, A4 = 440, B4 = 493.88, C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
        const notes = [
          [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
          [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [D5, 1], [C5, 2],
          [G4, 0.75], [G4, 0.25], [G5, 1], [E5, 1], [C5, 1], [B4, 1], [A4, 2],
          [F5, 0.75], [F5, 0.25], [E5, 1], [C5, 1], [D5, 1], [C5, 2]
        ];
        const beat = 0.5;
        let t = 0.15;
        notes.forEach((n) => {
          tone(n[0], n[1] * beat * 0.92, 'triangle', 0.13, t, null, melodyGain);
          t += n[1] * beat;
        });
      },
      stopMelody() {
        if (melodyGain && ctx) {
          try {
            melodyGain.gain.cancelScheduledValues(0);
            melodyGain.gain.setValueAtTime(0, ctx.currentTime);
          } catch (e) { /* ignore */ }
        }
        melodyGain = null;
      }
    };
  })();

  /* ---------- confetti ---------- */
  App.confetti = (function () {
    const cv = $('#confetti');
    const c = cv.getContext('2d');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const COLORS = ['#ff4d9d', '#ffc2e0', '#fff0f7', '#9b5cff', '#c9a6ff', '#ff86c0'];
    let W = 0, H = 0, parts = [], raf = 0, last = 0, rainUntil = 0;

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', size);
    size();

    function add(x, y, vx, vy) {
      parts.push({
        x: x, y: y, vx: vx, vy: vy,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
        w: 6 + Math.random() * 7, h: 9 + Math.random() * 9,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        heart: Math.random() < 0.28,
        t: 0, life: 2.6 + Math.random() * 1.6,
        sway: Math.random() * 6.28
      });
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now < rainUntil) {
        for (let i = 0; i < 3; i++) add(Math.random() * W, -14, (Math.random() - 0.5) * 60, 90 + Math.random() * 120);
      }
      c.clearRect(0, 0, W, H);
      parts = parts.filter((p) => p.t < p.life && p.y < H + 30);
      parts.forEach((p) => {
        p.t += dt;
        p.vy += 520 * dt;
        p.vx *= 0.992;
        p.x += (p.vx + Math.sin(p.t * 5 + p.sway) * 24) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.globalAlpha = Math.max(0, Math.min(1, (p.life - p.t) * 1.6));
        c.fillStyle = p.color;
        if (p.heart) {
          App.heartPath(c, p.w * 0.9);
          c.fill();
        } else {
          c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        c.restore();
      });
      if (parts.length || now < rainUntil) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
        c.clearRect(0, 0, W, H);
      }
    }

    function start() {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    return {
      burst(x, y, n) {
        const count = Math.round((n || 120) * (reduce ? 0.3 : 1));
        const cx = x == null ? W / 2 : x;
        const cy = y == null ? H * 0.5 : y;
        for (let i = 0; i < count; i++) {
          const a = Math.random() * 6.283;
          const s = 160 + Math.random() * 380;
          add(cx, cy, Math.cos(a) * s, Math.sin(a) * s - 220);
        }
        start();
      },
      rain(ms) {
        if (reduce) return;
        rainUntil = performance.now() + (ms || 3500);
        start();
      },
      clear() {
        parts = [];
        rainUntil = 0;
      }
    };
  })();
})();
