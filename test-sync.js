// تست همگامی: سرور + دو «گوشی» شبیه‌سازی‌شده بازی‌های تصادفی می‌کنند؛ وضعیت هر سه باید یکی بماند
const {createGame,route,draftRandoms,DRAFT_CMDS}=require('./engine');
const R=n=>Math.random()*n|0, pickOne=a=>a[R(a.length)];
const full=g=>g.run('JSON.stringify([phase==="play"?"p":DSV&&DSV.map((d,i)=>(i===ME?dsSnap():d)).map(d=>d&&[d.phase,d.DR&&[d.DR.offer,d.DR.picks,d.DR.bo],d.unp]),phase==="play"?P:0,T,E,MV,over,U.map(u=>Object.entries(u).filter(([k,v])=>typeof v!=="object").sort()),ST,SP,TP,(ZN||[]).map(z=>[z.cells,z.until])])');
// در مرحلهٔ انتخاب، هر گوشی فقط باید دربارهٔ خودش با سرور یکی باشد
const draftView=(g,o)=>g.run('(()=>{const o='+o+',d=o===ME?dsSnap():DSV[o];return JSON.stringify([d.phase,d.DR.offer,d.DR.picks,d.DR.bo,d.unp,TP[o],SP[o],U.filter(u=>u.o===o).map(u=>[u.k,u.c,u.r])])})()');
const GAMES=+process.argv[2]||20; let cmds=0,finished=0,played=0,bad=0; const used={};
for(let n=0;n<GAMES;n++){
  const srv=createGame(), cl=[createGame(__dirname,{me:0}),createGame(__dirname,{me:1})];
  const mt={}; let ln=0;
  // مثل server.js: هر گوشی فقط چیزی را می‌گیرد که سرور برایش می‌فرستد
  const send=(c)=>{
    const draft=()=>ln>0&&srv.state().phase!=='play', was=draft();
    if(was&&!DRAFT_CMDS.has(c.a))return true;
    if(c.a==='init')c={...c,rns:draftRandoms()};
    c={...c,rn:srv.apply(c)};ln++;const now=draft();
    route(mt,ln-1,c,was,now,(i,n,c2)=>cl[i].apply(JSON.parse(JSON.stringify(c2))));
    cmds++;used[c.a]=(used[c.a]||0)+1;
    for(let i=0;i<2;i++){
      const a=now?draftView(srv,i):full(srv), b=now?draftView(cl[i],i):full(cl[i]);
      if(a!==b){let k=0;while(a[k]===b[k])k++;console.log('ناهمگام! بازی',n,'گوشی',i,JSON.stringify(c).slice(0,100),'\n سرور:',a.slice(k-80,k+80),'\n گوشی:',b.slice(k-80,k+80));return false}
      if(!now&&srv.hash()!==cl[i].hash()){console.log('هش متفاوت بازی',n,'گوشی',i);return false}
      // تا قبل از نبرد، گوشی هیچ مهره‌ای از حریف ندارد
      if(now&&cl[i].run('U.some(u=>u.o!==ME)||TP[1-ME].length||SP[1-ME].length')){console.log('نشت انتخاب حریف! گوشی',i);return false}
    }
    return true};
  try{
    if(!send({a:'init',seed:R(1e9)}))throw 0;
    for(let i=0;i<150&&srv.state().phase!=='play';i++){
      const o=R(2), offer=JSON.parse(srv.run('JSON.stringify((DSV&&DSV['+o+']&&DSV['+o+'].DR&&DSV['+o+'].DR.offer)||[])'));
      const x=Math.random();
      const c= x<.45&&offer.length?{a:'dr',k:pickOne(offer)} : x<.55?{a:'dr',x:'fin'} : x<.63?{a:'dr',x:'r'} : x<.68?{a:'dr',x:'ok'} : x<.8?{a:'cell',x:R(6),y:R(8)}
        : x<.9?{a:'shop',k:pickOne(JSON.parse(srv.run('JSON.stringify([...Object.keys(SPELLS),...Object.keys(TROOPS)])')))} : x<.93?{a:'dr',x:'bld',k:srv.run('(DSV&&DSV['+o+']&&DSV['+o+'].DR&&DSV['+o+'].DR.bo||[null])[0]')} : null;
      if(c&&!send({...c,o,s:o}))throw 0;
    }
    for(const o of [0,1])if(srv.state().phase!=='play')if(!send({a:'to',o,s:o}))throw 0;
    played+=srv.state().phase==='play';
    for(let i=0;i<900&&!srv.state().over&&srv.state().phase==='play';i++){
      const P=srv.state().P, q=JSON.parse(srv.run('JSON.stringify({mine:U.filter(u=>u.o===P&&u.hp>0).map(u=>[u.c,u.r]),all:U.map(u=>[u.c,u.r]),reach:sel?Object.keys(reach(sel)):[],ab:sel?abT(sel).map(t=>[t.c,t.r]):[],sp:SP[P],spl})'));
      const x=Math.random(); let c;
      const cell=p=>({a:'cell',x:p[0],y:p[1]});
      if(q.spl){const k=q.spl,cx=R(6),cy=R(8);c=Math.random()<.2?{a:'spc'}:JSON.parse(srv.run('(()=>{const p=V3('+cx+','+cy+');return JSON.stringify({a:"cast",k:'+JSON.stringify(k)+',x:'+cx+',y:'+cy+',pt:[p.x,p.y,p.z],cells:SPELLS['+JSON.stringify(k)+'].t?cellsFor(SPELLS['+JSON.stringify(k)+'].t,'+cx+','+cy+',p):[]})})()'))}
      else if(x<.3&&q.mine.length)c=cell(pickOne(q.mine)); else if(x<.55&&q.reach.length)c=cell(pickOne(q.reach).split(',').map(Number)); else if(x<.75&&q.all.length)c=cell(pickOne(q.all));
      else if(x<.83)c={a:'ab'}; else if(x<.88&&q.ab.length)c=cell(pickOne(q.ab)); else if(x<.9&&q.sp.length)c={a:'shop',k:pickOne(q.sp)}; else if(x<.92)c=cell([R(6),R(8)]); else c={a:'end'};
      if(c.a==='end'){ if(srv.run('canAct()')&&Math.random()<.9)continue; if(srv.run('canAct()'))continue }
      if(!send({...c,s:P}))throw 0;
    }
    finished+=srv.state().over;
  }catch(e){bad++; if(e!==0)console.log('خطا بازی',n,e.stack.split('\n').slice(0,6).join('\n'));}
}
console.log({GAMES,played,finished,bad,cmds,used});
process.exit(bad?1:0);
