/* Boot: text from config, HUD, background hearts, mute button, dev panel, first screen. */
(function () {
  'use strict';
  const { $, $$, cfg } = App;

  // Text placeholders: <el data-cfg="welcome.title"> gets its text from js/config.js
  $$('[data-cfg]').forEach((n) => {
    const v = App.get(cfg, n.dataset.cfg);
    if (v != null) n.textContent = App.fmt(v);
  });

  document.title = 'For ' + (cfg.herName || 'my bebi');

  // Step bar
  const steps = $('#hud-steps');
  App.order.forEach(() => steps.appendChild(document.createElement('i')));

  // A few slow hearts in the background
  const floaties = $('#floaties');
  for (let i = 0; i < 8; i++) {
    const s = document.createElement('span');
    s.className = 'floaty';
    s.textContent = '♥';
    s.style.left = Math.round(Math.random() * 96) + '%';
    s.style.fontSize = 12 + Math.round(Math.random() * 16) + 'px';
    s.style.animationDuration = 16 + Math.round(Math.random() * 12) + 's';
    s.style.animationDelay = -Math.round(Math.random() * 24) + 's';
    floaties.appendChild(s);
  }

  // Sound toggle
  const mute = $('#btn-mute');
  function paintMute() {
    const m = App.sfx.muted;
    mute.classList.toggle('muted', m);
    mute.setAttribute('aria-pressed', String(m));
    mute.setAttribute('aria-label', m ? 'Sound off' : 'Sound on');
  }
  mute.addEventListener('click', () => {
    App.sfx.setMuted(!App.sfx.muted);
    paintMute();
    if (!App.sfx.muted) App.sfx.click();
  });
  paintMute();
  document.addEventListener('pointerdown', () => App.sfx.ensure(), { once: true, passive: true });

  // Dev panel: add ?dev=1 to the address to jump between screens while testing
  const dev = /[?&]dev=1/.test(window.location.search);
  if (dev) {
    const panel = $('#devpanel');
    panel.hidden = false;
    App.order.forEach((name) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.addEventListener('click', () => App.go(name));
      panel.appendChild(b);
    });
    if (cfg.isSample) {
      const warn = document.createElement('p');
      warn.textContent = 'Sample content is still on. Edit js/config.js, then set isSample to false.';
      panel.appendChild(warn);
    }
  }
  if (cfg.isSample && window.console) {
    console.warn('[bebi] Sample content is still on. Edit js/config.js, then set isSample to false.');
  }

  const hash = window.location.hash.replace('#', '');
  App.go(dev && App.order.indexOf(hash) > -1 ? hash : 'welcome');
})();
