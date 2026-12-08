// ==========================================================================
// RETRO OKUMA UYGULAMASI - JAVASCRIPT ÇEKİRDEK KODU (CÜMLE & KELİME MODU)
// ==========================================================================

// Durum Değişkenleri
const savedMode = localStorage.getItem("reading_app_mode");
let currentMode = ["sentences", "words", "nonsense"].includes(savedMode) ? savedMode : "sentences"; // Varsayılan olarak CÜMLELER açılır
let currentSetIndex = "all";
let activeList = [];
let currentIndex = 0;
let readCount = 0;
let isShuffled = false;
let isSoundEnabled = false; // VARSAYILAN OLARAK SES KAPALI
let autoAdvanceTimer = null;

// DOM Elementleri
const wordDisplay = document.getElementById("wordDisplay");
const wordCard = document.getElementById("wordCard");
const mainStage = document.getElementById("mainStage");
const setSelector = document.getElementById("setSelector");
const wordMetaBadge = document.getElementById("wordMetaBadge");
const wordCounterBadge = document.getElementById("wordCounterBadge");
const praiseToast = document.getElementById("praiseToast");

const btnModeSentences = document.getElementById("btnModeSentences");
const btnModeWords = document.getElementById("btnModeWords");
const btnModeNonsense = document.getElementById("btnModeNonsense");

const btnPrev = document.getElementById("btnPrev");
const btnNext = document.getElementById("btnNext");
const btnRead = document.getElementById("btnRead");
const btnFullscreen = document.getElementById("btnFullscreen");
const btnExitFsBottom = document.getElementById("btnExitFsBottom");
const btnSoundToggle = document.getElementById("btnSoundToggle");
const soundIcon = document.getElementById("soundIcon");
const soundLabel = document.getElementById("soundLabel");
const btnShuffle = document.getElementById("btnShuffle");

// Rastgele Tebrik Cümleleri
const PRAISES = [
  "HARİKA! ⭐",
  "AFERİN! 🎯",
  "SÜPERSİN! 🚀",
  "MÜKEMMEL! 🌟",
  "ÇOK İYİ! 👍",
  "IŞIK HIZINDA! ⚡",
  "DEVAM ET! 🔥",
  "KOCAMAN TEBRİKLER! 🎈"
];

// --------------------------------------------------------------------------
// 8-BIT RETRO SES MOTORU (Sadece Ses Açıksa Çalar)
// --------------------------------------------------------------------------
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playRetroSound(type = 'click') {
  if (!isSoundEnabled) return;

  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  } catch (err) {
    // Ses desteklenmiyorsa sessiz kal
  }
}

function toggleSound() {
  isSoundEnabled = !isSoundEnabled;
  if (isSoundEnabled) {
    soundIcon.textContent = "🔊";
    if (soundLabel) soundLabel.textContent = "Ses Açık";
    btnSoundToggle.classList.add("is-active");
    playRetroSound('click');
  } else {
    soundIcon.textContent = "🔇";
    if (soundLabel) soundLabel.textContent = "Sessiz";
    btnSoundToggle.classList.remove("is-active");
  }
}

// --------------------------------------------------------------------------
// MOD SEÇİMİ (CÜMLE / KELİME / ANLAMSIZ KELİME)
// --------------------------------------------------------------------------
function updateModeButtons() {
  if (btnModeSentences) {
    const isSentences = currentMode === "sentences";
    btnModeSentences.classList.toggle("is-active", isSentences);
    btnModeSentences.setAttribute("aria-selected", isSentences ? "true" : "false");
  }
  if (btnModeWords) {
    const isWords = currentMode === "words";
    btnModeWords.classList.toggle("is-active", isWords);
    btnModeWords.setAttribute("aria-selected", isWords ? "true" : "false");
  }
  if (btnModeNonsense) {
    const isNonsense = currentMode === "nonsense";
    btnModeNonsense.classList.toggle("is-active", isNonsense);
    btnModeNonsense.setAttribute("aria-selected", isNonsense ? "true" : "false");
  }
}

function setMode(mode) {
  if (currentMode === mode) return;
  currentMode = mode;
  try {
    localStorage.setItem("reading_app_mode", mode);
  } catch (e) {}

  updateModeButtons();
  currentSetIndex = "all";
  initSetSelector();
  loadCurrentSet("all");
  playRetroSound('click');
}

