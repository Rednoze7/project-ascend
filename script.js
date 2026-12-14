'use strict';
/* =====================================================================
   PROJECT ASCEND - personal fitness dashboard (vanilla JS, localStorage)
   Sections: 1 config/programme | 2 storage | 3 helpers | 4 calculations
             5 charts | 6 UI blocks | 7 views | 8 events | 9 start
   Data shape (one JSON blob in localStorage):
     { goal: proteinGoal, days: { "YYYY-MM-DD": {
         x:{exerciseId:{done,weight,sets,reps,dist,time,dur,notes}},
         p:{b,l,d,s}, sl:{h,q}, bw, water, notes } } }
   Exercise history is simply read back from every saved day, so it is permanent.
   ===================================================================== */

/* ---------- 1. CONFIG & FIXED PROGRAMME ---------- */
const KEY = 'projectAscend.v1';
const GREEN = 100;      // day colour: green at/above this completion %
const YELLOW = 40;      // yellow at/above this, red below
const STREAK_MIN = 80;  // a day counts toward streak / consistency at/above this %
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Exercise library. Each line: Category|default type|names (a name can end in :w :b :d or :t to override the type)
// Types: w = weights (weight, sets, reps), b = bodyweight (sets, reps or duration), d = distance (distance, time, speed), t = time (duration)
const LIBSRC = `Chest|w|Barbell Bench Press,Incline Barbell Bench Press,Decline Bench Press,Dumbbell Bench Press,Incline Dumbbell Press,Machine Chest Press,Incline Machine Chest Press,Dumbbell Fly,Cable Fly,Pec Deck,Push-ups:b,Incline Push-ups:b,Decline Push-ups:b,Diamond Push-ups:b,Dips:b
Back|w|Lat Pulldown,Wide-Grip Lat Pulldown,Seated Cable Row,Seated Row,Barbell Row,Dumbbell Row,T-Bar Row,Chest-Supported Row,Machine Row,Deadlift,Rack Pull,Shrugs,Reverse Fly,Face Pulls,Straight-Arm Pulldown,Assisted Pull-ups,Pull-ups:b,Chin-ups:b,Inverted Row:b,Back Extensions:b,Superman:b
Shoulders|w|Barbell Overhead Press,Dumbbell Shoulder Press,Machine Shoulder Press,Arnold Press,Lateral Raises,Front Raises,Cable Lateral Raise,Rear Delt Fly,Upright Row,Pike Push-ups:b
Biceps|w|Barbell Curl,Dumbbell Bicep Curls,Hammer Curls,Preacher Curl,Incline Dumbbell Curl,Cable Curl,Concentration Curl,EZ-Bar Curl
Triceps|w|Rope Triceps Pushdown,Triceps Pushdown,Overhead Triceps Extension,Skull Crushers,Close-Grip Bench Press,Triceps Kickbacks,Bench Dips:b
Forearms and Grip|w|Wrist Curls,Reverse Wrist Curls,Farmer's Carries,Dead Hang:t
Legs|w|Barbell Squat,Goblet Squats,Front Squat,Smith Machine Squat,Hack Squat,Leg Press,Bulgarian Split Squat,Walking Lunges,Reverse Lunges,Dumbbell Step-ups,Dumbbell Romanian Deadlift,Barbell Romanian Deadlift,Stiff-Leg Deadlift,Leg Extension,Seated Leg Curl,Lying Leg Curl,Standing Calf Raises,Seated Calf Raises,Hip Adduction Machine,Hip Abduction Machine,Sumo Squat,Bodyweight Squats:b,Jump Squats:b,Step-ups:b,Box Jumps:b,Nordic Curl:b,Wall Sit:t
Glutes|w|Hip Thrust,Cable Kickback,Good Mornings,Glute Bridges:b,Single-Leg Glute Bridge:b,Donkey Kicks:b,Fire Hydrants:b,Frog Pumps:b
Core|b|Plank,Side Plank,Dead Bugs,Bird Dogs,Crunches,Bicycle Crunches,Russian Twists,Leg Raises,Hanging Knee Raises,Hanging Leg Raises,Ab Wheel Rollout,Mountain Climbers,Flutter Kicks,V-Ups,Sit-ups,Reverse Crunch,Single-leg Balance,Hollow Hold:t,Cable Crunch:w,Pallof Press:w,Woodchopper:w,Core Circuit:t
Cardio|d|Treadmill,Treadmill Run,Treadmill Walk,Incline Treadmill Walking,Moderate Steady Cardio,Controlled Faster Intervals,Running Intervals,Sprint Intervals,Outdoor Run,Outdoor Walk,Stationary Cycling,Outdoor Cycling,Assault Bike,Rowing Machine,Elliptical,Stair Climber,Ski Erg,Swimming,Hiking,Jump Rope:t,Battle Ropes:t,Burpees:b,Jumping Jacks:b,High Knees:b,Shadow Boxing:t,Heavy Bag:t
Warm-up & Mobility|t|Stretching,Full Body Stretching,Dynamic Stretching,Static Stretching,Foam Rolling,Hip Mobility,Shoulder Mobility,Ankle Mobility,Thoracic Spine Mobility,Neck Mobility,Wrist Mobility,Cat-Cow,World's Greatest Stretch,Arm Circles,Leg Swings,Hip Circles,Glute Activation,Light Cardio,Mobility Routine,Gentle Mobility,Child's Pose,Pigeon Stretch,Hamstring Stretch,Quad Stretch,Chest Stretch,Shoulder Stretch,Yoga Flow,Band Pull-Aparts:b,Easy Treadmill Warm-up:d,Light Cycling:d,Easy Rowing:d
Athletic and Functional|t|Agility Ladder / Coordination Drills,Agility Drills,Coordination Drills,Cone Drills,Conditioning Circuit,Plyometric Jumps:b,Broad Jumps:b,Lateral Bounds:b,Shuttle Runs:d,Sprints:d,Sled Push:w,Sled Pull:w,Kettlebell Swings:w,Turkish Get-up:w,Medicine Ball Slams:w
Sports and Recovery|t|Optional Walking,Recovery Walks,Yoga,Pilates,Boxing,Martial Arts,Football,Basketball,Cricket,Badminton,Tennis,Dancing,Climbing,Sauna`;
const LIB = {}, CATS = [];
LIBSRC.split('\n').forEach(l => {
  const [c, dt, list] = l.split('|'); CATS.push(c);
  list.split(',').forEach(x => { const [n, t] = x.split(':'), id = slug(n); if (!LIB[id]) LIB[id] = { id, n, t: t || dt, c }; });
});
const ALL = LIB;
// Custom exercises made by the user are saved with the data and added to the library on load
const regCustom = list => { list.forEach(c => { if (!LIB[c.id]) LIB[c.id] = { id: c.id, n: c.n, t: c.t, c: 'Custom' }; }); if (list.length && !CATS.includes('Custom')) CATS.push('Custom'); };
const TYPE = { w: 'Weight, sets, reps', b: 'Sets, reps or duration', d: 'Distance, time, speed', t: 'Duration' };
const UNIT = { w: 'kg', b: 'reps / sec', d: 'km', t: 'min' };
// Self-control tracker: things that can be logged per day (short label used on charts)
const EXPO = [{ k: 'porn', n: 'Watched porn', s: 'Porn' }, { k: 'soft', n: 'Soft porn / erotic images', s: 'Soft' }, { k: 'audio', n: 'Listened to / heard erotic audio', s: 'Audio' }, { k: 'stories', n: 'Read erotic stories or text', s: 'Text' }, { k: 'social', n: 'Suggestive social media / reels', s: 'Social' }, { k: 'chat', n: 'Sexual chat or messages', s: 'Chat' }, { k: 'fantasy', n: 'Sexual thoughts / fantasising', s: 'Thoughts' }, { k: 'other', n: 'Other', s: 'Other' }];
const URG = ['None', 'Low', 'Medium', 'High'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ---------- 2. STORAGE ----------
   Four layers keep your progress safe:
   1. Compact JSON in localStorage (instant, every keystroke)
   2. A mirror in IndexedDB (a second, separate browser store)
   3. An optional backup file on your drive, rewritten after every change (Chrome / Edge)
   4. The sync code (Sync page) that carries your data to another device */
const KEY2 = 'projectAscend.v2';    // compact format
const PREV = 'projectAscend.prev';  // copy kept before loading a code, so it can be undone
const QUAL = ['Excellent', 'Good', 'Average', 'Poor'];

// <codec>  Compact format: short arrays instead of named fields, empty values dropped.
const trim = a => { while (a.length && (a[a.length - 1] === 0 || a[a.length - 1] === '')) a.pop(); return a; };
const arr = a => { a = trim(a); return a.length ? a : 0; };
const nz = v => (v === '' || v == null || isNaN(v)) ? 0 : +v;
function encode(d) {
  const out = {};
  Object.keys(d.days).sort().forEach(k => {
    const y = d.days[k], x = {}, p = y.p || {}, s = y.sl || {};
    Object.keys(y.x || {}).forEach(id => {
      const r = y.x[id], row = trim([r.done ? 1 : 0, nz(r.weight), nz(r.sets), nz(r.reps), nz(r.dist), nz(r.time), nz(r.dur), r.notes || '', nz(r.ww)]);
      if (row.length) x[id] = row;
    });
    const h = y.h || {}; let bits = 0; EXPO.forEach((q, i) => { if ((h.e || {})[q.k]) bits |= 1 << i; });
    const ha = arr([h.s === 'clean' ? 1 : h.s === 'slip' ? 2 : 0, nz(h.n), URG.indexOf(h.u) + 1, bits, h.note || '']);
    const day = trim([Object.keys(x).length ? x : 0, arr([nz(p.b), nz(p.l), nz(p.d), nz(p.s)]), arr([nz(s.h), QUAL.indexOf(s.q) + 1]), nz(y.bw), nz(y.water), y.notes || '', ha]);
    if (day.length) out[k] = day;
  });
  return { v: 2, t: d.t || 0, g: nz(d.goal), d: out, s: d.setup ? 1 : 0,
    pl: Object.fromEntries(Object.entries(d.plan || {}).map(([k, p]) => [k, [p.n || '', p.r ? 1 : 0, p.u || [], p.k || []]])),
    cx: (d.custom || []).map(c => [c.id, c.n, c.t]), pf: Object.fromEntries(Object.entries(d.prof || {}).filter(([, v]) => v !== '' && v != null)) };
}
function decode(o) {
  if (!o || o.v !== 2 || typeof o.d !== 'object') throw new Error('bad data');
  const R = { goal: o.g, t: o.t || 0, days: {}, setup: !!o.s, custom: (o.cx || []).map(([id, n, t]) => ({ id, n, t })), prof: o.pf || {},
    plan: Object.fromEntries(Object.entries(o.pl || {}).map(([k, a]) => [k, { n: a[0] || '', r: a[1] ? 1 : 0, u: a[2] || [], k: a[3] || [] }])) }, v = n => n ? n : '';
  Object.keys(o.d).forEach(k => {
    const a = o.d[k], y = {};
    if (a[0]) { y.x = {}; Object.keys(a[0]).forEach(id => { const r = a[0][id]; y.x[id] = { done: !!r[0], weight: v(r[1]), sets: v(r[2]), reps: v(r[3]), dist: v(r[4]), time: v(r[5]), dur: v(r[6]), notes: r[7] || '', ww: v(r[8]) }; }); }
    if (a[1]) y.p = { b: v(a[1][0]), l: v(a[1][1]), d: v(a[1][2]), s: v(a[1][3]) };
    if (a[2]) y.sl = { h: v(a[2][0]), q: QUAL[(a[2][1] || 0) - 1] || '' };
    if (a[3]) y.bw = a[3];
    if (a[4]) y.water = a[4];
    if (a[5]) y.notes = a[5];
    if (a[6]) { const h = a[6]; y.h = { s: ['', 'clean', 'slip'][h[0] || 0] || '', n: v(h[1]), u: URG[(h[2] || 0) - 1] || '', e: {}, note: h[4] || '' }; EXPO.forEach((q, i) => { if ((h[3] || 0) & (1 << i)) y.h.e[q.k] = true; }); }
    R.days[k] = y;
  });
  regCustom(R.custom);
  return R;
}
// Sync code = "ASC1" + mode (z = compressed, r = plain) + base64url text. Contains data only, never the website.
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const t = atob(s + '='.repeat((4 - s.length % 4) % 4)), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
async function pack(str) {
  let u = new TextEncoder().encode(str), mode = 'r';
  if (window.CompressionStream) { try { u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); mode = 'z'; } catch (err) { u = new TextEncoder().encode(str); } }
  return 'ASC1' + mode + b64(u);
}
async function unpack(code) {
  code = code.replace(/\s+/g, ''); if (code.slice(0, 4) !== 'ASC1') throw new Error('not a code');
  let u = unb64(code.slice(5));
  if (code[4] === 'z') u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  return new TextDecoder().decode(u);
}
// </codec>

