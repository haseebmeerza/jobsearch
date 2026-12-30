import requests,re,json,html,time,datetime
from concurrent.futures import ThreadPoolExecutor
B='https://www.jobbank.gc.ca'
H={'User-Agent':'Mozilla/5.0 (personal job search, once daily)'}
CATS={'Data entry':['14111'],'Bookkeeping':['12200'],'Accountant':['11100'],'Accounting / AR / AP':['14200'],'Office management':['13100','12010']}
def txt(x): return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',x or '')).split())
def get(u):
    r=requests.get(u,headers=H,timeout=30); r.raise_for_status(); return r.text
def field(a,c):
    m=re.search(r'<li class="%s">(.*?)</li>'%c,a,re.S); return txt(m.group(1)) if m else ''
found={}
for cat,codes in CATS.items():
    for n in codes:
        page=get(B+'/jobsearch/jobsearch?fsrc=32&sort=D&fn21='+n)
        for a in re.findall(r'<article[^>]*id="article-.*?</article>',page,re.S)[:20]:
            i=re.search(r'article-(\d+)',a).group(1)
            t=re.search(r'class="noctitle">(.*?)</span>',a,re.S)
            found.setdefault(i,{'cat':cat,'title':txt(t.group(1)) if t else '','company':field(a,'business'),'location':field(a,'location').replace('Location ',''),'salary':field(a,'salary').replace('Salary ','').replace('Salary: ',''),'date':field(a,'date'),'link':B+'/jobsearch/jobposting/'+i})
def check(j):
    try: p=get(j['link'])
    except Exception: return None
    t=txt(p)
    if 'with or without a valid Canadian work permit' not in t: return None
    m=re.search(r'Tasks(.{20,700}?)(?:Benefits|Who can apply|How to apply|Experience and specialization|Additional information|Personal suitability|Work conditions|Credentials|$)',t)
    j['tasks']=m.group(1).strip(' :') if m else ''
    for k,pat in (('education',r'Education:? (.{5,160}?) (?:Experience|Work setting|Tasks|On site|Physical)'),('experience',r'Experience:? (\d.{0,30}?years?(?: or more)?|1 year to less than 2 years|Will train|Experience an asset)')):
        m=re.search(pat,t); j[k]=m.group(1).strip() if m else ''
    try: j['date']=datetime.datetime.strptime(j['date'],'%B %d, %Y').strftime('%d/%m/%Y')
    except Exception: pass
    return j
with ThreadPoolExecutor(4) as ex: items=[j for j in ex.map(check,found.values()) if j]
def key(j):
    try: return datetime.datetime.strptime(j['date'],'%d/%m/%Y')
    except Exception: return datetime.datetime.min
items.sort(key=key,reverse=True)
if found:
    json.dump({'updated':datetime.date.today().strftime('%d/%m/%Y'),'checked':len(found),'items':items},open('canada.json','w'),ensure_ascii=False,indent=0)
print(len(found),len(items))
