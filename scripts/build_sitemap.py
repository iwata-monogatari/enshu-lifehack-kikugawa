#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""topics_master.json + トップページ/利用規約からsitemap.xmlを生成する。
実行: python3 scripts/build_sitemap.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://kikugawa.enshu-lifehack.com'
PUBLISHABLE_STATUSES = ('ai-checked', 'machine-verified', 'human-verified', 'published')

def main():
    ledger = json.loads((ROOT / 'data/topics_master.json').read_text(encoding='utf-8'))
    published = [t for t in ledger if t.get('status') in PUBLISHABLE_STATUSES]
    portal_path = ROOT / 'data/portal_pages.json'
    portal = json.loads(portal_path.read_text(encoding='utf-8')) if portal_path.exists() else []
    editorial = json.loads((ROOT / 'data/portal_content.json').read_text(encoding='utf-8'))
    recent = {item['href']: item['review_date'] for item in editorial['articles'] if item.get('review_date')}
    recent.update({item['href']: item['sitemap_lastmod'] for item in published if item.get('sitemap_lastmod')})
    if editorial.get('home_search'):
        recent['/'] = editorial['home_search']['date']
    calendar = ROOT / 'kurashi-calendar/index.html'
    if calendar.is_file():
        import re
        match = re.search(r'"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"', calendar.read_text(encoding='utf-8'))
        if match:
            recent['/kurashi-calendar/'] = match.group(1)
    current = editorial['current_information']
    recent['/updates/'] = current.get('updated', current['date'])
    for article in editorial['articles']:
        if article.get('latest_sections') and article['href'] in recent:
            recent[article['href']] = max(recent.get(article['href'], ''), article['latest_sections']['date'])
    urls = ['/', '/terms/'] + sorted({t['href'] for t in published} | {t['href'] for t in portal} | ({'/kurashi-calendar/'} if calendar.is_file() else set()))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        lastmod = f'<lastmod>{recent[u]}</lastmod>' if u in recent else ''
        lines.append(f'<url><loc>{SITE}{u}</loc>{lastmod}</url>')
    lines.append('</urlset>')
    out = ROOT / 'sitemap.xml'
    out.write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')
    print(f'生成完了: {out}（{len(urls)}件）')

if __name__ == '__main__':
    main()
