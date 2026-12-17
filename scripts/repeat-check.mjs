// Headless logic test for the repeat (ድግግሞሽ) button in js/audio-player.js.
// Stubs document/localStorage/audio/IndexedDB, then drives the real module code.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

// The download manager resolves tracks from IndexedDB and plays blob URLs.
// Seed the tracks used by this test so the real player code path runs.
const records = new Map([
  ["sura 84.mp3", { filename: "sura 84.mp3", data: new Uint8Array([1]).buffer }],
  ["sura 46-1.mp3", { filename: "sura 46-1.mp3", data: new Uint8Array([2]).buffer }],
  ["sura 46-2.mp3", { filename: "sura 46-2.mp3", data: new Uint8Array([3]).buffer }],
  ["sura 46-3.mp3", { filename: "sura 46-3.mp3", data: new Uint8Array([4]).buffer }],
]);

function request() {
  return { result: undefined, onsuccess: null, onerror: null };
}

function respond(req, result) {
  req.result = result;
  setTimeout(() => req.onsuccess?.({ target: req }), 0);
}

globalThis.indexedDB = {
  open() {
    const req = request();
    setTimeout(() => {
      const db = {
        objectStoreNames: { contains: (name) => name === "tracks" },
        createObjectStore: () => ({}),
        transaction: () => {
          const tx = {
            objectStore: () => ({
              put: (row) => { records.set(row.filename, row); return request(); },
              get: (key) => { const r = request(); respond(r, records.get(key)); return r; },
              delete: (key) => { records.delete(key); return request(); },
              getAllKeys: () => { const r = request(); respond(r, [...records.keys()]); return r; },
            }),
            oncomplete: null,
            onerror: null,
          };
          setTimeout(() => tx.oncomplete?.(), 0);
          return tx;
        },
      };
      req.result = db;
      req.onsuccess?.({ target: req });
    }, 0);
    return req;
  },
};

Object.defineProperty(globalThis, "navigator", {
  value: { storage: { persist: async () => true } },
  configurable: true,
});
globalThis.URL.createObjectURL = () => `blob:fake/${++globalThis.__blobSeq}`;
globalThis.URL.revokeObjectURL = () => {};

globalThis.__blobSeq = 0;

const waitFor = async (predicate, timeout = 3000) => {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeout) throw new Error("Timed out waiting for condition");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
};

function makeEl(sel) {
  const el = {
    sel,
    value: sel === "#playback-speed" ? "1" : "",
    textContent: "",
    title: "",
    disabled: false,
    options: [],
    listeners: {},
    attrs: {},
    classList: {
      _s: new Set(),
      toggle(c, f) { f ? this._s.add(c) : this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
    },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); },
    removeEventListener() {},
    replaceChildren(...kids) { this.options = kids; },
    dispatch(t) { (this.listeners[t] || []).slice().forEach((f) => f({ type: t })); },
    click() { this.dispatch("click"); },
  };
  return el;
}

const els = new Map();
const audio = makeEl("#local-audio");
audio.src = ""; audio.currentSrc = "";
audio.loop = false; audio.paused = true; audio.ended = false;
audio.currentTime = 42; audio.duration = 100;
audio.playCalls = 0; audio.loadCalls = 0;
audio.play = () => { audio.playCalls++; audio.paused = false; return Promise.resolve(); };
audio.pause = () => { audio.paused = true; };
audio.load = () => { audio.loadCalls++; };
els.set("#local-audio", audio);

globalThis.document = {
  querySelector: (sel) => { if (!els.has(sel)) els.set(sel, makeEl(sel)); return els.get(sel); },
  querySelectorAll: () => [],
  createElement: (tag) => ({ tag, value: "", textContent: "", disabled: false }),
};

const { initializeAudioPlayer, getCurrentTrackInfo } = await import("../js/audio-player.js");
await initializeAudioPlayer();
await waitFor(() => audio.src.startsWith("blob:fake/") && getCurrentTrackInfo()?.filename === "sura 84.mp3");

const repeatBtn = els.get("#repeat-toggle");
const select = els.get("#audio-bundle-select");
const status = els.get("#player-status");
let failures = 0;
const check = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); if (!cond) failures++; };
const current = () => getCurrentTrackInfo()?.filename;

// 1. Initially repeat OFF
check("initial audio.loop === false", audio.loop === false);
check("initial aria-pressed false", repeatBtn.attrs["aria-pressed"] === "false");

// 2. Click repeat -> ON, native loop enabled (this is what repeats current audio)
repeatBtn.click();
check("after click audio.loop === true", audio.loop === true);
check("aria-pressed true", repeatBtn.attrs["aria-pressed"] === "true");
check("is-active class on", repeatBtn.classList.contains("is-active"));
check("saved to localStorage", store.get("ujh-audio-repeat") === "true");
check("status announces repeat ON", /Repeat ON/.test(status.textContent));

// 3. 'ended' while repeat ON must replay CURRENT track, not advance
const playsBefore = audio.playCalls;
audio.dispatch("ended");
check("ended+repeat ON replays (play called)", audio.playCalls > playsBefore);
check("ended+repeat ON resets currentTime to 0", audio.currentTime === 0);
check("ended+repeat ON keeps same track", current() === "sura 84.mp3");

// 4. Load multi-part surah 46 (3 parts) with repeat still ON -> ended must stay on Part 1
const before = audio.src;
select.value = "46";
select.dispatch("change");
await waitFor(() => audio.src.startsWith("blob:fake/") && audio.src !== before && getCurrentTrackInfo()?.bundleId === "46" && getCurrentTrackInfo().index === 0);
check("loaded Surah 46 Part 1", current() === "sura 46-1.mp3");
check("loop still true after loadBundle", audio.loop === true);
const p2 = audio.playCalls;
audio.currentTime = 42;
audio.dispatch("ended");
check("46 Part1 ended+repeat ON stays on Part 1", current() === "sura 46-1.mp3");
check("46 Part1 ended+repeat ON replays", audio.playCalls > p2);

// 5. Turn repeat OFF -> ended now advances Part 1 -> Part 2
repeatBtn.click();
check("repeat OFF sets audio.loop false", audio.loop === false);
check("aria-pressed false again", repeatBtn.attrs["aria-pressed"] === "false");
audio.currentTime = 42;
const beforeAdv = audio.playCalls;
const srcBefore = audio.src;
audio.dispatch("ended");
await waitFor(() => audio.src.startsWith("blob:fake/") && audio.src !== srcBefore && getCurrentTrackInfo()?.index === 1);
check("ended+repeat OFF advances to Part 2", current() === "sura 46-2.mp3");

// 6. Prev button from 46-2 goes to 46-1 (flat nav), earlier bug went to 47-2
const srcBeforePrev = audio.src;
els.get("#previous-surah").click();
await waitFor(() => audio.src.startsWith("blob:fake/") && audio.src !== srcBeforePrev && current() === "sura 46-1.mp3");
check("prev from 46-2 -> 46-1", current() === "sura 46-1.mp3");
// Next from 46-1 -> 46-2
const srcBeforeNext = audio.src;
els.get("#next-surah").click();
await waitFor(() => audio.src.startsWith("blob:fake/") && audio.src !== srcBeforeNext && current() === "sura 46-2.mp3");
check("next from 46-1 -> 46-2", current() === "sura 46-2.mp3");

console.log(failures === 0 ? "\nALL REPEAT TESTS PASSED" : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
