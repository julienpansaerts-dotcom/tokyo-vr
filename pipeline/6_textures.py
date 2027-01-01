#!/usr/bin/env python3
"""Build the tileable PBR layers (colour + normal/roughness) from CC0 photo scans (Poly Haven, ambientCG) and modelled joint layouts.
usage: 6_textures.py <aframe-enviropacks>/asset <fitout-assets>/models <outdir>      (numpy, scipy, pillow)
Each layer i gives c<i>.webp (colour, alpha for leaves) and n<i>.webp (grey, side by side: normal x | normal y | roughness)."""
import sys,re,base64,struct,json,io,os
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter as gf
from scipy.spatial import cKDTree
A,F,O=sys.argv[1:4];os.makedirs(O,exist_ok=True);S=1024;R=np.random.RandomState(5)
Y,X=np.mgrid[0:S,0:S].astype('f4')
g=lambda a,s:gf(a,s,mode='wrap')
def ph(n):return np.asarray(Image.open(A+'/'+n).convert('RGB').resize((S,S),Image.LANCZOS)).astype('f4')/255
def fit(n):
    s=open(F+'/'+n+'.js').read();b=base64.b64decode(max(re.findall(r'[A-Za-z0-9+/=]{2000,}',s),key=len));l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);o=28+l;r={}
    m=j['materials'][0];tx=lambda t:j['textures'][t['index']]
    for k,t in(('c',m['pbrMetallicRoughness'].get('baseColorTexture')),('n',m.get('normalTexture')),('r',m['pbrMetallicRoughness'].get('metallicRoughnessTexture'))):
        if t is None:continue
        q=tx(t);i=q.get('source',(q.get('extensions')or{}).get('EXT_texture_webp',{}).get('source'));v=j['bufferViews'][j['images'][i]['bufferView']];im=Image.open(io.BytesIO(b[o+v.get('byteOffset',0):o+v.get('byteOffset',0)+v['byteLength']])).convert('RGB');r[k]=np.asarray(im).astype('f4')/255
    return r
def tile(a,k):  # repeat k times over the layer
    n=S//k;im=Image.fromarray((a*255).clip(0,255).astype('u1')).resize((n,n),Image.LANCZOS);return np.tile(np.asarray(im).astype('f4')/255,(k,k,1) if a.ndim==3 else (k,k))
lum=lambda a:a@np.array([.3,.6,.1],'f4')
def flat(a,s=90):  # photo with its large-scale shading removed, mean 1
    l=np.stack([g(a[...,i],s) for i in range(3)],-1);return a/np.maximum(l,.02)
def noise(s,seed=0):
    r=np.random.RandomState(seed).randn(S,S).astype('f4');r=g(r,s);return (r-r.mean())/r.std()
def nrm(h,k):  # height in pixels -> normal
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*k;l=1/np.sqrt(dx*dx+dy*dy+1);return -dx*l,dy*l
def save(i,c,h=None,rough=.8,k=1.,n=None,a=None):
    c=np.broadcast_to(c[...,None] if c.ndim==2 else c,(S,S,3));im=Image.fromarray((c*255).clip(0,255).astype('u1'))
    if a is not None:im.putalpha(Image.fromarray((a*255).clip(0,255).astype('u1')))
    im.save(f'{O}/c{i}.webp',quality=84,method=5,exact=True);x,y=n if n else nrm(h,k);r=np.broadcast_to(np.float32(rough),(S,S))
    Image.fromarray((np.concatenate([x*.5+.5,y*.5+.5,r],1)*255).clip(0,255).astype('u1')).save(f'{O}/n{i}.webp',quality=82,method=5);print(i,'mean',c.mean((0,1)).round(2))
def stones(n,lo,hi,seed):  # packed aggregate: distance to cell border, id
    r=np.random.RandomState(seed);p=r.rand(n,2)*S;q=np.concatenate([p+[a*S,b*S] for a in(-1,0,1) for b in(-1,0,1)]);m=((q>-60)&(q<S+60)).all(1);ids=np.tile(np.arange(n),9)[m];q=q[m]
    d,i=cKDTree(q).query(np.stack([X.ravel(),Y.ravel()],-1),k=2);e=(d[:,1]-d[:,0]).reshape(S,S).astype('f4');return e,ids[i[:,0]].reshape(S,S),r.rand(n).astype('f4'),d[:,0].reshape(S,S).astype('f4')
