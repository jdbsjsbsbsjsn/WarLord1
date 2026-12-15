/* قانون‌های مشترک گوشی و سرور (مرحلهٔ ۱: حرکت) */
const inb=(c,r)=>c>=0&&c<COLS&&r>=0&&r<ROWS;
const nb=(c,r)=>{const[q,s]=toA(c,r);return DIR.map(([a,b])=>toO(q+a,s+b)).filter(p=>inb(p[0],p[1]))};
const dist=(a,b)=>{const[q1,r1]=toA(a.c,a.r),[q2,r2]=toA(b.c,b.r),dq=q1-q2,dr=r1-r2;return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))};
const at=(c,r)=>U.find(u=>u.hp>0&&u.c===c&&u.r===r);
function reach(u){const seen={};seen[u.c+','+u.r]=0;const q=[[u.c,u.r]];
 while(q.length){const[c,r]=q.shift(),d=seen[c+','+r];if(d>=1||MV<1||u.mv<1||(u.act&&!u.fm)||u.mb||(u.k==='ikh'&&!u.rel)||u.o!==P)continue;
  nb(c,r).forEach(([x,y])=>{const k=x+','+y;if(k in seen||at(x,y)||ST.some(s=>s.c===x&&s.r===y))return;seen[k]=d+1;q.push([x,y])})}
 delete seen[u.c+','+u.r];return seen}
function canMv(u){return !over&&phase==='play'&&u.o===P&&MV>=1&&u.mv>=1&&(!u.act||u.fm)&&!u.mb&&!(u.k==='ikh'&&!u.rel)}
function canAct(){if(over||phase!=='play'||MV<1)return false;
 return U.some(u=>{if(u.o!==P||u.hp<=0)return false;if(Object.keys(reach(u)).length||swapMates(u).length)return true;
  if(u.act||u.mo)return false;if(U.some(t=>t.hp>0&&canHit(u,t)))return true;
  return !!H[u.k].c&&u.mv>=1&&E[P]>=cost(u)&&abT(u).length>0})}
const mine=()=>(!ONLINE&&!(BOTG&&P===1))||(CONN&&!LOBBY&&ME===P);
/* مرحلهٔ ۲: نوبت */
function startTurn(){try{gasSnap()}catch(e){}const m=U.filter(u=>u.o===P&&!(u.k in SMN));U.filter(u=>u.o===P).forEach(u=>{u.mo=0;u.fm=0;if(u.inv&&u.k!=='ikh'&&!u.zi)u.inv=false;if(u.zi&&u.k!=='ikh')u.zp=false;u.act=u.fr>0||u.jl>0;u.mv=u.act?0:Math.min(H[u.k].m+(sy(u,'تانک',2)?1:0),u.sl||u.sh>0?1:9);if(u.fz>0)u.mv=0;if(u.k in SMN){u.mv=0;u.act=true}
  if(sy(u,'شوالیه',2)){u.kn=u.kn||{};const th=[1,.75,.5,.25].filter(x=>u.hp<u.max*x-.5).pop();if(th&&!u.kn[th]){u.hp=Math.round(u.max*th);[1,.75,.5,.25].forEach(x=>{if(x>=th)u.kn[x]=1})}}});
 if(U.some(u=>u.o===P&&u.k==='mac'&&u.hp>0)){U.forEach(u=>{if(u.o!==P)u.hk=0});const e=U.filter(u=>u.o!==P&&!(u.k in SMN)&&!sy(u,'مشکی',2));if(e.length)e[RL()*e.length|0].hk=1}
 MV=(T<4?[3,4,5,5][T]:Math.floor(m.reduce((s,u)=>s+H[u.k].m,0)/2))+(SY[P]['پادشاه']>=2?1:0)}
