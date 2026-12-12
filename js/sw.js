// Service worker — offline-first Quran audio library (Ustaz Jelalul Hussen)
const VERSION = "v1";
const STATIC_CACHE = `ujh-static-${VERSION}`;
const AUDIO_CACHE = `ujh-audio-${VERSION}`;

// Core files the app needs to boot and render while offline.
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/theme.css",
  "./css/style.css",
  "./css/responsive.css",
  "./js/app.js",
  "./js/audio-player.js",
  "./js/surahs.js",
  "./assets/icons.svg",
  "./assets/icons/app-icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // Cache core files one-by-one so one failure doesn't break installation.
      await Promise.all(CORE_ASSETS.map(async (asset) => {
        try { await cache.add(new Request(asset, { cache: "reload" })); } catch (error) { /* optional asset */ }
      }));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name !== STATIC_CACHE && name !== AUDIO_CACHE)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Audio: cache-first so recitations play offline once streamed.
  if (url.pathname.includes("assets/audio") || request.destination === "audio") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(AUDIO_CACHE);
        const cached = await cache.match(request, { ignoreSearch: false });
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            // Don't cache partial 206 responses — they corrupt later playback.
            if (response.status === 200) await cache.put(request, response.clone());
            return response;
          }
          return cached || response;
        } catch (error) {
          const fallback = await cache.match(request);
          if (fallback) return fallback;
          throw error;
        }
      })()
    );
    return;
  }

  // Range requests for audio served from cache (Chromium uses these for seeking).
  if (request.headers.has("range")) {
    const rangeHeader = request.headers.get("range");
    event.respondWith(
      (async () => {
        const cache = await caches.open(AUDIO_CACHE);
        const cached = await cache.match(request.url);
        if (!cached) {
          try {
            const response = await fetch(request);
            if (response.status === 200) await cache.put(request.url, response.clone());
            return response;
          } catch (error) {
            return new Response("", { status: 404 });
          }
        }
        const buffer = await cached.arrayBuffer();
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
        const start = match && match[1] ? Number(match[1]) : 0;
        const end = match && match[2] ? Number(match[2]) : buffer.byteLength - 1;
        if (start >= buffer.byteLength) {
          return new Response("", { status: 416, headers: { "Content-Range": `bytes */${buffer.byteLength}` } });
        }
        return new Response(buffer.slice(start, end + 1), {
          status: 206,
          statusText: "Partial Content",
          headers: {
            "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
            "Content-Range": `bytes ${start}-${end}/${buffer.byteLength}`,
            "Content-Length": String(end - start + 1),
            "Accept-Ranges": "bytes",
          },
        });
      })()
    );
    return;
  }

  // Everything else (HTML, CSS, JS, icons): cache-first with network refresh.
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) {
        // Refresh silently in the background for next load.
        event.waitUntil(
          fetch(request).then((response) => {
            if (response.ok) caches.open(STATIC_CACHE).then((cache) => cache.put(request, response));
          }).catch(() => { })
        );
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(STATIC_CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        // Offline fallback for navigations.
        if (request.mode === "navigate") {
          const fallback = await caches.match("./index.html");
          if (fallback) return fallback;
        }
        throw error;
      }
    })()
  );
});
