// Shared lighting model + materials. One uber material, one facade material, one ground material.
import * as THREE from 'three';
export const U={ // shared uniforms
 uTex:{value:null},uFac:{value:null},uLM:{value:null},uExt:{value:new THREE.Vector4(-600,-600,1200,1200)},
 uSunDir:{value:new THREE.Vector3(.4,.6,.5)},uSun:{value:new THREE.Color()},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uGnd:{value:new THREE.Color()},uSunH:{value:new THREE.Color()},
 uFog:{value:1/4200},uNight:{value:0},uExp:{value:1},uTime:{value:0},uWet:{value:0},uShM:{value:new THREE.Matrix4()},uSh:{value:null},uShOn:{value:1},uLit:{value:.2},uDeck:{value:new THREE.Vector4(0,0,0,0)}};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;
uniform sampler2DArray uTex;uniform sampler2D uLM;uniform vec4 uExt;uniform vec3 uSunDir,uSun,uZen,uHor,uGnd,uSunH;uniform float uFog,uNight,uExp,uTime,uWet,uShOn,uLit;uniform sampler2DShadow uSh;uniform mat4 uShM;
vec3 lin(vec3 c){return c*c*(c*.305306+.682171)+c*.012523;}
vec3 sky(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,pow(h,.42));float s=max(dot(d,uSunDir),0.);return c+uSunH*(pow(s,6.)*.35+pow(s,90.)*1.2);}
vec3 hemi(vec3 n){return mix(uGnd,mix(uHor,uZen,.55),n.y*.5+.5);}
vec3 fogf(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);float f=1.-exp(-l*uFog*(1.-.35*clamp(d.y/max(l,1.),0.,1.)));d/=l;vec3 h=uHor+uSunH*pow(max(dot(d,uSunDir),0.),6.)*.3;return mix(c,h,f);}
vec3 tone(vec3 x){x*=uExp;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return clamp(x,0.,1.);}
float shadow(vec3 w,vec3 n){if(uShOn<.5)return 1.;vec4 p=uShM*vec4(w+n*.09,1.);p.xyz=p.xyz*.5+.5;if(any(lessThan(p.xy,vec2(.01)))||any(greaterThan(p.xy,vec2(.99)))||p.z>1.)return 1.;return texture(uSh,vec3(p.xy,p.z-.0007));}
vec3 nz(vec3 p){return sqrt(max(texture(uTex,p).rgb,0.));}
vec4 lmap(vec2 p){return textureLod(uLM,(p-uExt.xy)/uExt.zw,0.);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
#define OUT(c) gl_FragColor=linearToOutputTexel(vec4(tone(c),1.));
`;
const HG=`uniform vec4 uDeck;float gy(vec3 w){return w.y>uDeck.w-.6&&distance(w.xz,uDeck.xy)<uDeck.z?uDeck.w:0.;}`;
const mk=(o)=>new THREE.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},vertexShader:o.v,fragmentShader:COMMON+o.f,defines:o.defines||{},side:o.side||THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite!==false,blending:o.blending||THREE.NormalBlending,polygonOffset:!!o.po,polygonOffsetFactor:o.po||0,polygonOffsetUnits:o.po||0,toneMapped:false});
// ---- uber material --------------------------------------------------------------------------
const V_M=/*glsl*/`
attribute vec4 aCol,aMat;varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
#ifdef PEOPLE
attribute vec4 aI0,aI1;attribute vec3 aC0,aC1;attribute vec4 aPart;
#endif
uniform float uTime;
${HG}
void main(){vec3 p=position,n=normal.xyz;vec3 col=aCol.rgb;
#ifdef PEOPLE
 // aI0: x,y,z,yaw  aI1: phase,speed(0..1),scale,pose   aPart: limb(0 body 1 armL 2 armR 3 legL 4 legR 5 head),pivotY,colour slot,knee/elbow weight
 float ph=aI1.x+uTime*6.2*max(aI1.y,.0),sw=aI1.y;float limb=aPart.x;float a=0.;float s=sin(ph);
 if(limb==1.)a=s*.55*sw;if(limb==2.)a=-s*.55*sw;if(limb==3.)a=-s*.5*sw;if(limb==4.)a=s*.5*sw;
 float pose=mod(aI1.w,10.); // 0 walk 1 cheers(right arm up) 2 seated 3 clap/dance 4 phone
 if(pose>.5&&pose<1.5&&limb==2.)a=-1.9+sin(uTime*1.7+aI1.x)*.25; if(pose>2.5&&pose<3.5&&(limb==1.||limb==2.))a=-1.2+sin(uTime*4.+aI1.x)*.35; if(pose>3.5&&limb==2.)a=-1.15;
 float knee=aPart.w;
 if(pose>1.5&&pose<2.5){if(limb==3.||limb==4.)a=-1.5;if(limb==2.)a=-.9+max(0.,sin(uTime*.6+aI1.x*3.))*-.8;if(limb==1.)a=-.7;}
 if(knee>.5){ // lower leg / forearm bend around its own joint first
   float kb=(limb==3.||limb==4.)?max(0.,(limb==3.?-1.:1.)*cos(ph))*.9*sw:-.35-.3*sw;float ky=(limb==3.||limb==4.)?.5:1.13;
   if(pose>1.5&&pose<2.5)kb=(limb>2.5)?1.5:-1.; if(pose>3.5&&limb==2.)kb=-1.1;
   float cs=cos(kb),sn=sin(kb);vec3 q=p-vec3(0.,ky,0.);p=vec3(q.x,q.y*cs-q.z*sn,q.y*sn+q.z*cs)+vec3(0.,ky,0.);n=vec3(n.x,n.y*cs-n.z*sn,n.y*sn+n.z*cs);}
 if(limb>.5&&limb<4.5){float cs=cos(a),sn=sin(a);vec3 q=p-vec3(0.,aPart.y,0.);p=vec3(q.x,q.y*cs-q.z*sn,q.y*sn+q.z*cs)+vec3(0.,aPart.y,0.);n=vec3(n.x,n.y*cs-n.z*sn,n.y*sn+n.z*cs);}
 if(pose>2.5&&pose<3.5)p.y+=abs(sin(uTime*4.+aI1.x))*.05; if(pose>1.5&&pose<2.5)p.y-=.42; p.y+=abs(cos(ph))*.03*sw;
 if(limb<.5||limb>4.5){p.x+=sin(uTime*1.1+aI1.x)*.008;}
 p*=aI1.z;float c=cos(aI0.w),t=sin(aI0.w);p=vec3(p.x*c+p.z*t,p.y,-p.x*t+p.z*c);n=vec3(n.x*c+n.z*t,n.y,-n.x*t+n.z*c);p+=aI0.xyz;
 if(aPart.z>.5&&aPart.z<1.5)col=aC0;if(aPart.z>1.5&&aPart.z<2.5)col=aC1;
#endif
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
#ifdef PEOPLE
 if(aI1.w>9.)vM.x=1.;
#endif
 vL=aMat.w;vH=w.y-gy(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const F_M=/*glsl*/`
varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
void main(){vec3 n=normalize(vN);vec4 t=texture(uTex,vec3(vUv,vL));
if(vL<.5)t=vec4(vec3(.86+.16*t.g),1.);
#ifdef ALPHA
 if(t.a<.42)discard;
#endif
#ifdef TWOSIDE
 if(!gl_FrontFacing)n=-n;
#endif
 vec3 alb=vC*t.rgb;
 vec3 V=normalize(cameraPosition-vW);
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
 float g=vM.z;
 if(g>0.){vec3 R=reflect(-V,n);float f=(.04+.96*pow(1.-max(dot(n,V),0.),5.))*g;vec3 e=mix(sky(R)*lm.a,vec3(.8,.78,.74)*(.5+.5*smoothstep(.3,.95,abs(R.y))),vM.x);c=mix(c,e,clamp(f+g*.06,0.,1.));c+=uSun*sh*pow(max(dot(R,uSunDir),0.),80.)*g*1.6;}
 float em=vM.y;if(em>127.5)c+=vC*t.rgb*(em-128.)/127.*mix(.55,2.4,max(uNight,vM.x*.15));else if(em>.5)c+=vC*t.rgb*em/127.*uNight*2.6;

#ifdef TOWER
 {float h=vW.y;vec3 P1=vec3(.42,.16,1.),P2=vec3(.16,.42,1.25),G=vec3(1.25,.78,.3);vec3 k=mix(P1,P2,smoothstep(40.,330.,h));k=mix(k,G,smoothstep(.93,1.,sin(h*.055+1.))*.6);float up=.55+.45*max(0.,-n.y);float band=.75+.25*sin(h*.42);c+=alb*k*uNight*uNight*up*band*mix(1.5,.95,smoothstep(0.,340.,h))*(h>336.&&h<358.?1.5:1.);}
#endif
 c=fogf(c,vW);OUT(c)}`;
const defM=(d,o={})=>mk({v:V_M,f:F_M,defines:d,...o});
export const mats={};
export function makeMaterials(){
 mats.m=defM({});mats.m2=defM({TWOSIDE:1},{side:THREE.DoubleSide});mats.leaf=defM({ALPHA:1,TWOSIDE:1,FOLIAGE:1,SWAY:1},{side:THREE.DoubleSide});mats.cut=defM({ALPHA:1,TWOSIDE:1},{side:THREE.DoubleSide});mats.people=defM({PEOPLE:1});mats.decal=defM({},{po:-2});mats.tower=defM({TOWER:1});
 // ---- glass (thin, transparent)
 mats.glass=mk({transparent:true,depthWrite:false,side:THREE.DoubleSide,v:V_M,f:`varying vec3 vN,vW,vC;varying vec2 vUv;varying vec4 vM;varying float vH;flat varying float vL;
 void main(){vec3 n=normalize(vN);vec3 V=normalize(cameraPosition-vW);if(dot(n,V)<0.)n=-n;vec3 R=reflect(-V,n);float f=.05+.75*pow(1.-max(dot(n,V),0.),4.);vec3 c=mix(vC*.25,sky(R)*.9,.75);c+=uSun*pow(max(dot(R,uSunDir),0.),200.)*3.;gl_FragColor=linearToOutputTexel(vec4(tone(c),clamp(f+.07,0.,.85)));}`});
 // ---- facades with interior mapping
 mats.fac=mk({v:/*glsl*/`attribute vec4 aCol;attribute vec4 aB;attribute vec2 aS;varying vec3 vN,vW,vC;varying vec2 vUv,vS;flat varying vec4 vB;varying float vH;${HG}
 void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal.xyz;vC=aCol.rgb*aCol.rgb;vUv=uv;vS=aS;vB=aB;vH=w.y-gy(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:/*glsl*/`uniform sampler2DArray uFac;varying vec3 vN,vW,vC;varying vec2 vUv,vS;flat varying vec4 vB;varying float vH; // vB: seed, layer, kind(0 home 1 office 2 shop), -
 void main(){vec3 n=normalize(vN);vec3 D=vW-cameraPosition;float dist=length(D);vec3 V=-D/dist;vec4 t=texture(uFac,vec3(vUv*.5,vB.y));t.a=1.-t.a;t.rgb/=max(1.-t.a,.05);
 float ndv=max(dot(n,V),0.);vec4 lm=lmap(vW.xz);float hh=max(vH,0.);float nl=dot(n,uSunDir);float sh=nl>0.?shadow(vW,n):0.;
 float ao=mix(lm.a,1.,clamp(hh*.1,0.,1.));
 vec3 L=hemi(n)*ao+uSun*max(nl,0.)*sh+lm.rgb/(1.+lm.rgb*.7)*mix(3.,1.7,uNight)*exp(-hh*.2);
 // weathering streaks
 float st=nz(vec3(vec2(dot(vW.xz,vec2(n.z,-n.x))*.11,vW.y*.018),0.)).r;
 vec3 c=vC*t.rgb*L*mix(.72,1.08,st);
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
 if(I==7){vec2 q=vW.xz;float t=uTime;vec2 w=(nz(vec3(q*.04+t*.011,6.)).rg+nz(vec3(q*.11-t*.017,6.)).rg-1.)*.16;vec3 N=normalize(vec3(w.x,1.,w.y));vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.03+.9*pow(1.-max(dot(N,V),0.),5.);vec3 c=mix(vec3(.018,.045,.04)*(uHor+uZen)*1.3,sky(R),F)+uSun*pow(max(dot(R,uSunDir),0.),160.)*2.;c+=lmap(vW.xz+R.xz*14.).rgb*F*2.;c=fogf(c,vW);OUT(c)return;}
 vec3 a=texture(uTex,vec3(P*s,L_)).rgb;if(L_<.5)a=vec3(.8+.2*a.g);float big=nz(vec3(P*.021,0.)).r;float mid=nz(vec3(P*.13+.3,0.)).r;a*=tint*mix(.74,1.14,big)*mix(.9,1.06,mid);
 float sh=shadow(vW,n);vec3 L=hemi(n)*lm.a+uSun*max(dot(n,uSunDir),0.)*sh+lm.rgb/(1.+lm.rgb*.8)*mix(2.3,1.45,uNight);vec3 c=a*L;
 if(wet>0.&&uWet>0.&&!cliff){float pud=smoothstep(.42,.62,big*.6+mid*.45)*wet*uWet;vec2 rj=(texture(uTex,vec3(P*.9,1.)).rg-.5)*.10*(1.15-pud);vec3 R=reflect(-V,normalize(vec3(rj.x,1.,rj.y)));float F=.05+.95*pow(1.-max(V.y,0.),4.);vec3 r=sky(R)*lm.a;vec2 k=R.xz/max(R.y,.16);r+=lmap(vW.xz+k*1.6).rgb*2.2+lmap(vW.xz+k*4.5).rgb*1.6;c=mix(c*(1.-.35*pud*wet),c*.55+r,F*mix(.25,1.,pud));}
 c=fogf(c,vW);OUT(c)}`});
 // ---- skyline boxes (everything beyond the modelled district)
 mats.far=mk({v:`attribute vec4 aX;varying vec3 vW,vN;varying vec3 vP;flat varying vec4 vX;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vP=(position+vec3(.5,0.,.5))*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vX=aX;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vW,vN;varying vec3 vP;flat varying vec4 vX;void main(){vec3 n=normalize(vN);float u=abs(n.y)>.5?0.:(abs(dot(n,vec3(1.)))>0.?(vP.x*step(.5,abs(vX.w))+vP.x+vP.z):0.);vec2 q=vec2(u/3.4,vP.y/3.9);vec2 id=floor(q),f=fract(q);float w=step(.18,f.x)*step(.3,f.y)*step(abs(n.y),.5);float d=length(vW-cameraPosition);float fade=exp(-d/2600.);vec3 al=vX.xyz*vX.xyz;vec3 L=hemi(n)+uSun*max(dot(n,uSunDir),0.);vec3 c=al*L*mix(1.,.55,w*.8*fade+.35*(1.-fade)*step(abs(n.y),.5));float r=h12(id+vX.w*91.);c+=w*step(1.-uLit*.9,r)*mix(vec3(1.,.78,.5),vec3(.85,.93,1.),h12(id+7.))*uNight*1.25*mix(.6,1.,fade);c+=step(abs(n.y),.5)*(1.-fade)*uNight*uLit*vec3(.35,.27,.18);c=fogf(c,vW);OUT(c)}`});
 // ---- carpet of low-rise Tokyo up to the horizon
 mats.carpet=mk({v:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 f:`varying vec3 vW;void main(){if(vW.x>uExt.x&&vW.z>uExt.y&&vW.x<uExt.x+uExt.z&&vW.z<uExt.y+uExt.w)discard;float d=length(vW-cameraPosition);vec2 a=vec2(.96,.28),p=vec2(dot(vW.xz,a),dot(vW.xz,vec2(-a.y,a.x)));p+=nz(vec3(vW.xz*.0011,0.)).rg*60.;vec2 q=p/vec2(17.,13.);vec2 id=floor(q),f=fract(q);float h=h12(id);vec2 rd=abs(fract(p/vec2(104.,78.))-.5);float road=step(.46,max(rd.x,rd.y));vec3 al=mix(vec3(.30,.29,.28),vec3(.62,.60,.57),h);al*=step(.1,f.x)*step(.12,f.y)*.6+.4;al=mix(al,vec3(.2,.2,.21),road);float pk=nz(vec3(vW.xz*.0007+.4,0.)).r;al=mix(al,vec3(.13,.18,.08),smoothstep(.66,.7,pk));float fd=exp(-d/2400.);al=mix(vec3(.36,.35,.34),al,fd);vec3 c=al*(hemi(vec3(0.,1.,0.))+uSun*uSunDir.y*.8);c+=uNight*(road*vec3(1.,.62,.25)*.35*fd+step(.72,h12(id+3.))*smoothstep(.35,.0,length(f-.5))*vec3(1.,.82,.55)*1.1+.045*vec3(1.,.72,.42));c=fogf(c,vW);OUT(c)}`});
 mats.farwater=mk({v:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,f:`varying vec3 vW;void main(){if(vW.x>uExt.x&&vW.z>uExt.y&&vW.x<uExt.x+uExt.z&&vW.z<uExt.y+uExt.w)discard;vec3 V=normalize(cameraPosition-vW);vec2 w=(nz(vec3(vW.xz*.01+uTime*.01,6.)).rg-.5)*.12;vec3 N=normalize(vec3(w.x,1.,w.y)),R=reflect(-V,N);R.y=abs(R.y);vec3 c=mix(vec3(.02,.045,.05)*(uHor+uZen),sky(R),.08+.85*pow(1.-max(V.y,0.),4.));c+=uSun*pow(max(dot(R,uSunDir),0.),90.);c=fogf(c,vW);OUT(c)}`});
 // ---- sky dome
 mats.sky=mk({side:THREE.BackSide,depthWrite:false,v:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 f:`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=sky(d);float h=d.y;
 if(h>.015){vec2 q=d.xz/(h+.12);float a=nz(vec3(q*.15+uTime*.0004,0.)).g,b=nz(vec3(q*.47-uTime*.0007,0.)).g;float cl=smoothstep(.50,.72,a*.66+b*.4)*smoothstep(.01,.2,h);vec3 cc=mix(uHor*1.25+uSunH*.22+vec3(.02),uHor*.45+uZen*.55,smoothstep(.45,.7,b))*mix(1.15,.9,uNight);cc+=uSunH*pow(max(dot(d,uSunDir),0.),5.)*.9;c=mix(c,cc,cl*mix(.75,.42,uNight));
 if(uNight>.5){vec2 s0=d.xz/(h+.4)*230.;vec2 s=floor(s0);float r=h12(s);c+=step(.9988,r)*smoothstep(.3,.05,length(fract(s0)-.5))*vec3(.45)*(1.-cl)*smoothstep(.1,.5,h);}}
 c+=uSunH*smoothstep(.99962,.99978,dot(d,uSunDir))*18.*(1.-uNight);
 // Mt Fuji, WSW, ~100 km away: 2 degrees tall
 float az=atan(d.x,-d.z)+1.92;float f=.036-abs(az)*.26+.004*abs(az)*20.;f=min(f,.0345-.002*nz(vec3(az*8.,.1,0.)).r);if(h<f&&h>-.02){float sn=smoothstep(.019,.024,h+.006*nz(vec3(az*16.,h*9.,0.)).r);c=mix(c,mix(uZen*.45+uHor*.35,(uHor+uSun*.12)*.95,sn),.62*(1.-uNight*.8));}
 OUT(c)}`});
 // ---- additive glow sprites (lamps, neon haze)
 mats.glow=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,vertexShader:`attribute vec4 aG;attribute vec3 aC0;varying vec2 q;varying vec3 c;uniform float uNight;void main(){q=position.xy*2.;vec4 v=viewMatrix*modelMatrix*vec4(aG.xyz,1.);float d=length(v.xyz);c=aC0*uNight*smoothstep(420.,60.,d)*smoothstep(.4,3.,d);v.xyz*=1.-min(.5,aG.w*.35)/d;v.xy+=position.xy*aG.w*2.;gl_Position=projectionMatrix*v;if(uNight<.05)gl_Position=vec4(2.);}`,fragmentShader:`precision mediump float;varying vec2 q;varying vec3 c;void main(){float r=length(q);float a=max(0.,1.-r);gl_FragColor=vec4(c*(a*a*.34+pow(a,9.)*.7),1.);}`});
 mats.smoke=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,toneMapped:false,vertexShader:`attribute vec4 aG;attribute vec3 aC0;uniform float uTime;varying vec2 q;varying float a;void main(){q=position.xy*2.;float t=fract(uTime*.09+aC0.x);vec3 p=aG.xyz+vec3(sin(t*5.+aC0.y*9.)*.35+t*t*1.3,t*4.2,cos(t*4.+aC0.y*7.)*.3);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);v.xy+=position.xy*(.35+t*2.2);a=smoothstep(0.,.12,t)*(1.-t)*.26;gl_Position=projectionMatrix*v;}`,fragmentShader:`precision mediump float;uniform vec3 uHor,uZen;uniform float uExp;varying vec2 q;varying float a;void main(){float r=max(0.,1.-length(q));vec3 c=(uHor+uZen)*.9+.05;gl_FragColor=vec4(sqrt(c/(1.+c)),a*r*r*2.);}`});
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
 day:{n:'Jour',sd:[-.45,.72,.52],sun:C(3.3,3.0,2.55),zen:C(.20,.40,.82),hor:C(.72,.84,.98),gnd:C(.34,.32,.29),sh:C(.5,.45,.35),fog:1/9500,night:0,exp:.62,wet:.0,lit:.16},
 gold:{n:'Coucher de soleil',sd:[-.86,.235,.33],sun:C(4.6,2.35,1.05),zen:C(.17,.25,.52),hor:C(1.0,.62,.40),gnd:C(.27,.21,.18),sh:C(1.7,.74,.26),fog:1/6200,night:.38,exp:.74,wet:.3,lit:.34},
 night:{n:'Nuit',sd:[-.6,.42,.3],sun:C(.035,.045,.075),zen:C(.006,.011,.032),hor:C(.05,.046,.07),gnd:C(.032,.027,.028),sh:C(.0,.0,.0),fog:1/7000,night:1,exp:1.12,wet:1,lit:.46}};
let cur='gold';export const timeNow=()=>cur;
export function setTime(k){const t=TIMES[cur=k];U.uSunDir.value.set(...t.sd).normalize();U.uSun.value.copy(t.sun);U.uZen.value.copy(t.zen);U.uHor.value.copy(t.hor);U.uGnd.value.copy(t.gnd);U.uSunH.value.copy(t.sh);U.uFog.value=t.fog;U.uNight.value=t.night;U.uExp.value=t.exp;U.uWet.value=t.wet;U.uLit.value=t.lit;U.uShOn.value=k==='night'?0:1;shadow.dirty=true}
// ---- single static shadow map, re-rendered only when the player has moved ---------------------
export const shadow={dirty:true,rt:null,cam:null,at:new THREE.Vector3(1e9,0,0),R:95,
 init(){this.rt=new THREE.WebGLRenderTarget(2048,2048,{depthTexture:new THREE.DepthTexture(2048,2048,THREE.UnsignedIntType)});const d=this.rt.depthTexture;d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;U.uSh.value=d;this.cam=new THREE.OrthographicCamera(-this.R,this.R,this.R,-this.R,1,900)},
 update(r,root,p){if(!U.uShOn.value||(!this.dirty&&p.distanceTo(this.at)<22))return;this.dirty=false;this.at.copy(p);const c=this.cam,s=U.uSunDir.value,f=p.clone();c.position.copy(f).addScaledVector(s,450);c.up.set(0,1,0);c.lookAt(f);c.updateMatrixWorld();c.updateProjectionMatrix();
  const xr=r.xr.enabled,t=r.getRenderTarget(),hid=[];r.xr.enabled=false;root.traverse(o=>{if(o.isMesh&&!o.userData.cast&&o.visible){o.visible=false;hid.push(o)}});const par=root.parent,sc=this.sc||(this.sc=new THREE.Scene());sc.overrideMaterial=mats.shadowDepth;sc.add(root);r.setRenderTarget(this.rt);r.clear();r.render(sc,c);par.add(root);for(const o of hid)o.visible=true;r.setRenderTarget(t);r.xr.enabled=xr;
  U.uShM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}};
