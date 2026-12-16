// 聚社區 娃娃屋視角（2026-11-23；立體室內版）。樓板高度由模型量得（單位 m，已含 GY）；D2 位置＝北排東數第一戶。
(function(){
// 2026-12-16 官網版：中英日文字（語言由 index.html 的 window.LANG 決定）
const LG=window.LANG||'zh',TX={
 zh:{unit:'戶別',floor:'樓層',ext:'外觀',roof:'屋頂',u:{D2:'6-3號',D5:'2-1號',A1:'10號'},t:{D2:'6-3號・D 戶型',D5:'2-1號・D 戶型',A1:'10號・A 戶型'},room:'室內',plan:'格局',note3:'家具配置示意，實際以合約圖說為準',note2:'格局圖對齊牆位與比例・家具為示意',v3:'立體',v2:'平面圖',loading:'載入室內模型…',fail:'室內模型載入失敗，請重新整理'},
 en:{unit:'Unit',floor:'Floor',ext:'Exterior',roof:'Roof',u:{D2:'No. 6-3',D5:'No. 2-1',A1:'No. 10'},t:{D2:'No. 6-3 · Type D',D5:'No. 2-1 · Type D',A1:'No. 10 · Type A'},room:'interior',plan:'floor plan',note3:'Furniture is illustrative; the contract drawings prevail.',note2:'Plan aligned to walls and scale; furniture is illustrative.',v3:'3D',v2:'Plan',loading:'Loading interior…',fail:'Could not load the interior. Please refresh.'},
 ja:{unit:'住戸',floor:'階',ext:'外観',roof:'屋上',u:{D2:'6-3号',D5:'2-1号',A1:'10号'},t:{D2:'6-3号・Dタイプ',D5:'2-1号・Dタイプ',A1:'10号・Aタイプ'},room:'室内',plan:'間取り',note3:'家具配置はイメージです。正式な内容は契約図面に準じます。',note2:'間取り図は壁位置・縮尺に合わせています。家具はイメージです。',v3:'立体',v2:'平面図',loading:'室内モデルを読み込み中…',fail:'室内モデルを読み込めませんでした。再読み込みしてください。'}}[LG];
const FN=f=>f.k==='RF'?TX.roof:(LG==='zh'?f.k:(LG==='ja'?f.n+'階':f.k));
const FLOORS=[{k:'1F',n:1,y:2.57},{k:'2F',n:2,y:6.17},{k:'3F',n:3,y:9.37},{k:'4F',n:4,y:12.57},{k:'5F',n:5,y:15.77},{k:'RF',n:6,name:'屋頂',y:18.97}];
// 立體室內（interior.js，搬自 D戶型室內試作）：舊檔面寬 6.00 m、模型 5.86 m → 東西向縮 0.9767；深度 12.22 m 兩邊一致
// 對位（模型實測）：樓梯東牆 x 差 2 cm；電梯、樓梯後牆在 z 方向舊檔都偏前 10～15 cm → 整組往後移 12 cm。電梯東牆仍差 16 cm（舊檔電梯較寬），小於 30 cm，不改室內
const IN={x0:33.79,z0:-20.09-0.12,sx:5.86/6,lift:.008};
let inner={},mode='3d';
const CUT=1.25;                       // 剖切高度：樓板上 1.25 m，牆會留半截，看得出房間
// D2 室內淨尺寸（模型量得）：x 33.79～39.65、z -20.09（後）～-7.87（前）；格局圖 600×1222 cm 對齊到這個框
const D2={x0:33.79,x1:39.65,z0:-20.09,z1:-7.87,wall:.15};
// 各層格局圖（Drive 原圖：平面配置圖\D戶型\日式極簡）。框＝圖面含外牆的範圍，各層以電梯中心對齊 1F
const BOUNDS={"1F":{"x0":33.643,"x1":39.797,"z0":-20.24,"z1":-7.72},"2F":{"x0":33.595,"x1":39.846,"z0":-20.27,"z1":-7.665},"3F":{"x0":33.595,"x1":39.846,"z0":-18.725,"z1":-7.8},"4F":{"x0":33.595,"x1":39.846,"z0":-19.58,"z1":-8.935},"5F":{"x0":33.595,"x1":39.846,"z0":-18.79,"z1":-8.935},"RF":{"x0":33.595,"x1":39.846,"z0":-19.65,"z1":-7.995}};
const PLANS={};FLOORS.forEach(f=>{PLANS[f.k]={b:BOUNDS[f.k],src:()=>(window.PLAN_D&&window.PLAN_D[f.k])||'plan_D_'+f.k+'.jpg',title:'D2 戶型・'+(f.name||f.k)+' 格局'};});
const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),1e5);
// 2026-11-24 寫實版：烘焙 glb 已在 Blender 切在 1.30 m 並封頂，用略高的切面（1.32），免得網頁把封頂切掉露出黑色內面
const planeR=new THREE.Plane(new THREE.Vector3(0,-1,0),1e5);
let mats=[],planMeshes={},cur=null,fly=null,ui,info;
// 2026-11-25 多戶：D2（6-3 號，原本那戶）、D5（2-1 號，D 戶型豪宅風，與 D2 前後鏡像）、A1（10 號，A 戶型日式極簡）
// 位置都由模型實測（Blender 射線量室內牆面與樓板）。D5：寬 5.60 m（x 33.72～39.32）、後牆 z 10.64、前（車庫）z -1.40；A1：正面朝西，深 x 0.68～15.64、寬 z -18.78～-13.38
const FL6=(ys)=>['1F','2F','3F','4F','5F','RF'].map((k,i)=>({k,n:i+1,y:ys[i],name:k==='RF'?'屋頂':undefined}));
const UNITS=[
 {id:'D2',btn:'6-3號',title:'D2 戶型',floors:FLOORS,prefix:'room_D_',box:D2,cam:[3,21,9]},
 {id:'D5',btn:'2-1號',title:'2-1號・D 戶型',floors:FL6([2.57,6.17,9.37,12.57,15.77,18.97]),prefix:'room_D5_',pos:{x:33.72,z:10.764-12.22,sx:5.60/6,ry:0},box:{x0:33.72,x1:39.32,z0:-1.40,z1:10.64},cam:[3,21,9]},
 {id:'A1',btn:'10號',title:'10號・A 戶型',floors:FL6([1.99,5.59,8.79,11.99,15.19,18.38]),prefix:'room_A1_',pos:{x:15.64,z:-18.78,sx:1.08,ry:-Math.PI/2},box:{x0:0.68,x1:15.64,z0:-18.78,z1:-13.38},cam:[-9,21,4]}];
