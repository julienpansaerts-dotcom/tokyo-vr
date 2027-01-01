"""Crowd characters from MakeHuman CC0 data (npm package "ara3d-data": data files only).
usage: python3 5_people.py <ara3d-data>/assets <workdir> ; then node 5_people_pack.mjs <workdir> static/people"""
import gzip,json,struct,sys,os,numpy as np
from PIL import Image,ImageFilter,ImageDraw
A=sys.argv[1].rstrip('/')+'/';W=sys.argv[2];os.makedirs(W,exist_ok=True)
T={'Uint32Array':'<u4','Uint16Array':'<u2','Float32Array':'<f4','Int16Array':'<i2','Uint8Array':'u1'}
def load(f):
    b=gzip.decompress(open(A+f,'rb').read());_,n=struct.unpack('<II',b[:8]);h=json.loads(b[8:8+n]);o=8+n
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,BA=load('base.pack');TM,TA=load('targets.pack');CAT=json.load(open(A+'catalog.json'))
NB=len(BM['bones']);NV=BM['vertexCount'];BN=[b['name'] for b in BM['bones']];BI={n:i for i,n in enumerate(BN)}
BW=np.zeros((NV,NB),'f4')
for v in range(NV):
    a,b=BA['wOff'][v],BA['wOff'][v+1];BW[v,BA['wBone'][a:b]]=BA['wVal'][a:b]
def target(P,name,w):
    o,n,s=TM['targets'][name];i=np.cumsum(TA['idx'][o:o+n].astype('i8'))
    def c(k):return (TA[k+'lo'][o:o+n].astype('i4')|(TA[k+'hi'][o:o+n].astype('i4')<<8)).astype('u2').astype('i2').cumsum(dtype='i8').astype('u2').astype('i2').astype('f4')*s # deltas along the vertex list
    np.add.at(P,i,w*np.stack([c('x'),c('y'),c('z')],1))

# ---- reduced rig: 22 groups
G=['pelvis','sp1','sp2','chest','neck','head','clL','uaL','faL','haL','clR','uaR','faR','haR','ulL','llL','ftL','toL','ulR','llR','ftR','toR']
PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
PIV=['root','spine05','spine03','spine01','neck01','head','clavicle.L','upperarm01.L','lowerarm01.L','wrist.L','clavicle.R','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','toe2-1.L','upperleg01.R','lowerleg01.R','foot.R','toe2-1.R']
def group(b):
    c=b
    while c:
        s=c[-1] if c[-2:] in('.L','.R') else ''
        r=c[:-2] if s else c
        k={'pelvis':'pelvis','root':'pelvis','spine05':'sp1','spine04':'sp1','spine03':'sp2','spine02':'sp2','spine01':'chest','neck01':'neck','neck02':'neck','neck03':'neck','head':'head','clavicle':'cl','shoulder01':'cl','upperarm01':'ua','upperarm02':'ua','lowerarm01':'fa','lowerarm02':'fa','wrist':'ha','upperleg01':'ul','upperleg02':'ul','lowerleg01':'ll','lowerleg02':'ll','foot':'ft'}.get(r)
        if k:return G.index(k+s if k+s in G else k)
        if r.startswith('toe'):return G.index('to'+s)
        c=BM['bones'][BI[c]]['parent']
GM=np.zeros((NB,22),'f4')
for n,i in BI.items():GM[i,group(n)]=1
def rot(ax,a):
    ax=np.asarray(ax,'f8');ax=ax/np.linalg.norm(ax);c,s=np.cos(a),np.sin(a);x,y,z=ax;K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+s*K+(1-c)*K@K
