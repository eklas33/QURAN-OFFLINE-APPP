import { surahs } from "./surahs.js";

const POSITION_KEY = "ujh-audio-position";
const SPEED_KEY = "ujh-audio-speed";
const REPEAT_KEY = "ujh-audio-repeat";
const BUNDLE_KEY = "ujh-selected-audio-bundle";

const audioFile = (src, title = src) => ({ src: `assets/audio/${src}`, title, description: "Local recitation" });
const BUNDLES = {
  "57": [audioFile("sura 57-1.mp3", "Surah 57 · Part 1"), audioFile("sura 57-2.mp3", "Surah 57 · Part 2")],
  "56": [audioFile("sura 56-1.mp3", "Surah 56 · Part 1"), audioFile("sura 56-2.mp3", "Surah 56 · Part 2")],
  "55": [audioFile("sura 55-1.mp3", "Surah 55 · Part 1"), audioFile("sura 55-2.mp3", "Surah 55 · Part 2")],
  "54": [audioFile("sura 54-1.mp3", "Surah 54 · Part 1"), audioFile("sura 54-2.mp3", "Surah 54 · Part 2")],
  "53": [audioFile("sura 53-1.mp3", "Surah 53 · Part 1"), audioFile("sura 53-2.mp3", "Surah 53 · Part 2")],
  "52": [audioFile("sura 52-1.mp3", "Surah 52 · Part 1"), audioFile("sura 52-2.mp3", "Surah 52 · Part 2")],
  "51": [audioFile("sura 51-1.mp3", "Surah 51 · Part 1"), audioFile("sura 51-2.mp3", "Surah 51 · Part 2")],
  "50": [audioFile("sura 50-1.mp3", "Surah 50 · Part 1"), audioFile("sura 50-2.mp3", "Surah 50 · Part 2")],
  "49": [audioFile("sura 49-1.mp3", "Surah 49 · Part 1"), audioFile("sura 49-2.mp3", "Surah 49 · Part 2")],
  "48": [audioFile("sura 48-1.mp3", "Surah 48 · Part 1"), audioFile("sura 48-2.mp3", "Surah 48 · Part 2")],
  "47": [audioFile("sura 47-1.mp3", "Surah 47 · Part 1"), audioFile("sura 47-2.mp3", "Surah 47 · Part 2")],
  "46": [audioFile("sura 46-1.mp3", "Surah 46 · Part 1"), audioFile("sura 46-2.mp3", "Surah 46 · Part 2"), audioFile("sura 46-3.mp3", "Surah 46 · Part 3")],
  "114-109": audioFile("surahs-114-to-109-combined.mp3", "Surahs 114–109"), "108-103": audioFile("surahs-108-to-103-combined.mp3", "Surahs 108–103"),
  "102-99": audioFile("surahs-102-to-99-combined.mp3", "Surahs 102–99"), "98-97": audioFile("surahs-98-to-97-combined.mp3", "Surahs 98–97"),
  "96-95": audioFile("surahs-96-to-95-combined.mp3", "Surahs 96–95"), "94-93": audioFile("surahs-94-to-93-combined.mp3", "Surahs 94–93"),
  "92-91": audioFile("surahs-92-to-91-combined.mp3", "Surahs 92–91"), "87-86": audioFile("surahs-87-to-86-combined.mp3", "Surahs 87–86"),
  "90": audioFile("surah-90.mp3", "Surah 90"), "89": audioFile("surah-89.mp3", "Surah 89"), "88": audioFile("surah-88.mp3", "Surah 88"),
  "85": audioFile("sura 85.mp3", "Surah 85"), "84": audioFile("sura 84.mp3", "Surah 84"), "83": audioFile("sura 83.mp3", "Surah 83"),
  "82": audioFile("sura 82.mp3", "Surah 82"), "81": audioFile("sura 81.mp3", "Surah 81"), "80": audioFile("sura 80.mp3", "Surah 80"),
  "79": audioFile("sura 79.mp3", "Surah 79"), "78": audioFile("sura 78.mp3", "Surah 78"), "77": audioFile("sura 77.mp3", "Surah 77"),
  "76": audioFile("sura 76.mp3", "Surah 76"), "75": audioFile("sura 75.mp3", "Surah 75"), "74": audioFile("sura 74.mp3", "Surah 74"), "73": audioFile("sura 73.mp3", "Surah 73"),
  "72": audioFile("sura 72.mp3", "Surah 72"), "71": audioFile("sura 71.mp3", "Surah 71"), "70": audioFile("sura 70.mp3", "Surah 70"),
  "69": audioFile("sura 69.mp3", "Surah 69"), "68": audioFile("sura 68.mp3", "Surah 68"), "67": audioFile("sura 67.mp3", "Surah 67"),
  "66": audioFile("sura 66.mp3", "Surah 66"), "65": audioFile("sura 65.mp3", "Surah 65"), "64": audioFile("sura 64.mp3", "Surah 64"),
  "63": audioFile("sura 63.mp3", "Surah 63"), "62": audioFile("sura 62.mp3", "Surah 62"), "61": audioFile("sura 61.mp3", "Surah 61"),
  "59": [audioFile("sura 59-1.mp3", "Surah 59 · Part 1"), audioFile("sura 59-2.mp3", "Surah 59 · Part 2")],
  "59-1": audioFile("sura 59-1.mp3", "Surah 59 · Part 1"), "59-2": audioFile("sura 59-2.mp3", "Surah 59 · Part 2"),
  "58": [audioFile("sura 58-1.mp3", "Surah 58 · Part 1"), audioFile("sura 58-2.mp3", "Surah 58 · Part 2")],
  "58-1": audioFile("sura 58-1.mp3", "Surah 58 · Part 1"), "58-2": audioFile("sura 58-2.mp3", "Surah 58 · Part 2")
};