def blocks(rects,bev,rad=5):  # rounded blocks: height 0..1, id map (-1 joint); rects wrap
    h=np.zeros((S,S),'f4');I=-np.ones((S,S),int)
    for k,(x,y,w,hh) in enumerate(rects):
        for ox in(-S,0,S):
            for oy in(-S,0,S):
                x0,y0,x1,y1=max(0,int(x+ox)-1),max(0,int(y+oy)-1),min(S,int(x+ox+w)+2),min(S,int(y+oy+hh)+2)
                if x0>=x1 or y0>=y1:continue
                xx,yy=X[y0:y1,x0:x1]-(x+ox+w/2),Y[y0:y1,x0:x1]-(y+oy+hh/2);qx,qy=abs(xx)-w/2+rad,abs(yy)-hh/2+rad
                d=-(np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad);v=np.clip(d/bev,0,1);v=v*v*(3-2*v);m=v>h[y0:y1,x0:x1];h[y0:y1,x0:x1][m]=v[m];I[y0:y1,x0:x1][d>0]=k
    return h,I
rock=ph('rock_05_2k_jpg/rock_05_diff_2k.jpg');rockf=flat(rock);rg=lum(rockf);conc=fit('wall.concrete');plas=fit('wall.plaster-white');flo=fit('floor.concrete');ter=fit('floor.terrazzo')
cg=lum(flat(tile(flo['c'],2),60));pg=lum(flat(tile(plas['c'],2),60))
soft=lambda a,k:1+(a-1)*k
# 0 render/plaster micro relief (colour stays the procedural noise made in the game)
n=tile(plas['n'],2)*2-1;save(0,np.full((S,S),.8,'f4')*soft(pg,.8),n=(n[...,0]*.9,n[...,1]*.9),rough=.86)
# 1 asphalt: aggregate in worn bitumen, patched cracks
e,I,v,_=stones(26000,0,0,1);st=np.clip(e/2.6,0,1);col=.50+.34*v[I];wear=np.clip(.55+.25*noise(50,3),.15,.95)*(.55+.45*(v[I]>.25));c=(.36*soft(rg,.5))*(1-st*wear)+col*st*wear;t=(v[I]*7.3%1)[...,None];c=c[...,None]*(1+(t-.5)*np.array([.10,.02,-.08]))
im=Image.new('L',(S,S),0);d=ImageDraw.Draw(im)
for _ in range(5):
    x,y=R.rand(2)*S;a=R.rand()*6.3
    for _ in range(70):
        a+=(R.rand()-.5)*.9;x2,y2=x+np.cos(a)*9,y+np.sin(a)*9
        for ox in(-S,0,S):
            for oy in(-S,0,S):d.line([x+ox,y+oy,x2+ox,y2+oy],fill=255,width=2)
        x,y=x2,y2
ck=g(np.asarray(im).astype('f4')/255,.8);c*=(1-.65*ck)[...,None];save(1,c*1.22,g(st*(.5+.8*v[I]),.7)*1.0-ck*1.6,.9-.2*(1-st)*(1-wear),1.5)
# 2 interlocking pavers
def paved(i,rects,bev,tone,sat,k,rad=5,seed=0,joint=.30,rough=.78,mark=None):
    h,I=blocks(rects,bev,rad);n_=len(rects);r=np.random.RandomState(seed);v=r.rand(n_);w=r.rand(n_);off=r.randint(0,S,(n_,2));J=np.maximum(I,0)
    gx=(X.astype(int)+off[J,0])%S;gy=(Y.astype(int)+off[J,1])%S;gr=rockf[gy,gx];gl=rg[gy,gx];base=tone[0]+(tone[1]-tone[0])*v[J];c=base[...,None]*soft(gr,.55)*(1+(w[J]-.5)[...,None]*np.array([.5,.0,-.5])*sat)
    if mark is not None:c=c*np.where(mark[J][...,None],np.array([.80,.56,.50]),1.)
    dirt=np.clip(.75+.12*noise(24,seed+9),.5,1);edge=np.clip(h*1.2,0,1);c=c*(.55+.45*edge)[...,None]*(.86+.14*dirt)[...,None];jc=np.array([.33,.31,.28])*joint/.30*soft(cg,1.)[...,None];m=np.clip(h*4,0,1)[...,None];c=jc*(1-m)+c*m
    tl=r.randn(n_,2)*.012;tilt=(tl[J,0]*(X-512)%1*0);save(i,c,h*bev*.62+gl*.9+tilt,rough-.14*edge*v[J],k)