let cu=UNITS[0];const GRP={};   // GRP[戶][樓層] = 該層室內群組
function waitModel(){return new Promise(r=>{const t=setInterval(()=>{if(window.MODEL&&document.getElementById('load').classList.contains('off')){clearInterval(t);r();}},120);});}
function setup(){R.localClippingEnabled=true;const set=new Set(),box=new THREE.Box3(),c=new THREE.Vector3();
 S.traverse(o=>{if(!(o.isMesh||o.isLineSegments||o.isSprite)||!o.material||o.material.isShaderMaterial)return;
  box.setFromObject(o);box.getCenter(c);if(Math.abs(c.x-20)>60||Math.abs(c.z)>60)return;   // 只剖本案與鄰宅；天空、車站不動
  (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>set.add(m));});
 mats=[...set];mats.forEach(m=>{m.clippingPlanes=[plane];m.clipShadows=true;m.userData.side0=m.side;m.needsUpdate=true;});
 // 立體室內：每層一組，放在 D2 室內框，顏色換成線性色彩（外觀頁有 sRGB 輸出，不換會偏白）
 if(window.buildDInterior){inner=buildDInterior();const seen=new Set();
  FLOORS.forEach(f=>{const g=inner[f.n];if(!g)return;g.position.set(IN.x0,f.y+IN.lift,IN.z0);g.scale.set(IN.sx,1,1);S.add(g);
   g.traverse(o=>{if(!o.material)return;if(LITE)o.castShadow=false;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(seen.has(m))return;seen.add(m);
    if(m.color)m.color.convertSRGBToLinear();m.clippingPlanes=[plane];m.clipShadows=true;m.userData.side0=m.side;m.needsUpdate=true;mats.push(m);});});});}
 // 2026-11-24 寫實版：各層整層換成 Blender Cycles 烘焙的 glb（room_D_<樓層>.glb）。局部座標與 interior.js 相同（m，x 西→東、z 後→前）
 // 有 glb 的樓層：程序畫的室內隱藏，只顯示 glb。貼圖存的是「亮度 ×0.5」再轉 sRGB，這裡用 color 2 還原，交給頁面的色調映射
 // 本機雙擊（file:）時用 room_D_<樓層>.glb.b64.js 內嵌版（window.ROOM_GLB[樓層]）
 window.ROOMS={};window.ROOMS_UP={};
 UNITS.forEach(u=>{GRP[u.id]={};u.floors.forEach(f=>{let g;
  if(u.id==='D2')g=inner[f.n];else{g=new THREE.Group();g.position.set(u.pos.x,f.y+IN.lift,u.pos.z);g.rotation.y=u.pos.ry;g.scale.set(u.pos.sx,1,1);g.visible=false;S.add(g);}
  if(g)GRP[u.id][f.k]=g;});});
 // 2026-12-16 官網版：不再一次載入 36 個 glb；選到「戶別＋樓層」才載入那一層（rooms/room_<戶>_<樓層>.glb）。
 // 切線以上的 _up.glb 自 2026-11-26 起一律隱藏，官網版不載。外觀模式只顯示已載入過的樓層家具。
}
const LOADING={};
function ensureRoom(u,f){const k=f.k,g=GRP[u.id]&&GRP[u.id][k],rk=u.id==='D2'?k:u.id+'_'+k;if(!g||window.ROOMS[rk]||LOADING[rk])return LOADING[rk];
  const add=gl=>{delete LOADING[rk];const room=gl.scene;room.traverse(o=>{if(!o.isMesh)return;const old=o.material;
    // 2026-11-25 浴室乾濕分離玻璃（GLASS_bath）：半透明、看得到後面
    if(/^GLASS/.test(o.name)||/^GLASS/.test(old.name||'')){const gm=new THREE.MeshBasicMaterial({color:0xcfe4ec,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide});
     gm.clippingPlanes=[planeR];gm.userData.side0=gm.side;mats.push(gm);o.material=gm;o.renderOrder=3;o.castShadow=false;o.receiveShadow=false;old.dispose();return;}
    const m=new THREE.MeshBasicMaterial({map:old.map,color:new THREE.Color(2,2,2)});if(m.map){m.map.encoding=THREE.sRGBEncoding;m.map.anisotropy=8;}
    m.clippingPlanes=[planeR];m.clipShadows=true;m.userData.side0=m.side;mats.push(m);o.material=m;o.castShadow=false;o.receiveShadow=false;old.dispose();});
   g.children.forEach(c=>{if(!/^room/.test(c.name))c.visible=false;});room.name='room_'+rk;g.add(room);window.ROOMS[rk]=room;if(cur)sides(true);showPlan(cur?cur.k:null);};
  LOADING[rk]=true;loadMsg(true);
  new THREE.GLTFLoader().load('rooms/'+u.prefix+k+'.glb',gl=>{add(gl);loadMsg(false);},undefined,e=>{delete LOADING[rk];console.error(e);loadMsg(false,true);});return true;}
