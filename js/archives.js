/* Memory archives. Each photo starts locked. Tapping it opens a viewer with the big photo and the
   full message. After that she can tap the card again to read it again. */
(function () {
  'use strict';
  const { $, cfg, sfx } = App;
  const items = cfg.archives.items;
  const grid = $('#a-grid');
  const next = $('#a-next');
  let opened = 0;

  function update() {
    $('#a-count').textContent = opened + ' of ' + items.length + ' opened';
    next.disabled = opened < items.length;
  }

  function build() {
    grid.innerHTML = '';
    opened = 0;
    items.forEach((it, i) => {
      const card = document.createElement('article');
      card.className = 'polaroid';
      card.style.setProperty('--tilt', (i % 2 ? 1 : -1) * (1 + (i % 3) * 0.6) + 'deg');
      const title = App.fmt(it.title || '');

      const photo = document.createElement('div');
      photo.className = 'pol-photo';
      const emo = document.createElement('span');
      emo.className = 'pol-emoji';
      emo.textContent = it.emoji || '💗';
      photo.appendChild(emo);
      if (it.image) {
        const img = new Image();
        img.alt = '';
        img.style.objectPosition = it.pos || '50% 50%';
        img.addEventListener('load', () => photo.classList.add('has'));
        img.addEventListener('error', () => img.remove());
        img.src = it.image;
        photo.appendChild(img);
      }

      const meta = document.createElement('div');
      meta.className = 'pol-meta';
      const tag = App.fmt(it.date || '');
      meta.innerHTML =
        (tag ? '<p class="pol-date">' + App.esc(tag) + '</p>' : '') +
        '<h3 class="pol-title">' + App.esc(title) + '</h3>' +
        '<p class="pol-read">Tap to read again</p>';

      const lock = document.createElement('button');
      lock.type = 'button';
      lock.className = 'pol-lock';
      lock.setAttribute('aria-label', 'Open memory ' + (i + 1) + ': ' + title);
      lock.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><use href="#i-lock"/></svg><span>Tap to open</span>';

      function show() {
        const first = !card.classList.contains('open');
        if (first) {
          card.classList.add('open');
          card.tabIndex = 0;
          card.setAttribute('role', 'button');
          card.setAttribute('aria-label', 'Read again: ' + title);
          lock.tabIndex = -1;
          opened++;
          sfx.match();
          update();
        }
        const count = opened;
        App.viewer.open({
          src: it.image,
          alt: title,
          tag: tag,
          title: title,
          text: App.fmt(it.text || ''),
          // her reaction waits until she has finished reading
          onClose: first
            ? () => {
                App.emit('archive:open', { opened: count, total: items.length });
                if (count === items.length) {
                  App.emit('archive:done');
                  sfx.win();
                  App.confetti.burst(window.innerWidth / 2, window.innerHeight * 0.6, 70);
                }
              }
            : null
        });
      }

      lock.addEventListener('click', (e) => {
        e.stopPropagation();
        show();
      });
      card.addEventListener('click', () => {
        if (card.classList.contains('open')) show();
      });
      card.addEventListener('keydown', (e) => {
        if (e.target === card && card.classList.contains('open') && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          show();
        }
      });

      card.appendChild(photo);
      card.appendChild(meta);
      card.appendChild(lock);
      grid.appendChild(card);
    });
    update();
  }

  next.addEventListener('click', () => {
    sfx.click();
    App.next();
  });

  App.register('archives', {
    enter() {
      build();
    }
  });
})();