rc=[]
for j in range(16):
    for a in range(8):rc.append((a*128+(j%2)*64+1,j*64+1,126,62))
paved(2,rc,6,(.64,.86),.12,.9,4,2)
# 3 ishidatami: worn granite slabs
rc=[];y=0
for h_ in(170,205,150,190,160,149):
    w=[];
    while sum(w)<S-150:w.append(150+R.rand()*190)
    w=np.array(w)*(S/sum(w));x=-R.rand()*200
    for a in w:rc.append((x+2.5,y+2.5,a-5,h_-5));x+=a
    y+=h_
paved(3,rc,11,(.66,.86),.14,1.1,13,3,.32,.72)
# 4 lawn: blades laid down back to front
im=Image.new('RGB',(S,S),(38,50,20));d=ImageDraw.Draw(im);hm=Image.new('L',(S,S),0);dh=ImageDraw.Draw(hm);N_=46000
for q in range(N_):
    t=q/N_;x,y=R.rand(2)*S;a=R.rand()*6.283;l=9+R.rand()*17;b=a+(R.rand()-.5)*1.2;x1,y1=x+np.cos(a)*l*.5,y+np.sin(a)*l*.5;x2,y2=x1+np.cos(b)*l*.5,y1+np.sin(b)*l*.5;k=.30+.62*t**1.3+R.rand()*.14;dry=R.rand()<.07
    f=np.array([.80,.74,.42] if dry else [.52+R.rand()*.18,.74+R.rand()*.08,.24+R.rand()*.12])*k*255;f=tuple(int(u) for u in f);ww=3 if R.rand()<.35 else 2
    for ox in(-S,0,S):
        for oy in(-S,0,S):
            if -30<x+ox<S+30 and -30<y+oy<S+30:d.line([x+ox,y+oy,x1+ox,y1+oy,x2+ox,y2+oy],fill=f,width=ww);dh.line([x+ox,y+oy,x1+ox,y1+oy,x2+ox,y2+oy],fill=int(60+190*t),width=ww)
