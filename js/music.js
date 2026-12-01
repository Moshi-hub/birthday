/* Screen 9: guitar performance player. Plain <audio> so it works from any host. */
(function () {
  'use strict';
  const { $, cfg } = App;
  const P = cfg.music;
  const tracks = P.tracks;

  const au = $('#p-audio');
  const player = $('#player');
  const playBtn = $('#p-play');
  const seek = $('#p-seek');
  const msg = $('#p-msg');
  const list = $('#p-list');

  const ICON_PLAY = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

  let idx = 0;
  let seeking = false;

  const clock = (s) => {
    if (!isFinite(s)) return '0:00';
    s = Math.max(0, Math.floor(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  // equalizer bars: pure CSS animation, runs only while playing
  const eq = $('#p-eq');
  for (let i = 0; i < 22; i++) {
    const b = document.createElement('i');
    b.style.setProperty('--d', (0.45 + Math.random() * 0.7).toFixed(2) + 's');
    b.style.setProperty('--dl', (-Math.random()).toFixed(2) + 's');
    eq.appendChild(b);
  }

  function setPlaying(on) {
    player.classList.toggle('playing', on);
    playBtn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
    playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
  }

  function markList() {
    Array.from(list.children).forEach((li, i) => {
      li.firstChild.classList.toggle('on', i === idx);
    });
  }

  function load(i, autoplay) {
    idx = (i + tracks.length) % tracks.length;
    const t = tracks[idx];
    msg.textContent = '';
    $('#p-title').textContent = App.fmt(t.title || '');
    $('#p-sub').textContent = App.fmt(t.subtitle || '');
    $('#p-cover').style.backgroundImage = t.cover
      ? 'url("' + t.cover + '"), linear-gradient(135deg, #ff4d9d, #9b5cff)'
      : '';
    seek.value = 0;
    $('#p-cur').textContent = '0:00';
    $('#p-dur').textContent = '0:00';
    au.src = t.src;
    au.load();
    markList();
    setPlaying(false);
    if (autoplay) play();
  }

  function play() {
    const p = au.play();
    if (p && p.catch) {
      p.catch(() => {
        /* the error event explains missing files; autoplay blocks need no message */
      });
    }
  }

  playBtn.addEventListener('click', () => {
    App.sfx.ensure();
    if (au.paused) play();
    else au.pause();
  });
  $('#p-prev').addEventListener('click', () => load(idx - 1, !au.paused));
  $('#p-nextt').addEventListener('click', () => load(idx + 1, !au.paused));
  $('#p-vol').addEventListener('input', (e) => (au.volume = e.target.value / 100));
  au.volume = 0.85;

  seek.addEventListener('pointerdown', () => (seeking = true));
  seek.addEventListener('pointerup', () => (seeking = false));
  seek.addEventListener('input', () => {
    if (isFinite(au.duration)) {
      au.currentTime = (seek.value / 1000) * au.duration;
      $('#p-cur').textContent = clock(au.currentTime);
    }
  });

  au.addEventListener('play', () => {
    setPlaying(true);
    App.emit('music:play');
  });
  au.addEventListener('pause', () => setPlaying(false));
  au.addEventListener('loadedmetadata', () => ($('#p-dur').textContent = clock(au.duration)));
  au.addEventListener('timeupdate', () => {
    $('#p-cur').textContent = clock(au.currentTime);
    if (!seeking && isFinite(au.duration) && au.duration > 0) {
      seek.value = (au.currentTime / au.duration) * 1000;
    }
  });
  au.addEventListener('ended', () => {
    if (idx < tracks.length - 1) {
      load(idx + 1, true);
    } else {
      setPlaying(false);
      seek.value = 0;
      App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.4, 50);
    }
  });
  au.addEventListener('error', () => {
    setPlaying(false);
    App.emit('music:error');
    msg.textContent =
      'This song didn\'t load. Check that ' + tracks[idx].src + ' exists and matches js/config.js.';
  });

  if (tracks.length > 1) {
    tracks.forEach((t, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = App.fmt(t.title || 'Song ' + (i + 1));
      b.addEventListener('click', () => load(i, true));
      li.appendChild(b);
      list.appendChild(li);
    });
  }

  $('#p-outro').textContent = App.fmt(P.outro || '');
  $('#p-replay').addEventListener('click', () => {
    App.sfx.click();
    App.go('welcome');
  });

  App.register('music', {
    enter() {
      load(0, false);
    },
    leave() {
      au.pause();
    }
  });
})();
