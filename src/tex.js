// All textures are painted at load time: tileable materials, facades, and sign/product atlases with real Japanese type.
import * as THREE from 'three';
const S=1024;
let sd=1;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});return[c,g]};
export const F={go:'"Dela Gothic One"',sans:'"Noto Sans JP"',brush:'"Yuji Syuku"',pop:'"Potta One"'};
// tileable value noise, 0..1
function noise(n,oct,seed){const o=new Float32Array(n*n);let amp=1,tot=0;for(let k=0,f=4;k<oct;k++,f*=2,amp*=.55){sd=seed+k*977+1;const g=new Float32Array(f*f).map(R);tot+=amp;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0;let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const i1=(i+1)%f,j1=(j+1)%f;o[y*n+x]+=amp*((g[j*f+i]*(1-a)+g[j*f+i1]*a)*(1-b)+(g[j1*f+i]*(1-a)+g[j1*f+i1]*a)*b)}}for(let i=0;i<o.length;i++)o[i]/=tot;return o}
let N1,N2;
const px=(g,f,w=S,h=w)=>{const d=g.getImageData(0,0,w,h),a=d.data;for(let i=0,k=0;k<w*h;k++,i+=4){const r=f(k%w,k/w|0,a[i],a[i+1],a[i+2],k);a[i]=r[0];a[i+1]=r[1];a[i+2]=r[2];a[i+3]=r.length>3?r[3]:255}g.putImageData(d,0,0)};
const speck=(g,n,a,lo,hi,s=2)=>{for(let i=0;i<n;i++){const v=lo+R()*(hi-lo)|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;g.fillRect(R()*S,R()*S,1+R()*s,1+R()*s)}};
const weather=(g,k=.25)=>px(g,(x,y,r,G,b,i)=>{const n=1-k+k*2*(N1[i]*.6+N2[i]*.4);return[r*n,G*n,b*n]});
const PAT=[
 // 0 noise (r low freq, g clouds, b fine)
 g=>{g.fillStyle='#fff';g.fillRect(0,0,S,S);const a=noise(S,7,11),b=noise(S,8,77);px(g,(x,y,r,G,B,i)=>{const e=v=>Math.max(0,Math.min(255,(v-.5)*2.1*128+140));return[e(a[i]),e(b[i]),e((a[i]+b[i])/2)]})},
 // 1 asphalt
 g=>{g.fillStyle='#b4b4b6';g.fillRect(0,0,S,S);speck(g,90000,.5,90,235,2.4);speck(g,20000,.6,60,130,3);g.strokeStyle='rgba(50,50,52,.5)';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();let x=R()*S,y=R()*S;g.moveTo(x,y);for(let k=0;k<22;k++){x+=(R()-.5)*60;y+=R()*36;g.lineTo(x,y)}g.stroke()}weather(g,.16)},
 // 2 pavers 25cm grid w/ interlocking tone
 g=>{for(let j=0;j<16;j++)for(let i=0;i<8;i++){const v=178+R()*46,o=(j%2)*64;g.fillStyle=`rgb(${v},${v-3},${v-8})`;g.fillRect(i*128+o,j*64,126,62);if(o)g.fillRect(i*128+o-S,j*64,126,62)}g.globalCompositeOperation='destination-over';g.fillStyle='#77746f';g.fillRect(0,0,S,S);g.globalCompositeOperation='source-over';speck(g,30000,.25,90,240);weather(g,.14)},
 // 3 ishidatami: large worn granite slabs
 g=>{g.fillStyle='#6d6960';g.fillRect(0,0,S,S);let y=0;for(const h of[170,205,150,190,160,149]){let x=-R()*200;const x0=x;while(x<S+x0+1){let w=150+R()*190;if(x+w>S+x0-80)w=S+x0-x;const v=186+R()*48,t=R()*10;g.fillStyle=`rgb(${v},${v-t*.6},${v-t*1.6})`;for(const o of[0,S]){g.beginPath();g.roundRect(x+3+o,y+3,w-6,h-6,7);g.fill()}x+=w;if(w<1)break}y+=h}speck(g,70000,.3,70,250,2);weather(g,.2)},
 // 4 grass
 g=>{g.fillStyle='#8aa05a';g.fillRect(0,0,S,S);for(let i=0;i<52000;i++){const v=R();g.strokeStyle=`rgba(${90+v*120|0},${120+v*115|0},${50+v*70|0},.55)`;g.beginPath();const x=R()*S,y=R()*S;g.moveTo(x,y);g.lineTo(x+(R()-.5)*9,y-4-R()*11);g.stroke()}weather(g,.12)},
 // 5 gravel
 g=>{g.fillStyle='#8d8678';g.fillRect(0,0,S,S);for(let i=0;i<17000;i++){const v=130+R()*115;g.fillStyle=`rgb(${v},${v-6},${v-16})`;g.beginPath();g.ellipse(R()*S,R()*S,2+R()*5,2+R()*4,R()*3,0,7);g.fill()}weather(g,.18)},
 // 6 water normals
 g=>{const a=noise(S,6,301),b=noise(S,6,733);px(g,(x,y,r,G,B,i)=>[a[i]*255,b[i]*255,128])},
 // 7 nakamise paving: small square setts with a red-grey border rhythm
 g=>{for(let j=0;j<16;j++)for(let i=0;i<16;i++){const v=186+R()*40,rd=(i%8==0)?-38:0;g.fillStyle=`rgb(${v},${v-6+rd*.7},${v-12+rd*.8})`;g.fillRect(i*64+1,j*64+1,62,62)}g.globalCompositeOperation='destination-over';g.fillStyle='#6f6a64';g.fillRect(0,0,S,S);g.globalCompositeOperation='source-over';speck(g,34000,.25,80,240);weather(g,.16)},
 // 8 kawara roof tiles: u across the slope, v along it
 g=>{const n=8,w=S/n;px(g,(x,y,r,G,B,i)=>{const u=(x%w)/w,v=(y%128)/128;let s=u<.36?.45+.55*Math.sin(u/.36*Math.PI):.42+.25*Math.cos((u-.68)/.64*Math.PI);s*=v>.93?.35:.78+.22*(1-v);const k=(150+70*N1[i])*s*1.25;return[k,k,k*1.03]})},
 // 9 wood planks (grain along u)
 g=>{px(g,(x,y,r,G,B,i)=>{const p=y>>7,gr=N1[((y*6)%S)*S+((x>>2)+p*97)%S],k=.72+.4*gr-(y%128<3?.4:0)+(Math.sin(p*12.9)*.07);return[236*k,216*k,190*k]})},
 // 10 vertical ribbed metal / shutter
 g=>{px(g,(x,y,r,G,B,i)=>{const u=(y%48)/48;const k=(.72+.28*Math.sin(u*Math.PI*2))*(.86+.2*N2[i]);return[236*k,238*k,240*k]})},
 // 11 ceramic wall tiles (small)
 g=>{g.fillStyle='#8d8a86';g.fillRect(0,0,S,S);for(let j=0;j<32;j++)for(let i=0;i<16;i++){const v=205+R()*40;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(i*64+1.5,j*32+1.5,61,29)}weather(g,.1)},
 // 12 stained plaster / concrete with formwork
 g=>{g.fillStyle='#dcdad6';g.fillRect(0,0,S,S);g.strokeStyle='rgba(60,60,60,.28)';g.lineWidth=2;for(let i=0;i<4;i++){g.strokeRect(i*256,-4,256,S+8);g.strokeRect(-4,i*256,S+8,256)}for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle='rgba(50,50,50,.5)';for(const a of[64,192])for(const b of[64,192]){g.beginPath();g.arc(i*256+a,j*256+b,5,0,7);g.fill()}}weather(g,.13)},
 // 13 glossy floor tiles (shops)
 g=>{g.fillStyle='#b9b5ad';g.fillRect(0,0,S,S);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=236+R()*14;g.fillStyle=`rgb(${v},${v-1},${v-4})`;g.fillRect(i*256+2,j*256+2,252,252)}speck(g,9000,.18,140,255)},
 // 14 leaves (alpha)
 g=>{g.clearRect(0,0,S,S);for(let i=0;i<620;i++){const a=R()*6.28,r=Math.sqrt(R())*440,x=512+Math.cos(a)*r,y=512+Math.sin(a)*r,v=.62+R()*.5;g.save();g.translate(x,y);g.rotate(R()*6.28);g.fillStyle=`rgb(${205*v|0},${225*v|0},${170*v|0})`;g.beginPath();g.ellipse(0,0,15+R()*13,30+R()*24,0,0,7);g.fill();g.strokeStyle='rgba(60,70,40,.35)';g.beginPath();g.moveTo(0,-28);g.lineTo(0,28);g.stroke();g.restore()}},
 // 15 cloth / tatami weave
 g=>{px(g,(x,y,r,G,B,i)=>{const k=.82+.1*Math.sin(x*.78)*Math.sin(y*.39)+.14*N2[i];return[240*k,240*k,236*k]})},
];
export const L={noise:0,asph:1,paver:2,ishi:3,grass:4,gravel:5,water:6,naka:7,kawara:8,wood:9,rib:10,tile:11,conc:12,floor:13,leaf:14,cloth:15};
const PAGES=13,BASE=16,TOT=BASE+PAGES;
// ---- atlas: shelf-packed pages
export const atlas={pages:[],sh:[],map:{},
 // best-fit shelf packer
 add(key,w,h,draw){if(this.map[key])return this.map[key];w=Math.ceil(w);h=Math.ceil(h);const W=w+4,H=h+4;let s=null;for(const k of this.sh)if(k.h>=H&&k.x+W<=S&&(k.h<=H*1.18||k.h-H<5)&&(!s||k.h<s.h))s=k;
  if(!s){for(let p=0;p<PAGES&&!s;p++){const q=this.pages[p]||(this.pages[p]=Object.assign(cv(S),{y:0}));if(q.y+H<=S){s={p,y:q.y,h:H,x:0};q.y+=H;this.sh.push(s)}}if(!s)for(const k of this.sh)if(k.h>=H&&k.x+W<=S&&(!s||k.h<s.h))s=k;if(!s){console.warn('atlas full',key);return this.map[key]={l:BASE,u0:0,v0:0,u1:.1,v1:.1,a:w/h}}}
  const g=this.pages[s.p][1],x=s.x+2,y=s.y+2;g.save();g.beginPath();g.rect(x-2,y-2,W,H);g.clip();g.translate(x,y);draw(g,w,h);g.restore();s.x+=W;
  return this.map[key]={l:BASE+s.p,u0:(x+1)/S,v0:1-(y+h-1)/S,u1:(x+w-1)/S,v1:1-(y+1)/S,a:w/h}}};
