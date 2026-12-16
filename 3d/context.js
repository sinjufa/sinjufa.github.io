// 2026-11-26 周邊建模（Tim）：周邊房子＝白色量體（不上色，避免失焦）；道路、路燈、樹、斑馬線、太原車站＝照實還原。
// 資料：context.data.js（OSM © OpenStreetMap contributors，ODbL；OSM 缺的房子依 Tim 給的衛星截圖補描，樓層未知一律 4 層）。
// 座標：場景 m，x 東、z 南（-z 北）；整體依南京東路三段52巷方向轉正，本案西北角對齊 (0,-20.2)。
(function(){
const FH=3.3;                                  // 每層高
const SITE=[-0.6,-21.5,41.8,12.0];              // 本案範圍：原模型在這個框以外的周邊（舊道路、圍籬）拿掉
const inSite=(x,z)=>x>=SITE[0]&&x<=SITE[2]&&z>=SITE[1]&&z<=SITE[3];

// ---- 拿掉原模型的周邊（舊道路 Blacktop New、框外的雜項）----
function stripSiteContext(){if(!window.MODEL)return;const v=new THREE.Vector3();
 MODEL.traverse(o=>{if(!o.isMesh)return;const n=o.material.name||'';if(n!=='[Blacktop New]'&&n!=='PaletteMaterial001')return;
  const idx=o.geometry.index;if(!idx)return;const pos=o.geometry.attributes.position,q=pos.normalized?32767:1,arr=idx.array,keep=[];o.updateMatrixWorld(true);
  const w=i=>v.set(pos.getX(i)/q,pos.getY(i)/q,pos.getZ(i)/q).applyMatrix4(o.matrixWorld);
  for(let t=0;t<arr.length;t+=3){let cx=0,cz=0;for(let k=0;k<3;k++){w(arr[t+k]);cx+=v.x;cz+=v.z;}if(inSite(cx/3,cz/3))keep.push(arr[t],arr[t+1],arr[t+2]);}
  if(keep.length!==arr.length)o.geometry.setIndex(new THREE.BufferAttribute(new (arr.constructor)(keep),1));});}

// ---- 共用：把三角形累積成一個網格 ----
function Acc(){this.p=[];}
Acc.prototype.tri=function(a,b,c){this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);};
Acc.prototype.quad=function(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d);};
Acc.prototype.mesh=function(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.computeVertexNormals();return new THREE.Mesh(g,mat);};
// 平面多邊形（x,z）在高度 y，朝上
function cap(acc,P,y){const v=P.map(p=>new THREE.Vector2(p[0],p[1]));const cw=THREE.ShapeUtils.isClockWise(v);const tris=THREE.ShapeUtils.triangulateShape(v,[]);
 for(const [a,b,c] of tris){const A=[P[a][0],y,P[a][1]],B=[P[b][0],y,P[b][1]],C=[P[c][0],y,P[c][1]];
  // 法線要朝 +y：(B-A)×(C-A) 的 y 分量 = (Cz-Az)(Bx-Ax)-(Bz-Az)(Cx-Ax)… 依實際算
  const ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);if(ny>=0)acc.tri(A,B,C);else acc.tri(A,C,B);}}

// ---- 白色房子 ----
function houses(D){const near=new Acc(),far=new Acc(),eN=[],eF=[];
 for(const b of D.b){const P=b.p,h=GY+b.f*FH+0.6;let cx=0,cz=0;P.forEach(p=>{cx+=p[0];cz+=p[1];});cx/=P.length;cz/=P.length;
  const isNear=Math.abs(cx-20)<48&&Math.abs(cz)<48;const A=isNear?near:far,E=isNear?eN:eF;
  // 牆：每邊朝外
  let area=0;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];area+=a[0]*c[1]-c[0]*a[1];}
  for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];
   const q=[[a[0],GY,a[1]],[c[0],GY,c[1]],[c[0],h,c[1]],[a[0],h,a[1]]];
   if(area>0)A.quad(q[0],q[3],q[2],q[1]);else A.quad(q[0],q[1],q[2],q[3]);
   E.push(a[0],h,a[1],c[0],h,c[1], a[0],GY,a[1],a[0],h,a[1]);}
  cap(A,P,h);}
 const wm=new THREE.MeshStandardMaterial({color:0xf2f2ef,roughness:.92,metalness:0});
 const lm=new THREE.LineBasicMaterial({color:0xb9b9b4,transparent:true,opacity:.75});
 if(window.NIGHT_HOOK)NIGHT_HOOK.push(k=>{lm.opacity=.75*(1-.75*k.win);});   // 夜晚邊線調暗，免得像發光線框
 const out=[];
 for(const [A,E,sh] of [[near,eN,true],[far,eF,false]]){if(!A.p.length)continue;const m=A.mesh(wm);m.castShadow=sh&&!window.LITE;m.receiveShadow=true;S.add(m);out.push(m);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(E,3));const l=new THREE.LineSegments(g,lm);S.add(l);}
 return out;}

