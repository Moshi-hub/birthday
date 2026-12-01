/* Viewer: a simple pop-up for reading a memory or looking at a photo full size.
   Used by the memory archives and by the photos hanging above the birthday cake. */
(function () {
  'use strict';
  const { $ } = App;
  const root = $('#viewer');
  const img = $('#v-img');
  const tag = $('#v-tag');
  const title = $('#v-title');
  const text = $('#v-text');
  const closeBtn = $('#v-close');
  let opener = null;
  let onClose = null;

  img.addEventListener('error', () => {
    img.hidden = true;
  });

  // o: { src, alt, tag, title, text, onClose }. onClose runs once, after the pop-up is closed.
  function open(o) {
    opener = document.activeElement;
    onClose = typeof o.onClose === 'function' ? o.onClose : null;
    if (o.src) {
      img.hidden = false;
      img.alt = o.alt || o.title || '';
      img.src = o.src;
    } else {
      img.hidden = true;
    }
    tag.textContent = o.tag || '';
    tag.hidden = !o.tag;
    title.textContent = o.title || '';
    title.hidden = !o.title;
    text.textContent = o.text || '';
    text.hidden = !o.text;
    root.hidden = false;
    root.scrollTop = 0;
    const card = root.firstElementChild;
    if (card) card.scrollTop = 0;
    document.body.classList.add('viewer-open');
    closeBtn.focus();
    App.sfx.click();
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    document.body.classList.remove('viewer-open');
    img.removeAttribute('src');
    if (opener && opener.focus) {
      try { opener.focus(); } catch (e) { /* ignore */ }
    }
    opener = null;
    const cb = onClose;
    onClose = null;
    if (cb) cb();
  }

  closeBtn.addEventListener('click', close);
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Tab') {
      e.preventDefault();
      closeBtn.focus();
    }
  });

  App.viewer = { open: open, close: close, isOpen: () => !root.hidden };
})();
