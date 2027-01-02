const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="theme-color" content="#06331e" />
<title>Sedang Offline — Kajian Islam Sangatta</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#07130d;color:#eef3f0;font-family:system-ui,-apple-system,sans-serif}
  .card{max-width:420px;width:100%;text-align:center;background:#0d1d15;border:1px solid #1d3428;border-radius:24px;padding:36px 28px}
  .logo{width:64px;height:64px;border-radius:16px;background:#fff;padding:6px;margin:0 auto 20px;display:flex;align-items:center;justify-content:center}
  .logo img{width:100%;height:100%;object-fit:contain}
  h1{font-size:22px;font-weight:700;margin-bottom:8px}
  p{font-size:14px;line-height:1.6;color:#9bb0a4;margin-bottom:24px}
  button{background:#5ab584;color:#05120c;border:0;border-radius:9999px;padding:12px 24px;font-size:14px;font-weight:700;cursor:pointer}
  button:hover{opacity:.9}
</style>
</head>
<body>
  <div class="card">
    <div class="logo"><img src="/assets/logo-kis-new.png" alt="KIS" /></div>
    <h1>Koneksi Terputus</h1>
    <p>Afwan, perangkat antum sedang tidak terhubung ke internet. Silakan periksa koneksi lalu coba muat ulang halaman ini.</p>
    <button onclick="location.reload()">Muat Ulang</button>
  </div>
</body>
</html>`;

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
    const req = e.request;

    // Only intercept same-origin GET page navigations.
    // Never hijack API calls, Inertia XHR, POST/PUT/DELETE, cross-origin, or Vite HMR assets.
    if (req.method !== 'GET' || req.mode !== 'navigate') {
        return;
    }

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    e.respondWith(
        fetch(req).catch(
            () =>
                new Response(OFFLINE_HTML, {
                    status: 503,
                    headers: { 'Content-Type': 'text/html; charset=utf-8' },
                }),
        ),
    );
});
