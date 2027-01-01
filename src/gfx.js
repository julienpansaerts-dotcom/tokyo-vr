// Shared lighting model + materials. One uber material, one facade material, one ground material.
import * as THREE from 'three';
export const U={ // shared uniforms
 uTex:{value:null},uFac:{value:null},uLM:{value:null},uExt:{value:new THREE.Vector4(-600,-600,1200,1200)},
 uSunDir:{value:new THREE.Vector3(.4,.6,.5)},uSun:{value:new THREE.Color()},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGnd:{value:new THREE.Color()},uSunH:{value:new THREE.Color()},
 uFog:{value:1/4200},uNight:{value:0},uExp:{value:1},uTime:{value:0},uWet:{value:0},uShM:{value:new THREE.Matrix4()},uSh:{value:null},uShOn:{value:1},uLit:{value:.2},uDeck:{value:new THREE.Vector4(0,0,0,0)},uHaze:{value:.001},uBeam:{value:1},uVol:{value:null},uVO:{value:new THREE.Vector3()},uVR:{value:new THREE.Matrix3()},uHDR:{value:0},uNrm:{value:null},uFacN:{value:null},uRel:{value:1},uFrame:{value:0}};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform sampler2DArray uTex;uniform sampler2D uLM;uniform vec4 uExt;uniform vec3 uSunDir,uSun,uZen,uHor,uGnd,uSunH;uniform float uFog,uNight,uExp,uTime,uWet,uShOn,uLit;uniform sampler2DShadow uSh;uniform mat4 uShM;uniform sampler2DArray uNrm;uniform sampler2D uVol;uniform vec3 uVO;uniform mat3 uVR;uniform float uHaze,uBeam,uHDR,uRel,uFrame;
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,pow(h,.42));float s=max(dot(d,uSunDir),0.);return c+uSunH*(pow(s,6.)*.35+pow(s,90.)*1.2);}
vec3 hemi(vec3 n){return mix(uGnd,mix(uHor,uZen,.55),n.y*.5+.5);}
float shadow(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 p=uShM*vec4(w+n*.09,1.);p.xyz=p.xyz*.5+.5;if(any(lessThan(p.xy,vec2(.01)))||any(greaterThan(p.xy,vec2(.99)))||p.z>1.)return 1.;return texture(uSh,vec3(p.xy,p.z-.0007));}
vec3 nz(vec3 p){return sqrt(max(texture(uTex,p).rgb,0.));}
vec4 lmap(vec2 p){return textureLod(uLM,(p-uExt.xy)/uExt.zw,0.);}
// light scattered towards the eye by the haze, read from the froxel volume (see post.js): sun shafts and lamp halos
#define VT 1.5
vec4 vslice(vec2 u,float k){k=clamp(k,0.,15.);return textureLod(uVol,(vec2(mod(k,8.),floor(k/8.))+u)/vec2(8.,2.),0.);}
vec3 beam(vec3 w,float l){if(uBeam<=0.)return vec3(0.);vec3 D=w-uVO,q=uVR*D;float z=max(-q.z,.05);vec2 u=clamp(q.xy/(z*VT)*.5+.5,0.,1.)*(127./128.)+.5/128.;float f=sqrt(min(z,85.)/85.)*16.-1.,k=floor(f);vec4 a=f<0.?vslice(u,0.)*(f+1.)*(f+1.):mix(vslice(u,k),vslice(u,k+1.),f-k);
 float mu=dot(D/max(length(D),.001),uSunDir),G=.72,ph=.055*(1.-G*G)/pow(1.+G*G-2.*G*mu,1.5)+.014;return (uSun*ph*a.r*.0125+a.gba*.0052*uNight)*uBeam;}
vec3 fogf(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);d/=l;float t=l*d.y/26.,hf=uHaze*exp(-max(cameraPosition.y,0.)/26.)*(abs(t)>.01?(1.-exp(-clamp(t,-8.,40.)))/t:1.)*l;
 float T=exp(-l*uFog*(1.-.35*clamp(d.y,0.,1.))-min(hf,1.6));vec3 h=uHor*.96+uSunH*pow(max(dot(d,uSunDir),0.),6.)*.34;return mix(h,c,T)+beam(w,l);}
