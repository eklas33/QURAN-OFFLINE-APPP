import { surahs } from "./surahs.js";
import { initializeAudioPlayer } from "./audio-player.js";

const surahGrid = document.querySelector("#surah-grid");
const searchInput = document.querySelector("#surah-search");
const clearSearchButton = document.querySelector("#clear-search");
const sortSelect = document.querySelector("#sort-order");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const resultsCount = document.querySelector("#results-count");
const noResults = document.querySelector("#no-results");
const popularSurahs = document.querySelector("#popular-surahs");
const rangeAudioList = document.querySelector("#range-audio-list");
const combinedAudioList = document.querySelector("#combined-audio-list");
const navigationLinks = [...document.querySelectorAll(".nav-item[href]")];
const themeButtons = [...document.querySelectorAll("[data-theme-toggle]")];

let activeFilter = "all";

const amharicRevelation = {
  Makki: "መካዊ",
  Madani: "መዲናዊ"
};

function getInitialTheme() {
  const savedTheme = localStorage.getItem("ujh-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#111B17" : "#FAF9F4";
  localStorage.setItem("ujh-theme", theme);
  themeButtons.forEach((button) => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    const nextThemeAmharic = nextTheme === "dark" ? "ጨለማ" : "ብርሃን";
    button.setAttribute("aria-label", `ወደ ${nextThemeAmharic} ገጽታ ቀይር`);
    button.title = `ወደ ${nextThemeAmharic} ገጽታ ቀይር`;
  });
}

setTheme(getInitialTheme());

themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  });
});

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeSurahCard(surah) {
  const card = makeElement("article", "surah-card");
  card.dataset.number = String(surah.number);

  const top = makeElement("div", "surah-card-top");
  top.append(makeElement("span", "surah-number", String(surah.number)));

  const arabicName = makeElement("span", "surah-arabic", surah.nameArabic);
  arabicName.lang = "ar";
  arabicName.dir = "rtl";
  arabicName.setAttribute("aria-label", `የዐረብኛ ስም: ${surah.nameArabic}`);
  top.append(arabicName);

  const nameGroup = makeElement("div", "surah-name-group");
  nameGroup.append(makeElement("h3", "", surah.transliteration));
  nameGroup.append(makeElement("p", "surah-translation", `${surah.ayahCount} አያት`));

  const footer = makeElement("div", "surah-card-footer");
  const meta = makeElement("span", "surah-meta", `${surah.ayahCount} አያት`);
  const revelation = makeElement("span", "revelation-tag", `· ${amharicRevelation[surah.revelation] || surah.revelation}`);
  meta.append(revelation);

  const availability = makeElement(
    "span",
    `audio-availability${surah.audioBundle ? " is-available" : ""}`,
    surah.audioBundle ? "የተዋሐደ ድምጽ" : "የመሣሪያ ድምጽ የለም"
  );
  if (surah.audioBundle) {
    availability.title = "በአንድ የተዋሐደ ቅጂ ውስጥ ተካቷል";
    availability.setAttribute("aria-label", "በአንድ የተዋሐደ ቅጂ ውስጥ ተካቷል");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.classList.add("icon");
    icon.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "assets/icons.svg#offline");
    icon.append(use);
    availability.prepend(icon);
  }
  footer.append(meta, availability);
  if (surah.audioBundle) {
    const playButton = makeElement("button", "bundle-play-button surah-play-button");
    playButton.type = "button";
    playButton.dataset.bundle = String(surah.number);
    playButton.setAttribute("aria-label", `Play Surah ${surah.number}`);
    const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    playIcon.classList.add("icon");
    playIcon.setAttribute("aria-hidden", "true");
    const playUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
    playUse.setAttribute("href", "assets/icons.svg#play");
    playIcon.append(playUse);
    playButton.append(playIcon, "Play");
    footer.append(playButton);
  }
  card.append(top, nameGroup, footer);
  return card;
}

function makeBundleChip(surah) {
  const chip = makeElement("span", "bundle-surah-chip");
  const number = makeElement("span", "", String(surah.number));
  const arabicName = makeElement("span", "surah-arabic", surah.nameArabic);
  arabicName.lang = "ar";
  arabicName.dir = "rtl";
  chip.append(number, arabicName, makeElement("span", "", surah.transliteration));
  return chip;
}

