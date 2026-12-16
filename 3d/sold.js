// 2026-11-26 Tim：已售出戶（北安街 2、6、6-1、6-2 號）每扇窗、落地窗掛白色窗簾，不讓觀看。
// 對應：在售＝10(A1)、8(A2)、6-3(D2)、2-1(D5)，其餘＝已售出 → B1、B2、D1（北排）、D3（南排）。範圍取自選戶版 units.json 的 hotspot（x 西→東、z 北→南）。
// 做法：原模型玻璃材質（PaletteMaterial002、[Translucent_Resin_Crush_Gray]1）落在這四戶範圍內的三角形，改成白色百褶窗簾；夜晚透出淡淡暖光。
(function(){
const SOLD={B1:[16.5,-20.4,22.1,-7.8],B2:[22.1,-20.4,27.6,-7.8],D1:[27.6,-20.4,33.5,-7.8],D3:[27.4,-1.4,33.5,10.8]};
const GLASSN=['PaletteMaterial002','[Translucent_Resin_Crush_Gray]1'];
function pleatTex(){const c=document.createElement('canvas');c.width=128;c.height=8;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,128,0);for(let i=0;i<=4;i++){const t=i/4;gr.addColorStop(Math.min(1,t),i%2?'#d9d6cf':'#fbfaf6');}
 g.fillStyle=gr;g.fillRect(0,0,128,8);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;}
window.applySoldCurtains=function(){if(!window.MODEL)return 0;
 const mat=new THREE.MeshStandardMaterial({map:pleatTex(),roughness:.9,side:THREE.DoubleSide,emissive:new THREE.Color(1,.82,.6),emissiveIntensity:0});
 if(window.NIGHT_HOOK)NIGHT_HOOK.push(k=>{mat.emissiveIntensity=.2*k.win;});
 const inBox=(x,z)=>{for(const id in SOLD){const b=SOLD[id];if(x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3])return true;}return false;};
 const v=new THREE.Vector3(),pts=[[0,0,0],[0,0,0],[0,0,0]];let n=0;
 MODEL.traverse(o=>{if(!o.isMesh||!GLASSN.includes(o.material.name||''))return;const idx=o.geometry.index;if(!idx)return;
  const pos=o.geometry.attributes.position,q=pos.normalized?32767:1,arr=idx.array,keep=[],P=[],U=[];o.updateMatrixWorld(true);
  for(let t=0;t<arr.length;t+=3){let cx=0,cz=0;for(let k=0;k<3;k++){v.set(pos.getX(arr[t+k])/q,pos.getY(arr[t+k])/q,pos.getZ(arr[t+k])/q).applyMatrix4(o.matrixWorld);pts[k]=[v.x,v.y,v.z];cx+=v.x;cz+=v.z;}
   if(!inBox(cx/3,cz/3)){keep.push(arr[t],arr[t+1],arr[t+2]);continue;}
   // 面朝向：東西向的窗用 z 當橫向，南北向用 x；每 0.5 m 一組褶
   const ax=pts[1][0]-pts[0][0],az=pts[1][2]-pts[0][2],bx=pts[2][0]-pts[0][0],bz=pts[2][2]-pts[0][2],ay=pts[1][1]-pts[0][1],by=pts[2][1]-pts[0][1];
   const nx=ay*bz-az*by,nz=ax*by-ay*bx;const useZ=Math.abs(nx)>Math.abs(nz);
   for(const p of pts){P.push(p[0],p[1],p[2]);U.push((useZ?p[2]:p[0])*2,p[1]*.5);}n++;}
  if(P.length){o.geometry.setIndex(new THREE.BufferAttribute(new (arr.constructor)(keep),1));
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();
   const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.name='sold_curtain';S.add(m);}});
 return n;};

