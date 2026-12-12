// Shared by the home page, updates and the seasonal notes on the guides.
(() => {
  const day = 86400000;
  const offset = 9 * 3600000;
  const panels = document.querySelectorAll('[data-notices]');
  function refresh() {
    const now = Date.now();
    for (const panel of panels) {
      const list = panel.querySelector('ul');
      const archive = panel.querySelector('details');
      for (const item of list.querySelectorAll('[data-until]')) {
        if (now < Date.parse(item.dataset.until)) continue;
        if (archive) {
          archive.querySelector('ul').append(item);
          archive.hidden = false;
        } else item.hidden = true;
      }
      if (!list.querySelector('li:not([hidden])')) {
        list.hidden = true;
        if (archive) panel.querySelector('[data-empty]').hidden = false;
        else if (!panel.querySelector('.portal-links')) panel.hidden = true;
        else panel.querySelector('[data-empty]').hidden = false;
      }
    }
    clearTimeout(timer);
    const next = Array.from(document.querySelectorAll('[data-notices] > ul > [data-until]:not([hidden])'),
      item => Date.parse(item.dataset.until) - now).filter(n => n > 0);
    timer = setTimeout(refresh, Math.min(day - ((now + offset) % day), ...next) + 50);
  }
  let timer;
  refresh();
  window.addEventListener('pageshow',refresh);
})();
