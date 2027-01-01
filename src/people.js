// Instanced, vertex-animated passers-by. ~700 triangles each, four silhouettes.
import * as THREE from 'three';
import {Batch,rnd,pick,hash} from './geo.js';
import {mats} from './gfx.js';
import {L} from './tex.js';
import {nav,reg} from './world.js';
import {C,root,roadDip,cls} from './city.js';
const MAX=170,TY=5;
function body(k){const b=new Batch(),part=[];const P=(limb,piv,slot,knee,f)=>{const a=b.p.n/3;f();const e=b.p.n/3;for(let i=a;i<e;i++)part.push(limb,piv,slot,knee)};const skin='#e2b893',hair=['#1c1613','#2a1c16','#1a1414','#241a16','#1c1613'][k];
 // tapered capsule chain
 const cap=(pts,seg=7)=>{const pr=[];b.push(pts.x||0,0,pts.z||0);b.lathe(pts.p,seg);b.pop()};
 const kim=k===2,skirt=k===1;
 P(0,0,1,0,()=>{b.set('#fff',{l:kim?L.cloth:L.noise,s:kim?4:.6});b.push(0,0,0,0,0,0,[1.28,1,.82]);b.lathe(kim?[[.13,.1],[.165,.5],[.175,.86],[.15,1.02],[.165,1.3],[.13,1.42],[.05,1.47]]:skirt?[[.22,.56],[.18,.86],[.13,1.0],[.155,1.28],[.125,1.41],[.05,1.46]]:[[.15,.84],[.155,.95],[.15,1.05],[.172,1.3],[.14,1.42],[.05,1.47]],14);b.pop()});
 if(kim)P(0,0,2,0,()=>{b.set('#fff',{});b.push(0,0,0,0,0,0,[1.28,1,.84]);b.lathe([[.157,1.0],[.16,1.17]],14);b.pop();b.box(0,1.0,-.16,.24,.2,.08)});
 P(5,0,0,0,()=>{b.set(skin,{});b.cyl(0,1.42,0,.045,.09,8,.05,false);b.push(0,1.6,.012,0,0,0,[1,1,1]);b.sphere(0,0,0,.082,.112,.096,11,8);b.sphere(0,-.012,.098,.012,.018,.014,5,4);b.sphere(-.083,-.005,0,.012,.026,.016,5,4);b.sphere(.083,-.005,0,.012,.026,.016,5,4);b.set('#1a1210',{});for(const s of[-1,1]){b.sphere(s*.032,.012,.088,.011,.008,.006,5,4);b.box(s*.032,.033,.088,.026,.005,.006)}b.set('#a8584a',{});b.box(0,-.055,.087,.03,.008,.006);b.pop();
  b.set(hair,{g:.3});b.push(0,1.635,-.012);b.sphere(0,.006,-.006,.093,.1,.1,12,8);if(k===1){b.sphere(0,-.1,-.05,.09,.16,.06,10,8)}if(k===2){b.sphere(0,.06,-.09,.055,.055,.055,8,6);b.set('#e04a5a',{});b.sphere(.05,.08,-.06,.022)}b.pop()});
 for(const s of[-1,1]){const A=s>0?1:2,Lg=s>0?3:4,x=s*.205;P(A,1.38,1,0,()=>{b.set('#fff',{l:kim?L.cloth:L.noise,s:kim?4:.6});cap({x,p:[[.02,1.43],[.056,1.39],[.05,1.24],[.045,1.11]].reverse()});if(kim){b.push(x+s*.01,.86,0,0,0,0,[.45,1,1]);b.lathe([[.13,0],[.13,.26],[.07,.44]],8);b.pop()}});P(A,1.38,1,1,()=>{b.set('#fff',{});cap({x:x*1.04,p:[[.034,.9],[.042,1.13]]})});P(A,1.38,0,1,()=>{b.set(skin,{});b.sphere(x*1.04,.85,.005,.026,.055,.034,7,6)});
  const lx=s*.085;if(!kim)P(Lg,.88,2,0,()=>{b.set('#fff',{l:L.noise});cap({x:lx,p:[[.05,.48],[.066,.66],[.082,.88]]})});if(!kim)P(Lg,.88,skirt?0:2,1,()=>{b.set(skirt?'#d9b090':'#fff',{});cap({x:lx,p:[[.038,.08],[.052,.3],[.05,.5]]})});P(Lg,kim?.36:.88,0,kim?0:1,()=>{b.set(kim?'#f0ece4':k>=3?'#15100d':pick(['#e8e8e8','#2a2a2a','#8a2a2a']),{g:.3});b.sphere(lx,.045,.045,.045,.045,.12,8,5)})}
 if(k===0)P(0,0,2,0,()=>{b.set('#fff',{l:L.cloth});b.box(0,1.0,-.2,.27,.38,.14)});
 if(k===4)P(0,0,1,0,()=>{b.set('#fff',{l:L.cloth});b.box(0,.62,.12,.3,.62,.05);b.set('#f4f4f2',{});b.box(.08,1.22,.15,.08,.05,.012)});
 if(k===3){P(2,1.38,0,1,()=>{b.set('#2a1d14',{g:.4});b.box(-.23,.52,0,.09,.27,.38)});P(0,0,0,0,()=>{b.set('#f4f4f2',{});b.quad([-.035,1.2,.143],[.035,1.2,.143],[.05,1.43,.1],[-.05,1.43,.1]);b.set('#7a1a2a',{});b.box(0,1.12,.142,.03,.28,.01)})}
 const g=b.geometry();g.setAttribute('aPart',new THREE.BufferAttribute(new Float32Array(part),4));return g}
