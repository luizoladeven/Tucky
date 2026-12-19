const CACHE_NAME = 'tucky-pwa-v8';
const SHARE_TEMP_CACHE = 'tucky-share-temp-v1';
const SHARED_MEDIA_KEY = '/_shared_media_pending';

const PRECACHE_URLS = [
  '/manifest.json',
  '/assets/aistudio/file_00000000a944820eaca1b2a1fb40b6bb_77434b5b.png',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch((err) => {
        console.warn('PWA Precache warning (non-fatal):', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== SHARE_TEMP_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

async function handleShareTargetPost(request) {
  try {
    const formData = await request.formData();
    const title = String(formData.get('title') || '');
    const text = String(formData.get('text') || '');
    const url = String(formData.get('url') || '');
    const mediaFiles = formData.getAll('media');
    const firstImage = mediaFiles.find((f) => f && typeof f === 'object' && 'size' in f && f.size > 0);

    let hasMedia = false;
    if (firstImage) {
      const tempCache = await caches.open(SHARE_TEMP_CACHE);
      const headers = new Headers({
        'Content-Type': firstImage.type || 'image/jpeg',
        'X-Shared-Filename': encodeURIComponent(firstImage.name || 'print.jpg'),
      });
      await tempCache.put(SHARED_MEDIA_KEY, new Response(firstImage, { headers }));
      hasMedia = true;
    }

    const params = new URLSearchParams();
    params.set('shared', '1');
    if (title) params.set('title', title);
    if (text) params.set('text', text);
    if (url) params.set('url', url);
    if (hasMedia) params.set('hasMedia', '1');

    return Response.redirect(`/?${params.toString()}`, 303);
  } catch (err) {
    console.warn('Share Target POST parse error:', err);
    return Response.redirect('/?shared=1', 303);
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Web Share Target POST receiver (Android/Chrome/Edge PWA share sheet)
  if (event.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share-target') {
    event.respondWith(handleShareTargetPost(event.request));
    return;
  }

  // Allow client to retrieve pending shared media cached by POST /share-target
  if (event.request.method === 'GET' && url.origin === self.location.origin && url.pathname === SHARED_MEDIA_KEY) {
    event.respondWith(
      caches.open(SHARE_TEMP_CACHE).then(async (cache) => {
        const match = await cache.match(SHARED_MEDIA_KEY);
        if (!match) {
          return new Response(null, { status: 404 });
        }
        await cache.delete(SHARED_MEDIA_KEY);
        return match;
      })
    );
    return;
  }

  // Web Share Target GET fallback
  if (event.request.method === 'GET' && url.origin === self.location.origin && url.pathname === '/share-target') {
    const params = new URLSearchParams(url.search);
    params.set('shared', '1');
    event.respondWith(Response.redirect(`/?${params.toString()}`, 303));
    return;
  }

  // Skip non-GET, cross-origin, and Vite dev server module/HMR requests
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/@fs/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // Never proxy Range 206 streaming media through Service Worker (prevents iOS/Android video stalls)
  if (url.pathname.startsWith('/api/feed/media/')) {
    return;
  }

  // Never proxy Range 206 streaming media through Service Worker (prevents iOS/Android video stalls)
  if (url.pathname.startsWith('/api/feed/media/')) {
    return;
  }

  // Network-only with offline JSON fallback for API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(JSON.stringify({ offline: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // Network-First for HTML navigation so preview & production always load the latest entry HTML
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = (await caches.match(event.request)) || (await caches.match('/'));
          return cached || Response.error();
        })
    );
    return;
  }

  // Stale-While-Revalidate for static icons, manifest, and built assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => cachedResponse || Response.error());

      return cachedResponse || fetchPromise;
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = data.action || 'home';
  const id = data.id || '';
  const friendId = data.friendId || '';
  const targetParams = new URLSearchParams();
  if (action) targetParams.set('notifAction', String(action));
  if (id) targetParams.set('notifId', String(id));
  if (friendId) targetParams.set('notifFriendId', String(friendId));
  const targetUrl = `/?${targetParams.toString()}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          await client.focus();
          client.postMessage({
            type: 'TUCKY_NOTIFICATION_ACTION',
            action,
            id,
            friendId,
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
