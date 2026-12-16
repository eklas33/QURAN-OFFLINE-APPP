// Service worker — offline-first Quran audio library (Ustaz Jelalul Hussen)
const VERSION = "v3";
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

function isSameOrigin(request) {
  try {
    return new URL(request.url).origin === self.location.origin;
  } catch {
    return false;
  }
}

function isAudio(request) {
  if (!isSameOrigin(request)) return false;
  const url = new URL(request.url);
  return url.pathname.includes("/assets/audio/") || request.destination === "audio";
}

async function cacheMatchAudio(cache, request) {
  // Match by URL string so Range and non-Range requests share one cached entry.
  return await cache.match(request.url);
}

async function serveStatic(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) {
    // Refresh silently in the background for next load.
    fetch(request).then((response) => {
      if (response.ok) {
        caches.open(STATIC_CACHE).then((cache) => cache.put(request, response));
      }
    }).catch(() => { });
    return cached;
  }
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    if (request.mode === "navigate") {
      const fallback = await cache.match("./index.html");
      if (fallback) return fallback;
    }
    throw new Error("offline");
  }
}

async function serveAudio(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const cached = await cacheMatchAudio(cache, request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      await cache.put(request.url, response.clone());
    }
    return response;
  } catch {
    const fallback = await cacheMatchAudio(cache, request);
    if (fallback) return fallback;
    throw new Error("audio offline");
  }
}

async function serveAudioRange(request) {
  const cache = await caches.open(AUDIO_CACHE);
  const cached = await cacheMatchAudio(cache, request);
  const rangeHeader = request.headers.get("range") || "";

  if (!cached) {
    try {
      const response = await fetch(request);
      if (response.status === 200) await cache.put(request.url, response.clone());
      return response;
    } catch {
      return new Response("", { status: 404, statusText: "Not Found" });
    }
  }

  const buffer = await cached.arrayBuffer();
  const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
  const start = match && match[1] !== "" ? Number(match[1]) : 0;
  const end = match && match[2] !== "" ? Number(match[2]) : buffer.byteLength - 1;
  if (start >= buffer.byteLength) {
    return new Response("", {
      status: 416,
      statusText: "Range Not Satisfiable",
      headers: { "Content-Range": `bytes */${buffer.byteLength}` },
    });
  }
  const slice = buffer.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${buffer.byteLength}`,
      "Content-Length": String(slice.byteLength),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.all(
        CORE_ASSETS.map(async (asset) => {
          try {
            await cache.add(new Request(asset, { cache: "reload" }));
          } catch { /* optional asset */ }
        })
      );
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
  if (!isSameOrigin(request)) return;

  // Range requests for audio (browser seeks/replays) — serve from cached buffer offline.
  if (isAudio(request) && request.headers.has("range")) {
    event.respondWith(serveAudioRange(request));
    return;
  }

  // Audio: cache-first so recitations play offline once streamed.
  if (isAudio(request)) {
    event.respondWith(serveAudio(request));
    return;
  }

  // Everything else (HTML, CSS, JS, icons): cache-first with network refresh.
  event.respondWith(serveStatic(request));
});
