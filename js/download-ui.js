// Download-manager UI. Renders per-surah download controls and talks to the
// offline download manager + audio player.
import {
  initDownloadManager,
  isDownloaded,
  downloadedList,
  downloadBundle,
  downloadAll,
  cancelDownload,
  deleteBundle,
  deleteTrack,
  clearAll,
  AUDIO_BASE_URL,
} from "./download-manager.js";
import { BUNDLES, bundleTracks, trackFilename, NAV_SURAH_NUMBERS } from "./audio-catalog.js";
import { loadBundle } from "./audio-player.js";

const section = document.createElement("section");
section.className = "section-block";
section.id = "download-manager";
section.setAttribute("aria-labelledby", "dm-title");
section.innerHTML = `
  <div class="section-heading">
    <div>
      <p class="eyebrow">OFFLINE AUDIO LIBRARY</p>
      <h2 id="dm-title">የመሣሪያ ድምጹ አንቀጳታ</h2>
      <p id="dm-subtitle" class="library-intro">
        Download surah audio so it plays without internet. Files are stored on this device.
      </p>
    </div>
    <div class="dm-actions" style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.5rem;">
      <button class="button" id="dm-download-all" style="padding:0.5rem 0.8rem;">ሁሉንም ዝርዝሩ</button>
      <button class="button" id="dm-cancel" style="padding:0.5rem 0.8rem;opacity:0.6;">ይሰካከው</button>
      <button class="button" id="dm-clear" style="padding:0.5rem 0.8rem;background:var(--danger);color:var(--white);">ዝርዝሩን አጋራገም</button>
    </div>
    <div id="dm-status" style="margin-top:0.4rem;font-size:0.78rem;color:var(--ink-soft);"></div>
  </div>
  <div class="dm-list" id="dm-list"></div>
`;

const listEl = section.querySelector("#dm-list");
const statusEl = section.querySelector("#dm-status");
const btnAll = section.querySelector("#dm-download-all");
const btnCancel = section.querySelector("#dm-cancel");
const btnClear = section.querySelector("#dm-clear");

let rendered = false;

function filenameLabel(bundleId) {
  const tracks = bundleTracks(bundleId);
  return tracks.map((t) => trackFilename(t.src)).join(", ");
}

function trackFilenameForBundle(bundleId) {
  return bundleTracks(bundleId).map((t) => trackFilename(t.src));
}

async function isBundleDownloaded(bundleId) {
  const tracks = bundleTracks(bundleId);
  if (!tracks.length) return false;
  for (const t of tracks) {
    if (!(await isDownloaded(trackFilename(t.src)))) return false;
  }
  return true;
}

function surahNameForBundle(bundleId) {
  const n = bundleId.match(/^(\d+)/);
  if (!n) return bundleId;
  const num = Number(n[1]);
  const surah = BUNDLES[bundleId] ? null : null;
  return `Surah ${num}`;
}

