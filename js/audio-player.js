import { surahs } from "./surahs.js";
import {
  BUNDLES,
  bundleTracks,
  trackFilename,
  NAV_SURAH_NUMBERS,
} from "./audio-catalog.js";
import {
  initDownloadManager,
  isDownloaded,
  getLocalUrl,
} from "./download-manager.js";

const POSITION_KEY = "ujh-audio-position";
const SPEED_KEY = "ujh-audio-speed";
const REPEAT_KEY = "ujh-audio-repeat";
const BUNDLE_KEY = "ujh-selected-audio-bundle";
let audio = null;
let playToggle = null;
let seek = null;
let current = null;
let duration = null;
let speed = null;
let repeat = null;
let status = null;
let select = null;
let title = null;
let description = null;
let hero = null;
let heroLabel = null;
let resume = null;
let previous = null;
let next = null;
let bundleButtons = [];

let bundleId = "84";
let repeating = false;
let trackIndex = 0;
let currentBlobUrl = null;
let downloadingBundle = null;
let initialized = false;

function revokeCurrentBlob() {
  if (currentBlobUrl) { URL.revokeObjectURL(currentBlobUrl); currentBlobUrl = null; }
}

function setStatusEl(text) { if (status) status.textContent = text; }

async function resolveLocalSrc(track) {
  const filename = trackFilename(track.src);
  if (!(await isDownloaded(filename))) return null;
  return await getLocalUrl(filename);
}

function syncPlaying() {
  if (!audio) return;
  const playing = !audio.paused && !audio.ended;
  if (playToggle) {
    playToggle.classList.toggle("is-playing", playing);
    playToggle.setAttribute("aria-pressed", String(playing));
    playToggle.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
    playToggle.disabled = false;
  }
  if (hero) hero.disabled = false;
  if (heroLabel) heroLabel.textContent = playing ? "Pause audio" : "Play audio";
  if (status) {
    status.classList.toggle("is-playing", playing);
    status.classList.toggle("is-paused", !playing);
    if (!status.textContent.includes("Download required")) {
      status.textContent = playing ? "▶ በመጫወት ላይ…" : "⏸ ሆኗል (Paused)";
    }
  }
}

const play = () => {
  if (!audio) return Promise.reject(new Error("no audio"));
  if (!audio.src) { setStatusEl("የኦዲዮ ፋይል ተጎብኘበት አይደለም (Download required)."); return Promise.reject(new Error("no src")); }
  return audio.play().catch(() => setStatusEl("Audio could not be played."));
};

function loadBundle(id, autoplay = false, resumeSaved = false) {
  const bundle = BUNDLES[id];
  if (!bundle) return;
  bundleId = id;
  localStorage.setItem(BUNDLE_KEY, id);
  if (select) select.value = id;
  const tracks = bundleTracks(id);
  if (!tracks.length) return;
  trackIndex = 0;
  revokeCurrentBlob();
  audio.src = "";
  if (title) title.textContent = tracks.length > 1 ? `Surah ${id} · ${tracks.length} parts` : tracks[0].title;
  if (description) description.textContent = tracks[0].description;
  if (seek) { seek.disabled = true; seek.value = "0"; seek.max = "0"; }
  if (playToggle) playToggle.disabled = true;
  if (current) current.textContent = "0:00";
  if (duration) duration.textContent = "--:--";

  (async () => {
    const localSrc = await resolveLocalSrc(tracks[0]);
    if (!localSrc) {
      audio.src = "";
      if (playToggle) playToggle.disabled = true;
      setStatusEl("የኦዲዮ ፋይል ተጎብኘበት አይደለም (Download required to play).");
      syncPlaying();
      syncNavigation();
      return;
    }
    currentBlobUrl = localSrc;
    audio.src = localSrc;
    audio.loop = repeating;
    audio.load();
    const saved = resumeSaved ? Number(localStorage.getItem(`ujh-audio-position:${id}`) || 0) : 0;
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration)) {
        if (duration) duration.textContent = formatTime(audio.duration);
        if (seek) { seek.max = String(audio.duration); seek.disabled = false; }
        if (resumeSaved && saved > 0) audio.currentTime = Math.min(saved, Math.max(audio.duration - 1, 0));
      }
      if (playToggle) playToggle.disabled = false;
      if (autoplay) { setStatusEl("▶ በመጫወት ላይ…"); play(); } else { setStatusEl("⏸ ሆኗል (Paused)"); }
    }, { once: true });
    syncNavigation();
  })();
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

