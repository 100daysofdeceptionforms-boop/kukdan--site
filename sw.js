/* 국단이 특전 아이디어 수다방 앱 일꾼 파일
 * - 화면 파일을 저장해 두고 빨리 열어요. (글·쪽지 같은 데이터는 저장하지 않아요)
 * - 휴대폰 알림을 받아서 보여 주고, 누르면 그 글이나 쪽지로 열어요.
 */
const VER = 'kd-app-v20';
const SHELL = ['./', './index.html', './manifest.json', './bg_1930.jpg', './cast_hero.jpg', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './av_a0.jpg?v=3', './av_a1.jpg?v=3', './av_a2.jpg?v=3', './av_a3.jpg?v=3', './av_a4.jpg?v=3'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return; // 구글 서버·사진·알림 서버는 건드리지 않아요
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VER).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VER).then(c => c.put(req, copy)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});

/* 휴대폰 알림 받기 */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const title = d.title || '국단이 특전 아이디어 수다방';
  const opts = {
    body: d.body || '새 소식이 있어요.',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || './index.html#notifications' }
  };
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, opts),
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => {}) : Promise.resolve()
  ]));
});
/* 알림을 누르면 앱을 열고 그 화면으로 이동 */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './index.html#notifications';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (new URL(c.url).origin === location.origin) {
        return c.focus().then(w => (w && 'navigate' in w ? w.navigate(target) : null)).catch(() => self.clients.openWindow(target));
      }
    }
    return self.clients.openWindow(target);
  }));
});