function makeRangeAudioCard(surah) {
  const hasAudio = Boolean(surah.audioBundle) || (surah.number >= 46 && surah.number <= 59);
  const card = makeElement("article", "bundle-card range-audio-card");
  const main = makeElement("div", "bundle-main");
  const art = makeElement("span", "bundle-art");
  art.setAttribute("aria-hidden", "true");
  const artIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  artIcon.classList.add("icon");
  const artUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
  artUse.setAttribute("href", "assets/icons.svg#sound");
  artIcon.append(artUse);
  art.append(artIcon);

  const copy = document.createElement("div");
  copy.append(
    makeElement("p", "bundle-overline", "በመሣሪያው ላይ የተቀመጠ"),
    makeElement("h3", "", `ሱራ ${surah.number}`),
    makeElement("p", "bundle-subtitle", `${surah.nameArabic}  ${surah.transliteration} · ${surah.translation}`)
  );

  const status = makeElement("span", `bundle-status${hasAudio ? "" : " is-unavailable"}`);
  if (hasAudio) {
    const statusIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    statusIcon.classList.add("icon");
    const statusUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
    statusUse.setAttribute("href", "assets/icons.svg#check");
    statusIcon.append(statusUse);
    status.append(statusIcon, "በመሣሪያው ላይ");
  } else {
    status.append("የድምፅ ፋይል የለም");
  }
  main.append(art, copy, status);

  const playButton = makeElement("button", "bundle-play-button range-audio-play");
  playButton.type = "button";
  playButton.dataset.bundle = String(surah.number);
  playButton.disabled = !hasAudio;
  playButton.setAttribute("aria-label", `Play Surah ${surah.number}`);
  const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  playIcon.classList.add("icon");
  const playUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
  playUse.setAttribute("href", "assets/icons.svg#play");
  playIcon.append(playUse);
  playButton.append(playIcon, hasAudio ? "ይህን ቅጂ አጫውት" : "ድምጽ አልተገኘም");

  const chip = makeBundleChip(surah);
  const note = makeElement("p", "bundle-disclaimer", `${surah.ayahCount} አያት · ${amharicRevelation[surah.revelation] || surah.revelation}`);
  card.append(main, playButton);
  if (surah.number >= 46 && surah.number <= 59 && surah.number !== 60) {
    const parts = makeElement("div", "surah-part-controls");
    const partNumbers = surah.number === 46 ? [1, 2, 3] : [1, 2];
    partNumbers.forEach((partNumber) => {
      const partButton = makeElement("button", "bundle-play-button surah-part-button", `Part ${partNumber}`);
      partButton.type = "button";
      partButton.dataset.bundle = `${surah.number}-${partNumber}`;
      partButton.setAttribute("aria-label", `Play Surah ${surah.number}, Part ${partNumber}`);
      parts.append(partButton);
    });
    card.append(parts);
  }
  card.append(chip, note);
  return card;
}

function renderRangeAudioCards() {
  if (!rangeAudioList) return;
  const rangeSurahs = surahs
    .filter((surah) => surah.number >= 46 && surah.number <= 85)
    .sort((first, second) => second.number - first.number);
  rangeAudioList.replaceChildren(...rangeSurahs.map(makeRangeAudioCard));
}

const combinedAudioBundles = [
  ["114-109", "114–109", "ከአን-ናስ እስከ አል-ካፊሩን"],
  ["108-103", "108–103", "ከአል-ካውሰር እስከ አል-ዐስር"],
  ["102-99", "102–99", "ከአት-ተካሱር እስከ አዝ-ዘልዘላህ"],
  ["98-97", "98–97", "ከአል-በዪናህ እስከ አል-ቀድር"],
  ["96-95", "96–95", "ከአል-ዐለቅ እስከ አት-ቲን"],
  ["94-93", "94–93", "ከአሽ-ሸርሕ እስከ አድ-ዱሓ"],
  ["92-91", "92–91", "ከአል-ለይል እስከ አሽ-ሸምስ"],
  ["87-86", "87–86", "ከአል-አዕላ እስከ አጥ-ጣሪቅ"]
];

function makeCombinedAudioCard([bundleId, label, description]) {
  const card = makeElement("article", "bundle-card range-audio-card");
  const main = makeElement("div", "bundle-main");
  const art = makeElement("span", "bundle-art");
  art.setAttribute("aria-hidden", "true");
  const artIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  artIcon.classList.add("icon");
  const artUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
  artUse.setAttribute("href", "assets/icons.svg#sound");
  artIcon.append(artUse);
  art.append(artIcon);
  const copy = document.createElement("div");
  copy.append(
    makeElement("p", "bundle-overline", "የመሣሪያ MP3"),
    makeElement("h3", "", `ሱራ ${label}`),
    makeElement("p", "bundle-subtitle", description)
  );
  const status = makeElement("span", "bundle-status");
  const statusIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  statusIcon.classList.add("icon");
  const statusUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
  statusUse.setAttribute("href", "assets/icons.svg#check");
  statusIcon.append(statusUse);
  status.append(statusIcon, "በመሣሪያው ላይ");
  main.append(art, copy, status);
  const button = makeElement("button", "bundle-play-button range-audio-play");
  button.type = "button";
  button.dataset.bundle = bundleId;
  button.setAttribute("aria-label", `Play Surahs ${label}`);
  const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  playIcon.classList.add("icon");
  const playUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
  playUse.setAttribute("href", "assets/icons.svg#play");
  playIcon.append(playUse);
  button.append(playIcon, "ይህን ቅጂ አጫውት");
  card.append(main, button, makeElement("p", "bundle-disclaimer", "የተዋሐደ የአካባቢ ድምጽ"));
  return card;
}

function renderCombinedAudioCards() {
  if (!combinedAudioList) return;
  combinedAudioList.replaceChildren(...combinedAudioBundles.map(makeCombinedAudioCard));
}

