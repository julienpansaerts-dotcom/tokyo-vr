// Passers-by: MakeHuman (CC0) bodies, skinned on the GPU from baked clips, one instanced draw per character and LOD.
import * as THREE from 'three';
import {hash} from './geo.js';
import {U,HG,mk} from './gfx.js';
import {reg} from './world.js';
import {C,root,roadDip,cls} from './city.js';
const V=/*glsl*/`
attribute vec4 aJ,aK,aI0,aI1;attribute vec3 aC0,aC1;uniform sampler2D uAn;varying vec3 vN,vW,vT0,vT1;centroid varying vec2 vUv;varying float vH,vIn;${HG}
// aI0 x,y,z,yaw   aI1 clip row, phase 0..1, scale, indoor
mat4 bone(int j,int r){vec4 a=texelFetch(uAn,ivec2(j*3,r),0),b=texelFetch(uAn,ivec2(j*3+1,r),0),c=texelFetch(uAn,ivec2(j*3+2,r),0);return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}
mat4 pose(int r){return bone(int(aJ.x),r)*aK.x+bone(int(aJ.y),r)*aK.y+bone(int(aJ.z),r)*aK.z+bone(int(aJ.w),r)*aK.w;}
void main(){float f=fract(aI1.y)*32.;int b=int(aI1.x+.5),i=int(f);
#ifdef FAR
 mat4 m=pose(b+i);
#else
 float k=fract(f);mat4 A=pose(b+i),B=pose(b+((i+1)&31));mat4 m=A*(1.-k)+B*k;
#endif
 vec3 p=(m*vec4(position/8192.,1.)).xyz*aI1.z,n=mat3(m)*normal;float c=cos(aI0.w),t=sin(aI0.w);p=vec3(p.x*c+p.z*t,p.y,-p.x*t+p.z*c)+aI0.xyz;n=vec3(n.x*c+n.z*t,n.y,-n.x*t+n.z*c);
 vW=p;vN=n;vUv=uv;vT0=aC0*aC0;vT1=aC1*aC1;vIn=aI1.w;vH=p.y-gy(p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const F=/*glsl*/`
