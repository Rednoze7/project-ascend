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
const LIBSRC = `Chest|w|Barbell Bench Press,Incline Barbell Bench Press,Decline Bench Press,Dumbbell Bench Press,Incline Dumbbell Press,Machine Chest Press,Incline Machine Chest Press,Dumbbell Fly,Cable Fly,Pec Deck,Push-ups:b,Incline Push-ups:b,Decline Push-ups:b,Diamond Push-ups:b,Dips:b,Smith Machine Bench Press,Low-to-High Cable Fly,High-to-Low Cable Fly,Svend Press,Landmine Press,Floor Press,Dumbbell Pullover,Machine Fly,Assisted Dips,Archer Push-ups:b,Clap Push-ups:b,Wide Push-ups:b,Knee Push-ups:b,Hindu Push-ups:b,Pseudo Planche Push-ups:b,Ring Push-ups:b
Back|w|Lat Pulldown,Wide-Grip Lat Pulldown,Seated Cable Row,Seated Row,Barbell Row,Dumbbell Row,T-Bar Row,Chest-Supported Row,Machine Row,Deadlift,Rack Pull,Shrugs,Reverse Fly,Face Pulls,Straight-Arm Pulldown,Assisted Pull-ups,Pull-ups:b,Chin-ups:b,Inverted Row:b,Back Extensions:b,Superman:b,Neutral-Grip Pulldown,Close-Grip Pulldown,Single-Arm Lat Pulldown,Single-Arm Cable Row,Meadows Row,Pendlay Row,Seal Row,Landmine Row,Trap Bar Deadlift,Sumo Deadlift,Weighted Hyperextension,Reverse Pec Deck,Dumbbell Shrugs,Wide-Grip Pull-ups:b,Neutral-Grip Pull-ups:b,Negative Pull-ups:b,Australian Pull-ups:b,Scapular Pulls:b,Towel Rows:b,Ring Rows:b
Shoulders|w|Barbell Overhead Press,Dumbbell Shoulder Press,Machine Shoulder Press,Arnold Press,Lateral Raises,Front Raises,Cable Lateral Raise,Rear Delt Fly,Upright Row,Pike Push-ups:b,Machine Lateral Raise,Cable Front Raise,Seated Dumbbell Press,Push Press,Landmine Shoulder Press,Z Press,Bent-Over Lateral Raise,Plate Front Raise,Cuban Press,Y Raises,Dumbbell Rear Delt Row,Handstand Push-ups:b,Wall Walks:b,Wall Handstand Hold:t
Biceps|w|Barbell Curl,Dumbbell Bicep Curls,Hammer Curls,Preacher Curl,Incline Dumbbell Curl,Cable Curl,Concentration Curl,EZ-Bar Curl,Spider Curl,Zottman Curl,Cross-Body Hammer Curl,Reverse Curl,Drag Curl,Bayesian Cable Curl,Machine Preacher Curl,Chin-up Hold:t
Triceps|w|Rope Triceps Pushdown,Triceps Pushdown,Overhead Triceps Extension,Skull Crushers,Close-Grip Bench Press,Triceps Kickbacks,Bench Dips:b,Cable Overhead Triceps Extension,Single-Arm Pushdown,JM Press,Tate Press,Machine Triceps Dip,Close-Grip Push-ups:b,Parallel Bar Dips:b,Ring Dips:b
Forearms and Grip|w|Wrist Curls,Reverse Wrist Curls,Farmer's Carries,Dead Hang:t,Finger Curls,Wrist Roller,Plate Pinch Hold:t,Towel Hangs:t,Fat Grip Hangs:t,Gripper Squeezes:b
Legs|w|Barbell Squat,Goblet Squats,Front Squat,Smith Machine Squat,Hack Squat,Leg Press,Bulgarian Split Squat,Walking Lunges,Reverse Lunges,Dumbbell Step-ups,Dumbbell Romanian Deadlift,Barbell Romanian Deadlift,Stiff-Leg Deadlift,Leg Extension,Seated Leg Curl,Lying Leg Curl,Standing Calf Raises,Seated Calf Raises,Hip Adduction Machine,Hip Abduction Machine,Sumo Squat,Bodyweight Squats:b,Jump Squats:b,Step-ups:b,Box Jumps:b,Nordic Curl:b,Wall Sit:t,Pause Squat,Box Squat,Zercher Squat,Safety Bar Squat,Belt Squat,Pendulum Squat,Sissy Squat,Split Squat,Curtsy Lunge,Lateral Lunge,Deficit Reverse Lunge,Leg Press Calf Raise,Donkey Calf Raise,Tibialis Raise,Glute-Ham Raise,Single-Leg Romanian Deadlift,Cable Pull-Through,Reverse Hyperextension,Cable Hip Abduction,Cossack Squat:b,Pistol Squat:b,Shrimp Squat:b,Lunges:b,Jumping Lunges:b,Skater Hops:b,Bodyweight Calf Raises:b,Single-Leg Calf Raises:b
Glutes|w|Hip Thrust,Cable Kickback,Good Mornings,Glute Bridges:b,Single-Leg Glute Bridge:b,Donkey Kicks:b,Fire Hydrants:b,Frog Pumps:b,Barbell Glute Bridge,Single-Leg Hip Thrust,Kettlebell Sumo Deadlift,Banded Lateral Walks:b,Banded Clamshells:b,Banded Glute Bridge:b,Quadruped Hip Extension:b
Core|b|Plank,Side Plank,Dead Bugs,Bird Dogs,Crunches,Bicycle Crunches,Russian Twists,Leg Raises,Hanging Knee Raises,Hanging Leg Raises,Ab Wheel Rollout,Mountain Climbers,Flutter Kicks,V-Ups,Sit-ups,Reverse Crunch,Single-leg Balance,Hollow Hold:t,Cable Crunch:w,Pallof Press:w,Woodchopper:w,Core Circuit:t,Dragon Flag,Hanging Windshield Wipers,Toes to Bar,Hanging Oblique Raises,Cable Rotation:w,Landmine Twist:w,Suitcase Carry:w,Plank Shoulder Taps,Plank to Push-up,Copenhagen Plank,Heel Touches,Windshield Wipers,Stir the Pot,Decline Sit-ups,Weighted Plank,Hollow Rocks,Jackknife Sit-ups,Seated Knee Tucks,L-Sit:t,Reverse Plank:t,RKC Plank:t,Bear Crawl:t,Pallof Hold:t
Calisthenics|b|Muscle-ups,L-Sit Pull-ups,Archer Pull-ups,Typewriter Pull-ups,Burpee Pull-ups,Chin-up Negatives,One-Arm Push-up Progression,Skin the Cat,Handstand Hold:t,Tuck Planche Hold:t,Front Lever Hold:t,Back Lever Hold:t,Frog Stand:t,Planche Lean:t
Cardio|d|Treadmill,Treadmill Run,Treadmill Walk,Incline Treadmill Walking,Moderate Steady Cardio,Controlled Faster Intervals,Running Intervals,Sprint Intervals,Outdoor Run,Outdoor Walk,Stationary Cycling,Outdoor Cycling,Assault Bike,Rowing Machine,Elliptical,Stair Climber,Ski Erg,Swimming,Hiking,Jump Rope:t,Battle Ropes:t,Burpees:b,Jumping Jacks:b,High Knees:b,Shadow Boxing:t,Heavy Bag:t,Treadmill Jog,Treadmill Hill Intervals,Interval Run,Tempo Run,Long Run,Fartlek,Hill Sprints,Trail Run,Brisk Walk,Power Walking,Nordic Walking,Stationary Bike Intervals,Spinning Class,Rowing Intervals,Versa Climber,Jacob's Ladder,Stair Climbing,Stair Sprints,Lap Swimming,Open Water Swim,Aqua Jogging,Kayaking,Outdoor Rowing,Cross-Country Skiing,Roller Skating,Ice Skating,Kickboxing,HIIT Circuit:t,Tabata:t,EMOM:t,AMRAP:t,Circuit Training:t,Double Unders:b,Jump Rope Intervals:t
Warm-up & Mobility|t|Stretching,Full Body Stretching,Dynamic Stretching,Static Stretching,Foam Rolling,Hip Mobility,Shoulder Mobility,Ankle Mobility,Thoracic Spine Mobility,Neck Mobility,Wrist Mobility,Cat-Cow,World's Greatest Stretch,Arm Circles,Leg Swings,Hip Circles,Glute Activation,Light Cardio,Mobility Routine,Gentle Mobility,Child's Pose,Pigeon Stretch,Hamstring Stretch,Quad Stretch,Chest Stretch,Shoulder Stretch,Yoga Flow,Band Pull-Aparts:b,Easy Treadmill Warm-up:d,Light Cycling:d,Easy Rowing:d,90/90 Hip Switches,Hip Flexor Stretch,Couch Stretch,Frog Stretch,Butterfly Stretch,Figure-Four Stretch,Calf Stretch,Doorway Chest Stretch,Thread the Needle,Open Books,Scapular Wall Slides,Shoulder Dislocates,Shoulder External Rotation,Inchworms,Lunge with Rotation,Walking Knee Hugs,Walking Quad Pulls,A-Skips,B-Skips,Butt Kicks,Carioca,Bodyweight Warm-up Circuit,Torso Twists,Neck Rolls,Wrist Circles,Ankle Circles,Spinal Waves,Downward Dog,Cobra Stretch,Sun Salutations,Lizard Pose,Happy Baby,Seated Forward Fold,Standing Forward Fold,Lacrosse Ball Release,Banded Shoulder Distraction,Deep Squat Hold,Jefferson Curl,Hip Airplanes,Banded Hip Opener,Cossack Stretch,Adductor Rock-backs,Wall Slides,Hip CARs,Shoulder CARs
Athletic and Functional|t|Agility Ladder / Coordination Drills,Agility Drills,Coordination Drills,Cone Drills,Conditioning Circuit,Plyometric Jumps:b,Broad Jumps:b,Lateral Bounds:b,Shuttle Runs:d,Sprints:d,Sled Push:w,Sled Pull:w,Kettlebell Swings:w,Turkish Get-up:w,Medicine Ball Slams:w,Goblet Carry:w,Overhead Carry:w,Zercher Carry:w,Yoke Walk:w,Sandbag Carry:w,Sandbag Over Shoulder:w,Tire Flip:w,Sledgehammer Slams:w,Kettlebell Clean:w,Kettlebell Snatch:w,Kettlebell Windmill:w,Kettlebell Halo:w,Barbell Clean:w,Power Clean:w,Hang Clean:w,Snatch:w,Push Jerk:w,Thruster:w,Wall Ball:w,Medicine Ball Throws:w,Rotational Throws:w,Rope Climb:b,Depth Jumps:b,Tuck Jumps:b,Single-Leg Hops:b,Bounding:b,Hurdle Hops:b,Crab Walk,Duck Walk,Ladder Drills,Reaction Drills,T-Drill,5-10-5 Shuttle,Skipping Drills,Balance Board,BOSU Balance,Stability Ball Work
Sports and Recovery|t|Optional Walking,Recovery Walks,Yoga,Pilates,Boxing,Martial Arts,Football,Basketball,Cricket,Badminton,Tennis,Dancing,Climbing,Sauna,Volleyball,Beach Volleyball,Rugby,Hockey,Table Tennis,Squash,Pickleball,Padel,Golf,Skateboarding,Surfing,Paddleboarding,Bouldering,Parkour,Gymnastics,CrossFit Class,HIIT Class,Zumba,Aerobics,Taekwondo,Karate,Judo,Brazilian Jiu-Jitsu,Wrestling,Muay Thai,Tai Chi,Meditation,Breathwork,Massage,Ice Bath,Steam Room,Evening Walk,Active Recovery Ride:d,Recovery Jog:d,Cycling Commute:d`;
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
    const ov = y.ov || {}, oa = trim([ov.swap === 'rest' ? 8 : typeof ov.swap === 'number' ? ov.swap + 1 : 0, ov.name || '', ov.wu || 0, ov.wk || 0]); // swap: 0 none, 1-7 weekday+1, 8 rest
    const day = trim([Object.keys(x).length ? x : 0, arr([nz(p.b), nz(p.l), nz(p.d), nz(p.s)]), arr([nz(s.h), QUAL.indexOf(s.q) + 1]), nz(y.bw), nz(y.water), y.notes || '', ha, oa.length ? oa : 0]);
    if (day.length) out[k] = day;
  });
  return { v: 2, t: d.t || 0, g: nz(d.goal), d: out, s: d.setup ? 1 : 0,
    pl: Object.fromEntries(Object.entries(d.plan || {}).map(([k, p]) => [k, [p.n || '', p.r ? 1 : 0, p.u || [], p.k || []]])),
    cx: (d.custom || []).map(c => [c.id, c.n, c.t]), rm: d.rem || remDef(), ac: (d.acct || {}).email || '', pf: Object.fromEntries(Object.entries(d.prof || {}).filter(([, v]) => v !== '' && v != null)) };
}
function decode(o) {
  if (!o || o.v !== 2 || typeof o.d !== 'object') throw new Error('bad data');
  const R = { goal: o.g, t: o.t || 0, days: {}, setup: !!o.s, custom: (o.cx || []).map(([id, n, t]) => ({ id, n, t })), prof: o.pf || {}, rem: Object.assign(remDef(), o.rm || {}), acct: { email: o.ac || '' },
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
    if (a[7]) { const v7 = a[7], o = {}; if (v7[0]) o.swap = v7[0] === 8 ? 'rest' : v7[0] - 1; if (v7[1]) o.name = v7[1]; if (Array.isArray(v7[2])) o.wu = v7[2]; if (Array.isArray(v7[3])) o.wk = v7[3]; if (Object.keys(o).length) y.ov = o; }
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

const remDef = () => ({ dOn: false, dT: '18:00', sOn: false, sT: '21:30', mOn: false, mD: 1, mT: '09:00', gOn: true });
const fresh = () => ({ goal: 150, days: {}, t: 0, setup: false, plan: {}, custom: [], prof: {}, rem: remDef(), acct: { email: '' } });
let D = load(), fileH = null, fileState = '', fileAt = 0, fileSynced = false, fileAsked = false, lastSaved = '', idbTimer, fileTimer, wiped = false;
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
  lastSaved = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); refreshBadge();
}
const get = p => p.split('.').reduce((o, k) => o == null ? o : o[k], D);
function set(p, v) {
  const a = p.split('.'); let o = D;
  a.slice(0, -1).forEach(k => { o = o[k] || (o[k] = {}); });
  o[a.pop()] = v; save();
}
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('projectAscend', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbSet(k, v) { if (wiped) return; try { const db = await idb(); await new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = t.onerror = t.onabort = () => res(); }); db.close(); } catch (err) { /* ignore */ } }
async function idbGet(k) { try { const db = await idb(); const v = await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); db.close(); return v; } catch (err) { return undefined; } }
async function idbDel(k) { try { const db = await idb(); await new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = t.onerror = t.onabort = () => res(); }); db.close(); } catch (err) { /* ignore */ } }
function adopt(nd) { D = nd; const s = JSON.stringify(encode(D)); try { localStorage.setItem(KEY2, s); } catch (err) { /* ignore */ } idbSet('data', s); }
// ----- Backup file on your drive (Chrome / Edge on a computer) -----
// Why it asks again: the browser keeps the file handle in IndexedDB ("fh") indefinitely, but the PERMISSION to read and write
// the file is only granted for a session. It is dropped when every tab of the app is closed (or the tab sits in the background
// for a while), and a page may only ask for it back from a real tap. Chrome 122+ offers "Allow on every visit" in that prompt,
// and an installed app keeps the permission automatically, but the first request each session still needs a tap.
// So: the handle is never deleted except by "Stop using this file". boot() only checks the permission quietly, and the first tap
// in the app (or the header message) asks once and syncs straight away.
// States: '' = no file linked | 'reconnect' = linked, needs one tap | 'linked' = active this session | 'missing' = moved or deleted
const fileOK = () => !!window.showSaveFilePicker;
const fname = () => (fileH && fileH.name) || 'your backup file';
function fileErr(err) { const n = err && err.name; if (n === 'NotFoundError') fileState = 'missing'; else if (n === 'NotAllowedError' || n === 'SecurityError') fileState = 'reconnect'; }
function refreshBadge() { // header text: "Saved 10:32", or a tap-to-fix message when the backup file needs attention
  const n = document.getElementById('saved'); if (!n) return;
  if (fileH && fileOK() && (fileState === 'reconnect' || fileState === 'missing')) {
    n.textContent = fileState === 'missing' ? 'Backup file missing. Tap to fix' : 'Backup file: tap to reconnect';
    n.dataset.act = fileState === 'missing' ? 'link' : 'reauth'; n.style.cssText = 'color:var(--mid);cursor:pointer;padding:12px 6px';
  } else { n.textContent = lastSaved ? 'Saved ' + lastSaved + (fileState === 'linked' && fileAt ? ' · file synced' : '') : ''; delete n.dataset.act; n.style.cssText = ''; }
}
async function filePerm(ask) { // 'granted' | 'prompt' | 'denied'. Asking only works straight after a tap.
  try { const o = { mode: 'readwrite' }; let p = await fileH.queryPermission(o); if (p !== 'granted' && ask) p = await fileH.requestPermission(o); return p; } catch (err) { return 'prompt'; }
}
async function readFile() { // adopt the file's data if it is newer than what the browser holds
  try { const t = await (await fileH.getFile()).text(); if (!t.trim()) return false; const nd = decode(JSON.parse(await unpack(t))); if (nd.t > D.t) { adopt(nd); return true; } } catch (err) { fileErr(err); }
  return false;
}
async function writeFile() {
  if (!fileH || fileState !== 'linked' || !fileSynced || wiped) return; // never write before the file has been read this session
  try { const w = await fileH.createWritable(); await w.write(await pack(JSON.stringify(encode(D)))); await w.close(); fileAt = Date.now(); } catch (err) { fileErr(err); }
  refreshBadge();
}
async function fileConnect(ask) { // check or request access, read newer data, then write straight away. Returns true when the file is active.
  if (!fileH || !fileOK()) return false;
  if ((await filePerm(ask)) !== 'granted') { fileState = 'reconnect'; refreshBadge(); return false; }
  fileState = 'linked'; const changed = await readFile();
  if (fileState === 'linked') { fileSynced = true; await writeFile(); }
  refreshBadge(); if (changed) render(false); else if (view === 'sync') fillSync();
  return fileState === 'linked';
}
// Runs once at start: asks the browser to protect the data, migrates old data, restores from the mirror / file if they are newer
async function boot() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  if (D.t === 0 && Object.keys(D.days).length) { save(); try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ } }
  let changed = false;
  const m = await idbGet('data');
  if (m) { try { const nd = decode(JSON.parse(m)); if (nd.t > D.t) { adopt(nd); changed = true; } } catch (err) { /* ignore */ } }
  else if (Object.keys(D.days).length) idbSet('data', JSON.stringify(encode(D)));
  const h = await idbGet('fh'); // the saved handle is kept as it is, whatever the permission says
  if (h && fileOK()) { fileH = h; await fileConnect(false); }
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
// Plan for one date = the weekly timetable (D.plan, keyed by weekday 0-6) with that date's one-off override applied on top.
// Override lives at D.days[date].ov = { swap: 0-6 | 'rest', name: '...', wu: [exercise ids], wk: [exercise ids] }. D.plan is never changed by it.
const ovOf = k => (D.days[k] || {}).ov || {};
const ovActive = ov => ov.swap !== undefined || !!ov.wu || !!ov.wk || !!ov.name;
const plan = k => {
  const ov = ovOf(k), wd = ov.swap === undefined ? pd(k).getDay() : ov.swap, p = wd === 'rest' ? {} : (D.plan || {})[wd] || {}, off = !!p.r || !p.k && !p.u;
  const ids = a => (a || []).filter(id => LIB[id]), u = ids(ov.wu || (off ? [] : p.u)), kk = ids(ov.wk || (off ? [] : p.k)), g = a => a.map(id => LIB[id]), custom = ovActive(ov);
  return u.length || kk.length ? { name: ov.name || (off ? '' : p.n) || 'Workout', rec: false, wu: g(u), wk: g(kk), uIds: u, kIds: kk, custom } : { name: 'Rest day', rec: true, wu: [], wk: [LIB['optional-walking']], uIds: [], kIds: [], custom };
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
  const O = overload(i.id, k), tgt = O ? `<div class="last"><b>Target today</b>: ${esc(O.next)}</div>` : '';
  const lastTxt = L ? `<b>Last session</b> (${fmtD(L.k)}): ${fmt(i.t, L.e)}` : '<b>Last session</b>: none yet';
  return `<div class="ex ${en.done ? 'done' : ''}"><div class="exh"><label class="chk"><input type="checkbox" data-p="${p}.done" ${en.done ? 'checked' : ''} aria-label="Completed: ${esc(i.n)}"><span></span></label>
  <div><h4>${i.n}</h4><small>${i.min ? i.min + ' min · ' : ''}${TYPE[i.t]}</small></div></div>
  <div class="last">${lastTxt}${i.t === 'b' ? ` · <b>Personal best</b>: <span data-pb="${i.id}"></span>` : ''}</div>${tgt}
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
  ${dayControls(k, pl)}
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
    <div class="stats" id="stats"></div><div class="card quote" id="qw">${quoteInner()}</div>${dayHTML(k, true)}`;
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
    return `<div class="row2" style="margin:0 0 14px"><button class="btn" data-act="nav" data-v="hist">Exercise history</button><button class="btn pri" data-act="report">Feedback PDF</button></div><div class="stats">
    ${card('Weekly completion', Math.round(rangeAvg(MON(t), t)) + '%', 'this week', rangeAvg(MON(t), t))}${card('Monthly completion', Math.round(rangeAvg(t.slice(0, 8) + '01', t)) + '%', 'this month', rangeAvg(t.slice(0, 8) + '01', t))}
    ${card('Current streak', streak() + ' days', 'best: ' + bestStreak() + ' days')}${card('Workout consistency', c.tot ? Math.round(c.done / c.tot * 100) + '%' : '-', `${c.done} of ${c.tot} workouts at ${STREAK_MIN}%+`, c.tot ? c.done / c.tot * 100 : 0)}
    ${card('Average sleep', s.length ? r1(avg(s.map(x => x.h))) + ' h' : '-', s.length + ' nights')}${card('Average protein', pk.length ? Math.round(avg(pk.map(prot))) + ' g' : '-', `goal ${num(D.goal)} g · ${pk.length} days logged`)}
    ${card('Body weight trend', w.length ? (tr > 0 ? '+' : '') + tr + ' kg' : '-', 'last 7 vs previous 7 entries')}${card('Body weight change', w.length > 1 ? (wch > 0 ? '+' : '') + wch + ' kg' : '-', 'since first entry')}</div>
    <div id="goals"></div>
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
const TAB = { dash: 'dash', cal: 'cal', track: 'track', body: 'track', nut: 'track', sleep: 'track', notes: 'track', habit: 'track', stats: 'stats', hist: 'stats', more: 'more', prof: 'more', tt: 'more', sync: 'more', rem: 'more', acct: 'more', card: 'dash', setup: '' };
const UP = { body: 'track', nut: 'track', sleep: 'track', notes: 'track', habit: 'track', hist: 'stats', prof: 'more', tt: 'more', sync: 'more', rem: 'more', acct: 'more', card: 'dash' };
const TITLE = { dash: 'Today', cal: 'Calendar', track: 'Track', body: 'Body weight', nut: 'Nutrition', sleep: 'Sleep', notes: 'Notes', habit: 'Self-control', stats: 'Progress', hist: 'Exercise history', more: 'More', prof: 'Body info', tt: 'Timetable', sync: 'Sync and backup', rem: 'Reminders', acct: 'Account and email', card: 'Motivation card', setup: 'Set up' };
function render(anim = true) {
  if (!D.setup) view = 'setup';
  document.body.classList.toggle('setup', view === 'setup');
  $('#app').innerHTML = `<div class="page ${anim ? '' : 'still'}">${views[view]()}</div>`;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === TAB[view]));
  $('#title').textContent = TITLE[view]; $('#back').hidden = !UP[view]; $('#back').dataset.v = UP[view] || '';
  live(); if (view === 'sync') fillSync(); if (view === 'card') drawPreview();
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
  set_('#stats', statsCards()); set_('#wchart', weightChart()); set_('#sleepsum', sleepSummary()); set_('#cal', calGrid()); set_('#hsum', habitStats()); set_('#pcalc', profCalc()); set_('#hcharts', habitCharts()); set_('#goals', goalsHTML()); set_('#qw', quoteInner());
}
// Any field with data-p saves instantly on every keystroke / tick / selection
document.addEventListener('input', ev => {
  const t = ev.target, p = t.dataset.p;
  if (t.id === 'psearch') { pk.q = t.value; fillPicker(); return; }
  if (t.id === 'cq') { cd.quote = t.value; drawPreview(); return; }
  if (!p) return;
  set(p, t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value);
  if (p.indexOf('rem.') === 0) armRem();
  if (/\.ov\.name$/.test(p)) ovDirty = true;
  live();
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'dsel' && ev.target.value) { sel = ev.target.value; render(); }
  if (ev.target.id === 'hsel') { hx = ev.target.value; render(); }
  if (ev.target.id === 'filein' && ev.target.files[0]) { ev.target.files[0].text().then(doImport); ev.target.value = ''; }
  if (ev.target.id === 'rpa' || ev.target.id === 'rpb') { rp.a = $('#rpa').value; rp.b = $('#rpb').value; fillRep(); }
  if (ev.target.id === 'artin' && ev.target.files[0]) { const im = new Image(); im.onload = () => { cd.img = im; drawPreview(); }; im.src = URL.createObjectURL(ev.target.files[0]); }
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
  const per = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false, sup = fileOK(), at = fileAt ? new Date(fileAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const fs = !sup ? 'Not available in this browser (Chrome or Edge on a computer). Use "Download as file" or the code.' : !fileH ? 'Not linked yet' : fileState === 'linked' ? `Active this session: ${esc(fname())}. ${at ? 'Last saved ' + at + '.' : 'Saved again after your next change.'}` : fileState === 'missing' ? `${esc(fname())} was moved or deleted. Link it again.` : `Linked to ${esc(fname())}. Tap Reconnect once this session to allow access.`;
  $('#storeinfo').innerHTML = `<table><tr><th>Stored in this browser</th><td>${r1((localStorage.getItem(KEY2) || '').length / 1024)} KB</td></tr><tr><th>Clean-up protection</th><td>${per ? 'Protected' : 'Standard (clearing site data erases it)'}</td></tr><tr><th>Backup file on your drive</th><td>${fs}</td></tr></table>${sup ? '<small style="margin-top:8px">Browsers only keep file access for a session. When Chrome asks, choose "Allow on every visit". An installed app remembers it automatically.</small>' : ''}`;
  $('#filebtns').innerHTML = !sup ? '' : !fileH ? '<button class="btn" data-act="link">Link a backup file</button>' : fileState === 'reconnect' ? '<button class="btn pri" data-act="reauth">Reconnect backup file</button><button class="btn" data-act="unlink">Stop using this file</button>' : fileState === 'missing' ? '<button class="btn pri" data-act="link">Link the file again</button><button class="btn" data-act="unlink">Stop using this file</button>' : '<button class="btn" data-act="link">Link a different file</button><button class="btn" data-act="unlink">Stop using this file</button>';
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
  if (!fileOK()) return;
  try {
    if (fileH && fileState === 'reconnect') { fileAsked = true; const ok = await fileConnect(true); msg(ok ? 'Backup file connected and synced.' : 'Permission was not given. Your data is still saved in the app.'); fillSync(); return; }
    const h = await showSaveFilePicker({ suggestedName: 'project-ascend-data.txt', types: [{ description: 'Text file', accept: { 'text/plain': ['.txt'] } }] });
    await idbSet('fh', h); fileH = h; fileState = 'linked'; fileAsked = true; fileSynced = false;
    const changed = await readFile(); fileSynced = true; await writeFile(); refreshBadge();
    if (changed) render(false); else fillSync(); msg('Backup file linked.');
  } catch (err) { if (!err || err.name !== 'AbortError') msg('Could not link the file. Your data is still saved in the app.'); }
}
// Flush the mirror and file when the tab is hidden or closed
document.addEventListener('visibilitychange', () => { if (document.hidden) { idbSet('data', JSON.stringify(encode(D))); writeFile(); } });
window.addEventListener('pagehide', () => idbSet('data', JSON.stringify(encode(D))));

/* ---------- 10. APP SHELL: toast, sheets, timetable, body info, delete ---------- */
const LOGO = n => `<svg width="${n}" height="${n}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#121826"/><path d="M16 52l16-16 16 16" fill="none" stroke="#2f507a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 38l16-16 16 16" fill="none" stroke="#5aa9ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const toast = t => { const n = $('#toast'); n.textContent = t; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), 2600); };
function openSheet(html, cls) { const s = $('#sheet'); s.className = 'open ' + (cls || ''); s.innerHTML = `<div class="shade" data-act="shut"></div><div class="panel" role="dialog" aria-modal="true">${html}</div>`; }
let ovDirty = false;
function closeSheet() { const s = $('#sheet'); s.className = ''; s.innerHTML = ''; if (ovDirty) { ovDirty = false; render(false); } }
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
function openPicker(d, key, date) { // date set = edit that one date's override, not the weekly timetable
  pk = { d, key, date: date || '', q: '', cat: key === 'u' ? 'Warm-up & Mobility' : 'All', form: false };
  openSheet(`<div class="phead"><h3>${key === 'u' ? 'Warm-up' : 'Exercises'} for ${date ? fmtD(date) : DAYS[d]}</h3><button class="btn" data-act="shut">Done</button></div><input id="psearch" type="search" placeholder="Search ${Object.keys(LIB).length} exercises" autocomplete="off"><div class="chips" id="pchips" style="margin-top:10px"></div><div id="plist"></div>`, 'tall');
  fillPicker();
}
function fillPicker() {
  const q = pk.q.trim().toLowerCase(), toks = q.split(/\s+/).filter(Boolean), cur = pk.date ? (pk.key === 'u' ? plan(pk.date).uIds : plan(pk.date).kIds) : (pday(pk.d)[pk.key] || []);
  const res = Object.values(LIB).filter(x => toks.every(t => x.n.toLowerCase().includes(t)) && (q || (pk.cat === '@sel' ? cur.includes(x.id) : pk.cat === 'All' || x.c === pk.cat)))
    .sort((a, b) => (q ? (+b.n.toLowerCase().startsWith(q)) - (+a.n.toLowerCase().startsWith(q)) : pk.cat === '@sel' ? cur.indexOf(a.id) - cur.indexOf(b.id) : 0) || a.n.localeCompare(b.n));
  $('#pchips').innerHTML = [['@sel', 'Selected (' + cur.length + ')'], ['All', 'All'], ...CATS.map(c => [c, c])].map(([c, t]) => `<button class="chip ${c === pk.cat && !q ? 'on' : ''}" data-act="pcat" data-c="${esc(c)}">${esc(t)}</button>`).join('');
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
views.more = () => `<div class="tiles">${tile('prof', 'Body info', 'Everything about your body')}${tile('tt', 'Timetable', 'Days, warm-ups, exercises')}${tile('sync', 'Sync and backup', 'Your data code')}${tileA('report', 'Feedback PDF', 'Report and AI prompt')}${tile('rem', 'Reminders', 'Daily and monthly')}${tile('acct', 'Account and email', 'PIN lock, email')}${tile('card', 'Motivation card', 'Quote and streak image')}${ip ? '<button class="tile" data-act="install"><b>Install app</b><small>Add to home screen</small></button>' : ''}<button class="tile" data-act="about"><b>About</b><small>Version and help</small></button></div><button class="btn danger wide" data-act="del">Delete all data</button>`;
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
  pcat: b => { pk.cat = b.dataset.c; pk.q = ''; const i = $('#psearch'); if (i) i.value = ''; fillPicker(); },
  ptog: b => { const a = pk.date ? ovEdit(pk.date, pk.key) : (pday(pk.d)[pk.key] || (pday(pk.d)[pk.key] = [])), id = b.dataset.id, i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); save(); fillPicker(); render(false); },
  cform: () => { pk.form = !pk.form; fillPicker(); },
  cadd: () => {
    const n = $('#cname').value.trim(), id = slug(n); if (!id) return toast('Enter a name first');
    if (!LIB[id]) { const t = $('#ctype').value; LIB[id] = { id, n, t, c: 'Custom' }; D.custom.push({ id, n, t }); if (!CATS.includes('Custom')) CATS.push('Custom'); }
    const a = pk.date ? ovEdit(pk.date, pk.key) : pday(pk.d)[pk.key]; if (!a.includes(id)) a.push(id);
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

/* ---------- 11. GOALS ENGINE: self-control milestones + progressive overload ---------- */
const MILES = [1, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90, 120, 180, 270, 365];
function scGoals() { // small / medium / big clean-streak goals, always above your current streak
  const cur = cleanStreak(), best = bestClean(), up = MILES.filter(m => m > cur);
  const s = up[0] || cur + 30, m = up[1] || s + 30, b = MILES.find(x => x > Math.max(best, m)) || m * 2;
  return { cur, best, tiers: [['Small', s], ['Medium', m], ['Big', b]].map(([n, d]) => ({ n, d, left: d - cur })) };
}
const INC_SMALL = /lateral|raise|curl|fly|pushdown|extension|kickback|face pull|shrug|wrist|pullover|rear delt/i, INC_BIG = /squat|deadlift|leg press|hip thrust|rack pull|hack|good morning/i;
const repRange = () => { const g = (D.prof || {}).goal; return g === 'Get stronger' ? [4, 6] : g === 'Build muscle' ? [8, 12] : [10, 15]; };
const roundTo = (v, q) => r1(Math.round(v / q) * q);
// Double progression: reach the top of the rep range, then add weight and drop back to the bottom. Tuned by your main goal.
function overload(id, before) {
  const x = LIB[id]; if (!x) return null;
  const s = sessions(id).filter(r => !before || r.k < before); if (!s.length) return null;
  const L = s[s.length - 1].e, P = s.length > 1 ? s[s.length - 2].e : null, P2 = s.length > 2 ? s[s.length - 3].e : null, t = x.t, o = { id, name: x.n, last: fmt(t, L) };
  if (t === 'w' && num(L.weight) > 0) {
    const w = num(L.weight), n = Math.max(1, num(L.sets)), r = num(L.reps), [lo, hi] = repRange(), inc = INC_BIG.test(x.n) ? 5 : INC_SMALL.test(x.n) ? 1 : 2.5, best = Math.max(...s.map(z => num(z.e.weight)));
    const same = (a, b) => a && b && num(a.weight) === num(b.weight) && num(a.reps) === num(b.reps) && num(a.sets) === num(b.sets);
    let nw = w, nr = r + 1, ns = n;
    if (!r) { nr = lo; o.why = 'Log your reps so the app can plan the next step.'; }
    else if (same(L, P) && same(P, P2)) { ns = n + 1; nr = r; o.why = 'Same numbers three sessions running. Add a set, then push for more reps.'; }
    else if (P && num(P.weight) === w && r < num(P.reps) - 1) { nr = num(P.reps); o.why = 'Reps dropped. Hold the weight and get back to your last best reps.'; }
    else if (r >= hi) { nw = w + inc; nr = lo; o.why = `Top of your ${lo}-${hi} rep range. Add ${inc} kg and drop back to ${lo} reps.`; }
    else if (r < lo) { nr = lo; o.why = `Build up to ${lo} reps before adding weight.`; }
    else o.why = `Same weight, one more rep per set until you reach ${hi}.`;
    o.next = `${nw} kg x ${ns} sets x ${nr} reps`;
    const pv = n * w * r, ppv = P ? num(P.sets) * num(P.weight) * num(P.reps) : 0;
    o.vol = pv ? `Volume ${Math.round(pv)} kg${ppv ? ` (${pv >= ppv ? '+' : ''}${Math.round((pv - ppv) / ppv * 100)}% vs the session before)` : ''}` : '';
    const q = inc === 1 ? .5 : 2.5, m4 = roundTo(Math.max(best + inc, best * 1.05), q), m12 = roundTo(Math.max(m4 + inc, best * (lo === 4 ? 1.2 : 1.12)), q);
    o.tiers = [['Next session', o.next], ['In 4 weeks', m4 + ' kg'], ['In 12 weeks', m12 + ' kg']];
  } else if (t === 'w' || t === 'b') {
    const dur = num(L.dur), r = num(L.reps), n = Math.max(1, num(L.sets));
    if (dur && !r) { const hard = dur >= 90; o.next = hard ? `${n + 1} sets of ${dur}s, or a harder variation` : `${n} sets x ${dur + (dur < 60 ? 5 : 10)}s`; o.why = hard ? 'You can hold 90 seconds or more, so progress the exercise instead of the time.' : 'Add a few seconds each session.'; o.tiers = [['Next session', o.next], ['In 4 weeks', Math.ceil(dur * 1.25) + 's'], ['In 12 weeks', Math.ceil(dur * 1.6) + 's']]; }
    else if (r) { const hard = r >= 20; o.next = hard ? `${n} sets with a harder variation or added weight` : `${n} sets x ${r + 1} reps`; o.why = hard ? '20+ reps means it is time for a harder version.' : 'Add one rep per set while it stays controlled.'; o.tiers = [['Next session', o.next], ['In 4 weeks', Math.ceil(r * 1.25) + ' reps'], ['In 12 weeks', Math.ceil(r * 1.6) + ' reps']]; }
  } else if (t === 'd' && num(L.dist) > 0) {
    const d = num(L.dist), tm = num(L.time);
    o.next = `${r1(d * 1.05)} km` + (tm ? `, or ${d} km in ${Math.max(1, Math.round(tm * .97))} min` : ''); o.why = 'Beat it by about 5%, either further or faster.';
    o.tiers = [['Next session', o.next], ['In 4 weeks', r1(d * 1.15) + ' km'], ['In 12 weeks', r1(d * 1.3) + ' km']];
  } else if (t === 't' && num(L.dur) > 0) {
    const d = num(L.dur), nd = d + Math.max(1, Math.round(d * .1));
    o.next = `${nd} min`; o.why = 'Add about 10% duration.'; o.tiers = [['Next session', o.next], ['In 4 weeks', Math.ceil(d * 1.25) + ' min'], ['In 12 weeks', Math.ceil(d * 1.5) + ' min']];
  }
  return o.next ? o : null;
}
const overloadList = ids => (ids || histList().map(x => x.id)).map(id => overload(id)).filter(Boolean);
function goalsHTML() {
  const g = scGoals(), ol = overloadList(), has = keys().some(k => hab(k).s);
  const sc = `<div class="card"><h3>Self-control goals</h3>${has ? `<p class="muted" style="margin-bottom:10px">Clean streak <b style="color:var(--text)">${g.cur}</b> days. Best ${g.best}.</p>${g.tiers.map(t => `<div style="margin-bottom:10px"><div class="gl-row"><span>${t.n}: ${t.d} day${t.d === 1 ? '' : 's'}</span><small>${t.left} to go</small></div><div class="bar"><i style="width:${Math.min(100, g.cur / t.d * 100)}%"></i></div></div>`).join('')}` : '<p class="muted">Log a day in Track, Self-control and your small, medium and big goals appear here.</p>'}</div>`;
  const ex = ol.length ? ol.slice(0, 12).map(o => `<div class="card"><h3>${esc(o.name)}</h3><p class="muted">Last: ${esc(o.last)}</p><p style="margin:6px 0"><b>Next:</b> ${esc(o.next)}</p><small>${esc(o.why)}</small>${o.vol ? `<small>${esc(o.vol)}</small>` : ''}${o.tiers ? `<table style="margin-top:8px">${o.tiers.map(([a, b]) => `<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}</table>` : ''}</div>`).join('') : '<div class="card"><p class="muted">Log a few sessions and your progressive overload targets appear here.</p></div>';
  return `<h3 class="sec-h">Goals</h3>${sc}<h3 class="sec-h">Progressive overload targets</h3>${ex}`;
}
function topTargets(n, ids) { const l = overloadList(ids).slice(0, n); return l.length ? 'Targets: ' + l.map(o => `${o.name} ${o.next}`).join('; ') + '.' : ''; }
function digest(kind) { // text used by reminders
  const t = todayK(), pl = plan(t), g = scGoals(), inc = D.rem.gOn;
  if (kind === 'sc') return { title: 'Self-control check-in', body: `Clean streak: ${g.cur} day${g.cur === 1 ? '' : 's'}. Next goal: ${g.tiers[0].d} day${g.tiers[0].d === 1 ? '' : 's'} (${g.tiers[0].left} to go). Log how today went.` };
  if (kind === 'monthly') return { title: 'Time for your monthly report', body: 'Create your Feedback PDF for the last 30 days and get coaching feedback.' + (inc ? ' ' + topTargets(2) : '') };
  return { title: pl.rec ? 'Rest day check-in' : `Gym check-in: ${pl.name}`, body: (pl.rec ? 'Rest day. Log sleep, water and notes.' : `Today: ${pl.name}.`) + ` Gym streak ${streak()} days.` + (inc && !pl.rec ? ' ' + topTargets(3, pl.wk.map(x => x.id)) : '') };
}

/* ---------- 12. FEEDBACK PDF + AI PROMPT ---------- */
let rp = { r: '30', a: '', b: '', o: { sc: true, notes: true, health: true } };
function rpRange() {
  const t = todayK(), f = first() || t, cl = a => a < f ? f : a;
  if (rp.r === 'all') return [f, t]; if (rp.r === '7') return [cl(addD(t, -6)), t]; if (rp.r === '30') return [cl(addD(t, -29)), t];
  const a = rp.a || f, b = rp.b || t; return a <= b ? [a, b] : [b, a];
}
function repData(a, b) {
  const rows = [], t = todayK(); for (let k = a; k <= b; k = addD(k, 1)) { const y = D.days[k] || {}; rows.push({ k, y, pl: plan(k), c: comp(k), prot: prot(k), sl: num((y.sl || {}).h), bw: num(y.bw), wa: num(y.water), h: hab(k) }); }
  const mean = v => v.length ? r1(avg(v)) : 0, pos = f => rows.map(f).filter(v => v > 0), past = rows.filter(r => r.k <= t), train = past.filter(r => !r.pl.rec);
  const bws = rows.filter(r => r.bw), sl = rows.filter(r => r.h.s === 'slip');
  return { a, b, rows, n: rows.length, logged: rows.filter(r => Object.keys(r.y).length).length, comp: Math.round(mean(past.map(r => r.c))), train: train.length, done: train.filter(r => r.c >= STREAK_MIN).length, sleep: mean(pos(r => r.sl)), prot: Math.round(mean(pos(r => r.prot))), water: mean(pos(r => r.wa)), bw0: bws.length ? bws[0].bw : 0, bw1: bws.length ? bws[bws.length - 1].bw : 0,
    clean: rows.filter(r => r.h.s === 'clean').length, slips: sl.length, times: sl.reduce((n, r) => n + (num(r.h.n) || 1), 0), trig: EXPO.map(q => [q.n, rows.filter(r => (r.h.e || {})[q.k]).length]).filter(z => z[1]).sort((x, y) => y[1] - x[1]) };
}
const PL = {}; PF.forEach(([g, f]) => f.forEach(x => { PL[x[0]] = x[1]; }));
function profLines(o) {
  const pf = D.prof || {}, skip = o.health ? [] : ['rhr', 'bp', 'blood', 'hand', 'injuries', 'conditions', 'meds', 'allergies'], out = [];
  PF.forEach(([g, f]) => f.forEach(([k, l]) => { if (pf[k] !== '' && pf[k] != null && !skip.includes(k)) out.push(`${l}: ${pf[k]}`); }));
  const w = (wList().pop() || {}).v; if (w) out.push(`Latest body weight (kg): ${w}`); return out;
}
const splitLines = () => DORDER.map(d => { const p = (D.plan || {})[d]; if (!p || p.r) return `${DAYS[d]}: rest`; const n = ids => (ids || []).map(i => LIB[i] ? LIB[i].n : i).join(', '); return `${DAYS[d]}${p.n ? ' (' + p.n + ')' : ''}: warm-up ${n(p.u) || 'none'}; exercises ${n(p.k) || 'none'}`; });
function snapLines(d, o) {
  const L = [`Period: ${d.a} to ${d.b} (${d.n} days, ${d.logged} with entries)`, `Average daily completion: ${d.comp}%`, `Training days completed at ${STREAK_MIN}% or more: ${d.done} of ${d.train}`, `Gym streak now: ${streak()} days (best ${bestStreak()})`];
  if (d.sleep) L.push(`Average sleep: ${d.sleep} h`); if (d.prot) L.push(`Average protein: ${d.prot} g (goal ${num(D.goal)} g)`); if (d.water) L.push(`Average water: ${d.water} L`);
  if (d.bw0) L.push(`Body weight: ${d.bw0} kg to ${d.bw1} kg (${d.bw1 >= d.bw0 ? '+' : ''}${r1(d.bw1 - d.bw0)} kg)`);
  if (o.sc) { const g = scGoals(); L.push(`Self-control: clean streak ${g.cur} days (best ${g.best}); in this period ${d.clean} clean days and ${d.slips} slip days (${d.times} times)` + (d.trig.length ? `; most common triggers: ${d.trig.slice(0, 4).map(z => z[0] + ' (' + z[1] + ' days)').join(', ')}` : '')); L.push(`Self-control goals: ${g.tiers.map(t => `${t.n} ${t.d} days`).join(', ')}`); }
  return L;
}
const ovLines = () => overloadList().slice(0, 20).map(o => `${o.name}: last ${o.last}, next ${o.next}` + (o.tiers ? ` (4 weeks: ${o.tiers[1][1]}, 12 weeks: ${o.tiers[2][1]})` : ''));
function aiPrompt(d, o) {
  const items = ['An honest overall verdict: what is working, what is not, and how consistent I really am.', 'A training review: balance between muscle groups, volume, exercise choice, and whether my split suits my goal.', 'A progressive overload plan for the next 4 weeks, exercise by exercise, with exact weights, sets and reps. Say where to hold, push or deload.', 'Recovery and nutrition: sleep, protein, water and my body weight trend compared with my goal.',
    o.sc && 'Habits and self-control: look at my streaks, slips, urge levels and triggers. Suggest a realistic plan with small, medium and big goals, and what to do when an urge hits.', o.notes && 'Patterns in my daily notes: energy, mood, pain, motivation, and anything I should act on.', 'My top 3 priorities for the next month, each with one measurable target.', 'Any questions you need answered to coach me better.'].filter(Boolean);
  return `You are an experienced strength and conditioning coach, sports nutritionist and habit coach. I am attaching my Project Ascend training report (PDF) covering ${d.a} to ${d.b}. Read all of it, then give me personalised, honest feedback. Use my real numbers, do not invent data that is not in the report, and say when something is missing.

ABOUT ME
${profLines(o).map(x => '- ' + x).join('\n') || '- (profile not filled in)'}

MY TIMETABLE
${splitLines().map(x => '- ' + x).join('\n')}

SNAPSHOT (full daily detail is in the PDF)
${snapLines(d, o).map(x => '- ' + x).join('\n')}

PROGRESSIVE OVERLOAD TARGETS SUGGESTED BY THE APP
${ovLines().map(x => '- ' + x).join('\n') || '- Not enough sessions logged yet.'}

PLEASE GIVE ME
${items.map((x, i) => `${i + 1}. ${x}`).join('\n')}

RULES: be specific and practical, use headings and short bullets, put plans in tables, and keep it under about 900 words. If anything in my notes or profile suggests pain, injury or a medical concern, tell me to check with a doctor before changing my training.`;
}
const loadPdfLib = () => window.jspdf ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/jspdf.umd.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the PDF library')); document.head.appendChild(s); });
async function buildPdf(a, b, o) {
  await loadPdfLib();
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' }), W = 595, H = 842, M = 40, CW = W - 2 * M, d = repData(a, b), INK = [35, 40, 50], GREY = [110, 118, 130];
  let y = 0;
  const L = s => String(s == null ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[^\x09\x0A\x20-\x7E\u00A0-\u00FF]/g, '?');
  const need = h => { if (y + h > H - M) { doc.addPage(); y = M; } };
  const txt = (s, size = 9.5, style = 'normal', col = INK, ind = 0, gap = 2) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...col); doc.splitTextToSize(L(s), CW - ind).forEach(l => { need(size * 1.35); doc.text(l, M + ind, y + size); y += size * 1.35; }); y += gap; };
  const sec = s => { need(48); y += 12; doc.setFillColor(90, 169, 255); doc.rect(M, y, 4, 16, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(18, 24, 38); doc.text(L(s), M + 12, y + 12.5); y += 28; };
  const ser = (f, mode) => { // daily values, or weekly when the range is long
    const lab_ = k => fmtD(k, { day: 'numeric', month: 'numeric' });
    if (d.rows.length <= 70) return d.rows.map(r => ({ l: lab_(r.k), v: f(r) }));
    const wk = {}; d.rows.forEach(r => { const m = MON(r.k); (wk[m] = wk[m] || []).push(f(r)); });
    return Object.keys(wk).sort().map(m => { const a_ = wk[m], p = a_.filter(v => v > 0); return { l: lab_(m), v: mode === 'max' ? Math.max(...a_) : mode === 'zero' ? r1(avg(a_)) : p.length ? r1(avg(p)) : 0 }; });
  };
  const bars = (title, data, opt = {}) => {
    if (!data.some(z => z.v > 0)) return; const h = 112; need(h + 34); txt(title, 11, 'bold', INK, 0, 2);
    const x0 = M + 30, w = CW - 30, top = y + 6, base = top + h - 16, mx = Math.max(opt.goal || 0, opt.max || 0, ...data.map(z => z.v), 1), bw = w / data.length, Y = v => base - (base - top) * v / mx;
    doc.setDrawColor(190); doc.setLineWidth(.5); doc.line(x0, base, x0 + w, base); doc.line(x0, top, x0, base);
    doc.setFontSize(7); doc.setTextColor(...GREY); doc.text(String(r1(mx)), x0 - 3, top + 4, { align: 'right' }); doc.text('0', x0 - 3, base, { align: 'right' });
    doc.setFillColor(...(opt.col || [90, 169, 255])); data.forEach((z, i) => { const bh = base - Y(z.v); if (bh > 0) doc.rect(x0 + i * bw + bw * .12, base - bh, bw * .76, bh, 'F'); });
    if (opt.goal) { doc.setDrawColor(230, 160, 0); doc.setLineWidth(1); doc.setLineDashPattern([4, 3], 0); doc.line(x0, Y(opt.goal), x0 + w, Y(opt.goal)); doc.setLineDashPattern([], 0); }
    doc.setTextColor(...GREY); doc.text(data[0].l, x0, base + 10); doc.text(data[data.length - 1].l, x0 + w, base + 10, { align: 'right' }); y = top + h + 6;
  };
  const lineC = (title, pts) => {
    if (!pts.length) return; const h = 112; need(h + 34); txt(title, 11, 'bold', INK, 0, 2);
    const x0 = M + 30, w = CW - 30, top = y + 6, base = top + h - 16, vs = pts.map(p => p.v), lo = Math.min(...vs) - 1, hi = Math.max(...vs) + 1, n = Math.max(1, d.rows.length - 1);
    const X = p => x0 + (pts.length === 1 ? w / 2 : p.i / n * w), Y = v => base - (base - top) * (v - lo) / (hi - lo);
    doc.setDrawColor(190); doc.setLineWidth(.5); doc.line(x0, base, x0 + w, base); doc.line(x0, top, x0, base);
    doc.setFontSize(7); doc.setTextColor(...GREY); doc.text(String(r1(hi)), x0 - 3, top + 4, { align: 'right' }); doc.text(String(r1(lo)), x0 - 3, base, { align: 'right' });
    doc.setDrawColor(90, 169, 255); doc.setLineWidth(1.4); pts.forEach((p, i) => { if (i) doc.line(X(pts[i - 1]), Y(pts[i - 1].v), X(p), Y(p.v)); });
    doc.setFillColor(35, 40, 50); pts.forEach(p => doc.circle(X(p), Y(p.v), 1.6, 'F'));
    doc.setTextColor(...GREY); doc.text(fmtD(d.rows[0].k, { day: 'numeric', month: 'numeric' }), x0, base + 10); doc.text(fmtD(d.rows[d.rows.length - 1].k, { day: 'numeric', month: 'numeric' }), x0 + w, base + 10, { align: 'right' }); y = top + h + 6;
  };
  const table = (cols, rows) => {
    const size = 8, row = (cells, bold) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(...INK); const parts = cells.map((c, i) => doc.splitTextToSize(L(c), cols[i].w - 6)), h = Math.max(...parts.map(p => p.length)) * size * 1.3 + 5; need(h); let x = M; parts.forEach((p, i) => { p.forEach((l, j) => doc.text(l, x + 2, y + size + j * size * 1.3)); x += cols[i].w; }); doc.setDrawColor(225); doc.setLineWidth(.4); doc.line(M, y + h, M + CW, y + h); y += h; };
    row(cols.map(c => c.h), true); rows.forEach(r => row(r, false)); y += 4;
  };
  // --- cover band
  doc.setFillColor(18, 24, 38); doc.rect(0, 0, W, 96, 'F'); doc.setLineCap('round'); doc.setLineJoin('round'); doc.setLineWidth(5);
  doc.setDrawColor(47, 80, 122); doc.line(M, 70, M + 15, 55); doc.line(M + 15, 55, M + 30, 70); doc.setDrawColor(90, 169, 255); doc.line(M, 56, M + 15, 41); doc.line(M + 15, 41, M + 30, 56);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(255, 255, 255); doc.text('Project Ascend', M + 46, 52); doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(170, 190, 215); doc.text('Feedback report', M + 46, 70); y = 114;
  txt(`${fmtD(a, LONG)} to ${fmtD(b, LONG)}`, 12, 'bold'); txt(`Generated ${new Date().toLocaleString()}. ${d.n} days, ${d.logged} with entries.`, 9, 'normal', GREY, 0, 4);
  sec('About me'); const pl_ = profLines(o); if (pl_.length) pl_.forEach(x => txt(x, 9.5, 'normal', INK, 0, 0)); else txt('Profile not filled in.', 9.5, 'normal', GREY);
  sec('Timetable'); splitLines().forEach(x => txt(x, 9, 'normal', INK, 0, 1));
  sec('Summary'); snapLines(d, o).forEach(x => txt('- ' + x, 9.5, 'normal', INK, 0, 1));
  sec('Charts');
  bars('Daily completion (%)', ser(r => r.c, 'zero'), { max: 100 }); lineC('Body weight (kg)', d.rows.map((r, i) => ({ i, v: r.bw })).filter(p => p.v > 0));
  bars('Sleep (hours, dashed line = 8 h)', ser(r => r.sl, 'pos'), { goal: 8, col: [120, 140, 220] }); bars('Protein (g, dashed line = goal)', ser(r => r.prot, 'pos'), { goal: num(D.goal), col: [61, 200, 140] }); bars('Water (litres)', ser(r => r.wa, 'pos'), { col: [80, 190, 220] });
  if (o.sc) bars('Self-control clean streak (days)', ser(r => streakAt(r.k), 'max'), { col: [245, 170, 60] });
  sec('Goals and progressive overload');
  if (o.sc) { const g = scGoals(); txt(`Self-control: clean streak ${g.cur} days, best ${g.best}.`, 10, 'bold'); g.tiers.forEach(t => txt(`${t.n} goal: ${t.d} days (${t.left} to go)`, 9.5, 'normal', INK, 10, 0)); y += 6; }
  const ol = overloadList(); if (ol.length) table([{ h: 'Exercise', w: 125 }, { h: 'Last session', w: 130 }, { h: 'Next target', w: 130 }, { h: 'In 4 weeks', w: 60 }, { h: 'In 12 weeks', w: 70 }], ol.map(z => [z.name, z.last, z.next, z.tiers ? z.tiers[1][1] : '', z.tiers ? z.tiers[2][1] : ''])); else txt('Not enough sessions logged yet for overload targets.', 9.5, 'normal', GREY);
  sec('Exercise summary');
  const ids = [...new Set(d.rows.flatMap(r => Object.keys(r.y.x || {})))].filter(id => LIB[id]).sort((p, q) => LIB[p].n.localeCompare(LIB[q].n));
  const ex = ids.map(id => { const s = sessions(id).filter(z => z.k >= a && z.k <= b); if (!s.length) return null; const x = LIB[id], best = s.reduce((m, z) => metric(x.t, z.e) > metric(x.t, m.e) ? z : m, s[0]); return [x.n, s.length, fmt(x.t, s[0].e), fmt(x.t, best.e), fmt(x.t, s[s.length - 1].e)]; }).filter(Boolean);
  if (ex.length) table([{ h: 'Exercise', w: 130 }, { h: 'Sessions', w: 45 }, { h: 'First', w: 110 }, { h: 'Best', w: 115 }, { h: 'Latest', w: 115 }], ex); else txt('No exercise sessions logged in this period.', 9.5, 'normal', GREY);
  sec('Daily log');
  const dayLines = r => {
    const yy = r.y, out = [];
    Object.keys(yy.x || {}).forEach(id => { const e = yy.x[id], x = LIB[id] || { n: id, t: 'w' }; if (!e || !(e.done || HAS.some(f => num(e[f]) > 0) || e.notes)) return; const f = fmt(x.t, e); out.push(`${e.done ? '[x]' : '[ ]'} ${x.n}: ${f === '-' ? (e.done ? 'done' : '') : f}${num(e.ww) ? ` (warm-up ${e.ww} kg)` : ''}${e.notes ? ' - ' + e.notes : ''}`); });
    const p = yy.p || {}; if (r.prot) out.push(`Protein: ${r.prot} g (breakfast ${num(p.b)}, lunch ${num(p.l)}, dinner ${num(p.d)}, snacks ${num(p.s)})`);
    if (r.wa) out.push(`Water: ${r.wa} L`); if (r.sl) out.push(`Sleep: ${r.sl} h${(yy.sl || {}).q ? ', ' + yy.sl.q : ''}`); if (r.bw) out.push(`Body weight: ${r.bw} kg`);
    if (o.sc && (r.h.s || r.h.u || r.h.note || Object.values(r.h.e || {}).some(Boolean))) out.push(`Self-control: ${r.h.s === 'clean' ? 'clean day' : r.h.s === 'slip' ? 'slip' + (num(r.h.n) ? ' (' + r.h.n + ' times)' : '') : 'not logged'}${r.h.u ? ', urge ' + r.h.u : ''}${EXPO.filter(q => (r.h.e || {})[q.k]).length ? ', exposure: ' + EXPO.filter(q => (r.h.e || {})[q.k]).map(q => q.n).join(', ') : ''}${r.h.note ? ' - ' + r.h.note : ''}`);
    if (o.notes && (yy.notes || '').trim()) out.push('Notes: ' + yy.notes.trim());
    return out;
  };
  let gapA = '', gapB = '';
  const flushGap = () => { if (gapA) { txt(gapA === gapB ? `${fmtD(gapA, LONG)}: no entries` : `${fmtD(gapA)} to ${fmtD(gapB)}: no entries`, 8.5, 'italic', GREY, 0, 3); gapA = gapB = ''; } };
  d.rows.forEach(r => {
    const ln = dayLines(r); if (!ln.length) { if (!gapA) gapA = r.k; gapB = r.k; return; } flushGap();
    need(44); doc.setFillColor(238, 242, 247); doc.rect(M, y, CW, 17, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...INK); doc.text(L(`${fmtD(r.k, LONG)}  |  ${r.pl.name}${r.pl.custom ? ' (changed for this date)' : ''}  |  ${r.c}% complete`), M + 6, y + 12); y += 21;
    ln.forEach(l => txt(l, 9, 'normal', INK, 6, 1)); y += 5;
  }); flushGap();
  sec('AI feedback prompt'); txt('Paste this into an AI chat together with this PDF.', 9, 'italic', GREY, 0, 4); txt(aiPrompt(d, o), 8.5);
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...GREY); doc.text(`Project Ascend report  |  page ${i} of ${n}`, W / 2, H - 18, { align: 'center' }); }
  return doc;
}
function repHTML() {
  const chip = (v, t) => `<button class="chip ${rp.r === v ? 'on' : ''}" data-act="rpr" data-v="${v}">${t}</button>`, opt = (k, t) => `<button class="chip ${rp.o[k] ? 'on' : ''}" data-act="rpo" data-o="${k}">${t}</button>`, [a, b] = rpRange();
  return `<div class="phead"><h3>Feedback PDF</h3><button class="btn" data-act="shut">Close</button></div><p class="muted" style="margin-bottom:10px">Pick a period and what to include. The PDF has no page limit.</p>
  <div class="chips">${chip('all', 'All time so far')}${chip('7', 'Last 7 days')}${chip('30', 'Last 30 days')}${chip('c', 'Custom')}</div>
  <div class="fields" ${rp.r === 'c' ? '' : 'hidden'}>${lab('Start date', `<input type="date" id="rpa" value="${rp.a || a}">`)}${lab('End date', `<input type="date" id="rpb" value="${rp.b || b}">`)}</div>
  <div class="chips">${opt('sc', 'Self-control logs')}${opt('notes', 'Daily notes')}${opt('health', 'Health info')}</div><p id="rpinfo" class="muted" style="margin-bottom:6px"></p>
  <button class="btn pri wide" id="rpgo" data-act="rpgo" style="margin-top:0">Create PDF</button>
  <h3 class="sec-h">AI feedback prompt</h3><textarea id="aip" class="mono" readonly rows="8"></textarea>
  <div class="row2"><button class="btn" data-act="rpcopy">Copy prompt</button><button class="btn" data-act="rpshare">Share or email</button></div><small style="margin-top:8px">Paste the prompt into any AI chat and attach the PDF.</small>`;
}
function fillRep() { const [a, b] = rpRange(), d = repData(a, b); const i = $('#rpinfo'); if (i) i.textContent = `${d.n} days: ${fmtD(a)} to ${fmtD(b)}`; const t = $('#aip'); if (t) t.value = aiPrompt(d, rp.o); }
function openReport() { openSheet(repHTML(), 'tall'); fillRep(); }

/* ---------- 13. MOTIVATION CARD ---------- */
const QUOTES = ['Small steps, repeated daily, beat big plans never started.', 'You do not need motivation. You need the next rep.', 'Show up tired. Leave proud.', 'Progress is quiet until it is not.', 'Strong is built one honest session at a time.', 'Discipline is choosing what you want most over what you want now.', 'Every streak starts with day one.', 'Be a little better than yesterday.', 'The bar does not care how you feel. Lift anyway.', 'Rest is part of the work.', 'Consistency beats intensity when intensity does not last.', 'One more rep is one more reason to be proud.', 'Do it for the person you will be in a year.', 'Urges pass. Streaks stay.', 'A slip is a lesson, not a verdict. Start again today.', 'Earn your rest day.', 'Slow progress is still progress.', 'Train like the goal is already yours.', 'Today\'s effort is tomorrow\'s strength.', 'Hard now, easy later.', 'Your future self is watching. Make them proud.', 'Build the habit and the results follow.', 'Strength grows where comfort ends.', 'The best workout is the one you actually do.', 'Stay patient. Stay consistent. Stay strong.'];
const todayQuote = () => QUOTES[Math.round(pd(todayK()).getTime() / 864e5) % QUOTES.length];
const quoteInner = () => `<p class="qt">“${esc(todayQuote())}”</p><div class="qrow"><div><b>${streak()}</b><small>day gym streak</small></div><div><b>${Math.round(rangeAvg(MON(todayK()), todayK()))}%</b><small>this week</small></div></div><button class="btn wide" data-act="card">Make an image card</button>`;
const SIZES = { sq: [1080, 1080], pt: [1080, 1350], st: [1080, 1920] };
const THEMES = { night: ['#0b1220', '#1c2d4a', '#e8edf4', '#5aa9ff'], char: ['#111111', '#2a2a2a', '#f2f2f2', '#5aa9ff'], paper: ['#f6f2ea', '#e3e9f1', '#14202e', '#2a6fd1'], ember: ['#150c08', '#4a2310', '#fbeee4', '#ff8a4c'] };
let cd = { size: 'pt', theme: 'night', quote: '', sc: false, wk: true, img: null };
const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
function wrapText(c, text, maxW) { const lines = []; let cur = ''; text.split(/\s+/).forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
function drawCard(cv) {
  const [w, h] = SIZES[cd.size], T = THEMES[cd.theme]; cv.width = w; cv.height = h; const c = cv.getContext('2d'); if (!c) return;
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, T[0]); g.addColorStop(1, T[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  let fg = T[2], ac = T[3];
  if (cd.img) { const r = Math.max(w / cd.img.width, h / cd.img.height), iw = cd.img.width * r, ih = cd.img.height * r; c.drawImage(cd.img, (w - iw) / 2, (h - ih) / 2, iw, ih); c.fillStyle = 'rgba(0,0,0,.52)'; c.fillRect(0, 0, w, h); fg = '#ffffff'; ac = '#7fbcff'; }
  const P = 88, s = w / 1080, f = 1.4 * s, ox = P, oy = P;
  c.fillStyle = '#121826'; c.beginPath(); c.moveTo(ox + 14 * f, oy); c.arcTo(ox + 64 * f, oy, ox + 64 * f, oy + 64 * f, 14 * f); c.arcTo(ox + 64 * f, oy + 64 * f, ox, oy + 64 * f, 14 * f); c.arcTo(ox, oy + 64 * f, ox, oy, 14 * f); c.arcTo(ox, oy, ox + 64 * f, oy, 14 * f); c.fill();
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6 * f;
  [['#2f507a', 52, 36], ['#5aa9ff', 38, 22]].forEach(([col, y1, y2]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(ox + 16 * f, oy + y1 * f); c.lineTo(ox + 32 * f, oy + y2 * f); c.lineTo(ox + 48 * f, oy + y1 * f); c.stroke(); });
  c.fillStyle = fg; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `700 ${34 * s}px ${FONT}`; c.fillText('PROJECT ASCEND', ox + 64 * f + 22 * s, oy + 32 * f);
  const q = '\u201C' + (cd.quote || todayQuote()).trim() + '\u201D', maxW = w - 2 * P; let size = 84 * s, lines;
  for (; size > 34 * s; size -= 4 * s) { c.font = `700 ${size}px ${FONT}`; lines = wrapText(c, q, maxW); if (lines.length * size * 1.22 < h * .42) break; }
  const top = h * .3 + (h * .42 - lines.length * size * 1.22) / 2; c.fillStyle = fg; c.textBaseline = 'top'; lines.forEach((l, i) => c.fillText(l, P, top + i * size * 1.22));
  const stats = [[String(streak()), 'day gym streak']]; if (cd.wk) stats.push([Math.round(rangeAvg(MON(todayK()), todayK())) + '%', 'this week']); if (cd.sc) stats.push([String(cleanStreak()), 'day clean streak']);
  const colW = maxW / stats.length, sy = h - P - 230 * s; c.strokeStyle = ac; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(P, sy - 30 * s); c.lineTo(P + 120 * s, sy - 30 * s); c.stroke();
  stats.forEach(([n, l], i) => { c.fillStyle = ac; c.font = `800 ${130 * s}px ${FONT}`; c.fillText(n, P + i * colW, sy); c.fillStyle = fg; c.globalAlpha = .75; c.font = `500 ${32 * s}px ${FONT}`; c.fillText(l, P + i * colW + 4 * s, sy + 146 * s); c.globalAlpha = 1; });
  c.fillStyle = fg; c.globalAlpha = .6; c.font = `500 ${28 * s}px ${FONT}`; c.fillText(fmtD(todayK(), LONG), P, h - P - 20 * s); c.globalAlpha = 1;
}
const drawPreview = () => { const cv = $('#cardcv'); if (cv) drawCard(cv); };
const cardBlob = () => new Promise(res => { const cv = $('#cardcv'); drawCard(cv); cv.toBlob(res, 'image/png'); });

/* ---------- 14. REMINDERS, ACCOUNT, PIN LOCK ---------- */
function dueList(r, now, f) { // which reminders are due right now and not yet shown (same logic lives in sw.js)
  const key = iso(now), mins = now.getHours() * 60 + now.getMinutes(), at = t => { const [h, m] = (t || '00:00').split(':'); return +h * 60 + +m; }, md = Math.min(28, Math.max(1, num(r.mD) || 1)), due = [];
  if (r.dOn && mins >= at(r.dT) && !f['d' + key]) due.push(['d' + key, 'daily']);
  if (r.sOn && mins >= at(r.sT) && !f['s' + key]) due.push(['s' + key, 'sc']);
  if (r.mOn && (now.getDate() > md || (now.getDate() === md && mins >= at(r.mT))) && !f['m' + key.slice(0, 7)]) due.push(['m' + key.slice(0, 7), 'monthly']);
  return due;
}
let schedT;
function pushSched() { // saves the schedule and message texts where the service worker can read them
  clearTimeout(schedT); schedT = setTimeout(async () => { try { const old = await idbGet('sched'); await idbSet('sched', { date: todayK(), rem: D.rem, daily: digest('daily'), sc: digest('sc'), monthly: digest('monthly'), fired: (old && old.fired) || {} }); } catch (err) { /* ignore */ } }, 500);
}
async function armRem() { // after you change a time, do not fire reminders whose time has already passed today
  try { const s = (await idbGet('sched')) || {}, f = s.fired || (s.fired = {}); dueList(D.rem, new Date(), f).forEach(([k]) => { f[k] = 1; }); await idbSet('sched', s); } catch (err) { /* ignore */ }
  pushSched();
}
async function notify(title, body, go) {
  if (window.Notification && Notification.permission === 'granted') {
    try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(), o = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { go } }; if (reg) return await reg.showNotification(title, o); new Notification(title, o); return; } catch (err) { /* fall through */ }
  }
  toast(title + '. ' + body);
}
async function checkDue() {
  const r = D.rem; if (!r || !(r.dOn || r.sOn || r.mOn)) return;
  const s = (await idbGet('sched')) || {}, f = s.fired || {}, due = dueList(r, new Date(), f);
  for (const [k, kind] of due) { const x = digest(kind); await notify(x.title, x.body, kind === 'monthly' ? 'report' : 'dash'); f[k] = 1; }
  if (due.length) { const nf = {}; Object.keys(f).sort().slice(-60).forEach(k => { nf[k] = 1; }); await idbSet('sched', Object.assign(s, { fired: nf })); }
}
async function enableNotif() {
  if (!('Notification' in window)) return toast('This browser does not support notifications');
  const p = await Notification.requestPermission();
  if (p === 'granted') { try { if (location.protocol.startsWith('http') && navigator.serviceWorker) { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register('ascend-reminders', { minInterval: 3600000 }); } } catch (err) { /* optional */ } pushSched(); toast('Notifications are on'); } else toast('Permission was not given');
  render(false);
}
// PIN lock: a privacy screen on this phone. The PIN is stored only as a salted hash on this device and is not part of the sync code.
const PINKEY = 'projectAscend.pin';
const hasPin = () => { try { return !!localStorage.getItem(PINKEY); } catch (err) { return false; } };
async function hashPin(pin, salt) { const d = new TextEncoder().encode(salt + ':' + pin); if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest('SHA-256', d); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); } let x = 5381; d.forEach(b => { x = ((x << 5) + x + b) >>> 0; }); return 'f' + x; }
async function setPin(pin) { const salt = Math.random().toString(36).slice(2, 10); localStorage.setItem(PINKEY, salt + '|' + await hashPin(pin, salt)); }
async function checkPin(pin) { const [salt, h] = (localStorage.getItem(PINKEY) || '|').split('|'); return (await hashPin(pin, salt)) === h; }
let started = false, tries = 0, lockUntil = 0, hiddenAt = 0;
function showLock() { const l = $('#lock'); l.hidden = false; l.innerHTML = `<div class="lockbox">${LOGO(64)}<h2>Project Ascend</h2><p class="muted">Enter your PIN</p><input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" aria-label="PIN"><button class="btn pri wide" data-act="unlock">Unlock</button><p id="pinmsg" class="muted"></p></div>`; setTimeout(() => { const i = $('#pin'); if (i) i.focus(); }, 60); }
function start() { started = true; render(); boot().then(() => { pushSched(); checkDue(); }); goTo(new URLSearchParams(location.search).get('go')); }
function goTo(go) { if (!D.setup || !go) return; if (go === 'report') openReport(); else if (go === 'card') { view = 'card'; render(); } else if (go === 'dash') { view = 'dash'; render(); } }
views.rem = () => {
  const r = D.rem, perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const sw = (p, l, s) => `<div class="swrow"><div><b>${l}</b><small>${s}</small></div><label class="sw"><input type="checkbox" data-p="rem.${p}" ${r[p] ? 'checked' : ''} aria-label="${l}"><span></span></label></div>`;
  return `<div class="card"><h3>Notifications</h3><p class="muted">${perm === 'granted' ? 'Allowed on this phone.' : perm === 'denied' ? 'Blocked. Allow notifications for this app in your phone or browser settings.' : perm === 'unsupported' ? 'This browser does not support notifications.' : 'Not allowed yet.'}</p>
  ${perm === 'default' ? '<button class="btn pri wide" data-act="notifon">Allow notifications</button>' : ''}<button class="btn wide" data-act="notiftest">Send a test</button></div>
  <div class="card"><h3>Every day</h3>${sw('dOn', 'Gym check-in', 'Reminder to train and log your session')}<div class="fields">${lab('Time', field('rem.dT', 'time'))}</div>${sw('sOn', 'Self-control check', 'A separate notice about your clean streak')}<div class="fields">${lab('Time', field('rem.sT', 'time'))}</div>${sw('gOn', 'Include goal suggestions', 'Overload targets and streak goals in the message')}</div>
  <div class="card"><h3>Every month</h3>${sw('mOn', 'Monthly report', 'Reminder to create your Feedback PDF')}<div class="fields">${lab('Day of month (1 to 28)', field('rem.mD', 'number'))}${lab('Time', field('rem.mT', 'time'))}</div></div>
  <div class="card"><h3>How reminders work</h3><p class="muted">Reminders are built into the app and run on this phone. They appear when Ascend is open, and when you come back to it after a reminder time has passed. On Android, Chrome may also wake an installed app now and then to show them, but it decides when, so timing is not exact. Reminders for an exact time while the app is fully closed, on any phone including iPhone, need a push server, which this free app without a server does not have. A native wrapper with local notifications can add that later.</p></div>`;
};
views.acct = () => `<div class="card"><h3>Account on this phone</h3><label class="fl"><span>Name</span>${field('prof.name', 'text')}</label><label class="fl"><span>Email (optional)</span>${field('acct.email', 'text', 'you@example.com')}</label><small>Saved in your data and sync code. Used to address emails you send yourself.</small></div>
  <div class="card"><h3>PIN lock</h3><p class="muted">${hasPin() ? 'On. Asked when you open the app and after 2 minutes away.' : 'Off.'}</p><div class="row2" style="margin-top:10px"><button class="btn" data-act="pinset">${hasPin() ? 'Change PIN' : 'Set a PIN'}</button>${hasPin() ? '<button class="btn danger" data-act="pinoff">Remove PIN</button>' : '<span></span>'}</div><small style="margin-top:8px">A privacy screen, not encryption. If you forget it, clear this app's data in your phone settings and load your sync code.</small></div>
  <div class="card"><h3>Email my report</h3><p class="muted">Opens your email app with a summary. Attach the Feedback PDF yourself.</p><button class="btn wide" data-act="mailme">Email my summary</button></div>
  <div class="card"><h3>What runs where</h3><p class="muted"><b style="color:var(--text)">On your phone, no internet needed:</b> all your data, the PIN lock, the PDF report, image cards and reminders while the app is open.</p><p class="muted" style="margin-top:8px"><b style="color:var(--text)">Needs an outside service, not included:</b> sign-in with Google, Apple or email, automatic emails (an email service and a small server), exact-time notifications when the app is closed (a push server), and automatic syncing between phones (a database). The sync code moves your data between phones by hand instead.</p></div>`;
views.card = () => { const ch = (a, v, cur, t) => `<button class="chip ${cur === v ? 'on' : ''}" data-act="${a}" data-v="${v}">${t}</button>`; return `<canvas id="cardcv" class="cardcv" aria-label="Motivation card preview"></canvas>
  <div class="card" style="margin-top:12px"><h3>Quote</h3><textarea id="cq" placeholder="Type your own, or tap New quote">${esc(cd.quote || todayQuote())}</textarea><button class="btn wide" data-act="cdnew">New quote</button></div>
  <div class="card"><h3>Style</h3><div class="chips">${ch('cdsize', 'sq', cd.size, 'Square')}${ch('cdsize', 'pt', cd.size, 'Portrait')}${ch('cdsize', 'st', cd.size, 'Story')}</div><div class="chips">${ch('cdtheme', 'night', cd.theme, 'Night')}${ch('cdtheme', 'char', cd.theme, 'Charcoal')}${ch('cdtheme', 'paper', cd.theme, 'Paper')}${ch('cdtheme', 'ember', cd.theme, 'Ember')}</div>
  <div class="chips"><button class="chip ${cd.wk ? 'on' : ''}" data-act="cdopt" data-o="wk">Weekly %</button><button class="chip ${cd.sc ? 'on' : ''}" data-act="cdopt" data-o="sc">Self-control streak</button></div>
  <label class="fl"><span>Your own artwork as the background</span><input type="file" id="artin" accept="image/*"></label><small>Make artwork in any AI image tool, save it to your phone, then pick it here. It stays on your phone.</small></div>
  <div class="row2"><button class="btn pri" data-act="cddl">Download image</button><button class="btn" data-act="cdshare">Share</button></div>`; };
const tileA = (a, t, s) => `<button class="tile" data-act="${a}"><b>${t}</b><small>${s}</small></button>`;
const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); };
Object.assign(ACT, {
  report: openReport,
  rpr: b => { rp.r = b.dataset.v; if (rp.r === 'c' && !rp.a) { const [a, z] = [first() || todayK(), todayK()]; rp.a = a; rp.b = z; } openReport(); },
  rpo: b => { rp.o[b.dataset.o] = !rp.o[b.dataset.o]; openReport(); },
  rpgo: async b => {
    const [a, z] = rpRange(); if (!keys().length) return toast('Nothing logged yet'); b.disabled = true; b.textContent = 'Creating PDF...';
    try { const doc = await buildPdf(a, z, rp.o); doc.save(`Project-Ascend-Report-${a}-to-${z}.pdf`); toast('PDF saved to your downloads'); } catch (err) { toast('Could not create the PDF: ' + err.message); }
    b.disabled = false; b.textContent = 'Create PDF';
  },
  rpcopy: async () => { const t = $('#aip'); t.select(); try { await navigator.clipboard.writeText(t.value); } catch (err) { document.execCommand('copy'); } toast('Prompt copied'); },
  rpshare: async () => { const t = $('#aip').value, mail = () => { location.href = `mailto:${encodeURIComponent((D.acct || {}).email || '')}?subject=${encodeURIComponent('Project Ascend feedback prompt')}&body=${encodeURIComponent(t.slice(0, 1800))}`; }; if (navigator.share) { try { await navigator.share({ title: 'Project Ascend feedback prompt', text: t }); } catch (err) { /* cancelled */ } } else mail(); },
  card: () => { cd.quote = ''; view = 'card'; render(); window.scrollTo(0, 0); },
  cdsize: b => { cd.size = b.dataset.v; render(false); }, cdtheme: b => { cd.theme = b.dataset.v; render(false); }, cdopt: b => { cd[b.dataset.o] = !cd[b.dataset.o]; render(false); },
  cdnew: () => { let q; do { q = QUOTES[Math.floor(Math.random() * QUOTES.length)]; } while (q === cd.quote && QUOTES.length > 1); cd.quote = q; $('#cq').value = q; drawPreview(); },
  cddl: async () => dl(await cardBlob(), 'project-ascend-card.png'),
  cdshare: async () => { const b = await cardBlob(), f = new File([b], 'project-ascend-card.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Project Ascend' }); } catch (err) { /* cancelled */ } } else { dl(b, 'project-ascend-card.png'); toast('Sharing is not available here, so the image was downloaded'); } },
  notifon: enableNotif,
  notiftest: () => notify('Project Ascend', 'This is a test reminder. Notifications are working.', 'dash'),
  pinset: () => openSheet(`<h3>${hasPin() ? 'Change PIN' : 'Set a PIN'}</h3><p class="muted" style="margin:6px 0 10px">4 to 8 digits.</p><label class="fl"><span>New PIN</span><input id="pin1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label><label class="fl"><span>Repeat PIN</span><input id="pin2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label><p id="pinerr" class="muted"></p><div class="row2"><button class="btn" data-act="shut">Cancel</button><button class="btn pri" data-act="pinsave">Save</button></div>`, 'modal'),
  pinsave: async () => { const a = $('#pin1').value, b = $('#pin2').value; if (!/^\d{4,8}$/.test(a)) return void ($('#pinerr').textContent = 'Use 4 to 8 digits.'); if (a !== b) return void ($('#pinerr').textContent = 'The two PINs do not match.'); await setPin(a); closeSheet(); render(false); toast('PIN saved'); },
  pinoff: () => openSheet(`<h3>Remove PIN</h3><label class="fl" style="margin-top:10px"><span>Enter your current PIN</span><input id="pin1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></label><p id="pinerr" class="muted"></p><div class="row2"><button class="btn" data-act="shut">Cancel</button><button class="btn danger" data-act="pinoffgo">Remove</button></div>`, 'modal'),
  pinoffgo: async () => { if (!(await checkPin($('#pin1').value))) return void ($('#pinerr').textContent = 'Wrong PIN.'); localStorage.removeItem(PINKEY); closeSheet(); render(false); toast('PIN removed'); },
  unlock: async () => {
    const i = $('#pin'); if (!i) return; if (Date.now() < lockUntil) return void ($('#pinmsg').textContent = 'Please wait a few seconds.');
    if (await checkPin(i.value)) { tries = 0; $('#lock').hidden = true; $('#lock').innerHTML = ''; if (!started) start(); }
    else { tries++; i.value = ''; if (tries >= 5) { lockUntil = Date.now() + 30000; tries = 0; $('#pinmsg').textContent = 'Too many tries. Wait 30 seconds.'; } else $('#pinmsg').textContent = 'Wrong PIN.'; }
  },
  mailme: () => { const [a, z] = [addD(todayK(), -29), todayK()], d = repData(a < (first() || a) ? first() : a, z), body = ['Project Ascend summary', '', ...snapLines(d, { sc: false }), '', ...ovLines().slice(0, 8)].join('\n'); location.href = `mailto:${encodeURIComponent((D.acct || {}).email || '')}?subject=${encodeURIComponent('My Project Ascend summary')}&body=${encodeURIComponent(body.slice(0, 1800))}`; }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'pin') ACT.unlock(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); pushSched(); } else { if (hasPin() && started && Date.now() - hiddenAt > 120000) showLock(); checkDue(); } });
