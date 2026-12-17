// Shared audio catalog: bundle -> track filenames.
// Both the player and the download manager read from here (no circular import).
// Base URL where the audio MP3s are served (your Vercel deployment).
// Override the meta tag <meta name="audio-base-url" content="..."> in index.html,
// or set DEFAULT_AUDIO_BASE_URL here (single place to edit).
export const DEFAULT_AUDIO_BASE_URL = "";

export const AUDIO_BASE_URL = (() => {
  if (typeof document !== "undefined" && document.querySelector) {
    const meta = document.querySelector("meta[name=\"audio-base-url\"]");
    if (meta && meta.content && meta.content.trim()) return meta.content.trim();
  }
  if (typeof window !== "undefined" && window.location) {
    const origin = window.location.origin;
    const isHttp = origin && (origin.startsWith("http://") || origin.startsWith("https://"));
    if (isHttp) return origin;
    // Native WebView (capacitor://localhost, file://): fall back to configured default.
    if (DEFAULT_AUDIO_BASE_URL) return DEFAULT_AUDIO_BASE_URL;
    return origin;
  }
  return DEFAULT_AUDIO_BASE_URL || "http://localhost";
})();

const audioFile = (src, title = src) => ({ src: `assets/audio/${src}`, title, description: "Local recitation" });

export const BUNDLES = {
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

// Flat nav order (descending), covering 46–114.
export const NAV_BUNDLE_IDS = [
  "114-109", "108-103", "102-99", "98-97", "96-95", "94-93", "92-91",
  "90", "89", "88", "87-86",
  "85", "84", "83", "82", "81", "80", "79", "78", "77", "76", "75", "74", "73",
  "72", "71", "70", "69", "68", "67", "66", "65", "64", "63", "62", "61",
  "59", "58", "57", "56", "55", "54", "53", "52", "51", "50", "49", "48", "47", "46"
];

export const NAV_SURAH_NUMBERS = [];
for (const id of NAV_BUNDLE_IDS) {
  if (!BUNDLES[id]) continue;
  const tracks = Array.isArray(BUNDLES[id]) ? BUNDLES[id] : [BUNDLES[id]];
  if (tracks.length > 1) {
    tracks.forEach((_, i) => NAV_SURAH_NUMBERS.push(`${id}-${i + 1}`));
  } else {
    NAV_SURAH_NUMBERS.push(id);
  }
}

export function bundleTracks(bundleId) {
  const bundle = BUNDLES[bundleId];
  if (!bundle) return [];
  return Array.isArray(bundle) ? bundle : [bundle];
}

export function trackFilename(src) {
  // src like "assets/audio/sura 85.mp3" -> "sura 85.mp3"
  return src.split("/").pop();
}

export function surahNumberForBundle(bundleId) {
  const id = String(bundleId);
  const m = id.match(/^(\d+)/);
  return m ? Number(m[1]) : null;
}