// ---- 道路：柏油、人行道、標線、斑馬線 ----
function ribbon(acc,pts,w,y){const h=w/2;
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;const nx=-dz/L*h,nz=dx/L*h;
  acc.quad([a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz]);}
 // 轉角補圓
 for(let i=1;i<pts.length-1;i++){const c=pts[i];for(let k=0;k<12;k++){const t0=k/12*Math.PI*2,t1=(k+1)/12*Math.PI*2;acc.tri([c[0],y,c[1]],[c[0]+Math.cos(t1)*h,y,c[1]+Math.sin(t1)*h],[c[0]+Math.cos(t0)*h,y,c[1]+Math.sin(t0)*h]);}}}
function fixUp(acc){const p=acc.p;for(let i=0;i<p.length;i+=9){const ax=p[i],az=p[i+2],bx=p[i+3],bz=p[i+5],cx=p[i+6],cz=p[i+8];
  if((bz-az)*(cx-ax)-(bx-ax)*(cz-az)<0){for(let k=0;k<3;k++){const t=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=t;}}}}
function roads(D){const asph=new Acc(),walk=new Acc(),line=new Acc();
 for(const r of D.roads){ribbon(asph,r.p,r.w,GY+0.02);
  if(r.w>=12){ribbon(walk,r.p,r.w+6,GY+0.035-0.03);
   // 中線虛線（白）
   for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);for(let s=1;s+3<L;s+=8){const t0=s/L,t1=(s+3)/L;
    ribbon(line,[[a[0]+dx*t0,a[1]+dz*t0],[a[0]+dx*t1,a[1]+dz*t1]],0.15,GY+0.03);}}}}
 // 斑馬線：沿道路方向的白條，跨整個路寬
 for(const [x,z,ang,w] of D.cross){const ux=Math.cos(ang),uz=Math.sin(ang),vx=-uz,vz=ux;
  for(let s=-w/2+.4;s<w/2-.4;s+=0.9){const cx=x+vx*s,cz=z+vz*s;ribbon(line,[[cx-ux*2,cz-uz*2],[cx+ux*2,cz+uz*2]],0.45,GY+0.03);}}
 [asph,walk,line].forEach(fixUp);
 // 顏色用線性值（這頁沒做 sRGB 轉換，hex 會偏淺）
 const L=(r,g,b)=>new THREE.Color(r,g,b);
 const ma=new THREE.MeshStandardMaterial({color:L(.055,.057,.062),roughness:.95}),mw=new THREE.MeshStandardMaterial({color:L(.30,.29,.27),roughness:.95}),ml=new THREE.MeshStandardMaterial({color:L(.85,.85,.82),roughness:.8,polygonOffset:true,polygonOffsetFactor:-2});
 for(const [A,m] of [[walk,mw],[asph,ma],[line,ml]]){if(!A.p.length)continue;const o=A.mesh(m);o.receiveShadow=true;S.add(o);}}

// ---- 路燈（Tim 2026-11-26：沿街都加；樣式照東光路街景＝高桿單彎臂）----
let LAMPM=null;
function lampMats(){if(LAMPM)return LAMPM;
 const pole=new THREE.MeshStandardMaterial({color:new THREE.Color(.42,.44,.47),metalness:.6,roughness:.4});
 const head=new THREE.MeshStandardMaterial({color:new THREE.Color(.85,.83,.78),emissive:new THREE.Color(1,.78,.5),emissiveIntensity:0});
 if(typeof EMIS!=='undefined')EMIS.push([head,1.9]);return LAMPM={pole,head};}
