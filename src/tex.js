// Tileable materials are photo-based layers built by pipeline/6_textures.py; facades and sign/product atlases with real Japanese type.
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
export const L={noise:0,asph:1,paver:2,ishi:3,grass:4,gravel:5,water:6,naka:7,kawara:8,wood:9,rib:10,tile:11,conc:12,floor:13,leaf:14,cloth:15,bark:16};
const PAGES=13,BASE=17,TOT=BASE+PAGES;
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
let A;const img=async u=>createImageBitmap(await(await fetch(u)).blob());export const QN={s:512};
// colour layers 0..16 + normal/roughness layers (grey strips: nx | ny | roughness)
export async function paintPatterns(tick){N1=noise(S,6,5);N2=noise(S,8,91);A=arr(TOT,S,0,8);const n=BASE,s=QN.s,D=new Uint8Array(s*s*4*n);const ims=Array.from({length:n},(_,i)=>Promise.all([img(`tex/c${i}.webp`),img(`tex/n${i}.webp`)]));
 for(let i=0;i<n;i++){const[c,m]=await ims[i];let[,g]=cv(S);if(i){g.drawImage(c,0,0);A.put(i,g)}else{const a=noise(S,7,11),b=noise(S,8,77);g.fillStyle='#fff';g.fillRect(0,0,S,S);px(g,(x,y,r,G,B,k)=>{const e=v=>Math.max(0,Math.min(255,(v-.5)*2.1*128+140));return[e(a[k]),e(b[k]),e((a[k]+b[k])/2)]});A.put(0,g)}
  [,g]=cv(s*3,s);g.drawImage(m,0,0,s*3,s);const d=g.getImageData(0,0,s*3,s).data,o=i*s*s*4;for(let y=0;y<s;y++)for(let x=0;x<s;x++){const k=o+((s-1-y)*s+x)*4,q=y*s*3+x;D[k]=d[q*4];D[k+1]=d[(q+s)*4];D[k+2]=d[(q+2*s)*4];D[k+3]=255}await tick()}
 return dataArr(D,s,n,4)}
function dataArr(D,s,n,an){const t=new THREE.DataArrayTexture(D,s,s,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=an;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null};return t}
export function finishTextures(){atlas.pages.forEach((p,i)=>{A.put(BASE+i,p[1]);p[0].width=1});const t=A.tex();A=null;console.log('atlas pages',atlas.pages.length,atlas.pages.map(p=>p.y).join());return t}
// facades: painted joinery over photographed plaster, concrete and brick, plus a relief layer (recessed glass, joints)
const SKIN=[0,0,12,10,0,0,12,10,0,0,0,0,10,9,0,10];
export async function paintFacades(tick){const B=arr(16,FS,0,8),D=new Uint8Array(FS*FS*4*16);const ph={};for(const k of new Set(SKIN)){const[,g]=cv(FS);g.drawImage(await img(`tex/c${k}.webp`),0,0,FS,FS);const d=g.getImageData(0,0,FS,FS).data;let m=0;for(let i=0;i<d.length;i+=4)m+=d[i+1];m/=d.length/4;ph[k]=Float32Array.from({length:FS*FS},(_,i)=>d[i*4+1]/m)}
 const H=new Float32Array(FS*FS);for(let i=0;i<16;i++){sd=i*331+7;const[,g]=cv(FS);FACS[i](g);const im=g.getImageData(0,0,FS,FS),a=im.data,P=ph[SKIN[i]];for(let k=0;k<H.length;k++){const q=k*4,w=a[q+3]/255;H[k]=w*3+w*a[q+1]/255*2.2+P[k]*.9;const f=1+(P[k]-1)*.75;for(let c=0;c<3;c++)a[q+c]=Math.min(255,a[q+c]*f)}g.putImageData(im,0,0);B.put(i,g);
  const o=i*FS*FS*4;for(let y=0;y<FS;y++)for(let x=0;x<FS;x++){const dx=H[y*FS+(x+1)%FS]-H[y*FS+(x+FS-1)%FS],dy=H[((y+1)%FS)*FS+x]-H[((y+FS-1)%FS)*FS+x],l=.5/Math.sqrt(1+(dx*dx+dy*dy)*.25),k=o+((FS-1-y)*FS+x)*4;D[k]=127.5-dx*l*127.5;D[k+1]=127.5-dy*l*127.5;D[k+3]=255}if(i%2)await tick()}return[B.tex(),dataArr(D,FS,16,4)]}
export async function loadFonts(){const j=await(await fetch('fonts/fonts.json')).json();await Promise.all(j.map(async f=>{const ff=new FontFace(f.f,`url(fonts/${f.u})`,{unicodeRange:f.r,weight:f.w||'400'});await ff.load();document.fonts.add(ff)}))}
