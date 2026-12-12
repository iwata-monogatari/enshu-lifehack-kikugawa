// Native fragment links remain usable with no JavaScript, including shared URLs.
(() => {
  const tabs = document.querySelector('.type-tabs');
  if (tabs) {
    const items = Array.from(tabs.querySelectorAll('a[href^="#"]'), link => ({
      link, panel:document.getElementById(link.hash.slice(1))
    }));
    const group = document.querySelector('.type-panels');
    if (group && items.length && items.every(({panel}) => panel && group.contains(panel))) {
      tabs.setAttribute('role','navigation');
      for (const {link,panel} of items) {
        link.setAttribute('aria-controls',panel.id);
        panel.tabIndex = -1;
      }
      const select = current => {
        for (const {link,panel} of items) {
          const active = current === link;
          link.classList.toggle('is-active', active);
          if (active) link.setAttribute('aria-current','location');
          else link.removeAttribute('aria-current');
          panel.classList.toggle('is-active',active);
        }
      };
      function fromLocation() {
        const chosen = items.find(({link}) => link.hash === location.hash);
        select((chosen || items[0]).link);
      }
      fromLocation();
      group.classList.add('is-ready');
      // Reveal the target before the browser's default fragment scroll.
      tabs.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a');
        if (items.some(i=>i.link===link)) select(link);
      });
      window.addEventListener('hashchange',fromLocation);
      window.addEventListener('pageshow',fromLocation);
    }
  }
  const box = document.querySelector('.feedback-box');
  if (!box) return;
  const thanks = box.querySelector('.fb-thanks');
  thanks.setAttribute('role','status');
  thanks.tabIndex = -1;
  for (const btn of box.querySelectorAll('[data-feedback]')) {
    btn.dataset.trackClick = 'guide_feedback_'+btn.dataset.feedback;
    btn.addEventListener('click', () => {
      if (box.classList.contains('fb-done')) return;
      box.classList.add('fb-done');
      if (btn.dataset.feedback !== 'solved') {
        const help = document.createElement('div');
        help.className='portal-links';
        for (const [href,text] of [['/#site-search-input','別の言葉で検索'],['/questions/','質問集を開く'],['https://www.city.kikugawa.shizuoka.jp/','菊川市公式サイトへ']]) {
          const link = document.createElement('a');
          link.href=href;
          link.textContent=text;
          help.append(link);
        }
        box.append(help);
      }
      thanks.focus();
    });
  }
  box.classList.add('is-ready');
})();