// relief: perturb n with a tangent-space xy read from a normal layer, tangent frame from screen derivatives
vec3 bump(vec3 n,vec3 p,vec2 u,vec2 m){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(u),t=dFdy(u);vec3 c=cross(b,n),d=cross(n,a),T=c*s.x+d*t.x,B=c*s.y+d*t.y;float k=max(dot(T,T),dot(B,B));return k<1e-20?n:normalize(n+(T*m.x-B*m.y)*inversesqrt(k));}
vec3 env(vec3 R,float ro){vec3 s=mix(uGnd*.8+uHor*.05,mix(sky(R),hemi(R),smoothstep(.15,.75,ro)),smoothstep(-.12,.06,R.y));return s;}
vec3 spec(vec3 n,vec3 V,float ro,float sh,float occ){float nv=clamp(dot(n,V),.02,1.);vec3 H=normalize(V+uSunDir);float a2=ro*ro*ro*ro,nh=clamp(dot(n,H),0.,1.),q=nh*nh*(a2-1.)+1.,F=.04+.96*pow(1.-clamp(dot(V,H),0.,1.),5.);
 float Fe=.04+(max(1.-ro,.04)-.04)*pow(1.-nv,5.);return uSun*sh*min(a2/(q*q),60.)*F*.25*max(dot(n,uSunDir),0.)/(mix(nv,1.,ro)*.8+.2)+env(reflect(-V,n),ro)*Fe*occ;}
