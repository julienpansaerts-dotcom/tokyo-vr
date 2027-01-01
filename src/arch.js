// Japanese timber architecture: curved hip-and-gable roofs, bracketed eaves, columns, lanterns.
import {L,sign,sub,atlas,text,F} from './tex.js';
export const RED='#a8321f',RED2='#8f2517',WHITE='#efe9dd',GOLD='#d9a63a',DARK='#2c211a',KAW='#7f8790';
// Irimoya roof centred on the current frame. w,d: eave size; y: eave height; h: rise; g: where the gable starts (0..1)
export function roof(b,w,d,y,h,{g=.52,lift=.9,col=KAW,kind='irimoya',ridge=.35,under='#8a2c1b',raft=true,thick=.35,rw=.42,sc=.28,seg=14}={}){
 const A=w/2,D=d/2,sag=t=>h*(t*.62+.38*t*t);const G=kind==='hogyo'?0:kind==='kirizuma'?A:A*.5+ (A-D>0?(A-D)*.5:0);const gT=kind==='hogyo'?1:kind==='yosemune'?1:g;const Gx=kind==='hogyo'?.02:kind==='yosemune'?Math.max(.05,A-D):kind==='kirizuma'?A:A-D*g;
 const cl=(c,t)=>lift*Math.pow(Math.abs(c),3.2)*Math.pow(1-t,2);
 b.set(col,{l:L.kawara,g:.35});
 const us=w*sc,vs=Math.hypot(D,h)*sc*1.2;
 // front & back
 const half=(u,t)=>{const k=kind==='kirizuma'?A:t<gT?A+(Gx-A)*(t/gT):Gx+.35;return(u*2-1)*k};
 for(const s of[1,-1])b.surf((u,t)=>[half(u,t)*s,y+sag(t)+cl(u*2-1,t),s*D*(1-t)],seg,10,us,vs);
 if(kind!=='kirizuma'){for(const s of[1,-1])b.surf((u,t)=>{const T=t*gT;const z=(u*2-1)*D*(1-T);return[s*(A+(Gx-A)*t),y+sag(T)+cl(u*2-1,T),-z*s]},Math.max(6,seg*.7|0),6,d*sc,vs*gT)}
 // gables
 if(kind==='irimoya'||kind==='kirizuma'){const zg=D*(1-(kind==='irimoya'?gT:0)),y0=y+(kind==='irimoya'?sag(gT):0);for(const s of[1,-1]){const x=s*(Gx-(kind==='irimoya'?.25:.5));b.set(WHITE,{});const n=8,pt=[];for(let i=0;i<=n;i++){const t=(kind==='irimoya'?gT:0)+(1-(kind==='irimoya'?gT:0))*i/n;pt.push([D*(1-t)*.94,y+sag(t)-.12])}
   for(let i=0;i<n;i++){const[a,p]=pt[i],[c,q]=pt[i+1];s>0?b.quad([x,p,a],[x,p,-a],[x,q,-c],[x,q,c]):b.quad([x,p,-a],[x,p,a],[x,q,c],[x,q,-c])}
   b.set(under,{});b.beam([x+s*.08,y0+.12,zg*.9],[x+s*.08,y0+.12,-zg*.9],.16,.3);b.beam([x+s*.08,y0,0],[x+s*.08,y+h-.2,0],.2);for(const k of[.45,-.45])b.beam([x+s*.08,y0,zg*k],[x+s*.08,y0+(y+h-y0)*.48,zg*k],.13);
   b.set(GOLD,{g:.8});b.sphere(x+s*.2,y+h-.55,0,.12,.3,.3,6,5);
   // barge boards
   b.set(under,{});for(const q of[1,-1])for(let i=0;i<n;i++){const[a,p]=pt[i],[c,r]=pt[i+1];b.beam([s*(Gx+.28),p+.05,a*q*1.04],[s*(Gx+.28),r+.05,c*q*1.04],.12,.34)}}}
 // ridges
 b.set(col,{l:L.conc,g:.25,s:.3});const top=y+h;if(kind!=='hogyo'){const r=Gx+.3;b.box(0,top-.1,0,r*2,rw,ridge);b.box(0,top+rw-.1,0,r*2+.1,.1,ridge+.16);for(const s of[1,-1]){b.box(s*r,top-.15,0,.25,rw*2.1,ridge*1.9);b.beam([s*r,top+rw*1.6,0],[s*(r+.25),top+rw*3,0],.14)}}
 if(kind!=='kirizuma'){for(const sx of[1,-1])for(const sz of[1,-1]){let p;for(let i=0;i<=7;i++){const T=gT*i/7;const q=[sx*(A+(Gx-A)*i/7),y+sag(T)+cl(1,T)+.12,sz*D*(1-T)];if(p)b.beam(p,q,.3,.3);p=q}
   b.beam([sx*A*.995,y+lift+.15,sz*D*.995],[sx*(A+.25),y+lift+.55,sz*(D+.25)],.22)}}
 if(kind==='irimoya')for(const sx of[1,-1])for(const sz of[1,-1]){let p;for(let i=0;i<=5;i++){const T=gT+(1-gT)*i/5,q=[sx*(Gx+.05),y+sag(T)+.1,sz*D*(1-T)];if(p)b.beam(p,q,.26,.26);p=q}}
 // eave edge, soffit, two rows of rafters
 b.set(under,{});const ed=(u,s,ax)=>ax?[s*A,y+cl(u,0),-u*D*s]:[u*A*s,y+cl(u,0),s*D];const N=16;
 for(const ax of(kind==='kirizuma'?[0]:[0,1]))for(const s of[1,-1]){for(let i=0;i<N;i++){const p=ed(i/N*2-1,s,ax),q=ed((i+1)/N*2-1,s,ax);b.set('#c9b48a',{});b.quad([p[0],p[1]-thick*.45,p[2]],[q[0],q[1]-thick*.45,q[2]],[q[0],q[1]-thick*.1,q[2]],[p[0],p[1]-thick*.1,p[2]]);b.set(under,{});b.quad([p[0],p[1]-thick,p[2]],[q[0],q[1]-thick,q[2]],[q[0],q[1]-thick*.45,q[2]],[p[0],p[1]-thick*.45,p[2]]);b.set(col,{l:L.conc});b.quad([p[0],p[1]-thick*.1,p[2]],[q[0],q[1]-thick*.1,q[2]],[q[0],q[1]+.05,q[2]],[p[0],p[1]+.05,p[2]]);
    // soffit to the wall line (inset 2.2 m)
    b.set(under,{});const k=Math.min(2.6,Math.min(A,D)*.36),f=a=>ax?[a[0]-s*k,a[1]*0+y+.35,a[2]*(D-k)/D]:[a[0]*(A-k)/A,y+.35,a[2]-s*k];const P=f(p),Q=f(q);b.quad([q[0],q[1]-thick,q[2]],[p[0],p[1]-thick,p[2]],P,Q,null,[1,1,.35,.35])}
   if(raft){const n=Math.round((ax?d:w)/.42);for(let i=0;i<=n;i++){const u=i/n*2-1;const p=ed(u,s,ax);const k=Math.min(2.4,Math.min(A,D)*.34);const q=ax?[p[0]-s*k,y+.2,p[2]]:[p[0],y+.2,p[2]-s*k];const e=ax?[p[0]-s*.1,p[1]-thick-.02,p[2]]:[p[0],p[1]-thick-.02,p[2]-s*.1];b.set(under,{});b.beam(e,q,.11,.14);b.set(WHITE,{});const r=ax?[e[0]+s*.03,e[1],e[2]]:[e[0],e[1],e[2]+s*.03];b.beam(e,r,.115,.145)}}}
}
// bracket sets along a wall line
export function brackets(b,w,d,y,step=1.9,col=RED){const f=(x,z,ry)=>{b.push(x,y,z,ry);b.set(col,{});b.box(0,0,.05,.34,.22,.34);b.box(0,.22,.25,1.0,.17,.2);b.box(0,.22,.3,.2,.17,.8);b.box(0,.42,.45,1.3,.17,.2);b.box(0,.42,.5,.2,.17,1.1);b.set(WHITE,{});for(const k of[-.62,0,.62])b.box(k,.44,.57,.16,.13,.03);b.pop()};
 const nx=Math.max(2,Math.round(w/step)),nz=Math.max(2,Math.round(d/step));for(let i=0;i<=nx;i++){const x=-w/2+w*i/nx;f(x,d/2,0);f(x,-d/2,Math.PI)}for(let i=1;i<nz;i++){const z=-d/2+d*i/nz;f(w/2,z,Math.PI/2);f(-w/2,z,-Math.PI/2)}}
