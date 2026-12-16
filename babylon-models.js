/* مدل‌های بومی Babylon.js — هر سازنده (scene, team) یک TransformNode برمی‌گرداند. */
(function(){
'use strict';
const B=window.BABYLON;if(!B)return;
const cache=new WeakMap();
function mat(sc,hex){
  let c=cache.get(sc);if(!c)cache.set(sc,c=new Map());
  let m=c.get(hex);
  if(!m){m=new B.StandardMaterial('bm'+hex,sc);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.08,.08,.08);c.set(hex,m)}
  return m;
}
/* ابزار ساخت قطعه؛ برای مدل‌های بعدی هم همین‌ها را استفاده کنید. */
function kit(sc,name){
  const root=new B.TransformNode(name,sc);
  const put=(m,hex,x,y,z)=>{m.parent=root;m.material=mat(sc,hex);m.position.set(x,y,z);m.isPickable=false;return m};
  return{root,
    cyl:(top,bot,h,hex,x,y,z)=>put(B.MeshBuilder.CreateCylinder('c',{diameterTop:top*2,diameterBottom:bot*2,height:h,tessellation:14},sc),hex,x,y,z),
    ball:(r,hex,x,y,z)=>put(B.MeshBuilder.CreateSphere('s',{diameter:r*2,segments:12},sc),hex,x,y,z),
    box:(w,h,d,hex,x,y,z)=>put(B.MeshBuilder.CreateBox('b',{width:w,height:h,depth:d},sc),hex,x,y,z)};
}
function alice(sc,team){
  const k=kit(sc,'alice'),W='#f1ede6',K='#1b1b21',Au='#d8aa3a',Hr='#c41230',Sk='#f0b99a';
  for(const s of[-1,1]){
    k.cyl(.16,.18,.5,K,s*.2,.43,0);k.box(.3,.12,.42,K,s*.2,.24,.07);
    k.cyl(.13,.14,.45,Sk,s*.2,.9,0);
    const arm=k.cyl(.08,.09,.72,W,s*.45,1.52,0);arm.rotation.z=s*.28;
    k.ball(.09,Sk,s*.56,1.14,0);
    k.ball(.04,K,s*.1,2.14,.27);
    const tail=k.cyl(.13,.02,.85,Hr,s*.35,1.82,-.12);tail.rotation.z=s*.3;
  }
  k.cyl(.27,.55,.55,K,0,1.22,0);          // دامن
  k.cyl(.24,.27,.5,W,0,1.68,0);           // تنه
  k.cyl(.285,.285,.09,team,0,1.46,0);     // کمربند رنگ تیم
  k.ball(.08,Au,0,1.8,.25);
  k.ball(.3,Sk,0,2.12,0);
  k.ball(.33,Hr,0,2.2,-.08);
  k.cyl(.44,.44,.05,K,0,2.45,0);k.cyl(.22,.26,.34,K,0,2.63,0);k.cyl(.265,.265,.07,Au,0,2.52,0);
  return k.root;
}
window.BJS_MODELS={ali:alice};

/* مدل Three قبلی برای لمس و تصویر کارت‌ها می‌ماند؛ در صحنه‌ی بازی مدل بومی جای آن رسم می‌شود. */
for(const key in window.BJS_MODELS){
  const old=FIG[key];
  FIG[key]=(M,team)=>{
    const g=old?old(M,team):new THREE.Group(),hex='#'+team.getHexString();
    g.userData.bjs=sc=>window.BJS_MODELS[key](sc,hex);
    return g;
  };
}
})();
