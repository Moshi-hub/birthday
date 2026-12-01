/* Screen 4: aim training. Player is planted: no movement, targets drift, you shoot. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const A = cfg.aim;
  const TAU = Math.PI * 2;

  const cv = $('#aim-canvas');
  const ctx = cv.getContext('2d');
  const arena = $('#aim-arena');
  const ov = $('#aim-ov');
  const hud = { time: $('#aim-time'), score: $('#aim-score'), acc: $('#aim-acc'), streak: $('#aim-streak') };

  let W = 300, H = 200, dpr = 1, raf = 0, last = 0;
  let state = 'idle'; // idle | brief | count | running | done
  let timers = [];
  let targets = [];
  let fx = [];
  let timeLeft = 0, score = 0, hits = 0, shots = 0, streak = 0, best = 0, spawnIn = 0, fails = 0;
  const mouse = { x: -99, y: -99, on: false };
  let sky = null;

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  /* ---------- sizing ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(200, arena.clientWidth);
    H = Math.max(160, arena.clientHeight);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#22104a');
    sky.addColorStop(1, '#0f0722');
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(arena);
  window.addEventListener('resize', resize);

  /* ---------- targets ---------- */
  const baseR = () => Math.max(20, Math.min(40, Math.min(W, H) * 0.075));
  const radius = (t) => {
    const k = t.age / t.life;
    return t.r0 * (1 - 0.45 * k * k);
  };

  function spawn() {
    const heart = Math.random() < A.heartChance;
    const r0 = baseR() * (heart ? 1.15 : 1) * (0.88 + Math.random() * 0.28);
    const m = r0 + 12;
    let x, y, tries = 0;
    do {
      x = m + Math.random() * Math.max(1, W - 2 * m);
      y = m + Math.random() * Math.max(1, H - 2 * m);
      tries++;
    } while (tries < 14 && targets.some((t) => Math.hypot(t.x - x, t.y - y) < (t.r0 + r0) * 1.6));
    const ang = Math.random() * TAU;
    const sp = (A.speedMin + Math.random() * (A.speedMax - A.speedMin)) * (Math.min(W, H) / 400);
    targets.push({
      x: x, y: y, r0: r0,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
      age: 0, life: A.targetLife * (0.9 + Math.random() * 0.25),
      type: heart ? 'heart' : 'orb'
    });
  }

  /* ---------- shooting ---------- */
  function shoot(ev) {
    if (state !== 'running') return;
    const r = cv.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const y = ev.clientY - r.top;
    mouse.x = x;
    mouse.y = y;
    mouse.on = ev.pointerType !== 'touch';
    shots++;
    const slack = ev.pointerType === 'touch' ? 12 : 2;
    let hit = null;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      const rr = radius(t) * (t.type === 'heart' ? 1.1 : 1) + slack;
      if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) <= rr * rr) {
        hit = t;
        targets.splice(i, 1);
        break;
      }
    }
    if (hit) {
      const pts = (hit.type === 'heart' ? 250 : 100) + Math.min(streak, 10) * 10;
      score += pts;
      hits++;
      streak++;
      best = Math.max(best, streak);
      fx.push({ kind: 'hit', x: hit.x, y: hit.y, r: radius(hit), text: '+' + pts, age: 0, life: 0.7 });
      sfx.hit();
      spawnIn = Math.min(spawnIn, 0.12);
    } else {
      streak = 0;
      fx.push({ kind: 'miss', x: x, y: y, age: 0, life: 0.35 });
      sfx.miss();
    }
    updateHud();
  }

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    shoot(e);
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.on = e.pointerType !== 'touch';
  });
  cv.addEventListener('pointerleave', () => (mouse.on = false));
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- HUD ---------- */
  function updateHud() {
    hud.time.textContent = timeLeft.toFixed(1);
    hud.score.textContent = score;
    hud.acc.textContent = shots ? Math.round((hits / shots) * 100) + '%' : '-';
    hud.streak.textContent = streak;
  }

  /* ---------- game flow ---------- */
  const show = (html) => {
    ov.innerHTML = html;
    ov.classList.add('show');
  };
  const hide = () => ov.classList.remove('show');

  function showBrief() {
    state = 'brief';
    targets = [];
    fx = [];
    const lines = A.brief
      .map((l) =>
        '<li>' + App.esc(App.fmt(l).replace('{hits}', A.passHits).replace('{secs}', A.duration)) + '</li>'
      )
      .join('');
    show(
      '<div class="ov-card"><h3 class="ov-title">' + App.esc(A.briefTitle) + '</h3>' +
        '<ul class="ov-list">' + lines + '</ul>' +
        '<button class="btn btn-primary" type="button" data-act="start">Start</button></div>'
    );
  }

  function countdown() {
    App.emit('aim:start');
    state = 'count';
    targets = [];
    fx = [];
    score = hits = shots = streak = best = 0;
    timeLeft = A.duration;
    updateHud();
    let n = 3;
    const step = () => {
      if (n > 0) {
        show('<div class="ov-big">' + n + '</div>');
        sfx.tick();
        n--;
        later(step, 700);
      } else {
        show('<div class="ov-big">Go</div>');
        sfx.go();
        later(begin, 420);
      }
    };
    step();
  }

  function begin() {
    hide();
    state = 'running';
    timeLeft = A.duration;
    spawnIn = 0.35;
    spawn();
    spawn();
    updateHud();
  }

  function finish() {
    state = 'done';
    targets = [];
    timeLeft = 0;
    updateHud();
    const acc = shots ? Math.round((hits / shots) * 100) : 0;
    const pass = hits >= A.passHits;
    const tier = pass ? 1 + (hits >= A.passHits * 1.4 ? 1 : 0) + (hits >= A.passHits * 1.8 ? 1 : 0) : 0;
    const rank = A.rankNames[Math.min(tier, A.rankNames.length - 1)];
    if (!pass) fails++;
    App.emit('aim:end', { pass: pass, hits: hits, score: score });
    let buttons = '<button class="btn btn-ghost" type="button" data-act="retry">Try again</button>';
    let line;
    if (pass) {
      line = 'Mission passed. Rank: ' + rank + '.';
      buttons += '<button class="btn btn-primary" type="button" data-act="next">Next mission</button>';
      sfx.win();
      App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.5, 90);
    } else {
      line = 'You hit ' + hits + ' and need ' + A.passHits + '. Rank: ' + rank + '.';
      if (fails >= 2) {
        buttons += '<button class="btn btn-primary" type="button" data-act="next">Skip, you earned it</button>';
      }
      sfx.bad();
    }
    show(
      '<div class="ov-card center"><h3 class="ov-title">' + (pass ? 'Nice shooting' : 'So close') + '</h3>' +
        '<p class="ov-line">' + App.esc(line) + '</p>' +
        '<div class="res-grid">' +
        '<div><span>Score</span><b>' + score + '</b></div>' +
        '<div><span>Hits</span><b>' + hits + '</b></div>' +
        '<div><span>Accuracy</span><b>' + acc + '%</b></div>' +
        '<div><span>Best streak</span><b>' + best + '</b></div>' +
        '</div><div class="btn-row">' + buttons + '</div></div>'
    );
  }

  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    sfx.click();
    const act = b.dataset.act;
    if (act === 'start' || act === 'retry') countdown();
    else if (act === 'next') App.next();
  });

  /* ---------- drawing ---------- */
  function drawTarget(t) {
    const r = radius(t);
    const left = 1 - t.age / t.life;
    ctx.save();
    ctx.translate(t.x, t.y);
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2);
    g.addColorStop(0, 'rgba(255,77,157,.38)');
    g.addColorStop(1, 'rgba(255,77,157,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2, 0, TAU);
    ctx.fill();
    if (t.type === 'heart') {
      ctx.fillStyle = '#ff4d9d';
      App.heartPath(ctx, r * 1.25);
      ctx.fill();
      ctx.fillStyle = '#ffc2e0';
      ctx.beginPath();
      ctx.arc(-r * 0.34, -r * 0.3, r * 0.17, 0, TAU);
      ctx.fill();
    } else {
      const rings = [['#9b5cff', 1], ['#ff4d9d', 0.72], ['#ffc2e0', 0.44], ['#ffffff', 0.17]];
      rings.forEach((p) => {
        ctx.fillStyle = p[0];
        ctx.beginPath();
        ctx.arc(0, 0, r * p[1], 0, TAU);
        ctx.fill();
      });
    }
    ctx.strokeStyle = 'rgba(255,240,247,.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * left);
    ctx.stroke();
    ctx.restore();
  }

  function drawFx(f) {
    const k = f.age / f.life;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    if (f.kind === 'hit') {
      ctx.strokeStyle = '#ffc2e0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (1 + k * 1.4), 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#fff0f7';
      ctx.font = '800 20px "Big Shoulders Display", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - f.r - 8 - k * 26);
    } else {
      ctx.strokeStyle = '#9b5cff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.x - 7, f.y - 7);
      ctx.lineTo(f.x + 7, f.y + 7);
      ctx.moveTo(f.x + 7, f.y - 7);
      ctx.lineTo(f.x - 7, f.y + 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrosshair() {
    if (!mouse.on || state === 'done' || state === 'brief') return;
    const x = mouse.x, y = mouse.y, gap = 5, len = 11;
    [['rgba(15,7,32,.9)', 5], ['#fff0f7', 2]].forEach((s) => {
      ctx.strokeStyle = s[0];
      ctx.lineWidth = s[1];
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - gap - len, y); ctx.lineTo(x - gap, y);
      ctx.moveTo(x + gap, y); ctx.lineTo(x + gap + len, y);
      ctx.moveTo(x, y - gap - len); ctx.lineTo(x, y - gap);
      ctx.moveTo(x, y + gap); ctx.lineTo(x, y + gap + len);
      ctx.stroke();
    });
    ctx.fillStyle = '#ff4d9d';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, TAU);
    ctx.fill();
  }

  function draw() {
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,194,224,.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 44) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
    for (let y = 0; y <= H; y += 44) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
    ctx.stroke();
    targets.forEach(drawTarget);
    fx.forEach(drawFx);
    drawCrosshair();
  }

  /* ---------- loop ---------- */
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === 'running') {
      timeLeft -= dt;
      spawnIn -= dt;
      if (spawnIn <= 0 && targets.length < A.maxTargets) {
        spawn();
        spawnIn = A.spawnEvery * (0.7 + Math.random() * 0.6);
      }
      targets.forEach((t) => {
        t.age += dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        const m = radius(t);
        if (t.x < m) { t.x = m; t.vx = Math.abs(t.vx); }
        else if (t.x > W - m) { t.x = W - m; t.vx = -Math.abs(t.vx); }
        if (t.y < m) { t.y = m; t.vy = Math.abs(t.vy); }
        else if (t.y > H - m) { t.y = H - m; t.vy = -Math.abs(t.vy); }
      });
      targets = targets.filter((t) => {
        if (t.age >= t.life) {
          streak = 0;
          spawnIn = Math.min(spawnIn, 0.15);
          return false;
        }
        return true;
      });
      if (timeLeft <= 0) finish();
      else updateHud();
    }
    fx.forEach((f) => (f.age += dt));
    fx = fx.filter((f) => f.age < f.life);
    draw();
    raf = requestAnimationFrame(tick);
  }

  App.register('aim', {
    enter() {
      clearTimers();
      resize();
      fails = 0;
      score = hits = shots = streak = best = 0;
      timeLeft = A.duration;
      updateHud();
      showBrief();
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    },
    leave() {
      clearTimers();
      cancelAnimationFrame(raf);
      raf = 0;
      state = 'idle';
    }
  });

  // Read-only hooks used by the automated test pass. Harmless in production.
  App.dbg = App.dbg || {};
  App.dbg.aimTargets = () => targets.map((t) => ({ x: t.x, y: t.y, r: radius(t) }));
  App.dbg.aimState = () => state;
})();