const M=[];const stills=[];let act_=[],walk=[];
const TOP=[['#b43a3a','#2f4f7a','#e8e2d2','#3a5a44','#c9a24a','#20242a','#9ab0c0','#d8704a'],['#e8b4c0','#f0ece2','#6a8ab0','#8a5a7a','#2a2e36','#c8d4b8'],['#3a4f8f','#b5476a','#e3a8b8','#5a7a5a','#7a4a8a','#e0c06a'],['#22262e','#2e3440','#3a3a3e','#4a4e58'],['#22262e','#6a7a8a','#d8d2c4','#3b4a5a','#7a3a3a']],BOT=[['#2b3444','#4a4a48','#8a7a62','#1e2228'],['#2b2e36','#7a4a4a','#d8cfc0','#3a4a6a'],['#e0b040','#c8404a','#f0e8d8','#3a6a5a'],['#1e2128','#2a2e36','#34343a'],['#1e2128','#3a3f48','#5a5040']];
const col=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
const look=(t,i)=>({c0:col(TOP[t][Math.floor(hash(i*1.3)*TOP[t].length)]),c1:col(BOT[t][Math.floor(hash(i*2.1+5)*BOT[t].length)])});
export function still(x,y,z,ry,pose=0,type,c){const i=stills.length,q=type??Math.floor(hash(i*3.3)*4),t=q===3&&(pose||c)?4:q;const o={x,y,z,ry,pose,t,ph:hash(i)*30,sp:0,sc:.93+hash(i*7)*.13,...look(t,i)};if(c){o.c0=col(c);o.in=c!=='#1a3f8a'}stills.push(o);return o}
export function initPeople(){for(let k=0;k<TY;k++){const g=new THREE.InstancedBufferGeometry(),s=body(k);g.index=s.index;for(const n in s.attributes)g.setAttribute(n,s.attributes[n]);const A=(n,z)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*z),z);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a};const m=new THREE.Mesh(g,mats.people);m.frustumCulled=false;m.a=[A('aI0',4),A('aI1',4),A('aC0',3),A('aC1',3)];g.instanceCount=0;root.parent.add(m);M.push(m)}
 C.walks=[...(C.walks||[]),...C.paths.map(p=>({p,x:p[0],z:p[1],w:1.4}))]}
