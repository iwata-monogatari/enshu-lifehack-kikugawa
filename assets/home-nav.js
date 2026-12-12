(() => {
  const menu = document.querySelector('.portal-nav');
  const button = document.querySelector('.menu-toggle');
  document.querySelector('header.site .wrap').append(button);
  document.querySelector('[data-tea-photo]').addEventListener('click', () => {
    document.getElementById('tea-credit').closest('details').open = true;
  });
  menu.id = 'local-nav';
  const narrow = matchMedia('(max-width:740px)');
  function setOpen(open) {
    button.hidden = !narrow.matches;
    button.setAttribute('aria-expanded', String(open));
    menu.hidden = narrow.matches && !open;
  }
  button.addEventListener('click', () => setOpen(menu.hidden));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && narrow.matches && !menu.hidden) {
      setOpen(false);
      button.focus();
    }
  });
  narrow.addEventListener('change', () => setOpen(false));
  setOpen(false);
})();
