"""Convert catalog_full.json (crawl output) into ../data/catalog.json used by the site build."""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(here, 'catalog_full.json'), encoding='utf-8'))
P = d['products']
out = {'categories': [], 'sale': d['sale'], 'products': {}}
for c in d['categories']:
    out['categories'].append({'slug': c['slug'], 'name': c['name'], 'icon': c.get('icon'), 'products': c['products'],
                              'subs': [{'slug': s['slug'], 'name': s['name'], 'products': s['products']} for s in c['subs']]})
for k, p in P.items():
    out['products'][k] = {'id': p['id'], 'name': p['name'], 'price': p['price'], 'old': p['old'], 'img': p['img'],
                          'stock': p['stock'], 'unit': p.get('unit', 'шт'), 'new': 'Новий' in p['stickers'],
                          'sale': 'Розпродаж' in p['stickers'] or bool(p['old']), 'ws': len(p.get('wholesale', [])) == 4,
                          'desc': p.get('desc', ''), 'crumbs': p.get('crumbs', []), 'maker': p.get('maker')}
json.dump(out, open(os.path.join(here, '..', 'data', 'catalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out['products']), 'products')
