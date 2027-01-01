// Geometry batcher: everything static ends up in a handful of big vertex buffers.
import * as THREE from 'three';
const _m=new THREE.Matrix4(),_v=new THREE.Vector3(),_n=new THREE.Vector3();
export const rnd=(s=>{let a=s;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.seed=v=>{a=v};return f})(1234);
export const pick=a=>a[Math.floor(rnd()*a.length)];
export const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const hexc={};
const hx=h=>{if(Array.isArray(h))return h;if(!(h in hexc)){let t=h;if(typeof h==='string'&&h.length===4)t='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];const n=typeof t==='string'?parseInt(t.slice(1),16):t;hexc[h]=[n>>16&255,n>>8&255,n&255]}return hexc[h]};
class Buf{constructor(T,n){this.a=new T(n);this.n=0;this.T=T}
 ens(k){if(this.n+k>this.a.length){const b=new this.T(Math.max(this.a.length*2,this.n+k));b.set(this.a);this.a=b}}
 get view(){return this.a.subarray(0,this.n)}}
export class Batch{
 constructor(){this.p=new Buf(Float32Array,3072);this.n=new Buf(Int8Array,4096);this.c=new Buf(Uint8Array,4096);this.m=new Buf(Uint8Array,4096);this.u=new Buf(Float32Array,2048);this.i=new Buf(Uint32Array,4096);
  this.M=new THREE.Matrix4();this.st=[];this.col=[255,255,255];this.em=0;this.ind=0;this.gl=0;this.ly=0;this.us=1}
 // style: e emissive 0..1 (always) | en emissive at night only | i indoor light 0..1 | g gloss | l texture layer | s uv scale (repeat / metre)
 set(c,o={}){if(c!=null)this.col=hx(c);this.em=o.e?Math.round(128+o.e*127):o.en?Math.round(o.en*127):0;if(o.i!==undefined)this.ind=Math.round(o.i*255);this.gl=Math.round((o.g||0)*255);this.ly=o.l||0;this.us=o.s||.5;return this}
 push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.st.push(this.M.clone());const e=new THREE.Euler(rx,ry,rz,'YXZ');_m.compose(_v.set(x,y,z),new THREE.Quaternion().setFromEuler(e),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s));this.M.multiply(_m);return this}
 pop(){this.M=this.st.pop();return this}
 v(x,y,z,nx,ny,nz,u=0,v=0,ao=1){_v.set(x,y,z).applyMatrix4(this.M);_n.set(nx,ny,nz).transformDirection(this.M);
  const b=this;b.p.ens(3);b.n.ens(4);b.c.ens(4);b.m.ens(4);b.u.ens(2);
  let k=b.p.n;b.p.a[k]=_v.x;b.p.a[k+1]=_v.y;b.p.a[k+2]=_v.z;b.p.n+=3;
  k=b.n.n;b.n.a[k]=_n.x*127;b.n.a[k+1]=_n.y*127;b.n.a[k+2]=_n.z*127;b.n.a[k+3]=0;b.n.n+=4;
  k=b.c.n;b.c.a[k]=b.col[0];b.c.a[k+1]=b.col[1];b.c.a[k+2]=b.col[2];b.c.a[k+3]=ao*255;b.c.n+=4;
  k=b.m.n;b.m.a[k]=b.ind;b.m.a[k+1]=b.em;b.m.a[k+2]=b.gl;b.m.a[k+3]=b.ly;b.m.n+=4;
  k=b.u.n;b.u.a[k]=u;b.u.a[k+1]=v;b.u.n+=2;return b.p.n/3-1}
 tri(a,b,c){const i=this.i;i.ens(3);i.a[i.n++]=a;i.a[i.n++]=b;i.a[i.n++]=c}
 // a,b,c,d counter-clockwise seen from the front; uv = atlas rect {u0,v0,u1,v1,l} or null (metric)
 quad(a,b,c,d,r,ao=[1,1,1,1]){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=d[0]-a[0],wy=d[1]-a[1],wz=d[2]-a[2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;
  let u;const ly=this.ly;if(r){this.ly=r.l;u=[r.u0,r.v0,r.u1,r.v0,r.u1,r.v1,r.u0,r.v1]}else{const W=Math.hypot(ux,uy,uz)*this.us,H=Math.hypot(wx,wy,wz)*this.us;u=[0,0,W,0,W,H,0,H]}
  const i=this.v(...a,nx,ny,nz,u[0],u[1],ao[0]);this.v(...b,nx,ny,nz,u[2],u[3],ao[1]);this.v(...c,nx,ny,nz,u[4],u[5],ao[2]);this.v(...d,nx,ny,nz,u[6],u[7],ao[3]);this.tri(i,i+1,i+2);this.tri(i,i+2,i+3);this.ly=ly}
 // box: x,z centre, y bottom. f: atlas rects per face {f,b,l,r,t}; skip: string of faces to omit
 box(x,y,z,w,h,d,f,skip=''){const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;f=f||{};
  if(!skip.includes('f'))this.quad([a,y,e],[b,y,e],[b,t,e],[a,t,e],f.f||f.a);
  if(!skip.includes('b'))this.quad([b,y,c],[a,y,c],[a,t,c],[b,t,c],f.b||f.a);
  if(!skip.includes('r'))this.quad([b,y,e],[b,y,c],[b,t,c],[b,t,e],f.r||f.a);
  if(!skip.includes('l'))this.quad([a,y,c],[a,y,e],[a,t,e],[a,t,c],f.l||f.a);
  if(!skip.includes('t'))this.quad([a,t,e],[b,t,e],[b,t,c],[a,t,c],f.t);
  if(!skip.includes('u'))this.quad([a,y,c],[b,y,c],[b,y,e],[a,y,e],f.u);return this}
 // lathe profile [[r,y],...] around Y
 lathe(pr,seg=12,a0=0,a1=Math.PI*2,r){const ly=this.ly;if(r)this.ly=r.l;const n=pr.length;const base=[];let len=0;const L=[0];for(let i=1;i<n;i++){len+=Math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]);L.push(len)}
  for(let i=0;i<n;i++){const p=pr[Math.max(0,i-1)],q=pr[Math.min(n-1,i+1)];let ny=-(q[0]-p[0]),nr=q[1]-p[1];const l=Math.hypot(ny,nr)||1;ny/=l;nr/=l;
   for(let j=0;j<=seg;j++){const a=a0+(a1-a0)*j/seg,s=Math.sin(a),c=Math.cos(a);const u=r?r.u0+(r.u1-r.u0)*j/seg:j/seg*Math.max(1,Math.round(Math.abs(a1-a0)*pr[i][0]*this.us)),v=r?r.v0+(r.v1-r.v0)*L[i]/len:L[i]*this.us;
    const k=this.v(pr[i][0]*s,pr[i][1],pr[i][0]*c,s*nr,ny,c*nr,u,v);if(!j)base.push(k)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=base[i]+j,b=base[i+1]+j;this.tri(a,a+1,b+1);this.tri(a,b+1,b)}this.ly=ly;return this}
 cyl(x,y,z,r,h,seg=10,r2=r,caps=true){this.push(x,y,z);this.lathe([[r,0],[r2,h]],seg);if(caps){this.disc(h,r2,seg,1);}this.pop();return this}
 disc(y,r,seg=12,up=1,rect){const ly=this.ly;if(rect)this.ly=rect.l;const c=this.v(0,y,0,0,up,0,rect?(rect.u0+rect.u1)/2:0,rect?(rect.v0+rect.v1)/2:0);let p;for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,s=Math.sin(a),k=Math.cos(a);const q=this.v(s*r,y,k*r,0,up,0,rect?(rect.u0+rect.u1)/2+(rect.u1-rect.u0)/2*s:s*r*this.us,rect?(rect.v0+rect.v1)/2-(rect.v1-rect.v0)/2*k*up:k*r*this.us);if(j)up>0?this.tri(c,p,q):this.tri(c,q,p);p=q}this.ly=ly;return this}
 sphere(x,y,z,rx,ry=rx,rz=rx,su=10,sv=7){const b=[];for(let i=0;i<=sv;i++){const t=i/sv*Math.PI;for(let j=0;j<=su;j++){const a=j/su*Math.PI*2,nx=Math.sin(t)*Math.sin(a),ny=-Math.cos(t),nz=Math.sin(t)*Math.cos(a);const k=this.v(x+nx*rx,y+ny*ry,z+nz*rz,nx/rx,ny/ry,nz/rz,j/su,i/sv);if(!j)b.push(k)}}
  for(let i=0;i<sv;i++)for(let j=0;j<su;j++){const a=b[i]+j,c=b[i+1]+j;this.tri(a,a+1,c+1);this.tri(a,c+1,c)}return this}
 // square beam between two points
 beam(p,q,t,t2=t){const d=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]),L=d.length();d.normalize();const up=Math.abs(d.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(d,up).normalize(),w=new THREE.Vector3().crossVectors(s,d);
  const P=(o,a,b)=>[o[0]+s.x*a*t/2+w.x*b*t2/2,o[1]+s.y*a*t/2+w.y*b*t2/2,o[2]+s.z*a*t/2+w.z*b*t2/2];
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const a=c[i],b=c[(i+1)%4];this.quad(P(p,...b),P(p,...a),P(q,...a),P(q,...b))}return this}
 tube(pts,r,seg=5){for(let i=0;i<pts.length-1;i++)this.beam(pts[i],pts[i+1],r*2);return this}
 // parametric surface f(u,v)->[x,y,z]; us/vs texture scales; flip reverses facing
 surf(f,nu,nv,us=1,vs=1,flip=false,ao){const g=[];const e=1e-3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=f(u,v);const a=f(Math.max(0,u-e),v),b=f(Math.min(1,u+e),v),c=f(u,Math.max(0,v-e)),d=f(u,Math.min(1,v+e));
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const L=(Math.hypot(nx,ny,nz)||1)*(flip?-1:1);g.push(this.v(p[0],p[1],p[2],nx/L,ny/L,nz/L,u*us,v*vs,ao?ao(u,v):1))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=g[j*(nu+1)+i],b=a+1,c=a+nu+1,d=c+1;if(flip){this.tri(a,d,b);this.tri(a,c,d)}else{this.tri(a,b,d);this.tri(a,d,c)}}return this}
 // flat polygon (xz list, any winding) at height y
 poly(xz,y,up=1,s){const pts=[];for(let i=0;i<xz.length;i+=2)pts.push(new THREE.Vector2(xz[i],xz[i+1]));const f=THREE.ShapeUtils.triangulateShape(pts,[]);const b=pts.map(p=>this.v(p.x,y,p.y,0,up,0,p.x*(s||this.us),p.y*(s||this.us)));
  for(const t of f){const[a,c,d]=t,A=pts[a],C=pts[c],D=pts[d],cr=(C.x-A.x)*(D.y-A.y)-(C.y-A.y)*(D.x-A.x);(cr<0)===(up>0)?this.tri(b[a],b[c],b[d]):this.tri(b[a],b[d],b[c])}return this}
 wall(xz,y,h,closed=true){const n=xz.length/2;let ar=0;for(let i=0;i<n;i++){const j=(i+1)%n;ar+=xz[i*2]*xz[j*2+1]-xz[j*2]*xz[i*2+1]}for(let i=0;i<(closed?n:n-1);i++){const j=(i+1)%n,a=[xz[i*2],xz[i*2+1]],b=[xz[j*2],xz[j*2+1]];ar>0?this.quad([b[0],y,b[1]],[a[0],y,a[1]],[a[0],y+h,a[1]],[b[0],y+h,b[1]]):this.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]])}return this}
 sign(x,y,z,ry,w,h,r,dbl=false,t=.12){this.push(x,y,z,ry);this.quad([-w/2,0,t/2],[w/2,0,t/2],[w/2,h,t/2],[-w/2,h,t/2],r);if(dbl)this.quad([w/2,0,-t/2],[-w/2,0,-t/2],[-w/2,h,-t/2],[w/2,h,-t/2],r);this.pop();return this}
 get empty(){return!this.i.n}
 geometry(){const g=new THREE.BufferGeometry();const s=(n,b,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(b.a.slice(0,b.n),k,z));
  s('position',this.p,3);s('normal',this.n,4,true);s('aCol',this.c,4,true);s('aMat',this.m,4,false);s('uv',this.u,2);g.setIndex(new THREE.BufferAttribute(this.p.n/3<65536?new Uint16Array(this.i.view):this.i.a.slice(0,this.i.n),1));g.computeBoundingSphere();g.computeBoundingBox();return g}
 mesh(mat){const m=new THREE.Mesh(this.geometry(),mat);m.matrixAutoUpdate=false;return m}
}
export const circleXZ=(x,z,r,n,a0=0)=>{const o=[];for(let i=0;i<n;i++){const a=a0+i/n*Math.PI*2;o.push(x+Math.cos(a)*r,z+Math.sin(a)*r)}return o};
export const area=p=>{let a=0;for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;a+=p[i]*p[j+1]-p[j]*p[i+1]}return a/2};
