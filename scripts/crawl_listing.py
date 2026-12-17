import re, json, html, time, sys, os, concurrent.futures as cf, urllib.request
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/120'}
CACHE='crawl'
os.makedirs(CACHE, exist_ok=True)
def get(url):
    fn=os.path.join(CACHE, re.sub(r'[^a-zA-Z0-9]+','_',url.replace('https://boxy.ua',''))[:180]+'.html')
    if os.path.exists(fn): return open(fn,encoding='utf-8').read()
    for i in range(4):
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=40)
            s=r.read().decode('utf-8','replace'); open(fn,'w',encoding='utf-8').write(s); return s
        except Exception as e:
            print('ERR',url,e,file=sys.stderr); time.sleep(2*(i+1))
    return ''
def clean(t): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',t))).strip()
def cards(s):
    out=[]
    for m in re.finditer(r'<div class="product-item([^"]*)">\s*<a href="https://boxy.ua/products/([^"]+)" class="product-link">([\s\S]*?)</a>\s*<div class="product-item-buy[\s\S]*?product-id="(\d+)" product-amount="(-?\d+)"',s):
        cls,slug,body,pid,amt=m.groups()
        img=re.search(r"background-image: url\('([^']+)'\)",body)
        name=re.search(r'<div class="product-name">\s*<span>([\s\S]*?)</span>',body)
        price=re.search(r'<span class="current">([\d.,\s]+)</span>',body)
        old=re.search(r'<s>([\d.,\s]+)&nbsp;грн</s>',body)
        st=[clean(x) for x in re.findall(r'<div class="sticker [^"]*">([\s\S]*?)</div>',body)]
        out.append(dict(slug=slug,id=int(pid),stock=int(amt),name=clean(name.group(1)) if name else slug,
            price=float(price.group(1).replace(' ','').replace(',','.')) if price else None,
            old=float(old.group(1).replace(' ','').replace(',','.')) if old else None,
            img=img.group(1).split('?')[0] if img else None,stickers=st))
    return out
def maxpage(s,base):
    ps=[int(x) for x in re.findall(re.escape(base)+r'\?page=(\d+)',s)]
    return max(ps) if ps else 1
def listing(base):
    s=get(base); items=cards(s); mp=maxpage(s,base)
    urls=[f'{base}?page={i}' for i in range(2,mp+1)]
    with cf.ThreadPoolExecutor(6) as ex:
        for s2 in ex.map(get,urls): items+=cards(s2)
    return s,items
home=get('https://boxy.ua/')
cats=[]
seen=set()
for slug,name in re.findall(r'<a href="https://boxy.ua/categories/([a-z0-9-]+)"[^>]*>\s*(?:<[^>]+>\s*)*?([^<]{2,80}?)\s*</a>',home):
    pass
# use footer list for order/names
foot=re.findall(r'href="https://boxy.ua/categories/([a-z0-9-]+)"[^>]*>([^<]+)</a>',home)
for slug,name in foot:
    if slug in seen: continue
    seen.add(slug); cats.append(dict(slug=slug,name=clean(name)))
icons=dict()
for slug,img in re.findall(r'href="https://boxy.ua/categories/([a-z0-9-]+)"[^>]*>\s*(?:<[^>]*>\s*)*?<img[^>]*src="([^"]+)"',home):
    icons.setdefault(slug,img.split('?')[0])
print(len(cats),cats,file=sys.stderr)
allp={}
for c in cats:
    base='https://boxy.ua/categories/'+c['slug']
    s,items=listing(base)
    c['icon']=icons.get(c['slug'])
    subs=re.findall(r'href="(https://boxy.ua/categories/'+c['slug']+r'/([a-z0-9-]+))"\s*class="sort-link[^"]*">\s*([^<]+?)\s*</a>',s)
    c['subs']=[]
    for url,ss,sn in subs:
        if any(x['slug']==ss for x in c['subs']): continue
        _,its=listing(url)
        c['subs'].append(dict(slug=ss,name=clean(sn),products=[i['slug'] for i in its]))
        for i in its: allp.setdefault(i['slug'],i)
    c['products']=[i['slug'] for i in items]
    for i in items: allp.setdefault(i['slug'],i)
    print(c['slug'],len(items),len(c['subs']),file=sys.stderr)
_,sale=listing('https://boxy.ua/sale')
for i in sale: allp.setdefault(i['slug'],i)
json.dump(dict(categories=cats,sale=[i['slug'] for i in sale],products=allp),open('catalog_raw.json','w'),ensure_ascii=False,indent=1)
print('products',len(allp),'sale',len(sale),file=sys.stderr)