uniform sampler2DArray uPg;uniform float uLy,uCut,uSl;varying vec3 vN,vW,vT0,vT1;centroid varying vec2 vUv;varying float vH,vIn;
void main(){vec4 t=texture(uPg,vec3(vUv,uLy));if(t.a<.4)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=t.rgb;
 bool hair=vUv.x>.625&&vUv.y<.375,skin=vUv.y>.625&&vUv.x<.75,eye=vUv.x>.875&&vUv.y>.375&&vUv.y<.5;
 if(!hair&&vUv.x<.625&&vUv.y<.625){float k=clamp((1.-t.a)*2.5,0.,1.);a=mix(a,a*(vUv.y>uCut&&(vUv.x<uSl||vUv.y<.335)?vT1:vT0)*1.75,k);}
 vec3 V=normalize(cameraPosition-vW);float nl=dot(n,uSunDir),sh=vIn>.5?0.:shadow(vW,n);vec4 lm=lmap(vW.xz);
 vec3 L=hemi(n)*mix(mix(lm.a,1.,clamp(vH*.16,0.,1.)),1.,.2);
 // occlusion between body and ground, and under chin / arms
 L*=mix(.55,1.,smoothstep(0.,.9,vH))*(.8+.2*n.y);
 vec3 sun=uSun*sh;
 if(skin)L+=sun*max(vec3(nl)*.72+vec3(.30,.13,.08),0.);else L+=sun*max(nl,0.);
 vec3 lp=lm.rgb/(1.+lm.rgb*.7);L+=lp*mix(3.,1.9,uNight)*exp(-max(vH,0.)*.24)*(.75-.25*n.y+.2)*step(-3.,vH);
 L=mix(L,vec3(1.,.97,.915)*(.72+.22*n.y+.12*n.z*n.z),vIn);
 vec3 c=a*L;float nv=clamp(dot(n,V),0.,1.);vec3 H=normalize(uSunDir+V);float nh=clamp(dot(n,H),0.,1.);
 if(skin)c+=(sun*pow(nh,22.)*.10+hemi(reflect(-V,n))*.05*pow(1.-nv,3.))*(1.-vIn*.5);
 else if(hair){vec3 T=normalize(cross(n,vec3(n.z,.15,-n.x))+1e-5);float th=dot(T,H);c+=sun*pow(sqrt(max(1.-th*th,0.)),60.)*.16+hemi(n)*.03;}
 else if(eye)c=c*.8+sky(reflect(-V,n))*.018+(hemi(n)*.5+sun)*pow(nh,160.)*1.2;
 else c+=a*(hemi(n)+sun*.25)*pow(1.-nv,4.)*.35;
 c+=sun*pow(1.-nv,3.)*pow(max(dot(-V,uSunDir),0.),2.)*.35*(skin||hair?vec3(1.,.6,.4):vec3(.7));
 c=fogf(c,vW);OUT(c)}`;
// soft contact shadow + long sun shadow on the ground
const SV=`attribute vec4 aI0;varying vec3 vW;varying vec2 q;varying float vS;uniform vec3 uSunDir;void main(){float s=float(gl_InstanceID&1);vec3 p;q=position.xy*2.;vS=s;if(s<.5){p=aI0.xyz+vec3(position.x*.95,.012,-position.y*.95);}else{vec2 d=-normalize(uSunDir.xz);float l=min(1.72*length(uSunDir.xz)/max(uSunDir.y,.05),9.);float t=position.y+.5;p=aI0.xyz+vec3(d.x,0.,d.y)*(t*l)+vec3(-d.y,0.,d.x)*position.x*mix(.5,.72,t)+vec3(0.,.016,0.);}vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(s>.5&&aI0.y<-3.)gl_Position=vec4(2.);}`;
const SF=`varying vec3 vW;varying vec2 q;varying float vS;void main(){float a;if(vS<.5)a=.62*pow(max(0.,1.-length(q)),1.3);else{if(uShOn<.5)discard;float t=q.y*.5+.5,w=mix(.55,.85,smoothstep(.0,.3,t))*(t>.86?.45:1.);float b=mix(.18,.55,t);a=smoothstep(w+b*.5,w-b,abs(q.x))*smoothstep(1.,.93-.1*t,t)*.62*shadow(vW,vec3(0.,1.,0.))*smoothstep(.0,.04,t);}gl_FragColor=vec4(0.,0.,0.,a);}`;
const MAX=[5,22,150],M=[];let SH,ids=[],CL=[];
export async function loadPeople(){const b='people/';const [J,B]=await Promise.all([fetch(b+'people.json').then(r=>r.json()),fetch(b+'people.bin').then(r=>r.arrayBuffer())]);const n=J.length,S=1024,D=new Uint8Array(S*S*4*n);
 await Promise.all(J.map(async(c,i)=>{const im=await createImageBitmap(await(await fetch(b+c.id+'.webp')).blob());const k=new OffscreenCanvas(S,S),g=k.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);D.set(g.getImageData(0,0,S,S).data,i*S*S*4)}));
 const pg=new THREE.DataArrayTexture(D,S,S,n);pg.colorSpace=THREE.SRGBColorSpace;pg.generateMipmaps=true;pg.minFilter=THREE.LinearMipmapLinearFilter;pg.magFilter=THREE.LinearFilter;pg.anisotropy=4;pg.needsUpdate=true;pg.onUpdate=()=>{pg.image.data=null};
 J.forEach((c,i)=>{ids.push(c.id);CL.push(c);const an=new THREE.DataTexture(new Uint16Array(B,c.anim,66*4*c.frames),66,c.frames,THREE.RGBAFormat,THREE.HalfFloatType);an.needsUpdate=true;const at={position:new THREE.BufferAttribute(new Int16Array(B,c.pos,c.n*4),4),normal:new THREE.BufferAttribute(new Int8Array(B,c.nor,c.n*4),4,true),uv:new THREE.BufferAttribute(new Uint16Array(B,c.uv,c.n*2),2,true),aJ:new THREE.BufferAttribute(new Uint8Array(B,c.si,c.n*4),4),aK:new THREE.BufferAttribute(new Uint8Array(B,c.sw,c.n*4),4,true)};
  M.push([0,1,2].map(l=>{const g=new THREE.InstancedBufferGeometry();g.setIndex(new THREE.BufferAttribute(new Uint16Array(B,c.idx[l][0],c.idx[l][1]),1));for(const k in at)g.setAttribute(k,at[k]);const A=(k,z)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX[l]*z),z);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a};const m=new THREE.Mesh(g,mk({v:V,f:F,side:THREE.DoubleSide,defines:l>1?{FAR:1}:{},uniforms:{uAn:{value:an},uPg:{value:pg},uLy:{value:i},uCut:{value:{f_casual:.2625,m_tee:.25}[c.id]||9},uSl:{value:c.id==='f_casual'?.452:9}}}));m.frustumCulled=false;m.a=[A('aI0',4),A('aI1',4),A('aC0',3),A('aC1',3)];m.n=0;g.instanceCount=0;return m}))})}
const stills=[];let act_=[],walk=[];
// old silhouette types -> cast
const CAST=[['f_casual','m_shirt','m_tee','m_old','f_casual','m_tee'],['f_dress','f_office','f_casual','f_dress'],['f_kimono'],['m_suit','m_suit','f_office'],['m_tee','f_casual']];
const TOP={f_kimono:['#3a4f8f','#b5476a','#e3a8b8','#5a7a5a','#7a4a8a','#d8c8a0','#2c5f6e'],m_suit:['#2a2f3a','#3a3f4a','#33363a','#4a4238'],_:['#f2eee6','#e8e2d2','#2b2f36','#3c4f66','#8c3a34','#5c6b52','#c9b27a','#9ab0c0','#d0a8a0','#1f2226']},BOT=['#3b4f70','#2b3444','#26282c','#8a7a62','#5a6068','#b8ad98'];
const col=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
const look=(t,i)=>{const c=CAST[t],id=c[Math.floor(hash(i*3.7+2)*c.length)],T=TOP[id]||TOP._;return{id,c0:col(T[Math.floor(hash(i*1.3)*T.length)]),c1:col(BOT[Math.floor(hash(i*2.1+5)*BOT.length)])}};
export function still(x,y,z,ry,pose=0,type,c){const i=stills.length,t=type??Math.floor(hash(i*3.3)*4);const o={x,y,z,ry,t:c?4:t,ph:hash(i)*30,sc:.95+hash(i*7)*.1,...look(c?4:t,i)};o.clip=pose===1?'cheer':pose===2?'sit':pose===3?'cheer':pose===4?(hash(i*5)<.6?'photo':'phone'):'idle';o.T=(pose===2?7:pose===1?4:pose===3?2.2:6)*(.8+hash(i*9)*.5);if(c){o.c0=col(c);o.in=c!=='#1a3f8a'}stills.push(o);return o}
export function initPeople(){for(const q of M)for(const m of q)root.parent.add(m);const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,1);g.index=p.index;g.setAttribute('position',p.attributes.position);SH=new THREE.InstancedBufferAttribute(new Float32Array(400*4),4,false,2);SH.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aI0',SH);const m=SH.m=new THREE.Mesh(g,mk({v:SV,f:SF,transparent:true,depthWrite:false,po:-1,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=1;root.parent.add(m);
 C.walks=[...(C.walks||[]),...C.paths.map(p=>({p,x:p[0],z:p[1],w:1.4}))]}
export const addWalk=(p,w=3,y=0,n=1,ins=false)=>{for(let i=0;i<n;i++)(C.walks||(C.walks=[])).push({p,w,y,x:p[0],z:p[1],pri:1,ext:1,ins})};
const seg=(p,s)=>{for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz);if(s<=l)return[p[i]+dx*s/l,p[i+1]+dz*s/l,dx/l,dz/l];s-=l}return null};
let T=0,N=70,clock=0;export const setCrowd=n=>N=n;
function spawn(p,w,first){const c=[];for(const k of C.walks){if(k.len===undefined){k.len=0;for(let i=0;i<k.p.length-2;i+=2)k.len+=Math.hypot(k.p[i+2]-k.p[i],k.p[i+3]-k.p[i+1])}let d=1e9;for(let i=0;i<k.p.length;i+=2)d=Math.min(d,Math.hypot(k.p[i]-p.x,k.p[i+1]-p.z));if(k.ext){for(let q=0;q<k.len;q+=10){const s=seg(k.p,q);s&&(d=Math.min(d,Math.hypot(s[0]-p.x,s[1]-p.z)))}}if(d<75&&Math.abs((k.y||0)-p.y)<14){c.push(k);if(k.pri)c.push(k,k,k,k)}}w.k=c.length?c[Math.floor(Math.random()*c.length)]:null;if(!w.k)return;w.in=w.k.ins;
 for(let q=0;q<6;q++){w.s=Math.random()*w.k.len;const s=seg(w.k.p,w.s);if(s&&(first||Math.hypot(s[0]-p.x,s[1]-p.z)>25))break}w.d=Math.random()<.5?1:-1;w.o=(Math.random()-.5)*2*w.k.w;w.v=.95+Math.random()*.45;w.hold=0}
const LOD=15;
export function tickPeople(dt,p,night){if(!M.length)return;clock+=dt;T-=dt;if(T<0){T=.6;act_=stills.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<85&&Math.abs(s.y-p.y)<25&&(s.y<-3)===(p.y<-3));while(walk.length<N){const i=walk.length+Math.floor(Math.random()*500),t=Math.random()<.16?2:Math.floor(Math.random()*4);const w={t,ph:Math.random(),sc:.95+Math.random()*.1,...look(t,i+.37)};walk.push(w);spawn(p,w,true)}if(walk.length>N)walk.length=N}
 for(const q of M)for(const m of q)m.n=0;let ns=0;
 const put=(o,x,y,z,ry,clip,ph)=>{const k=o.k_??(o.k_=ids.indexOf(o.id)),d=(x-p.x)**2+(z-p.z)**2,ins=y<-3||y>300||o.in||reg.indoor?.(x,y,z)?1:0;let l=d<12?0:d<LOD*LOD?1:2;while(l<2&&M[k][l].n>=M[k][l].a[0].count)l++;const m=M[k][l];const i=m.n;if(i>=m.a[0].count)return;m.n++;const a=m.a;a[0].setXYZW(i,x,y,z,ry);a[1].setXYZW(i,CL[k].clips[clip],ph-Math.floor(ph),o.sc,ins);a[2].setXYZ(i,...o.c0);a[3].setXYZ(i,...o.c1);if(ns<400&&clip!=='sit')SH.setXYZW(ns++,x,y,z,ry)};
 for(const s of act_)put(s,s.x,s.y,s.z,s.ry,s.clip,s.ph+clock/s.T);
 if(p.y>-3&&p.y<60)for(const w of walk){if(!w.k){if(Math.random()<.02)spawn(p,w);continue}const q=seg(w.k.p,w.s);if(!q||Math.hypot(q[0]-p.x,q[1]-p.z)>95){spawn(p,w);continue}const x=q[0]-q[3]*w.o,z=q[1]+q[2]*w.o,dp=Math.hypot(x-p.x,z-p.z);const c=CL[w.k_??(w.k_=ids.indexOf(w.id))],st=c.stride*w.sc;let v=w.id==='f_kimono'?w.v*.7:w.v;if(w.hold>0){w.hold-=dt;v=0}else if(Math.random()<dt*.02)w.hold=2+Math.random()*4;if(dp<1.1)v=0;const g=cls(x,z);if(g===9&&!w.k.ext)w.o*=.9;w.s+=w.d*v*dt;if(w.s<0||w.s>w.k.len){w.d*=-1;w.s=Math.max(0,Math.min(w.k.len,w.s))}w.ph+=v?v*dt/st:dt/5;const tr=Math.atan2(q[2]*w.d,q[3]*w.d);w.r=w.r===undefined?tr:w.r;const dr=((tr-w.r+9.4248)%6.2832)-3.1416;w.r+=dr*Math.min(1,dt*5);put(w,x,(w.k.y||0)+(w.k.y?0:roadDip(x,z)),z,w.r,v?'walk':w.hold>0?'phone':'idle',w.ph)}
 for(const q of M)for(const m of q){m.geometry.instanceCount=m.n;m.visible=m.n>0;if(m.n)for(const a of m.a){a.clearUpdateRanges();a.addUpdateRange(0,m.n*a.itemSize);a.needsUpdate=true}}SH.m.geometry.instanceCount=ns*2;SH.m.visible=ns>0;SH.needsUpdate=true}