export function column(b,x,z,y,h,r=.28,col=RED){b.set('#8f8a80',{l:L.conc});b.cyl(x,y,z,r*1.7,.22,10,r*1.5);b.set(col,{g:.25});b.cyl(x,y+.2,z,r,h-.2,12,r*.94,false);b.set(GOLD,{g:.8});b.cyl(x,y+h-.35,z,r*1.02,.16,12,r*1.02,false)}
// big paper lantern (chochin) with painted characters; origin at the bottom
export function lantern(b,x,y,z,ry,r,h,rect,{col='#c62a1c',em=.25,cap='#171310'}={}){b.push(x,y,z,ry);const n=14,pr=[];for(let i=0;i<=n;i++){const t=i/n;const q=Math.pow(Math.max(0,1-Math.pow(Math.abs(t*2-1),3.2)),.5);pr.push([r*(.62+.38*q)*(i%2?.985:1),h*.09+t*h*.82])}
 b.set(col,{en:em,g:.08});b.lathe(pr,24);b.set('#ffffff',{en:em,g:.05});
 // painted band wrapped front and back, slightly outside the paper
 for(const k of[0,Math.PI]){const p2=pr.slice(1,n).map(p=>[p[0]*1.012,p[1]]);b.lathe(p2,14,k-1.02,k+1.02,rect)}
 b.set(cap,{g:.5});b.cyl(0,0,0,r*.66,h*.1,18,r*.68);b.push(0,h*.1,0,0,Math.PI);b.pop();b.cyl(0,h*.9,0,r*.68,h*.1,18,r*.62);b.set(GOLD,{g:.9});b.cyl(0,h*.085,0,r*.695,h*.018,18,r*.695,false);b.cyl(0,h*.9,0,r*.695,h*.018,18,r*.695,false);
 b.set('#15110e',{});b.push(0,.002,0,0,Math.PI);b.disc(0,r*.66,18);b.pop();b.pop()}
export const lanternRect=(s,{w=300,h=420,bg='#c62a1c',fg='#0f0c0b',ol='#f4ead6',font=F.brush}={})=>atlas.add('lan:'+s+bg,w,h,g=>{g.fillStyle=bg;g.fillRect(-2,-2,w+4,h+4);for(let y=0;y<h;y+=h/30){g.fillStyle='rgba(60,0,0,.22)';g.fillRect(0,y,w,2)}text(g,s,w*.1,h*.06,w*.8,h*.88,font,fg,{v:true,stroke:ol,sw:w*.035,weight:'bold'})});
// stone lantern
export function toro(b,x,z,y=0,s=1){b.push(x,y,z,0,0,0,s);b.set('#9b978d',{l:L.conc});b.cyl(0,0,0,.55,.25,6,.48);b.cyl(0,.25,0,.17,1.05,8);b.cyl(0,1.3,0,.2,.16,6,.44);b.box(0,1.46,0,.48,.42,.48);b.cyl(0,1.88,0,.66,.3,6,.14);b.sphere(0,2.3,0,.12,.17);b.set('#ffcf87',{en:1,e:0});b.box(0,1.53,0,.3,.28,.5);b.box(0,1.53,0,.5,.28,.3);b.pop()}