function loadMsg(on,fail){if(!info)return;let e=info.querySelector('.ld');if(!on&&!fail){if(e&&!Object.keys(LOADING).length)e.remove();return;}
 if(!e){e=document.createElement('small');e.className='ld';info.appendChild(e);}e.textContent=fail?TX.fail:TX.loading;}
function setup2(){
 // 格局圖：每層一張，貼在該層樓板上
 FLOORS.forEach(f=>{const pl=PLANS[f.k],b=pl.b;if(!b)return;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(b.x1-b.x0,b.z1-b.z0),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.rotation.x=-Math.PI/2;m.position.set((b.x0+b.x1)/2,f.y+.012,(b.z0+b.z1)/2);m.visible=false;m.renderOrder=2;m.userData.src=pl.src();S.add(m);planMeshes[f.k]=m;});}
function planTex(m){if(m.material.map)return;const tex=new THREE.TextureLoader().load(m.userData.src);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;m.material.map=tex;m.material.needsUpdate=true;}
function showPlan(k){const isD2=cu.id==='D2',f=k&&cu.floors.find(x=>x.k===k),has3d=!!(f&&GRP[cu.id]&&GRP[cu.id][k]),flat=isD2&&(mode==='2d'||!has3d);
 Object.keys(planMeshes).forEach(n=>{const v=isD2&&!!k&&flat&&n===k;if(v)planTex(planMeshes[n]);planMeshes[n].visible=v;});
 // 外觀（k 空）：三戶有烘焙室內的樓層全部顯示（含切線以上），從窗戶看得到家具；娃娃屋模式只顯示選到那戶的那一層、不含上半
 UNITS.forEach(u=>u.floors.forEach(x=>{const g=GRP[u.id]&&GRP[u.id][x.k];if(!g)return;const rk=u.id==='D2'?x.k:u.id+'_'+x.k;
  g.visible=k?(u===cu&&!flat&&x.k===k):!!(window.ROOMS&&window.ROOMS[rk]);}));
 // 2026-11-26：外觀模式只留室內家具（含浴室玻璃）；牆、樓板、切線以上交給大樓外殼。兩套牆疊在一起對不準，會從陽台、縫隙露出淺藍／白色
 if(window.ROOMS)Object.values(window.ROOMS).forEach(r=>r.traverse(o=>{if(o.isMesh&&/_Room_Arch$/.test(o.name))o.visible=!!k;}));
 if(window.ROOMS_UP)Object.values(window.ROOMS_UP).forEach(u=>u.visible=false);}