// --------------------------------------------------------------------------
// SET LİSTESİ YÖNETİMİ
// --------------------------------------------------------------------------
function initSetSelector() {
  setSelector.innerHTML = "";

  if (currentMode === "sentences") {
    // Cümle Setleri
    const totalCount = typeof ALL_SENTENCES !== "undefined" ? ALL_SENTENCES.length : 200;
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = `📚 TÜM CÜMLELER (${totalCount})`;
    setSelector.appendChild(allOption);

    if (typeof SENTENCE_SETS !== "undefined") {
      SENTENCE_SETS.forEach((set) => {
        const opt = document.createElement("option");
        opt.value = set.id;
        opt.textContent = `${set.icon || '📝'} ${set.title}`;
        setSelector.appendChild(opt);
      });
    }
  } else if (currentMode === "nonsense") {
    // Anlamsız Kelime Setleri
    const totalCount = typeof ALL_NONSENSE_WORDS !== "undefined" ? ALL_NONSENSE_WORDS.length : 0;
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = `🧩 TÜM ANLAMSIZ KELİMELER (${totalCount})`;
    setSelector.appendChild(allOption);

    if (typeof NONSENSE_WORD_SETS !== "undefined") {
      NONSENSE_WORD_SETS.forEach((set) => {
        const opt = document.createElement("option");
        opt.value = set.id;
        opt.textContent = `${set.icon || '🧩'} ${set.title} (${set.words.length})`;
        setSelector.appendChild(opt);
      });
    }
  } else {
    // Kelime Setleri
    const totalCount = typeof ALL_WORDS !== "undefined" ? ALL_WORDS.length : 0;
    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = `📚 TÜM KELİMELER (${totalCount})`;
    setSelector.appendChild(allOption);

    if (typeof WORD_SETS !== "undefined") {
      WORD_SETS.forEach((set) => {
        const opt = document.createElement("option");
        opt.value = set.id;
        opt.textContent = `${set.title} (${set.words.length})`;
        setSelector.appendChild(opt);
      });
    }
  }

  setSelector.value = currentSetIndex;
}

setSelector.addEventListener("change", (e) => {
  currentSetIndex = e.target.value;
  loadCurrentSet(currentSetIndex);
  e.target.blur();
});

function loadCurrentSet(setId) {
  let list = [];

  if (currentMode === "sentences") {
    // Cümleleri Yükle
    if (typeof SENTENCE_SETS !== "undefined") {
      if (setId === "all") {
        SENTENCE_SETS.forEach((set) => {
          set.sentences.forEach((s) => {
            list.push({
              text: s,
              category: `${set.icon || '📝'} ${set.shortTitle || set.title}`,
              isSentence: true
            });
          });
        });
      } else {
        const found = SENTENCE_SETS.find((s) => s.id === setId);
        if (found) {
          found.sentences.forEach((s) => {
            list.push({
              text: s,
              category: `${found.icon || '📝'} ${found.shortTitle || found.title}`,
              isSentence: true
            });
          });
        }
      }
    }
  } else if (currentMode === "nonsense") {
    // Anlamsız Kelimeleri Yükle
    if (typeof NONSENSE_WORD_SETS !== "undefined") {
      if (setId === "all") {
        NONSENSE_WORD_SETS.forEach((set) => {
          set.words.forEach((w) => {
            list.push({
              text: w,
              category: `${set.icon || '🧩'} ${set.shortTitle || set.title}`,
              isSentence: false
            });
          });
        });
      } else {
        const found = NONSENSE_WORD_SETS.find((s) => s.id === setId);
        if (found) {
          found.words.forEach((w) => {
            list.push({
              text: w,
              category: `${found.icon || '🧩'} ${found.shortTitle || found.title}`,
              isSentence: false
            });
          });
        }
      }
    }
  } else {
    // Kelimeleri Yükle
    if (typeof WORD_SETS !== "undefined") {
      if (setId === "all") {
        WORD_SETS.forEach((set) => {
          set.words.forEach((w) => {
            list.push({
              text: w,
              category: set.title.split("(")[0].trim(),
              isSentence: false
            });
          });
        });
      } else {
        const found = WORD_SETS.find((s) => s.id === setId);
        if (found) {
          found.words.forEach((w) => {
            list.push({
              text: w,
              category: found.title.split("(")[0].trim(),
              isSentence: false
            });
          });
        }
      }
    }
  }

  if (isShuffled) {
    list = shuffleArray([...list]);
  }

  activeList = list;
  currentIndex = 0;
  renderCurrentItem();
}

