// موتور بازی روی سرور (مرحلهٔ ۱): همان منطق index.html را بدون مرورگر اجرا می‌کند.
// استفاده: const g = createGame(seed); g.command({a:'cell',x,y,s:0}); g.state()
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').split('\n');
const find = (re, from = 0) => { const i = html.findIndex((l, n) => n >= from && re.test(l)); if (i < 0) throw new Error('not found ' + re); return i; };
const a = find(/^let RS=\(Date\.now/), b = find(/^<\/script>/, a);
const c = find(/^function apply\(c\)\{/), d = find(/^function stHash\(/);
const s0 = find(/^function snapGame\(/);
// قانون گاز سمی در بلوک دیگری از index.html است
const g0 = find(/^var GAS=\{/), g1 = find(/^function gasAnim\(/);
const gasSrc = new vm.Script(html.slice(g0, g1).join('\n'));
const PRE = 'var devicePixelRatio=0;';
const gameSrc = new vm.Script(html.slice(a, b).join('\n'));
const applySrc = new vm.Script(html.slice(c, s0).concat(html.slice(s0, d + 1)).join('\n'));

// جایگزین بی‌اثر برای همهٔ چیزهای تصویری و صوتی
function stub() {
  const store = {};
  const p = new Proxy(function () {}, {
    get: (_, k) => k in store ? store[k] : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : k === 'length' ? 0 : (store[k] = stub()),
    set: (_, k, v) => (store[k] = v, true), apply: () => stub(), construct: () => stub()
  });
  return p;
}
module.exports = function createGame(seed) {
  let timers = [], id = 0, now = 0;
  const ctx = {
    console, performance: { now: () => now },
    setTimeout: (f, ms = 0) => (timers.push({ f, at: now + ms, id: ++id }), id),
    clearTimeout: i => { timers = timers.filter(t => t.id !== i); },
    setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
    addEventListener() {}, localStorage: { getItem: () => null, setItem() {} },
  };
  for (const n of ['document', 'navigator', 'location', 'THREE', 'ResizeObserver', 'Image', 'fetch', 'WebSocket', 'matchMedia', 'getComputedStyle', 'history', 'screen', 'GX', 'SFX']) ctx[n] = stub();
  ctx.document.fonts = null; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(PRE, ctx);
  gameSrc.runInContext(ctx); applySrc.runInContext(ctx); gasSrc.runInContext(ctx);
  const snap = () => vm.runInContext('snapGame()', ctx);
  vm.runInContext('draw=function(){zsync()}', ctx);
  const flush = () => { for (let n = 0; timers.length && n < 5000; n++) { timers.sort((x, y) => x.at - y.at); const t = timers.shift(); if (t.at - now > 20000) continue; now = t.at; try { t.f(); } catch (e) {} } };
  const run = s => vm.runInContext(s, ctx);
  const command = cmd => { ctx.__c = cmd; run('apply(__c)'); flush(); };
  run('ONLINE=true;MATCH=true');
  command({ a: 'init', seed });
  let cur = 0, last = [0, 0];
  // دستور شمارهٔ n از مسابقهٔ آنلاین (دقیقاً مثل حلقهٔ دستورهای مرورگر)
  const online = (c, n) => {
    run('CURN=' + cur + ';LASTS=' + JSON.stringify(last));
    command(c); cur = Math.max(cur, n);
    if (c.s === 0 || c.s === 1) last[c.s] = Math.max(last[c.s], n);
  };
  const hash = () => run('stHash()');
  // null = بازی تمام نشده؛ ۰ یا ۱ = برنده؛ -۱ = مساوی
  const winner = () => run('over?(()=>{const l=[0,1].find(o=>!U.some(u=>u.o===o&&!(u.k in SMN)));return l===undefined?-1:1-l})():null');
  const end = () => { run('endTurn(true)'); flush(); };
  return { snap, online, hash, winner, command, end, run, state: () => JSON.parse(run('JSON.stringify({phase,P,T,E,MV,over,units:U.map(u=>({k:u.k,o:u.o,c:u.c,r:u.r,hp:u.hp}))})')) };
};