const nearestNavIndex = () => {
  const exact = NAV_SURAH_NUMBERS.indexOf(String(bundleId));
  if (exact >= 0) return exact;
  const firstPart = NAV_SURAH_NUMBERS.indexOf(`${bundleId}-1`);
  if (firstPart >= 0) return firstPart + trackIndex;
  return -1;
};

const syncNavigation = () => {
  const index = nearestNavIndex();
  if (previous) previous.disabled = index <= 0;
  if (next) next.disabled = index >= NAV_SURAH_NUMBERS.length - 1;
};

export async function initializeAudioPlayer() {
  if (initialized) return;
  initialized = true;
  await initDownloadManager();

  audio = document.querySelector("#local-audio");
  playToggle = document.querySelector("#play-toggle");
  if (!audio || !playToggle) return;
  seek = document.querySelector("#playback-seek");
  current = document.querySelector("#playback-current");
  duration = document.querySelector("#playback-duration");
  speed = document.querySelector("#playback-speed");
  repeat = document.querySelector("#repeat-toggle");
  status = document.querySelector("#player-status");
  select = document.querySelector("#audio-bundle-select");
  title = document.querySelector("#bundle-title");
  description = document.querySelector("#bundle-description");
  hero = document.querySelector("#hero-play");
  heroLabel = document.querySelector("#hero-play-label");
  resume = document.querySelector("#resume-playback");
  previous = document.querySelector("#previous-surah");
  next = document.querySelector("#next-surah");
  bundleButtons = [...document.querySelectorAll(".bundle-play-button")];

  if (select) {
    const navIds = new Set(NAV_SURAH_NUMBERS.map(String));
    const retainedOptions = [...select.options].filter((o) => !navIds.has(o.value));
    select.replaceChildren(
      ...NAV_SURAH_NUMBERS.map((id) => {
        const surah = surahs.find((item) => item.number === Number(id));
        const option = document.createElement("option");
        option.value = id;
        option.textContent = surah
          ? `Surah ${surah.number} · ${surah.transliteration || ""}`
          : `Surahs ${id}`;
        option.disabled = !BUNDLES[id];
        if (option.disabled) option.textContent += " · Audio unavailable";
        return option;
      }),
      ...retainedOptions
    );
  }
  if (hero) hero.disabled = false;
  if (speed) speed.disabled = false;
  if (repeat) repeat.disabled = false;

  const savedBundle = localStorage.getItem(BUNDLE_KEY);
  if (!BUNDLES[savedBundle] || !NAV_SURAH_NUMBERS.includes(savedBundle)) bundleId = "84";
  else bundleId = savedBundle;
  repeating = localStorage.getItem(REPEAT_KEY) === "true";
  audio.loop = repeating;

  if (hero) hero.addEventListener("click", () => audio.paused ? play() : audio.pause());
  if (seek) seek.addEventListener("input", () => { if (audio.src) audio.currentTime = Number(seek.value); });
  if (speed) {
    const savedSpeed = Number(localStorage.getItem(SPEED_KEY) || 1);
    if ([0.75, 1, 1.25, 1.5, 2].includes(savedSpeed)) speed.value = String(savedSpeed);
    audio.playbackRate = Number(speed.value);
    speed.addEventListener("change", () => { audio.playbackRate = Number(speed.value); localStorage.setItem(SPEED_KEY, speed.value); });
  }
  if (repeat) {
    const syncRepeat = () => {
      audio.loop = repeating;
      repeat.setAttribute("aria-pressed", String(repeating));
      repeat.classList.toggle("is-active", repeating);
      const label = repeating ? "ቅጂውን መድገም በርቷል" : "ቅጂውን መድገም ጠፍቷል";
      repeat.setAttribute("aria-label", label);
      repeat.title = label;
    };
    repeat.addEventListener("click", () => {
      repeating = !repeating;
      localStorage.setItem(REPEAT_KEY, String(repeating));
      syncRepeat();
      setStatusEl(repeating ? "🔁 ድግግሞሽ በርቷል (Repeat ON)" : "▶️ ድግግሞሽ ጠፍቷል (Repeat OFF)");
    });
    syncRepeat();
  }
  playToggle.addEventListener("click", () => audio.paused ? play() : audio.pause());
  if (resume) resume.addEventListener("click", play);
  if (select) select.addEventListener("change", () => loadBundle(select.value, true));
  if (previous) previous.addEventListener("click", () => {
    const index = nearestNavIndex();
    if (index > 0) loadBundle(String(NAV_SURAH_NUMBERS[index - 1]), true);
  });
  if (next) next.addEventListener("click", () => {
    const index = nearestNavIndex();
    if (index < NAV_SURAH_NUMBERS.length - 1) loadBundle(String(NAV_SURAH_NUMBERS[index + 1]), true);
  });
  bundleButtons.forEach((button) => {
    button.disabled = !BUNDLES[button.dataset.bundle];
    button.addEventListener("click", () => loadBundle(button.dataset.bundle, true));
  });

  audio.addEventListener("play", syncPlaying);
  audio.addEventListener("pause", syncPlaying);
  audio.addEventListener("timeupdate", () => {
    if (current) current.textContent = formatTime(audio.currentTime);
    if (seek && !seek.disabled) seek.value = String(audio.currentTime);
    if (!audio.paused) localStorage.setItem(`ujh-audio-position:${bundleId}`, String(audio.currentTime));
  });
  audio.addEventListener("ended", () => {
    if (repeating) { audio.currentTime = 0; play(); return; }
    const tracks = bundleTracks(bundleId);
    if (trackIndex < tracks.length - 1) {
      trackIndex += 1;
      (async () => {
        const localSrc = await resolveLocalSrc(tracks[trackIndex]);
        if (!localSrc) { setStatusEl("Next part not downloaded."); syncPlaying(); return; }
        revokeCurrentBlob();
        currentBlobUrl = localSrc;
        audio.src = localSrc;
        audio.load();
        audio.addEventListener("loadedmetadata", () => play(), { once: true });
      })();
      return;
    }
    const navIndex = nearestNavIndex();
    if (navIndex >= 0 && navIndex < NAV_SURAH_NUMBERS.length - 1) {
      loadBundle(String(NAV_SURAH_NUMBERS[navIndex + 1]), true);
      return;
    }
    localStorage.removeItem(`ujh-audio-position:${bundleId}`);
    if (repeating) { audio.currentTime = 0; play(); } else { syncPlaying(); setStatusEl("Playback complete."); }
  });
  audio.addEventListener("error", () => setStatusEl("This audio file is unavailable."));
  syncPlaying();
  loadBundle(bundleId, false, true);
}

// Test/debug helper: returns the currently selected track without relying on
// the opaque blob URL created by the download manager.
export function getCurrentTrackInfo() {
  const tracks = bundleTracks(bundleId);
  const track = tracks[trackIndex];
  if (!track) return null;
  return {
    bundleId,
    index: trackIndex,
    filename: trackFilename(track.src),
    src: track.src,
  };
}

// Public: used by download manager UI to refresh player after a download completes.
export { loadBundle, bundleId, repeating };