// Geriye dönük uyumluluk
function loadWordSet(setId) {
  loadCurrentSet(setId);
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// --------------------------------------------------------------------------
// EKRANDA GÖSTERİM (FONT ÖLÇEKLENDİRME)
// --------------------------------------------------------------------------
function updateItemFontSize(text, isSentence) {
  wordDisplay.classList.remove(
    "is-sentence",
    "word-len-short", "word-len-medium", "word-len-long", "word-len-xlong",
    "sentence-len-short", "sentence-len-medium", "sentence-len-long"
  );

  if (isSentence) {
    wordDisplay.classList.add("is-sentence");
    const len = text.length;
    if (len <= 28) {
      wordDisplay.classList.add("sentence-len-short");
    } else if (len <= 35) {
      wordDisplay.classList.add("sentence-len-medium");
    } else {
      wordDisplay.classList.add("sentence-len-long");
    }
  } else {
    const len = text.length;
    if (len <= 4) {
      wordDisplay.classList.add("word-len-short");
    } else if (len <= 8) {
      wordDisplay.classList.add("word-len-medium");
    } else if (len <= 13) {
      wordDisplay.classList.add("word-len-long");
    } else {
      wordDisplay.classList.add("word-len-xlong");
    }
  }
}

function renderCurrentItem() {
  if (!activeList || activeList.length === 0) return;

  const currentItem = activeList[currentIndex];

  wordDisplay.classList.remove("word-pop");
  void wordDisplay.offsetWidth; // Reflow tetikle
  wordDisplay.textContent = currentItem.text;
  updateItemFontSize(currentItem.text, currentItem.isSentence);
  wordDisplay.classList.add("word-pop");

  wordMetaBadge.textContent = currentItem.category;
  wordCounterBadge.textContent = `${currentIndex + 1} / ${activeList.length}`;

  // Dokunma ipucunu güncelle
  const touchHintEl = document.querySelector(".touch-hint");
  if (touchHintEl) {
    const noun = currentMode === "sentences"
      ? "cümle"
      : currentMode === "nonsense"
        ? "anlamsız kelime"
        : "kelime";
    touchHintEl.innerHTML = `<span>👆 Dokun</span> veya <span class="key-chip">BOŞLUK</span> sıradaki ${noun}`;
  }
}

// Geriye dönük uyumluluk
function renderCurrentWord() {
  renderCurrentItem();
}

function nextItem(playSound = true) {
  if (!activeList || activeList.length === 0) return;
  if (playSound) playRetroSound('click');
  currentIndex = (currentIndex + 1) % activeList.length;
  renderCurrentItem();
}

function prevItem(playSound = true) {
  if (!activeList || activeList.length === 0) return;
  if (playSound) playRetroSound('click');
  currentIndex = (currentIndex - 1 + activeList.length) % activeList.length;
  renderCurrentItem();
}

// Geriye dönük uyumluluk
function nextWord(playSound = true) {
  nextItem(playSound);
}
function prevWord(playSound = true) {
  prevItem(playSound);
}

// --------------------------------------------------------------------------
// OKUNDU & KONFETİ
// --------------------------------------------------------------------------
function triggerConfetti() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#ffeb3b', '#ff4081', '#00e676', '#00b0ff', '#7c4dff']
    });
  } else {
    runFallbackConfetti();
  }
}

function runFallbackConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = [];
  const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#4caf50', '#ffeb3b', '#ff9800'];

  for (let i = 0; i < 60; i++) {
    pieces.push({
      x: window.innerWidth / 2,
      y: window.innerHeight * 0.8,
      w: Math.random() * 10 + 5,
      h: Math.random() * 7 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 14,
      vy: -(Math.random() * 14 + 6),
      gravity: 0.45,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 8
    });
  }

  let frames = 0;
  function update() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotSpeed;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    frames++;
    if (frames < 70) {
      requestAnimationFrame(update);
    } else {
      canvas.remove();
    }
  }
  update();
}

