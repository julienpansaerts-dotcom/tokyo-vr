import * as THREE from 'three';
import {U,mats,makeMaterials,setTime,timeNow,shadow} from './gfx.js';
import {QN,paintPatterns,paintFacades,finishTextures,loadFonts} from './tex.js';
import {nav,reg,near,act,V3,light} from './world.js';
import * as city from './city.js';
import {paintShops,konbini,konbiniShells,donkiPrep,donki,setClerk} from './shops.js';
import {loadStatue,paintAsakusa,paintYatai,asakusa,P} from './asakusa.js';
import {paintSkytree,skytree,S} from './skytree.js';
import {loadPeople,initPeople,tickPeople,still,addWalk,setCrowd} from './people.js';
import {paintMetro,metro,tickMetro,M} from './metro.js';
import {paintTaxi,taxi,hail,tickTaxi,traffic,tickTraffic,T} from './taxi.js';
import {vol,post} from './post.js';
import {Player} from './player.js';
import {initUI,tickUI,menu,say} from './ui.js';
import {listener,level,loopMusic,initAudio} from './audio.js';
const $=q=>document.querySelector(q);const Q=new URLSearchParams(location.search);
const r=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',canvas:$('canvas')});r.setPixelRatio(Math.min(devicePixelRatio,+Q.get('pr')||2));r.setSize(innerWidth,innerHeight);r.xr.enabled=true;r.xr.setReferenceSpaceType('local-floor');r.xr.setFoveation(1);r.xr.setFramebufferScaleFactor(+Q.get('fb')||1);r.info.autoReset=false;r.shadowMap.enabled=false;
const scene=new THREE.Scene();scene.add(city.root);
let pct=0;const step=(n,s)=>{pct=n;$('#bar').style.width=n+'%';$('#st').textContent=s;return tick()};const ch=new MessageChannel();const wait=[];ch.port1.onmessage=()=>wait.shift()?.();const tick=()=>new Promise(ok=>{wait.push(ok);ch.port2.postMessage(0)});
// 0 fluid (flat materials, no light volume)  1 headset  2 ultra
function quality(v){quality.v=v;U.uRel.value=v>0?1:0;vol.steps=[0,12,26][v];post.on=v>1}
const frame=()=>{r.info.reset();const c=reg.player.cam;if(quality.v)vol.update(r,r.xr.isPresenting?r.xr.getCamera():c);post.render(r,scene,c)};
async function boot(){const t0=performance.now();quality(+(Q.get('q')??(/Quest|Android|Mobile/.test(navigator.userAgent)?1:2)));QN.s=quality.v>1?1024:512;makeMaterials();await step(3,'Typographies japonaises…');const LP=loadPeople();await Promise.all([loadFonts(),loadStatue()]);
 await step(8,'Données géographiques d’Asakusa et Oshiage…');await city.load(tick);
 await step(18,'Peinture des enseignes…');U.uNrm.value=await paintPatterns(tick);city.paintSigns();city.paintVend();paintShops();await tick();paintAsakusa();paintYatai();paintSkytree();paintMetro();paintTaxi();[U.uFac.value,U.uFacN.value]=await paintFacades(tick);
 const pl=new Player(r,scene);initUI(scene);
 await step(34,'13 413 bâtiments à l’échelle 1:1…');city.ground();donkiPrep();konbini();setClerk((X,lx,lz,ry,c)=>{const v=X.v(lx,0,lz);still(v.x,v.y,v.z,X.ry+ry,0,3,c)});await city.buildings(tick);konbiniShells();donki();
 await step(55,'Sensō-ji : 5 000 tuiles à la main…');await asakusa(tick);await step(66,'Tokyo Skytree, 634 m…');await skytree(tick);
 await step(76,'Mobilier urbain…');city.furniture();city.paint();city.elevated();metro();taxi();traffic();life();
 await step(84,'Ligne Asakusa, taxis, passants…');await city.flush(tick);await city.skyline();await step(92,'Éclairage nocturne…');city.lightmap();city.glows();const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mats.sky);sky.frustumCulled=false;sky.renderOrder=-10;city.root.add(sky);U.uTex.value=finishTextures();await LP;initPeople();shadow.init();vol.init();setTime(Q.get('t')||'gold');
 places();await step(97,'Compilation des shaders…');pl.warp(...start());reg.player=pl;r.compile(scene,pl.cam);tickAll(.001);frame();await step(100,'Prêt en '+((performance.now()-t0)/1000).toFixed(1)+' s');window.G={mats,r,scene,pl,reg,nav,city,menu,M,S,P,T,setTime,U,shadow,hail,THREE,tickAll,say,still,frame,quality,post};document.body.classList.add('ready');r.setAnimationLoop(loop)}
