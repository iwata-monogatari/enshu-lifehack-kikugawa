(() => {
  const byId = id => document.getElementById(id);
  const field = byId('kc-query'), select = byId('kc-district'), open = byId('kc-open');
  const key = 'kc-district-kikugawa';
  const official = open.href;
  const urls = new Map(Array.from(document.querySelectorAll('#kc-all [data-code]'), a => [a.dataset.code, a.href]));
  const options = Array.from(select.options).slice(1).map(o => ({
    name:o.value, code:o.parentNode.label[0], label:o.text
  }));
  function normalize(text) {
    return text.normalize('NFKC').replace(/\s|自治会|菊川市/g,'').replace(/[ケヶ]/g,'ケ')
      .replace(/([一二三四五])丁目/g,(_,n)=>'一二三四五'.indexOf(n)+1).replace(/(\d)丁目/g,'$1');
  }
  function sync() {
    const entry = options.find(x => x.name === select.value);
    open.href = entry ? urls.get(entry.code) : official;
    open.textContent = entry ? entry.name+'（'+entry.code+'）の収集日を開く（市公式PDF）' : '市のカレンダー一覧を開く';
  }
  function save() {
    sync();
    try {
      if (select.value) localStorage.setItem(key, select.value);
      else localStorage.removeItem(key);
      byId('kc-saved').textContent = select.value ? 'このブラウザに選択を保存しました。' : '選んだ自治会だけをこのブラウザに保存します。';
    } catch {byId('kc-saved').textContent='このブラウザでは保存できません。';}
  }
  function filter() {
    const q = normalize(field.value);
    const matches = options.filter(x => normalize(x.name).includes(q) || x.code===q.toUpperCase());
    select.replaceChildren(new Option(q && matches.length ? '候補から選択してください' : 'すべての自治会（市の一覧）',''));
    let group;
    for (const x of matches) {
      if (group?.label !== x.code+'地区') {
        group = document.createElement('optgroup');
        group.label = x.code+'地区';
        select.append(group);
      }
      group.append(new Option(x.label,x.name));
    }
    byId('kc-status').textContent = matches.length ?
      (matches.length===1 ? '候補は1件です。自治会名を確認してPDFを開いてください。' :
        matches.length+'件'+(q ? '。該当する自治会を下で選んでください。' : 'から選べます。')) :
      '該当なし。名前を短くするか、市の一覧で確認してください。';
    if (matches.length === 1) select.value = matches[0].name;
    sync();
  }
  field.addEventListener('input',filter);
  select.addEventListener('change',save);
  open.addEventListener('click',()=>{if(select.value)save();});
  byId('kc-reset').addEventListener('click',()=>{field.value='';filter();save();field.focus();});
  try {
    const saved = localStorage.getItem(key);
    if (options.some(x=>x.name===saved)) select.value = saved;
  } catch {byId('kc-saved').textContent='このブラウザでは保存できません。';}
  sync();
  const day = 86400000, jst = 9*3600000;
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now(), today = Math.floor((now+jst)/day);
    const date = new Date(today*day);
    const iso = date.toISOString().slice(0,10);
    const expired = iso > '2027-03-31';
    byId('kc-finder').hidden = expired;
    byId('kc-expired').hidden = !expired;
    byId('kc-all').hidden = expired;
    byId('kc-today').hidden = false;
    byId('kc-today').textContent = '今日は '+(date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日（'+'日月火水木金土'[date.getUTCDay()]+'）・日本時間';
    let first = true;
    let next = day - (now+jst)%day;
    for (const li of document.querySelectorAll('.kc-dl')) {
      const n = Date.parse(li.dataset.date+'T00:00:00Z')/day - today;
      const end = li.dataset.end ? Date.parse(li.dataset.end) : null;
      const past = n<0 || (end && now>=end);
      if (end && end>now) next = Math.min(next,end-now);
      li.classList.toggle('kc-past',Boolean(past));
      li.classList.toggle('kc-next',Boolean(!past && first));
      li.querySelector('.kc-left').textContent = past ? '掲載期限を過ぎました' : n === 0 ? '本日まで（受付時刻に注意）' : 'あと'+n+'日';
      if (!past) first=false;
    }
    byId('kc-finished').hidden = !first;
    timer=setTimeout(refresh,next+50);
  }
  refresh();
  window.addEventListener('pageshow',refresh);
})();