// face：燈臂方向（x,z）=(cos face, -sin face)
function streetLamp(x,z,face,H){H=H||9;const M=lampMats(),g=new THREE.Group();
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.13,H,8),M.pole);pole.position.y=H/2;pole.castShadow=true;g.add(pole);
 const a1=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.2,6),M.pole);a1.position.set(.42,H+.35,0);a1.rotation.z=-1.0;g.add(a1);
 const a2=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,1.4,6),M.pole);a2.position.set(1.5,H+.62,0);a2.rotation.z=-Math.PI/2+.12;g.add(a2);
 const head=new THREE.Mesh(new THREE.BoxGeometry(.75,.16,.32),M.head);head.position.set(2.3,H+.52,0);g.add(head);
 g.position.set(x,GY,z);g.rotation.y=face;S.add(g);
 if(window.glowCone)glowCone(x+Math.cos(face)*2.3,GY+H+.4,z-Math.sin(face)*2.3,H*.85,2.8,false);}
function pipJS(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
// 沿每條路放：大路（≥12 m）兩側、每 32 m；巷道一側、每 30 m。避開房子、本案、高架橋下，彼此至少 14 m
function autoLamps(D){const placed=D.lamps.map(p=>[p[0],p[1]]);const B=D.b.map(b=>b.p);let n=0;
 const ok=(x,z)=>{if(x<D.box[0]||x>D.box[2]||z<D.box[1]||z>D.box[3])return false;if(x>171&&x<212)return false;
  if(x>-1&&x<42.5&&z>-22&&z<12.5)return false;for(const p of placed)if(Math.hypot(p[0]-x,p[1]-z)<14)return false;
  for(const P of B)if(pipJS(x,z,P))return false;return true;};
 for(const r of D.roads){const big=r.w>=12,step=big?32:30,off=r.w/2+(big?3.6:.6);let carry=step/2;
  for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<1)continue;const ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
   let s=carry;for(;s<L;s+=step){const px=a[0]+ux*s,pz=a[1]+uz*s;
    for(const side of big?[1,-1]:[1]){const x=px+nx*off*side,z=pz+nz*off*side;if(!ok(x,z))continue;
     const tx=-nx*side,tz=-nz*side;streetLamp(x,z,Math.atan2(-tz,tx),big?10:8);placed.push([x,z]);n++;}}
   carry=s-L;}}
 return n;}
// ---- 樹（OSM 有標的才放）----
function tree(x,z,s){const g=new THREE.Group();const tr=new THREE.Mesh(new THREE.CylinderGeometry(.14*s,.2*s,3*s,7),new THREE.MeshStandardMaterial({color:new THREE.Color(.11,.075,.045),roughness:1}));tr.position.y=1.5*s;g.add(tr);
 const lm=new THREE.MeshStandardMaterial({color:new THREE.Color(.07,.16,.05),roughness:.95,flatShading:true});
 for(const [dx,dy,dz,r] of [[0,3.6,0,1.7],[.8,3.1,.4,1.2],[-.7,3.2,-.5,1.3],[.2,4.4,-.3,1.1]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r*s,1),lm);b.position.set(dx*s,dy*s,dz*s);g.add(b);}
 g.position.set(x,GY,z);g.rotation.y=(x*7.1+z*3.3)%6.28;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});S.add(g);}