const face=(a,b)=>Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]));
function start(){const d=menu.dest[0];return[d.x,d.y||0,d.z,d.yaw]}
function places(){const D=menu.dest,add=(n,jp,X,lx,lz,tx,tz,y=0)=>{const a=X.w(lx,lz),b=X.w(tx,tz);D.push({n,jp,x:a[0],z:a[1],y,yaw:face(a,b)})};
 add('Kaminarimon','Kaminarimon',P.kaminari,0,17,0,0);add('Sensō-ji — Hondō','Sensō-ji',P.hondo,0,46,0,0);const k=city.C.by.donki;add('Don Quijote Asakusa','Donki',k.X,-k.W*.2,k.D/2+5,-k.W*.2,0);
 const seven=city.C.konbini.filter(k=>k.b==='seven').sort((a,b)=>Math.hypot(a.x-P.kaminari.x,a.z-P.kaminari.z)-Math.hypot(b.x-P.kaminari.x,b.z-P.kaminari.z))[0];add('7-Eleven (Asakusa)','Seven Eleven',seven.X,seven.door,4,seven.door,0);
 add('Métro Asakusa (A18)','Asakusa eki',M.st[0].X,0,-3.5,0,5);add('Skytree / Solamachi','Sukaitsurī',S.T,54,44,20,0);add('BeerFesta (4F Sky Arena)','Sukai Arīna',S.T,43,-8,66,-32,S.H4);add('Métro Oshiage (A20)','Oshiage eki',M.st[1].X,0,-3.5,0,5);}
// life: crowds and stills
function life(){const K=P.kaminari,H=P.hondo,z=P.hozo.X||P.hozo;const a=K.w(0,12),b=K.w(0,-8),c=(z.w?z.w(0,14):H.w(0,80)),d=(z.w?z.w(0,-10):H.w(0,60)),e=H.w(0,24);addWalk([...a,...b,...c],3,0,3);addWalk([...c,...d,...e],9,0,2);
 for(let i=0;i<14;i++){const an=i*.9,v=P.incense.v(Math.sin(an)*(2+i%3*.5),0,Math.cos(an)*(2+i%3*.5));still(v.x,0,v.z,Math.atan2(P.incense.x-v.x,P.incense.z-v.z),i%4?0:3)}
 for(let i=0;i<8;i++){const v=K.v((i-4)*1.6+.5,0,7.5+(i%3)*1.4);still(v.x,0,v.z,K.ry+Math.PI+(i%2?.2:-.3),i%3?4:0)}
 const F=S.fest.X,T_=S.T;S.tables.forEach(([x,z],i)=>{for(const s of[-1,1])for(let k=0;k<2+(i+(s>0))%2;k++){if(i%5===4&&s>0)continue;const v=T_.v(x-.6+k*.6,S.H4,z+s*.78);still(v.x,v.y,v.z,T_.ry+(s>0?Math.PI:0),2)}});
 for(let i=0;i<12;i++){const v=T_.v(50+(i*7.3)%24,S.H4,-9-(i%3)*1.6);still(v.x,v.y,v.z,T_.ry+i*1.9,i%3===0?1:i%3===1?3:0)}for(let i=0;i<5;i++){const v=T_.v(44+i*8.2,S.H4,-41.6);still(v.x,v.y,v.z,T_.ry+Math.PI+.1*i,0)}for(let i=0;i<4;i++){const v=T_.v(43+i*8,S.H4,-45.7);still(v.x,v.y,v.z,T_.ry,i%2?1:0,3,'#1a3f8a')}
 addWalk([...T_.w(95,14),...T_.w(212,14)],5,0,3,true);addWalk([...T_.w(50,60),...T_.w(54,36)],7,0,1);addWalk([...T_.w(44,-3),...T_.w(88,-3)],2,S.H4,2);
 for(const y of[350,445.3])for(let i=0;i<14;i++){const an=i*.46+.3,rr=y>400?11.6:14.6,v=T_.v(Math.sin(an)*rr,y,Math.cos(an)*rr);if(y<400)still(v.x,v.y,v.z,T_.ry+an,i%3?0:4)}
 const ins=city.C.konbini;reg.inside=p=>{if(p.y>25)return false;if(p.y<1.5)for(const k of near_)if(k.X.in({x:p.x,y:p.y,z:p.z},k.w+1.4,99)){const l=k.X.inv(p.x,p.z);if(l[1]<1.2&&l[1]>-k.d-.4)return true}const d=city.C.by.donki.area;return d&&d.X.in(p,d.w+1,d.d*1+2.4,-1,20)};
 reg.indoor=(x,y,z)=>{const m=S.mallIn;return y<9&&m.X.in({x,y,z},m.w,m.d,-1,9)};reg.escal=p=>{const L=nav.floors.get(Math.floor(p.x/16)*100003+Math.floor(p.z/16));if(L)for(const f of L){if(!f.esc)continue;const dx=p.x-f.x,dz=p.z-f.z,lx=dx*f.c-dz*f.s,lz=dx*f.s+dz*f.c;if(Math.abs(lx)<f.hw&&Math.abs(lz)<f.hd){const h=f.y0+(f.y1-f.y0)*(lz+f.hd)/(2*f.hd);if(Math.abs(h-p.y)<.6)return[f.s*.62*f.esc,f.c*.62*f.esc]}}return null}}