export const addWalk=(p,w=3,y=0,n=1,ins=false)=>{for(let i=0;i<n;i++)(C.walks||(C.walks=[])).push({p,w,y,x:p[0],z:p[1],pri:1,ext:1,ins})};
const seg=(p,s)=>{for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz);if(s<=l)return[p[i]+dx*s/l,p[i+1]+dz*s/l,dx/l,dz/l];s-=l}return null};
let T=0,N=70;export const setCrowd=n=>N=n;
function spawn(p,w,first){const c=[];for(const k of C.walks){if(k.dmin===undefined){k.len=0;for(let i=0;i<k.p.length-2;i+=2)k.len+=Math.hypot(k.p[i+2]-k.p[i],k.p[i+3]-k.p[i+1])}let d=1e9;for(let i=0;i<k.p.length;i+=2)d=Math.min(d,Math.hypot(k.p[i]-p.x,k.p[i+1]-p.z));if(k.ext){for(let q=0;q<k.len;q+=10){const s=seg(k.p,q);s&&(d=Math.min(d,Math.hypot(s[0]-p.x,s[1]-p.z)))}}if(d<75&&Math.abs((k.y||0)-p.y)<14){c.push(k);if(k.pri)c.push(k,k,k,k)}}w.k=c.length?c[Math.floor(Math.random()*c.length)]:null;if(!w.k)return;w.in=w.k.ins;
 for(let q=0;q<6;q++){w.s=Math.random()*w.k.len;const s=seg(w.k.p,w.s);if(s&&(first||Math.hypot(s[0]-p.x,s[1]-p.z)>25))break}w.d=Math.random()<.5?1:-1;w.o=(Math.random()-.5)*2*w.k.w;w.v=.95+Math.random()*.55;w.hold=0}
export function tickPeople(dt,p,night){T-=dt;if(T<0){T=.6;act_=stills.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<85&&Math.abs(s.y-p.y)<25&&(s.y<-3)===(p.y<-3));while(walk.length<N){const i=walk.length+Math.floor(Math.random()*500),t=Math.random()<.2?2:Math.floor(Math.random()*4);const w={t,ph:Math.random()*9,sc:.92+Math.random()*.15,...look(t,i+.37)};walk.push(w);spawn(p,w,true)}if(walk.length>N)walk.length=N}
 const n=[0,0,0,0,0];const put=(o,x,y,z,ry,sp,pose)=>{if(y<-3||y>300||o.in||reg.indoor?.(x,y,z))pose+=10;const k=o.t,i=n[k];if(i>=MAX)return;n[k]++;const a=M[k].a;a[0].setXYZW(i,x,y,z,ry);a[1].setXYZW(i,o.ph,sp,o.sc,pose);a[2].setXYZ(i,...o.c0);a[3].setXYZ(i,...o.c1)};
 for(const s of act_)put(s,s.x,s.y,s.z,s.ry,0,s.pose);
 if(p.y>-3&&p.y<60)for(const w of walk){if(!w.k){if(Math.random()<.02)spawn(p,w);continue}const q=seg(w.k.p,w.s);if(!q||Math.hypot(q[0]-p.x,q[1]-p.z)>95){spawn(p,w);continue}const x=q[0]-q[3]*w.o,z=q[1]+q[2]*w.o,dp=Math.hypot(x-p.x,z-p.z);let v=w.v;if(w.hold>0){w.hold-=dt;v=0}else if(Math.random()<dt*.02)w.hold=2+Math.random()*4;if(dp<1.1)v=0;const c=cls(x,z);if(c===9&&!w.k.ext){w.o*=.9;}w.s+=w.d*v*dt;if(w.s<0||w.s>w.k.len){w.d*=-1;w.s=Math.max(0,Math.min(w.k.len,w.s))}w.ph+=0;w.r=w.r===undefined?Math.atan2(q[2]*w.d,q[3]*w.d):w.r;const tr=Math.atan2(q[2]*w.d,q[3]*w.d);let dr=((tr-w.r+9.4248)%6.2832)-3.1416;w.r+=dr*Math.min(1,dt*5);put(w,x,(w.k.y||0)+(w.k.y?0:roadDip(x,z)),z,w.r,v>0?w.v*.85:0,w.hold>0?4:0)}
 for(let k=0;k<TY;k++){M[k].geometry.instanceCount=n[k];M[k].visible=n[k]>0;for(const a of M[k].a){a.needsUpdate=true}}}