// filmic curve with a soft toe, then split-toning: cool shadows, warm lights
vec3 tone(vec3 x){x*=uExp;const mat3 A=mat3(.842479,.0423282,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142),B=mat3(1.19687,-.0528969,-.0529716,-.0980209,1.1519,-.0980434,-.0990297,-.0989612,1.15107);
 x=A*x;x=clamp((log2(max(x,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=x*x,x4=x2*x2;x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;
 float y=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.34));y=dot(x,vec3(.2126,.7152,.0722));x=y+(x-y)*1.32;x+=mix(vec3(-.006,.0,.014),vec3(.012,.003,-.012),smoothstep(.08,.6,y))*(1.-y);
 x=B*x;return pow(clamp(x,0.,1.),vec3(2.2));}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
#define OUTA(c,a) gl_FragColor=uHDR>.5?vec4(clamp(c,0.,200.),a):linearToOutputTexel(vec4(tone(c),a));
#define OUT(c) OUTA(c,1.)
`;
export const HG=`uniform vec4 uDeck;float gy(vec3 w){return w.y>uDeck.w-.6&&distance(w.xz,uDeck.xy)<uDeck.z?uDeck.w:0.;}`;
export const mk=(o)=>new THREE.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},vertexShader:o.v,fragmentShader:COMMON+o.f,defines:o.defines||{},side:o.side||THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite!==false,blending:o.blending||THREE.NormalBlending,polygonOffset:!!o.po,polygonOffsetFactor:o.po||0,polygonOffsetUnits:o.po||0,toneMapped:false});
// ---- uber material --------------------------------------------------------------------------
const V_M=/*glsl*/`
attribute vec4 aCol,aMat;varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
uniform float uTime;
${HG}
void main(){vec3 p=position,n=normal.xyz;vec3 col=aCol.rgb;
 mat4 mm=modelMatrix;
#ifdef USE_INSTANCING
 mm=modelMatrix*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 col*=instanceColor;
#endif
 vec4 w=mm*vec4(p,1.);
#ifdef SWAY
 w.xz+=vec2(sin(uTime*.9+w.x*.35+w.y*.5),cos(uTime*.7+w.z*.4))*.035*max(0.,p.y-2.);
#endif
 vW=w.xyz;vN=mat3(mm)*n;vC=col;vC=vC*vC*(vC*.305306+.682171)+vC*.012523;vC*=mix(.45,1.,aCol.a);vUv=uv;vM=vec4(aMat.x/255.,aMat.y,aMat.z/255.,0.);
 vL=aMat.w;vH=w.y-gy(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const F_M=/*glsl*/`
varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
void main(){vec3 n=normalize(vN);vec4 t=texture(uTex,vec3(vUv,vL));
if(vL<.5)t=vec4(vec3(.86+.16*t.g),1.);
#ifdef ALPHA
 vec2 tq=fwidth(vUv)*1024.;t.a*=1.+max(0.,log2(max(tq.x,tq.y)))*.22;if(t.a<.42)discard;
#endif
#ifdef TWOSIDE
 if(!gl_FrontFacing)n=-n;
#endif
 vec3 alb=vC*t.rgb;
 vec3 V=normalize(cameraPosition-vW);float ro=.62;
 if(vL<16.5){vec3 N=texture(uNrm,vec3(vUv,vL)).rgb;ro=N.b;if(uRel>.5)n=bump(n,vW,vUv,(N.rg*2.-1.)*(vL<.5?.8:1.1));}
 vec3 L=hemi(n);
 vec4 lm=lmap(vW.xz);float hh=max(vH,0.);
 L*=mix(mix(lm.a,1.,clamp(hh*.16,0.,1.)),1.,.15);
 float nl=dot(n,uSunDir);
#ifdef FOLIAGE
 nl=nl*.5+.5;
#endif
 float sh=(nl>0.&&vM.x<.5)?shadow(vW,n):0.;
 L+=uSun*max(nl,0.)*sh;
 lm.rgb=lm.rgb/(1.+lm.rgb*.7);L+=lm.rgb*mix(3.,1.9,uNight)*exp(-hh*.24)*(.75-.25*n.y+.35*abs(n.x+n.z)*.5)*step(-3.,vH);
 // interiors: soft ceiling light, independent from the sun
 vec3 In=vec3(1.,.97,.915)*(.80+.14*n.y+.10*n.x*n.x+.05*n.z)*mix(.72,1.,clamp(.35+fract(vH/50.+.5)*0.+abs(n.y),0.,1.));
 L=mix(L,In,vM.x);
 vec3 c=alb*L;
 float g=vM.z;ro=mix(ro,.16,g*.8);
#ifndef FOLIAGE
 if(g<=.001)c+=spec(n,V,ro,sh,lm.a*.9)*(1.-vM.x*.85);
#else
 c+=uSun*sh*alb*pow(max(dot(-V,uSunDir),0.),4.)*.9+spec(n,V,.6,sh,.12)*.5;
#endif
 if(g>0.){vec3 R=reflect(-V,n);float f=(.04+.96*pow(1.-clamp(dot(n,V),0.,1.),5.))*g;vec3 e=mix(sky(R)*lm.a,vec3(.8,.78,.74)*(.5+.5*smoothstep(.3,.95,abs(R.y))),vM.x);c=mix(c,e,clamp(f+g*.06,0.,1.));c+=uSun*sh*pow(max(dot(R,uSunDir),0.),80.)*g*1.6;}
 float em=vM.y;if(em>127.5)c+=vC*t.rgb*(em-128.)/127.*mix(.55,2.4,max(uNight,vM.x*.15));else if(em>.5)c+=vC*t.rgb*em/127.*uNight*2.6;

#ifdef TOWER
 {float h=vW.y;vec3 P1=vec3(.42,.16,1.),P2=vec3(.16,.42,1.25),G=vec3(1.25,.78,.3);vec3 k=mix(P1,P2,smoothstep(40.,330.,h));k=mix(k,G,smoothstep(.93,1.,sin(h*.055+1.))*.6);float up=.55+.45*max(0.,-n.y);float band=.75+.25*sin(h*.42);c+=alb*k*uNight*uNight*up*band*mix(1.5,.95,smoothstep(0.,340.,h))*(h>336.&&h<358.?1.5:1.);}
#endif
 c=fogf(c,vW);OUT(c)}`;
const defM=(d,o={})=>mk({v:V_M,f:F_M,defines:d,...o});
export const mats={};
export function makeMaterials(){
 mats.m=defM({});mats.m2=defM({TWOSIDE:1},{side:THREE.DoubleSide});mats.leaf=defM({ALPHA:1,TWOSIDE:1,FOLIAGE:1,SWAY:1},{side:THREE.DoubleSide});mats.cut=defM({ALPHA:1,TWOSIDE:1},{side:THREE.DoubleSide});mats.decal=defM({},{po:-2});mats.tower=defM({TOWER:1});
 // ---- glass (thin, transparent)
 mats.glass=mk({transparent:true,depthWrite:false,side:THREE.DoubleSide,v:V_M,f:`varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
 void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;vec3 R=reflect(-V,n);float f=.05+.75*pow(1.-clamp(dot(n,V),0.,1.),4.);vec3 c=mix(vC*.25,sky(R)*.9,.75);c+=uSun*pow(max(dot(R,uSunDir),0.),200.)*3.;OUTA(c,clamp(f+.07,0.,.85))}`});
 // ---- facades with interior mapping
 mats.fac=mk({v:/*glsl*/`attribute vec4 aCol;attribute vec4 aB;attribute vec2 aS;varying vec3 vN,vW,vC;varying vec2 vUv,vS;flat varying vec4 vB;varying float vH;${HG}
 void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal.xyz;vC=aCol.rgb*aCol.rgb;vUv=uv;vS=aS;vB=aB;vH=w.y-gy(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:/*glsl*/`uniform sampler2DArray uFac,uFacN;varying vec3 vN,vW,vC;varying vec2 vUv,vS;flat varying vec4 vB;varying float vH; // vB: seed, layer, kind(0 home 1 office 2 shop), -
 void main(){vec3 n=normalize(vN);vec3 D=vW-cameraPosition;float dist=length(D);vec3 V=-D/dist;vec4 t=texture(uFac,vec3(vUv*.5,vB.y));t.a=1.-t.a;t.rgb/=max(1.-t.a,.05);
 vec3 nF=n;if(uRel>.5&&dist<130.){vec2 k=(texture(uFacN,vec3(vUv*.5,vB.y)).rg*2.-1.)*(1.-t.a)*smoothstep(130.,60.,dist);n=bump(n,vW,vUv,k);}
 float ndv=clamp(dot(n,V),0.,1.);vec4 lm=lmap(vW.xz);float hh=max(vH,0.);float nl=dot(n,uSunDir);float sh=nl>0.?shadow(vW,n):0.;
 float ao=mix(lm.a,1.,clamp(hh*.1,0.,1.));
 vec3 L=hemi(n)*ao+uSun*max(nl,0.)*sh+lm.rgb/(1.+lm.rgb*.7)*mix(3.,1.7,uNight)*exp(-hh*.2);
 // weathering streaks
 float st=nz(vec3(vec2(dot(vW.xz,vec2(n.z,-n.x))*.11,vW.y*.018),0.)).r;
 float base=smoothstep(2.2,0.,hh)*(.3+.7*st);vec3 al=vC*t.rgb*mix(.62,1.10,st)*(1.-.28*base);vec3 c=al*L+spec(n,V,.72,sh,ao*.8);n=nF;ndv=clamp(dot(n,V),0.,1.);
 if(t.a>.03){
  vec2 id=floor(vUv),f=fract(vUv);float r0=h12(id+vB.x*17.3),r1=h12(id*1.7+vB.x*5.1+9.);
  float lit=step(1.-uLit*(vB.z>1.5?1.9:vB.z>.5?1.15:.85),r0);
  vec3 warm=r1<.3?vec3(1.,.66,.36):r1<.75?vec3(1.,.86,.66):vec3(.80,.92,1.);if(vB.z>.5&&vB.z<1.5)warm=mix(warm,vec3(.9,.96,1.),.7);
  vec3 room=vec3(.05);
  if(dist<170.){
   vec3 T=vec3(n.z,0.,-n.x);vec3 d=vec3(dot(-V,T)/vS.x,-V.y/vS.y,dot(V,n)/(vB.z>1.5?6.:4.2));d+=1e-4;
   vec3 k=(step(0.,d)-vec3(f,0.))/d;k.z=1./d.z;float m=min(min(k.x,k.y),k.z);vec3 p=vec3(f,0.)+d*m;
   vec3 wc=mix(vec3(.78,.72,.63),vec3(.55,.6,.64),r1);
   if(m==k.y){room=d.y>0.?vec3(.9)+warm*lit*4.*step(.3,p.x)*step(p.x,.7)*step(.25,p.z)*step(p.z,.55):vec3(.34,.25,.17);}
   else if(m==k.z){room=wc;if(vB.z>1.5){vec2 sq=vec2(p.x*15.,p.y*8.);float q=h12(floor(sq)+id*3.);vec3 pc=mix(vec3(.85,.78,.66),mix(vec3(.62,.16,.12),vec3(.16,.34,.42),step(.5,fract(q*7.))),step(.35,q)*.75);if(p.y<.72&&p.x>.06&&p.x<.94){room=mix(pc*(.55+.6*fract(q*13.)),wc*.3,step(fract(sq.y),.16));}else room=wc*.95;}else if(p.y<.42*(.5+r0*.5)){float q=h12(floor(vec2(p.x*5.,p.y*3.))+id);room=wc*(.3+.35*q);}}
   else {room=wc*.82;if(p.y<.5&&p.z>.45&&r1>.4)room*=.45;}
   room*=mix(1.,.55,p.z);
  } else room=vec3(.55,.5,.44);
  room*=lit*warm*warm*mix(.5,.62,uNight)*(1.+1.5*uNight*smoothstep(110.,420.,dist))*(.55+.6*r1)+L*.13;
  // curtains & blinds
  if(vB.z<1.5&&r1>.42){float cv=h12(id+3.3+vB.x);float cw=.5+.5*sin(f.x*70.);float on=vB.z<.5?step(abs(f.x-.5),.06+cv*.5)*0.+step(cv,.62)+step(.62,cv)*step(.28,abs(f.x-.5)):step(1.-cv*.8,f.y);room=mix(room,vec3(.8,.77,.7)*(.82+.18*cw)*(L*.55+lit*warm*.55*uNight),clamp(on,0.,1.)*.92);}
  vec3 R=reflect(-V,n);float F=.06+.9*pow(1.-ndv,4.);vec3 e=sky(normalize(vec3(R.x,abs(R.y)+.03,R.z)));
  // fake street reflection: darker skyline band
  float bl=smoothstep(.0,.05,R.y-.10-.16*h12(floor(vec2(atan(R.x,R.z)*9.,vB.x))));e=mix(uGnd*.6+uHor*.12,e,bl);
  vec3 g=mix(room,e,F)+uSun*sh*pow(max(dot(R,uSunDir),0.),350.)*8.;
  c=mix(c,g,t.a);}
 c=fogf(c,vW);OUT(c)}`});
 // ---- ground
 mats.ground=mk({v:`attribute float aM;varying vec3 vW;flat varying float vI;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vI=aM;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:/*glsl*/`varying vec3 vW;flat varying float vI;varying vec3 vN;
 void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(n,cameraPosition-vW)<0.)n=-n;bool cliff=vI>8.5;if(!cliff)n=vec3(0.,1.,0.);int I=int(vI+.5);float L_=1.,s=.33;vec3 tint=vec3(1.);float wet=1.;vec2 P=cliff?vec2(vW.x+vW.z,vW.y):vW.xz;
 if(I==0){L_=1.;s=.25;tint=vec3(.50,.51,.54);}else if(I==1){L_=1.;s=.3;tint=vec3(.66,.66,.68);}else if(I==3){L_=3.;s=.2;tint=vec3(.72,.69,.64);wet=.8;}else if(I==4){L_=4.;s=.35;tint=vec3(.62,.72,.42);wet=.0;}else if(I==5){L_=5.;s=.4;tint=vec3(.86,.8,.7);wet=.1;}else if(I==6){L_=2.;s=.5;tint=vec3(.66,.64,.62);wet=.8;}else if(I==8){L_=7.;s=.25;tint=vec3(.76,.72,.68);}else if(I==9){L_=0.;s=.3;tint=vec3(.66,.65,.63);wet=.2;}
 vec3 D=vW-cameraPosition;float dist=length(D);vec3 V=-D/dist;vec4 lm=lmap(vW.xz);
 if(I==7){vec2 q=vW.xz;float t=uTime;vec2 w=(nz(vec3(q*.04+t*.011,6.)).rg+nz(vec3(q*.11-t*.017,6.)).rg-1.)*.16;vec3 N=normalize(vec3(w.x,1.,w.y));vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.03+.9*pow(1.-clamp(dot(N,V),0.,1.),5.);vec3 c=mix(vec3(.018,.045,.04)*(uHor+uZen)*1.3,sky(R),F)+uSun*pow(max(dot(R,uSunDir),0.),160.)*2.;c+=lmap(vW.xz+R.xz*14.).rgb*F*2.;c=fogf(c,vW);OUT(c)return;}
 vec3 a=texture(uTex,vec3(P*s,L_)).rgb;if(L_<.5)a=vec3(.8+.2*a.g);vec3 Nt=texture(uNrm,vec3(P*s,L_)).rgb;vec2 nm=Nt.rg*2.-1.;float ro=Nt.b;if(uRel>.5&&!cliff)n=normalize(vec3(nm.x,1.,-nm.y*-1.)*vec3(1.2,1.,1.2));float big=nz(vec3(P*.021,0.)).r;float mid=nz(vec3(P*.13+.3,0.)).r;a*=tint*mix(.74,1.14,big)*mix(.9,1.06,mid);
 float sh=shadow(vW,n);vec3 L=hemi(n)*lm.a+uSun*max(dot(n,uSunDir),0.)*sh+lm.rgb/(1.+lm.rgb*.8)*mix(2.3,.72,uNight)*mix(vec3(1.),vec3(1.06,.97,.84),uNight);if(!cliff&&vI<5.5&&vI>3.5&&I==4)a*=a*1.5;vec3 c=a*L;float pw=wet*uWet;c+=spec(n,V,ro,sh,lm.a);
 if(wet>0.&&uWet>0.&&!cliff){float pud=smoothstep(.40,.66,big*.6+mid*.45-(ro-.75)*.5)*pw;vec2 rj=nm*vec2(1.,1.)*.16*(1.08-pud);vec3 R=reflect(-V,normalize(vec3(rj.x,1.,rj.y)));float F=.05+.95*pow(1.-clamp(V.y,0.,1.),4.);vec3 r=sky(R)*lm.a;vec2 k=R.xz/max(R.y,.16);r+=lmap(vW.xz+k*1.6).rgb*2.2+lmap(vW.xz+k*4.5).rgb*1.6;r/=1.+max(r.r,max(r.g,r.b))*mix(.15,1.1,uNight);c=mix(c*(1.-.35*pud*wet),c*.55+r,min(1.,F*mix(.25,1.,pud)*(1.+uNight*1.1*pud)));}
 c=fogf(c,vW);OUT(c)}`});
 // ---- skyline boxes (everything beyond the modelled district)
 mats.far=mk({v:`attribute vec4 aX;varying vec3 vW,vN;varying vec3 vP;flat varying vec4 vX;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vP=(position+vec3(.5,0.,.5))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vX=aX;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vW,vN;varying vec3 vP;flat varying vec4 vX;void main(){vec3 n=normalize(vN);float u=abs(n.y)>.5?0.:(abs(dot(n,vec3(1.)))>0.?(vP.x*step(.5,abs(vX.w))+vP.x+vP.z):0.);vec2 q=vec2(u/3.4,vP.y/3.9);vec2 id=floor(q),f=fract(q);float w=step(.18,f.x)*step(.3,f.y)*step(abs(n.y),.5);float d=length(vW-cameraPosition);float fade=exp(-d/2600.);vec3 al=vX.xyz*vX.xyz;vec3 L=hemi(n)+uSun*max(dot(n,uSunDir),0.);vec3 c=al*L*mix(1.,.55,w*.8*fade+.35*(1.-fade)*step(abs(n.y),.5));float r=h12(id+vX.w*91.);c+=w*step(1.-uLit*.9,r)*mix(vec3(1.,.78,.5),vec3(.85,.93,1.),h12(id+7.))*uNight*1.25*mix(.6,1.,fade);c+=step(abs(n.y),.5)*(1.-fade)*uNight*uLit*vec3(.35,.27,.18);c=fogf(c,vW);OUT(c)}`});
 // ---- carpet of low-rise Tokyo up to the horizon
 mats.carpet=mk({v:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vW;void main(){if(vW.x>uExt.x&&vW.z>uExt.y&&vW.x<uExt.x+uExt.z&&vW.z<uExt.y+uExt.w)discard;float d=length(vW-cameraPosition);vec2 a=vec2(.96,.28),p=vec2(dot(vW.xz,a),dot(vW.xz,vec2(-a.y,a.x)));p+=nz(vec3(vW.xz*.0011,0.)).rg*60.;vec2 q=p/vec2(17.,13.);vec2 id=floor(q),f=fract(q);float h=h12(id);vec2 rd=abs(fract(p/vec2(104.,78.))-.5);float road=step(.46,max(rd.x,rd.y));vec3 al=mix(vec3(.30,.29,.28),vec3(.62,.60,.57),h);al*=step(.1,f.x)*step(.12,f.y)*.6+.4;al=mix(al,vec3(.2,.2,.21),road);float pk=nz(vec3(vW.xz*.0007+.4,0.)).r;al=mix(al,vec3(.13,.18,.08),smoothstep(.66,.7,pk));float fd=exp(-d/2400.);al=mix(vec3(.36,.35,.34),al,fd);vec3 c=al*(hemi(vec3(0.,1.,0.))+uSun*uSunDir.y*.8);c+=uNight*(road*vec3(1.,.62,.25)*.35*fd+step(.72,h12(id+3.))*smoothstep(.35,.0,length(f-.5))*vec3(1.,.82,.55)*1.1+.045*vec3(1.,.72,.42));c=fogf(c,vW);OUT(c)}`});
 mats.farwater=mk({v:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,f:`varying vec3 vW;void main(){if(vW.x>uExt.x&&vW.z>uExt.y&&vW.x<uExt.x+uExt.z&&vW.z<uExt.y+uExt.w)discard;vec3 V=normalize(cameraPosition-vW);vec2 w=(nz(vec3(vW.xz*.01+uTime*.01,6.)).rg-.5)*.12;vec3 N=normalize(vec3(w.x,1.,w.y)),R=reflect(-V,N);R.y=abs(R.y);vec3 c=mix(vec3(.02,.045,.05)*(uHor+uZen),sky(R),.08+.85*pow(1.-clamp(V.y,0.,1.),4.));c+=uSun*pow(max(dot(R,uSunDir),0.),90.);c=fogf(c,vW);OUT(c)}`});
 // ---- sky dome
 mats.sky=mk({side:THREE.BackSide,depthWrite:false,v:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 f:`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=sky(d);float h=d.y;
 if(h>.015){vec2 q=d.xz/(h+.12);float a=nz(vec3(q*.15+uTime*.0004,0.)).g,b=nz(vec3(q*.47-uTime*.0007,0.)).g;float cl=smoothstep(.50,.72,a*.66+b*.4)*smoothstep(.01,.2,h);vec3 cc=mix(uHor*1.25+uSunH*.22+vec3(.02),uHor*.45+uZen*.55,smoothstep(.45,.7,b))*mix(1.15,.9,uNight);cc+=uSunH*pow(max(dot(d,uSunDir),0.),5.)*.9;c=mix(c,cc,cl*mix(.75,.42,uNight));
 if(uNight>.5){vec2 s0=d.xz/(h+.4)*230.;vec2 s=floor(s0);float r=h12(s);c+=step(.9988,r)*smoothstep(.3,.05,length(fract(s0)-.5))*vec3(.45)*(1.-cl)*smoothstep(.1,.5,h);}}
 c+=uSunH*smoothstep(.99962,.99978,dot(d,uSunDir))*18.*(1.-uNight);
 // Mt Fuji, WSW, ~100 km away: 2 degrees tall
 float az=atan(d.x,-d.z)+1.92;float f=.036-abs(az)*.26+.004*abs(az)*20.;f=min(f,.0345-.002*nz(vec3(az*8.,.1,0.)).r);if(h<f&&h>-.02){float sn=smoothstep(.019,.024,h+.006*nz(vec3(az*16.,h*9.,0.)).r);c=mix(c,mix(uZen*.45+uHor*.35,(uHor+uSun*.12)*.95,sn),.62*(1.-uNight*.8));}
 c+=beam(cameraPosition+d*90.,90.);OUT(c)}`});
 // ---- additive glow sprites (lamps, neon haze)
 mats.glow=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,vertexShader:`attribute vec4 aG;attribute vec3 aC0;varying vec2 q;varying vec3 c;uniform float uNight;void main(){q=position.xy*2.;vec4 v=viewMatrix*modelMatrix*vec4(aG.xyz,1.);float d=length(v.xyz);c=aC0*uNight*smoothstep(420.,60.,d)*smoothstep(.4,3.,d);v.xyz*=1.-min(.5,aG.w*.35)/d;v.xy+=position.xy*aG.w*2.;gl_Position=projectionMatrix*v;if(uNight<.05)gl_Position=vec4(2.);}`,fragmentShader:`precision mediump float;varying vec2 q;varying vec3 c;void main(){float r=length(q);float a=max(0.,1.-r);gl_FragColor=vec4(c*(a*a*.34+pow(a,9.)*.7),1.);}`});
 mats.smoke=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,toneMapped:false,vertexShader:`attribute vec4 aG;attribute vec3 aC0;uniform float uTime;varying vec2 q;varying float a;void main(){q=position.xy*2.;float t=fract(uTime*.09+aC0.x);vec3 p=aG.xyz+vec3(sin(t*5.+aC0.y*9.)*.35+t*t*1.3,t*4.2,cos(t*4.+aC0.y*7.)*.3);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);v.xy+=position.xy*(.35+t*2.2);a=smoothstep(0.,.12,t)*(1.-t)*.26;gl_Position=projectionMatrix*v;}`,fragmentShader:`precision mediump float;uniform vec3 uHor,uZen;uniform float uExp,uHDR;varying vec2 q;varying float a;void main(){float r=max(0.,1.-length(q));vec3 c=(uHor+uZen)*.7+.03;gl_FragColor=vec4(uHDR>.5?c:sqrt(c/(1.+c)),a*r*r*2.);}`});
 mats.shadowDepth=new THREE.ShaderMaterial({vertexShader:`void main(){vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;}`,fragmentShader:`void main(){gl_FragColor=vec4(1.);}`,side:THREE.DoubleSide,colorWrite:false});
 mats.flat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
}
// ---- times of day --------------------------------------------------------------------------
const C=(r,g,b)=>new THREE.Color(r,g,b);
export const TIMES={
 day:{n:'Jour',sd:[-.45,.72,.52],sun:C(3.3,3.0,2.55),zen:C(.20,.40,.82),hor:C(.72,.84,.98),gnd:C(.34,.32,.29),sh:C(.5,.45,.35),fog:1/9500,night:0,haze:.0005,exp:1.25,wet:.0,lit:.16},
 gold:{n:'Coucher de soleil',sd:[-.86,.235,.33],sun:C(4.6,2.35,1.05),zen:C(.17,.25,.52),hor:C(1.0,.62,.40),gnd:C(.27,.21,.18),sh:C(1.7,.74,.26),fog:1/6200,night:.38,haze:.0015,exp:1.42,wet:.3,lit:.34},
 night:{n:'Nuit',sd:[-.6,.42,.3],sun:C(.035,.045,.075),zen:C(.006,.011,.032),hor:C(.05,.046,.07),gnd:C(.032,.027,.028),sh:C(.0,.0,.0),fog:1/7000,night:1,haze:.0016,exp:1.75,wet:1,lit:.46}};
let cur='gold';export const timeNow=()=>cur;
export function setTime(k){const t=TIMES[cur=k];U.uSunDir.value.set(...t.sd).normalize();U.uSun.value.copy(t.sun);U.uZen.value.copy(t.zen);U.uHor.value.copy(t.hor);U.uGnd.value.copy(t.gnd);U.uSunH.value.copy(t.sh);U.uFog.value=t.fog;U.uNight.value=t.night;U.uExp.value=t.exp;U.uHaze.value=t.haze;U.uWet.value=t.wet;U.uLit.value=t.lit;U.uShOn.value=k==='night'?0:1;shadow.dirty=true}
// ---- single static shadow map, re-rendered only when the player has moved ---------------------
export const shadow={dirty:true,rt:null,cam:null,at:new THREE.Vector3(1e9,0,0),R:95,
 init(){this.rt=new THREE.WebGLRenderTarget(2048,2048,{depthTexture:new THREE.DepthTexture(2048,2048,THREE.UnsignedIntType)});const d=this.rt.depthTexture;d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;U.uSh.value=d;this.cam=new THREE.OrthographicCamera(-this.R,this.R,this.R,-this.R,1,900)},
 update(r,root,p){if(!U.uShOn.value||(!this.dirty&&p.distanceTo(this.at)<22))return;this.dirty=false;this.at.copy(p);const c=this.cam,s=U.uSunDir.value,f=p.clone();c.position.copy(f).addScaledVector(s,450);c.up.set(0,1,0);c.lookAt(f);c.updateMatrixWorld();c.updateProjectionMatrix();
  const xr=r.xr.enabled,t=r.getRenderTarget(),hid=[];r.xr.enabled=false;root.traverse(o=>{if(o.isMesh&&!o.userData.cast&&o.visible){o.visible=false;hid.push(o)}});const par=root.parent,sc=this.sc||(this.sc=new THREE.Scene());sc.overrideMaterial=mats.shadowDepth;sc.add(root);r.setRenderTarget(this.rt);r.clear();r.render(sc,c);par.add(root);for(const o of hid)o.visible=true;r.setRenderTarget(t);r.xr.enabled=xr;
  U.uShM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}};