const fresh = () => ({ goal: 150, days: {}, t: 0, setup: false, plan: {}, custom: [], prof: {} });
let D = load(), fileH = null, fileState = '', idbTimer, fileTimer, wiped = false;
function load() {
  try {
    const s = localStorage.getItem(KEY2); if (s) return decode(JSON.parse(s));
    const old = JSON.parse(localStorage.getItem(KEY)); if (old && old.days) { old.t = 0; return Object.assign(fresh(), old); } // migrate first version
  } catch (err) { /* fall through */ }
  return fresh();
}
function save() {
  if (wiped) return;
  D.t = Date.now(); const s = JSON.stringify(encode(D));
  try { localStorage.setItem(KEY2, s); } catch (err) { /* storage blocked */ }
  clearTimeout(idbTimer); idbTimer = setTimeout(() => idbSet('data', s), 500);
  clearTimeout(fileTimer); fileTimer = setTimeout(writeFile, 1200);
  const n = document.getElementById('saved'); if (n) n.textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
const get = p => p.split('.').reduce((o, k) => o == null ? o : o[k], D);
function set(p, v) {
  const a = p.split('.'); let o = D;
  a.slice(0, -1).forEach(k => { o = o[k] || (o[k] = {}); });
  o[a.pop()] = v; save();
}
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('projectAscend', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbSet(k, v) { if (wiped) return; try { (await idb()).transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (err) { /* ignore */ } }
async function idbGet(k) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (err) { return undefined; } }
function adopt(nd) { D = nd; const s = JSON.stringify(encode(D)); try { localStorage.setItem(KEY2, s); } catch (err) { /* ignore */ } idbSet('data', s); }
async function readFile() { // load the backup file if it is newer than what the browser holds
  try { const t = await (await fileH.getFile()).text(); if (!t.trim()) return false; const nd = decode(JSON.parse(await unpack(t))); if (nd.t > D.t) { adopt(nd); return true; } } catch (err) { /* ignore */ }
  return false;
}
async function writeFile() {
  if (!fileH || fileState !== 'linked' || wiped) return;
  try { const w = await fileH.createWritable(); await w.write(await pack(JSON.stringify(encode(D)))); await w.close(); } catch (err) { fileState = 'reconnect'; }
}
// Runs once at start: asks the browser to protect the data, migrates old data, restores from the mirror / file if they are newer
async function boot() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  if (D.t === 0 && Object.keys(D.days).length) { save(); try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ } }
  let changed = false;
  const m = await idbGet('data');
  if (m) { try { const nd = decode(JSON.parse(m)); if (nd.t > D.t) { adopt(nd); changed = true; } } catch (err) { /* ignore */ } }
  else if (Object.keys(D.days).length) idbSet('data', JSON.stringify(encode(D)));
  const h = await idbGet('fh');
  if (h) {
    fileH = h;
    try { if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') { fileState = 'linked'; if (await readFile()) changed = true; } else fileState = 'reconnect'; } catch (err) { fileState = 'reconnect'; }
  }
  if (changed) render(); else if (view === 'sync') fillSync();
}

/* ---------- 3. HELPERS ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const pd = s => { const a = s.split('-'); return new Date(+a[0], a[1] - 1, +a[2]); };
const addD = (k, n) => { const d = pd(k); d.setDate(d.getDate() + n); return iso(d); };
const todayK = () => iso(new Date());
const MON = k => addD(k, -((pd(k).getDay() + 6) % 7));
const fmtD = (k, o) => pd(k).toLocaleDateString(undefined, o || { weekday: 'short', day: 'numeric', month: 'short' });
const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const num = v => (v === '' || v == null || isNaN(v)) ? 0 : +v;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const r1 = n => Math.round(n * 10) / 10;
// Today's plan comes from the timetable the user set up (D.plan, keyed by weekday 0-6)
const plan = k => {
  const p = (D.plan || {})[pd(k).getDay()] || {}, g = a => (a || []).map(id => LIB[id]).filter(Boolean);
  return !p.r && ((p.k || []).length || (p.u || []).length) ? { name: p.n || 'Workout', rec: false, wu: g(p.u), wk: g(p.k) } : { name: 'Rest day', rec: true, wu: [], wk: [LIB['optional-walking']] };
};
const keys = () => Object.keys(D.days).sort();
const first = () => keys()[0] || null;
const items = k => [...plan(k).wu, ...plan(k).wk];

/* ---------- 4. CALCULATIONS ---------- */
const prot = k => { const p = (D.days[k] || {}).p || {}; return num(p.b) + num(p.l) + num(p.d) + num(p.s); };
// Daily completion %. Workout days: ticked items / all items. Recovery days: sleep + hydration + notes logged.
function comp(k) {
  const d = D.days[k] || {}, pl = plan(k);
  if (pl.rec) return Math.round([num((d.sl || {}).h) > 0, num(d.water) > 0, (d.notes || '').trim().length > 0].filter(Boolean).length / 3 * 100);
  const it = items(k);
  return Math.round(it.filter(i => d.x && d.x[i.id] && d.x[i.id].done).length / it.length * 100);
}
function rangeAvg(a, b) {
  const f = first(); if (!f) return 0;
  if (a < f) a = f; const t = todayK(); if (b > t) b = t;
  const v = []; for (let k = a; k <= b; k = addD(k, 1)) v.push(comp(k));
  return avg(v);
}
function streak() {
  const f = first(); if (!f) return 0;
  let k = todayK(), n = 0; if (comp(k) < STREAK_MIN) k = addD(k, -1);
  while (k >= f && comp(k) >= STREAK_MIN) { n++; k = addD(k, -1); }
  return n;
}
function bestStreak() {
  const f = first(); if (!f) return 0; let b = 0, c = 0;
  for (let k = f, t = todayK(); k <= t; k = addD(k, 1)) { if (comp(k) >= STREAK_MIN) { c++; b = Math.max(b, c); } else c = 0; }
  return b;
}
function consist() {
  const f = first(), t = todayK(); let tot = 0, done = 0; if (!f) return { done, tot };
  for (let k = f; k <= t; k = addD(k, 1)) {
    if (plan(k).rec) continue; const c = comp(k);
    if (k === t && c < STREAK_MIN) continue; tot++; if (c >= STREAK_MIN) done++;
  }
  return { done, tot };
}
const wList = () => keys().filter(k => num(D.days[k].bw) > 0).map(k => ({ k, v: num(D.days[k].bw) }));
const sList = () => keys().filter(k => num((D.days[k].sl || {}).h) > 0).map(k => ({ k, h: num(D.days[k].sl.h), q: D.days[k].sl.q }));
const nextW = k => { for (let i = 1; i <= 7; i++) { const x = addD(k, i); if (!plan(x).rec) return { k: x, p: plan(x) }; } return { k, p: { name: 'Set your timetable in More' }, none: true }; };
const speed = e => num(e.dist) > 0 && num(e.time) > 0 ? r1(e.dist / (e.time / 60)) : 0;
const HAS = ['weight', 'sets', 'reps', 'dist', 'time', 'dur'];
// Every saved entry for one exercise, oldest first (this is the permanent progression history)
function sessions(id) {
  return keys().filter(k => D.days[k].x && D.days[k].x[id] && HAS.some(f => num(D.days[k].x[id][f]) > 0)).map(k => ({ k, e: D.days[k].x[id] }));
}
const last = (id, k) => sessions(id).filter(s => s.k < k).pop();
function fmt(t, e) {
  const o = [];
  if (t === 'w') { if (num(e.weight)) o.push(e.weight + 'kg'); if (num(e.sets)) o.push(e.sets + ' sets'); if (num(e.reps)) o.push(e.reps + ' reps'); }
  if (t === 'b') { if (num(e.sets)) o.push(e.sets + ' sets'); if (num(e.reps)) o.push(e.reps + ' reps'); if (num(e.dur)) o.push(e.dur + 's'); }
  if (t === 'd') { if (num(e.dist)) o.push(e.dist + 'km'); if (num(e.time)) o.push(e.time + ' min'); if (speed(e)) o.push(speed(e) + ' km/h'); }
  if (t === 't') { if (num(e.dur)) o.push(e.dur + ' min'); }
  return o.join(' · ') || '-';
}
const metric = (t, e) => t === 'w' ? num(e.weight) : t === 'b' ? (num(e.reps) || num(e.dur)) : t === 'd' ? num(e.dist) : num(e.dur);
function pbText(id) {
  const s = sessions(id), r = Math.max(0, ...s.map(x => num(x.e.reps))), d = Math.max(0, ...s.map(x => num(x.e.dur)));
  return r || d ? [r ? r + ' reps' : '', d ? d + ' s' : ''].filter(Boolean).join(' · ') : 'none yet';
}

// Self-control tracker calculations. A day is "clean" only when you mark it clean; unlogged days break a streak.
const hab = k => (D.days[k] || {}).h || {};
function streakAt(k) { let n = 0; while (hab(k).s === 'clean' && n < 5000) { n++; k = addD(k, -1); } return n; }
function cleanStreak() { const t = todayK(), st = hab(t).s; return st === 'slip' ? 0 : streakAt(st === 'clean' ? t : addD(t, -1)); }
function bestClean() {
  const ks = keys().filter(k => hab(k).s); if (!ks.length) return 0; let b = 0, c = 0;
  for (let k = ks[0], t = todayK(); k <= t; k = addD(k, 1)) { if (hab(k).s === 'clean') { c++; b = Math.max(b, c); } else c = 0; }
  return b;
}
const slipTimes = k => hab(k).s === 'slip' ? (num(hab(k).n) || 1) : 0;

function histList() {
  const ids = new Set(); keys().forEach(k => Object.keys(D.days[k].x || {}).forEach(id => { if (LIB[id] && sessions(id).length) ids.add(id); }));
  Object.values(D.plan || {}).forEach(p => [...(p.u || []), ...(p.k || [])].forEach(id => LIB[id] && ids.add(id)));
  return [...ids].map(i => LIB[i]).sort((a, b) => a.n.localeCompare(b.n));
}

/* ---------- 5. CHARTS (inline SVG, no internet needed) ---------- */
const noData = m => `<p class="empty">${m || 'No data yet. Entries will appear here as you log them.'}</p>`;
function bars(data, o = {}) {
  if (!data.length) return noData();
  const W = 640, H = 180, L = 34, B = 22, T = 16, n = data.length;
  const mx = Math.max(o.goal || 0, o.max || 0, ...data.map(d => d.v), 1) * 1.1, bw = (W - L) / n, y = v => T + (H - T - B) * (1 - v / mx);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'Bar chart')}">`;
  [0, .5, 1].forEach(f => { const v = mx / 1.1 * f; s += `<line class="gl" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="2" y="${y(v) + 4}">${r1(v)}</text>`; });
  data.forEach((d, i) => {
    const x = L + i * bw + bw * .2;
    s += `<rect class="bar-r" x="${x}" y="${y(d.v)}" width="${bw * .6}" height="${Math.max(0, H - B - y(d.v))}" rx="3"/>`;
    if (n <= 14 && d.v) s += `<text class="ax" text-anchor="middle" x="${x + bw * .3}" y="${y(d.v) - 3}">${r1(d.v)}</text>`;
    if (n <= 14 || i % Math.ceil(n / 12) === 0) s += `<text class="ax" text-anchor="middle" x="${x + bw * .3}" y="${H - 6}">${esc(d.l)}</text>`;
  });
  if (o.goal) s += `<line class="goal" x1="${L}" x2="${W}" y1="${y(o.goal)}" y2="${y(o.goal)}"/>`;
  return s + '</svg>';
}
function lineChart(pts) {
  if (!pts.length) return noData('No body weight entries yet. Enter today\'s weight to start the graph.');
  const W = 640, H = 230, L = 42, R = 12, B = 24, T = 14, vs = pts.map(p => p.v);
  const t0 = pd(pts[0].k).getTime(), t1 = pd(pts[pts.length - 1].k).getTime();
  const lo = Math.min(...vs) - 1, hi = Math.max(...vs) + 1;
  const x = k => t1 === t0 ? (L + W - R) / 2 : L + (pd(k).getTime() - t0) / (t1 - t0) * (W - L - R);
  const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const trend = pts.map((p, i) => ({ k: p.k, v: avg(vs.slice(Math.max(0, i - 6), i + 1)) }));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Body weight over time">`;
  for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4; s += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="2" y="${y(v) + 4}">${r1(v)}</text>`; }
  s += `<polyline class="raw" points="${pts.map(p => x(p.k) + ',' + y(p.v)).join(' ')}"/>`;
  s += `<polyline class="trend" points="${trend.map(p => x(p.k) + ',' + y(p.v)).join(' ')}"/>`;
  pts.forEach(p => { s += `<circle class="dot" cx="${x(p.k)}" cy="${y(p.v)}" r="3"/>`; });
  s += `<text class="ax" x="${L}" y="${H - 6}">${fmtD(pts[0].k)}</text><text class="ax" text-anchor="end" x="${W - R}" y="${H - 6}">${fmtD(pts[pts.length - 1].k)}</text></svg>`;
  return s + '<small>Grey line: daily entries. Blue line: 7-entry moving average (trend).</small>';
}

/* ---------- 6. UI BUILDING BLOCKS ---------- */
let view = 'dash', sel = todayK(), cm = { y: new Date().getFullYear(), m: new Date().getMonth() }, hx = 'machine-chest-press';
const lab = (l, h) => `<label class="fl"><span>${l}</span>${h}</label>`;
const field = (p, type, ph) => `<input data-p="${p}" type="${type}" ${type === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} placeholder="${ph || ''}" value="${esc(get(p) ?? '')}">`;
const card = (l, v, s, bar) => `<div class="card stat"><span>${l}</span><b>${v}</b><small>${s || ''}</small>${bar != null ? `<div class="bar"><i style="width:${Math.min(100, bar)}%"></i></div>` : ''}</div>`;

// One exercise card. Only the fields relevant to its type are shown.
function exCard(k, i) {
  const p = `days.${k}.x.${i.id}`, en = get(p) || {}, L = last(i.id, k); let f = '';
  if (i.t === 'w') f = lab('Weight (kg)', field(p + '.weight', 'number')) + lab('Sets', field(p + '.sets', 'number')) + lab('Reps', field(p + '.reps', 'number')) + lab('Warm-up (kg)', field(p + '.ww', 'number'));
  if (i.t === 'b') f = lab('Sets', field(p + '.sets', 'number')) + lab('Reps', field(p + '.reps', 'number')) + lab('Duration (sec)', field(p + '.dur', 'number'));
  if (i.t === 'd') f = lab('Distance (km)', field(p + '.dist', 'number')) + lab('Time (min)', field(p + '.time', 'number')) + lab('Avg speed', `<span class="calc" data-speed="${p}">-</span>`);
  if (i.t === 't') f = lab('Duration (min)', field(p + '.dur', 'number'));
  const lastTxt = L ? `<b>Last session</b> (${fmtD(L.k)}): ${fmt(i.t, L.e)}` : '<b>Last session</b>: none yet';
  return `<div class="ex ${en.done ? 'done' : ''}"><div class="exh"><label class="chk"><input type="checkbox" data-p="${p}.done" ${en.done ? 'checked' : ''} aria-label="Completed: ${esc(i.n)}"><span></span></label>
  <div><h4>${i.n}</h4><small>${i.min ? i.min + ' min · ' : ''}${TYPE[i.t]}</small></div></div>
  <div class="last">${lastTxt}${i.t === 'b' ? ` · <b>Personal best</b>: <span data-pb="${i.id}"></span>` : ''}</div>
  <div class="fields">${f}</div>${field(p + '.notes', 'text', 'Notes')}</div>`;
}
const nutBlock = k => `<div class="card"><h3>Protein</h3>
  <div class="fields">${lab('Daily goal (g, all days)', field('goal', 'number'))}${lab('Water today (litres)', field(`days.${k}.water`, 'number'))}</div>
  <div class="grid4">${[['b', 'Breakfast'], ['l', 'Lunch'], ['d', 'Dinner'], ['s', 'Snacks']].map(([c, n]) => lab(n + ' (g)', field(`days.${k}.p.${c}`, 'number'))).join('')}</div>
  <div class="ptot"><b data-ptot="${k}"></b><div class="bar"><i data-pbar="${k}"></i></div><small data-prem="${k}"></small></div></div>`;
const sleepBlock = k => `<div class="card"><h3>Sleep</h3><div class="fields">${lab('Hours slept', field(`days.${k}.sl.h`, 'number'))}</div>
  <div>${['Excellent', 'Good', 'Average', 'Poor'].map(q => `<label class="q"><input type="radio" name="q${k}" data-p="days.${k}.sl.q" value="${q}" ${get(`days.${k}.sl.q`) === q ? 'checked' : ''}><span>${q}</span></label>`).join('')}</div></div>`;
const weightBlock = k => `<div class="card"><h3>Body weight</h3><div class="fields">${lab('Today\'s body weight (kg)', field(`days.${k}.bw`, 'number'))}</div><small>Separate from the weights you lift.</small></div>`;
const notesBlock = (k, big) => `<div class="card"><h3>Notes for ${fmtD(k)}</h3><textarea class="${big ? 'big' : ''}" data-p="days.${k}.notes" placeholder="Write anything: how the session felt, injuries, ideas, plans...">${esc(get(`days.${k}.notes`) || '')}</textarea></div>`;
function dayHTML(k, noHead) {
  const pl = plan(k), sec = (t, a) => a.length ? `<h3 class="sec-h">${t}</h3>${a.map(i => exCard(k, i)).join('')}` : '';
  return `<div class="day" id="detail">${noHead ? '' : `<div class="dayhead"><div><h2>${fmtD(k, LONG)}</h2><p class="muted">${pl.name}</p></div></div>`}
  <div class="dc" style="text-align:left;margin-bottom:8px"><b data-comp="${k}"></b> <small>of this day's checklist</small><div class="bar"><i data-compbar="${k}"></i></div></div>
  ${pl.rec ? '<p class="muted">Recovery day: walking is optional. Log hydration, sleep and notes below.</p>' : ''}
  ${sec('Warm-up', pl.wu)}${sec(pl.rec ? 'Optional activity' : 'Workout' + (pl.mins ? ` (${pl.mins} minutes)` : ''), pl.wk)}
  <h3 class="sec-h">Daily tracking</h3><div class="two">${nutBlock(k)}${sleepBlock(k)}</div><div class="two">${weightBlock(k)}${notesBlock(k)}</div></div>`;
}
const dateBar = () => `<div class="datebar"><button data-act="shift" data-n="-1" aria-label="Previous day">‹</button><input type="date" id="dsel" value="${sel}" aria-label="Date"><button data-act="shift" data-n="1" aria-label="Next day">›</button><button data-act="today">Today</button><strong>${fmtD(sel, LONG)}</strong></div>`;
function statsCards() {
  const k = todayK(), g = num(D.goal), pr = prot(k), bw = wList().pop(), sl = sList(), wk = rangeAvg(MON(k), k), nx = nextW(k);
  return card('Today', comp(k) + '%', plan(k).name, comp(k)) + card('This week', Math.round(wk) + '%', 'average so far', wk) +
    card('Streak', streak() + ' days', `days at ${STREAK_MIN}%+`) + card('Latest body weight', bw ? bw.v + ' kg' : '-', bw ? 'logged ' + fmtD(bw.k) : 'no entries yet') +
    card('Average sleep', sl.length ? r1(avg(sl.map(s => s.h))) + ' h' : '-', sl.length + ' nights logged') +
    card('Protein', pr + ' g', g ? `of ${g} g goal` : 'set a goal', g ? pr / g * 100 : 0) + card('Next workout', nx.none ? 'None' : DAYS[pd(nx.k).getDay()], nx.p.name);
}
function weightChart() { return lineChart(wList()); }
function sleepSummary() {
  const s = sList(), t = todayK(), rec = n => s.filter(x => x.k > addD(t, -n)).map(x => x.h), q = ['Excellent', 'Good', 'Average', 'Poor'];
  if (!s.length) return noData('No sleep logged yet.');
  return `<table><tr><th>Average (all time)</th><td>${r1(avg(s.map(x => x.h)))} h</td></tr><tr><th>Last 7 days</th><td>${rec(7).length ? r1(avg(rec(7))) + ' h' : '-'}</td></tr><tr><th>Last 30 days</th><td>${rec(30).length ? r1(avg(rec(30))) + ' h' : '-'}</td></tr>
  <tr><th>Nights logged</th><td>${s.length}</td></tr>${q.map(n => `<tr><th>${n}</th><td>${s.filter(x => x.q === n).length}</td></tr>`).join('')}</table>`;
}
function calGrid() {
  const { y, m } = cm, start = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate(), t = todayK(), f = first();
  let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('') + '<div></div>'.repeat(start);
  for (let d = 1; d <= dim; d++) {
    const k = iso(new Date(y, m, d)), c = comp(k); let s = '';
    if (f && k >= f && k <= t && !(k === t && c === 0)) s = c >= GREEN ? 'g' : c >= YELLOW ? 'y' : 'r';
    h += `<button class="cell ${s} ${k === sel ? 'sel' : ''} ${k === t ? 'today' : ''}" data-act="pick" data-date="${k}" aria-label="${fmtD(k, LONG)}"><span>${d}</span><small>${s ? c + '%' : ''}</small></button>`;
  }
  return h;
}

function habitBlock(k) {
  const h = hab(k), pill = (type, p, val, text, on, name) => `<label class="q"><input type="${type}" ${name ? `name="${name}"` : ''} data-p="${p}" ${type === 'radio' ? `value="${val}"` : ''} ${on ? 'checked' : ''}><span>${text}</span></label>`;
  return `<div class="card"><h3>Did you masturbate on this day?</h3><div>${[['clean', 'No, I stayed clean'], ['slip', 'Yes, I did'], ['', 'Not logged']].map(([v, t]) => pill('radio', `days.${k}.h.s`, v, t, (h.s || '') === v, 'hs' + k)).join('')}</div>
  <div class="fields" style="margin-top:8px">${lab('How many times (if yes)', field(`days.${k}.h.n`, 'number'))}</div></div>
  <div class="card"><h3>What did you watch, hear or read?</h3><p class="muted" style="margin-bottom:8px">Tick everything that applies, even on a clean day.</p><div>${EXPO.map(q => pill('checkbox', `days.${k}.h.e.${q.k}`, '', q.n, (h.e || {})[q.k])).join('')}</div></div>
  <div class="card"><h3>Urge level</h3><div>${URG.map(u => pill('radio', `days.${k}.h.u`, u, u, h.u === u, 'hu' + k)).join('')}</div>
  <textarea data-p="days.${k}.h.note" placeholder="What triggered it, what was going on, how you handled it..." style="margin-top:10px">${esc(h.note || '')}</textarea></div>`;
}
function habitStats() {
  const ks = keys().filter(k => hab(k).s), t = todayK(), slips = ks.filter(k => hab(k).s === 'slip'), clean = ks.length - slips.length;
  const last = slips[slips.length - 1], c7 = [0, 1, 2, 3, 4, 5, 6].filter(i => hab(addD(t, -i)).s === 'clean').length, pc = ks.length ? Math.round(clean / ks.length * 100) : 0;
  return card('Clean streak', cleanStreak() + ' days', 'best: ' + bestClean() + ' days') + card('Since last slip', last ? Math.round((pd(t) - pd(last)) / 864e5) + ' days' : '-', last ? 'on ' + fmtD(last) : 'no slips logged') +
    card('Clean days', clean, pc + '% of logged days', pc) + card('Slips', slips.length + ' days', slips.reduce((n, k) => n + slipTimes(k), 0) + ' times in total') + card('Last 7 days', c7 + ' clean', 'of 7 days');
}
function habitCharts() {
  const t = todayK(), d30 = [], wk = [];
  for (let i = 29; i >= 0; i--) { const k = addD(t, -i); d30.push({ l: pd(k).getDate(), v: streakAt(k) }); }
  for (let i = 7; i >= 0; i--) { const m = addD(MON(t), -7 * i); let n = 0; for (let j = 0; j < 7; j++) n += slipTimes(addD(m, j)); wk.push({ l: pd(m).getDate() + '/' + (pd(m).getMonth() + 1), v: n }); }
  const ex = EXPO.map(q => ({ l: q.s, v: keys().filter(k => (hab(k).e || {})[q.k]).length }));
  return `<div class="card"><h3>Clean streak, last 30 days</h3>${bars(d30, { label: 'Clean streak' })}<small>Each bar is the clean streak on that day. It drops to zero after a slip or an unlogged day.</small></div>
  <div class="card"><h3>Times per week (last 8 weeks)</h3>${bars(wk, { label: 'Times per week' })}</div>
  <div class="card"><h3>Days each trigger was logged</h3>${bars(ex, { label: 'Triggers' })}</div>`;
}

/* ---------- 7. VIEWS ---------- */
const views = {
  dash() {
    const k = todayK(), pl = plan(k);
    return `<header class="hero"><div><p>${fmtD(k, LONG)}</p><h1>${DAYS[pd(k).getDay()]}</h1><p>${esc(pl.name)}</p></div>
    <svg class="ring" viewBox="0 0 80 80" role="img" aria-label="Today's completion"><circle class="rb" cx="40" cy="40" r="34"/><circle class="rf" cx="40" cy="40" r="34" data-ring="${k}"/><text x="40" y="46" text-anchor="middle" data-comp="${k}"></text></svg></header>
    <div class="stats" id="stats"></div>${dayHTML(k, true)}`;
  },
  cal() {
    return `<h2 class="page-h" hidden>Calendar</h2><div class="calhead"><button class="btn" data-act="cm" data-n="-1" aria-label="Previous month">‹</button><h2>${new Date(cm.y, cm.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><button class="btn" data-act="cm" data-n="1" aria-label="Next month">›</button></div>
    <div class="calgrid" id="cal"></div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Fully completed</span><span><i style="background:var(--mid)"></i>Partially completed</span><span><i style="background:var(--bad)"></i>Mostly incomplete</span></div>${dayHTML(sel)}`;
  },
  body() {
    const w = wList().reverse().slice(0, 14);
    return `<h2 class="page-h" hidden>Body weight</h2>${dateBar()}${weightBlock(sel)}<div class="card"><h3>Progress</h3><div id="wchart"></div></div>
    <div class="card"><h3>Recent entries</h3>${w.length ? `<table><tr><th>Date</th><th>Weight</th><th>Change</th></tr>${w.map((x, i) => `<tr><td>${fmtD(x.k)}</td><td>${x.v} kg</td><td>${w[i + 1] ? (x.v - w[i + 1].v > 0 ? '+' : '') + r1(x.v - w[i + 1].v) + ' kg' : '-'}</td></tr>`).join('')}</table>` : noData()}</div>`;
  },
  nut() {
    const t = todayK(), d = []; for (let i = 13; i >= 0; i--) { const k = addD(t, -i); d.push({ l: pd(k).getDate(), v: prot(k) }); }
    return `<h2 class="page-h" hidden>Nutrition</h2>${dateBar()}${nutBlock(sel)}<div class="card"><h3>Protein, last 14 days (dashed line = goal)</h3>${bars(d, { goal: num(D.goal), label: 'Daily protein' })}</div>`;
  },
  sleep() {
    const t = todayK(), d = []; for (let i = 13; i >= 0; i--) { const k = addD(t, -i); d.push({ l: pd(k).getDate(), v: num(((D.days[k] || {}).sl || {}).h) }); }
    return `<h2 class="page-h" hidden>Sleep</h2>${dateBar()}${sleepBlock(sel)}<div class="card"><h3>Sleep averages</h3><div id="sleepsum"></div></div><div class="card"><h3>Hours slept, last 14 days (dashed line = 8 h)</h3>${bars(d, { goal: 8, label: 'Hours slept' })}</div>`;
  },
  notes() {
    const ks = keys().filter(k => (D.days[k].notes || '').trim()).reverse().slice(0, 30);
    return `<h2 class="page-h" hidden>Daily notes</h2>${dateBar()}${notesBlock(sel, true)}<div class="card"><h3>Days with notes</h3><div class="list">${ks.length ? ks.map(k => `<button data-act="pick" data-date="${k}"><b>${fmtD(k)}</b> <small>${esc(D.days[k].notes.trim().slice(0, 90))}</small></button>`).join('') : noData('No notes yet.')}</div></div>`;
  },
  stats() {
    const t = todayK(), f = first(), c = consist(), w = wList(), s = sList(), pk = keys().filter(k => prot(k) > 0);
    const wk = []; for (let i = 7; i >= 0; i--) { const m = addD(MON(t), -7 * i); wk.push({ l: pd(m).getDate() + '/' + (pd(m).getMonth() + 1), v: Math.round(rangeAvg(m, addD(m, 6))) }); }
    const sd = [], pdd = []; for (let i = 13; i >= 0; i--) { const k = addD(t, -i); sd.push({ l: pd(k).getDate(), v: num(((D.days[k] || {}).sl || {}).h) }); pdd.push({ l: pd(k).getDate(), v: prot(k) }); }
    const wch = w.length > 1 ? r1(w[w.length - 1].v - w[0].v) : 0;
    const tr = w.length >= 2 ? r1(avg(w.slice(-7).map(x => x.v)) - avg(w.slice(-14, -7).length ? w.slice(-14, -7).map(x => x.v) : [w[0].v])) : 0;
    const sessionsDone = f ? keys().filter(k => !plan(k).rec && comp(k) >= STREAK_MIN).length : 0;
    const ex = keys().reduce((n, k) => n + Object.values(D.days[k].x || {}).filter(v => v.done).length, 0);
    return `<button class="btn wide" style="margin:0 0 14px" data-act="nav" data-v="hist">Exercise history</button><div class="stats">
    ${card('Weekly completion', Math.round(rangeAvg(MON(t), t)) + '%', 'this week', rangeAvg(MON(t), t))}${card('Monthly completion', Math.round(rangeAvg(t.slice(0, 8) + '01', t)) + '%', 'this month', rangeAvg(t.slice(0, 8) + '01', t))}
    ${card('Current streak', streak() + ' days', 'best: ' + bestStreak() + ' days')}${card('Workout consistency', c.tot ? Math.round(c.done / c.tot * 100) + '%' : '-', `${c.done} of ${c.tot} workouts at ${STREAK_MIN}%+`, c.tot ? c.done / c.tot * 100 : 0)}
    ${card('Average sleep', s.length ? r1(avg(s.map(x => x.h))) + ' h' : '-', s.length + ' nights')}${card('Average protein', pk.length ? Math.round(avg(pk.map(prot))) + ' g' : '-', `goal ${num(D.goal)} g · ${pk.length} days logged`)}
    ${card('Body weight trend', w.length ? (tr > 0 ? '+' : '') + tr + ' kg' : '-', 'last 7 vs previous 7 entries')}${card('Body weight change', w.length > 1 ? (wch > 0 ? '+' : '') + wch + ' kg' : '-', 'since first entry')}</div>
    <div class="card"><h3>Weekly completion % (last 8 weeks)</h3>${bars(wk, { max: 100, label: 'Weekly completion' })}</div>
    <div class="card"><h3>Body weight</h3>${weightChart()}</div>
    <div class="card"><h3>Sleep hours, last 14 days</h3>${bars(sd, { goal: 8, label: 'Sleep' })}</div>
    <div class="card"><h3>Protein, last 14 days</h3>${bars(pdd, { goal: num(D.goal), label: 'Protein' })}</div>
    <div class="card"><h3>Overall progress</h3><table><tr><th>Days tracked</th><td>${keys().length}</td></tr><tr><th>Workout days completed (${STREAK_MIN}%+)</th><td>${sessionsDone}</td></tr><tr><th>Exercises ticked off</th><td>${ex}</td></tr><tr><th>Best streak</th><td>${bestStreak()} days</td></tr><tr><th>Tracking since</th><td>${f ? fmtD(f, LONG) : '-'}</td></tr></table></div>
    <h2 class="page-h" style="margin-top:26px">Self-control progress</h2><div class="stats" id="hsum"></div><div id="hcharts"></div>`;
  },
  habit() {
    return `<h2 class="page-h" hidden>Self-control tracker</h2><p class="muted" style="margin-bottom:14px">Private to this device. Log honestly, keep going, and watch the streak grow. It is part of your sync code.</p>${dateBar()}${habitBlock(sel)}<div class="stats" id="hsum"></div><div id="hcharts"></div>`;
  },
  sync() {
    return `<h2 class="page-h" hidden>Sync</h2>
    <div class="card"><h3>Your data code</h3><p class="muted">This code holds your timetable, body info and progress, not the app itself. Open Project Ascend on a new phone, paste it under "Load data from a code" and it will not ask you to set up again.</p>
    <textarea id="codeout" class="mono" readonly rows="6" aria-label="Your data code"></textarea>
    <div class="fields" style="margin-top:10px"><button class="btn" data-act="copy">Copy code</button><button class="btn" data-act="dl">Download as file</button></div><small id="codeinfo"></small></div>
    <div class="card"><h3>Load data from a code</h3><textarea id="codein" class="mono" rows="4" placeholder="Paste a code that starts with ASC1"></textarea>
    <div class="fields" style="margin-top:10px"><button class="btn" data-act="imp">Load this code</button><button class="btn" data-act="undo">Undo last load</button></div>
    <label class="fl"><span>Or choose a data file you downloaded</span><input type="file" id="filein" accept=".txt,text/plain"></label></div>
    <div class="card"><h3>Keep your data safe on this device</h3><div id="storeinfo"></div><div class="fields" id="filebtns" style="margin-top:10px"></div></div>
    <p id="syncmsg" role="status"></p>`;
  },
  hist() {
    const all = histList(); if (!all.length) return noData('Log an exercise or set up your timetable and it will appear here.'); if (!all.some(a => a.id === hx)) hx = all[0].id; const x = LIB[hx], s = sessions(hx), wkm = {};
    s.forEach(r => { const m = MON(r.k); wkm[m] = Math.max(wkm[m] || 0, metric(x.t, r.e)); });
    const wks = Object.keys(wkm).sort(), w0 = wks[0];
    const wkTxt = wks.map((m, i) => `<tr><td>Week ${Math.round((pd(m) - pd(w0)) / 6048e5) + 1}</td><td>w/c ${fmtD(m)}</td><td>${wkm[m]} ${UNIT[x.t]} ${i && wkm[m] > wkm[wks[i - 1]] ? '↑' : i && wkm[m] < wkm[wks[i - 1]] ? '↓' : ''}</td></tr>`).join('');
    return `<h2 class="page-h" hidden>Exercise history</h2><div class="card"><label class="fl"><span>Exercise</span><select id="hsel">${all.map(a => `<option value="${a.id}" ${a.id === hx ? 'selected' : ''}>${a.n}</option>`).join('')}</select></label></div>
    <div class="card"><h3>${x.n}: best per session (${UNIT[x.t]})</h3>${bars(s.slice(-20).map(r => ({ l: fmtD(r.k, { day: 'numeric', month: 'numeric' }), v: metric(x.t, r.e) })), { label: x.n + ' progress' })}</div>
    <div class="card"><h3>Weekly progression</h3>${wks.length ? `<table>${wkTxt}</table>` : noData()}</div>
    <div class="card"><h3>All sessions</h3>${s.length ? `<table><tr><th>Date</th><th>Entry</th><th>Notes</th></tr>${s.slice().reverse().map(r => `<tr><td>${fmtD(r.k)}</td><td>${fmt(x.t, r.e)}</td><td>${esc(r.e.notes || '')}</td></tr>`).join('')}</table>` : noData()}${x.t === 'b' ? `<p>Personal best: ${pbText(hx)}</p>` : ''}</div>`;
  }
};

/* ---------- 8. RENDER, LIVE UPDATES & EVENTS ---------- */
const TAB = { dash: 'dash', cal: 'cal', track: 'track', body: 'track', nut: 'track', sleep: 'track', notes: 'track', habit: 'track', stats: 'stats', hist: 'stats', more: 'more', prof: 'more', tt: 'more', sync: 'more', setup: '' };
const UP = { body: 'track', nut: 'track', sleep: 'track', notes: 'track', habit: 'track', hist: 'stats', prof: 'more', tt: 'more', sync: 'more' };
const TITLE = { dash: 'Today', cal: 'Calendar', track: 'Track', body: 'Body weight', nut: 'Nutrition', sleep: 'Sleep', notes: 'Notes', habit: 'Self-control', stats: 'Progress', hist: 'Exercise history', more: 'More', prof: 'Body info', tt: 'Timetable', sync: 'Sync and backup', setup: 'Set up' };
function render(anim = true) {
  if (!D.setup) view = 'setup';
  document.body.classList.toggle('setup', view === 'setup');
  $('#app').innerHTML = `<div class="page ${anim ? '' : 'still'}">${views[view]()}</div>`;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === TAB[view]));
  $('#title').textContent = TITLE[view]; $('#back').hidden = !UP[view]; $('#back').dataset.v = UP[view] || '';
  live(); if (view === 'sync') fillSync();
}
// Refresh calculated displays without touching inputs (keeps typing focus)
function live() {
  void document.body.offsetHeight; // lets bars and the ring animate from their start values
  $$('.ex').forEach(c => c.classList.toggle('done', c.querySelector('input[type=checkbox]').checked));
  $$('[data-speed]').forEach(el => { const s = speed(get(el.dataset.speed) || {}); el.textContent = s ? s + ' km/h' : '-'; });
  $$('[data-pb]').forEach(el => { el.textContent = pbText(el.dataset.pb); });
  $$('[data-comp]').forEach(el => { el.textContent = comp(el.dataset.comp) + '%'; });
  $$('[data-compbar]').forEach(el => { el.style.width = comp(el.dataset.compbar) + '%'; });
  $$('[data-ring]').forEach(el => { el.style.strokeDashoffset = 213.6 * (1 - comp(el.dataset.ring) / 100); });
  const g = num(D.goal);
  $$('[data-ptot]').forEach(el => { el.textContent = `${prot(el.dataset.ptot)} g of ${g} g`; });
  $$('[data-pbar]').forEach(el => { el.style.width = (g ? Math.min(100, prot(el.dataset.pbar) / g * 100) : 0) + '%'; });
  $$('[data-prem]').forEach(el => { const r = g - prot(el.dataset.prem); el.textContent = !g ? 'Set a daily goal above.' : r > 0 ? `${r} g to go` : 'Goal reached'; });
  const set_ = (id, h) => { const n = $(id); if (n) n.innerHTML = h; };
  set_('#stats', statsCards()); set_('#wchart', weightChart()); set_('#sleepsum', sleepSummary()); set_('#cal', calGrid()); set_('#hsum', habitStats()); set_('#pcalc', profCalc()); set_('#hcharts', habitCharts());
}
// Any field with data-p saves instantly on every keystroke / tick / selection
document.addEventListener('input', ev => {
  const t = ev.target, p = t.dataset.p;
  if (t.id === 'psearch') { pk.q = t.value; fillPicker(); return; }
  if (!p) return;
  set(p, t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value);
  live();
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'dsel' && ev.target.value) { sel = ev.target.value; render(); }
  if (ev.target.id === 'hsel') { hx = ev.target.value; render(); }
  if (ev.target.id === 'filein' && ev.target.files[0]) { ev.target.files[0].text().then(doImport); ev.target.value = ''; }
});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (ACT[a]) { ACT[a](b); return; }
  if (a === 'nav') { view = b.dataset.v; render(); window.scrollTo(0, 0); }
  if (a === 'copy') doCopy();
  if (a === 'dl') doDownload();
  if (a === 'imp') doImport($('#codein').value);
  if (a === 'undo') doUndo();
  if (a === 'link') doLink();
  if (a === 'shift') { sel = addD(sel, +b.dataset.n); render(); }
  if (a === 'today') { sel = todayK(); render(); }
  if (a === 'cm') { cm.m += +b.dataset.n; if (cm.m < 0) { cm.m = 11; cm.y--; } if (cm.m > 11) { cm.m = 0; cm.y++; } render(); }
  if (a === 'pick') {
    sel = b.dataset.date; const d = pd(sel); cm = { y: d.getFullYear(), m: d.getMonth() };
    if (view === 'notes') render(); else { view = 'cal'; render(); $('#detail').scrollIntoView(); }
  }
});
// Roll over to the new day automatically if the page is left open past midnight
let stamp = todayK();
setInterval(() => { if (todayK() !== stamp) { stamp = todayK(); sel = stamp; if (view === 'dash') render(); } }, 60000);


/* ---------- SYNC PAGE ACTIONS ---------- */
const msg = t => { toast(t); const n = document.getElementById('syncmsg'); if (n) n.textContent = t; };
async function fillSync() {
  const out = $('#codeout'); if (!out) return;
  const code = await pack(JSON.stringify(encode(D)));
  out.value = code; $('#codeinfo').textContent = `${code.length.toLocaleString()} characters · ${Object.keys(D.days).length} days of data`;
  const per = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false, sup = !!window.showSaveFilePicker;
  const fs = !sup ? 'Not available in this browser. Use "Download as file" or the code.' : fileState === 'linked' ? 'Linked. Your data is rewritten to the file after every change.' : fileState === 'reconnect' ? 'Linked, but the browser needs your permission again.' : 'Not linked';
  $('#storeinfo').innerHTML = `<table><tr><th>Stored in this browser</th><td>${r1((localStorage.getItem(KEY2) || '').length / 1024)} KB</td></tr><tr><th>Clean-up protection</th><td>${per ? 'Protected' : 'Standard (clearing site data erases it)'}</td></tr><tr><th>Backup file on your drive</th><td>${fs}</td></tr></table>`;
  $('#filebtns').innerHTML = sup ? `<button class="btn" data-act="link">${fileState === 'reconnect' ? 'Reconnect backup file' : fileState === 'linked' ? 'Link a different file' : 'Link a backup file'}</button>` : '';
}
async function doCopy() {
  const o = $('#codeout'); o.select();
  try { await navigator.clipboard.writeText(o.value); } catch (err) { document.execCommand('copy'); }
  msg('Code copied. Paste it into Sync on your other device.');
}
async function doDownload() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([await pack(JSON.stringify(encode(D)))], { type: 'text/plain' }));
  a.download = 'project-ascend-data.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  msg('Data file downloaded. Keep it somewhere safe or move it to another device.');
}
async function doImport(code) {
  try {
    const nd = decode(JSON.parse(await unpack(code))), n = Object.keys(nd.days).length;
    try { localStorage.setItem(PREV, localStorage.getItem(KEY2) || ''); } catch (err) { /* ignore */ }
    D = nd; save(); render(); msg(`Loaded ${n} days of data.`);
  } catch (err) { msg('That code could not be read. Copy the whole code, starting with ASC1, and try again.'); }
}
function doUndo() {
  try { const p = localStorage.getItem(PREV); if (!p) throw new Error('none'); D = decode(JSON.parse(p)); save(); render(); msg('Previous data restored.'); } catch (err) { msg('Nothing to undo.'); }
}
async function doLink() {
  try {
    let changed = false;
    if (fileH && fileState === 'reconnect') { if ((await fileH.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('denied'); fileState = 'linked'; changed = await readFile(); }
    else { fileH = await showSaveFilePicker({ suggestedName: 'project-ascend-data.txt', types: [{ description: 'Text file', accept: { 'text/plain': ['.txt'] } }] }); await idbSet('fh', fileH); fileState = 'linked'; }
    await writeFile(); if (changed) render(); else fillSync(); msg('Backup file linked.');
  } catch (err) { msg('No backup file was linked.'); }
}
// Flush the mirror and file when the tab is hidden or closed
document.addEventListener('visibilitychange', () => { if (document.hidden) { idbSet('data', JSON.stringify(encode(D))); writeFile(); } });
window.addEventListener('pagehide', () => idbSet('data', JSON.stringify(encode(D))));

/* ---------- 10. APP SHELL: toast, sheets, timetable, body info, delete ---------- */
const LOGO = n => `<svg width="${n}" height="${n}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#121826"/><path d="M16 52l16-16 16 16" fill="none" stroke="#2f507a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 38l16-16 16 16" fill="none" stroke="#5aa9ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const toast = t => { const n = $('#toast'); n.textContent = t; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), 2600); };
function openSheet(html, cls) { const s = $('#sheet'); s.className = 'open ' + (cls || ''); s.innerHTML = `<div class="shade" data-act="shut"></div><div class="panel" role="dialog" aria-modal="true">${html}</div>`; }
function closeSheet() { const s = $('#sheet'); s.className = ''; s.innerHTML = ''; }
let ip = null; // install prompt (Android Chrome)
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); ip = ev; if (view === 'more') render(false); });

