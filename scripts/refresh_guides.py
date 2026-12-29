"""Refresh guide metadata, district navigation and accessible icons after a portal build."""
import html
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
SPECIAL = {
    'start-living/garbage-sorting-calendar': '菊川市のごみ収集日は自治会ごとに異なります。自治会名からA〜Jの区分と公式カレンダーを探す方法、紙の配布場所、分別と年末年始の確認先を案内します。',
    'start-living/certificates': '住民票、戸籍、印鑑登録証明書など、菊川市で必要な証明書を取るときのガイドです。提出先が求める記載内容、取り方、本人確認書類を確認できます。',
    'start-living/resident-registration': '菊川市で住民票の写しを取得するには。窓口とコンビニ交付の違い、必要なもの、手数料や交付時間の確認先をまとめました。',
    'health-medical/night-holiday-medical': '菊川市で夜間・土日祝に受診するときの案内です。小笠掛川急患診療所の診療時間と事前連絡、通常の土曜日や深夜の受診先を市の時間帯別一覧で確認できます。',
    'health-medical/holiday-night-emergency-care': '菊川市から小笠掛川急患診療所を利用するときの受付時間・診療科・所在地と電話番号。平日夜間、日曜・祝日、年末年始の公式案内を確認できます。',
    'emergency/emergency-medical': '菊川市で救急車を呼ぶか迷ったときの電話相談。静岡県の#7119と子どもの#8000の対象、一般電話番号、夜間・休日の受診先を案内します。緊急時は119番へ。',
    'emergency/evacuation-hazard-map': '菊川市で避難のタイミングと避難先を確認するために、警戒レベルやハザードマップ、避難場所の探し方と市の防災情報をまとめました。',
    'parents-care/community-support-center': '菊川市の地域包括支援センターに介護の悩みを相談するときのガイドです。菊川・小笠の担当窓口、相談できること、事前に整理しておくことを確認できます。',
    'housing/sell-house': '菊川市で実家や土地を売る前に、名義や境界、建物の状態、税金を整理。空き家バンクや相続した空き家の税制について、公的な確認先を案内します。',
    'housing/vacant-house': '菊川市の空き家を管理する、貸す、売る、解体する場合の確認事項。空き家バンクや市の解体補助、税金の相談先を整理できます。',
    'living-soon/about-kikugawa': '静岡県菊川市で暮らす前に、生活圏や日常の移動を確認するためのガイド。住む場所を選ぶときの下調べと市の情報をまとめました。',
    'troubles-consult/farmland': '菊川市で田畑を相続したときの相談先。農地の届出、転用、農振除外、証明、売却や貸し借りに関する手続きを目的別に探せます。'
}
CLINIC = {'health-medical','health-medical/find-hospitals','health-medical/holiday-night-emergency-care','health-medical/night-holiday-medical','emergency/emergency-medical'}
CLINIC_NOTE = '<aside class="note"><p><b>緊急時は119番へ。</b> 受診先は曜日と時間帯で変わります。<a href="https://www.city.kikugawa.shizuoka.jp/kenkouchouju/kyuukan.html">市の受診先一覧</a>と<a href="/kurashi-calendar/#kc-med">急患診療所の受付時間・県の24時間電話相談</a>をご確認ください。</p><p class="mini">受診先と救急電話相談の確認日　2026年12月12日</p></aside>'

def refresh():
    categories=json.loads((DATA/'categories.json').read_text(encoding='utf-8'))['categories']
    content={x['href']:x for f in (DATA/'content').glob('*.json') for x in json.loads(f.read_text(encoding='utf-8'))}
    manual={t['href'] for t in json.loads((DATA/'topics_master.json').read_text(encoding='utf-8')) if t.get('render_mode')=='manual'}
    descriptions=set()
    for cat in categories:
        for item in [cat,*cat['items']]:
            href=urlsplit(item['url']).path
            if href in manual: continue
            slug=href[6:-1]
            path=ROOT/href[1:]/'index.html'
            text=path.read_text(encoding='utf-8')
            article=content[href]
            label=item.get('label') or cat['description'].split('（')[0]
            title='菊川市の'+label
            if label.startswith(('市','転出','家族','広い','住所','菊川','台風','火事','生活費','自習','親','相続で','住まい','引っ越し','農地を','家を','離れて','迷い犬','退職','税金が','道路の','災害','ハザード','契約','転居先','学校','子ども','ペット','犬の','公共','就農','おとな')):
                title=label+'（菊川市）'
            if slug=='living-soon/about-kikugawa': title='菊川市の住環境と生活圏'
            if slug=='start-living/city-hall-branches':title='菊川市役所と小笠支所の窓口・開庁時間'
            if slug=='start-living/garbage-sorting-calendar':title='菊川市のごみ収集日・自治会別カレンダー'
            if item is cat:
                title=cat['title']+'｜菊川市の'+label
                topics='、'.join(x['label'] for x in cat['items'][:4])
                desc=f"菊川市の「{cat['title']}」のガイド。{topics}など、{len(cat['items'])}の項目から手続きや公式の確認先を選べます。"
            elif slug in SPECIAL:
                desc=SPECIAL[slug]
            else:
                questions=[x['question'].strip('？?。 ') for x in article.get('qa',[])]
                if questions:
                    sample=''.join('「'+q+'」' for q in questions[:2])
                    desc=f'{title}。{sample}などの疑問に答えます。手順や公式の確認先も掲載しています。'
                else:
                    desc=article['lead']
            title=article.get('search_title') or title
            desc=article.get('search_description') or desc
            if desc in descriptions: raise ValueError('重複した説明文 '+href)
            descriptions.add(desc)
            old=re.search(r'<meta name="description" content="([^"]*)">',text)[1]
            head,body=text.split('</head>',1)
            if '/assets/guide-actions.js' not in head:
                head+='<script defer src="/assets/guide-actions.js?v=20261212"></script>'
            body=re.sub(r'(<script defer src="https://fujigaoka-analytics-worker\.[^"]+/tracker\.js"[^>]*></script>)(<!-- PART:footer:END -->)\s*\1',r'\1\2',body)
            head=head.replace(old,html.escape(desc,quote=True))
            head=re.sub(r'<title>.*?</title>',lambda m:'<title>'+html.escape(title)+' | 菊川ライフハック</title>',head,count=1)
            if slug in CLINIC and '受診先と救急電話相談の確認日' not in body:
                body=body.replace('<h2 class="sec">先に知っておきたいこと',CLINIC_NOTE+'<h2 class="sec">先に知っておきたいこと',1)
            # Limit icon handling to the breadcrumb, headline and heading decorations.
            main,after=body.split('</main>',1)
            em=r'[\U0001f000-\U0001faff\u2600-\u27bf]\ufe0f?(?:\u200d[\U0001f000-\U0001faff\u2600-\u27bf]\ufe0f?)*'
            main=re.sub(r'(<h[123](?: [^>]*)?>| ／ |<a href="/life/[^"]+">)('+em+r')(?= )',r'\1<span aria-hidden="true">\2</span>',main)
            text=head+'</head>'+main+'</main>'+after
            path.write_text(text,encoding='utf-8',newline='\n')
    print(f'個別の説明文を反映しました　{len(descriptions)}ページ')

if __name__ == '__main__':
    refresh()
