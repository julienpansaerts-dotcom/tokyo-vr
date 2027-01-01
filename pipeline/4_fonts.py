"""Subset the four OFL display faces to the characters really used. Usage: python3 4_fonts.py (from tokyo-vr/)"""
import json,re,glob,os,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
src=''.join(open(f,encoding='utf8').read() for f in glob.glob('src/*.js'));names=''.join(''.join(b.get('t') or []) for b in json.load(open('static/data/tokyo.json'))['b'])
asc=''.join(map(chr,range(32,127)))+'éèêàçùôîûâÉ¥·—–’…°→↑‹›①②'
s1=''.join(sorted({c for c in src if ord(c)>0x2000 and ord(c)<0xfff0}));s2=''.join(sorted({c for c in names if ord(c)>127 and ord(c)<0xfff0}))
os.makedirs('static/fonts',exist_ok=True);[os.remove(f) for f in glob.glob('static/fonts/*')]
jobs=[('Dela Gothic One','400',s1+s2),('Noto Sans JP','500',s1+s2),('Noto Sans JP','700',s1),('Yuji Syuku','400',s1),('Potta One','400',s1)];out=[]
def one(a):
    fam,w,chars,i=a;fq=fam.replace(' ','+')+(':wght@'+w if fam.startswith('Noto') else '')
    css=get('https://fonts.googleapis.com/css2?family='+fq+'&text='+urllib.parse.quote(chars)).decode();r=[]
    for k,m in enumerate(re.finditer(r'src: url\((.*?)\)',css)):
        n=f"{fam.split()[0].lower()}{w}_{i}{k}.woff2";open('static/fonts/'+n,'wb').write(get(m[1]));r.append({'f':fam,'u':n,'r':','.join('U+%X'%ord(c) for c in chars),'w':w})
    return r
T=[]
for f,w,c in jobs:
    c=asc+''.join(sorted(set(c)-set(asc)))
    for i in range(0,len(c),380):T.append((f,w,c[i:i+380],i//380))
with ThreadPoolExecutor(8) as ex:
    for r in ex.map(one,T):out+=r
json.dump(out,open('static/fonts/fonts.json','w'));print(len(out),'files',sum(os.path.getsize(f) for f in glob.glob('static/fonts/*'))//1024,'KB')