def joint(P,n):return P[BM['joints'][n]].mean(0)
def curl(P):
    """relaxed hands baked in the rest mesh"""
    M=[None]*NB;O=P.copy()
    for s in'LR':
        h=joint(P,'wrist.%s____head'%s);mid=joint(P,'finger3-1.%s____head'%s);ix=joint(P,'finger2-1.%s____head'%s);pk=joint(P,'finger5-1.%s____head'%s)
        pn=np.cross(mid-h,pk-ix);pn/=np.linalg.norm(pn)
        if pn[1]>0:pn=-pn
        for f in range(1,6):
            X=np.eye(4)
            for j in range(1,4):
                n='finger%d-%d.%s'%(f,j,s);p=joint(P,n+'____head');d=joint(P,n+'____tail')-p;ang=np.radians((8,14,10)[j-1] if f==1 else (16+f*2,26+f*2,16)[j-1]);R=np.eye(4);R[:3,:3]=rot(np.cross(d,pn),ang);R[:3,3]=p-R[:3,:3]@p;X=X@R;M[BI[n]]=X
    idx=[i for i in range(NB) if M[i] is not None];w=BW[:,idx];rest=1-w.sum(1,keepdims=True);Q=P*rest
    for k,i in enumerate(idx):Q+=w[:,k:k+1]*(P@M[i][:3,:3].T+M[i][:3,3])
    return Q
# ---- parts
def find(cat,i):
    for x in CAT[cat]:
        if x['id']==i:return x
def proxy(f,P):
    m,a=load(f);r=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);s=[]
    sc=m.get('scale');
    for k in range(3):
        q=sc[k] if sc and isinstance(sc[k],list) else None
        s.append(abs(P[int(q[0])][k]-P[int(q[1])][k])/q[2] if q else 1.)
    V=(P[r]*w[:,:,None]).sum(1)+a['offsets'].reshape(-1,3)*s;sk=(BW[r]*w[:,:,None]).sum(1).clip(0);sk/=sk.sum(1,keepdims=True)
    return dict(V=V,S=sk,r=r,**tris(a['faceSizes'] if 'faceSizes' in a else np.full(len(a['faceVerts'])//4,4),a['faceVerts'],a['faceUVs'],a['uvs'].reshape(-1,2)),dele=a.get('deleteVerts',np.zeros(0,'u4')))
def tris(sz,fv,fu,uv):
    t=[];u=[];o=0
    for n in sz.tolist():
        for k in range(1,n-1):t.append((fv[o],fv[o+k],fv[o+k+1]));u.append((fu[o],fu[o+k],fu[o+k+1]))
        o+=n
    return dict(t=np.array(t),u=np.array(u),uv=uv)
def normals(V,t):
    n=np.zeros_like(V);f=np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]])
    for k in range(3):np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tex(n,size,mode='RGBA',box=None):
    im=Image.open(A+'textures/'+n).convert('RGBA')
    if box:im=im.crop([int(box[0]*im.width),int((1-box[3])*im.height),int(box[2]*im.width),int((1-box[1])*im.height)])
    return im.resize((size,size),Image.LANCZOS)
SLOT=dict(lash=(896,512,128),obi=(768,896,128),eri=(896,896,128),outfit=(0,0,640),hair=(640,0,384),shoes=(640,384,256),eyes=(896,384,128),face=(0,640,384),skin=(384,640,384),brow=(768,640,256))
PG=1024
def put(page,im,slot):page.paste(im,SLOT[slot][:2])
def only(im,t):
    """keep just the skin that is visible on the dressed character, flat tone elsewhere"""
    n=im.width;m=Image.new('L',(n,n),0);d=ImageDraw.Draw(m)
    for q in t:d.polygon([(u*n,(1-v)*n) for u,v in q],fill=255)
    a=np.asarray(im.convert('RGB'))[np.asarray(m)>0];m=m.filter(ImageFilter.MaxFilter(7));return Image.composite(im,Image.new('RGBA',(n,n),tuple(int(x) for x in np.median(a,0))+(255,)),m)
def remap(uv,slot,box=(0,0,1,1)):
    x,y,s=SLOT[slot];q=(uv-[box[0],box[1]])/[box[2]-box[0],box[3]-box[1]];q=q.clip(0,1)*(s-3)+1.5;return np.stack([(x+q[:,0])/PG,(y+s-q[:,1])/PG],1)