// 2026-11-26 Tim：夜晚「每個房間有點光逸散出來」：每扇窗外放一片柔和暖光（已售出戶掛窗簾，光較淡）。
// 窗位置：把玻璃／窗簾三角形依所在立面分群（同一面、1.4 m 內相連＝同一扇窗），往外 0.35 m 放光暈。
const UB={A1:[0.2,-20.2,15.8,-13.6],A2:[0.2,-13.6,15.8,-7.9],B1:[16.5,-20.4,22.1,-7.8],B2:[22.1,-20.4,27.6,-7.8],D1:[27.6,-20.4,33.5,-7.8],D2:[33.5,-20.4,40.3,-7.8],D3:[27.4,-1.4,33.5,10.8],D5:[33.5,-1.4,40.3,10.8]};
window.windowGlow=function(){if(!window.MODEL||typeof haloTex!=='function')return 0;const tris=[];const v=new THREE.Vector3();
 const take=(o,sold)=>{const pos=o.geometry.attributes.position,q=pos.normalized?32767:1,idx=o.geometry.index;const N=idx?idx.count:pos.count;o.updateMatrixWorld(true);
  for(let t=0;t<N;t+=3){const P=[];for(let k=0;k<3;k++){const i=idx?idx.array[t+k]:t+k;v.set(pos.getX(i)/q,pos.getY(i)/q,pos.getZ(i)/q).applyMatrix4(o.matrixWorld);P.push(v.clone());}
   const n=new THREE.Vector3().subVectors(P[1],P[0]).cross(new THREE.Vector3().subVectors(P[2],P[0]));if(n.length()<1e-6)continue;n.normalize();if(Math.abs(n.y)>.5)continue;
   tris.push({P,ax:Math.abs(n.x)>Math.abs(n.z)?'x':'z',sold});}};
 MODEL.traverse(o=>{if(o.isMesh&&GLASSN.includes(o.material.name||''))take(o,false);});
 S.children.forEach(o=>{if(o.name==='sold_curtain')take(o,true);});
 // 依立面平面（軸＋座標 0.3 m 一格）分群，再在面內用 1.4 m 距離連通
 const planes={};for(const t of tris){const c=t.P[0][t.ax];const key=t.ax+Math.round(c/.3);(planes[key]=planes[key]||[]).push(t);}
 const wins=[];
 for(const key in planes){const L=planes[key],ax=L[0].ax,ux=ax==='x'?'z':'x';const boxes=L.map(t=>{const b={u0:1e9,u1:-1e9,y0:1e9,y1:-1e9,c:0,sold:t.sold};for(const p of t.P){b.u0=Math.min(b.u0,p[ux]);b.u1=Math.max(b.u1,p[ux]);b.y0=Math.min(b.y0,p.y);b.y1=Math.max(b.y1,p.y);b.c+=p[ax]/3;}return b;});
  const used=new Array(boxes.length).fill(false);
  for(let i=0;i<boxes.length;i++){if(used[i])continue;used[i]=true;const g=Object.assign({},boxes[i]);let grew=true;
   while(grew){grew=false;for(let j=0;j<boxes.length;j++){if(used[j])continue;const b=boxes[j];if(b.u0<=g.u1+1.4&&b.u1>=g.u0-1.4&&b.y0<=g.y1+.3&&b.y1>=g.y0-.3&&Math.min(b.u1,g.u1)-Math.max(b.u0,g.u0)>-0.15){g.u0=Math.min(g.u0,b.u0);g.u1=Math.max(g.u1,b.u1);g.y0=Math.min(g.y0,b.y0);g.y1=Math.max(g.y1,b.y1);g.sold=g.sold||b.sold;used[j]=grew=true;}}}
   if(g.u1-g.u0<.4||g.y1-g.y0<.4||g.y0<GY+.2)continue;wins.push({ax,ux,c:g.c,u:(g.u0+g.u1)/2,y:(g.y0+g.y1)/2,w:g.u1-g.u0,h:g.y1-g.y0,sold:g.sold});}}
 // 往外：離所屬戶中心較遠的那一側
 const out=w=>{const x=w.ax==='x'?w.c:w.u,z=w.ax==='x'?w.u:w.c;let best=null;for(const k in UB){const b=UB[k],cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2,d=Math.hypot(x-cx,z-cz);if(!best||d<best[0])best=[d,cx,cz];}
  return w.ax==='x'?Math.sign(x-best[1])||1:Math.sign(z-best[2])||1;};
 let n=0;for(const w of wins){const s=out(w);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex(),color:w.sold?0xffd9a8:0xffc27a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));
  const x=w.ax==='x'?w.c+s*.35:w.u,z=w.ax==='x'?w.u:w.c+s*.35;sp.position.set(x,w.y,z);sp.scale.set(Math.min(7,w.w*2+.9),Math.min(6,w.h*1.8+.7),1);sp.name='win_glow';S.add(sp);
  if(typeof GLOWS!=='undefined')GLOWS.push([sp,w.sold?.13:.19]);n++;}
 return n;};

