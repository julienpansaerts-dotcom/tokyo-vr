"""Overture/OSM -> compact city files (real metres, x=east, z=south, y=up).
usage: python3 2_build_city.py <zone> <data_dir> <out_dir>"""
import json,sys,math,re,struct,random
import numpy as np, mapbox_earcut as earcut
from PIL import Image,ImageDraw
from shapely.geometry import shape,Polygon,Point,LineString,MultiPolygon,box
from shapely.ops import unary_union,substring
from shapely import transform as _tf
from shapely.strtree import STRtree
from shapely import affinity,prepare,make_valid
Z,DD,OUT=sys.argv[1:4]
CFG=dict(o=(139.8030,35.7115),ext=(-1230,-780,1180,660),cell=160)
LON,LAT=CFG['o'];KX=111320*math.cos(math.radians(LAT))*1.0023;KY=110948
X0,Z0,X1,Z1=CFG['ext'];CELL=CFG['cell'];EXT=box(X0,Z0,X1,Z1)
pr=lambda x,y,z=None:((np.asarray(x)-LON)*KX,-(np.asarray(y)-LAT)*KY)
ll=lambda lo,la:(float((lo-LON)*KX),float(-(la-LAT)*KY))
def load(t):
    o=[]
    for f in json.load(open(f'{DD}/{Z}_{t}.json'))['features']:
        g=shape(f['geometry'])
        g=_tf(g,lambda c:np.column_stack(pr(c[:,0],c[:,1])))
        p=f['properties'];p['n']=(p.get('names') or {}).get('primary') or ''
        o.append((g,p))
    return o
def polys(g):
    if g.is_empty: return []
    if g.geom_type=='Polygon': return [g]
    return [q for s in getattr(g,'geoms',[]) for q in polys(s)]
random.seed(7)
# ---------------------------------------------------------------- terrain
# both districts sit on the Sumida alluvial flat (0-3 m above sea level): one level datum
nx=int(math.ceil((X1-X0)/CELL))+1;nz=int(math.ceil((Z1-Z0)/CELL))+1
H=np.zeros((nz,nx),np.float32)
def hgt(x,z):
    fx=min(max((x-X0)/CELL,0),nx-1.001);fz=min(max((z-Z0)/CELL,0),nz-1.001);i=int(fx);j=int(fz);u=fx-i;v=fz-j
    a,b,c,d=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
    return float(a+(b-a)*u+(d-b)*v if u>=v else a+(d-c)*u+(c-a)*v)
# ---------------------------------------------------------------- buildings
B=[(g,p) for g,p in load('building') if g.intersects(EXT)]
bl=[]
for g,p in B:
    for q in polys(make_valid(g)):
        if q.area>6: bl.append([q.simplify(.15),p])
bg=[b[0] for b in bl];T=STRtree(bg)
seg=[(g.intersection(EXT.buffer(60)),p,g) for g,p in load('segment') if g.intersects(EXT)]
def tags(p): return dict(p.get('road_flags') and [(f,1) for r in p['road_flags'] for f in (r.get('values') or [])] or [])
roads=[]
WID=dict(motorway=9,trunk=20,primary=18,secondary=15,tertiary=9,residential=5,unclassified=6,service=4,living_street=5,pedestrian=7)
MAJOR={'trunk','primary','secondary','tertiary'}
LR=[g for g,p,_ in seg if p['class'] in MAJOR];LT=STRtree(LR) if LR else None
def oneway(p):
    for r in p.get('access_restrictions') or []:
        w=r.get('when') or {}
        if r.get('access_type')=='denied' and w.get('heading')=='backward': return 1
    return 0
