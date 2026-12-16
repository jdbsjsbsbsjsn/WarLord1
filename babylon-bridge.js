/* پل رسم: منطق و مدل‌ها مثل قبل با Three.js ساخته می‌شوند، ولی تصویر را Babylon.js می‌کشد.
   canvas اصلی نامرئی می‌ماند و همچنان لمس‌ها را می‌گیرد. */
(function(){
'use strict';
const B=window.BABYLON,T=window.THREE;
let box;
function report(msg){
  if(!box){box=document.createElement('div');box.style.cssText='position:fixed;left:6px;right:6px;bottom:6px;z-index:9999;background:#400c;color:#fff;font:12px monospace;padding:6px;direction:ltr;pointer-events:none;max-height:30vh;overflow:hidden';(document.body||document.documentElement).appendChild(box)}
  box.textContent=msg;
}
addEventListener('error',e=>{if(e.message)report('error: '+e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno)});
if(!B||!T){report('Babylon/Three did not load');return}

let engine,bs,cam,hemi,sun,cv,view,frame=0,failed=false;
const nodes=new Map(),mats=new Map(),texs=new Map();
const col=c=>{const k=c.clone().convertLinearToSRGB();return new B.Color3(k.r,k.g,k.b)};

function init(r){
  cv=r.domElement;view=document.createElement('canvas');
  view.style.cssText='position:absolute;pointer-events:none';
  cv.parentNode.insertBefore(view,cv);cv.style.opacity='0';
  engine=new B.Engine(view,true,{powerPreference:'high-performance'},false);
  engine.setHardwareScalingLevel(1/Math.min(devicePixelRatio||1,2));
  bs=new B.Scene(engine);bs.useRightHandedSystem=true;bs.skipPointerMovePicking=true;
  cam=new B.FreeCamera('c',new B.Vector3(0,10,10),bs);
  hemi=new B.HemisphericLight('h',new B.Vector3(0,1,0),bs);
  hemi.diffuse=B.Color3.FromHexString('#fff1dc');hemi.groundColor=B.Color3.FromHexString('#3a3128');hemi.intensity=.9;
  sun=new B.DirectionalLight('s',new B.Vector3(.35,-.8,-.45),bs);sun.diffuse=B.Color3.FromHexString('#ffeccc');sun.intensity=.8;
}
function texture(t){
  const img=t.image;if(!img||!img.width||img.complete===false)return null;
  let e=texs.get(t);
  if(!e||e.w!==img.width||e.h!==img.height){
    if(e)e.tex.dispose();
    e={tex:new B.DynamicTexture('t',{width:img.width,height:img.height},bs,true),w:img.width,h:img.height,v:-1};texs.set(t,e);
    t.addEventListener('dispose',function f(){t.removeEventListener('dispose',f);const x=texs.get(t);if(x){x.tex.dispose();texs.delete(t)}});
  }
  if(e.v!==t.version){const x=e.tex.getContext();x.clearRect(0,0,e.w,e.h);x.drawImage(img,0,0);e.tex.update(t.flipY);e.v=t.version}
  e.tex.wrapU=e.tex.wrapV=t.wrapS===T.RepeatWrapping?B.Texture.WRAP_ADDRESSMODE:B.Texture.CLAMP_ADDRESSMODE;
  e.tex.uScale=t.repeat.x;e.tex.vScale=t.repeat.y;e.tex.uOffset=t.offset.x;e.tex.vOffset=t.offset.y;
  return e.tex;
}
function material(t,kind){
  const key=t.uuid+kind;let e=mats.get(key);
  if(!e){
    const m=new B.StandardMaterial('m',bs);
    m.backFaceCulling=false;m.sideOrientation=B.Material.CounterClockWiseSideOrientation;m.specularColor=new B.Color3(.08,.08,.08);
    e={m,seen:0};mats.set(key,e);
  }
  if(e.seen===frame)return e.m;
  e.seen=frame;
  const m=e.m,add=t.blending===T.AdditiveBlending,unlit=kind!=='mesh'||t.isMeshBasicMaterial;
  const c=t.color?col(t.color):B.Color3.White(),tx=t.map?texture(t.map):null;
  if(unlit){
    m.disableLighting=true;
    /* با بافت: رنگ بافت ضرب‌در رنگ متریال */
    m.emissiveColor=tx?B.Color3.Black():c;m.emissiveTexture=tx;m.diffuseColor=B.Color3.Black();
    if(tx){tx.level=(c.r+c.g+c.b)/3}
  }else{
    m.diffuseColor=t.vertexColors?B.Color3.White():c;m.diffuseTexture=tx;
    m.emissiveColor=t.emissive?col(t.emissive).scale(t.emissiveIntensity==null?1:t.emissiveIntensity):B.Color3.Black();
  }
  const blend=t.transparent||add;
  m.opacityTexture=blend&&tx?tx:null;
  if(tx)tx.hasAlpha=blend||t.alphaTest>0;
  if(!blend&&tx&&t.alphaTest>0){m.diffuseTexture=tx;m.useAlphaFromDiffuseTexture=true}
  m.alpha=blend?Math.min(.999,t.opacity):1;
  m.alphaMode=add?B.Engine.ALPHA_ADD:B.Engine.ALPHA_COMBINE;
  m.disableDepthWrite=blend&&!t.depthWrite;
  m.pointsCloud=kind==='points';if(kind==='points')m.pointSize=5;
  return m;
}
function arr(a,size){
  if(!a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize===size)return a.array;
  const out=new Float32Array(a.count*size),get=['getX','getY','getZ','getW'];
  for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)out[i*size+j]=a[get[j]](i);
  return out;
}
function colors(g){
  const C=g.attributes.color||g.attributes.col;if(!C)return null;
  const out=new Float32Array(C.count*4),c=new T.Color();
  for(let i=0;i<C.count;i++){c.setRGB(C.getX(i),C.getY(i),C.getZ(i)).convertLinearToSRGB();out.set([c.r,c.g,c.b,C.itemSize>3?C.getW(i):1],i*4)}
  return out;
}
const verOf=g=>{const a=g.attributes;return(a.position.version||0)+':'+((a.color||a.col||{}).version||0)+':'+g.drawRange.count};
/* ظاهر وجه‌دار: هر مثلث سایهٔ کمی متفاوت می‌گیرد. خاموش کردن: ?lowpoly=0 */
const FACET=!/[?&]lowpoly=0/.test(location.search),JIT=.16;
function facet(d){
  const I=d.indices,P=d.positions,C=d.colors,U=d.uvs,pos=[],col=[],uv=[],idx=[];
  for(let i=0;i<I.length;i++){
    const v=I[i],t=(i/3)|0,h=Math.sin((t+1)*12.9898)*43758.5453,f=1+((h-Math.floor(h))-.5)*2*JIT;
    pos.push(P[v*3],P[v*3+1],P[v*3+2]);
    if(C)col.push(C[v*4]*f,C[v*4+1]*f,C[v*4+2]*f,C[v*4+3]);else col.push(f,f,f,1);
    if(U)uv.push(U[v*2],U[v*2+1]);
    idx.push(i);
  }
  d.positions=pos;d.colors=col;d.indices=idx;if(U)d.uvs=uv;
  d.normals=[];B.VertexData.ComputeNormals(pos,idx,d.normals,{useRightHandedSystem:true});
}
function build(o,n,mt){
  const g=o.geometry,P=g.attributes.position;if(!P)return false;
  const pos=arr(P,3),isPts=o.isPoints,d=new B.VertexData();
  d.positions=Array.from(pos);
  let idx=g.index?Array.from(g.index.array):Array.from({length:P.count},(_,i)=>i);
  const dr=g.drawRange;if(dr.count!==Infinity)idx=idx.slice(dr.start,dr.start+dr.count);
  if(!idx.length)return false;
  d.indices=idx;
  if(!isPts){
    if(g.attributes.normal&&!mt.flatShading)d.normals=Array.from(arr(g.attributes.normal,3));
    else{d.normals=[];B.VertexData.ComputeNormals(d.positions,idx,d.normals,{useRightHandedSystem:true})}
    if(g.attributes.uv)d.uvs=Array.from(arr(g.attributes.uv,2));
  }
  const c=(mt.vertexColors||isPts)&&colors(g);if(c)d.colors=c;
  const fc=FACET&&!isPts&&idx.length>=36&&!mt.isMeshBasicMaterial&&!mt.transparent&&!mt.map;
  if(fc)facet(d);
  d.applyToMesh(n.mesh,true);
  if(!fc&&mt.flatShading&&g.index&&!isPts)n.mesh.convertToFlatShadedMesh();
  return true;
}
function node(o){
  let n=nodes.get(o);const g=o.geometry;
  if(n&&(n.geo!==g||(!o.isSprite&&n.ver!==verOf(g)))){n.mesh.dispose();nodes.delete(o);n=null}
  if(n)return n;
  n={geo:g,mat:'',seen:0};
  const mt=Array.isArray(o.material)?o.material[0]:o.material;
  if(o.isSprite){
    n.mesh=B.MeshBuilder.CreatePlane('s',{size:1},bs);
  }else if(o.isLine){
    const P=g.attributes.position,pts=[];for(let i=0;i<P.count;i++)pts.push(new B.Vector3(P.getX(i),P.getY(i),P.getZ(i)));
    if(pts.length<2)return null;
    n.mesh=B.MeshBuilder.CreateLines('l',{points:pts},bs);n.line=true;n.ver=verOf(g);
  }else{
    n.mesh=new B.Mesh('m',bs);
    if(!build(o,n,mt)){n.mesh.dispose();return null}
    n.ver=verOf(g);
  }
  n.mesh.isPickable=false;n.mesh.alwaysSelectAsActiveMesh=true;n.mesh.hasVertexAlpha=!!o.isPoints;
  nodes.set(o,n);return n;
}
const tmp=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),camQ=new T.Quaternion(),spin=new T.Quaternion(),Z=new T.Vector3(0,0,1),shift=new T.Vector3();
const natives=new Map();
function visit(o){
  if(!o.visible)return;
  if(o.userData.bjs){
    let n=natives.get(o);
    if(!n){n={root:o.userData.bjs(bs),seen:0};n.root.rotationQuaternion=new B.Quaternion();natives.set(o,n)}
    n.seen=frame;
    o.matrixWorld.decompose(p,q,s);
    n.root.position.set(p.x,p.y,p.z);n.root.rotationQuaternion.set(q.x,q.y,q.z,q.w);n.root.scaling.set(s.x,s.y,s.z);
    return;
  }
  if((o.isMesh||o.isSprite||o.isLine||o.isPoints)&&(o.layers.mask&3)){
    const mt=Array.isArray(o.material)?o.material[0]:o.material;
    if(mt&&mt.visible!==false&&!(mt.isShaderMaterial&&!o.isPoints)){
      const n=node(o);
      if(n){
        n.seen=frame;
        if(o.isSprite){
          o.matrixWorld.decompose(p,q,s);
          spin.setFromAxisAngle(Z,mt.rotation||0);q.copy(camQ).multiply(spin);
          shift.set((.5-o.center.x)*s.x,(.5-o.center.y)*s.y,0).applyQuaternion(q);p.add(shift);
          tmp.compose(p,q,s);
        }else tmp.copy(o.matrixWorld);
        n.mesh.freezeWorldMatrix(B.Matrix.FromArray(tmp.elements));
        if(n.line){
          n.mesh.color=col(mt.color);n.mesh.alpha=mt.opacity;
        }else{
          const kind=o.isSprite?'sprite':o.isPoints?'points':'mesh',m=material(mt,kind);
          if(n.mesh.material!==m)n.mesh.material=m;
          /* خانه‌های زمین تیره، مثل فایل نمونه (رنگ انتخاب و نور خانه حفظ می‌شود) */
          const gp=o.geometry.parameters;
          if(gp&&gp.radialSegments===6&&gp.height===.34&&kind==='mesh'&&!mt.isMeshBasicMaterial){m.diffuseTexture=null;m.diffuseColor=col(mt.color).scale(.4)}
        }
        n.mesh.renderingGroupId=mt.depthTest===false?1:0;
        n.mesh.alphaIndex=o.renderOrder;
      }
    }
  }
  for(const c of o.children)visit(c);
}
function draw(r,scene,camera){
  if(!engine)init(r);
  frame++;
  if(view.width===0||view.style.width!==cv.clientWidth+'px'||view.style.height!==cv.clientHeight+'px'){
    view.style.width=cv.clientWidth+'px';view.style.height=cv.clientHeight+'px';engine.resize();
  }
  view.style.left=cv.offsetLeft+'px';view.style.top=cv.offsetTop+'px';
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  camera.getWorldQuaternion(camQ);camera.getWorldPosition(p);
  cam.position.set(p.x,p.y,p.z);
  cam.rotationQuaternion=cam.rotationQuaternion||new B.Quaternion();
  camera.getWorldDirection(s);cam.rotationQuaternion=null;cam.setTarget(new B.Vector3(p.x+s.x*10,p.y+s.y*10,p.z+s.z*10));
  cam.fov=camera.fov*Math.PI/180;cam.minZ=camera.near;cam.maxZ=camera.far;
  if(scene.background&&scene.background.isColor){const c=col(scene.background);bs.clearColor=new B.Color4(c.r,c.g,c.b,1)}
  bs.fogMode=B.Scene.FOGMODE_NONE; /* مثل فایل نمونه: بدون مه */
  visit(scene);
  for(const [o,n] of nodes)if(n.seen!==frame){n.mesh.dispose();nodes.delete(o)}
  for(const [o,n] of natives)if(n.seen!==frame){n.root.dispose();natives.delete(o)}
  if(frame%600===0)for(const [k,e] of mats)if(e.seen<frame-300){e.m.dispose();mats.delete(k)}
  engine.beginFrame();bs.render();engine.endFrame();
}

const Real=T.WebGLRenderer;
T.WebGLRenderer=function(opt){
  const r=new Real(opt),orig=r.render;
  r.render=function(scene,camera){
    if(failed||!camera.isPerspectiveCamera||!scene.fog)return orig.call(r,scene,camera);
    try{draw(r,scene,camera)}
    catch(e){failed=true;cv&&(cv.style.opacity='1');view&&view.remove();report('bridge: '+(e&&e.stack||e).toString().slice(0,400));return orig.call(r,scene,camera)}
  };
  return r;
};
})();