export const sub=(r,a,b,c,d)=>({l:r.l,u0:r.u0+(r.u1-r.u0)*a,v0:r.v0+(r.v1-r.v0)*b,u1:r.u0+(r.u1-r.u0)*c,v1:r.v0+(r.v1-r.v0)*d,a:0});
// text that always fits its box. dir 'v' = vertical writing
export function text(g,s,x,y,w,h,font,col,{v=false,weight='',stroke,sw=0,align='center',lh=1.05}={}){g.save();g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';if(stroke){g.strokeStyle=stroke;g.lineWidth=sw;g.lineJoin='round'}
 if(v){const c=[...s],n=c.length,fs=Math.min(w*.98,h/n/lh*1.0);g.font=`${weight} ${fs}px ${font},sans-serif`;c.forEach((k,i)=>{const cy=y+h/2+(i-(n-1)/2)*(h/n);g.save();g.translate(x+w/2,cy);if('ー-〜（）()'.includes(k))g.rotate(Math.PI/2);if(stroke)g.strokeText(k,0,0);g.fillText(k,0,0);g.restore()})}
 else{const ls=s.split('\n'),n=ls.length;let fs=h/n/lh;g.font=`${weight} ${fs}px ${font},sans-serif`;const mw=Math.max(...ls.map(l=>g.measureText(l).width));if(mw>w){fs*=w/mw;g.font=`${weight} ${fs}px ${font},sans-serif`}ls.forEach((l,i)=>{const cy=y+h/2+(i-(n-1)/2)*fs*lh;const cx=align==='left'?(g.textAlign='left',x):x+w/2;if(stroke)g.strokeText(l,cx,cy);g.fillText(l,cx,cy)})}g.restore()}
