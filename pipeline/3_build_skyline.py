"""Every building >= 38 m within ~7 km, as oriented boxes; plus bay & rivers. lon/lat kept relative to the city origin in metres."""
import json,sys,math,numpy as np,mapbox_earcut as E
from shapely.geometry import shape
from shapely import make_valid
D,O=sys.argv[1:3];LO,LA=139.8030,35.7115;KX=111320*math.cos(math.radians(LA))*1.0023;KY=110948
m=lambda p:((p[0]-LO)*KX,-(p[1]-LA)*KY)
o=[]
for h,q,n in json.load(open(f'{D}/far.json')):
    q=[m(p) for p in q];a,b,c=q[:3];w=math.dist(a,b);d=math.dist(b,c)
    if w*d<90: continue
    o+=[round((a[0]+c[0])/2),round((a[1]+c[1])/2),round(w),round(d),round(math.atan2(b[1]-a[1],b[0]-a[0]),2),round(h)]
V=[];I=[]
for g in json.load(open(f'{D}/farwater.json')):
    g=make_valid(shape(g))
    for q in getattr(g,'geoms',[g]):
        if q.geom_type!='Polygon': continue
        R=[np.array([m(p) for p in r.coords[:-1]]) for r in [q.exterior,*q.interiors]];v=np.concatenate(R)
        ix=E.triangulate_float64(v,np.cumsum([len(r) for r in R]).astype(np.uint32));b=len(V)//2
        V+=[round(float(t)) for p in v for t in p];I+=[int(k)+b for k in ix]
json.dump(dict(b=o,wv=V,wi=I),open(f'{O}/skyline.json','w'),separators=(',',':'));print(len(o)//6,len(V)//2)