setInterval(() => { if (started) checkDue(); }, 60000);
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.go) goTo(ev.data.go); });

/* ---------- 15. ONE-OFF CHANGES FOR A SINGLE DATE ---------- */
// Everything here edits D.days[date].ov only. The weekly timetable (D.plan) is never touched.
function tidyDay(k) { if (D.days[k] && !Object.keys(D.days[k]).length) delete D.days[k]; }
function ovEdit(k, key) { // mutable override list ('u' warm-up / 'k' exercises); starts as a copy of what the date shows now
  const y = D.days[k] || (D.days[k] = {}), ov = y.ov || (y.ov = {}), f = key === 'u' ? 'wu' : 'wk';
  if (!ov[f]) ov[f] = (key === 'u' ? plan(k).uIds : plan(k).kIds).slice();
  return ov[f];
}
function dayControls(k, pl) {
  const ov = ovOf(k), has = ovActive(ov), when = k === todayK() ? 'today' : 'this date';
  const what = ov.swap === undefined ? '' : ov.swap === 'rest' ? 'swapped to a rest day' : `swapped to ${DAYS[ov.swap]}'s plan`, edits = ov.wu || ov.wk ? 'your own exercise changes' : '';
  return `<div class="row2" style="margin:4px 0 8px"><button class="btn" data-act="swap" data-k="${k}">Swap day</button><button class="btn" data-act="addtoday" data-k="${k}">+ Exercises (${when})</button></div>
  <div class="row2" style="margin:0 0 12px"><button class="btn" data-act="addwu" data-k="${k}">+ Warm-up (${when})</button>${has ? `<button class="btn" data-act="ovreset" data-k="${k}">Reset to normal</button>` : '<span></span>'}</div>
  ${has ? `<p class="muted" style="margin-bottom:10px">Custom for this date only${what || edits ? ': ' + [what, edits].filter(Boolean).join(' with ') : ''}. Your weekly timetable is unchanged.</p>` : ''}`;
}
Object.assign(ACT, {
  swap: b => {
    const k = b.dataset.k, ov = ovOf(k), nat = pd(k).getDay(), cur = ov.swap === undefined ? nat : ov.swap;
    const row = (v, t, sub) => `<button class="prow ${String(cur) === String(v) ? 'on' : ''}" data-act="ovswap" data-k="${k}" data-v="${v}"><span><b>${t}</b><small>${sub}</small></span><i class="tick"></i></button>`;
    openSheet(`<div class="phead"><h3>Swap day</h3><button class="btn" data-act="shut">Done</button></div><p class="muted" style="margin-bottom:8px">Changes only ${fmtD(k)}. Your weekly timetable stays the same.</p>
    ${DORDER.map(d => { const p = (D.plan || {})[d], tr = p && !p.r && ((p.k || []).length || (p.u || []).length); return row(d, DAYS[d] + (d === nat ? ' (normal for this date)' : ''), tr ? `${esc(p.n || 'Workout')}, ${(p.k || []).length} exercises` : 'Rest day'); }).join('')}${row('rest', 'Rest day', 'No workout on this date')}
    <label class="fl" style="margin-top:12px"><span>Name for this day (optional)</span>${field(`days.${k}.ov.name`, 'text', 'e.g. Arms, light knee day')}</label>${ovActive(ov) ? `<button class="btn wide" data-act="ovreset" data-k="${k}">Reset to normal</button>` : ''}`, 'tall');
  },
  ovswap: b => { // pick another weekday's plan (or rest) for this date; earlier list edits on the date are cleared, the name is kept
    const k = b.dataset.k, v = b.dataset.v, y = D.days[k] || (D.days[k] = {}), nm = (y.ov || {}).name; delete y.ov;
    if (v === 'rest') y.ov = { swap: 'rest' }; else if (+v !== pd(k).getDay()) y.ov = { swap: +v };
    if (nm) (y.ov = y.ov || {}).name = nm;
    tidyDay(k); save(); ovDirty = false; closeSheet(); render(false); toast(v === 'rest' ? 'Rest day for this date only' : 'Plan swapped for this date only');
  },
  ovreset: b => { const k = b.dataset.k, y = D.days[k]; if (y) delete y.ov; tidyDay(k); save(); ovDirty = false; closeSheet(); render(false); toast('Back to your normal plan'); },
  addtoday: b => openPicker(0, 'k', b.dataset.k),
  addwu: b => openPicker(0, 'u', b.dataset.k)
});

/* ---------- 16. BACKUP FILE: RECONNECT ---------- */
Object.assign(ACT, {
  reauth: async () => { fileAsked = true; const ok = await fileConnect(true); toast(ok ? 'Backup file connected and synced' : 'Permission not given. Your data is still saved in the app.'); if (view === 'sync') fillSync(); },
  unlink: async () => { fileH = null; fileState = ''; fileSynced = false; await idbDel('fh'); refreshBadge(); fillSync(); toast('Backup file unlinked. The file itself was not touched.'); }
});
// The first tap in a session asks the browser once for access to an already linked file, so you never have to hunt for a button.
document.addEventListener('click', () => { if (started && fileH && fileState === 'reconnect' && !fileAsked) { fileAsked = true; fileConnect(true); } }, true);

/* ---------- 9. START ---------- */
if (hasPin()) showLock(); else start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