function endTurn0(auto){const was=P;shopOpen=false;spl=null;try{gasHitCheck()}catch(e){}
 U.filter(u=>u.o===P&&u.k==='mac'&&u.hp>0&&u.mb&&U.some(x=>x.hp>0&&x.o!==u.o&&x.bb>0)).forEach(u=>{const f0=FXI;FXI=0;/* بدون انیمیشنِ تأخیری: نتیجه باید روی همهٔ دستگاه‌ها دقیقاً هم‌زمان و یکسان باشد */try{macBomb(u)}catch(e){console.error('macAuto',e)}finally{FXI=f0}u.d2=true;u.mb=false}); /* ماشین نبرد: پایان راند خودکار شلیک می‌کند */
 U.filter(u=>u.o===P).forEach(u=>{if(u.k==='sno')u.hp=Math.max(0,u.hp-100);if(sy(u,'مشکی',2))u.bk=Math.min(60,(u.bk|0)+(sy(u,'مشکی',4)?12:6));if(u.im>0){u.im--;if(u.im===0&&u.imu)u.hp=0}if(u.rg>0)u.rg--;if(sy(u,'اژدها',2)&&u.hp<u.max)u.hp=Math.min(u.max,u.hp+80);if(sy(u,'ساپورتر',2)&&(T>>1)%2===1)u.inv=true;if(u.fly>0)u.fly--;if(u.crit>0)u.crit--;u.weak=0;['fr','jl','sl','sh','bf','bl','fz','cu','ra','is','rt'].forEach(f=>{if(u[f]>0)u[f]--});if(u.ps>0){u.hp=Math.max(0,u.hp-20);u.ps--}if(u.wd)u.hp=Math.max(0,u.hp-40);if(!(u.bf>0)&&!u.bfp)u.bm=1;if(u.k==='ikh'){if(!u.atk)u.inv=u.zp=true;u.atk=false}});
 U.forEach(u=>{if(u.mk>0)u.mk--});if(SY[P]['کهکشان']>=2){const e=U.filter(x=>x.hp>0&&x.o!==P&&!x.inv);if(e.length){const x=e[RL()*e.length|0];x.hp=Math.max(0,x.hp-200)}}P=1-P;T++;try{gasRound()}catch(e){}zoneTick();startTurn();sel=null;mode='mv';msg=(auto?'حرکت‌های '+NM[was]+' تمام شد. ':'')+'نوبت '+NM[P]+'.'+(GAS.msg||'');GAS.msg='';after()}
function endTurn(auto){if(smnRun(auto))return;endTurn0(auto)}
function zoneTick(){for(let i=ZN.length-1;i>=0;i--)if(ZN[i].until<=T){zoneRm(ZN[i]);ZN.splice(i,1)}zsync()}
function swapMates(u){return canMv(u)?U.filter(x=>x.hp>0&&x.o===u.o&&x!==u&&dist(u,x)===1&&!(x.k in BLD)&&x.k!=='bld_dr'&&!(x.k==='ikh'&&!x.rel)):[]}
function cost(u){return Math.max(0,(u.k==='mac'&&u.mb?2:H[u.k].c)-(sy(u,'ساچمه',2)?1:0))}
const canHit=(a,t)=>t.o!==a.o&&(a.k!=='ikh'||a.rel)&&rng(a,t)&&!t.inv&&!(t.fly>0&&H[a.k].r===1&&!['gq','fd','ft'].includes(a.k))&&(a.k!=='mak'||a.ammo>0)&&(a.k!=='gq'||a.sh2>0)&&a.mv>0&&MV>0&&near(a,t);
/* مرحلهٔ ۳: حمله و دمیج */
function hit(a,t,d){if(t.im>0)return 0;if(t.ar>0&&a.o!==t.o){t.ar=0;return 0}
 if(a.o!==t.o){if(!CAB)d+=sy(a,'سرخ',4)?160:sy(a,'سرخ',2)?80:0;if(sy(t,'مبارز',4))d*=.6;
  const sm=sy(a,'سامورایی',4)?2:sy(a,'سامورایی',2)?1.5:0;if(!CAB&&sm&&RL()<1/3)d*=sm;
  if(!CAB){if(sy(a,'شکارچی',4)&&t.hp<t.max/2)d*=1.46;else if(sy(a,'شکارچی',2)&&t.hp<t.max/2)d*=1.23}
  d*=(CAB?1:(1+(a.bk|0)/100)*(a.al||1))*(a.rg>0?1.3:1)}
 if(a.weak||a.cu>0)d*=.5;if(a.ra>0)d*=1.25;if(t.wd===1&&a.o!==t.o){d*=1.25;t.wd=2}if(t.is>0){d*=.05;if(a.o!==t.o&&a.hp>0)a.hp=Math.max(0,a.hp-50)}if(t.mk>0)d*=1.25;if(t.k==='med'&&d>0)t.sn=Math.min(6,(t.sn|0)+1);if(a.bf>0||a.bfp)d*=a.bm;if(a.dm)d*=a.dm;if(a.crit>0&&RL()<.5)d*=2;if(t.sh>0)d*=(t.k==='mus'?.3:.1);d=Math.round(d);if(t.shd>0&&a.k!=='mak'){const ab=Math.min(t.shd,d);t.shd-=ab;d-=ab}const actual=Math.min(t.hp,d);t.hp=Math.max(0,t.hp-d);if(a.o!==t.o&&sy(a,'شوالیه',4))a.hp=Math.min(a.max,a.hp+Math.round(actual*.25));
 if(t.hp<=0&&sy(t,'راهب',3)&&!t.imu){t.imu=1;t.hp=1;t.im=(P===t.o?4:3)}
 if(t.hp<=0&&sy(t,'ربات',2)&&!t.dd2){t.dd2=1;U.filter(x=>x.hp>0&&x.o!==t.o&&dist(t,x)===1).forEach(x=>x.hp=Math.max(0,x.hp-Math.round(t.max*.4)))}
 if(t.hp<=0&&!t.dd){if(t.k==='bud'&&a.o!==t.o){t.dd=1;boom(t)}if(t.k==='fd'){t.dd=1;U.filter(x=>x.hp>0&&x!==t&&x.o!==t.o&&dist(t,x)===1).forEach(x=>x.hp=Math.max(0,x.hp-800))}}
 return d}