for (const [surahNumber, tracks] of Object.entries(BUNDLES)) {
  if (!Array.isArray(tracks)) continue;
  tracks.forEach((track, index) => {
    BUNDLES[`${surahNumber}-${index + 1}`] = track;
  });
}

const RANGE_MIN = 46;
const RANGE_MAX = 114;
// Bundle ids in navigation order (descending surah number), covering 46–114.
const NAV_BUNDLE_IDS = [
  "114-109", "108-103", "102-99", "98-97", "96-95", "94-93", "92-91",
  "90", "89", "88", "87-86",
  "85", "84", "83", "82", "81", "80", "79", "78", "77", "76", "75", "74", "73",
  "72", "71", "70", "69", "68", "67", "66", "65", "64", "63", "62", "61",
  "59", "58", "57", "56", "55", "54", "53", "52", "51", "50", "49", "48", "47", "46"
];
// Build a flat nav list: surah bundles with multiple parts expand into
// individual part IDs so prev/next walk every track in order (e.g. 46-1, 46-2, 46-3).
const NAV_SURAH_NUMBERS = [];
for (const id of NAV_BUNDLE_IDS) {
  if (!BUNDLES[id]) continue;
  const tracks = tracksFor(id);
  if (tracks.length > 1) {
    tracks.forEach((_, i) => NAV_SURAH_NUMBERS.push(`${id}-${i + 1}`));
  } else {
    NAV_SURAH_NUMBERS.push(id);
  }
}
const RANGE_SURAH_NUMBERS = surahs
  .filter((surah) => surah.number >= RANGE_MIN && surah.number <= RANGE_MAX)
  .sort((first, second) => second.number - first.number)
  .map((surah) => surah.number);