tunnels=[]
for g,p,full in seg:
    if p['subtype']!='road' or p['class'] not in WID: continue
    fl=tags(p)
    lev=max([r.get('value') or 0 for r in p.get('level_rules') or []] or [0])
    if 'is_tunnel' in fl or 'is_under_construction' in fl or 'is_indoor' in fl: continue
    if g.is_empty or g.length<1: continue
    w=WID[p['class']];c=p['class']
    gs=[g] if g.geom_type=='LineString' else [q for q in g.geoms if q.geom_type=='LineString']
    for l in gs:
        ds=[]
        for s in np.arange(2,max(l.length,3),8):
            pt=l.interpolate(s);k=T.nearest(pt);ds.append(bg[k].distance(pt))
        m=float(np.median(ds))
        ow=oneway(p)
        if c in MAJOR:
            if c!='tertiary' and ow: w=WID[c]*.55
            w=max(4.5,min(w,2*m-3))
        elif c!='motorway': w=max(2.6,min(2*m+.4,7.5 if c!='service' else 5))
        roads.append(dict(l=l,w=w,c=c,ow=ow,lev=lev,n=p['n'],can=2*m))
# ---------------------------------------------------------------- metro mouths (snapped on free pavement near the real exit)
sub=[]
for g,p,full in seg:
    if p['subtype']=='rail' and '浅草線' in p['n']:
        for q in ([full] if full.geom_type=='LineString' else full.geoms):
            sub+=[q.interpolate(t) for t in np.arange(0,q.length,5)]
bins={}
for q in sub:
    if -760<q.x<895: bins.setdefault(round(q.x/25),[]).append((q.x,q.y))
subway=LineString([np.mean(v,0) for k,v in sorted(bins.items())]).simplify(1.0)
STN=[dict(id='A18',n='浅草',p=(139.79657,35.70896)),dict(id='A19',n='本所吾妻橋',p=(139.80435,35.70856)),dict(id='A20',n='押上',p=(139.81277,35.71061))]
for t in STN: t['s']=round(subway.project(Point(*ll(*t.pop('p')))),1)
STN[2]['s']=min(STN[2]['s'],subway.length-85)
maj=unary_union([r['l'].buffer(r['w']/2,cap_style=2 if 0 else 1) for r in roads if r['c'] in MAJOR and r['lev']<=0])
maj=maj.buffer(4.5).buffer(-4.5)
minr=unary_union([r['l'].buffer(r['w']/2) for r in roads if r['c'] not in MAJOR and r['c'] not in('motorway','pedestrian') and r['lev']<=0])
mouths=[]
for t in (STN[0],STN[2]):
    best=None
    for ds in range(-60,61,1):
        o=subway.interpolate(t['s']+ds);q=subway.interpolate(t['s']+ds+1);tx_,tz_=q.x-o.x,q.y-o.y
        for lat in range(-15,16):
            x,z=o.x-tz_*lat,o.y+tx_*lat
            for sg in (1,-1):
                # stairs run along the track axis: local +z (descent) = sg*tangent
                a=math.atan2(-tx_*sg,tz_*sg);r=affinity.translate(affinity.rotate(box(-1.9,-.6,1.9,12.2),a,origin=(0,0),use_radians=True),x,z)
                near=sum(bg[i].intersection(r).area for i in T.query(r))
                sc=near*6+maj.intersection(r).area*3+minr.intersection(r).area*1.2+abs(ds)*.01+abs(lat)*.01
                if best is None or sc<best[0]: best=(sc,x,z,a,ds,lat,sg)
    sc,x,z,a,ds,lat,sg=best;t.update(ds=ds,lat=lat,sg=sg);mouths.append(dict(id=t['id'],x=x,z=z,a=a,y=0));print('mouth',t['id'],[round(v,2) for v in best])
