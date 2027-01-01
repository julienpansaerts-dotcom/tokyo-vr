// Navigation (floors, ramps, walls), local frames, distance-culled instancing, shared registries.
import * as THREE from 'three';
const G=8,key=(i,j)=>i*100003+j;
export const nav={walls:new Map(),floors:new Map(),holes:[],water:null,id:0,
 wall(x0,z0,x1,z1,y0=-1,y1=4){const w=[x0,z0,x1,z1,y0,y1,++this.id];const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/4)+1;let p;for(let k=0;k<=n;k++){const q=key(Math.floor((x0+(x1-x0)*k/n)/G),Math.floor((z0+(z1-z0)*k/n)/G));if(q!==p){let a=this.walls.get(q);a||this.walls.set(q,a=[]);a.includes(w)||a.push(w)}p=q}return w},
 unwall(w){for(const a of this.walls.values()){const i=a.indexOf(w);if(i>=0)a.splice(i,1)}},
 // oriented rectangle floor / ramp: y goes from y0 (local -z end) to y1 (local +z end)
 floor(f){const r=Math.hypot(f.hw,f.hd);for(let i=Math.floor((f.x-r)/16);i<=Math.floor((f.x+r)/16);i++)for(let j=Math.floor((f.z-r)/16);j<=Math.floor((f.z+r)/16);j++){const q=key(i,j);let a=this.floors.get(q);a||this.floors.set(q,a=[]);a.push(f)}f.c=Math.cos(f.ry);f.s=Math.sin(f.ry);return f},
 at(x,z,y,step=.7){let b=-1e9;const a=this.floors.get(key(Math.floor(x/16),Math.floor(z/16)));if(a)for(const f of a){if(f.off)continue;const dx=x-f.x,dz=z-f.z,lx=dx*f.c-dz*f.s,lz=dx*f.s+dz*f.c;if(Math.abs(lx)>f.hw||Math.abs(lz)>f.hd)continue;if(f.in&&!f.in(lx,lz))continue;const h=f.h?f.h(lx,lz):f.y0+(f.y1-f.y0)*(lz+f.hd)/(2*f.hd);if(h<=y+step&&h>b)b=h}
  if(b<0&&y>-.9&&0<=y+step){let hole=false;for(const h of this.holes){const dx=x-h.x,dz=z-h.z,lx=dx*h.c-dz*h.s,lz=dx*h.s+dz*h.c;if(Math.abs(lx)<h.hw&&lz>h.z0&&lz<h.z1){hole=true;break}}if(!hole)b=0}return b},
 push(p,r,y0,y1,inn=false){let hit=false;const gx=Math.floor(p.x/G),gz=Math.floor(p.z/G);for(let it=0;it<2;it++)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=this.walls.get(key(gx+i,gz+j));if(!a)continue;for(const w of a){if(inn&&w[7])continue;if(w[4]>y1||w[5]<y0)continue;const dx=w[2]-w[0],dz=w[3]-w[1],L=dx*dx+dz*dz;let t=((p.x-w[0])*dx+(p.z-w[1])*dz)/(L||1);t=t<0?0:t>1?1:t;const ex=p.x-w[0]-dx*t,ez=p.z-w[1]-dz*t,d=Math.hypot(ex,ez);if(d<r&&d>1e-5){p.x+=ex/d*(r-d);p.z+=ez/d*(r-d);hit=true}}}return hit}};
