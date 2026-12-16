// Offline-first audio download manager (Android WebView + PWA).
// Downloads MP3s from AUDIO_BASE_URL into IndexedDB and serves them via Blob URLs.
// No native plugin / storage permission required; uses origin-scoped IndexedDB.

import { BUNDLES, bundleTracks, trackFilename, surahNumberForBundle, AUDIO_BASE_URL } from "./audio-catalog.js";

const DB_NAME = "ujh-audio-offline";
const DB_VERSION = 1;
const STORE_NAME = "tracks";
const INDEX_KEY = "__catalog__";

let db = null;

async function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const dbase = e.target.result;
      if (!dbase.objectStoreNames.contains(STORE_NAME)) {
        dbase.createObjectStore(STORE_NAME, { keyPath: "filename" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getDB() {
  if (!db) db = await openDB();
  return db;
}

async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch { /* best effort */ }
}

function tx(storeName, mode, fn) {
  return new Promise((resolve, reject) => {
    getDB().then((dbase) => {
      const tx = dbase.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const result = fn(store);
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
    }).catch(reject);
  });
}

export async function initDownloadManager() {
  await requestPersist();
  await getDB();
  await saveCatalog();
}

// Snapshot the bundle catalog so deleted tracks can be re-downloaded from the right URL.
async function saveCatalog() {
  const entries = {};
  for (const id of Object.keys(BUNDLES)) {
    entries[id] = bundleTracks(id).map((t) => ({ filename: trackFilename(t.src), src: t.src, title: t.title }));
  }
  await tx(STORE_NAME, "readwrite", (store) => store.put({ filename: INDEX_KEY, entries }));
}

export function getCatalog() {
  return BUNDLES;
}

export async function isDownloaded(filename) {
  const dbase = await getDB();
  return new Promise((resolve) => {
    const req = dbase.transaction(STORE_NAME).objectStore(STORE_NAME).get(filename);
    req.onsuccess = () => resolve(!!req.result);
    req.onerror = () => resolve(false);
  });
}

export async function downloadedList() {
  const dbase = await getDB();
  return new Promise((resolve) => {
    const req = dbase.transaction(STORE_NAME).objectStore(STORE_NAME).getAllKeys();
    req.onsuccess = () => resolve(req.result.filter((k) => k !== INDEX_KEY));
    req.onerror = () => resolve([]);
  });
}

export async function getLocalUrl(filename) {
  const dbase = await getDB();
  return new Promise((resolve) => {
    const req = dbase.transaction(STORE_NAME).objectStore(STORE_NAME).get(filename);
    req.onsuccess = () => {
      const row = req.result;
      if (!row || !row.data) { resolve(null); return; }
      try {
        const bytes = new Uint8Array(row.data);
        const blob = new Blob([bytes], { type: "audio/mpeg" });
        resolve(URL.createObjectURL(blob));
      } catch { resolve(null); }
    };
    req.onerror = () => resolve(null);
  });
}

export async function revokeLocalUrl(filename) {
  // Blob URLs are revoked by the player when switching tracks.
}

async function storeTrack(filename, data) {
  await tx(STORE_NAME, "readwrite", (store) => store.put({ filename, data, savedAt: Date.now() }));
}

async function removeTrack(filename) {
  await tx(STORE_NAME, "readwrite", (store) => store.delete(filename));
}

function chunkedDownload(url, onProgress) {
  return new Promise((resolve, reject) => {
    let xhr;
    try {
      xhr = new XMLHttpRequest();
    } catch { reject(new Error("XHR not available")); return; }
    xhr.open("GET", url, true);
    xhr.responseType = "arraybuffer";
    xhr.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded, e.total);
    };
    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 206) resolve(xhr.response);
      else reject(new Error(`HTTP ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.ontimeout = () => reject(new Error("Timeout"));
    xhr.timeout = 120000;
    xhr.send();
    resolve({ abort: () => { try { xhr.abort(); } catch {} } });
  });
}

let activeDownload = null;

export function isDownloading() { return !!activeDownload; }

export async function downloadBundle(bundleId, onProgress) {
  const tracks = bundleTracks(bundleId);
  if (!tracks.length) return { ok: false, reason: "no tracks" };
  const results = [];
  for (const track of tracks) {
    const filename = trackFilename(track.src);
    if (await isDownloaded(filename)) { results.push({ filename, skipped: true }); continue; }
    if (activeDownload) activeDownload.abort();
    const controller = new AbortController();
    activeDownload = controller;
    let loaded = 0, total = 0;
    let data;
    try {
      const res = await fetch(`${AUDIO_BASE_URL}/${track.src}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader();
      const chunks = [];
      total = Number(res.headers.get("content-length") || 0);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        if (onProgress) onProgress(filename, loaded, total);
      }
      data = new Uint8Array(chunks.reduce((a, b) => a + b.length, 0));
      let off = 0;
      for (const c of chunks) { data.set(c, off); off += c.length; }
    } catch (err) {
      if (err.name === "AbortError") return { ok: false, reason: "aborted" };
      results.push({ filename, error: err.message });
      continue;
    } finally {
      activeDownload = null;
    }
    await storeTrack(filename, data);
    results.push({ filename, ok: true, size: data.byteLength });
  }
  activeDownload = null;
  return { ok: results.some((r) => r.ok), results };
}

export async function downloadAll(onProgress, onBundleProgress) {
  const ids = NAV_SURAH_NUMBERS.slice();
  let done = 0, total = ids.length;
  const allResults = [];
  for (const id of ids) {
    const res = await downloadBundle(id, (filename, loaded, len) => {
      if (onProgress) onProgress(id, filename, loaded, len);
    });
    allResults.push({ bundle: id, ...res });
    done++;
    if (onBundleProgress) onBundleProgress(id, done, total, res.ok);
  }
  return allResults;
}

export async function cancelDownload() {
  if (activeDownload) { activeDownload.abort(); activeDownload = null; }
}

export async function deleteBundle(bundleId) {
  const tracks = bundleTracks(bundleId);
  for (const track of tracks) await removeTrack(trackFilename(track.src));
}

export async function deleteTrack(filename) {
  await removeTrack(filename);
}

export async function clearAll() {
  const files = await downloadedList();
  for (const f of files) await removeTrack(f);
}

export function bundleUrlRoot(bundleId) {
  return `${AUDIO_BASE_URL}/`;
}
