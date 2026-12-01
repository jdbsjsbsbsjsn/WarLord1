/* خروجی GLB از اسکین‌های بازی. بعد از skins.js و اسکریپت‌های بازی لود شود.
   فقط وقتی آدرس صفحه ?glb داشته باشد فعال می‌شود. */
(function(){
if(!/[?&]glb\b/.test(location.search)&&!/glb\.html$/i.test(location.pathname))return;
const URL_EXP='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js/+esm';

/* همان سازندهٔ متریال mkUnit، با کیفیت کامل */
const M=(c,o)=>{o=o||{};return new (o.clearcoat!=null?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)(Object.assign({color:c,roughness:.6,emissive:0x000000},o))};

/* چیزهایی که glTF پشتیبانی نمی‌کند (هاله، خط دور، اسپرایت، نور) حذف می‌شوند */
function clean(root){
 const drop=[];
 root.traverse(o=>{
  const ms=o.material?[].concat(o.material):[];
  if(o.isSprite||o.isLight||o.isPoints||o.isLine||!o.visible||
     ms.some(m=>!m.visible||m.isShaderMaterial||m.side===THREE.BackSide||m.blending===THREE.AdditiveBlending))drop.push(o);
 });
 /* از پایین به بالا؛ اگر فرزند داشته باشد با یک گروه خالی جایگزین می‌شود */
 drop.reverse().forEach(o=>{
  if(o===root||!o.parent)return;
  if(o.children.length){const g=new THREE.Group();g.name=o.name;g.position.copy(o.position);g.quaternion.copy(o.quaternion);g.scale.copy(o.scale);while(o.children.length)g.add(o.children[0]);o.parent.add(g)}
  o.parent.remove(o);
 });
 root.traverse(o=>{
  o.userData={};
  if(o.material)[].concat(o.material).forEach(m=>m.userData={});
  if(o.geometry)o.geometry.userData={};
 });
 return root;
}

/* ضبط انیمیشن: ساعت بازی مجازی می‌شود و حرکت قطعات فریم‌به‌فریم ذخیره می‌شود */
const FPS=24, CLOTH_EVERY=3;
function bake(fig,fns){
 const ud=fig.userData, act=Object.values(ud).find(o=>o&&typeof o==='object'&&(o.atk||o.fire||o.slash||o.cast));
 const list=[['idle',4,null]];
 if(act){
  const go=ab=>()=>{ if(act.atk)act.atk(ab); else if(act.slash)act.slash(ab,0); else if(act.cast)act.cast(0); else if(ud.doj)act.fire(0,ab,0); else act.fire(ab,0) };
  list.push(['attack',2,go(false)],['ability',2.5,go(true)]);
  if(act.hurt)list.push(['hurt',1,()=>act.hurt()]);
  if(act.die)list.push(['die',2.5,()=>act.die()]); /* باید آخر باشد */
 }
 const nodes=[];fig.traverse(o=>nodes.push(o));
 const cloth=new Map();
 nodes.forEach(o=>{const a=o.isMesh&&o.geometry.attributes.position;if(a)cloth.set(o,{v:a.version,base:a.array.slice(),moved:false})});
 const realNow=performance.now; let clock=realNow.call(performance);
 performance.now=()=>clock;
 let t=10, failed=null;
 const step=()=>{clock+=1000/FPS;t+=1/FPS;fns.forEach(a=>{try{a.fn(t+a.ph)}catch(e){failed=e}})};
 const clips=[];
 try{
  for(const [name,dur,start] of list){
   for(let i=0;i<FPS*3;i++)step(); /* برگشت به حالت آرام */
   if(start)try{start()}catch(e){console.warn('action',name,e);continue}
   const n=Math.round(dur*FPS), c={name,dur,times:[],rec:nodes.map(()=>({p:[],q:[],s:[]})),m:new Map()};
   for(let f=0;f<=n;f++){
    step(); c.times.push(f/FPS);
    nodes.forEach((o,i)=>{const r=c.rec[i];r.p.push(...o.position.toArray());r.q.push(...o.quaternion.toArray());r.s.push(...(o.visible?o.scale.toArray():[0,0,0]))});
    if(f%CLOTH_EVERY===0||f===n)cloth.forEach((h,o)=>{const a=o.geometry.attributes.position;if(a.version!==h.v)h.moved=true;
     if(!c.m.has(o))c.m.set(o,[]);c.m.get(o).push({t:f/FPS,a:h.moved?a.array.slice():h.base})});
   }
   clips.push(c);
  }
 }finally{performance.now=realNow}
 if(failed)console.warn('anim',failed);
 return {nodes,cloth,clips};
}

/* بعد از clean صدا زده می‌شود تا فقط قطعات باقی‌مانده ترک بگیرند */
function makeClips(fig,{nodes,cloth,clips}){
 const alive=new Set();fig.traverse(o=>alive.add(o));
 const total=new Map();
 cloth.forEach((h,o)=>{if(h.moved&&alive.has(o))total.set(o,clips.reduce((n,c)=>n+(c.m.get(o)||[]).length,0))});
 const offset=new Map();
 total.forEach((n,o)=>{o.geometry=o.geometry.clone();const h=cloth.get(o);o.geometry.attributes.position.array.set(h.base);o.geometry.morphAttributes.position=[];o.geometry.morphTargetsRelative=false;offset.set(o,0)});
 const out=clips.map(c=>{
  const tr=[];
  nodes.forEach((o,i)=>{if(!alive.has(o))return;const r=c.rec[i];
   [['p','position',3,THREE.VectorKeyframeTrack],['q','quaternion',4,THREE.QuaternionKeyframeTrack],['s','scale',3,THREE.VectorKeyframeTrack]].forEach(([k,prop,w,T])=>{
    const v=r[k],first=[o.position,o.quaternion,o.scale]['pqs'.indexOf(k)].toArray();
    /* فقط چیزهایی که در یکی از کلیپ‌ها تغییر می‌کنند */
    if(clips.some(cc=>cc.rec[i][k].some((x,j)=>Math.abs(x-first[j%w])>1e-4)))tr.push(new T(o.uuid+'.'+prop,c.times,v))})});
  total.forEach((n,o)=>{const frames=c.m.get(o),from=offset.get(o),times=[],vals=[];
   frames.forEach((fr,j)=>{o.geometry.morphAttributes.position.push(new THREE.Float32BufferAttribute(fr.a,3));times.push(fr.t);for(let q=0;q<n;q++)vals.push(q===from+j?1:0)});
   offset.set(o,from+frames.length);tr.push(new THREE.NumberKeyframeTrack(o.uuid+'.morphTargetInfluences',times,vals))});
  return new THREE.AnimationClip(c.name,c.dur,tr);
 });
 total.forEach((n,o)=>o.updateMorphTargets());
 return out.filter(c=>c.tracks.length);
}

async function exportSkin(key){
 const {GLTFExporter}=await import(URL_EXP);
 const n0=GX.A.length;
 const fig=FIG[key](M,new THREE.Color(0x3a7bff));
 const fns=GX.A.splice(n0);
 if(!fig||!fig.children.length)throw new Error('مدل ساخته نشد (کنسول را ببین)');
 fig.name=key;
 const data=bake(fig,fns);
 /* بازگشت به حالت اول پیش از خروجی */
 const f0=data.clips[0];
 if(f0)data.nodes.forEach((o,i)=>{const r=f0.rec[i];o.position.fromArray(r.p);o.quaternion.fromArray(r.q);o.scale.fromArray(r.s);o.visible=r.s.slice(0,3).some(x=>x!==0)});
 clean(fig);
 const animations=makeClips(fig,data);
 fig.updateMatrixWorld(true);
 const buf=await new Promise((ok,no)=>new GLTFExporter().parse(fig,ok,no,{binary:true,onlyVisible:true,animations}));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([buf],{type:'model/gltf-binary'}));
 a.download=key+'.glb'; document.body.appendChild(a); a.click(); a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}

const box=document.createElement('div');
box.style.cssText='position:fixed;inset:10px auto auto 10px;z-index:2147483647;background:#111d;color:#fff;padding:10px;border-radius:8px;max-height:90vh;overflow:auto;font:14px sans-serif;direction:rtl';
const log=document.createElement('div');
const btn=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='display:block;width:160px;margin:4px 0;padding:6px;cursor:pointer';b.onclick=f;box.appendChild(b)};
const run=async k=>{log.textContent='در حال ساخت '+k+'…';try{await exportSkin(k);log.textContent='✔ '+k+'.glb'}catch(e){console.error(k,e);log.textContent='✖ '+k+': '+(e.message||e)}};
box.append('خروجی GLB');
Object.keys(FIG).forEach(k=>btn(k,()=>run(k)));
box.appendChild(log);
document.body.appendChild(box);
})();