// local frame: +z = front, +x = right when facing the front from outside-in reversed
export class Loc{constructor(x,y,z,ry){Object.assign(this,{x,y,z,ry,c:Math.cos(ry),s:Math.sin(ry)})}
 w(lx,lz){return[this.x+lx*this.c+lz*this.s,this.z-lx*this.s+lz*this.c]}
 inv(X,Z){const dx=X-this.x,dz=Z-this.z;return[dx*this.c-dz*this.s,dx*this.s+dz*this.c]}
 v(lx,ly,lz){const[a,b]=this.w(lx,lz);return new THREE.Vector3(a,this.y+ly,b)}
 wall(a,b,c,d,y0=0,y1=3){const[p,q]=this.w(a,b),[r,s]=this.w(c,d);return nav.wall(p,q,r,s,this.y+y0,this.y+y1)}
 rect(cx,cz,w,d,y0=0,y1=3){const a=cx-w/2,b=cx+w/2,c=cz-d/2,e=cz+d/2;return[this.wall(a,c,b,c,y0,y1),this.wall(b,c,b,e,y0,y1),this.wall(b,e,a,e,y0,y1),this.wall(a,e,a,c,y0,y1)]}
 floor(cx,cz,w,d,y0,y1=y0,o={}){const[p,q]=this.w(cx,cz);return nav.floor({x:p,z:q,hw:w/2,hd:d/2,y0:this.y+y0,y1:this.y+y1,...o,ry:this.ry+(o.ry||0)})}
 sub(lx,ly,lz,ry=0){const[a,b]=this.w(lx,lz);return new Loc(a,this.y+ly,b,this.ry+ry)}
 b(batch){return batch.push(this.x,this.y,this.z,this.ry)}
 in(p,w,d,y0=-1,y1=5){const[a,b]=this.inv(p.x,p.z);return Math.abs(a)<w/2&&Math.abs(b)<d/2&&p.y>this.y+y0&&p.y<this.y+y1}}
// registries filled by the modules
export const reg={lights:[],glows:[],smoke:[],tick:[],act:[],near:[],grab:[],snd:[],paths:[]};
export const light=(x,z,col,rad,k=1)=>reg.lights.push([x,z,col,rad,k]);
export const glow=(x,y,z,col,size)=>reg.glows.push([x,y,z,col,size]);
// lazily built interiors: make() -> Object3D, shown within r
export const near=(x,y,z,r,make)=>{const n={x,y,z,r,make,o:null};reg.near.push(n);return n};
export const act=(pos,label,fn,r=.45)=>{const a={pos,label,fn,r};reg.act.push(a);return a};
// instances drawn only around the player
export class Scatter{constructor(geo,mat,data,R,root,{max=4000,cast=false,rmin=0,cell=40}={}){this.R=R;this.rm=rmin;this.b=new Map();this.cell=cell;const n=data.length;for(const d of data){const k=key(Math.floor(d[0]/cell),Math.floor(d[2]/cell));let a=this.b.get(k);a||this.b.set(k,a=[]);a.push(d)}
  const m=this.m=new THREE.InstancedMesh(geo,mat,Math.min(n,max)||1);m.frustumCulled=false;m.userData.cast=cast;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(n&&data[0][5])m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(Math.min(n,max)*3),3);m.count=0;root.add(m);this.p=new THREE.Vector3(1e9,0,0)}
 update(p){if(Math.hypot(p.x-this.p.x,p.z-this.p.z)<Math.max(9,this.R*.06))return;this.p.copy(p);const m=this.m,a=m.instanceMatrix.array,c=this.cell,R=this.R,n=Math.ceil(R/c),gx=Math.floor(p.x/c),gz=Math.floor(p.z/c),mx=m.instanceMatrix.count;let k=0;
  for(let r=0;r<=n&&k<mx;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const q=this.b.get(key(gx+i,gz+j));if(!q)continue;for(const d of q){const dd=Math.hypot(d[0]-p.x,d[2]-p.z);if(dd>R||dd<this.rm||k>=mx)continue;const s=d[4]||1,co=Math.cos(d[3])*s,si=Math.sin(d[3])*s,o=k*16;a[o]=co;a[o+1]=0;a[o+2]=-si;a[o+3]=0;a[o+4]=0;a[o+5]=s;a[o+6]=0;a[o+7]=0;a[o+8]=si;a[o+9]=0;a[o+10]=co;a[o+11]=0;a[o+12]=d[0];a[o+13]=d[1];a[o+14]=d[2];a[o+15]=1;if(m.instanceColor)m.instanceColor.setXYZ(k,...d[5]);k++}}
  m.count=k;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
export const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