function sides(on){mats.forEach(m=>{const s=on&&!m.transparent?THREE.DoubleSide:m.userData.side0;if(m.side!==s){m.side=s;m.needsUpdate=true;}});}
function flyTo(p,t){fly={s:performance.now(),p0:cam.position.clone(),q0:orbit.target.clone(),p1:p,q1:t};try{auto=false;document.getElementById('auto').setAttribute('aria-pressed','false');}catch(e){}}
function select(k,keep){cur=k==='ext'?null:cu.floors.find(f=>f.k===k)||null;
 ui.querySelectorAll('button[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===(cur?cur.k:'ext')));
 ui.querySelectorAll('button[data-u]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===cu.id));
 document.body.classList.toggle('doll',!!cur);
 if(!cur){plane.constant=planeR.constant=1e5;sides(false);showPlan(null);info.hidden=true;orbit.minDistance=18;flyTo(new THREE.Vector3(C.x-55,30,C.z+58),C.clone());return;}
 ensureRoom(cu,cur);plane.constant=cur.y+(cur.k==='RF'?1.4:CUT);planeR.constant=cur.y+1.32;sides(true);
 const isD2=cu.id==='D2',m2=isD2&&mode==='2d',pl=PLANS[cur.k];showPlan(cur.k);
 const sep=LG==='en'?' · ':'・',fl=FN(cur),t3=TX.t[cu.id]+sep+fl+' '+TX.room,t2=TX.t[cu.id]+sep+fl+' '+TX.plan;
 info.hidden=false;info.innerHTML='<b>'+(m2?t2:t3)+'</b><small>'+(m2?TX.note2:TX.note3)+'</small>'
  +(isD2&&inner[cur.n]?'<div class="vm" role="group" aria-label="顯示方式"><button type="button" data-m="3d" aria-pressed="'+(mode==='3d')+'">'+TX.v3+'</button><button type="button" data-m="2d" aria-pressed="'+(mode==='2d')+'">'+TX.v2+'</button></div>':'');
 info.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;const k=cur.k;showPlan(k);select(k,true);});
 if(LOADING[cu.id==='D2'?cur.k:cu.id+'_'+cur.k])loadMsg(true);
 if(keep)return;
 const narrow=matchMedia('(max-width:759.98px)').matches,bx=cu.box,cx=(bx.x0+bx.x1)/2,cz=(bx.z0+bx.z1)/2,[ox,oy,oz]=cu.cam;
 if(cu.id==='D2'){const t=new THREE.Vector3(cx,cur.y,cz+(narrow?-1.3:0));orbit.minDistance=8;
  flyTo(new THREE.Vector3(cx+(narrow?0:3),cur.y+(narrow?29:21),cz+(narrow?8:9)),t);return;}
 const t=new THREE.Vector3(cx,cur.y,cz);orbit.minDistance=8;
 if(narrow)flyTo(new THREE.Vector3(cx+ox*0.3,cur.y+oy*1.4,cz+oz*0.3+(cu.id==='A1'?0:8)),t);
 else flyTo(new THREE.Vector3(cx+ox,cur.y+oy,cz+oz),t);}
