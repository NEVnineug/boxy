import re, json, html, sys, concurrent.futures as cf
from clib import get, clean
d=json.load(open('catalog_raw.json'))
P=d['products']
def detail(slug):
    s=get('https://boxy.ua/products/'+slug)
    r={}
    m=re.search(r'<div class="pdp-prose">([\s\S]*?)</div>\s*</div>',s)
    if m:
        t=re.sub(r'<(br|/p|/li)[^>]*>','\n',m.group(1)); r['desc']='\n'.join(x for x in (clean(l) for l in t.split('\n')) if x)
    r['gallery']=[x.split('?')[0] for x in re.findall(r'<div class="pdp-slide">\s*<img src="([^"]+)"',s)]
    cr=re.findall(r'<li>\s*<a href="https://boxy.ua/categories/([^"]+)">([^<]*)</a>',s.split('pdp-crumbs')[1].split('</nav>')[0]) if 'pdp-crumbs' in s else []
    r['crumbs']=[(a,clean(b)) for a,b in cr]
    st=re.search(r'pdp-stock\s+([^"]*)"[\s\S]*?</i>([^<]+)<',s)
    if st: r['avail']=clean(st.group(2))
    sv=re.search(r'pdp-stock__value">([^<]+)<',s); r['stockText']=clean(sv.group(1)) if sv else None
    u=re.search(r'unit="([^"]+)"',s); r['unit']=u.group(1) if u else 'шт'
    mf=re.search(r'Виробник: <b>([^<]+)</b>',s); r['maker']=clean(mf.group(1)) if mf else None
    meta=re.search(r'<div class="pdp-meta">([\s\S]*?)</div>',s)
    if meta: r['meta']=[clean(x) for x in re.findall(r'<span>([\s\S]*?)</span>',meta.group(1))]
    ws=re.findall(r'від <b>(\d+)</b> шт</td>\s*<td>([\d.]+) грн',s); r['wholesale']=[(int(a),float(b)) for a,b in ws]
    return slug,r
done=0
with cf.ThreadPoolExecutor(10) as ex:
    for slug,r in ex.map(detail,list(P)):
        P[slug].update(r); done+=1
        if done%200==0: print(done,file=sys.stderr)
json.dump(d,open('catalog_full.json','w'),ensure_ascii=False,indent=1)
print('ok',file=sys.stderr)