function renderBundleSurahs() {
  const bundleContainers = [
    { element: document.querySelector("#offline-surah-list"), min: 109, max: 114 },
    { element: document.querySelector("#offline-surah-list-108"), min: 103, max: 108 },
    { element: document.querySelector("#offline-surah-list-102"), min: 99, max: 102 },
    { element: document.querySelector("#offline-surah-list-98"), min: 97, max: 98 },
    { element: document.querySelector("#offline-surah-list-96"), min: 95, max: 96 },
    { element: document.querySelector("#offline-surah-list-94"), min: 93, max: 94 },
    { element: document.querySelector("#offline-surah-list-92"), min: 91, max: 92 },
    { element: document.querySelector("#offline-surah-list-90"), min: 90, max: 90 },
    { element: document.querySelector("#offline-surah-list-89"), min: 89, max: 89 },
    { element: document.querySelector("#offline-surah-list-88"), min: 88, max: 88 },
    { element: document.querySelector("#offline-surah-list-87"), min: 86, max: 87 }
  ];

  for (const { element, min, max } of bundleContainers) {
    if (!element) continue;
    const bundledSurahs = surahs
      .filter((surah) => surah.number >= min && surah.number <= max)
      .sort((first, second) => second.number - first.number);
    element.replaceChildren(...bundledSurahs.map(makeBundleChip));
  }
}

function renderPopularSurahs() {
  if (!popularSurahs) return;
  const highlightedNumbers = [1, 18, 36, 55, 67, 112];
  const highlights = highlightedNumbers.map((number) => surahs.find((surah) => surah.number === number));

  popularSurahs.replaceChildren(...highlights.map((surah) => {
    const button = makeElement("button", "popular-card");
    button.type = "button";
    button.dataset.browseSurah = String(surah.number);
    button.setAttribute("aria-label", `ሱራ ${surah.number}፣ ${surah.transliteration} አግኝ`);

    button.append(makeElement("span", "popular-number", String(surah.number)));
    const info = makeElement("span", "popular-info");
    info.append(
      makeElement("strong", "", surah.transliteration),
      makeElement("small", "", `${surah.ayahCount} አያት`)
    );
    button.append(info);
    return button;
  }));
}

function getVisibleSurahs() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const filtered = surahs.filter((surah) => {
    const matchesText = !query || [
      String(surah.number),
      surah.nameArabic,
      surah.transliteration,
      surah.translation
    ].some((value) => value.toLocaleLowerCase().includes(query));
    const matchesFilter = activeFilter === "all"
      || (activeFilter === "offline" ? Boolean(surah.audioBundle) : surah.revelation === activeFilter);
    return matchesText && matchesFilter;
  });

  if (sortSelect.value === "alphabetical") {
    filtered.sort((first, second) => first.transliteration.localeCompare(second.transliteration));
  } else {
    filtered.sort((first, second) => first.number - second.number);
  }
  return filtered;
}

function renderSurahs() {
  if (!surahGrid || !searchInput || !noResults || !resultsCount || !clearSearchButton) return;
  const visibleSurahs = getVisibleSurahs();
  surahGrid.replaceChildren(...visibleSurahs.map(makeSurahCard));
  noResults.hidden = visibleSurahs.length > 0;
  resultsCount.textContent = `${visibleSurahs.length} ከ${surahs.length} ሱራዎች ታይተዋል`;
  clearSearchButton.hidden = searchInput.value.length === 0;
}

if (searchInput) searchInput.addEventListener("input", renderSurahs);
if (sortSelect) sortSelect.addEventListener("change", renderSurahs);

if (clearSearchButton) clearSearchButton.addEventListener("click", () => {
  searchInput.value = "";
  renderSurahs();
  searchInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-selected", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    renderSurahs();
  });
});

document.querySelector("#open-search")?.addEventListener("click", () => {
  window.location.hash = "surahs";
  document.querySelector("#surahs").scrollIntoView({ behavior: "smooth" });
  window.setTimeout(() => searchInput.focus(), 250);
});

popularSurahs?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-browse-surah]");
  if (!button) return;

  activeFilter = "all";
  filterButtons.forEach((filterButton) => {
    const selected = filterButton.dataset.filter === "all";
    filterButton.classList.toggle("is-selected", selected);
    filterButton.setAttribute("aria-pressed", String(selected));
  });
  sortSelect.value = "quran";
  searchInput.value = button.dataset.browseSurah;
  renderSurahs();
  window.location.hash = "surahs";
  document.querySelector("#surahs").scrollIntoView({ behavior: "smooth" });
});

function updateActiveNavigation() {
  const activeHash = ["#surahs", "#player"].includes(window.location.hash) ? window.location.hash : "#home";
  navigationLinks.forEach((link) => {
    const active = link.getAttribute("href") === activeHash;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

window.addEventListener("hashchange", updateActiveNavigation);
renderBundleSurahs();
renderRangeAudioCards();
renderCombinedAudioCards();
renderPopularSurahs();
renderSurahs();
updateActiveNavigation();

initializeAudioPlayer();
