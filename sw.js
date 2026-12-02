const CACHE = 'dandelion-v9';
const CACHE_FIRST = [
  '/',
  '/styles.css',
  '/main.js',
  '/product-page.css',
  '/fa-subset.min.css',
  '/Dandelionlogo-fixed.webp',
  '/manifest.json',
  // Kategorie-Seiten
  '/geburtstag.html',
  '/weihnachten.html',
  '/babyparty.html',
  '/ostern.html',
  '/faq.html',
  // Hero-Bilder (sichtbar im Viewport)
  '/teddybaer-geschenkballon-rot.webp',
  '/feen-blumenbox.webp',
  '/ballon-box-boho-blau-gold.webp',
  '/ballon-box-dark-chrome-schwarz-gold.webp',
  '/geburtstagsballon-geschenkbox.webp',
  '/kind-bubble-ballon-geburtstag.webp',
  '/icon192.png',
  '/icon512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CACHE_FIRST).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  const isVersioned = /[?&]v=/.test(url.search);
  const isFont = /\.(woff2?|ttf|eot)$/.test(url.pathname);
  const isImage = /\.(webp|jpg|jpeg|png|svg|gif|ico)$/.test(url.pathname);
  const isScript = /\.(js|css)$/.test(url.pathname);

  if (isVersioned || isFont || isImage || isScript) {
    // Cache-first for versioned/static assets
    e.respondWith(
      caches.match(e.request).then(cached => {
        if (cached) return cached;
        return fetch(e.request).then(res => {
          if (res.ok) {
            caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          }
          return res;
        });
      })
    );
  } else {
    // Network-first for HTML pages
    e.respondWith(
      fetch(e.request)
        .then(res => {
          if (res.ok) {
            caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
  }
});

// Push-Benachrichtigungen für Bestellstatus
self.addEventListener('push', e => {
  let data = { title: 'Dandelion Shop', body: 'Neuigkeit zu Ihrer Bestellung', icon: '/icon192.png', badge: '/icon192.png', url: '/' };
  if (e.data) {
    try { Object.assign(data, e.data.json()); } catch (_) { data.body = e.data.text(); }
  }
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || '/icon192.png',
      badge: data.badge || '/icon192.png',
      tag: data.tag || 'bestellung',
      data: { url: data.url || '/' },
      requireInteraction: true
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.includes(self.location.origin) && 'focus' in c) {
          c.navigate(target);
          return c.focus();
        }
      }
      if (clients.openWindow) return clients.openWindow(target);
    })
  );
});