holes=unary_union([affinity.translate(affinity.rotate(box(-1.45,0,1.45,10.6),math.degrees(m['a']),origin=(0,0)),m['x'],m['z']) for m in mouths])
# ---------------------------------------------------------------- ground cover, disjoint by priority
lu=load('land_use');land=load('land');wat=load('water');inf=load('infrastructure')
def U(l): return unary_union([make_valid(g) for g in l if g.geom_type in('Polygon','MultiPolygon') and g.area<9e5]).intersection(EXT) if l else Polygon()
water=unary_union([make_valid(g).intersection(EXT) for g,p in wat if g.geom_type.endswith('Polygon') and p['class']not in('ocean','swimming_pool') and p['subtype']!='ocean'])
bridge=unary_union([r['l'].buffer(r['w']/2+3) for r in roads if r['l'].intersects(water) and r['c'] in MAJOR|{'residential','unclassified','pedestrian'}]) if not water.is_empty else Polygon()
grass=U([g for g,p in lu if p['class'] in('grass','garden','flowerbed','village_green')]+[g for g,p in land if p['class'] in('forest','wood','shrub')])
gravel=U([g for g,p in lu if p['class'] in('park','cemetery','grave_yard','playground','pitch','recreation_ground','construction','brownfield')])
plaza=U([g for g,p in lu if p['class'] in('pedestrian','plaza')]+[g for g,p in seg and [(g,p) for g,p,_ in seg] if p['class']=='pedestrian' and g.geom_type.endswith('Polygon')])
ped=unary_union([r['l'].buffer(r['w']/2) for r in roads if r['c']=='pedestrian'])
if 1: # Senso-ji precinct is stone-paved
    hx,hz=ll(139.79675,35.71455);plaza=plaza.union(box(hx-62,hz-75,hx+70,hz+78)).difference(grass)
    kx,kz=ll(139.79637,35.7113);nx_,nz_=ll(139.79662,35.7138)
    ped=ped.union(LineString([(kx,kz),(nx_,nz_)]).buffer(6,cap_style=2))
layers=[];used=holes
def add(mid,g,dy):
    global used
    g=make_valid(g).intersection(EXT).difference(used);g=g.buffer(-.01).buffer(.01) if not g.is_empty else g
    layers.append((mid,g,dy));used=unary_union([used,g])