// simple sign helper
export const sign=(s,{w=256,h=64,bg='#fff',fg='#111',font=F.go,v=false,bd,stroke,sw,pad=.1,draw}={})=>atlas.add(`s:${s}:${w}:${h}:${bg}:${fg}`,w,h,(g)=>{g.fillStyle=bg;g.fillRect(-2,-2,w+4,h+4);if(bd){g.strokeStyle=bd;g.lineWidth=Math.max(3,h*.05);g.strokeRect(g.lineWidth,g.lineWidth,w-2*g.lineWidth,h-2*g.lineWidth)}draw&&draw(g,w,h);text(g,s,w*pad,h*pad,w*(1-2*pad),h*(1-2*pad),font,fg,{v,stroke,sw})});
// ---- facades: 2x2 bays per layer; alpha = glass
const FS=512;
export const FAC={tileHome:0,balcony:1,office:2,curtain:3,stucco:4,brick:5,concrete:6,metal:7,hotel:8,retail:9,shopA:10,shopB:11,shutter:12,noren:13,door:14,louver:15};
const fac=(wall,win)=>g=>{wall(g);for(let j=0;j<2;j++)for(let i=0;i<2;i++){g.save();g.translate(i*256,j*256);win(g,i,j);g.restore()}};
const hole=(g,x,y,w,h,fr='#9a9da0',t=6,mul=[1])=>{g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x-t-2,y-t-3,w+2*t+4,h+2*t+10);g.fillStyle=fr;g.fillRect(x-t,y-t,w+2*t,h+2*t);const n=mul.length;let c=x;const tot=mul.reduce((a,b)=>a+b);for(const m of mul){const ww=w*m/tot;g.clearRect(c+(c>x?t*.4:0),y,ww-(c>x?t*.4:0)-(n>1?t*.4:0),h);c+=ww}};
const tiles=(a,b,c,d=.12)=>g=>{g.fillStyle=c;g.fillRect(0,0,FS,FS);for(let y=0;y<FS;y+=b)for(let x=0;x<FS;x+=a){const v=1-d+R()*d*2,o=Math.min(255,232*v);g.fillStyle=`rgb(${o},${o},${o})`;g.fillRect(x+.8,y+.8,a-1.6,b-1.6)}};
const plain=(v=226,n=3000)=>g=>{g.fillStyle=`rgb(${v},${v},${v-2})`;g.fillRect(0,0,FS,FS);for(let i=0;i<n;i++){const k=150+R()*100;g.fillStyle=`rgba(${k},${k},${k},.25)`;g.fillRect(R()*FS,R()*FS,2,1+R()*6)}};
const FACS=[
 fac(tiles(16,8,'#a9a6a2'),(g,i,j)=>hole(g,62,66,132,126,'#b9bcbe',6,i?[1,1]:[1,1])),
 fac(tiles(16,8,'#aaa'),(g)=>{g.fillStyle='rgba(20,22,28,.55)';g.fillRect(8,20,240,206);hole(g,34,34,188,186,'#c9cccd',5,[1,1]);g.fillStyle='#dfe1e0';g.fillRect(0,150,256,88);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,234,256,10);g.fillStyle='rgba(70,80,90,.35)';for(let x=6;x<256;x+=16)g.fillRect(x,158,10,68);g.fillStyle='#eef0ef';g.fillRect(0,144,256,8)}),
 fac(plain(222),(g)=>{hole(g,4,62,248,140,'#8a8f94',5,[1,1,1])}),
 fac(g=>{g.fillStyle='#aab1b8';g.fillRect(0,0,FS,FS)},(g)=>{g.clearRect(5,5,120,182);g.clearRect(131,5,120,182);g.fillStyle='rgba(120,134,150,.9)';g.fillRect(5,192,120,58);g.fillRect(131,192,120,58)}),
 fac(plain(232,5000),(g,i)=>{hole(g,i?84:56,78,i?92:140,100,'#6e5a48',6,i?[1]:[1,1]);if(i){g.fillStyle='#d9d9d4';g.fillRect(18,182,54,42);g.fillStyle='#555';g.beginPath();g.arc(38,203,15,0,7);g.fill();g.fillStyle='#999';g.beginPath();g.arc(38,203,12,0,7);g.fill()}}),
 fac(tiles(22,8,'#8f8a84',.24),(g)=>hole(g,70,54,116,146,'#e6e2da',7,[1,1])),
 fac(g=>{plain(206,7000)(g);g.strokeStyle='rgba(60,60,60,.35)';for(let i=0;i<=2;i++){g.strokeRect(i*256-2,-2,4,FS+4);g.strokeRect(-2,i*256-2,FS+4,4)}},(g)=>hole(g,28,58,200,132,'#4b4f54',5,[1,1,1,1])),
 fac(g=>{for(let x=0;x<FS;x+=8){const v=190+30*Math.sin(x*.8);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,8,FS)}},(g,i)=>hole(g,i?70:40,84,i?60:150,84,'#55595d',5,i?[1]:[1,1])),
 fac(tiles(32,16,'#b3afa8',.05),(g)=>{hole(g,76,46,104,168,'#3c3a38',5,[1]);g.fillStyle='rgba(60,50,40,.6)';g.fillRect(196,0,6,256)}),
 fac(g=>{g.fillStyle='#d6d8da';g.fillRect(0,0,FS,FS)},(g)=>{g.clearRect(0,18,256,196);g.fillStyle='#54585c';for(const x of[0,126,252])g.fillRect(x,18,4,196);g.fillStyle='#b8bcc0';g.fillRect(0,214,256,4)}),
 // shopfronts
 g=>{g.fillStyle='#5a524a';g.fillRect(0,0,FS,FS);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*256,y=j*256;g.clearRect(x+6,y+60,244,178);g.fillStyle='#c9c9c6';g.fillRect(x+120,y+60,6,178);g.fillRect(x+6,y+54,244,6);g.fillStyle='#37322d';g.fillRect(x,y+238,256,18)}},
 g=>{g.fillStyle='#e7e3da';g.fillRect(0,0,FS,FS);for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*256,y=j*256;if(i){g.clearRect(x+20,y+72,216,106);g.fillStyle='#8a6b4a';g.fillRect(x+14,y+178,228,60)}else{g.clearRect(x+46,y+50,164,192);g.fillStyle='#999';g.fillRect(x+125,y+50,6,192)}g.fillStyle='#6f5a46';g.fillRect(x,y+242,256,14)}},
 g=>{for(let y=0;y<FS;y+=10){const v=168+(y/10%2)*34;g.fillStyle=`rgb(${v},${v+2},${v+3})`;g.fillRect(0,y,FS,10)}for(let i=0;i<2;i++){g.fillStyle='#8c8f90';g.fillRect(i*256,0,10,FS)}for(let i=0;i<260;i++){g.fillStyle='rgba(110,80,50,.07)';g.fillRect(R()*FS,R()*FS,2,40*R())}},
 g=>{g.fillStyle='#6a4a30';g.fillRect(0,0,FS,FS);for(let x=0;x<FS;x+=9){g.fillStyle=x%18?'#7b5836':'#54391f';g.fillRect(x,0,7,FS)}for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*256,y=j*256;g.clearRect(x+40,y+76,176,164);g.fillStyle='#54391f';for(let k=0;k<12;k++)g.fillRect(x+40+k*15,y+150,4,90);g.fillRect(x+126,y+76,6,164);g.fillStyle='#fff';const c=['#1e3a6b','#8d1f24'][i];for(let k=0;k<4;k++){g.fillStyle=c;g.fillRect(x+42+k*43,y+76,41,62)}g.fillStyle='#eee';g.beginPath();g.arc(x+128,y+106,17,0,7);g.fill()}},
 fac(tiles(16,8,'#a9a6a2'),(g,i)=>{if(i){g.clearRect(50,46,156,200);g.fillStyle='#b8bcc0';g.fillRect(125,46,6,200)}else{g.fillStyle='#4d5358';g.fillRect(30,50,196,206);g.fillStyle='#8a5a38';g.fillRect(70,60,90,196);g.clearRect(176,90,36,120)}}),
 fac(g=>{for(let y=0;y<FS;y+=12){g.fillStyle=(y/12)%2?'#c9ccce':'#7d8286';g.fillRect(0,y,FS,12)}},(g)=>{g.clearRect(20,40,216,170);g.fillStyle='rgba(205,208,210,1)';for(let x=20;x<236;x+=27)g.fillRect(x,40,7,170)}),
];
function arr(n,s,get,aniso){const d=new Uint8Array(s*s*4*n);return{d,put(i,g){const im=g.getImageData(0,0,s,s).data;const o=i*s*s*4,row=s*4;for(let y=0;y<s;y++)d.set(im.subarray((s-1-y)*row,(s-y)*row),o+y*row)},tex(){const t=new THREE.DataArrayTexture(d,s,s,n);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.source.dataReady=false};return t}}}
let A;
export async function paintPatterns(tick){N1=noise(S,6,5);N2=noise(S,8,91);A=arr(TOT,S,0,4);for(let i=0;i<PAT.length;i++){sd=i*733+17;const[,g]=cv(S);PAT[i](g);A.put(i,g);await tick()}}
export function finishTextures(){atlas.pages.forEach((p,i)=>{A.put(BASE+i,p[1]);p[0].width=1});const t=A.tex();A=null;console.log('atlas pages',atlas.pages.length,atlas.pages.map(p=>p.y).join());return t}
export async function paintFacades(tick){const B=arr(16,FS,0,4);for(let i=0;i<16;i++){sd=i*331+7;const[,g]=cv(FS);FACS[i](g);B.put(i,g);if(i%4==3)await tick()}return B.tex()}
export async function loadFonts(){const j=await(await fetch('fonts/fonts.json')).json();await Promise.all(j.map(async f=>{const ff=new FontFace(f.f,`url(fonts/${f.u})`,{unicodeRange:f.r,weight:f.w||'400'});await ff.load();document.fonts.add(ff)}))}