function tracksFor(bundleId) {
  const bundle = BUNDLES[bundleId];
  return Array.isArray(bundle) ? bundle : bundle ? [bundle] : [];
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function initializeAudioPlayer() {
  const audio = document.querySelector("#local-audio");
  const playToggle = document.querySelector("#play-toggle");
  if (!audio || !playToggle) return;
  const seek = document.querySelector("#playback-seek");
  const current = document.querySelector("#playback-current");
  const duration = document.querySelector("#playback-duration");
  const speed = document.querySelector("#playback-speed");
  const repeat = document.querySelector("#repeat-toggle");
  const status = document.querySelector("#player-status");
  const select = document.querySelector("#audio-bundle-select");
  const title = document.querySelector("#bundle-title");
  const description = document.querySelector("#bundle-description");
  const hero = document.querySelector("#hero-play");
  const heroLabel = document.querySelector("#hero-play-label");
  const resume = document.querySelector("#resume-playback");
  const previous = document.querySelector("#previous-surah");
  const next = document.querySelector("#next-surah");
  const bundleButtons = [...document.querySelectorAll(".bundle-play-button")];
  if (select) {
    // Retain only options not covered by the nav list (e.g. combined bundles
    // and part ids that aren't individual nav entries).
    const navIds = new Set(NAV_SURAH_NUMBERS.map(String));
    const retainedOptions = [...select.options].filter((option) => {
      return !navIds.has(option.value);
    });
    select.replaceChildren(...NAV_SURAH_NUMBERS.map((id) => {
      const option = document.createElement("option");
      const surah = surahs.find((item) => item.number === Number(id));
      option.value = id;
      option.textContent = surah
        ? `Surah ${surah.number} · ${surah.transliteration || ""}`
        : `Surahs ${id}`;
      option.disabled = !BUNDLES[id];
      if (option.disabled) option.textContent += " · Audio unavailable";
      return option;
    }), ...retainedOptions);
  }
  if (hero) hero.disabled = false;
  if (speed) speed.disabled = false;
  if (repeat) repeat.disabled = false;
  let bundleId = localStorage.getItem(BUNDLE_KEY);
  let repeating = localStorage.getItem(REPEAT_KEY) === "true";
  audio.loop = repeating;
  if (!BUNDLES[bundleId] || !NAV_SURAH_NUMBERS.includes(bundleId)) bundleId = "84";
  let trackIndex = 0;
  // Index of the current bundle in the nav list. Combined bundles (e.g.
  // "114-109") are their own nav entries, so prev/next always work.
  const nearestNavIndex = () => {
    const exact = NAV_SURAH_NUMBERS.indexOf(String(bundleId));
    if (exact >= 0) return exact; // flat id (e.g. "46-2") or single surah ("84")
    // Parent bundle loaded as a multi-part surah (e.g. "46"): its current
    // part sits at firstPart + trackIndex in the flat nav list.
    const firstPart = NAV_SURAH_NUMBERS.indexOf(`${bundleId}-1`);
    if (firstPart >= 0) return firstPart + trackIndex;
    return -1;
  };
  const rangeIndex = () => NAV_SURAH_NUMBERS.indexOf(Number(bundleId));
  const syncNavigation = () => {
    const index = nearestNavIndex();
    if (previous) previous.disabled = index <= 0;
    if (next) next.disabled = index >= NAV_SURAH_NUMBERS.length - 1;
  };
  const positionKey = () => `ujh-audio-position:${bundleId}`;
  const setStatus = (text) => { if (status) status.textContent = text; };
  const syncPlaying = () => {
    const playing = !audio.paused && !audio.ended;
    playToggle.classList.toggle("is-playing", playing);
    playToggle.setAttribute("aria-pressed", String(playing));
    playToggle.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
    if (hero) hero.disabled = false;
    if (heroLabel) heroLabel.textContent = playing ? "Pause audio" : "Play audio";
    // Visible playing/paused indicator next to the controls
    if (status) {
      status.classList.toggle("is-playing", playing);
      status.classList.toggle("is-paused", !playing);
      status.textContent = playing ? "▶ በመጫወት ላይ…" : "⏸ ሆኗል (Paused)";
    }
  };
  const play = () => audio.play().catch(() => setStatus("Audio could not be played."));
  function loadBundle(id, autoplay = false, resumeSaved = false) {
    const bundle = BUNDLES[id];
    if (!bundle) return;
    bundleId = id;
    localStorage.setItem(BUNDLE_KEY, id);
    if (select) select.value = id;
    const tracks = tracksFor(id);
    if (!tracks.length) return;
    trackIndex = 0;
    if (title) title.textContent = tracks.length > 1 ? `Surah ${id} · ${tracks.length} parts` : tracks[0].title;
    if (description) description.textContent = tracks[0].description;
    const saved = resumeSaved ? Number(localStorage.getItem(positionKey()) || 0) : 0;
    audio.src = tracks[trackIndex].src;
    audio.loop = repeating;
    audio.load();
    if (seek) { seek.disabled = true; seek.value = "0"; seek.max = "0"; }
    playToggle.disabled = true;
    if (current) current.textContent = "0:00";
    if (duration) duration.textContent = "--:--";
    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration)) {
        if (duration) duration.textContent = formatTime(audio.duration);
        if (seek) { seek.max = String(audio.duration); seek.disabled = false; }
        if (resumeSaved && saved > 0) audio.currentTime = Math.min(saved, Math.max(audio.duration - 1, 0));
      }
      playToggle.disabled = false;
      if (autoplay) { setStatus("▶ በመጫወት ላይ…"); play(); } else { setStatus("⏸ ሆኗል (Paused)"); }
    }, { once: true });
    syncNavigation();
  }
  playToggle.addEventListener("click", () => audio.paused ? play() : audio.pause());
  if (hero) hero.addEventListener("click", () => audio.paused ? play() : audio.pause());
  if (seek) seek.addEventListener("input", () => { audio.currentTime = Number(seek.value); });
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
      setStatus(repeating ? "🔁 ድግግሞሽ በርቷል (Repeat ON — ይህ ድምጽ ያለማቋረጥ ይጫወታል)" : "▶️ ድግግሞሽ ጠፍቷል (Repeat OFF)");
    });
    syncRepeat();
  }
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
  if (resume) resume.addEventListener("click", play);
  audio.addEventListener("play", syncPlaying);
  audio.addEventListener("pause", syncPlaying);
  audio.addEventListener("timeupdate", () => {
    if (current) current.textContent = formatTime(audio.currentTime);
    if (seek && !seek.disabled) seek.value = String(audio.currentTime);
    if (!audio.paused) localStorage.setItem(positionKey(), String(audio.currentTime));
  });
  audio.addEventListener("ended", () => {
    // Repeat has top priority: loop the CURRENT track/part again and again.
    // (With audio.loop=true the browser normally loops and 'ended' never
    // fires; this is a fallback for that path.)
    if (repeating) { audio.currentTime = 0; play(); return; }
    const tracks = tracksFor(bundleId);
    if (trackIndex < tracks.length - 1) {
      trackIndex += 1;
      audio.src = tracks[trackIndex].src;
      audio.load();
      if (description) description.textContent = tracks[trackIndex].description;
      audio.addEventListener("loadedmetadata", () => play(), { once: true });
      return;
    }
    // Last part of multi-part surah: auto-advance to next surah in nav order
    const navIndex = nearestNavIndex();
    if (navIndex >= 0 && navIndex < NAV_SURAH_NUMBERS.length - 1) {
      loadBundle(String(NAV_SURAH_NUMBERS[navIndex + 1]), true);
      return;
    }
    localStorage.removeItem(positionKey());
    if (repeating) { audio.currentTime = 0; play(); } else { syncPlaying(); setStatus("Playback complete."); }
  });
  audio.addEventListener("error", () => setStatus("This audio file is unavailable."));
  syncPlaying();
  loadBundle(bundleId, false, true);
}