function attack0(a,t){
 if(MS[a.k]){const r=volley(a,...MS[a.k]);a.act=true;a.mv=0;MV--;msg=H[a.k].n+': '+Object.entries(r).map(([k,v])=>H[k].n+' '+v).join('، ');after();return}
 {const w=U.filter(x=>x.hp>0&&x.o!==a.o&&canHit(a,x));if(w.length&&!sy(a,'مبارز',2))t=w[RL()*w.length|0]}
 if(a.k==='jal'){U.filter(x=>x.hp>0&&x.o!==a.o&&dist(a,x)===1&&!x.fly).forEach(x=>hit(a,x,300));return fin(a,'جلاد چرخید و همهٔ دشمنان کنارش را زد.')}
 if(a.k==='ft'){chain(a,t).forEach((x,i)=>hit(a,x,[240,180,120][i]));return fin(a)}
 if(a.k==='bud'){const s=ld(a,t);U.filter(x=>x.hp>0&&x.o!==a.o&&ld(a,x)===s&&dist(a,x)<=6).forEach(x=>hit(a,x,240));return fin(a)}
 if(a.k==='mac'){if(a.mb){const e=U.filter(x=>x.hp>0&&x.o!==a.o&&!x.inv);for(let i=0;i<4&&e.length;i++){const x=e[RL()*e.length|0];x.bb=(x.bb||0)+1}return fin(a,'ماشین نبرد ۴ بمب چسباند.')}
  if(dist(a,t)===1){zep(a,t,[400,200]);return fin(a)}
  for(let i=0;i<20;i++){let x=t;if(dist(a,t)<5&&RL()<.5){const b=U.filter(y=>y.hp>0&&y.o!==a.o&&ld(a,y)===ld(a,t)&&dist(a,y)>dist(a,t)&&dist(a,y)<=5).sort((p,q)=>dist(a,p)-dist(a,q))[0];if(b)x=b}hit(a,x,20)}return fin(a)}
 if(a.k==='gq'){a.sh2--;if(a.fire){zep(a,t,[900,450]);return fin(a)}}
 if(a.k==='mak'){a.ammo--;if(a.ok>=5||RL()<1/6){a.ok=0;a.ammo=6;t=a}else a.ok++}
 const d=hit(a,t,base(a,t));let ex='';
 if(a.k==='raf'){const D=dist(a,t),[q1,r1]=toA(a.c,a.r),[q2,r2]=toA(t.c,t.r);[200,100].forEach((v,i)=>{const f=(D+i+1)/D,[c,y]=toO(...cr(q1+(q2-q1)*f,r1+(r2-r1)*f)),x=inb(c,y)&&at(c,y);if(x&&x.o!==a.o){hit(a,x,v);ex+=' و '+v+' به '+H[x.k].n}})}
 if(a.k==='bri'&&t.hp>0&&!sy(t,'مشکی',2))t.weak=1;
 if(a.k==='and')a.chg=Math.min(2000,a.chg+d);if(a.k==='mar'&&t!==a&&t.hp<=0&&!(t.k in SMN)&&!(t.k in TROOPS))a.bonus+=180;
 if(a.k==='ske'&&RL()<.5){const[q1,r1]=toA(a.c,a.r),[q2,r2]=toA(t.c,t.r),[c,w]=toO(2*q2-q1,2*r2-r1),v=inb(c,w)&&at(c,w);if(v&&v.o!==a.o)hit(a,v,H.ske.d/2)}
 if((a.k==='ik'||a.k==='iw')&&t.hp>0&&!sy(t,'سرخ',2))t.sl=1;
 if(sy(a,'انجماد',2)&&t.hp>0&&!sy(t,'سرخ',2)&&RL()<2/3)t.fr=1;
 if(a.k==='med'&&!sy(t,'مشکی',2)&&RL()<(a.sn|0)/6)t.ps=2;
 if(a.k==='dw'){window.DWSPL=1;try{U.filter(x=>x.hp>0&&x.o!==a.o&&x!==t&&dist(t,x)===1).forEach(x=>hit(a,x,d))}finally{window.DWSPL=0}}
 if(a.k==='dn')a.sc=(a.sc|0)+1;
 if(a.k==='dk'){const f=(a.kc|0)>=3||RL()<.5;a.kc=f?0:(a.kc|0)+1;if(f&&t.hp>0){const[q1,r1]=toA(a.c,a.r),[q2,r2]=toA(t.c,t.r),[c,w]=toO(2*q2-q1,2*r2-r1);if(t.k in BLD||t.k==='bld_dr'){}else if(inb(c,w)&&fr(c,w)){t.c=c;t.r=w}else{try{dkBlocked(a,t)}catch(e){}}}}
 if(a.k==='ear'){const s=ST.filter(z=>z.o===a.o);s.forEach(z=>z.heal=Math.min(z.max,z.heal+H.ear.d/s.length))}
 if(a.k==='eld'){const w=U.filter(x=>x.o===a.o&&x!==a&&x.hp>0&&x.hp<x.max&&dist(a,x)<=2).sort((p,q)=>p.hp/p.max-q.hp/q.max)[0];if(w)w.hp=Math.min(w.max,w.hp+250)}
 a.act=true;a.mv=0;MV--;msg=H[a.k].n+' به '+H[t.k].n+' '+d+' آسیب زد'+ex+'.';after()}
