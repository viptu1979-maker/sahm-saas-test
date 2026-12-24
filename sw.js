// تطبيق دفتر المحاسبة — يحفظ ملفات البرنامج على الجهاز ليفتح بدون إنترنت
const CACHE = 'sahm-saas-test-v147';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './i18n.js'];
const CDN = ['www.gstatic.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // ملفات البرنامج: من الإنترنت أولًا (لتصل التحديثات)، ومن الجهاز عند انقطاع الاتصال
  if (u.origin === location.origin && u.pathname.endsWith('.apk')) return; // ملف التطبيق يُحمّل مباشرة دون حفظ
  if (u.origin === location.origin) {
    // فتح فوري: ملفات البرنامج من الجهاز مباشرة، ويُحدَّث المحفوظ في الخلفية.
    // عند نشر نسخة جديدة يتغير رقم CACHE فيُثبَّت عامل جديد، والصفحة تعيد التحميل مرة واحدة تلقائيًا.
    const net = fetch(r).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; });
    e.respondWith(caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(m => {
      if (m) { e.waitUntil(net.catch(() => {})); return m; }
      return net.catch(() => caches.match('./index.html'));
    }));
    return;
  }
  // مكتبات Firebase والخطوط: من الجهاز أولًا
  if (CDN.includes(u.hostname)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    })));
  }
  // طلبات قاعدة البيانات لا تمر من هنا — Firebase يدير الحفظ دون اتصال بنفسه
});
