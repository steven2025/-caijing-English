/* 财经基础英语可视化学习集 · Service Worker */
const CACHE = 'vfe-learn-v16';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/hero.jpg',
  './assets/icons/icon.svg',
  './assets/icons/icon-512.png',
  './assets/icons/icon-192.png',
  './assets/icons/apple-touch-icon.png',
  './chapters/chapter1.html',
  './chapters/chapter2.html',
  './chapters/chapter3.html',
  './chapters/chapter4.html',
  './chapters/chapter5.html',
  './chapters/chapter5-pigs.html',
  './chapters/chapter5-prisoner.html',
  './chapters/chapter5-players.html',
  './chapters/chapter6.html',
  './chapters/chapter7.html',
  './chapters/chapter7-gdp.html',
  './chapters/chapter7-inflation.html',
  './chapters/chapter9.html',
  './chapters/chapter9-spending.html',
  './chapters/chapter9-macropolicy.html'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHTML(req) {
  if (req.mode === 'navigate') return true;
  const accept = req.headers.get('accept') || '';
  if (accept.indexOf('text/html') !== -1) return true;
  try {
    const path = new URL(req.url).pathname;
    return /\.html?$/i.test(path) || /\/$/.test(path);
  } catch (err) {
    return false;
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // 跨域资源（ECharts 等 CDN）不接管，交给浏览器
  if (!req.url.startsWith(self.location.origin)) return;

  // 页面（HTML）：网络优先，保证每次部署后打开就是新版；只有断网时才用缓存
  if (isHTML(req)) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE).then(c => c.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // 图片、图标等静态资源：缓存优先，命中即用
  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone));
        }
        return res;
      });
    })
  );
});