def lum(a):return a[...,:3]@np.array([.3,.59,.11])
def tint(im,mask,a,gain=1.,contrast=1.):
    """make a region dyeable: neutral grey detail, alpha code a"""
    p=np.asarray(im).astype('f4').copy();g=lum(p)/255.;m=mask&(p[...,3]>0);md=np.median(g[m]) if m.any() else .5;q=(.78+(g-md)*contrast*1.25)*gain;p[m,:3]=np.clip(q[m],0,1)[:,None]*255;p[m,3]=a;return Image.fromarray(p.astype('u1'))
def sat(im):
    p=np.asarray(im).astype('f4');return (p[...,:3].max(-1)-p[...,:3].min(-1))/255.
def YX(n):return np.mgrid[0:n,0:n]/n
C0=C1=153 # alpha = how dyeable: 153 fully, 255 not at all
def shirt(im,cut,x0,y0,r,dx):
    im=im.copy();im.paste(im.crop((x0-r+dx,y0-r,x0+r+dx,y0+r)),(x0-r,y0-r));y,x=YX(im.width);return tint(tint(im,y<cut,C0,1.05,.8),y>=cut,C1,1.,.75)
def kimono(im):
    n=im.width;y,x=YX(n);p=np.asarray(im).astype('f4');pink=(p[...,2]>70);im=tint(im,np.ones((n,n),bool),C0,1.06,.5);d=ImageDraw.Draw(im);R=np.random.RandomState(4)
    for k in range(190):
        cx,cy=R.rand(2)*n;s=R.uniform(.007,.02)*n;c=[(255,250,244),(246,214,120),(250,232,236),(226,240,226)][k%4]
        for a in range(5):
            t=a*1.2566+R.rand()*.2;d.ellipse([cx+np.cos(t)*s-s*.62,cy+np.sin(t)*s-s*.62,cx+np.cos(t)*s+s*.62,cy+np.sin(t)*s+s*.62],fill=c+(255,))
        d.ellipse([cx-s*.35,cy-s*.35,cx+s*.35,cy+s*.35],fill=(210,120,40,255))
    return im
def suit(im):
    y,x=YX(im.width);g=lum(np.asarray(im).astype('f4'))/255.;im=tint(im,(g<.07)&(x>.765)&(y>.46)&(y<.70),C0,.85,1.5);return tint(im,(g<.32)&((y<.45)&(x<.94)|(y>=.45)&(x<.76)|(y>=.75)),C0,.95,2.2)
