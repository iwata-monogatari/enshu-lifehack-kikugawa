import { searchTopics } from './search-core.mjs?v=20261212';

const input = document.getElementById('site-search-input');
const results = document.getElementById('search-results');
let pending, revision = 0;
function getIndex() {
  if (!pending) {
    pending = fetch('/search-index.json?v=20261212')
      .then(response => {
        if (!response.ok) throw Error('Search unavailable');
        return response.json();
      })
      .then(items => {
        if (!Array.isArray(items) || !items.length) throw Error('No index');
        return items;
      }).catch(error => { pending = null; throw error; });
  }
  return pending;
}
function el(tag, text, props={}) {
  const node = Object.assign(document.createElement(tag),props);
  if (text) node.textContent = text;
  return node;
}
function icon(value, className='') {
  const node = el('span',value,{className});
  node.setAttribute('aria-hidden','true');
  return node;
}
function display(query, items, failed) {
  const heading = el('h2',failed ? '検索データを読み込めませんでした' : '「'+query+'」の検索候補');
  const out = document.createDocumentFragment();
  out.append(heading);
  if (items.length) {
    const ul = el('ul');
    for (const item of items) {
      const li = el('li');
      const a = el('a','',{className:'search-hit',href:item.href});
      const label = el('span');
      label.append(el('strong',item.title.replace(/^\S+\s+(?=\S)/u, match => match.trim() === item.icon ? '' : match)),el('span',item.category));
      a.append(icon(item.icon,'result-ic'),label,icon('›'));
      li.append(a);
      ul.append(li);
    }
    out.append(ul);
  } else {
    out.append(el('p',failed ? 'もう一度検索するか、分野の一覧から探してください。' : '一致するガイドを見つけられませんでした。短い言葉に変えるか、質問集から探せます。',{className:'mini'}));
    out.append(el('a','13分野の一覧を見る',{href:'#category-links'}));
  }
  const actions = el('div','',{className:'search-tools'});
  actions.append(el('a','質問集でも検索する',{href:'/questions/?q='+encodeURIComponent(query)}));
  const close = el('button','検索をクリア',{type:'button',className:'reset-search'});
  close.addEventListener('click',()=>{input.value=''; run(); input.focus();});
  actions.append(close);
  out.append(actions);
  results.replaceChildren(out);
}
async function run() {
  const id = ++revision;
  const query = input.value.trim().slice(0,80);
  if (!query) {results.replaceChildren();return;}
  try {
    const index = await getIndex();
    if (id === revision) display(query, searchTopics(index,query),false);
  } catch {
    if (id === revision) display(query,[],true);
  }
}
input.form.addEventListener('submit',event=>{
  event.preventDefault();
  if (!input.value.trim()) {input.focus();return;}
  run();
  if (matchMedia('(max-width:740px)').matches) {
    input.blur();
    input.scrollIntoView({block:'start'});
  }
});
input.addEventListener('input',event=>{if(!event.isComposing)run();});
input.addEventListener('compositionend',run);
const initial = new URLSearchParams(location.search).get('q');
if (initial) { input.value=initial.slice(0,80); run(); }
else if (input.value) run();