function attack(a,t){if(a.k==='ikh'){a.inv=false;a.zp=false;a.atk=true}const mv0=a.mv,M0=MV;attack0(a,t);if(a.hp>0&&a.act){
 if(sy(a,'کریسدور',4)&&RL()<.5){a.act=false;a.mv=mv0;MV=M0;msg+=' — حملهٔ مجدد!'}else if(sy(a,'کریسدور',2)){a.fm=1;a.mv=Math.max(0,mv0-1)}draw()}}
function after(){zsync();U.forEach(u=>{if(u.imu&&u.im>0&&u.hp<1)u.hp=1});
 minerBlast();maidenDeaths();bldAfter();U.filter(u=>u.hp<=0&&!(u.k in SMN)).forEach(u=>{if(!(u.k in TROOPS))D[u.o]++;if(u.k==='mak')say('But I was the queen',0,'mak');if(sy(u,'پادشاه',3))U.filter(x=>x.o===u.o&&x.hp>0).forEach(x=>x.rg=2);if(!(u.k in TROOPS)&&u.k!=='ear'&&SC[u.o]<3&&U.some(x=>x.hp>0&&x.k==='ear'&&x.o===u.o)){SC[u.o]++;ST.push({k:u.k,o:u.o,c:u.c,r:u.r,heal:0,max:u.max,used:u.used})}});
 U.filter(u=>u.hp<=0&&!(u.k in SMN)&&!(u.k in TROOPS)).forEach(u=>DX[u.o].push(u));U=U.filter(u=>u.hp>0);
 [0,1].forEach(o=>{const n=SY[o]['اشرافی']|0,p=n>=6?1.8:n>=4?.9:n>=2?.3:0,al=U.filter(u=>u.o===o&&sy(u,'اشرافی',2));if(p&&al.length===1&&!al[0].alx){const u=al[0];u.alx=1;u.max=Math.round(u.max*(1+p));u.hp=Math.round(u.hp*(1+p));u.al=1+p}});if(sel&&!U.includes(sel))sel=null;mode='mv';
 const lost=[0,1].find(o=>!U.some(u=>u.o===o&&!(u.k in SMN)&&!u.cvk));
 if(lost!==undefined){over=true;msg='🏆 بازیکن '+NM[1-lost]+' برنده شد!'}
 draw()}
function chain(a,t){const p=[t],nn=x=>U.filter(z=>z.hp>0&&z.o!==a.o&&dist(x,z)===1);for(let i=0;i<2;i++){const c=nn(p[p.length-1]).filter(z=>!p.includes(z)).sort((x,y)=>y.hp-x.hp||nn(y).length-nn(x).length);if(!c.length)break;p.push(c[0])}return p}
function fin(a,m){a.act=true;a.mv=0;MV--;msg=m||H[a.k].n+' ضربه زد.';after()}
function volley(a,n,dm){const r={};for(let i=0;i<n;i++){const v=U.filter(x=>x.hp>0&&x.o!==a.o&&!x.inv&&dist(a,x)<=H[a.k].r&&!(x.fly>0&&H[a.k].r===1));if(!v.length)break;const m=Math.min(...v.map(x=>dist(a,x))),w=v.filter(x=>dist(a,x)===m),x=w[RL()*w.length|0];r[x.k]=(r[x.k]||0)+hit(a,x,dm)}return r}