let near_=[],nT=0;menu.go=hail;menu.tele=d=>{const p=reg.player;if(T.state==='ride'||T.state==='arr'){p.seat=0;T.state='gone';T.w=1}p.ride=null;if(p.zone){p.zone.t.ride=false;p.zone=null}p.warp(d.x,d.y||0,d.z,d.yaw);say(d.n,2.5)};menu.opt.q=()=>quality.v;menu.opt.setQ=v=>quality(v);menu.opt.cb=()=>setCrowd(menu.opt.crowd);
let time=0,sl=0;
export function tickAll(dt){const pl=reg.player,p=pl.p;time+=dt;U.uTime.value=time;U.uFrame.value=(U.uFrame.value+1)%64;U.uBeam.value=!quality.v?0:pl.p.y<-3||pl.p.y>300?0:reg.inside(pl.p)?.35:1;if((nT-=dt)<0){nT=.5;near_=city.C.konbini.filter(k=>Math.hypot(k.x-p.x,k.z-p.z)<30)}
 pl.tick(dt);tickMetro(dt);tickTaxi(dt);tickTraffic(dt,p);
 let built=false;for(const n of reg.near){const yr=n.yr||22,d=Math.hypot(n.x-p.x,n.z-p.z),dy=Math.abs(n.y-p.y),i=d<n.r&&dy<yr;if(i&&!n.o&&!built){n.o=n.make();if(n.o)(n.under?scene:city.root).add(n.o);else n.o={visible:true,userData:{}};built=n.r<60}if(n.o){const v=d<n.r*1.2&&dy<yr*1.1;if(n.o.visible!==v)n.o.visible=v;if(v&&n.o.userData.tick)n.o.userData.tick(dt,p)}}
 for(const f of reg.tick)f(dt,p);if(city.root.visible)city.lod(p,p.y>60);tickPeople(dt,p,U.uNight.value);tickUI(dt,pl.proxy());shadow.update(r,city.root,p);
 listener(pl.head,pl.dir,V3(0,1,0));if((sl-=dt)<0){sl=.4;const u=p.y<-3,F=S.fest?.X,fd=F?Math.hypot(F.x-p.x,F.z-p.z):999,hi=p.y>100;level('city',u?.02:hi?0:.16);level('wind',hi?.1:.012);const K=P.kaminari,cr=Math.min(Math.hypot(K.x-p.x,K.z-p.z),Math.hypot(P.incense.x-p.x,P.incense.z-p.z),p.y>10&&p.y<40?fd:999);level('crowd',u?.005:.022*Math.exp(-cr/55)+.002);loopMusic('fest',fd<110&&p.y<60&&p.y>-2,F&&V3(F.x,S.H4+3,F.z))}}
let last=0;function loop(t){const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(window.PAUSE)return;tickAll(dt);frame()}
addEventListener('resize',()=>{if(r.xr.isPresenting)return;r.setSize(innerWidth,innerHeight);const c=reg.player?.cam;if(c){c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}});
async function vr(){initAudio();try{const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','layers','bounded-floor']});document.body.classList.remove('desk');await r.xr.setSession(s);try{if(s.supportedFrameRates?.includes(72))await s.updateTargetFrameRate(72)}catch{}s.addEventListener('end',()=>{document.body.classList.remove('play');const c=reg.player.cam;c.position.set(0,1.65,0);c.rotation.set(0,0,0);c.fov=70;dispatchEvent(new Event('resize'))});document.body.classList.add('play');say('Bienvenue à Tokyo. Stick gauche : marcher · stick droit : tourner / se téléporter · bouton X : téléphone (taxi, destinations).',9)}catch(e){$('#st').textContent='VR indisponible : '+e.message}}
$('#vr').onclick=vr;$('#desk').onclick=()=>{initAudio();document.body.classList.add('play','desk');r.domElement.requestPointerLock?.()?.catch?.(()=>{})};
navigator.xr?.isSessionSupported('immersive-vr').then(v=>{$('#vr').disabled=!v;if(!v)$('#vr').textContent='Casque VR non détecté'})||($('#vr').disabled=true);
boot().catch(e=>{console.error(e);$('#st').textContent='Erreur : '+e.message});