function markAsRead(e) {
  if (e) {
    e.stopPropagation();
    if (e.currentTarget) e.currentTarget.blur();
  }

  readCount++;
  playRetroSound('success');
  triggerConfetti();

  const randomPraise = PRAISES[Math.floor(Math.random() * PRAISES.length)];
  praiseToast.textContent = randomPraise;
  praiseToast.classList.add("show");

  clearTimeout(autoAdvanceTimer);
  autoAdvanceTimer = setTimeout(() => {
    praiseToast.classList.remove("show");
    nextItem(false);
  }, 600);
}

// --------------------------------------------------------------------------
// TAM EKRAN (FULLSCREEN) YÖNETİMİ
// --------------------------------------------------------------------------
function enterFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  } else if (el.webkitRequestFullscreen) {
    el.webkitRequestFullscreen();
  }
  document.body.classList.add("app-fullscreen");
}

function exitFullscreen() {
  if (document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }
  document.body.classList.remove("app-fullscreen");
}

function toggleFullscreen() {
  if (!document.fullscreenElement && !document.body.classList.contains("app-fullscreen")) {
    enterFullscreen();
  } else {
    exitFullscreen();
  }
}

document.addEventListener("fullscreenchange", () => {
  if (document.fullscreenElement) {
    document.body.classList.add("app-fullscreen");
  } else {
    document.body.classList.remove("app-fullscreen");
  }
});

// --------------------------------------------------------------------------
// DOKUNMATİK JESTLER (SWIPE & DOKUNMA)
// --------------------------------------------------------------------------
let touchStartX = 0;
let touchStartY = 0;

mainStage.addEventListener("touchstart", (e) => {
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
}, { passive: true });

mainStage.addEventListener("touchend", (e) => {
  const touchEndX = e.changedTouches[0].screenX;
  const touchEndY = e.changedTouches[0].screenY;
  const diffX = touchEndX - touchStartX;
  const diffY = touchEndY - touchStartY;

  if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
    if (diffX < 0) {
      nextItem(true);
    } else {
      prevItem(true);
    }
  } else if (Math.abs(diffX) < 15 && Math.abs(diffY) < 15) {
    nextItem(true);
  }
}, { passive: true });

mainStage.addEventListener("click", () => {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  nextItem(true);
});

// --------------------------------------------------------------------------
// BUTON OLAYLARI
// --------------------------------------------------------------------------
if (btnModeSentences) {
  btnModeSentences.addEventListener("click", (e) => {
    e.stopPropagation();
    e.currentTarget.blur();
    setMode("sentences");
  });
}

if (btnModeWords) {
  btnModeWords.addEventListener("click", (e) => {
    e.stopPropagation();
    e.currentTarget.blur();
    setMode("words");
  });
}

if (btnModeNonsense) {
  btnModeNonsense.addEventListener("click", (e) => {
    e.stopPropagation();
    e.currentTarget.blur();
    setMode("nonsense");
  });
}

btnNext.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  nextItem(true);
});

btnPrev.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  prevItem(true);
});

btnRead.addEventListener("click", markAsRead);

btnFullscreen.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  toggleFullscreen();
});

btnExitFsBottom.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  exitFullscreen();
});

btnSoundToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  toggleSound();
});

btnShuffle.addEventListener("click", (e) => {
  e.stopPropagation();
  e.currentTarget.blur();
  isShuffled = !isShuffled;
  btnShuffle.classList.toggle("is-active", isShuffled);
  loadCurrentSet(currentSetIndex);
});

// Klavye Kısayolları
window.addEventListener("keydown", (e) => {
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;

  if (e.code === "Space" || e.code === "ArrowRight") {
    e.preventDefault();
    nextItem(true);
  } else if (e.code === "ArrowLeft") {
    e.preventDefault();
    prevItem(true);
  } else if (e.code === "Enter") {
    e.preventDefault();
    markAsRead();
  } else if (e.key === "f" || e.key === "F") {
    e.preventDefault();
    toggleFullscreen();
  } else if (e.key === "Escape") {
    exitFullscreen();
  }
});

window.addEventListener("resize", () => {
  if (activeList[currentIndex]) {
    updateItemFontSize(activeList[currentIndex].text, activeList[currentIndex].isSentence);
  }
});

// --------------------------------------------------------------------------
// BAŞLANGIÇ
// --------------------------------------------------------------------------
window.addEventListener("DOMContentLoaded", () => {
  updateModeButtons();
  initSetSelector();
  loadCurrentSet("all");
});
