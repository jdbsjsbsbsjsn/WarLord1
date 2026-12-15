// موتور بازی سمت سرور: همان کد index.html + warlord-rules.js را بدون گرافیک در یک vm اجرا می‌کند
// تا قانون‌ها فقط یک‌جا نوشته شوند. سرور عددهای تصادفی را می‌سازد و در rn همراه دستور می‌فرستد.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

function loadScripts(dir) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const all = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const pick = mark => { const x = all.find(t => t.includes(mark)); if (!x) throw new Error('بخش «' + mark + '» در index.html پیدا نشد'); return x; };
  return [['warlord-rules.js', fs.readFileSync(path.join(dir, 'warlord-rules.js'), 'utf8')], ['game', pick('function init(')], ['net', pick('function apply0(')]]
    .map(([filename, code]) => new vm.Script(code, { filename }));
}

/* شیء بی‌اثر: جای DOM و THREE و صدا؛ هر دسترسی/فراخوانی دوباره خودش را برمی‌گرداند */
function dummy() {
  const store = new Map();
  const p = new Proxy(function () {}, {
    get(_, k) {
      if (store.has(k)) return store.get(k);
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then' || k === 'catch' || k === 'finally') return () => dummy();
      if (k === 'length') return 0;
      const c = dummy(); store.set(k, c); return c;
    },
    set(_, k, v) { store.set(k, v); return true; },
    apply: () => dummy(),
    construct: () => dummy(),
  });
  return p;
}
class Vector3 {            // تنها بخشی از THREE که در قانون‌ها اثر دارد (هدف‌گیری طلسم‌ها)
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { return this.set(this.x + v.x, this.y + v.y, this.z + v.z); }
  sub(v) { return this.set(this.x - v.x, this.y - v.y, this.z - v.z); }
  subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  addScaledVector(v, s) { return this.set(this.x + v.x * s, this.y + v.y * s, this.z + v.z * s); }
  multiplyScalar(s) { return this.set(this.x * s, this.y * s, this.z * s); }
  lerp(v, t) { return this.set(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t, this.z + (v.z - this.z) * t); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { return this.multiplyScalar(1 / (this.length() || 1)); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
}

let SCRIPTS = null;
function createGame(dir = __dirname, opt = {}) {
  SCRIPTS = SCRIPTS || loadScripts(dir);
  const timers = []; let clock = 0, tid = 0, drawn = [];
  const g = { console: { log() {}, warn() {}, error: (...a) => console.error('[engine]', ...a) } };
  g.window = g.self = g.globalThis = g;
  g.setTimeout = (fn, ms) => { timers.push({ id: ++tid, at: clock + (+ms || 0), fn }); return tid; };
  g.clearTimeout = id => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); };
  g.setInterval = () => 0; g.clearInterval = () => {};
  g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => {};
  g.addEventListener = g.removeEventListener = () => {};
  const vec = dummy();
  g.THREE = new Proxy({ Vector3 }, { get: (t, k) => (k in t ? t[k] : vec[k]) });
  for (const n of ['document', 'navigator', 'localStorage', 'sessionStorage', 'location', 'history', 'screen', 'matchMedia', 'getComputedStyle', 'Audio', 'AudioContext', 'Image', 'WebSocket', 'ResizeObserver', 'MutationObserver', 'fetch', 'CSS']) g[n] = dummy();
  g.URLSearchParams = URLSearchParams; g.URL = URL; g.innerWidth = 400; g.innerHeight = 800; g.devicePixelRatio = 1; g.performance = { now: () => clock };
  g.__rand = () => { const x = crypto.randomInt(0, 2 ** 32) / 2 ** 32; drawn.push(x); return x; };
  const ctx = vm.createContext(g);
  const run = code => vm.runInContext(code, ctx, { timeout: 2000 });
  for (const s of SCRIPTS) {
    for (let n = 0; ; n++) {
      try { s.runInContext(ctx, { timeout: 5000 }); break; }
      catch (e) { throw new Error('بارگذاری موتور ناموفق (' + s.filename + '): ' + e.stack); }
    }
  }
  // سرور مثل «دستگاه سوم» است: آنلاین، از دید بازیکن ۰، بدون رسم. opt.me فقط برای تست (شبیه‌سازی گوشی) است
  if (opt.me === undefined) run('RL=function(){return RNQ&&RNQ.length?RNQ.shift():__rand()};');
  run('renderer=null; draw=function(){if(U)zsync()}; ONLINE=true; MATCH=true; CONN=true; LOBBY=false; ME=' + (opt.me | 0) + ';');
  const flush = () => {                 // انیمیشن‌ها و حرکت خودکار احضارشده‌ها فوراً تمام می‌شوند
    for (let n = 0; timers.length && n < 5000; n++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const t = timers.shift(); clock = Math.max(clock, t.at); t.fn();
    }
  };
  return {
    /* دستور را اجرا می‌کند و عددهای تصادفی مصرف‌شده را برمی‌گرداند */
    apply(c) {
      drawn = []; g.__cmd = JSON.stringify(c);
      try { run('apply(JSON.parse(__cmd))'); flush(); }
      catch (e) { e.drawn = drawn; throw e; }   // گوشی‌ها هم باید همان عددها را بگیرند
      return drawn;
    },
    /* جلوی دستورهایی که کد بازی خودش کامل بررسی‌شان نمی‌کند */
    allowed(c) {
      if (c.a === 'dr' && c.t != null) {          // «t» بدون این بررسی می‌توانست هر مهره‌ای را مجانی روی صفحه بگذارد
        g.__cmd = JSON.stringify({ t: c.t, o: c.o });
        return run('(()=>{const {t,o}=JSON.parse(__cmd); if(phase==="play"||!DSV)return false; const d=o===ME?dsSnap():DSV[o]; return !!d && (d.unp.includes(t) || U.some(u=>u.k===t&&u.o===o))})()');
      }
      return true;
    },
    state: () => JSON.parse(run('JSON.stringify({phase, P, over: !!over, alive: [0,1].map(o => !!(U && U.some(u => u.o===o && !(u.k in SMN))))})')),
    hash: () => run('stHash()'),
    winner: () => run('over ? (() => { const lo=[0,1].find(o=>!U.some(u=>u.o===o&&!(u.k in SMN))); return lo===undefined?-1:1-lo })() : null'),
    run,
  };
}
module.exports = { createGame };