roadsU=maj
add(0,bridge.intersection(maj) if not bridge.is_empty else Polygon(),-.12)
add(6,bridge,0)
add(7,water,-3.2)
add(0,maj,-.12);add(8,ped,0)
add(3,plaza.intersection(box(-1e4,-1e4,1e4,1e4)),0)
add(1,minr,0);add(3,plaza,0);add(4,grass,0);add(5,gravel,0);add(6,EXT,0)
# clip every layer with the terrain triangles so that everything drapes exactly
TILE=160;tiles={}
def emit(mid,poly,dy,tri):
    poly=[q for q in polys(poly) if q.area>.02]
    for q in poly:
        rings=[np.array(q.exterior.coords)[:-1]]+[np.array(r.coords)[:-1] for r in q.interiors]
        v=np.concatenate(rings);e=np.cumsum([len(r) for r in rings]).astype(np.uint32)
        ix=earcut.triangulate_float64(v[:,:2],e)
        c=q.centroid;key=(int((c.x-X0)//TILE),int((c.y-Z0)//TILE));t=tiles.setdefault(key,[[],[],[]])
        base=len(t[0]);ys=[hgt(a,b)+dy for a,b in v[:,:2]]
        t[0]+= [(float(a),float(y),float(b)) for (a,b),y in zip(v[:,:2],ys)];t[1]+=[mid]*len(v)
        for k in range(0,len(ix),3):
            a,b,c_=ix[k:k+3];pa,pb,pc=v[a],v[b],v[c_]
            cr=(pb[0]-pa[0])*(pc[1]-pa[1])-(pb[1]-pa[1])*(pc[0]-pa[0])
            t[2]+= [base+int(a),base+int(c_),base+int(b)] if cr>0 else [base+int(a),base+int(b),base+int(c_)]
def skirt(mid,line,y0,y1):
    c=list(line.coords)
    for (ax,az),(bx,bz) in zip(c,c[1:]):
        L=math.hypot(bx-ax,bz-az);n=max(1,int(L//CELL)+1)
        for k in range(n):
            px,pz=ax+(bx-ax)*k/n,az+(bz-az)*k/n;qx,qz=ax+(bx-ax)*(k+1)/n,az+(bz-az)*(k+1)/n
            key=(int((px-X0)//TILE),int((pz-Z0)//TILE));t=tiles.setdefault(key,[[],[],[]]);b=len(t[0])
            t[0]+=[(px,hgt(px,pz)+y0,pz),(qx,hgt(qx,qz)+y0,qz),(px,hgt(px,pz)+y1,pz),(qx,hgt(qx,qz)+y1,qz)];t[1]+=[mid]*4
            t[2]+=[b,b+1,b+2,b+1,b+3,b+2, b,b+2,b+1,b+1,b+2,b+3]
for mid,g,dy in layers:
    ps=polys(g)
    if not ps: continue
    st=STRtree(ps)
    for q in ps: prepare(q)
    for j in range(nz-1):
        for i in range(nx-1):
            a=(X0+i*CELL,Z0+j*CELL);b=(a[0]+CELL,a[1]);c=(a[0],a[1]+CELL);d=(b[0],c[1])
            flat=abs(H[j:j+2,i:i+2]-H[j,i]).max()<1e-4
            for tr in ([Polygon([a,b,d,c])] if flat else [Polygon([a,b,d]),Polygon([a,d,c])]):
                for k in st.query(tr):
                    if ps[k].intersects(tr): emit(mid,ps[k].intersection(tr),dy,tr)
def rings(g): return [LineString(r.coords) for q in polys(g) for r in [q.exterior,*q.interiors]]
inner=EXT.buffer(-1)
for r in rings(layers[3][1].union(layers[0][1]).simplify(.05)):
    r=r.intersection(inner)
    for s in ([r] if r.geom_type=='LineString' else getattr(r,'geoms',[])):
        if s.geom_type=='LineString' and s.length>.5: skirt(9,s,-.12,0)
for r in rings(layers[2][1]):
    r=r.intersection(inner)
    for s in ([r] if r.geom_type=='LineString' else getattr(r,'geoms',[])):
        if s.geom_type=='LineString' and s.length>.5: skirt(9,s,layers[2][2]-.2,0)
# ---------------------------------------------------------------- building attributes
SPECIAL={'本殿':'hondo','雷門':'kaminari','宝蔵門':'hozomon','五重塔':'pagoda','東京ソラマチ':'solamachi','東京スカイツリー':'skytree','東京スカイツリー イーストタワー':'easttower','スーパードライホール':'asahihall','アサヒビール本社ビル':'asahi','プラネタリウム':'dome'}
RT=STRtree([r['l'] for r in roads]);RL=[r['l'] for r in roads]
nk0=ll(139.79637,35.7113);nk1=ll(139.79662,35.7138);nkl=LineString([nk0,nk1])
pag=ll(139.79604,35.71410);dq=ll(139.793085,35.713847);tc=ll(139.81071,35.71005)
out=[];special={};solid=[]
for i,(q,p) in enumerate(bl):
    c=q.centroid
    if not EXT.contains(c): continue
    nm=p['n'];kind=''
    for k,v in SPECIAL.items():
        if nm==k and v not in special and not (v=='hondo' and Point(ll(139.79675,35.71474)).distance(c)>30): kind=v
    if p['class']=='roof': kind=kind or 'roof'
    if nkl.distance(c)<13 and q.area<420 and nk1[1]-25<c.y<nk0[1]-8 and q.distance(nkl)<11 and not kind: kind='nakamise'
    if Point(pag).distance(q)<1 and not kind: kind='pagodabase'
    if Point(dq).distance(q)<2 and q.area>300: kind='donki'
    if Point(tc).distance(q)<1 and not kind: continue
    fl=p.get('num_floors');h=p.get('height');A=q.area
    rd=roads[RT.nearest(c)] if roads else None;dr=rd['l'].distance(q) if rd else 99
    big=rd and rd['c'] in MAJOR and dr<14
    temple=p['class'] in('shrine','temple','religious') or bool(re.search('寺|神社|院$|堂$|殿$|観音|不動',nm)) and A<1500 and '病院' not in nm
    if temple and not kind: kind='temple'
    if not h:
        if fl: h=fl*3.45+1
        else:
            r=random.random()
            if A<45: f=2+int(r*1.6)
            elif A<110: f=2+int(r*3.2)+(2 if big else 0)
            elif A<260: f=3+int(r*4)+(3 if big else 0)
            elif A<700: f=4+int(r*5)+(3 if big else 0)
            else: f=5+int(r*6)
            h=f*3.3+.8
            if kind=='temple': h=5+min(7,A**.5*.28)
            if kind=='roof': h=4
    lev=p.get('level')
    if p.get('is_underground'): continue
    xs=q.exterior.coords;y=min(hgt(a,b) for a,b in xs)
    rec=dict(p=[round(v,2) for a,b in (list(xs)[:-1] if q.exterior.is_ccw else list(xs)[:-1][::-1]) for v in (a,b)],h=round(float(h),1),y=round(y,2),s=i)
    if nm: rec['n']=nm
    if kind: rec['k']=kind
    if p['class'] in('apartments','residential','house'): rec['c']=1
    elif p['class'] in('office','commercial'): rec['c']=2
    elif p['class'] in('retail','hotel'): rec['c']=3
    if kind in SPECIAL.values() or kind=='donki':
        special[kind]=rec
    out.append(rec);solid.append(q)
print('buildings',len(out),list(special))
ST=STRtree(solid)
# edges facing the street
def front(q,pt,minlen=4.6):
    """best street-facing edge of polygon near pt -> (mx,mz,nx,nz,len)"""
    c=list(q.exterior.coords)
    if not q.exterior.is_ccw: c=c[::-1]
    best=None
    for (ax,az),(bx,bz) in zip(c,c[1:]):
        L=math.hypot(bx-ax,bz-az)
        if L<minlen: continue
        n=((bz-az)/L,-(bx-ax)/L);m=((ax+bx)/2,(az+bz)/2)
        o=Point(m[0]+n[0]*2.2,m[1]+n[1]*2.2)
        if q.contains(o): continue
        ob=min([solid[k].distance(o) for k in ST.query(o.buffer(3)) if solid[k] is not q] or [9])
        l=RL[RT.nearest(o)];dr=l.distance(o)
        facing=dr+Point(m).distance(Point(pt))*.45-min(L,10)*.5-(6 if roads[RT.nearest(o)]['c'] in MAJOR else 0)+(25 if ob<1.6 else 0)
        if best is None or facing<best[0]: best=(facing,m,n,L,(ax,az),(bx,bz))
    return best
# ---------------------------------------------------------------- konbini
K=[]
pl=load('place')
def brand(n,b):
    s=n+' '+b
    for k,r in (('seven','セブン.?イレブン|7.?eleven'),('family','ファミリーマート|family ?mart|ファミマ'),('mini','ミニストップ|ministop'),('lawson','ローソン|lawson'),('daily','デイリーヤマザキ')):
        if re.search(r,n,re.I): return k
    return None
for g,p in sorted(pl,key=lambda t:(('店' not in t[1]['n']),-t[1]['confidence'])):
    n=p['n'];b=((p.get('brand') or {}).get('names') or {}).get('primary') or '';k=brand(n,b)
    ad=(p['addresses'] or [{}])[0].get('freeform') or ''
    if not k or p['confidence']<.5 or re.search('ATM|銀行|SMART|CYCLING|B\\d|B３|/S店|／S店|2F|２Ｆ|チャージ|LUUP|タワー店|エーエム',n+ad): continue
    if not EXT.buffer(-30).contains(g): continue
    if any(math.hypot(g.x-o['x0'],g.y-o['z0'])<(55 if o['b']==k else 14) for o in K): continue
    c=[(solid[i].distance(g),i) for i in ST.query(g.buffer(28)) if solid[i].area>38 and out[i].get('k','') in('','gpA','gpB','gpC')]
    done=False
    for d,i in sorted(c)[:4]:
        q=solid[i];f=front(q,(g.x,g.y))
        if not f: continue
        _,m,nn,L,a,bb=f;w=min(11,L-.5)
        if w<4.4: continue
        t=((bb[0]-a[0])/L,(bb[1]-a[1])/L);s=(g.x-a[0])*t[0]+(g.y-a[1])*t[1];s=min(max(s,w/2+.2),L-w/2-.2)
        x,z=a[0]+t[0]*s,a[1]+t[1]*s
        ray=LineString([(x,z),(x-nn[0]*40,z-nn[1]*40)]).intersection(q);dep=min(11,max(6,(ray.length if ray.geom_type=='LineString' else 9)-.4))
        if any(o['bi']==i and math.hypot(o['x']-x,o['z']-z)<14 for o in K): break
        y=max(0,0)
        K.append(dict(b=k,n=n,ad=ad,x=round(x,2),z=round(z,2),y=round(y,2),nx=round(nn[0],4),nz=round(nn[1],4),w=round(w,2),d=round(dep,2),bi=int(i),x0=g.x,z0=g.y));done=True;break
idx={id(r):i for i,r in enumerate(out)}
for o in K: o.pop('x0');o.pop('z0')
from collections import Counter
print('konbini',len(K),Counter(o['b'] for o in K))
# shop names for the signs, by building
for g,p in pl:
    if p['confidence']<.7 or not EXT.contains(g): continue
    i=ST.nearest(g)
    if solid[i].distance(g)<3 and 2<=len(p['n'])<=16: out[i].setdefault('t',[]); len(out[i]['t'])<5 and out[i]['t'].append(p['n'])
# ---------------------------------------------------------------- street furniture
pts=dict(tree=[],lamp=[],signal=[],vend=[],zebra=[],pole=[],wire=[])
allb=ST
def clear(x,z,r=.4): return not any(solid[k].distance(Point(x,z))<r for k in ST.query(Point(x,z).buffer(r)))
for g,p in land:
    if p['class']=='tree' and EXT.contains(g) and clear(g.x,g.y,1): pts['tree'].append((g.x,g.y))
    if p['class']=='tree_row':
        for s in np.arange(0,g.length,8):
            q=g.interpolate(s);EXT.contains(q) and pts['tree'].append((q.x,q.y))
busy=unary_union([maj,minr,ped,water])
prepare(busy)
for g,p in land:
    if p['class'] in('forest','wood') and g.geom_type.endswith('Polygon'):
        g=make_valid(g).intersection(EXT)
        if g.is_empty: continue
        n=int(g.area/75);x0,z0,x1,z1=g.bounds
        for _ in range(n*3):
            x,z=random.uniform(x0,x1),random.uniform(z0,z1)
            if g.contains(Point(x,z)) and clear(x,z,2.5) and not busy.contains(Point(x,z)): pts['tree'].append((x,z))
for g,p in lu:
    if p['class'] in('park','garden','cemetery') and g.geom_type.endswith('Polygon'):
        g=make_valid(g).intersection(EXT)
        if g.is_empty: continue
        n=int(g.area/190);x0,z0,x1,z1=g.bounds
        for _ in range(n):
            x,z=random.uniform(x0,x1),random.uniform(z0,z1)
            if g.contains(Point(x,z)) and clear(x,z,2.5) and not busy.contains(Point(x,z)): pts['tree'].append((x,z))
def nearestroad(pt):
    k=RT.nearest(pt);l=RL[k];s=l.project(pt);a,b=l.interpolate(max(0,s-1)),l.interpolate(min(l.length,s+1));return roads[k],math.atan2(b.y-a.y,b.x-a.x),l.interpolate(s)
for g,p in inf:
    if g.geom_type!='Point' or not EXT.contains(g): continue
    c=p['class']
    if c=='street_lamp': pts['lamp'].append((g.x,g.y))
    elif c=='traffic_signals':
        r,a,_=nearestroad(g);pts['signal'].append((g.x,g.y,a,r['w']))
    elif c=='crossing':
        mr=[r for r in roads if r['c'] in MAJOR|{'unclassified','residential'} and r['l'].distance(g)<2]
        if mr:
            r=max(mr,key=lambda r:r['w']);s=r['l'].project(g);a,b=r['l'].interpolate(max(0,s-1)),r['l'].interpolate(min(r['l'].length,s+1))
            pts['zebra'].append((g.x,g.y,math.atan2(b.y-a.y,b.x-a.x),r['w'],1 if r['c'] in MAJOR else 0))
    elif c=='vending_machine':
        k=ST.nearest(g);q=solid[k];e=q.exterior;s=e.project(g);a,b=e.interpolate(max(0,s-.3)),e.interpolate(min(e.length,s+.3));m=e.interpolate(s)
        n=((b.y-a.y),-(b.x-a.x));L=math.hypot(*n) or 1;n=(n[0]/L,n[1]/L)
        if q.contains(Point(m.x+n[0]*.5,m.y+n[1]*.5)): n=(-n[0],-n[1])
        if q.distance(g)<6: pts['vend'].append((m.x+n[0]*.42,m.y+n[1]*.42,n[0],n[1]))
        else: pts['vend'].append((g.x,g.y,0,1))
# lamps along major roads, vending machines and poles in the lanes
hond=Point(*ll(139.7962,35.7141))
for r in roads:
    l=r['l']
    if r['lev']>0: continue
    if r['c'] in MAJOR and l.length>24:
        for s in np.arange(12,l.length-6,28):
            a,b=l.interpolate(s),l.interpolate(s+1);dx,dz=b.x-a.x,b.y-a.y
            for sd in (1,-1):
                x,z=a.x-dz*sd*(r['w']/2+.7),a.y+dx*sd*(r['w']/2+.7)
                if EXT.contains(Point(x,z)) and not maj.contains(Point(x,z)) and not minr.contains(Point(x,z)) and clear(x,z): pts['lamp'].append((x,z));
                x,z=a.x-dz*sd*(r['w']/2+1.3)+dx*12,a.y+dx*sd*(r['w']/2+1.3)+dz*12
                if r['c']!='tertiary' and EXT.contains(Point(x,z)) and not busy.contains(Point(x,z)) and clear(x,z,2): pts['tree'].append((x,z))
    elif r['c'] in('residential','unclassified') and l.length>18:
        prev=None;sd=random.choice((1,-1))
        for s in np.arange(4,l.length-2,26):
            a,b=l.interpolate(s),l.interpolate(s+1);dx,dz=b.x-a.x,b.y-a.y;o=r['w']/2-.25
            x,z=a.x-dz*sd*o,a.y+dx*sd*o;P_=Point(x,z)
            if EXT.contains(P_) and hond.distance(P_)>130 and clear(x,z,.15) and nkl.distance(P_)>16:
                pts['pole'].append((x,z,math.atan2(dz,dx)))
                if prev: pts['wire'].append((*prev,x,z))
                prev=(x,z)
            else: prev=None
mb=holes.buffer(2.5)
for k in('tree','lamp','vend','pole'): pts[k]=[t for t in pts[k] if not mb.contains(Point(t[:2]))]
print({k:len(v) for k,v in pts.items()})
# ---------------------------------------------------------------- road graph (drivable) and pedestrian paths
nodes=[];nid={};edges=[]
def node(c):
    k=(round(c[0]*2),round(c[1]*2))
    if k not in nid: nid[k]=len(nodes);nodes.append([round(c[0],2),round(c[1],2)])
    return nid[k]
for g,p,full in seg:
    c=p['class']
    if p['subtype']!='road' or c not in('trunk','primary','secondary','tertiary','residential','unclassified') or g.geom_type not in('LineString',): continue
    if 'is_tunnel' in tags(p): continue
    w=next((r['w'] for r in roads if r['l'].equals(g)),5)
    cn=sorted({round(k['at']*full.length,2) for k in p['connectors']}|{0,round(full.length,2)})
    for a,b in zip(cn,cn[1:]):
        if b-a<.3: continue
        s=substring(full,a,b)
        if not EXT.contains(s): continue
        s=s.simplify(.3);pp=list(s.coords);edges.append([node(pp[0]),node(pp[-1]),round(w,1),oneway(p),1 if c in MAJOR else 0,[round(v,2) for q in pp for v in q]])
paths=[]
for g,p,full in seg:
    if p['subtype']=='road' and p['class'] in('footway','pedestrian','path','residential') and g.geom_type=='LineString' and g.length>14 and 'is_tunnel' not in tags(p):
        if p['class']=='residential' and random.random()<.5: continue
        s=g.simplify(.3);paths.append([round(v,1) for q in s.coords for v in q])
print('graph',len(nodes),len(edges),'paths',len(paths))
elev=[]
for g,p,full in seg:
    fl=[v for r in p.get('rail_flags') or [] for v in (r.get('values') or [])];rf=[v for r in p.get('road_flags') or [] for v in (r.get('values') or [])]
    gs=g.geoms if g.geom_type=='MultiLineString' else [g] if g.geom_type=='LineString' else []
    for q in gs:
        if q.length<15: continue
        mid=q.interpolate(.5,normalized=True)
        if p['class']=='motorway': elev.append(['m',*[round(v,1) for c in q.simplify(.5).coords for v in c]])
        elif p['class']=='standard_gauge' and 'is_bridge' in fl and ('伊勢崎' in p['n']): elev.append(['r',*[round(v,1) for c in q.simplify(.3).coords for v in c]])
print('elevated',len(elev),'subway',len(subway.coords),STN)
# ---------------------------------------------------------------- mask + write
im=Image.new('L',(X1-X0,Z1-Z0),0);dr=ImageDraw.Draw(im)
for mid,g,dy in layers[::-1]:
    for q in polys(g):
        dr.polygon([(a-X0,b-Z0) for a,b in q.exterior.coords],fill={0:1,1:2,3:3,4:4,5:5,6:0,7:7,8:3}[mid])
        # interior holes belong to higher-priority layers which are drawn afterwards
for q in solid: dr.polygon([(a-X0,b-Z0) for a,b in q.exterior.coords],fill=9)
im.save(f'{OUT}/{Z}_mask.png',optimize=True)
blob=bytearray();tl=[]
tri=0
for k,(v,m,ix) in sorted(tiles.items()):
    v=np.array(v,np.float32);c=v.min(0);qv=np.round((v-c)*100).astype(np.uint16) # 1 cm grid inside each tile
    while len(blob)%4: blob.append(0)
    e=dict(o=[round(float(x),3) for x in c],v=len(blob),nv=len(v));blob+=qv.tobytes()
    while len(blob)%4: blob.append(0)
    e['m']=len(blob);blob+=np.array(m,np.uint8).tobytes()
    while len(blob)%4: blob.append(0)
    e['i']=len(blob);e['ni']=len(ix);blob+=np.array(ix,np.uint32).tobytes();tri+=len(ix)//3;tl.append(e)
open(f'{OUT}/{Z}_ground.bin','wb').write(blob)
R=lambda l:[round(float(v),2) for t in l for v in t]
J=dict(ext=CFG['ext'],cell=CELL,nx=nx,nz=nz,ll=[LON,LAT,KX,KY],tiles=tl,b=out,konbini=K,mouths=mouths,pts={k:R(v) for k,v in pts.items()},
  lanes=[[round(r['w'],1),r['ow'],*[round(v,1) for q in r['l'].simplify(.3).coords for v in q]] for r in roads if r['c'] in MAJOR and r['lev']<=0],nodes=nodes,edges=edges,paths=paths,elev=elev,subway=[round(v,2) for c in subway.coords for v in c],stn=STN)
json.dump(J,open(f'{OUT}/{Z}.json','w'),ensure_ascii=False,separators=(',',':'),default=float)
print('ground tris',tri,'bin',len(blob),'tiles',len(tl))