BT=tris(np.full(len(BA['faceVerts'])//4,4),BA['faceVerts'].astype('i8'),BA['faceUVs'].astype('i8'),BA['uvs'].reshape(-1,2))
ISL=np.arange(len(BT['uv']))  # uv islands
while True:
    m_=ISL[BT['u']].min(1);n_=ISL.copy()
    for k in range(3):np.minimum.at(n_,BT['u'][:,k],m_)
    if (n_==ISL).all():break
    ISL=n_
CH=[
 dict(id='f_casual',g='female',age='young',h=.42,fit='female_casualsuit01',hair='toigo_blunt_bob_with_bangs',shoes='shoes02',dye=lambda i:shirt(i,.42,504,147,55,-102),skin='young_asian_female'),
 dict(id='f_dress',g='female',age='young',h=.55,fit='toigo_dress_with_tiered_skirt',hair='long01',shoes='shoes05',skin='young_asian_female'),
 dict(id='f_kimono',g='female',age='young',h=.4,fit='mindfront_kimono',hair='rehmanpolanski_hair_bun_brown',shoes='shoes05',dye=kimono,skin='young_asian_female',kim=1),
 dict(id='f_office',g='female',age='young',h=.5,fit='female_elegantsuit01',hair='ponytail01',shoes='shoes05',skin='middleage_asian_female',mix=.35),
 dict(id='m_suit',g='male',age='young',h=.15,fit='male_elegantsuit01',hair='short02',shoes='shoes04',dye=suit,skin='middleage_asian_male',mix=.35),
 dict(id='m_shirt',g='male',age='young',h=.3,fit='male_casualsuit03',hair='short04',shoes='shoes01',skin='young_asian_male'),
 dict(id='m_tee',g='male',age='young',h=.155,fit='male_casualsuit04',hair='short01',shoes='shoes04',dye=lambda i:shirt(i,.4,355,106,42,-285),skin='young_asian_male'),
 dict(id='m_old',g='male',age='old',h=.35,fit='male_casualsuit05',hair='short04',shoes='shoes06',skin='old_asian_male',mix=.75,grey=1),
]
# ---- animation ------------------------------------------------------------
def per(v,n):
    v=np.array(v,'f8');k=len(v);f=np.fft.rfft(v)/k;t=np.arange(n)/n;o=np.zeros(n)
    for i in range(min(len(f),6)):o+=(1 if i==0 else 2)*np.real(f[i]*np.exp(2j*np.pi*i*t))
    return np.radians(o)
HIP=[27,26,22,16,9,2,-4,-9,-12,-11,-5,5,15,23,28,30,29,28];KNEE=[4,11,17,17,13,8,5,5,9,18,33,50,59,56,42,22,7,3];ANK=[0,-5,-2,3,6,8,10,11,8,-3,-15,-16,-7,0,3,3,2,1]
X,Y,Z=np.eye(3)
def clips(J,ch):
    """returns {name:[frames of 22 local rotations + root offset rule]}"""
    d=lambda a,b:(J[b]-J[a])/np.linalg.norm(J[b]-J[a]);k=.42 if ch.get('kim') else .62 if ch['id']=='f_dress' else .85
    low={};ex={};add={};st={}
    for s,sg in(('L',1),('R',-1)):
        v=d(G.index('ua'+s),G.index('fa'+s));a=np.arctan2(v[0]*sg,-v[1]);low[s]=rot(Z,-sg*(a-np.radians(9)));f=d(G.index('fa'+s),G.index('ha'+s));u_=v/np.linalg.norm(v);ex[s]=np.cross(u_,Z);g_=f*.1+u_*.9;g_/=np.linalg.norm(g_);c_=np.cross(f,g_);st[s]=rot(c_,np.arcsin(min(1,np.linalg.norm(c_))))
        v=d(G.index('ul'+s),G.index('ft'+s));add[s]=rot(Z,-sg*(np.arctan2(v[0]*sg,-v[1])-np.radians(.5 if ch.get('kim') else 1.5)))
    def pose(**q):
        R=[np.eye(3) for _ in G]
        for s,sg in(('L',1),('R',-1)):
            R[G.index('ua'+s)]=rot(X,q.get('sh'+s,0.))@rot(Y,sg*q.get('tw'+s,0.))@rot(Z,sg*q.get('ab'+s,0.))@low[s]
            R[G.index('fa'+s)]=rot(ex[s],q.get('el'+s,.25)-.06)@st[s];R[G.index('ha'+s)]=rot(ex[s],q.get('wr'+s,.05))
            R[G.index('ul'+s)]=rot(Z,sg*q.get('sp'+s,0.))@rot(X,-q.get('hi'+s,0.))@add[s];R[G.index('ll'+s)]=rot(X,q.get('kn'+s,.03));R[G.index('ft'+s)]=rot(X,-q.get('an'+s,0.));R[G.index('to'+s)]=rot(X,-q.get('to'+s,0.))
        R[0]=rot(Y,q.get('py',0))@rot(Z,q.get('pz',0))@rot(X,q.get('px',0))
        for i in(1,2,3):R[i]=rot(Y,q.get('sy',0)/3)@rot(Z,q.get('sz',0)/3)@rot(X,q.get('sx',0)/3)
        R[4]=rot(Y,q.get('hy',0)*.4)@rot(X,q.get('hx',0)*.4);R[5]=rot(Y,q.get('hy',0)*.6)@rot(X,q.get('hx',0)*.6)
        return R
    N=32;t=np.arange(N)/N*2*np.pi;h,kn,an=per(HIP,N)*k,per(KNEE,N)*(k if k>.6 else .7),per(ANK,N)*k;o={}
    sh=lambda a,i:a[(i+N//2)%N]
    o['walk']=[pose(hiL=h[i],knL=kn[i],anL=an[i],toL=max(0,-an[i])*1.1,hiR=sh(h,i),knR=sh(kn,i),anR=sh(an,i),toR=max(0,-sh(an,i))*1.1,
        shL=-(.02-.36*k*np.cos(t[i])),shR=-(.02+.36*k*np.cos(t[i])),elL=.3+.14*np.cos(t[i]),elR=.3-.14*np.cos(t[i]),py=-.075*k*np.cos(t[i]),sy=.15*k*np.cos(t[i]),hy=-.07*k*np.cos(t[i]),pz=.03*np.sin(t[i]),sz=-.045*np.sin(t[i]),sx=.04,hx=.02) for i in range(N)]
    o['idle']=[pose(pz=.035,sz=-.05,hiL=.02,hiR=.09,knR=.16,knL=.02,anR=.07,spR=.05,sx=.03+.012*np.sin(t[i]),shL=.03+.01*np.sin(t[i]),elL=.3,elR=.22,hy=.3*np.sin(t[i])+.1*np.sin(2*t[i]+1),hx=.03*np.sin(t[i]+2)) for i in range(N)]
    dr=np.clip(np.sin(t)*1.6-.55,0,1);dr=dr*dr*(3-2*dr)
    o['sit']=[pose(hiL=1.5,hiR=1.46,knL=1.5,knR=1.42,spL=.06,spR=.05,sx=.14-.1*dr[i],hx=.02-.22*dr[i],hy=.35*np.sin(t[i]+2.2),shL=-.52,elL=1.05,twL=-.35,shR=-.55-.5*dr[i],elR=1.0+.95*dr[i],twR=-.3-.1*dr[i]) for i in range(N)]
    o['phone']=[pose(pz=-.03,hiR=.02,hiL=.08,knL=.14,anL=.06,sx=.06,hx=.32+.02*np.sin(t[i]),hy=.06*np.sin(t[i]),shR=-.5,elR=1.55+.03*np.sin(3*t[i]),twR=-.35,shL=-.05,elL=.35) for i in range(N)]
    o['photo']=[pose(sx=-.03,hx=-.16,hy=.05*np.sin(t[i]),shR=-1.25,elR=.75,twR=-.4,shL=-1.25,elL=.78,twL=-.4,hiL=.03,hiR=.05,knR=.06) for i in range(N)]
    o['cheer']=[pose(sx=-.05,hx=-.1,shR=-2.25+.28*np.sin(t[i]),abR=.15,elR=.55-.25*np.sin(t[i]),shL=-.3,elL=.9,pz=.03*np.sin(t[i]),knL=.06+.05*np.sin(t[i]),knR=.06+.05*np.sin(t[i]),hiL=.05,hiR=.05,hy=.2*np.sin(t[i]+1)) for i in range(N)]
    return o
def bake(J,ch,V,S22):
    feet=[i for i in range(len(V)) if V[i,1]<.9 and S22[i,[16,17,20,21]].sum()>.5] or [i for i in range(len(V)) if V[i,1]<1.2];sole=V[feet];sw=S22[feet];out=[];info={}
    for n,fr in clips(J,ch).items():
        info[n]=len(out);offs=[];Ms=[]
        for R in fr:
            M=[None]*22
            for g in range(22):
                L=np.eye(4);L[:3,:3]=R[g];L[:3,3]=J[g]-R[g]@J[g];M[g]=L if PAR[g]<0 else M[PAR[g]]@L
            M=np.array(M);Q=np.einsum('vg,gij,vj->vi',sw,M[:,:3,:],np.c_[sole,np.ones(len(sole))]);Ms.append(M);offs.append((Q[:,1].min(),Q))
        if n=='sit':y=[5.35-J[0][1]]*len(fr)
        else:
            y=-np.array([o[0] for o in offs]);f=np.fft.rfft(y);f[7:]=0;y=np.fft.irfft(f,len(y))
        if n=='walk': # stride from stance-foot speed
            li=[i for i,v in enumerate(feet) if V[v,0]>0 and V[v,1]<.35];z=np.array([o[1][li][:,2].mean() for o in offs]);N=len(z);info['stride']=float((z[2]-z[13])/11*N*.1)
        if n=='idle':Ms0=Ms[0][:,:3,:].copy()
        for M,yy in zip(Ms,y):
            M=M.copy();M[:,1,3]+=yy;M[:,:3,3]*=.1;out.append(M[:,:3,:])
    R=np.einsum('vg,gij,vj->vi',S22,Ms0,np.c_[V,np.ones(len(V))]);return np.array(out,'f4'),info,R
meta=[]
for ch in CH:
    P=BA['positions'].reshape(-1,3).astype('f8').copy();a=ch['age'];g=ch['g'];mx=ch.get('mix')
    if mx is not None and a=='young':ages=[('young',1-mx),('old',mx)]
    elif mx is not None:ages=[('young',1-mx),('old',mx)]
    else:ages=[(a,1)]
    for ag,w in ages:
        target(P,'macrodetails/asian-%s-%s'%(g,ag),w);target(P,'macrodetails/universal-%s-%s-averagemuscle-averageweight'%(g,ag),w)
        hn='macrodetails/height/%s-%s-averagemuscle-averageweight-%sheight'%(g,ag,'min' if ch['h']<0 else 'max');target(P,hn,w*abs(ch['h'])*.55)
    X_='expression/units/asian/'
    for k,w in((X_+'mouth-corner-puller',.18),('mouth/mouth-angles-up',.3),(X_+'eyebrows-left-inner-up',.25),(X_+'eyebrows-right-inner-up',.25),('eyes/l-eye-scale-incr',.35 if g=='female' else .15),('eyes/r-eye-scale-incr',.35 if g=='female' else .15),('mouth/mouth-laugh-lines-in',.2)):
        if k in TM['targets']:target(P,k,w)
    P=curl(P);J=np.array([joint(P,n+'____head') for n in PIV]);fit=find('outfits',ch['fit']);parts=[];page=Image.new('RGBA',(PG,PG),(128,110,100,255))
    O=proxy(fit['file'],P);dele=set(O['dele'].tolist());sh=None
    if ch['shoes']:
        so=find('shoes',ch['shoes']);sh=proxy(so['file'],P);dele|=set(sh['dele'].tolist())
    if ch.get('kim'): # hem hangs just above the ground
        y=O['V'][:,1];lo=y.min();to=sh['V'][:,1].min()+.55;kn=J[15][1]+1.;q=y<kn;f_=((kn-y[q])/(kn-lo))[:,None];y[q]=kn-(kn-y[q])*(kn-to)/(kn-lo);c_=np.array([0,J[15][2]]);xz=O['V'][q][:,[0,2]]-c_;rr=np.linalg.norm(xz/[1.75,1.45],axis=1,keepdims=True);xz*=np.minimum(1,np.maximum(1-.15*f_,0)/np.maximum(rr,1e-6))*f_**.5+(1-f_**.5);O['V'][np.ix_(q,[0,2])]=xz+c_
    B=dict(V=P.copy(),S=BW,**BT);hid=np.zeros(NV,bool);hid[[i for i in dele if i<NV]]=1;keep=hid[B['t']].sum(1)<2;B['t'],B['u']=B['t'][keep],B['u'][keep];PID=(np.arange(len(keep))//2)[keep]
    nk=J[4][1]+.15;hv=(B['V'][:,1]>nk)&(abs(B['V'][:,0])<1.6);nose=B['u'][np.argmax(np.where(hv[B['t'][:,0]]&(abs(B['V'][B['t'][:,0],0])<.3),B['V'][B['t'][:,0],2],-9))][0];ht=hv[B['t']].all(1)&(ISL[B['u'][:,0]]==ISL[nose])&(B['V'][B['t']][:,:,2].mean(1)>J[5][2]-.55);uh=B['uv'][B['u'][ht]].reshape(-1,2);bx=(uh[:,0].min()-.004,uh[:,1].min()-.004,uh[:,0].max()+.004,uh[:,1].max()+.004)
    sk=[x for x in CAT['skins'] if x['id']==ch['skin']][0]['material']['diffuse'];put(page,tex(sk,384,box=bx),'face');put(page,only(tex(sk,384),B['uv'][B['u'][~ht]]),'skin');page.paste(only(page.crop((0,640,384,1024)),(B['uv'][B['u'][ht]]-[bx[0],bx[1]])/[bx[2]-bx[0],bx[3]-bx[1]]),(0,640))
    parts.append(('face',dict(B,t=B['t'][ht],u=B['u'][ht]),bx,2.2));parts.append(('skin',dict(B,t=B['t'][~ht],u=B['u'][~ht]),(0,0,1,1),1))
    im=tex(fit['material']['diffuse'],640);al=np.asarray(im)[...,3].copy();im.putalpha(255);im=ch['dye'](im) if 'dye' in ch else im
    q=np.asarray(im).copy();q[al<90,3]=0;put(page,Image.fromarray(q),'outfit');parts.append(('outfit',O,(0,0,1,1),1))
    if sh:put(page,(lambda i:(i.putalpha(255),i)[1])(tex(so['material']['diffuse'],256)),'shoes');parts.append(('shoes',sh,(0,0,1,1),.6))
    hm=find('hair',ch['hair']);hi=tex(hm['material'].get('dye',hm['material']['diffuse']),384);q=np.asarray(hi).astype('f4').copy();l=lum(q)/255.;md=np.median(l[q[...,3]>120]);l=np.clip(l/max(md,.05),.25,2.4)
    hc=np.array([150,146,140] if ch.get('grey') else [46,35,29]);q[...,:3]=np.clip(hc*(l[...,None]**(.6 if ch.get('grey') else 1.)),0,255);q[...,3]=np.where(q[...,3]>70,np.clip(q[...,3]*1.25,0,255),q[...,3]);put(page,Image.fromarray(q.astype('u1')),'hair');parts.append(('hair',proxy(hm['file'],P),(0,0,1,1),1))
    ey=tex('eyes_blackbrown.png',128);ey.putalpha(255);put(page,ey,'eyes');parts.append(('eyes',proxy('proxies/eyes_low-poly.pack',P),(0,0,1,1),.6))
    br=find('eyebrows','eyebrow006' if g=='female' else 'eyebrow009');bi=tex(br['material']['diffuse'],256);q=np.asarray(bi).copy();q[...,:3]=(28,20,17);q[...,3]=np.clip(q[...,3]*2.2,0,255).astype('u1');put(page,Image.fromarray(q),'brow');parts.append(('brow',proxy(br['file'],P),(0,0,1,1),.5))
    la=find('eyelashes','eyelashes01' if g=='female' else 'eyelashes02');li=tex(la['material']['diffuse'],128);q=np.asarray(li).copy();q[...,:3]=(16,12,10);q[...,3]=np.clip(q[...,3]*1.6,0,255).astype('u1');put(page,Image.fromarray(q),'lash');parts.append(('lash',proxy(la['file'],P),(0,0,1,1),.5))
    if ch.get('kim'):
        R=np.random.RandomState(7);ob=Image.new('RGBA',(128,128),(176,140,62,255));d=ImageDraw.Draw(ob)
        for yy in range(-1,9):
            for xx in range(-1,9):
                cx,cy=xx*16+(yy%2)*8,yy*16
                for r,c in((8,(206,172,92)),(6,(140,44,44)),(4,(214,186,110)),(2,(60,84,70))):d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=c+(255,),width=1)
        d.rectangle([0,56,128,70],fill=(150,40,48,255));d.rectangle([0,60,128,63],fill=(226,200,130,255));put(page,ob,'obi');put(page,Image.new('RGBA',(128,128),(238,232,222,255)),'eri')
        # obi: a shell around the waist + knot at the back ; eri: white under-collar
        y0,y1=J[1][1]+.5,J[1][1]+2.15;an_=np.linspace(0,2*np.pi,25);prof=[]
        c_=O['V'][(O['V'][:,1]>y0)&(O['V'][:,1]<y1)&(abs(O['V'][:,0])<1.75)];cz=(c_[:,2].max()+c_[:,2].min())/2;rx=np.percentile(abs(c_[:,0]),97)+.06;rz=(c_[:,2].max()-c_[:,2].min())/2+.07
        V_=[];uv_=[];t_=[]
        for k,(yy,e) in enumerate(((y0,-.05),(y0+.05,0),((y0+y1)/2,.0),(y1-.05,0),(y1,-.05))):
            for a_ in an_:V_.append([np.sin(a_)*(rx+e),yy,cz+np.cos(a_)*(rz+e)]);uv_.append([a_/6.2832*.98+.01,(yy-y0)/(y1-y0)*.98+.01])
        for k in range(4):
            for q in range(24):i=k*25+q;t_+=[(i,i+1,i+26),(i,i+26,i+25)]
        b0=len(V_);bx_=[1.0,.75,.34]
        for sx,sy,sz in[(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1),(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)]:V_.append([sx*bx_[0],(y0+y1)/2+.1+sy*bx_[1],cz-rz-.3+sz*bx_[2]]);uv_.append([(sx+1)/2*.8+.1,(sy+1)/2*.8+.1])
        for a_,b_,c__,d_ in[(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7),(4,5,1,0)]:t_+=[(b0+a_,b0+b_,b0+c__),(b0+a_,b0+c__,b0+d_)]
        V_=np.array(V_);sk_=np.zeros((len(V_),NB));sk_[:,BI['spine04']]=.5;sk_[:,BI['spine03']]=.5;parts.append(('obi',dict(V=V_,S=sk_,t=np.array(t_),u=np.array(t_),uv=np.array(uv_)),(0,0,1,1),3))
        i=[k for k,p_ in enumerate(parts) if p_[0]=='skin'][0];p_=parts[i][1];q=(B['V'][p_['t']][:,:,1].mean(1)>J[3][1]-2.2)&(abs(B['V'][p_['t']][:,:,0].mean(1))<1.3)&(B['V'][p_['t']][:,:,1].mean(1)<J[4][1]+.05)
        pid=PID[~ht];bad=np.zeros(PID.max()+1,bool);bad[pid[~q]]=1;q=~bad[pid];E_=dict(B,V=B['V']+normals(B['V'],B['t'])*.02,t=p_['t'][q],u=p_['u'][q]);parts[i]=('skin',dict(B,t=p_['t'][~q],u=p_['u'][~q]),parts[i][2],1);parts.append(('eri',E_,(0,0,1,1),1))
    VS=[];NS=[];US=[];SS=[];IS=[];PS=[];base=0
    for name,m,box,imp in parts:
        n=normals(m['V'],m['t']);pr={};idx=[];vi=[];ui=[]
        for tv,tu in zip(m['t'],m['u']):
            for a_,b_ in zip(tv,tu):
                k=(int(a_),int(b_))
                if k not in pr:pr[k]=len(vi);vi.append(k[0]);ui.append(k[1])
                idx.append(pr[k])
        VS.append(m['V'][vi]);NS.append(n[vi]);US.append(remap(m['uv'][ui],name,box));SS.append((m['S']@GM)[vi]);IS.append(np.array(idx)+base);PS.append([name,len(idx),imp]);base+=len(vi)
    V=np.concatenate(VS);S=np.concatenate(SS);o=np.argsort(-S,1)[:,:4];w=np.take_along_axis(S,o,1);w/=w.sum(1,keepdims=True);S4=np.zeros_like(S);np.put_along_axis(S4,o,w,1)
    ground=V[:,1].min();V[:,1]-=ground;J[:,1]-=ground;an,info,RP=bake(J,ch,V,S4)
    f=W+'/'+ch['id'];(RP*.1).astype('<f4').tofile(f+'.rp');(V*.1).astype('<f4').tofile(f+'.pos');np.concatenate(NS).astype('<f4').tofile(f+'.nor');np.concatenate(US).astype('<f4').tofile(f+'.uv');o.astype('u1').tofile(f+'.si');w.astype('<f4').tofile(f+'.sw');np.concatenate(IS).astype('<u4').tofile(f+'.idx');an.astype('<f2').tofile(f+'.anim');page.save(f+'.png')
    meta.append(dict(id=ch['id'],parts=PS,nv=len(V),frames=len(an),clips=info,height=float(V[:,1].max()*.1)));print(ch['id'],len(V),sum(p[1] for p in PS)//3,round(V[:,1].max()*.1,3),info)
json.dump(meta,open(W+'/meta.json','w'))