/* ---------- پنهان‌کاری مرحلهٔ انتخاب ----------
   تا شروع نبرد، دستورهای هر بازیکن فقط برای خودش فرستاده می‌شود. با شروع نبرد، اول پیشنهاد و دستورهای حریف
   و بعد دستورِ شروع‌کننده می‌رسد. mt.view[i] = همان چیزی که بازیکن i گرفته (برای بازگشت بعد از قطعی). */
const DRAFT_CMDS = new Set(['cell', 'shop', 'dr', 'to']);
const draftRandoms = () => [0, 1].map(() => Array.from({ length: 600 }, () => crypto.randomInt(0, 2 ** 32) / 2 ** 32));
function route(mt, n, c, wasDraft, isDraft, deliver) {
  const put = (i, n2, c2) => { mt.view[i].push([n2, c2]); deliver(i, n2, c2); };
  if (c.a === 'init') mt.hide = !!c.rns;          // بدون rns = پنهان‌کاری خاموش: همه‌چیز زنده برای هر دو
  if (!mt.hide) { if (c.a === 'init') mt.view = [[], []]; [0, 1].forEach(i => put(i, n, c)); return; }
  if (c.a === 'init') {
    mt.view = [[], []]; mt.held = [[], []]; mt.rns = c.rns;
    [0, 1].forEach(i => put(i, n, { ...c, rns: c.rns.map((r, j) => (j === i ? r : null)) }));
  } else if (wasDraft && isDraft) {
    if (c.o !== 0 && c.o !== 1) return;
    put(c.o, n, c); mt.held[1 - c.o].push([n, c]);
  } else {
    if (wasDraft) [0, 1].forEach(i => {
      put(i, -1, { a: 'rev', o: 1 - i, rns: mt.rns[1 - i] });
      mt.held[i].forEach(([hn, hc]) => put(i, hn, hc));
      mt.held[i] = [];
    });
    [0, 1].forEach(i => put(i, n, c));
  }
}
Object.assign(module.exports, { route, draftRandoms, DRAFT_CMDS });