function selectUnit(id){cu=UNITS.find(u=>u.id===id)||UNITS[0];if(cu.id!=='D2')mode='3d';
 if(cur){select(cur.k);return;}
 ui.querySelectorAll('button[data-u]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===cu.id));showPlan(null);
 const bx=cu.box,c=new THREE.Vector3((bx.x0+bx.x1)/2,10,(bx.z0+bx.z1)/2);orbit.minDistance=18;
 flyTo(new THREE.Vector3(c.x+(cu.id==='A1'?-30:(cu.id==='D5'?6:8)),c.y+(cu.id==='D5'?20:16),c.z+(cu.id==='D5'?-20:(cu.id==='A1'?12:-22))),c);}
function frame(){requestAnimationFrame(frame);if(!fly)return;const t=Math.min(1,(performance.now()-fly.s)/1000),k=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
 cam.position.lerpVectors(fly.p0,fly.p1,k);orbit.target.lerpVectors(fly.q0,fly.q1,k);if(t>=1)fly=null;}
(async()=>{await waitModel();setup();setup2();
 ui=document.createElement('div');ui.className='fl';ui.setAttribute('role','group');ui.setAttribute('aria-label','樓層');
 ui.setAttribute('aria-label',TX.floor);ui.innerHTML='<div class="ug" role="group" aria-label="'+TX.unit+'"><div class="cap">'+TX.unit+'</div>'+UNITS.map(u=>'<button type="button" data-u="'+u.id+'" aria-pressed="'+(u===cu)+'">'+TX.u[u.id]+'</button>').join('')+'</div>'
  +'<div class="cap">'+TX.floor+'</div>'+[['ext',TX.ext],...FLOORS.slice().reverse().map(f=>[f.k,FN(f)])].map(([k,n])=>'<button type="button" data-k="'+k+'" aria-pressed="'+(k==='ext')+'">'+n+'</button>').join('');
 ui.querySelectorAll('button[data-k]').forEach(b=>b.onclick=()=>select(b.dataset.k));
 ui.querySelectorAll('button[data-u]').forEach(b=>b.onclick=()=>selectUnit(b.dataset.u));
 info=document.createElement('div');info.className='fi';info.hidden=true;info.setAttribute('aria-live','polite');
 document.body.append(ui,info);requestAnimationFrame(frame);
 const h=location.hash.slice(1).toUpperCase(),hm=h.match(/^(D2|D5|A1)-?(1F|2F|3F|4F|5F|RF)?$/);
 if(hm){if(hm[2]){cu=UNITS.find(u=>u.id===hm[1]);select(hm[2]);}else selectUnit(hm[1]);}else if(FLOORS.some(f=>f.k===h))select(h);})();
})();