save(4,np.asarray(im).astype('f4')/255*1.25,g(np.asarray(hm).astype('f4')/255,.8)*3,.82,.9)
# 5 gravel
e,I,v,d0=stones(5200,0,0,4);st=np.clip(e/6,0,1);st=st*st*(3-2*st);c=(.40+.5*v[I])*(.25+.75*st)*soft(rg,.5);t=(v[I]*9.1%1-.5)[...,None];save(5,c[...,None]*(1+t*np.array([.24,.05,-.2])),st*(4+2*v[I]),.85,1.)
# 6 water: two octaves of swell, used as height pairs
wa=noise(26,61)*.6+noise(11,62)*.3+noise(5,63)*.12;wb=noise(24,71)*.6+noise(12,72)*.3+noise(5,73)*.12;save(6,np.stack([wa*.16+.5,wb*.16+.5,wa*0+.5],-1),wa*0,.1)
# 7 Nakamise setts, red course every metre
rc=[(a*64+1,j*64+1,62,62) for j in range(16) for a in range(16)];paved(7,rc,5,(.66,.84),.10,.9,4,7,.30,.74,np.array([a%8==0 for j in range(16) for a in range(16)]))
# 8 kawara: pan + cover tile, overlapping courses
u=(X%128)/128;vv=(Y%128)/128;cov=np.where(u<.36,np.maximum(np.sin(np.clip(u/.36,0,1)*np.pi),0)**.7*17,-np.cos((u-.68)/.64*np.pi)*6+3);crs=(1-vv)*6*1.0;J=(X//128).astype(int)*8+(Y//128).astype(int);v=np.random.RandomState(8).rand(64)[J];lip=np.clip((vv-.90)/.1,0,1);h=cov+crs*-1+0;c=(.50+.20*v)*soft(rg,.55)*np.clip(.62+cov/40,.4,1.1)*(1-.55*lip*(vv<.985))*(1-.5*(vv>.975));c=c[...,None]*(1+(v[...,None]-.5)*np.array([-.05,.0,.08]));save(8,c*1.25,g(h,1.),.42+.25*np.clip(rg-.7,0,1),.55)
# 9 timber boards (grain along u) - neutral, tinted by the game
W=ph('brown_planks_04_2k_jpg/brown_planks_04_diff_2k.jpg');wn=ph('brown_planks_04_2k_jpg/brown_planks_04_nor_2k.jpg')*2-1;wr=ph('brown_planks_04_2k_jpg/brown_planks_04_rough_2k.jpg')[...,0];l=lum(W);l=l/l.mean();w2=flat(ph('Wood027_2K-JPG/Wood027_2K_Color.jpg'));c=(.80*l**.7*lum(w2)**.5)[...,None]*np.array([1.03,.99,.93]);save(9,c,n=(wn[...,0],wn[...,1]),rough=wr*.85+.05)
# 10 folded steel
u=(X%48)/48;h=np.clip(np.sin(u*6.2832)*1.6,-1,1)*5;rst=np.clip(noise(40,10)*.3+noise(6,11)*.1-.35,0,1);ms=lum(flat(ph('Metal009_2K-JPG/Metal009_2K_Color.jpg')));c=(.80*soft(ms,.5)*(.84+.03*h))[...,None]*(1-rst[...,None]*np.array([.25,.5,.7]));save(10,c,g(h,1.2),.45+.4*rst,1.)
# 11 small glazed tiles
rc=[(a*64+1.5,j*32+1.5,61,29) for j in range(32) for a in range(16)];h,I=blocks(rc,3,3);v=np.random.RandomState(11).rand(len(rc))[np.maximum(I,0)];m=np.clip(h*3,0,1);c=(.55*soft(cg,.6))*(1-m)+(.80+.13*v)*m*soft(pg,.25);save(11,c*(1-.03*np.clip(noise(30,12),0,2)),h*2.2+.25*noise(18,13)*m,.75-.5*m,1.)
# 12 board-marked concrete
c=lum(flat(tile(conc['c'],1),70));nn=tile(conc['n'],1)*2-1;h=np.zeros((S,S),'f4')
for k in range(4):h[:,(k*256-1)%S]-=2.5;h[:,k*256]-=2.5;h[(k*256-1)%S]-=2.5;h[k*256]-=2.5
for a in range(8):
    for b in range(8):h-=np.clip(7-np.hypot(X-(a*128+64),Y-(b*128+64)),0,3)*1.2
sg=np.clip(g(np.random.RandomState(3).randn(S,S).astype('f4'),(60,3)),-9,9);sg/=sg.std();x,y=nrm(g(h,.8),.8);save(12,.84*soft(c,.28)*soft(cg,.2)*(1+.045*sg)*(1+np.clip(g(h,.8),-3,0)*.13),n=(x+nn[...,0]*.4,y+nn[...,1]*.4),rough=.8)
# 13 polished shop floor
rc=[(a*256+1.5,j*256+1.5,253,253) for j in range(4) for a in range(4)];h,I=blocks(rc,3,1);t=tile(ter['c'],2);t=flat(t,60);m=np.clip(h*3,0,1)[...,None];save(13,.62*(1-m)+.90*soft(t,.35)*m,h*1.5+.5*noise(40,14),.6-.42*m[...,0],.5)
# 14 foliage spray: twigs and shaded leaves, alpha
K=2;im=Image.new('RGBA',(S*K,S*K),(70,92,38,0));d=ImageDraw.Draw(im);hh=Image.new('L',(S*K,S*K),0);dh=ImageDraw.Draw(hh);nx=Image.new('RGB',(S*K,S*K),(128,128,0));dn=ImageDraw.Draw(nx);L=[]
def twig(x,y,a,l,w,dep):
    n_=max(3,int(l/26))
    for q in range(n_):
        a+=(R.rand()-.5)*.35;x2,y2=x+np.cos(a)*l/n_,y+np.sin(a)*l/n_
        L.append((0,x,y,x2,y2,max(1,w*(1-q/n_*.6)),dep));x,y=x2,y2
        if dep<2 and R.rand()<.5:
            for sg_ in(-1,1):
                if R.rand()<.62:twig(x,y,a+sg_*(.5+R.rand()*.5),l*(.42+R.rand()*.2),w*.55,dep+1)
        if dep>0:
            for sg_ in(-1,1):L.append((1,x,y,a+sg_*(.6+R.rand()*.5),24+R.rand()*17,R.rand(),dep))
    L.append((1,x,y,a,26,R.rand(),dep))
for k in range(7):a=k/7*6.283+R.rand()*.4;twig(512+np.cos(a)*20,512+np.sin(a)*20,a,330+R.rand()*90,7,0)
R.shuffle(L);L=[q for q in L if q[0]==0]+[q for q in L if q[0]==1];L=[q for q in L if all(20<t<1004 for t in q[1:3])];N_=len(L);print('leaves',N_)
for q,t in enumerate(L):
    z=q/N_
    if t[0]==0:d.line([t[1]*K,t[2]*K,t[3]*K,t[4]*K],fill=(74,58,42,255),width=max(1,int(t[5]*K)));continue
    _,x,y,a,l,v,_=t;c_,s_=np.cos(a),np.sin(a);w=l*(.30+.10*v);P=lambda u,o:((x+c_*u*l-s_*o)*K,(y+s_*u*l+c_*o)*K);us=(0,.15,.35,.6,.82,1.08);ws=(0,.7,1,.85,.45,0);k=.30+.72*z**1.2
    base=np.array([.50+.20*v,.66+.10*v,.27+.10*v]) if v>.05 else np.array([.78,.70,.30]);up=[P(u,o*w) for u,o in zip(us,ws)];dn_=[P(u,-o*w) for u,o in zip(us,ws)];mid=[P(u,0) for u in us];tl=R.rand(2)-.5
    for pts,f,sg_ in((up,1.10,1),(dn_,.84,-1)):
        poly=pts+mid[::-1];d.polygon(poly,fill=tuple(int(min(1,b*f*k*1.12)*255) for b in base)+(255,));dn.polygon(poly,fill=(int(128+(-s_*sg_*.45+tl[0]*.7)*110),int(128-(c_*sg_*.45+tl[1]*.7)*110),0))
    d.line([mid[0],mid[-1]],fill=tuple(int(min(1,b*k*1.35)*255) for b in base)+(255,),width=2)
im=im.resize((S,S),Image.LANCZOS);nx=np.asarray(nx.resize((S,S),Image.LANCZOS)).astype('f4')/255*2-1;a=np.asarray(im).astype('f4')/255
al=a[...,3];rgb=a[...,:3];bl=np.stack([g(rgb[...,i]*al,12) for i in range(3)],-1)/np.maximum(g(al,12),.01)[...,None];rgb=np.where(al[...,None]>.35,rgb/1.,np.where(g(al,12)[...,None]>.02,bl,np.array([.32,.42,.17])))
save(14,rgb,n=(nx[...,0],nx[...,1]),rough=.5,a=al)
# 15 cloth / weave
fa=lum(flat(ph('Fabric026_2K-JPG/Fabric026_2K_Color.jpg')));fn=ph('Fabric026_2K-JPG/Fabric026_2K_Normal.jpg')*2-1;save(15,.84*soft(fa,.6),n=(fn[...,0]*.8,fn[...,1]*.8),rough=.9)
# 16 bark
b=ph('bark_brown_02_2k_jpg/bark_brown_02_diff_2k.jpg');bn=ph('bark_brown_02_2k_jpg/bark_brown_02_nor_2k.jpg')*2-1;save(16,b*1.5,n=(bn[...,0],bn[...,1]),rough=.9)
