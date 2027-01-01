// Visitable shops: 70 konbini at their surveyed address, and the Asakusa Don Quijote.
import * as THREE from 'three';
import {Batch,rnd,pick,hash} from './geo.js';
import {mats} from './gfx.js';
import {L,FAC,sign,sub,F,atlas,text} from './tex.js';
import {nav,Loc,light,glow,reg,near,act,V3} from './world.js';
import {C,tile,openWall,obb,root,cls} from './city.js';
import {sfx} from './audio.js';
import {say} from './ui.js';
// ---- product strips, 512x64, drawn item by item
const ST={};const P_=['#d7263d','#f46036','#2e294e','#1b998b','#c5d86d','#ffd166','#118ab2','#ef476f','#06d6a0','#f7f7ff','#8d5524','#3d348b','#fb8500','#5f0f40'];
const strip=(k,bg,n,f)=>{ST[k]=atlas.add('st:'+k,508,62,(g,w,h)=>{g.fillStyle=bg;g.fillRect(-2,-2,w+4,h+4);const q=w/n;for(let i=0;i<n;i++){g.save();g.translate(i*q,0);f(g,i,q,h);g.restore()}const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'rgba(0,0,0,.35)');s.addColorStop(.25,'rgba(0,0,0,0)');g.fillStyle=s;g.fillRect(0,0,w,h)})};
const rr=(g,x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const T=(g,s,x,y,w,h,c,f=F.go,o)=>text(g,s,x,y,w,h,f,c,o);
export function paintShops(){
 const pk=i=>P_[(i*5+3)%P_.length];
 strip('onigiri','#eceae4',12,(g,i,w,h)=>{g.fillStyle='#f8f8f4';g.beginPath();g.moveTo(w/2,8);g.lineTo(w-2,h-4);g.lineTo(2,h-4);g.fill();g.fillStyle='#1d2a22';g.beginPath();g.moveTo(w/2,26);g.lineTo(w-8,h-4);g.lineTo(8,h-4);g.fill();rr(g,w/2-12,32,24,16,2,pk(i>>1));T(g,['鮭','梅','昆布','明太','ツナ','高菜'][(i>>1)%6],w/2-11,33,22,14,'#fff')});
 strip('bento','#d8d4cc',5,(g,i,w,h)=>{rr(g,3,12,w-6,h-15,5,'#1a1a1a');rr(g,7,16,w*.45,h-23,3,'#fbfaf3');g.fillStyle='#b3262e';g.beginPath();g.arc(7+w*.22,16+(h-23)/2,5,0,7);g.fill();rr(g,w*.55,16,w*.38,(h-25)/2,3,['#c97b2d','#8a3a1c','#d9a441','#b5522a','#7c4a21'][i]);rr(g,w*.55,18+(h-25)/2,w*.18,(h-27)/2,2,'#5d8a3a');rr(g,w*.75,18+(h-25)/2,w*.18,(h-27)/2,2,'#e9c22c');rr(g,w*.3,40,w*.42,12,1,'#fffbe0');T(g,'¥'+(498+i*40),w*.31,41,w*.4,10,'#b00')});
 strip('drink','#dfe9ee',16,(g,i,w,h)=>{const c=pk(i>>1);rr(g,w/2-4,2,8,8,2,['#fff','#1565c0','#2e7d32'][i%3]);rr(g,4,8,w-8,h-8,6,i%4==2?'#7a4a1e':i%4==1?'#8fbf4a':'rgba(200,225,235,1)');rr(g,4,22,w-8,24,0,c);T(g,['茶','水','珈琲','麦茶','炭酸','乳','桃','柚'][(i>>1)%8],6,25,w-12,18,'#fff');g.fillStyle='rgba(255,255,255,.55)';g.fillRect(7,10,3,h-14)});
 strip('can','#d4dde2',18,(g,i,w,h)=>{const c=['#c9a227','#e8eaea','#1a4f9c','#b91c1c','#14532d','#111'][(i>>1)%6];rr(g,3,8,w-6,h-9,4,c);g.fillStyle='#c8ccce';g.fillRect(5,6,w-10,4);T(g,['生','辛','麦','極','酎','黒'][(i>>1)%6],5,22,w-10,24,(i>>1)%6==1?'#222':'#fff');g.fillStyle='rgba(255,255,255,.4)';g.fillRect(6,10,3,h-14)});
 strip('snack','#c9c3b8',9,(g,i,w,h)=>{const c=pk(i);g.fillStyle=c;g.beginPath();g.moveTo(4,6);g.lineTo(w-4,6);g.lineTo(w-2,h);g.lineTo(2,h);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(4,6,w-8,5);T(g,['ポテチ','えび','チョコ','カール','せんべい','グミ','あられ','ナッツ','飴'][i],5,14,w-10,22,'#fff',F.go,{stroke:'#222',sw:3});g.fillStyle='#f4c542';g.beginPath();g.ellipse(w/2,h-13,w*.28,9,0,0,7);g.fill()});
 strip('cup','#cfc9be',10,(g,i,w,h)=>{const c=['#d7263d','#f4f1e6','#1f6f43','#e8871e','#26408b'][i%5];g.fillStyle=c;g.beginPath();g.moveTo(3,10);g.lineTo(w-3,10);g.lineTo(w-8,h);g.lineTo(8,h);g.fill();g.fillStyle='#f6f6f0';g.fillRect(2,6,w-4,6);T(g,['醤油','塩','味噌','豚骨','カレー'][i%5],9,20,w-18,22,i%5==1?'#b00':'#fff')});
 strip('mag','#3a3a3c',11,(g,i,w,h)=>{rr(g,1,2,w-2,h-2,1,pk(i*3+1));rr(g,4,20,w-8,h-26,1,pk(i*2+5));T(g,['旅','食','車','猫','東京','鉄道','温泉','文春','歩く','囲碁','漫画'][i],3,4,w-6,15,'#fff',F.go,{stroke:'#111',sw:2});g.fillStyle='#f1c9a5';g.beginPath();g.arc(w/2,h-22,8,0,7);g.fill()});
 strip('bread','#e6dcc8',8,(g,i,w,h)=>{rr(g,3,12,w-6,h-14,6,'rgba(255,255,255,.55)');g.fillStyle=['#c98a3c','#b5713a','#d8a657','#8f5a2a'][i%4];g.beginPath();g.ellipse(w/2,h-20,w*.38,15,0,0,7);g.fill();rr(g,w*.2,14,w*.6,13,2,pk(i));T(g,['メロン','あん','カレー','コロネ','食パン','蒸し','サンド','抹茶'][i],w*.2,15,w*.6,11,'#fff')});
 strip('cosme','#f4e4ea',16,(g,i,w,h)=>{const c=['#f8bbd0','#fff','#ce93d8','#80deea','#ffcc80','#212121'][i%6];rr(g,6,i%3*6+10,w-12,h,3,c);rr(g,9,i%3*6+3,w-18,10,2,['#d4af37','#333','#fff'][i%3]);T(g,['美白','肌','水','艶','雪','潤'][i%6],7,32,w-14,14,i%6==5?'#fff':'#a02050')});
 strip('toy','#ffe14d',8,(g,i,w,h)=>{rr(g,2,4,w-4,h-4,2,pk(i+2));g.fillStyle=pk(i*3);g.beginPath();g.arc(w/2,h*.55,14,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(w/2-5,h*.5,4,0,7);g.arc(w/2+5,h*.5,4,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(w/2-4,h*.5,2,0,7);g.arc(w/2+5,h*.5,2,0,7);g.fill();T(g,['忍者','怪獣','猫','鬼','寿司','侍','狸','福'][i],4,5,w-8,13,'#fff',F.go,{stroke:'#111',sw:3})});
 strip('elec','#22262b',8,(g,i,w,h)=>{rr(g,3,5,w-6,h-6,2,i%2?'#f2f4f5':'#14181c');rr(g,w*.2,20,w*.6,24,4,pk(i));g.fillStyle='#8fd3ff';g.fillRect(w*.3,26,w*.4,10);T(g,'¥'+(1980+i*700),5,h-16,w-10,13,i%2?'#c00':'#ffe000')});
 strip('sake','#3b2a20',13,(g,i,w,h)=>{rr(g,w/2-5,0,10,18,2,'#223');rr(g,5,14,w-10,h,5,['#1f4d33','#5a2f16','#23324f','#d8e6ea'][i%4]);rr(g,7,26,w-14,26,1,'#f5efdf');T(g,['獺','鶴','龍','梅','月','雪','花'][i%7],8,28,w-16,22,'#111',F.brush)});
 strip('kit','#e9e2d2',7,(g,i,w,h)=>{rr(g,3,6,w-6,h-7,3,['#b3202a','#2f7d4f','#e9a7bd','#5b3a8c','#c9912b','#1c6ea4','#8a5a2b'][i]);T(g,['苺','抹茶','桜','紅芋','ほうじ茶','酒','餅'][i],8,12,w-16,26,'#fff',F.brush);T(g,'限定',w*.3,42,w*.4,13,'#ffe77a')});
 strip('sou','#7c1f1c',9,(g,i,w,h)=>{const c=i%3;if(c==0){g.fillStyle='#f6f1e4';g.beginPath();g.ellipse(w/2,h/2+4,17,21,0,0,7);g.fill();g.fillStyle='#c22';g.beginPath();g.moveTo(w/2-16,18);g.lineTo(w/2-8,4);g.lineTo(w/2-2,16);g.moveTo(w/2+16,18);g.lineTo(w/2+8,4);g.lineTo(w/2+2,16);g.fill();g.fillStyle='#111';g.fillRect(w/2-10,30,7,3);g.fillRect(w/2+3,30,7,3);g.fillStyle='#c22';g.beginPath();g.arc(w/2,46,3,0,7);g.fill()}else if(c==1){g.fillStyle=pk(i);g.beginPath();g.moveTo(w/2,h-6);g.arc(w/2,h-6,44,-2.6,-.54);g.fill();g.fillStyle='#fff';T(g,'祭',w/2-11,14,22,22,'#fff',F.brush)}else{g.fillStyle='#d22';g.beginPath();g.arc(w/2,h/2+6,20,0,7);g.fill();g.fillStyle='#fbe3c8';g.beginPath();g.arc(w/2,h/2+3,12,0,7);g.fill();g.fillStyle='#111';g.fillRect(w/2-9,h/2-4,7,3);g.fillRect(w/2+2,h/2-4,7,3);g.beginPath();g.arc(w/2-5,h/2+4,3,0,7);g.fill()}});
 strip('sweet','#f3ead6',8,(g,i,w,h)=>{rr(g,2,h-14,w-4,12,2,'#7a4a2a');for(let k=0;k<3;k++){g.fillStyle=['#c68642','#8d5524','#f4c2c2','#b7c96b'][i%4];g.beginPath();g.ellipse(w*.22+k*w*.28,h-22-(k%2)*6,9,8,0,0,7);g.fill()}rr(g,w*.15,4,w*.7,18,2,'#fff');T(g,['人形焼','雷おこし','どら焼','きび団子','揚饅頭','煎餅','芋羊羹','大福'][i],w*.17,5,w*.66,16,'#8b1a1a',F.brush)});
 // posters, POP
 const pop=(k,s,a,b,c)=>atlas.add('pop:'+k,124,84,(g,w,h)=>{g.fillStyle=a;g.fillRect(-2,-2,w+4,h+4);g.strokeStyle=b;g.lineWidth=5;g.strokeRect(3,3,w-6,h-6);T(g,s,8,8,w-16,h-16,b,F.pop,{stroke:c,sw:7})});
 pop(0,'激安\n¥98','#ffe600','#e60012','#fff');pop(1,'驚安!!','#e60012','#ffe600','#111');pop(2,'免税\nTAX FREE','#fff','#e60012','#ffe600');pop(3,'大人気\nNo.1','#111','#ffe600','#e60012');pop(4,'新商品','#ff5fa2','#fff','#a0004a');pop(5,'今だけ\n半額','#00a0e9','#fff','#003a70');
 atlas.add('donki',508,120,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#1c1c1c');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(-2,-2,w+4,h+4);g.strokeStyle='#ffe600';g.lineWidth=6;g.strokeRect(4,4,w-8,h-8);T(g,'ドン・キホーテ',16,14,w-32,h-28,'#ffe600',F.pop,{stroke:'#e60012',sw:10})});
 atlas.add('donkiv',96,500,(g,w,h)=>{g.fillStyle='#e60012';g.fillRect(-2,-2,w+4,h+4);g.strokeStyle='#ffe600';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);T(g,'激安の殿堂',8,12,w-16,h-24,'#ffe600',F.pop,{v:true,stroke:'#111',sw:8})});
 // fascia of each chain: colours and lettering only
 const fa={seven:g=>{rr(g,-2,-2,512,90,0,'#fff');[['#f58220',8],['#ee1c23',22],['#008837',36]].forEach(([c,y])=>{g.fillStyle=c;g.fillRect(-2,y,512,10)});rr(g,150,-2,200,90,0,'#fff');T(g,'セブン-イレブン',158,16,184,52,'#008837');},
  family:g=>{rr(g,-2,-2,512,30,0,'#00a040');rr(g,-2,28,512,30,0,'#fff');rr(g,-2,58,512,30,0,'#0068b7');rr(g,140,8,228,68,4,'#fff');T(g,'ファミリーマート',148,20,212,44,'#0068b7')},
  lawson:g=>{rr(g,-2,-2,512,90,0,'#0068b7');rr(g,-2,66,512,8,0,'#fff');T(g,'ローソン',160,10,188,50,'#fff')},
  mini:g=>{rr(g,-2,-2,512,90,0,'#fff');rr(g,-2,-2,512,20,0,'#0055a5');rr(g,-2,66,512,20,0,'#ffd400');T(g,'ミニストップ',150,20,210,44,'#0055a5')},
  daily:g=>{rr(g,-2,-2,512,90,0,'#e60012');rr(g,-2,64,512,14,0,'#ffd400');T(g,'デイリーヤマザキ',110,10,290,48,'#fff')}};
 for(const k in fa)atlas.add('fas:'+k,508,84,fa[k]);
 atlas.add('coffee',60,120,(g,w,h)=>{rr(g,-2,-2,70,130,0,'#26221f');rr(g,8,10,44,34,3,'#3aa0ff');T(g,'珈琲',10,14,40,26,'#fff');rr(g,16,62,28,40,3,'#0c0b0a')});
 atlas.add('reg',90,70,(g,w,h)=>{rr(g,-2,-2,95,75,0,'#111');rr(g,5,5,80,60,2,'#0a5');T(g,'¥ 138',10,12,70,28,'#fff');T(g,'交通系IC・タッチ',8,44,74,16,'#dff')});
 atlas.add('hot',124,60,(g,w,h)=>{rr(g,-2,-2,130,66,0,'#ffcf7a');for(let i=0;i<12;i++){g.fillStyle=['#b5651d','#c68642','#8d4a16'][i%3];g.beginPath();g.ellipse(12+(i%6)*20,20+(i/6|0)*26,8,9,0,0,7);g.fill()}});
}
export const BR={seven:{c:'#e8641b',n:'7-Eleven'},family:{c:'#00a0a0',n:'FamilyMart'},lawson:{c:'#1a6fc0',n:'Lawson'},mini:{c:'#ffcf00',n:'Ministop'},daily:{c:'#e60012',n:'Daily Yamazaki'}};
// one shelf row: a real box with the product strip on its face, and a price rail
export function shelf(b,x,y,z,ry,w,d,h,k,o={}){b.push(x,y,z,ry);const r=ST[k],n=Math.max(1,Math.round(w/1.15)),q=w/n;b.set('#f2f1ee',{e:o.e||0});for(let i=0;i<n;i++){const a=((i*3+(o.seed||0))%4)*.12;b.quad([-w/2+i*q,.02,d/2-.03],[-w/2+(i+1)*q,.02,d/2-.03],[-w/2+(i+1)*q,h*.8,d/2-.03],[-w/2+i*q,h*.8,d/2-.03],sub(r,a,0,Math.min(1,a+.62),1))}b.set('#b9b2a6',{});b.quad([-w/2,h*.8,d/2-.03],[w/2,h*.8,d/2-.03],[w/2,h*.8,-d/2],[-w/2,h*.8,-d/2]);b.set(o.rail||'#f7f7f4',{});b.box(0,-.03,0,w,.035,d);b.quad([-w/2,-.045,d/2+.012],[w/2,-.045,d/2+.012],[w/2,.022,d/2+.012],[-w/2,.022,d/2+.012]);b.set('#d11',{});for(let i=0;i<n*2;i++)b.quad([-w/2+(i+.3)*q/2,-.035,d/2+.014],[-w/2+(i+.65)*q/2,-.035,d/2+.014],[-w/2+(i+.65)*q/2,.012,d/2+.014],[-w/2+(i+.3)*q/2,.012,d/2+.014]);b.pop()}
// free-standing gondola, both sides, 5 levels
export function gondola(b,x,z,ry,w,ks,h=1.45,lv=5,o={}){b.push(x,0,z,ry);b.set('#d9d7d2',{});b.box(0,0,0,w,.14,.86);b.box(0,.14,0,w,h-.1,.05);b.box(-w/2,.0,0,.03,h+.04,.8);b.box(w/2,0,0,.03,h+.04,.8);for(const s of[0,Math.PI])for(let i=0;i<lv;i++)shelf(b,Math.sin(s)*.2*1,.17+i*(h-.12)/lv,Math.cos(s)*.21,s,w-.06,.38,(h-.12)/lv,ks[(i+(s?2:0))%ks.length],{seed:i*3+(s?5:0),...o});for(const s of[-1,1])for(let i=0;i<lv;i++)shelf(b,s*(w/2+.1),.17+i*(h-.12)/lv,0,s*Math.PI/2,.8,.2,(h-.12)/lv,ks[(i*2+1+(s>0?1:0))%ks.length],{seed:i*5+s+2,...o});b.pop()}
export function wallShelf(b,x,z,ry,w,ks,h=1.9,lv=5,o={}){b.push(x,0,z,ry);b.set(o.col||'#e4e2dd',{});b.box(0,0,-.22,w,h+.1,.04);b.box(0,0,0,w,.14,.44);for(let i=0;i<lv;i++)shelf(b,0,.17+i*(h-.12)/lv,0,0,w-.04,.42,(h-.12)/lv,ks[i%ks.length],{seed:i*3+1,...o});b.pop()}
function shell(k,X){const m=tile(k.x,k.z).b,l=X;l.b(m);const w=k.w,d=k.d,h=3;m.set('#f3f1ec',{i:1,g:.3,l:L.floor,s:.5});m.quad([-w/2,.03,0],[w/2,.03,0],[w/2,.03,-d],[-w/2,.03,-d]);m.set('#f6f4f0',{i:1});m.quad([-w/2,h,-d],[w/2,h,-d],[w/2,h,0],[-w/2,h,0]);m.quad([-w/2,0,-d],[w/2,0,-d],[w/2,h,-d],[-w/2,h,-d]);m.quad([w/2,0,-d],[w/2,0,0],[w/2,h,0],[w/2,h,-d]);m.quad([-w/2,0,0],[-w/2,0,-d],[-w/2,h,-d],[-w/2,h,0]);m.set('#ffffff',{e:.42,i:1});for(let i=0;i<Math.floor(w/2.2);i++)for(let j=0;j<Math.floor(d/2.4);j++){const a=-w/2+(i+.5)*w/Math.floor(w/2.2),c=-(j+.5)*d/Math.floor(d/2.4);m.quad([a-.5,h-.015,c-.12],[a+.5,h-.015,c-.12],[a+.5,h-.015,c+.12],[a-.5,h-.015,c+.12])}m.ind=0;
 // fascia, mullions
 m.set('#ffffff',{en:.95,g:.15});const r=atlas.map['fas:'+k.b],hh=.84,rw=Math.min(w,hh*r.a);m.push(0,2.62,.1);m.quad([-rw/2,0,.12],[rw/2,0,.12],[rw/2,hh,.12],[-rw/2,hh,.12],r);const e=sub(r,.01,0,.04,1);for(const s of[-1,1])if(w>rw+.1)m.quad([s<0?-w/2:rw/2,0,.12],[s<0?-rw/2:w/2,0,.12],[s<0?-rw/2:w/2,hh,.12],[s<0?-w/2:rw/2,hh,.12],e);m.set('#c9c9c6',{});m.box(0,0,0,w,hh,.24,null,'f');m.pop();
 m.set('#aeb2b4',{g:.4});for(const a of[-w/2+.04,w/2-.04,k.door-.95,k.door+.95])m.box(a,0,.02,.07,2.62,.09);m.box(0,2.5,.02,w,.1,.09);m.pop()}
const HOT={};
export function konbini(){for(const k of C.konbini){const ry=Math.atan2(k.nx,k.nz),X=new Loc(k.x,0,k.z,ry);k.X=X;k.door=k.w>7?-k.w*.16:0;openWall(k.bi,k.x,k.z,k.w);}}
export function konbiniShells(){for(const k of C.konbini){const X=k.X,w=k.w,d=k.d;shell(k,X);const a=X.w(0,1.6);for(let i=-1;i<=1;i++){const[x,z]=X.w(i*w*.3,1.5);light(x,z,'#eef6ff',7.5,.62)}
  // collision: walls of the interior, door gap 1.7 m; the original wall is removed
  X.wall(-w/2,0,k.door-.85,0);X.wall(k.door+.85,0,w/2,0);X.wall(-w/2,0,-w/2,-d);X.wall(w/2,0,w/2,-d);X.wall(-w/2,-d,w/2,-d);X.floor(0,-d/2,w,d,.03);
  k.area={X,w,d};near(k.x,0,k.z,34,()=>inside(k))}}
function inside(k){const g=new THREE.Group(),b=new Batch(),X=k.X,w=k.w,d=k.d,L_=-w/2,R_=w/2;g.position.set(X.x,0,X.z);g.rotation.y=X.ry;b.ind=255;const br=BR[k.b];
 const S=(c,o={})=>b.set(c,{i:1,...o});rnd.seed(k.bi+5);
 // stripe of the chain under the ceiling
 S(br.c,{});b.box(0,2.42,-d+.03,w-.02,.22,.03);b.box(L_+.03,2.42,-d/2,.03,.22,d-.1);b.box(R_-.03,2.42,-d/2,.03,.22,d-.1);
 // drinks fridge on the back wall
 const fw=Math.min(w-1.6,8);S('#2a2e31');b.box(L_+.3+fw/2,0,-d+.32,fw+.1,2.3,.6,null,'f');for(let i=0;i<5;i++)shelf(b,L_+.3+fw/2,.2+i*.4,-d+.42,0,fw,.4,.4,['can','drink','drink','drink','can'][i],{seed:i,e:.05});S('#d8dde0',{e:.5});b.box(L_+.3+fw/2,2.2,-d+.62,fw+.1,.16,.06);S('#9aa0a3',{g:.6});for(let i=0;i<=Math.round(fw/.8);i++)b.box(L_+.3+i*fw/Math.round(fw/.8),.1,-d+.68,.05,2.1,.04);
 // chilled onigiri / bento wall (left)
 const cl=Math.min(d-2.6,5.5);b.push(L_+.32,0,-d+.9+cl/2,Math.PI/2);S('#e8e8e4');b.box(0,0,-.02,cl,.4,.6);b.box(0,2.1,0,cl,.25,.62);for(let i=0;i<4;i++)shelf(b,0,.44+i*.4,-.02-i*.03,0,cl,.5-i*.05,.4,['bento','bento','onigiri','onigiri'][i],{seed:i*2,e:.06});b.pop();
 // magazine rack along the window
 const mx0=k.door+1.15,mw=R_-mx0-.3;if(mw>1.3){b.push(mx0+mw/2,0,-.34,Math.PI);S('#4a4d50');b.box(0,0,0,mw,.5,.4);for(let i=0;i<3;i++){S('#fff');shelf(b,0,.52+i*.34,-.06*i,0,mw,.3,.42,'mag',{seed:i*2})}b.pop()}
 // gondolas
 const gx0=L_+1.75,gx1=R_-(w>7?2.3:1.2),gl=gx1-gx0;const rows=Math.max(1,Math.min(3,Math.floor((d-3.1)/1.95)));if(gl>1)for(let i=0;i<rows;i++){const z=-2.05-i*1.95;if(z<-d+1.6)break;gondola(b,(gx0+gx1)/2,z,0,gl,[['snack','cup','snack','bread','snack'],['bread','sweet','bread','cup','snack'],['cosme','mag','toy','cosme','kit']][i]);X.rect((gx0+gx1)/2,z,gl,.84,0,1.5)}
 // counter, register, coffee, hot snacks
 if(w>5.2){const cz=-d*.5,cw=Math.min(d-3.2,4.4);b.push(R_-1.15,0,cz,-Math.PI/2);S('#f1eee8');b.box(0,0,0,cw,.92,.6);S(br.c);b.box(0,.62,.31,cw,.1,.01);S('#d9d4ca',{g:.4});b.box(0,.92,0,cw+.06,.04,.68);S('#2b2d2f');b.box(-cw*.2,.96,-.05,.42,.34,.3);S('#fff',{e:.5});b.quad([-cw*.2-.2,.98,.11],[-cw*.2+.2,.98,.11],[-cw*.2+.2,1.28,.11],[-cw*.2-.2,1.28,.11],atlas.map.reg);S('#8c9194',{g:.5});b.box(cw*.22,.96,0,.95,.05,.5);S('#fff',{e:.3});b.box(cw*.22,1.01,-.06,.9,.44,.36,{f:atlas.map.hot,b:atlas.map.hot});S('#26221f');b.box(cw*.44,.96,0,.3,.62,.42,{f:atlas.map.coffee});S('#e8e4dc');b.box(0,0,-1.05,cw,2.2,.3);for(let i=0;i<4;i++)shelf(b,0,.9+i*.33,-.86,0,cw,.16,.33,i%2?'can':'mag',{seed:i});b.pop();X.rect(R_-1.15,cz,.66,cw,0,1.4);
  clerk(X,R_-.72,cz+cw*.2,-Math.PI/2,br.c);const[px,pz]=X.w(R_-1.45,cz+cw*.2);k.pay=act(V3(px,1.1,pz),'Payer par Suica',()=>{const n=reg.held?.();sfx('suica',V3(px,1.1,pz));say(n?`« Arigatō gozaimashita ! » ${n.label} payé par Suica.`:'« Irasshaimase ! » Prenez un article dans les rayons (gâchette latérale).')},.55)}
 // ceiling POP
 for(let i=0;i<3;i++){S('#fff',{e:.12});b.sign(gx0+i*gl/2.2+.3,2.25,-2.0-(i%2)*1.6,0,.5,.34,atlas.map['pop:'+[4,0,3][i]],true,.01)}
 X.rect(L_+.3+fw/2,-d+.32,fw,.65,0,2);X.rect(L_+.32,-d+.9+cl/2,.64,cl,0,2);
 const m=b.mesh(mats.m);g.add(m);
 // sliding glass doors + chime
 const gb=new Batch();gb.set('#dfeef2',{g:1});const pane=(x0,x1)=>{gb.quad([x0,.05,.02],[x1,.05,.02],[x1,2.5,.02],[x0,2.5,.02])};pane(L_,k.door-.95);pane(k.door+.95,R_);const gm=gb.mesh(mats.glass);gm.renderOrder=3;g.add(gm);
 const dr=[-1,1].map(s=>{const q=new Batch();q.set('#dfeef2',{g:1});q.quad([-.46,.04,0],[.46,.04,0],[.46,2.5,0],[-.46,2.5,0]);const f=new Batch();f.set('#b9bdc0',{g:.5});for(const a of[-.45,.45])f.box(a,.04,0,.045,2.45,.04);f.box(0,.04,0,.9,.08,.04);f.set(br.c,{en:.3});f.box(0,1.1,.021,.86,.07,.004);const o=new THREE.Group(),a=q.mesh(mats.glass);a.renderOrder=4;o.add(a,f.mesh(mats.m));o.position.set(k.door+s*.46,0,.06);g.add(o);return o});
 let t=0,was=false;const dp=X.v(k.door,1,0);g.userData.tick=(dt,p)=>{const open=Math.hypot(p.x-dp.x,p.z-dp.z)<2.3&&p.y<2;if(open&&!was)sfx('chime_'+k.b,dp);was=open;t+=((open?1:0)-t)*Math.min(1,dt*6);dr[0].position.x=k.door-.46-t*.86;dr[1].position.x=k.door+.46+t*.86};
 // things you can take
 const gz=X.v(L_+.5,1.3,-d+.9+cl/2);for(let i=0;i<3;i++)reg.grab.push(item('onigiri',X.v(L_+.62,1.28,-d+1.2+i*.5),X.ry,g));reg.grab.push(item('can',X.v(L_+1+.6,1.05,-d+.95),X.ry,g),item('tea',X.v(L_+2,1.05,-d+.95),X.ry,g));
 return g}
export let clerk=()=>{};export const setClerk=f=>clerk=f;
// small grabbable objects
const IT={onigiri:['Onigiri saumon',b=>{b.set('#1d2a22',{i:.6});b.push(0,0,0);for(const s of[1,-1]){const a=[-.045,0,s*.014],c=[.045,0,s*.014],t=[0,.082,s*.014];const n=[0,0,s];const i=b.v(...a,...n),j=b.v(...c,...n),k=b.v(...t,...n);s>0?b.tri(i,j,k):b.tri(j,i,k)}b.set('#f6f6f2',{i:.6});b.quad([.045,0,.014],[.045,0,-.014],[0,.082,-.014],[0,.082,.014]);b.quad([-.045,0,-.014],[-.045,0,.014],[0,.082,.014],[0,.082,-.014]);b.pop()}],
 can:['Bière Asakusa',b=>{b.set('#c9a227',{i:.6,g:.7});b.cyl(0,0,0,.033,.115,14);b.set('#fff',{i:.6});b.lathe([[.0335,.03],[.0335,.085]],12,-1,1,sub(ST.can,.0,.1,.05,.9))}],
 tea:['Thé vert glacé',b=>{b.set('#9cc04f',{i:.6,g:.5});b.cyl(0,0,0,.03,.16,12,.03);b.cyl(0,.16,0,.03,.03,10,.012);b.set('#fff',{i:.6});b.cyl(0,.19,0,.014,.018,10)}],
 mug:['Chope de bière',b=>{b.set('#e8a71c',{i:.35,g:.9,e:.12});b.cyl(0,.01,0,.042,.13,16,.046);b.set('#fffdf4',{i:.5,e:.1});b.cyl(0,.14,0,.047,.025,16,.05);b.sphere(.015,.166,0,.026,.014,.026,8,5);b.sphere(-.018,.166,.014,.026,.014,.026,8,5);b.set('#dfe9ec',{g:1,i:.4});b.beam([.045,.035,0],[.082,.045,0],.014);b.beam([.082,.045,0],[.082,.115,0],.014);b.beam([.082,.115,0],[.045,.125,0],.014)}],
 kitk:['Chocolat matcha',b=>{b.set('#2f7d4f',{i:.7});b.box(0,0,0,.09,.13,.025);b.set('#fff',{i:.7});b.quad([-.045,0,.013],[.045,0,.013],[.045,.13,.013],[-.045,.13,.013],sub(ST.kit,.143,0,.286,1))}],
 sausage:['Brochette bœuf BBQ',b=>{b.set('#c9a06a',{i:.3});b.cyl(0,-.06,0,.003,.25,5);b.set('#7a3c1c',{i:.3,g:.4});for(let i=0;i<4;i++)b.sphere(0,.02+i*.042,0,.019,.021,.017,7,5)}],
 omikuji:['Omikuji',b=>{b.set('#f4eee0',{i:.3});b.box(0,0,0,.06,.2,.002)}],
 map:['Plan',b=>{b.set('#fff',{});b.box(0,0,0,.2,.14,.002)}]};
const gc={};
export function item(kind,pos,ry,parent){const[lab,f]=IT[kind];if(!gc[kind]){const b=new Batch();f(b);gc[kind]=b.geometry()}const m=new THREE.Mesh(gc[kind],mats.m);m.userData={kind,label:lab};root.parent.add(m);m.position.copy(pos);m.rotation.y=ry;const it={m,kind,label:lab,home:pos.clone(),ry,parent,held:null,v:V3(0,0,0),free:false};it.update=()=>{m.visible=it.held||it.free||!parent||parent.visible};return it}
// ------------------------------------------------------------------------------- Don Quijote
export function donkiPrep(){const b=C.by.donki,o=obb(b.p);// face the street: choose the OBB side with most road in front
 let best=-1,ry=o.ry,w=o.w,d=o.d;for(let i=0;i<4;i++){const a=o.ry+i*Math.PI/2,W=i%2?o.d:o.w,D=i%2?o.w:o.d;let s=0;for(let u=-W/2+2;u<W/2;u+=2)for(let q=1;q<12;q+=1){const x=o.x+Math.cos(a)*u+Math.sin(a)*(D/2+q),z=o.z-Math.sin(a)*u+Math.cos(a)*(D/2+q);const c=cls(x,z);s+=c===9?-1:c===1||c===2?1:.3}s/=W;if(s>best){best=s;ry=a;w=W;d=D}}
 b.X=new Loc(o.x+Math.sin(ry)*d/2,0,o.z+Math.cos(ry)*d/2,ry);b.W=w-2.4;b.D=d-3;const[x,z]=b.X.w(0,0);b.ow=Math.min(9,w-4);openWall(b.i,x,z,b.ow)}
export function donki(){const b=C.by.donki,X=b.X,W=b.W,D=b.D,m=tile(b.cx,b.cz).b,H=3.6;X.b(m);const ow=b.ow;
 // facade dress-up
 m.set('#fff',{en:1,g:.2});const r=atlas.map.donki;const sw=Math.min(W,17),sh=sw/r.a;m.push(0,4.3,.55);m.box(0,0,0,sw,sh,.5,{f:r},'b');m.pop();for(const s of[-1,1]){m.push(s*(W/2-.6),8.6,1.1,Math.PI/2);const v=atlas.map.donkiv;m.box(0,0,0,2.2,2.2/v.a,.5,{f:v,b:v});m.pop()}
 for(let i=0;i<60;i++){m.set(['#ffe600','#ff4020','#ffffff'][i%3],{e:.6,en:0});m.sphere(-sw/2+i*sw/59,4.2,1.0,.09,.09,.09,5,4)}
 m.set('#ffe600',{en:.6});m.box(0,3.52,.3,W,.5,.6);for(let i=0;i<Math.floor(W/2.2);i++){m.set('#fff',{en:1});m.sign(-W/2+1.1+i*2.2,3.45,.62,0,1.5,1,atlas.map['pop:'+i%6])}
 for(let i=-3;i<=3;i++){const[x,z]=X.w(i*W/7,2.5);light(x,z,i%2?'#ffe060':'#ff9a50',10,.9)}
 // two full floors with escalators
 for(let f=0;f<2;f++){const y=.03+f*(H+.5);m.set('#f0eee8',{i:1,l:L.floor,g:.35});const hole=f?[[-W/2,-D,W/2-6.4,0],[W/2-6.4,-D,W/2,-D+2.6],[W/2-6.4,-3,W/2,0],[W/2-1.2,-D+2.6,W/2,-3]]:[[-W/2,-D,W/2,0]];for(const[a,c,e,g]of hole)m.quad([a,y,g],[e,y,g],[e,y,c],[a,y,c]);
  m.set('#3c3a3a',{i:1});const cy=y+H;if(f)m.quad([-W/2,cy,-D],[W/2,cy,-D],[W/2,cy,0],[-W/2,cy,0]);else for(const[a,c,e,g]of[[-W/2,-D,W/2-6.4,0],[W/2-6.4,-D,W/2,-D+2.6],[W/2-6.4,-3,W/2,0],[W/2-1.2,-D+2.6,W/2,-3]])m.quad([a,cy,c],[e,cy,c],[e,cy,g],[a,cy,g]);
  m.set('#e9d23a',{i:1});m.quad([-W/2,y,-D],[W/2,y,-D],[W/2,cy+.5,-D],[-W/2,cy+.5,-D]);m.quad([W/2,y,-D],[W/2,y,0],[W/2,cy+.5,0],[W/2,cy+.5,-D]);m.quad([-W/2,y,0],[-W/2,y,-D],[-W/2,cy+.5,-D],[-W/2,cy+.5,0]);if(f)m.quad([W/2,y,-.02],[-W/2,y,-.02],[-W/2,cy,-.02],[W/2,cy,-.02]);else{m.quad([W/2,y,-.02],[ow/2,y,-.02],[ow/2,cy+.4,-.02],[W/2,cy+.4,-.02]);m.quad([-ow/2,y,-.02],[-W/2,y,-.02],[-W/2,cy+.4,-.02],[-ow/2,cy+.4,-.02])}
  m.set('#fff',{e:.5,i:1});for(let i=0;i<7;i++)for(let j=0;j<5;j++)if(!(i>4&&j>0&&j<4&&!f))m.box(-W/2+(i+.5)*W/7,cy-.05,-(j+.5)*D/5,1.3,.05,.16);
  X.wall(-W/2,-D,W/2,-D,y,y+3);X.wall(-W/2,0,-W/2,-D,y,y+3);X.wall(W/2,0,W/2,-D,y,y+3);if(f)X.wall(-W/2,0,W/2,0,y,y+3);else{X.wall(-W/2,0,-ow/2,0,y,y+3);X.wall(ow/2,0,W/2,0,y,y+3)}}
 // floors & escalators (two lanes side by side in the well)
 const y2=.03+H+.5;X.floor(0,-D/2,W,D,.03);X.floor(-3.2,-D/2,W-6.4,D,y2);X.floor(W/2-3.2,-D+1.3,6.4,2.6,y2);X.floor(W/2-3.2,-1.5,6.4,3,y2);X.floor(W/2-.6,-D/2,1.2,D,y2);
 const ez0=-D+2.6,ez1=-3,el=ez1-ez0;[0,1].forEach(i=>{const x=W/2-5.3+i*2.1;X.floor(x,(ez0+ez1)/2,1.5,el,y2,.03,{esc:i?1:-1});esc(m,x,ez0,ez1,y2,.03);X.wall(x-.8,ez0,x-.8,ez1,0,y2+1);X.wall(x+.8,ez0,x+.8,ez1,0,y2+1)});X.wall(W/2-6.4,ez0,W/2-6.4,ez1,y2-.3,y2+1);m.set('#ffe600',{i:1});m.box(W/2-6.4,y2,(ez0+ez1)/2,.06,1.05,el);
 m.pop();const[nx,nz]=X.w(0,-D/2);near(nx,0,nz,46,()=>donkiIn(X,W,D,y2,H));b.area={X,w:W,d:D}}
export function esc(m,x,z0,z1,yt,yb){// z0 top, z1 bottom
 const n=Math.round((yt-yb)/.2),dz=(z1-z0)/n,dy=(yt-yb)/n;m.set('#8f9497',{i:.8,l:L.rib,s:2});for(let i=0;i<n;i++){const z=z1-(i+.5)*dz,y=yb+i*dy;m.quad([x-.5,y,z+dz/2],[x+.5,y,z+dz/2],[x+.5,y+dy,z+dz/2],[x-.5,y+dy,z+dz/2]);m.quad([x-.5,y+dy,z+dz/2],[x+.5,y+dy,z+dz/2],[x+.5,y+dy,z-dz/2],[x-.5,y+dy,z-dz/2])}
 m.set('#d9dde0',{i:.8,g:.6});for(const s of[-.62,.62]){m.beam([x+s,yb+.35,z1+.3],[x+s,yt+.35,z0-.3],.16,.9);m.set('#17181a',{i:.5,g:.4});m.beam([x+s,yb+.95,z1+.3],[x+s,yt+.95,z0-.3],.09,.07);m.set('#d9dde0',{i:.8,g:.6})}m.set('#ffe600',{i:1});m.box(x,yb+.005,z1+.25,1.1,.012,.12);m.set('#6e7376',{i:.6});m.quad([x-.7,yt-.5,z0],[x-.7,yb-.0,z1],[x+.7,yb-.0,z1],[x+.7,yt-.5,z0])}
function donkiIn(X,W,D,y2,H){const g=new THREE.Group(),b=new Batch();g.position.set(X.x,0,X.z);g.rotation.y=X.ry;b.set('#fff',{i:1});rnd.seed(42);
 const sets=[[['snack','kit','sweet','snack','cup'],['kit','kit','sweet','bread','snack'],['cup','snack','can','drink','snack'],['sake','can','sake','sake','can'],['drink','drink','can','drink','snack']],[['cosme','cosme','cosme','toy','cosme'],['toy','toy','sou','toy','toy'],['elec','elec','elec','toy','elec'],['cosme','cosme','cosme','cosme','cosme'],['sou','toy','kit','sou','toy']]];
 for(let f=0;f<2;f++){const y=.03+f*(H+.5);b.push(0,y,0);const x1=W/2-7.2,nr=Math.floor((x1+W/2-1.2)/2.0);
  for(let i=0;i<nr;i++){const x=-W/2+1.9+i*2.0;const gap=1.9,z0=-3.2,z1=-D+2.0,mid=(z0+z1)/2,len=(z0-z1-gap)/2;for(const s of[1,-1]){const z=mid+s*(gap/2+len/2);gondola(b,x,z,Math.PI/2,len,sets[f][i%5],2.05,6,{rail:'#ffe600'});X.rect(x,z,.86,len,y,y+2.2);
    for(let q=0;q<Math.floor(len/1.5);q++){b.set('#fff',{i:1,e:.18});b.push(x,2.15+rnd()*.5,z-len/2+.8+q*1.5,Math.PI/2+(rnd()-.5)*.35,0,(rnd()-.5)*.16);b.sign(0,0,0,0,.62,.42,atlas.map['pop:'+Math.floor(rnd()*6)],true,.012);b.pop()}
    // pyramid stacks at the ends
    b.set('#fff',{i:1});const ez=z+s*(len/2+.45);b.push(x,0,ez,rnd()*.3);for(let r=0;r<4;r++)for(let c=0;c<4-r;c++){const k=['kit','snack','cup','toy','elec'][(i+f)%5];b.box((c-(3-r)/2)*.27,r*.24,0,.26,.235,.3,{f:sub(atlas.map['st:'+k],.02+c*.11,0,.12+c*.11,1),b:sub(atlas.map['st:'+k],.02,0,.12,1),l:sub(atlas.map['st:'+k],.2,0,.3,1),r:sub(atlas.map['st:'+k],.3,0,.4,1),t:sub(atlas.map['st:'+k],.4,.5,.45,.6)})}b.pop()}}
  wallShelf(b,-3.4,-D+.3,0,W-7.5,sets[f][f?2:3],2.5,7,{rail:'#ffe600'});wallShelf(b,-W/2+.3,-D/2,Math.PI/2,D-5,sets[f][1],2.5,7,{rail:'#ffe600'});X.rect(-3.4,-D+.3,W-7.5,.6,y,y+2.4);X.rect(-W/2+.3,-D/2,.6,D-5,y,y+2.4);
  // registers near the front
  for(let i=0;i<2;i++){const x=W/2-5+i*2.6;b.set('#ffe600',{i:1});b.box(x,0,-1.3,1.7,.95,.7);b.set('#e60012',{i:1});b.box(x,.6,-.94,1.7,.14,.01);b.set('#fff',{i:1,e:.4});b.push(x,.95,-1.3,Math.PI);b.box(0,0,0,.45,.35,.2,{f:atlas.map.reg,b:atlas.map.reg});b.pop();X.rect(x,-1.3,1.7,.7,y,y+1.3);clerk(X.sub(0,y,0),x,-.6,Math.PI,'#e60012')}
  // lanterns & streamers
  for(let i=0;i<14;i++){b.set(['#e60012','#ffe600'][i%2],{i:1,e:.25});b.sphere(-W/2+2+rnd()*(W-9),3.1,-2.4-rnd()*(D-5),.17,.22,.17,8,6)}b.pop()}
 // mascot: a house penguin with a festival coat (original design)
 b.push(-b0(W)+1.6,0.03,-1.5,.5);b.set('#1d3f8c',{i:1});b.sphere(0,.75,0,.55,.75,.5,14,10);b.sphere(0,1.55,0,.44,.42,.42,14,10);b.set('#fff',{i:1});b.sphere(0,.7,.13,.42,.58,.42,12,8);b.sphere(-.15,1.6,.33,.14,.17,.1,8,6);b.sphere(.15,1.6,.33,.14,.17,.1,8,6);b.set('#111',{i:1});b.sphere(-.12,1.6,.42,.055,.07,.03,6,5);b.sphere(.12,1.6,.42,.055,.07,.03,6,5);b.set('#ffb000',{i:1});b.sphere(0,1.43,.44,.16,.07,.14,8,5);b.sphere(-.22,.05,.2,.2,.07,.28,8,5);b.sphere(.22,.05,.2,.2,.07,.28,8,5);b.set('#e60012',{i:1});b.lathe([[.58,.5],[.57,.95],[.44,1.2]],16);b.cyl(0,1.9,0,.36,.12,12,.3);b.pop();
 const m=b.mesh(mats.m);g.add(m);for(let i=0;i<4;i++)reg.grab.push(item('kitk',X.v(-W/2+2.2+i*2,1.15,-2.75),X.ry,g));
 let on=false;g.userData.tick=(dt,p)=>{const i=X.in(p,W,D*2);if(i!==on){on=i;sfx(i?'donki_on':'donki_off')}};return g}
const b0=W=>W/2-.6;
