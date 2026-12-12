// data/topics_master.json（title/synonyms/category の手動管理データ）から
// 本文冒頭リードを実ページHTMLから抽出し、検索用の search-index.json を生成する。
// 本文全文は含めない（意図的）。実行: node scripts/build-search-index.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEAD_MAX_CHARS = 300;

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function pageFilePath(href) {
  if (href === '/') return path.join(ROOT, 'index.html');
  return path.join(ROOT, href.replace(/^\//, '').replace(/\/$/, ''), 'index.html');
}

function extractLead(href) {
  const filePath = pageFilePath(href);
  if (!fs.existsSync(filePath)) {
    return null; // life/未公開（draft・_staging行き）のため検索対象外
  }
  const html = fs.readFileSync(filePath, 'utf8');
  const m = html.match(/<p class="(?:lead|kc-lead)">([\s\S]*?)<\/p>/);
  if (!m) {
    console.warn(`[warn] leadが見つかりません（空扱い）: ${href}`);
    return '';
  }
  return stripTags(m[1]).slice(0, LEAD_MAX_CHARS);
}

function main() {
  const topicsMaster = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/topics_master.json'), 'utf8'));
  const portalPath = path.join(ROOT, 'data/portal_pages.json');
  if (fs.existsSync(portalPath)) topicsMaster.push(...JSON.parse(fs.readFileSync(portalPath, 'utf8')));
  topicsMaster.push({
    "href": "/kurashi-calendar/",
    "title": "菊川市のごみ収集カレンダー・休日診療・手続きの締切",
    "icon": "🗓️",
    "category": "暮らしカレンダー",
    "synonyms": [
      "ごみ",
      "ごみの日",
      "収集日",
      "ごみカレンダー",
      "暮らしカレンダー",
      "ごみ収集日",
      "地区別",
      "ごみ収集カレンダー",
      "自治会別",
      "年末年始 ごみ",
      "ごみ 持ち込み",
      "休日当番医",
      "ごみの日 いつ",
      "ごみ出し",
      "明日のごみ",
      "ごみ収集",
      "締切カレンダー"
    ]
  });
  const labels = new Map(JSON.parse(fs.readFileSync(path.join(ROOT,'data/categories.json'),'utf8'))
    .categories.flatMap(c=>c.items.map(item=>[new URL(item.url).pathname,item.label])));
  const extra = {
    '/life/emergency/emergency-medical/':['#7119','#8000','7119','8000','こども救急'],
    '/life/housing/sell-house/':['実家 売却','家を売りたい','空き家 売却'],
    '/for/family/':['実家じまい','親の家','実家の相談'],
    '/life/start-living/garbage-sorting-calendar/':['ごみ','ごみカレンダー'],
    '/life/start-living/how-to-garbage/':['ごみ','ごみの分別'],
    '/life/start-living/bulky-garbage-dropoff/':['粗大ごみ','大型ごみ','環境資源ギャラリー']
  };
  const searchIndex = topicsMaster
    .map((topic) => {
      const lead = extractLead(topic.href);
      if (lead === null) return null; // 未公開ページは検索インデックスから除外
      return {
        href: topic.href,
        icon: topic.icon,
        title: topic.title,
        category: topic.category,
        synonyms: [...new Set([...(topic.synonyms || []),labels.get(topic.href),...(extra[topic.href] || [])].filter(Boolean))],
        lead,
      };
    })
    .filter(Boolean);

  const outPath = path.join(ROOT, 'search-index.json');
  const json = JSON.stringify(searchIndex);
  fs.writeFileSync(outPath, json);

  const totalWords = searchIndex.reduce((sum, t) => {
    const text = `${t.title} ${t.category} ${t.synonyms.join(' ')} ${t.lead}`;
    return sum + text.split(/\s+|(?=[　-鿿])/).filter(Boolean).length;
  }, 0);

  console.log(`生成完了: ${outPath}`);
  console.log(`項目数: ${searchIndex.length}`);
  console.log(`ファイルサイズ: ${(json.length / 1024).toFixed(1)} KB`);
  console.log(`概算語数（参考値）: ${totalWords}`);
}

main();