// ---- 鐵路高架＋太原車站（2026-11-26 依 Tim 給的東光路街景重做；平面依衛星圖：高架 x 174～209，屋頂到 z≈-4）----
// 外型：清水混凝土高架＋大墩柱；月台層深灰波浪金屬屋頂（兩端上翹）、V 形鋼柱、隔音牆＋玻璃帶；
// 兩側（Tim：左側比照右側）橘鏽色斜格立面＋金色框、下方橘色飾帶；橋下玻璃站房、紅色樓梯、直式「太原車站」站牌。
// 夜間：格柵琥珀色打亮、屋頂邊緣冷白 LED 線、屋簷下暖白、站房暖光、墩柱洗牆光（都跟著黃昏／夜晚開關）。
const C3=(r,g,b)=>new THREE.Color(r,g,b);
function beam(g,a,b,t,m){const d=new THREE.Vector3().subVectors(b,a),L=d.length();const o=new THREE.Mesh(new THREE.BoxGeometry(t,t,L),m);o.position.copy(a).add(b).multiplyScalar(.5);o.lookAt(b);o.castShadow=true;g.add(o);return o;}
function gridSurf(nx,nz,fn,down){const pos=[],uv=[],idx=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/nz,p=fn(u,v);pos.push(p[0],p[1],p[2]);uv.push(u,v);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;if(down)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
function canvasTex(w,h,draw,srgb){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
function station(){const g=new THREE.Group();const X0=174,X1=209,XC=(X0+X1)/2,W=X1-X0,ZA=-170,ZB=140,DECK=GY+11;
 const em=(m,k)=>{if(typeof EMIS!=='undefined')EMIS.push([m,k]);return m;};
 const conc=new THREE.MeshStandardMaterial({color:C3(.42,.41,.39),roughness:.92}),panel=new THREE.MeshStandardMaterial({color:C3(.6,.59,.56),roughness:.85}),
  steel=new THREE.MeshStandardMaterial({color:C3(.06,.065,.075),metalness:.6,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:C3(.07,.07,.075),roughness:.8}),
  rail=new THREE.MeshStandardMaterial({color:C3(.2,.17,.14),roughness:.7,metalness:.3}),
  orange=em(new THREE.MeshStandardMaterial({color:C3(.72,.3,.07),metalness:.35,roughness:.5,emissive:C3(1,.4,.12),emissiveIntensity:0}),.22),
  gold=em(new THREE.MeshStandardMaterial({color:C3(.5,.3,.09),metalness:.6,roughness:.4,emissive:C3(1,.6,.25),emissiveIntensity:0}),.35),
  redSt=new THREE.MeshStandardMaterial({color:C3(.45,.08,.03),roughness:.6}),
  glassHall=em(new THREE.MeshStandardMaterial({color:C3(.1,.14,.18),roughness:.1,metalness:.5,transparent:true,opacity:.85,emissive:C3(1,.68,.38),emissiveIntensity:0}),.5),
  glassBand=em(new THREE.MeshStandardMaterial({color:C3(.25,.3,.33),roughness:.15,metalness:.4,transparent:true,opacity:.55,emissive:C3(1,.9,.75),emissiveIntensity:0}),.45);
 const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 // 1) 高架：大墩柱（成對）＋帽梁＋橋面＋隔音牆＋四股軌道
 const PIERS=[];for(let z=ZA+6;z<ZB;z+=22){for(const x of [XC-W/4,XC+W/4]){box(2.8,DECK-GY-2.2,3.4,conc,x,(GY+DECK-2.2)/2,z);PIERS.push([x,z]);}
  box(W,1.8,4.2,conc,XC,DECK-1.9,z);}
 box(W,1.2,ZB-ZA,conc,XC,DECK-.6,(ZA+ZB)/2);
 for(const x of [X0+.25,X1-.25])box(.5,2.4,ZB-ZA,panel,x,DECK+1.2,(ZA+ZB)/2);
 for(const tx of [X0+6,X0+11,X1-11,X1-6]){box(3.2,.25,ZB-ZA,dark,tx,DECK+.12,(ZA+ZB)/2);for(const s of [-.72,.72])box(.08,.16,ZB-ZA,rail,tx+s,DECK+.33,(ZA+ZB)/2);}
 // 2) 車站段
 const SZ0=-120,SZ1=-4,SL=SZ1-SZ0,SC=(SZ0+SZ1)/2,RX0=X0-2,RX1=X1+2;
 box(9,1.1,SL,panel,XC,DECK+.55,SC);                                         // 島式月台
 for(const x of [X0+.15,X1-.15])box(.15,2.4,SL,glassBand,x,DECK+3.6,SC);     // 隔音牆上方玻璃帶
 // 波浪屋頂：兩端上翹＋中段緩波；橫向往兩側略洩水
 const RY=DECK+8.6;const roofY=(x,z)=>{const a=Math.max(0,1-(z-SZ0)/16),b=Math.max(0,1-(SZ1-z)/16),u=(z-SZ0)/SL;return RY+4.2*a*a+3.4*b*b+.9*Math.sin(u*Math.PI*2.5)-.035*Math.abs(x-XC);};
 const pvT=canvasTex(64,256,(c,w,h)=>{c.fillStyle='#1f2c44';c.fillRect(0,0,w,h);c.strokeStyle='#7f95b3';c.lineWidth=2;for(let i=0;i<=w;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();}for(let j=0;j<=h;j+=10){c.beginPath();c.moveTo(0,j);c.lineTo(w,j);c.stroke();}},true);
 pvT.wrapS=pvT.wrapT=THREE.RepeatWrapping;
 for(const [x0,x1] of [[RX0,XC-3.5],[XC+3.5,RX1]]){const t=pvT.clone();t.needsUpdate=true;t.repeat.set((x1-x0)/4,SL/2.5);
  const m=new THREE.Mesh(gridSurf(4,120,(u,v)=>{const x=x0+(x1-x0)*u,z=SZ0+SL*v;return [x,roofY(x,z),z];}),new THREE.MeshStandardMaterial({map:t,roughness:.35,metalness:.4}));m.castShadow=true;m.receiveShadow=true;g.add(m);}
 // 中間屋脊：一排橢圓天窗（貼圖透空）
 const n=Math.round(SL/6.5);const spT=canvasTex(64,1024,(c,w,h)=>{c.fillStyle='#d9d9d4';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){c.beginPath();c.ellipse(w/2,(i+.5)*h/n,w*.4,h/n*.36,0,0,Math.PI*2);c.fill();}});
 const spine=new THREE.Mesh(gridSurf(2,120,(u,v)=>{const x=XC-3.5+7*u,z=SZ0+SL*v;return [x,roofY(XC,z)+.2,z];}),new THREE.MeshStandardMaterial({map:spT,transparent:true,alphaTest:.5,side:THREE.DoubleSide,roughness:.6}));spine.castShadow=true;g.add(spine);
 // 屋簷下（深灰，夜晚暖白）
 const soff=em(new THREE.MeshStandardMaterial({color:C3(.09,.095,.1),roughness:.7,emissive:C3(1,.88,.7),emissiveIntensity:0}),.32);
 g.add(new THREE.Mesh(gridSurf(8,120,(u,v)=>{const x=RX0+(RX1-RX0)*u,z=SZ0+SL*v;return [x,roofY(x,z)-.45,z];},true),soff));
 // 屋頂邊緣：深灰封板＋冷白 LED 線（跟著波浪）
 const led=em(new THREE.MeshStandardMaterial({color:C3(.8,.85,.9),emissive:C3(.75,.88,1),emissiveIntensity:0}),3.2);
 for(const xe of [RX0,RX1]){g.add(new THREE.Mesh(gridSurf(1,120,(u,v)=>{const z=SZ0+SL*v;return [xe,roofY(xe,z)+.1-1.5*u,z];}),new THREE.MeshStandardMaterial({color:C3(.1,.105,.115),metalness:.5,roughness:.45,side:THREE.DoubleSide})));
  led.side=THREE.DoubleSide;g.add(new THREE.Mesh(gridSurf(1,120,(u,v)=>{const z=SZ0+SL*v;return [xe+(xe<XC?-.06:.06),roofY(xe,z)-1.4-.14*u,z];}),led));}
 // 3) V 形鋼柱（兩側，每 12 m）
 for(let z=SZ0+8;z<SZ1-4;z+=12)for(const [xe,s] of [[X0,1],[X1,-1]]){const base=new THREE.Vector3(xe+s*1.2,DECK+2.4,z);
  for(const dz of [-3.2,3.2]){const zz=z+dz,xr=xe-s*.6;beam(g,base,new THREE.Vector3(xr,roofY(xr,zz)-.5,zz),.42,steel);}}
 // 4) 斜格立面（兩側）＋金色框＋橘色飾帶
 const latT=canvasTex(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#b8682f';c.lineWidth=7;for(let k=-h;k<w+h;k+=15){c.beginPath();c.moveTo(k,h);c.lineTo(k+h*.75,0);c.stroke();}},true);
 const latM=em(new THREE.MeshStandardMaterial({map:latT,color:C3(1,1,1),transparent:true,alphaTest:.35,side:THREE.DoubleSide,roughness:.55,metalness:.3,emissive:C3(1,.5,.2),emissiveMap:latT,emissiveIntensity:0}),1.25);
 const LZ0=-102,LM=7,NM=10;
 for(const [xe,s] of [[X0,-1],[X1,1]]){const yb=DECK+.4,yt=DECK+8.2,xb=xe+s*1.3;
  for(let i=0;i<NM;i++){const z0=LZ0+i*LM,z1=z0+LM,sh=LM*.45,xa=xe+s*(i%2?2.4:3.9),xc=xe+s*(i%2?3.9:2.4);   // 同向斜的平行四邊形，一凸一凹＝折板
   const P=[[xb,yb,z0],[xb,yb,z1],[xc,yt,z1+sh],[xa,yt,z0+sh]];
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([].concat(P[0],P[1],P[2],P[0],P[2],P[3]),3));geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));geo.computeVertexNormals();
   const pm=new THREE.Mesh(geo,latM);pm.castShadow=true;g.add(pm);
   const V=P.map(p=>new THREE.Vector3(p[0],p[1],p[2]));for(let k=0;k<4;k++)beam(g,V[k],V[(k+1)%4],.24,gold);
   if(window.glowCone)glowCone(xe+s*2.6,DECK+1.2,(z0+z1)/2+sh/2,7.5,3.2,true);}
  const band=box(.5,2.6,NM*LM+26,orange,xe+s*1.1,DECK+.1,LZ0+(NM*LM+26)/2-4);band.rotation.z=s*.28;
  const tip=box(.5,2.6,10,orange,xe+s*1.1,DECK+.1,LZ0+NM*LM+26-4+3.6);tip.rotation.set(0,s*.35,s*.28);}
 // 5) 橋下：玻璃站房、紅色樓梯、直式站牌
 box(W-8,5.4,44,glassHall,XC,GY+2.7,-52);box(W-7,.5,45,panel,XC,GY+5.6,-52);
 for(const [x,s] of [[XC-9,1],[XC+9,-1]]){const z0=-28,z1=-12,h=DECK-1.6-GY,L=Math.hypot(z1-z0,h);const st=box(2.2,.35,L,redSt,x,GY+h/2,(z0+z1)/2);st.rotation.x=Math.atan2(h,z1-z0);
  const st2=box(.08,1.1,L,redSt,x+s*1.1,GY+h/2+.6,(z0+z1)/2);st2.rotation.x=st.rotation.x;}
 const sgT=canvasTex(128,512,(c,w,h)=>{c.fillStyle='#f3f1ea';c.fillRect(0,0,w,h);c.fillStyle='#2b2b2b';c.font='bold 92px "Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';['太','原','車','站'].forEach((ch,i)=>c.fillText(ch,w/2,70+i*124));},true);
 const sgM=em(new THREE.MeshStandardMaterial({map:sgT,emissive:0xffffff,emissiveMap:sgT,emissiveIntensity:0}),.7);
 for(const [x,s] of [[XC-W/4-1.45,-1],[XC+W/4+1.45,1]]){const pz=PIERS.reduce((b,p)=>Math.abs(p[1]+40)<Math.abs(b+40)?p[1]:b,1e9);const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,4.4),sgM);sg.rotation.y=s*Math.PI/2;sg.position.set(x,GY+4.2,pz);g.add(sg);}
 // 6) 墩柱洗牆光（車站段，往上打）
 if(window.glowCone)for(const [x,z] of PIERS)if(z>SZ0-10&&z<SZ1+10)for(const s of [-1,1])glowCone(x+s*1.5,GY+.3,z,7,1.6,true);
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});S.add(g);}

window.buildContext=function(){const D=window.CTX;if(!D)return;stripSiteContext();houses(D);roads(D);
 // 路燈臂朝最近的道路中心
 for(const [x,z] of D.lamps){let best=null;for(const r of D.roads)for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/L)),px=a[0]+t*dx,pz=a[1]+t*dz,dd=Math.hypot(px-x,pz-z);if(!best||dd<best[0])best=[dd,px,pz];}
  streetLamp(x,z,best?-Math.atan2(best[2]-z,best[1]-x):0,10);}
 autoLamps(D);
 for(const [x,z] of D.trees)tree(x,z,1);
 station();};
})();
