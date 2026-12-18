/* Project Ascend service worker: offline cache + reminder notifications.
   Bump CACHE whenever you change any app file so phones pick up the new version. */
const CACHE = 'ascend-v3';
const FILES = ['./', './index.html', './style.css', './script.js', './manifest.webmanifest', './vendor/jspdf.umd.min.js', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r; }).catch(() => hit);
    return hit || net;
  }));
});

/* ----- reminders ----- */
// The app saves its schedule and message texts in IndexedDB (database "projectAscend", store "kv", key "sched").
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('projectAscend', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbGet = async k => { const db = await idb(); return new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); };
const idbSet = async (k, v) => { const db = await idb(); return new Promise(res => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); }); };
const p2 = n => String(n).padStart(2, '0');
const GENERIC = { daily: ['Gym check-in', 'Open Ascend to see today\'s plan and your targets.'], sc: ['Self-control check-in', 'Open Ascend and log how today went.'], monthly: ['Time for your monthly report', 'Create your Feedback PDF for the last 30 days.'] };
async function runReminders() {
  const s = await idbGet('sched'); if (!s || !s.rem) return;
  const now = new Date(), key = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`, mins = now.getHours() * 60 + now.getMinutes(), f = s.fired || {}, r = s.rem;
  const at = t => { const [h, m] = (t || '00:00').split(':'); return +h * 60 + +m; }, md = Math.min(28, Math.max(1, +r.mD || 1)), due = [];
  if (r.dOn && mins >= at(r.dT) && !f['d' + key]) due.push(['d' + key, 'daily']);
  if (r.sOn && mins >= at(r.sT) && !f['s' + key]) due.push(['s' + key, 'sc']);
  if (r.mOn && (now.getDate() > md || (now.getDate() === md && mins >= at(r.mT))) && !f['m' + key.slice(0, 7)]) due.push(['m' + key.slice(0, 7), 'monthly']);
  for (const [k, kind] of due) {
    const x = s.date === key && s[kind] ? s[kind] : { title: GENERIC[kind][0], body: GENERIC[kind][1] };
    await self.registration.showNotification(x.title, { body: x.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: kind, data: { go: kind === 'monthly' ? 'report' : 'dash' } });
    f[k] = 1;
  }
  if (due.length) { const nf = {}; Object.keys(f).sort().slice(-60).forEach(k => { nf[k] = 1; }); s.fired = nf; await idbSet('sched', s); }
}
self.addEventListener('periodicsync', e => { if (e.tag === 'ascend-reminders') e.waitUntil(runReminders()); });
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = (e.notification.data && e.notification.data.go) || 'dash';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    if (cs.length) { cs[0].postMessage({ go }); return cs[0].focus(); }
    return self.clients.openWindow('./index.html?go=' + go);
  }));
});