function cardHtml(bundleId) {
  const tracks = bundleTracks(bundleId);
  const first = tracks[0];
  const filenames = trackFilenameForBundle(bundleId);
  const multi = tracks.length > 1;
  const title = first.title || `Surah ${bundleId}`;
  return `
    <article class="dm-item" data-bundle="${bundleId}">
      <div class="dm-info">
        <div class="dm-title">${escapeHtml(title)}</div>
        <div class="dm-sub">${escapeHtml(filenames.join(", "))}${multi ? ` (${tracks.length} parts)` : ""}</div>
      </div>
      <div class="dm-progress" style="display:none;">
        <div class="dm-bar"><div class="dm-fill" style="width:0%"></div></div>
        <div class="dm-pct" id="dm-pct-${bundleId}">0%</div>
      </div>
      <div class="dm-btns">
        <button class="button dm-action" data-action="download" data-bundle="${bundleId}">${multi ? "ዝርዝሩ" : "ዝርዝሩ"}</button>
        <button class="button dm-action dm-delete" data-action="delete" data-bundle="${bundleId}" style="display:none;background:var(--danger);color:var(--white);">አጋራገም</button>
      </div>
    </article>
  `;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function itemEl(bundleId) {
  return section.querySelector(`.dm-item[data-bundle="${CSS.escape(bundleId)}"]`);
}

async function render() {
  const list = NAV_SURAH_NUMBERS.slice();
  statusEl.textContent = `Audio base: ${AUDIO_BASE_URL}`;
  listEl.innerHTML = list.map(cardHtml).join("");
  btnAll.disabled = false;
  btnCancel.disabled = true;
  btnCancel.textContent = "ይሰካከው";
  await refreshStates();
}

async function refreshStates() {
  const all = await downloadedList();
  const downloadedSet = new Set(all);
  let downloadedCount = 0;
  for (const id of NAV_SURAH_NUMBERS) {
    const el = itemEl(id);
    if (!el) continue;
    const tracks = bundleTracks(id);
    const allDown = tracks.every((t) => downloadedSet.has(trackFilename(t.src)));
    const dlBtn = el.querySelector('[data-action="download"]');
    const delBtn = el.querySelector('[data-action="delete"]');
    const prog = el.querySelector(".dm-progress");
    const pct = el.querySelector(`#dm-pct-${id}`);
    if (allDown) {
      dlBtn.style.display = "none";
      delBtn.style.display = "inline-block";
      prog.style.display = "none";
      if (pct) pct.textContent = "ተጎብኘበራል";
      downloadedCount++;
    } else {
      dlBtn.style.display = "inline-block";
      delBtn.style.display = "none";
      prog.style.display = "none";
      if (pct) pct.textContent = "";
    }
  }
  statusEl.textContent = `${downloadedCount} of ${NAV_SURAH_NUMBERS.length} surah(s) downloaded · ${AUDIO_BASE_URL}`;
}

function bindDownload(bundleId) {
  const el = itemEl(bundleId);
  if (!el) return;
  const dlBtn = el.querySelector('[data-action="download"]');
  const delBtn = el.querySelector('[data-action="delete"]');
  const prog = el.querySelector(".dm-progress");
  const bar = el.querySelector(".dm-fill");
  const pct = el.querySelector(`#dm-pct-${bundleId}`);

  dlBtn.addEventListener("click", async () => {
    dlBtn.disabled = true;
    prog.style.display = "block";
    btnAll.disabled = true;
    btnCancel.disabled = false;
    try {
      const res = await downloadBundle(bundleId, (loaded, total) => {
        const pctN = total ? Math.round((loaded / total) * 100) : 0;
        bar.style.width = `${pctN}%`;
        if (pct) pct.textContent = `${pctN}%`;
      });
      if (res.ok) {
        delBtn.style.display = "inline-block";
        dlBtn.style.display = "none";
        prog.style.display = "none";
        if (pct) pct.textContent = "ተጎብኘበራል";
        await bindAdditionalAudio();
        try { loadBundle(bundleId, false, false); } catch {}
      }
      await refreshStates();
    } catch (e) {
      if (pct) pct.textContent = "ብዛት ተረጋገጠ";
      console.error(e);
    } finally {
      dlBtn.disabled = false;
      btnAll.disabled = false;
      btnCancel.disabled = true;
    }
  });

  delBtn.addEventListener("click", async () => {
    await deleteBundle(bundleId);
    dlBtn.style.display = "inline-block";
    delBtn.style.display = "none";
    prog.style.display = "none";
    if (pct) pct.textContent = "";
    await bindAdditionalAudio();
    await refreshStates();
  });
}

btnAll.addEventListener("click", async () => {
  btnAll.disabled = true;
  btnCancel.disabled = false;
  let done = 0;
  try {
    await downloadAll(
      (bundleId, filename, loaded, total) => {
        const el = itemEl(bundleId);
        if (!el) return;
        const bar = el.querySelector(".dm-fill");
        const pct = el.querySelector(`#dm-pct-${bundleId}`);
        const pctN = total ? Math.round((loaded / total) * 100) : 0;
        if (bar) bar.style.width = `${pctN}%`;
        if (pct) pct.textContent = `${pctN}%`;
      },
      (bundleId, d, total, ok) => {
        done = d;
        statusEl.textContent = `Downloading ${bundleId} (${d}/${total})...`;
      }
    );
    await render();
    await bindAdditionalAudio();
    statusEl.textContent = "ሁሉም ተጎብኘበራል.";
  } catch (e) {
    statusEl.textContent = "ዝርዝሩ ተረጋገጠ: " + e.message;
  } finally {
    btnAll.disabled = false;
    btnCancel.disabled = true;
  }
});

btnCancel.addEventListener("click", () => {
  cancelDownload();
  btnCancel.disabled = true;
  statusEl.textContent = "ዝርዝሩ ተሰክሞአል.";
});

btnClear.addEventListener("click", async () => {
  if (!confirm("ሁሉም ድምጹ ፋይሎችን አጋራገም ይፈልጋሉ? ዘጋብኛ እንደገና ዝርዝሩ ይፈልጋሉ.")) return;
  await clearAll();
  await render();
  statusEl.textContent = "ሁሉችን አጋራገም ነው.";
});

async function bindAdditionalAudio() {
  const els = document.querySelectorAll("audio.additional-audio-player:not([disabled])");
  for (const el of els) {
    const srcEl = el.querySelector("source");
    if (!srcEl) continue;
    const src = srcEl.getAttribute("src") || "";
    const filename = trackFilename(src);
    const down = await isDownloaded(filename);
    if (down) {
      const local = await getLocalUrl(filename);
      if (local) {
        el.src = local;
        el.removeAttribute("aria-disabled");
        if (srcEl) srcEl.setAttribute("src", local);
      }
    } else {
      el.src = "";
      if (srcEl) srcEl.removeAttribute("src");
      el.setAttribute("aria-disabled", "true");
      el.disabled = true;
    }
  }
}

async function init() {
  await initDownloadManager();
  NAV_SURAH_NUMBERS.forEach(bindDownload);
  await bindAdditionalAudio();
  await render();
  document.dispatchEvent(new CustomEvent("ujh-download-manager-ready"));
}

init();

export { render, refreshStates, bindAdditionalAudio };
