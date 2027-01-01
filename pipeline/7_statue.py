"""Guardian statue of the Kaminarimon, sculpted from the MakeHuman CC0 body. usage: 7_statue.py <ara3d-data>/assets <workdir>"""
import sys,os
exec(open(os.path.dirname(os.path.abspath(__file__))+'/5_people.py').read().split('for ch in CH:')[0])
P=BA['positions'].reshape(-1,3).astype('f8').copy()
for k,w in(('macrodetails/asian-male-old',.6),('macrodetails/asian-male-young',.4),('macrodetails/universal-male-old-maxmuscle-maxweight',.45),('macrodetails/universal-male-young-maxmuscle-averageweight',.55)):
    target(P,k,w) if k in TM['targets'] else print('no',k)
X_='expression/units/asian/'
for k,w in((X_+'eyebrows-left-down',1.3),(X_+'eyebrows-right-down',1.3),(X_+'nose-compression',1.2),(X_+'mouth-depression',.8),(X_+'mouth-open',.55),(X_+'eye-left-opened-up',1.),(X_+'eye-right-opened-up',1.)):
    target(P,k,w) if k in TM['targets'] else print('no',k)
J=np.array([joint(P,n+'____head') for n in PIV]);S=BW@GM;P=curl(P)
Xa,Ya,Za=np.eye(3);r=np.radians;R=[np.eye(3)]*22;g_=G.index
def aim(a,b,to):
    v=J[g_(b)]-J[g_(a)];v/=np.linalg.norm(v);to=np.array(to,'f8');to/=np.linalg.norm(to);c=np.cross(v,to);return rot(c,np.arctan2(np.linalg.norm(c),v@to))
# world-space orientation per bone, children inherit
W_={}
W_['sp2']=rot(Za,r(4));W_['chest']=rot(Ya,r(-14))@rot(Za,r(8));W_['neck']=W_['chest'];W_['head']=rot(Ya,r(16))@rot(Xa,r(12))
W_['uaL']=aim('uaL','faL',(.95,.35,.05));W_['faL']=aim('faL','haL',(.10,.95,.30));W_['haL']=W_['faL']
W_['uaR']=aim('uaR','faR',(-.80,-.60,.0));W_['faR']=aim('faR','haR',(.42,-.10,.90));W_['haR']=W_['faR']
W_['ulL']=aim('ulL','llL',(.42,-.90,.22));W_['llL']=aim('llL','ftL',(.10,-.98,-.18));W_['ftL']=rot(Ya,r(28));W_['toL']=W_['ftL']
W_['ulR']=aim('ulR','llR',(-.26,-.96,.05));W_['llR']=aim('llR','ftR',(-.10,-.99,-.08));W_['ftR']=rot(Ya,r(-24));W_['toR']=W_['ftR']
M=[];A_=[];T_=[]
for i in range(22):
    p=PAR[i];Ro=W_.get(G[i],A_[p] if p>=0 else np.eye(3));t=J[i] if p<0 else T_[p]+A_[p]@(J[i]-J[p]);A_.append(Ro);T_.append(t)
Q=np.zeros_like(P)
for i in range(22):Q+=S[:,i:i+1]*((P-J[i])@A_[i].T+T_[i])
Q[:,1]-=Q[BT['t'].ravel(),1].min();ey=proxy('proxies/eyes_low-poly.pack',Q);n=normals(Q,BT['t'])
# loincloth volume: inflate the hips
V=np.concatenate([Q,ey['V']]);N=np.concatenate([n,normals(ey['V'],ey['t'])]);t=np.concatenate([BT['t'],ey['t']+len(Q)]);u,ix=np.unique(t,return_inverse=True);V=V[u]*.1;N=N[u];t=ix.reshape(-1,3);eye=(u>=len(Q)).astype('u1')
f=W+'/statue';V.astype('<f4').tofile(f+'.pos');N.astype('<f4').tofile(f+'.nor');t.astype('<u4').tofile(f+'.idx');eye.tofile(f+'.eye');jj=np.array([T_[g_(k)] for k in('pelvis','chest','head','ulL','ulR','haL','haR')])*.1;print(len(V),len(t),V.min(0).round(2),V.max(0).round(2),jj.round(2).tolist())