// --- Timetable editor (used by first-run setup and More > Timetable) ---
const DORDER = [1, 2, 3, 4, 5, 6, 0], DSHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let ttDay = new Date().getDay(), su = 0, pk = { d: 1, key: 'k', q: '', cat: 'All', form: false }, delPos = '';
const pday = d => D.plan[d] || (D.plan[d] = { n: '', r: 1, u: [], k: [] });
function ttHTML() {
  const d = ttDay, p = D.plan[d] || {}, train = D.plan[d] && !p.r;
  const list = (key, label, add) => `<h3 class="sec-h">${label}</h3>${(p[key] || []).map((id, i, a) => `<div class="trow"><div><b>${esc(LIB[id] ? LIB[id].n : id)}</b><small>${LIB[id] ? TYPE[LIB[id].t] : ''}</small></div><div class="tbt">
    <button data-act="mv" data-key="${key}" data-i="${i}" data-n="-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button data-act="mv" data-key="${key}" data-i="${i}" data-n="1" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button data-act="rm" data-key="${key}" data-i="${i}" aria-label="Remove">✕</button></div></div>`).join('') || '<p class="muted">Nothing added yet.</p>'}<button class="btn wide" data-act="addx" data-key="${key}">+ ${add}</button>`;
  return `<div class="chips days">${DORDER.map(x => `<button class="chip ${x === d ? 'on' : ''}" data-act="ttd" data-d="${x}">${DSHORT[x]}${D.plan[x] && !D.plan[x].r ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
  <div class="card"><h3>${DAYS[d]}</h3><div class="seg"><button class="${train ? 'on' : ''}" data-act="tton">Training day</button><button class="${train ? '' : 'on'}" data-act="ttoff">Rest day</button></div>
  ${train ? `<label class="fl" style="margin-top:12px"><span>Day name (optional)</span>${field(`plan.${d}.n`, 'text', 'e.g. Upper body')}</label>${list('u', 'Warm-up', 'Add warm-up')}${list('k', 'Exercises', 'Add exercises')}` : '<p class="muted" style="margin-top:10px">Rest day: optional walking, sleep, water and notes.</p>'}</div>`;
}
// --- Exercise picker with search ---
function openPicker(d, key) {
  pk = { d, key, q: '', cat: key === 'u' ? 'Warm-up & Mobility' : 'All', form: false };
  openSheet(`<div class="phead"><h3>${key === 'u' ? 'Warm-up' : 'Exercises'} for ${DAYS[d]}</h3><button class="btn" data-act="shut">Done</button></div><input id="psearch" type="search" placeholder="Search ${Object.keys(LIB).length} exercises" autocomplete="off"><div class="chips" id="pchips" style="margin-top:10px"></div><div id="plist"></div>`, 'tall');
  fillPicker();
}
function fillPicker() {
  const q = pk.q.trim().toLowerCase(), toks = q.split(/\s+/).filter(Boolean), cur = pday(pk.d)[pk.key] || [];
  const res = Object.values(LIB).filter(x => toks.every(t => x.n.toLowerCase().includes(t)) && (q || pk.cat === 'All' || x.c === pk.cat))
    .sort((a, b) => (q ? (+b.n.toLowerCase().startsWith(q)) - (+a.n.toLowerCase().startsWith(q)) : 0) || a.n.localeCompare(b.n));
  $('#pchips').innerHTML = ['All', ...CATS].map(c => `<button class="chip ${c === pk.cat && !q ? 'on' : ''}" data-act="pcat" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  $('#plist').innerHTML = res.slice(0, 120).map(x => `<button class="prow ${cur.includes(x.id) ? 'on' : ''}" data-act="ptog" data-id="${x.id}"><span><b>${esc(x.n)}</b><small>${esc(x.c)} · ${TYPE[x.t]}</small></span><i class="tick"></i></button>`).join('')
    + (res.length > 120 ? `<p class="muted" style="padding:8px 0">Showing 120 of ${res.length}. Type to narrow it down.</p>` : '') + (res.length ? '' : '<p class="empty">No exercise found.</p>')
    + `<button class="btn wide" data-act="cform">${pk.form ? 'Hide' : '+ Create your own exercise'}</button>`
    + (pk.form ? `<div class="card" style="margin-top:10px"><label class="fl"><span>Name</span><input id="cname" type="text" value="${esc(pk.q)}"></label><label class="fl"><span>Type</span><select id="ctype"><option value="w">Weights: weight, sets, reps</option><option value="b">Bodyweight: sets, reps or duration</option><option value="d">Distance: distance, time, speed</option><option value="t">Time: duration</option></select></label><button class="btn pri wide" data-act="cadd">Add exercise</button></div>` : '');
}
// --- Body info (everything about your body) ---
const PF = [
  ['Basics', [['name', 'Name', 'text'], ['sex', 'Sex', 'sel', 'Male|Female|Other'], ['dob', 'Date of birth', 'date'], ['height', 'Height (cm)', 'num'], ['weight', 'Starting weight (kg)', 'num'], ['goalw', 'Goal weight (kg)', 'num'], ['bf', 'Body fat (%)', 'num']]],
  ['Measurements (cm)', [['neck', 'Neck', 'num'], ['shoulders', 'Shoulders', 'num'], ['chest', 'Chest', 'num'], ['arm', 'Upper arm', 'num'], ['forearm', 'Forearm', 'num'], ['waist', 'Waist', 'num'], ['hips', 'Hips', 'num'], ['thigh', 'Thigh', 'num'], ['calf', 'Calf', 'num'], ['wrist', 'Wrist', 'num']]],
  ['Health', [['rhr', 'Resting heart rate (bpm)', 'num'], ['bp', 'Blood pressure', 'text'], ['blood', 'Blood group', 'sel', 'A+|A-|B+|B-|AB+|AB-|O+|O-'], ['hand', 'Dominant hand', 'sel', 'Right|Left|Both'], ['injuries', 'Injuries or pain areas', 'area'], ['conditions', 'Medical conditions', 'area'], ['meds', 'Medications and supplements', 'area'], ['allergies', 'Allergies', 'area']]],
  ['Lifestyle', [['activity', 'Daily activity', 'sel', 'Mostly sitting|Lightly active|Active|Very active'], ['job', 'Job or study', 'text'], ['sleepgoal', 'Sleep goal (hours)', 'num'], ['watergoal', 'Water goal (litres)', 'num'], ['diet', 'Diet', 'sel', 'No preference|Vegetarian|Vegan|Eggetarian|Halal|Keto|Other'], ['meals', 'Meals per day', 'num']]],
  ['Training', [['goal', 'Main goal', 'sel', 'Lose fat|Build muscle|Get stronger|Improve fitness|Stay healthy'], ['exp', 'Experience', 'sel', 'Beginner|Intermediate|Advanced'], ['where', 'Where you train', 'sel', 'Gym|Home|Outdoors|Mixed'], ['equip', 'Equipment you have', 'area'], ['target', 'Training days per week', 'num'], ['about', 'Anything else', 'area']]]
];
const profField = ([k, l, t, o]) => { const p = 'prof.' + k, v = get(p) ?? ''; return `<label class="fl"><span>${l}</span>${t === 'sel' ? `<select data-p="${p}"><option value="">Select</option>${o.split('|').map(x => `<option ${v === x ? 'selected' : ''}>${x}</option>`).join('')}</select>` : t === 'area' ? `<textarea data-p="${p}">${esc(v)}</textarea>` : field(p, t === 'num' ? 'number' : t, '')}</label>`; };
const profFields = only => PF.flatMap(g => g[1]).filter(f => only.includes(f[0])).map(profField).join('');
function profCalc() {
  const pf = D.prof || {}, w = (wList().pop() || {}).v || num(pf.weight), h = num(pf.height), a = pf.dob ? Math.floor((Date.now() - new Date(pf.dob)) / 31557600000) : 0;
  const bmi = w && h ? r1(w / ((h / 100) ** 2)) : 0, bmr = w && h && a ? Math.round(10 * w + 6.25 * h - 5 * a + (pf.sex === 'Male' ? 5 : pf.sex === 'Female' ? -161 : -78)) : 0;
  const f = [1.2, 1.375, 1.55, 1.725][['Mostly sitting', 'Lightly active', 'Active', 'Very active'].indexOf(pf.activity)] || 0, dash = v => v || '-';
  return `<h3>Quick numbers</h3><table><tr><th>Age</th><td>${dash(a)}</td></tr><tr><th>BMI</th><td>${dash(bmi)}</td></tr><tr><th>Resting calories (BMR)</th><td>${bmr ? bmr + ' kcal' : '-'}</td></tr><tr><th>Maintenance calories</th><td>${bmr && f ? Math.round(bmr * f) + ' kcal' : '-'}</td></tr></table><small>Estimates from height, latest body weight, age, sex and activity. Not medical advice.</small>`;
}
// --- Views added to the main views object ---
const tile = (v, t, s) => `<button class="tile" data-act="nav" data-v="${v}"><b>${t}</b><small>${s}</small></button>`;
views.track = () => `<div class="tiles">${tile('body', 'Body weight', 'Daily weight and trend')}${tile('nut', 'Nutrition', 'Protein and water')}${tile('sleep', 'Sleep', 'Hours and quality')}${tile('notes', 'Notes', 'Daily journal')}${tile('habit', 'Self-control', 'Streaks and triggers')}</div>`;
views.more = () => `<div class="tiles">${tile('prof', 'Body info', 'Everything about your body')}${tile('tt', 'Timetable', 'Days, warm-ups, exercises')}${tile('sync', 'Sync and backup', 'Your data code')}${ip ? '<button class="tile" data-act="install"><b>Install app</b><small>Add to home screen</small></button>' : ''}<button class="tile" data-act="about"><b>About</b><small>Version and help</small></button></div><button class="btn danger wide" data-act="del">Delete all data</button>`;
views.prof = () => `<div class="card" id="pcalc"></div>${PF.map(([g, f]) => `<h3 class="sec-h">${g}</h3><div class="card">${f.map(profField).join('')}</div>`).join('')}`;
views.tt = () => `<p class="muted" style="margin-bottom:12px">Choose which days you train, then add a warm-up and your exercises for each day.</p>${ttHTML()}`;
views.setup = () => {
  const dots = `<div class="dots">${[0, 1, 2].map(i => `<i class="${i <= su ? 'on' : ''}"></i>`).join('')}</div>`;
  if (su === 0) return `<div class="welcome">${LOGO(88)}<h1>Project Ascend</h1><p class="muted">Your personal gym companion. Set it up once and it remembers everything on this phone.</p><p class="muted">First a little about you, then your weekly timetable.</p><button class="btn pri wide" data-act="sunext">Get started</button></div>`;
  if (su === 1) return `${dots}<h2>About you</h2><p class="muted" style="margin:6px 0 14px">All optional. You can fill in the rest later in More, Body info.</p><div class="card">${profFields(['name', 'sex', 'dob', 'height', 'weight', 'goal'])}</div><div class="row2"><button class="btn" data-act="suback">Back</button><button class="btn pri" data-act="sunext">Next</button></div>`;
  return `${dots}<h2>Your timetable</h2><p class="muted" style="margin:6px 0 14px">Pick your training days, then add a warm-up and exercises to each. You can change this any time in More, Timetable.</p>${ttHTML()}<div class="row2"><button class="btn" data-act="suback">Back</button><button class="btn pri" data-act="sufinish">Finish</button></div>`;
};
// --- Delete all data: two warnings, the Delete button jumps to a different corner each time ---
function delAsk(step) {
  const POS = ['tl', 'tr', 'bl', 'br'], opp = { tl: 'br', tr: 'bl', bl: 'tr', br: 'tl' }, ch = POS.filter(p => p !== delPos);
  delPos = ch[Math.floor(Math.random() * ch.length)];
  const t = step === 1 ? ['Delete all data?', 'This erases your timetable, workouts, body info, notes and every log on this phone. It cannot be undone. Copy your sync code first if you want a backup.'] : ['Last chance', 'Are you completely sure? Everything will be erased right now.'];
  openSheet(`<h3>${t[0]}</h3><p class="muted" style="margin-top:6px">${t[1]}</p><div class="dz"><button class="btn danger z-${delPos}" data-act="delgo" data-s="${step}" disabled>Delete (<span id="cd">2</span>)</button><button class="btn z-${opp[delPos]}" data-act="shut">Keep my data</button></div>`, 'modal');
  let n = 2; const iv = setInterval(() => { const c = $('#cd'); if (!c) return clearInterval(iv); n--; if (n <= 0) { clearInterval(iv); const b = $('[data-act=delgo]'); if (b) { b.disabled = false; b.textContent = 'Delete'; } } else c.textContent = n; }, 1000);
}
async function wipe() {
  wiped = true; clearTimeout(idbTimer); clearTimeout(fileTimer);
  try { if (fileH) { const w = await fileH.createWritable(); await w.write(''); await w.close(); } } catch (err) { /* ignore */ }
  try { [KEY, KEY2, PREV].forEach(k => localStorage.removeItem(k)); } catch (err) { /* ignore */ }
  await new Promise(r => { try { const q = indexedDB.deleteDatabase('projectAscend'); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch (err) { r(); } });
  location.reload();
}
// --- All button actions (data-act) for the shell ---
const ACT = {
  shut: closeSheet,
  ttd: b => { ttDay = +b.dataset.d; render(false); },
  tton: () => { pday(ttDay).r = 0; save(); render(false); },
  ttoff: () => { pday(ttDay).r = 1; save(); render(false); },
  mv: b => { const a = pday(ttDay)[b.dataset.key], i = +b.dataset.i, j = i + +b.dataset.n; [a[i], a[j]] = [a[j], a[i]]; save(); render(false); },
  rm: b => { pday(ttDay)[b.dataset.key].splice(+b.dataset.i, 1); save(); render(false); },
  addx: b => openPicker(ttDay, b.dataset.key),
  pcat: b => { pk.cat = b.dataset.c; fillPicker(); },
  ptog: b => { const a = pday(pk.d)[pk.key] || (pday(pk.d)[pk.key] = []), id = b.dataset.id, i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); save(); fillPicker(); render(false); },
  cform: () => { pk.form = !pk.form; fillPicker(); },
  cadd: () => {
    const n = $('#cname').value.trim(), id = slug(n); if (!id) return toast('Enter a name first');
    if (!LIB[id]) { const t = $('#ctype').value; LIB[id] = { id, n, t, c: 'Custom' }; D.custom.push({ id, n, t }); if (!CATS.includes('Custom')) CATS.push('Custom'); }
    const a = pday(pk.d)[pk.key]; if (!a.includes(id)) a.push(id);
    save(); pk.form = false; pk.q = ''; $('#psearch').value = ''; fillPicker(); render(false); toast('Added ' + n);
  },
  sunext: () => { su++; render(); window.scrollTo(0, 0); },
  suback: () => { su--; render(); window.scrollTo(0, 0); },
  sufinish: () => { D.setup = true; save(); view = 'dash'; render(); window.scrollTo(0, 0); toast('You are all set'); },
  del: () => { delPos = ''; delAsk(1); },
  delgo: b => { if (b.dataset.s === '1') delAsk(2); else wipe(); },
  about: () => openSheet(`<div style="text-align:center">${LOGO(64)}<h3 style="margin-top:8px">Project Ascend</h3><p class="muted" style="margin:8px 0">Version 1.0. Everything is stored on this phone and nothing is uploaded.</p><p class="muted">Android: browser menu, Install app. iPhone: Share, Add to Home Screen.</p></div><button class="btn wide" data-act="shut">Close</button>`, 'modal'),
  install: () => { if (ip) { ip.prompt(); ip = null; } }
};

/* ---------- 9. START ---------- */
render();
boot();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