// 2026-11-26 Tim：陽台欄杆上的玻璃不用發光、不掛窗簾。
// 判斷：同一立面上連成一片的玻璃（一塊板），高度 ≤1.35 m 且底部貼樓板（±0.35 m）＝欄杆玻璃 → 移到另一個不發光的玻璃材質（不在 GLASS 名單）。
const FLOORY=[2.57,6.17,9.37,12.57,15.77,18.97,1.99,5.59,8.79,11.99,15.19,18.38];
window.splitRailGlass=function(){if(!window.MODEL)return 0;const v=new THREE.Vector3();let moved=0;
 MODEL.traverse(o=>{if(!o.isMesh||!GLASSN.includes(o.material.name||''))return;const idx=o.geometry.index;if(!idx)return;
  const pos=o.geometry.attributes.position,q=pos.normalized?32767:1,arr=idx.array;o.updateMatrixWorld(true);const T=[];
  for(let t=0;t<arr.length;t+=3){const P=[];for(let k=0;k<3;k++){v.set(pos.getX(arr[t+k])/q,pos.getY(arr[t+k])/q,pos.getZ(arr[t+k])/q).applyMatrix4(o.matrixWorld);P.push(v.clone());}
   const n=new THREE.Vector3().subVectors(P[1],P[0]).cross(new THREE.Vector3().subVectors(P[2],P[0]));const ok=n.length()>1e-6;if(ok)n.normalize();
   const ax=ok&&Math.abs(n.y)<.5?(Math.abs(n.x)>Math.abs(n.z)?'x':'z'):null;const ux=ax==='x'?'z':'x';
   T.push({t,ax,key:ax?ax+Math.round(P[0][ax]/.3):'h',u0:Math.min(...P.map(p=>p[ux])),u1:Math.max(...P.map(p=>p[ux])),y0:Math.min(...P.map(p=>p.y)),y1:Math.max(...P.map(p=>p.y))});}
  const groups={};T.forEach((r,i)=>{if(r.ax)(groups[r.key]=groups[r.key]||[]).push(i);});const rail=new Set();
  for(const key in groups){const L=groups[key],used=new Set();
   for(const i of L){if(used.has(i))continue;used.add(i);const g=[i];let b={u0:T[i].u0,u1:T[i].u1,y0:T[i].y0,y1:T[i].y1},grew=true;
    while(grew){grew=false;for(const j of L){if(used.has(j))continue;const r=T[j];if(r.u0<=b.u1+.05&&r.u1>=b.u0-.05&&r.y0<=b.y1+.05&&r.y1>=b.y0-.05){b.u0=Math.min(b.u0,r.u0);b.u1=Math.max(b.u1,r.u1);b.y0=Math.min(b.y0,r.y0);b.y1=Math.max(b.y1,r.y1);used.add(j);g.push(j);grew=true;}}}
    const h=b.y1-b.y0,onFloor=FLOORY.some(f=>b.y0>f-.15&&b.y0<f+.35);
    if(h<=1.35&&h>=.5&&onFloor)g.forEach(k=>rail.add(T[k].t));}}
  if(!rail.size)return;const keep=[],rl=[];for(let t=0;t<arr.length;t+=3)(rail.has(t)?rl:keep).push(arr[t],arr[t+1],arr[t+2]);
  o.geometry.setIndex(new THREE.BufferAttribute(new (arr.constructor)(keep),1));
  const g2=o.geometry.clone();g2.setIndex(new THREE.BufferAttribute(new (arr.constructor)(rl),1));
  const m2=o.material.clone();m2.name='RAIL_GLASS';m2.emissive=new THREE.Color(0);m2.emissiveIntensity=0;m2.onBeforeCompile=()=>{};
  const r=new THREE.Mesh(g2,m2);r.name='rail_glass';r.matrixAutoUpdate=false;r.matrix.copy(o.matrixWorld);r.matrixWorld.copy(o.matrixWorld);S.add(r);moved+=rl.length/3;});
 return moved;};
})();
