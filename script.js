'use strict';

const COLS_IN_SPRITE = 6;
const REMOVE_COUNTS = [0, 1, 2, 3, 4, 1];
const HAND_SIZE = 5;
const BOARD_SIZE = 12;
const HOLD_DURATION_MS = 700;

// Строго изолированные ключи хранения и кэша (безопасно для нескольких приложений на одном домене GitHub Pages)
const STORAGE_SETTINGS_KEY = 'similo_pwa_v1_settings';
const STORAGE_GAME_KEY = 'similo_pwa_v1_game';
const CACHE_NAME = 'similo-pwa-v5';
const OWNED_CACHE_PREFIXES = ['similo-pwa-', 'SimiloV'];
const EXPECTED_CACHE_COUNT = 36;

const DECKS = [
  { id: 'animals', name: 'Животные', src: 'img/deck/animals.jpg', back: 'img/back/animals.jpg', rows: 5, empty: 0 },
  { id: 'wildanimals', name: 'Дикие животные', src: 'img/deck/wildanimals.jpg', back: 'img/back/wildanimals.jpg', rows: 5, empty: 0 },
  { id: 'fables', name: 'Сказки', src: 'img/deck/fables.jpg', back: 'img/back/fables.jpg', rows: 6, empty: 4 },
  { id: 'history', name: 'История', src: 'img/deck/history.jpg', back: 'img/back/history.jpg', rows: 6, empty: 4 },
  { id: 'myths', name: 'Мифы', src: 'img/deck/myths.jpg', back: 'img/back/myths.jpg', rows: 5, empty: 0 },
  { id: 'spookies', name: 'Страшилки', src: 'img/deck/spookies.jpg', back: 'img/back/spookies.jpg', rows: 5, empty: 0 },
  { id: 'hogwarts', name: 'Гарри Поттер', src: 'img/deck/hogwarts.jpg', back: 'img/back/hogwarts.jpg', rows: 7, empty: 3 },
  { id: 'tvary', name: 'Фантастические твари', src: 'img/deck/tvary.jpg', back: 'img/back/tvary.jpg', rows: 7, empty: 3 },
  { id: 'starWars', name: 'Звёздные войны', src: 'img/deck/starWars.jpg', back: 'img/back/starWars.jpg', rows: 8, empty: 4 },
  { id: 'marveldc', name: 'Marvel & DC', src: 'img/deck/marveldc.jpg', back: 'img/back/marveldc.jpg', rows: 11, empty: 0 },
];

const clickSound = new Audio('sound/click.mp3');
const dropSound = new Audio('sound/drop.mp3');

const ZOOM_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
`;

const state = {
  deckMode: 'single',
  advancedMode: false,
  deckStep: 'table',
  tableDeckIndex: null,
  clueDeckIndex: null,
  tableCards: [],
  secretIndex: 0,
  leaderHand: [],
  clueDrawPile: [],
  playedClues: [],
  round: 1,
  phase: 'mode',
  passTarget: 'leader',
  resumeToLeaderConfirm: false,
  selectedHandIndex: null,
  pendingClueType: null,
  selectedBoardIndices: [],
  isResolving: false,
  result: null,
  lostRound: null,
  showEndBoard: false,
  settings: loadSettings(),
};

const pwa = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  cacheReady: false,
  cachedCount: 0,
  cacheTotal: EXPECTED_CACHE_COUNT,
  wakeLockSentinel: null,
  isReinstalling: false,
};

const holdCtrl = {
  active: false,
  rafId: null,
  startTime: 0,
  pointerId: null,
};

const screens = {
  mode: document.getElementById('screenMode'),
  deck: document.getElementById('screenDeck'),
  pass: document.getElementById('screenPass'),
  leader: document.getElementById('screenLeader'),
  leaderConfirm: document.getElementById('screenLeaderConfirm'),
  guesserClue: document.getElementById('screenGuesserClue'),
  guesserTable: document.getElementById('screenGuesserTable'),
  end: document.getElementById('screenEnd'),
};

const ui = {
  roundStepper: document.getElementById('roundStepper'),
  btnHomeMenu: document.getElementById('btnHomeMenu'),
  btnSettings: document.getElementById('btnSettings'),

  savedGameCard: document.getElementById('savedGameCard'),
  savedGameMeta: document.getElementById('savedGameMeta'),
  btnSavedDiscard: document.getElementById('btnSavedDiscard'),
  btnSavedResume: document.getElementById('btnSavedResume'),

  modeSingle: document.getElementById('modeSingle'),
  modeDouble: document.getElementById('modeDouble'),
  toggleAdvanced: document.getElementById('toggleAdvanced'),
  btnToDeckSelect: document.getElementById('btnToDeckSelect'),

  homeOfflineStatus: document.getElementById('homeOfflineStatus'),
  btnHomeInstall: document.getElementById('btnHomeInstall'),

  deckTitle: document.getElementById('deckTitle'),
  deckGrid: document.getElementById('deckGrid'),
  btnDeckBack: document.getElementById('btnDeckBack'),
  btnRandomDeck: document.getElementById('btnRandomDeck'),

  passKicker: document.getElementById('passKicker'),
  passTitle: document.getElementById('passTitle'),
  passSub: document.getElementById('passSub'),
  btnPassContinue: document.getElementById('btnPassContinue'),
  btnHoldOpen: document.getElementById('btnHoldOpen'),
  holdFill: document.getElementById('holdFill'),

  leaderBoardSection: document.getElementById('leaderBoardSection'),
  leaderHandSection: document.getElementById('leaderHandSection'),
  btnLeaderJump: document.getElementById('btnLeaderJump'),
  leaderTableMeta: document.getElementById('leaderTableMeta'),
  leaderPlayedClues: document.getElementById('leaderPlayedClues'),
  leaderBoardGrid: document.getElementById('leaderBoardGrid'),
  leaderClueMeta: document.getElementById('leaderClueMeta'),
  leaderHandGrid: document.getElementById('leaderHandGrid'),
  directionBar: document.getElementById('directionBar'),
  btnClueKeep: document.getElementById('btnClueKeep'),
  btnClueRemove: document.getElementById('btnClueRemove'),

  leaderConfirmShowcase: document.getElementById('leaderConfirmShowcase'),
  leaderConfirmVerdict: document.getElementById('leaderConfirmVerdict'),
  btnClueCancel: document.getElementById('btnClueCancel'),
  btnClueConfirm: document.getElementById('btnClueConfirm'),

  guesserNewClue: document.getElementById('guesserNewClue'),
  guesserNewVerdict: document.getElementById('guesserNewVerdict'),
  guesserHistoryClues: document.getElementById('guesserHistoryClues'),
  btnToGuesserTable: document.getElementById('btnToGuesserTable'),

  btnBackToClues: document.getElementById('btnBackToClues'),
  guesserTableTitle: document.getElementById('guesserTableTitle'),
  guesserTableMeta: document.getElementById('guesserTableMeta'),
  guesserPlayedClues: document.getElementById('guesserPlayedClues'),
  guesserBoardGrid: document.getElementById('guesserBoardGrid'),
  btnConfirmRemove: document.getElementById('btnConfirmRemove'),

  endTitle: document.getElementById('endTitle'),
  endSub: document.getElementById('endSub'),
  endSecretCard: document.getElementById('endSecretCard'),
  endCluesStrip: document.getElementById('endCluesStrip'),
  endBoardGrid: document.getElementById('endBoardGrid'),
  btnToggleEndBoard: document.getElementById('btnToggleEndBoard'),
  btnEndMenu: document.getElementById('btnEndMenu'),
  btnEndReplay: document.getElementById('btnEndReplay'),

  settingsModal: document.getElementById('settingsModal'),
  btnSettingsClose: document.getElementById('btnSettingsClose'),
  toggleSound: document.getElementById('toggleSound'),
  toggleHaptics: document.getElementById('toggleHaptics'),
  hapticsSub: document.getElementById('hapticsSub'),
  toggleWakeLock: document.getElementById('toggleWakeLock'),
  wakeLockSub: document.getElementById('wakeLockSub'),
  btnOpenRules: document.getElementById('btnOpenRules'),
  settingsOfflineStatus: document.getElementById('settingsOfflineStatus'),
  btnSettingsInstall: document.getElementById('btnSettingsInstall'),
  btnReinstallApp: document.getElementById('btnReinstallApp'),
  reinstallHint: document.getElementById('reinstallHint'),

  rulesModal: document.getElementById('rulesModal'),
  btnRulesClose: document.getElementById('btnRulesClose'),

  iosInstallModal: document.getElementById('iosInstallModal'),
  btnIosInstallClose: document.getElementById('btnIosInstallClose'),
  btnIosInstallOk: document.getElementById('btnIosInstallOk'),

  zoomModal: document.getElementById('zoomModal'),
  zoomCard: document.getElementById('zoomCard'),
  zoomCaption: document.getElementById('zoomCaption'),
  btnZoomClose: document.getElementById('btnZoomClose'),
};

/* --- УТИЛИТЫ НАСТРОЕК, ЗВУКА, ВИБРАЦИИ И WAKE LOCK --- */

function detectStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function detectIOS() {
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOSUA = /iphone|ipad|ipod/.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isIOSUA || isIPadOS;
}

function loadSettings() {
  const defaults = { sound: true, haptics: true, wakeLock: false };
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        sound: parsed.sound !== false,
        haptics: parsed.haptics !== false,
        wakeLock: Boolean(parsed.wakeLock),
      };
    }
    const legacySound = localStorage.getItem('similo_sound');
    if (legacySound === 'off') {
      defaults.sound = false;
    }
  } catch {
    // ignore storage errors
  }
  return defaults;
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(state.settings));
  } catch {
    // ignore storage errors
  }
}

function playSound(audio) {
  if (!state.settings.sound) return;
  try {
    audio.currentTime = 0;
    const promise = audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {});
    }
  } catch {
    // ignore audio playback blocks
  }
}

function triggerHaptic(kind = 'tap') {
  if (!state.settings.haptics || typeof navigator.vibrate !== 'function') return;
  const patterns = {
    tap: 12,
    select: 18,
    holdStart: 14,
    unlock: [24, 30, 36],
    drop: 26,
    win: [35, 50, 45, 50, 75],
    lose: [80, 50, 120],
  };
  try {
    navigator.vibrate(patterns[kind] || 12);
  } catch {
    // ignore vibration errors
  }
}

async function syncWakeLock() {
  if (!('wakeLock' in navigator)) return;

  if (!state.settings.wakeLock || document.visibilityState !== 'visible') {
    if (pwa.wakeLockSentinel) {
      try {
        await pwa.wakeLockSentinel.release();
      } catch {
        // ignore release errors
      }
      pwa.wakeLockSentinel = null;
    }
    return;
  }

  if (pwa.wakeLockSentinel) return;

  try {
    const sentinel = await navigator.wakeLock.request('screen');
    pwa.wakeLockSentinel = sentinel;
    sentinel.addEventListener('release', () => {
      if (pwa.wakeLockSentinel === sentinel) {
        pwa.wakeLockSentinel = null;
      }
    });
  } catch {
    // Browser may temporarily reject wake lock (e.g. battery saver)
  }
}

function syncSettingsUI() {
  ui.toggleSound.checked = state.settings.sound;
  ui.toggleHaptics.checked = state.settings.haptics;
  ui.toggleWakeLock.checked = state.settings.wakeLock;

  if (typeof navigator.vibrate !== 'function') {
    ui.hapticsSub.textContent = 'Не поддерживается этим браузером';
  } else {
    ui.hapticsSub.textContent = 'Вибрация при нажатиях';
  }

  if (!('wakeLock' in navigator)) {
    ui.toggleWakeLock.disabled = true;
    ui.wakeLockSub.textContent = 'Не поддерживается этим браузером';
  } else {
    ui.toggleWakeLock.disabled = false;
    ui.wakeLockSub.textContent = 'Экран остаётся активным во время игры';
  }
}

/* --- СОХРАНЕНИЕ И ВОССТАНОВЛЕНИЕ ПАРТИИ (ТОЛЬКО КЛЮЧ SIMILO) --- */

function isGamePhase(phase) {
  return ['pass', 'leader', 'leaderConfirm', 'guesserClue', 'guesserTable', 'end'].includes(phase);
}

function saveGameState() {
  if (!state.tableCards.length || !isGamePhase(state.phase)) return;
  try {
    const snapshot = {
      version: 1,
      deckMode: state.deckMode,
      advancedMode: state.advancedMode,
      tableDeckIndex: state.tableDeckIndex,
      clueDeckIndex: state.clueDeckIndex,
      tableCards: state.tableCards,
      secretIndex: state.secretIndex,
      leaderHand: state.leaderHand,
      clueDrawPile: state.clueDrawPile,
      playedClues: state.playedClues,
      round: state.round,
      phase: state.phase,
      passTarget: state.passTarget,
      selectedHandIndex: state.selectedHandIndex,
      pendingClueType: state.pendingClueType,
      selectedBoardIndices: state.selectedBoardIndices,
      result: state.result,
      lostRound: state.lostRound,
      savedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_GAME_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(STORAGE_GAME_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (
      !data ||
      data.version !== 1 ||
      !Array.isArray(data.tableCards) ||
      data.tableCards.length !== BOARD_SIZE ||
      typeof data.tableDeckIndex !== 'number' ||
      !DECKS[data.tableDeckIndex] ||
      typeof data.clueDeckIndex !== 'number' ||
      !DECKS[data.clueDeckIndex] ||
      typeof data.secretIndex !== 'number' ||
      data.secretIndex < 0 ||
      data.secretIndex >= BOARD_SIZE ||
      typeof data.round !== 'number' ||
      data.round < 1 ||
      data.round > 5 ||
      !isGamePhase(data.phase)
    ) {
      clearSavedGame();
      return null;
    }
    return data;
  } catch {
    clearSavedGame();
    return null;
  }
}

function clearSavedGame() {
  try {
    localStorage.removeItem(STORAGE_GAME_KEY);
  } catch {
    // ignore
  }
}

function renderSavedGameCard() {
  const saved = loadSavedGame();
  if (!saved) {
    ui.savedGameCard.classList.add('hidden');
    return;
  }

  const deckA = DECKS[saved.tableDeckIndex].name;
  const deckB = DECKS[saved.clueDeckIndex].name;
  const deckLabel = saved.tableDeckIndex === saved.clueDeckIndex ? deckA : `${deckA} + ${deckB}`;
  const remaining = saved.tableCards.filter((c) => c.eliminatedRound === null).length;

  let statusPart = `Раунд ${saved.round}/5 · Осталось ${remaining}`;
  if (saved.phase === 'end') {
    statusPart = saved.result === 'win' ? 'Партия завершена · Победа' : 'Партия завершена · Поражение';
  }

  ui.savedGameMeta.textContent = `${deckLabel} · ${statusPart}`;
  ui.savedGameCard.classList.remove('hidden');
}

function restoreSavedGame(saved) {
  state.deckMode = saved.deckMode === 'double' ? 'double' : 'single';
  state.advancedMode = Boolean(saved.advancedMode);
  state.tableDeckIndex = saved.tableDeckIndex;
  state.clueDeckIndex = saved.clueDeckIndex;
  state.tableCards = saved.tableCards;
  state.secretIndex = saved.secretIndex;
  state.leaderHand = Array.isArray(saved.leaderHand) ? saved.leaderHand : [];
  state.clueDrawPile = Array.isArray(saved.clueDrawPile) ? saved.clueDrawPile : [];
  state.playedClues = Array.isArray(saved.playedClues) ? saved.playedClues : [];
  state.round = saved.round;
  state.passTarget = saved.passTarget === 'guesser' ? 'guesser' : 'leader';
  state.selectedHandIndex = typeof saved.selectedHandIndex === 'number' ? saved.selectedHandIndex : null;
  state.pendingClueType = saved.pendingClueType === 'keep' || saved.pendingClueType === 'remove' ? saved.pendingClueType : null;
  state.selectedBoardIndices = Array.isArray(saved.selectedBoardIndices) ? saved.selectedBoardIndices : [];
  state.isResolving = false;
  state.result = saved.result || null;
  state.lostRound = saved.lostRound || null;
  state.showEndBoard = false;
  state.resumeToLeaderConfirm = false;

  // Синхронизируем переключатели режима на главном экране
  ui.modeSingle.classList.toggle('is-active', state.deckMode === 'single');
  ui.modeDouble.classList.toggle('is-active', state.deckMode === 'double');
  ui.toggleAdvanced.checked = state.advancedMode;

  // Защита от подглядывания: любой этап ведущего при восстановлении прикрываем шторкой с удержанием
  if (saved.phase === 'leader' || saved.phase === 'leaderConfirm' || (saved.phase === 'pass' && saved.passTarget === 'leader')) {
    state.resumeToLeaderConfirm =
      saved.phase === 'leaderConfirm' &&
      state.selectedHandIndex !== null &&
      Boolean(state.pendingClueType);
    openPassScreen('leader', { restored: true });
    return;
  }

  if (saved.phase === 'pass' && saved.passTarget === 'guesser') {
    openPassScreen('guesser');
    return;
  }

  if (saved.phase === 'guesserClue' && state.playedClues.length > 0) {
    openGuesserClue();
    return;
  }

  if (saved.phase === 'guesserTable' && state.playedClues.length > 0) {
    openGuesserTable();
    return;
  }

  if (saved.phase === 'end' && state.result) {
    openEndScreen();
    return;
  }

  openPassScreen('leader', { restored: true });
}

/* --- PWA: ОФЛАЙН-СТАТУС, УСТАНОВКА И БЕЗОПАСНАЯ ПЕРЕУСТАНОВКА --- */

function updatePwaUI() {
  const online = navigator.onLine;
  let shortText = '';
  let detailText = '';
  let isReadyClass = false;

  if (!online && pwa.cacheReady) {
    shortText = 'Работает офлайн';
    detailText = `Офлайн-режим активен (${pwa.cachedCount}/${pwa.cacheTotal})`;
    isReadyClass = true;
  } else if (!online && !pwa.cacheReady) {
    shortText = 'Нет сети';
    detailText = `Нет сети · кэш ${pwa.cachedCount}/${pwa.cacheTotal}`;
  } else if (pwa.cacheReady) {
    shortText = pwa.isInstalled ? 'Установлено · готово к офлайну' : 'Готово к офлайну';
    detailText = pwa.isInstalled
      ? `Установлено · офлайн-кэш готов (${pwa.cachedCount}/${pwa.cacheTotal})`
      : `Офлайн-кэш готов (${pwa.cachedCount}/${pwa.cacheTotal})`;
    isReadyClass = true;
  } else if ('serviceWorker' in navigator) {
    shortText = pwa.cachedCount > 0 ? `Подготовка офлайна (${pwa.cachedCount}/${pwa.cacheTotal})…` : 'Подготовка офлайна…';
    detailText = shortText;
  } else {
    shortText = 'Офлайн не поддерживается';
    detailText = shortText;
  }

  ui.homeOfflineStatus.textContent = shortText;
  ui.homeOfflineStatus.classList.toggle('is-ready', isReadyClass);

  ui.settingsOfflineStatus.textContent = detailText;
  ui.settingsOfflineStatus.classList.toggle('is-ready', isReadyClass);

  const canShowInstall = !pwa.isInstalled && (Boolean(pwa.deferredPrompt) || pwa.isIOS);
  ui.btnHomeInstall.classList.toggle('hidden', !canShowInstall);
  ui.btnSettingsInstall.classList.toggle('hidden', !canShowInstall);
}

async function checkOfflineCacheDirectly() {
  if (!('caches' in window)) {
    updatePwaUI();
    return;
  }
  try {
    const cache = await caches.open(CACHE_NAME);
    const keys = await cache.keys();
    pwa.cachedCount = Math.min(keys.length, EXPECTED_CACHE_COUNT);
    pwa.cacheTotal = EXPECTED_CACHE_COUNT;
    pwa.cacheReady = keys.length >= EXPECTED_CACHE_COUNT;
  } catch {
    // ignore cache access errors
  }
  updatePwaUI();
}

async function registerScopedServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    updatePwaUI();
    return;
  }

  try {
    const reg = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
    const worker = reg.active || reg.waiting || reg.installing;
    if (worker) {
      worker.postMessage({ type: 'SIMILO_CHECK_CACHE' });
    }
    navigator.serviceWorker.ready.then((readyReg) => {
      if (readyReg.active) {
        readyReg.active.postMessage({ type: 'SIMILO_CHECK_CACHE' });
      }
      checkOfflineCacheDirectly();
    });
  } catch {
    // SW registration failed (e.g. insecure non-localhost HTTP)
  }

  await checkOfflineCacheDirectly();
}

async function handleInstallClick() {
  playSound(clickSound);
  triggerHaptic('tap');

  if (pwa.deferredPrompt) {
    try {
      await pwa.deferredPrompt.prompt();
      const { outcome } = await pwa.deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        pwa.isInstalled = true;
        pwa.deferredPrompt = null;
        updatePwaUI();
      }
    } catch {
      // ignore prompt errors
    }
    return;
  }

  if (pwa.isIOS) {
    ui.settingsModal.classList.add('hidden');
    ui.iosInstallModal.classList.remove('hidden');
  }
}

async function handleReinstallApp() {
  if (pwa.isReinstalling) return;
  playSound(clickSound);
  triggerHaptic('tap');

  if (!navigator.onLine) {
    ui.reinstallHint.textContent = 'Нет подключения к сети. Подключите интернет, чтобы обновить офлайн-файлы.';
    return;
  }

  pwa.isReinstalling = true;
  ui.btnReinstallApp.disabled = true;
  ui.btnReinstallApp.textContent = 'Обновление…';
  ui.reinstallHint.textContent = 'Сохраняем партию и обновляем файлы Similo…';

  // Гарантированно сохраняем текущую партию и настройки перед обновлением
  saveSettings();
  saveGameState();

  try {
    // 1. Снимаем ТОЛЬКО Service Worker текущей папки (не трогаем другие приложения на GitHub Pages)
    if ('serviceWorker' in navigator) {
      const ownScope = new URL('./', window.location.href).href;
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (reg && reg.scope === ownScope) {
        await reg.unregister();
      }
    }

    // 2. Удаляем ТОЛЬКО кэши Similo (по строгим префиксам)
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => OWNED_CACHE_PREFIXES.some((prefix) => name.startsWith(prefix)))
          .map((name) => caches.delete(name))
      );
    }

    // 3. Перезагружаем страницу, чтобы она загрузила свежие файлы и заново зарегистрировала SW
    await pause(200);
    window.location.reload();
  } catch {
    pwa.isReinstalling = false;
    ui.btnReinstallApp.disabled = false;
    ui.btnReinstallApp.textContent = 'Переустановить приложение';
    ui.reinstallHint.textContent = 'Не удалось обновить кэш. Попробуйте ещё раз при стабильной сети.';
  }
}

/* --- ИГРОВЫЕ ХЕЛПЕРЫ --- */

function pluralCards(n) {
  if (n === 1) return '1 карту';
  if (n >= 2 && n <= 4) return `${n} карты`;
  return `${n} карт`;
}

function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shuffle(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeckCards(deckIndex) {
  const deck = DECKS[deckIndex];
  const cards = [];
  for (let row = 0; row < deck.rows; row++) {
    for (let col = 0; col < COLS_IN_SPRITE; col++) {
      cards.push({
        deckId: deck.id,
        src: deck.src,
        col,
        row,
        cols: COLS_IN_SPRITE,
        rows: deck.rows,
        eliminatedRound: null,
      });
    }
  }
  if (deck.empty > 0) {
    cards.splice(cards.length - deck.empty, deck.empty);
  }
  return cards;
}

function applyCardSprite(el, card) {
  const posX = (card.col / (card.cols - 1)) * 100;
  const posY = (card.row / (card.rows - 1)) * 100;
  el.classList.add('card-sprite');
  el.style.backgroundImage = `url('${card.src}')`;
  el.style.backgroundPosition = `${posX}% ${posY}%`;
  el.style.backgroundSize = `${card.cols * 100}% ${card.rows * 100}%`;
}

function createZoomTrigger(card, caption) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'zoom-trigger';
  btn.setAttribute('aria-label', 'Увеличить карту');
  btn.innerHTML = ZOOM_SVG;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openZoom(card, caption);
  });
  return btn;
}

function openZoom(card, caption = '') {
  playSound(clickSound);
  triggerHaptic('tap');
  applyCardSprite(ui.zoomCard, card);
  if (caption) {
    ui.zoomCaption.textContent = caption;
    ui.zoomCaption.classList.remove('hidden');
  } else {
    ui.zoomCaption.classList.add('hidden');
  }
  ui.zoomModal.classList.remove('hidden');
}

function closeZoom() {
  ui.zoomModal.classList.add('hidden');
}

function showScreen(name, { persist = true } = {}) {
  cancelHold();

  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== name);
  });

  state.phase = name;
  const inGame = !['mode', 'deck'].includes(name);
  ui.roundStepper.classList.toggle('hidden', !inGame);
  ui.btnHomeMenu.classList.toggle('hidden', !inGame);

  if (name === 'mode') {
    renderSavedGameCard();
  }

  updateRoundStepper(name === 'end');
  updateLeaderJumpButton();
  window.scrollTo({ top: 0, behavior: 'instant' });

  if (persist && isGamePhase(name)) {
    saveGameState();
  }
}

function updateRoundStepper(isEnd) {
  const dots = ui.roundStepper.querySelectorAll('.step-dot');
  dots.forEach((dot) => {
    const r = Number(dot.dataset.round);
    dot.classList.remove('is-current', 'is-done');
    if (isEnd) {
      if (state.result === 'win' || (state.lostRound && r < state.lostRound)) {
        dot.classList.add('is-done');
      } else if (state.lostRound === r) {
        dot.classList.add('is-current');
      }
      return;
    }
    if (r < state.round) {
      dot.classList.add('is-done');
    } else if (r === state.round) {
      dot.classList.add('is-current');
    }
  });
}

function renderDeckGrid() {
  ui.deckGrid.innerHTML = '';
  DECKS.forEach((deck, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'deck-item';

    const cover = document.createElement('div');
    cover.className = 'deck-cover';
    cover.style.backgroundImage = `url('${deck.back}')`;

    const name = document.createElement('span');
    name.className = 'deck-name';
    name.textContent = deck.name;

    btn.appendChild(cover);
    btn.appendChild(name);
    btn.addEventListener('click', () => handleDeckSelect(index));
    ui.deckGrid.appendChild(btn);
  });
}

function updateDeckScreenTitle() {
  if (state.deckMode === 'single') {
    ui.deckTitle.textContent = 'Выберите колоду';
  } else if (state.deckStep === 'table') {
    ui.deckTitle.textContent = 'Колода на стол (1/2)';
  } else {
    ui.deckTitle.textContent = 'Колода подсказок (2/2)';
  }
}

function handleDeckSelect(index) {
  playSound(clickSound);
  triggerHaptic('select');
  if (state.deckMode === 'single') {
    state.tableDeckIndex = index;
    state.clueDeckIndex = index;
    startNewGame();
    return;
  }

  if (state.deckStep === 'table') {
    state.tableDeckIndex = index;
    state.deckStep = 'clues';
    updateDeckScreenTitle();
  } else {
    state.clueDeckIndex = index;
    startNewGame();
  }
}

function startNewGame() {
  const sameDeck = state.tableDeckIndex === state.clueDeckIndex;

  if (sameDeck) {
    const shuffled = shuffle(buildDeckCards(state.tableDeckIndex));
    state.tableCards = shuffled.slice(0, BOARD_SIZE);
    state.leaderHand = shuffled.slice(BOARD_SIZE, BOARD_SIZE + HAND_SIZE);
    state.clueDrawPile = shuffled.slice(BOARD_SIZE + HAND_SIZE);
  } else {
    const shuffledTable = shuffle(buildDeckCards(state.tableDeckIndex));
    const shuffledClues = shuffle(buildDeckCards(state.clueDeckIndex));
    state.tableCards = shuffledTable.slice(0, BOARD_SIZE);
    state.leaderHand = shuffledClues.slice(0, HAND_SIZE);
    state.clueDrawPile = shuffledClues.slice(HAND_SIZE);
  }

  state.secretIndex = Math.floor(Math.random() * BOARD_SIZE);
  state.playedClues = [];
  state.round = 1;
  state.selectedHandIndex = null;
  state.pendingClueType = null;
  state.selectedBoardIndices = [];
  state.isResolving = false;
  state.result = null;
  state.lostRound = null;
  state.showEndBoard = false;
  state.resumeToLeaderConfirm = false;

  openPassScreen('leader');
}

/* --- ШТОРКА ПЕРЕДАЧИ ХОДА И КНОПКА УДЕРЖАНИЯ --- */

function openPassScreen(target, { restored = false } = {}) {
  state.passTarget = target;
  const toRemove = REMOVE_COUNTS[state.round];
  ui.passKicker.textContent = `Раунд ${state.round} из 5`;

  if (target === 'leader') {
    ui.passTitle.textContent = 'Ход ведущего';
    if (restored) {
      ui.passSub.textContent = 'Партия восстановлена · удерживайте кнопку, чтобы открыть экран ведущего';
    } else {
      ui.passSub.textContent =
        state.round === 1
          ? 'Посмотрите загаданную карту и выберите подсказку'
          : `Угадывающие уберут ${pluralCards(toRemove)}`;
    }
    ui.btnPassContinue.classList.add('hidden');
    ui.btnHoldOpen.classList.remove('hidden');
  } else {
    ui.passTitle.textContent = 'Ход угадывающих';
    ui.passSub.textContent = `Изучите подсказку и уберите ${pluralCards(toRemove)}`;
    ui.btnHoldOpen.classList.add('hidden');
    ui.btnPassContinue.classList.remove('hidden');
  }

  showScreen('pass');
}

function startHold(pointerId = null) {
  if (holdCtrl.active) return;
  holdCtrl.active = true;
  holdCtrl.pointerId = pointerId;
  holdCtrl.startTime = performance.now();
  ui.btnHoldOpen.classList.add('is-holding');
  triggerHaptic('holdStart');

  const tick = (now) => {
    if (!holdCtrl.active) return;
    const progress = Math.min(1, (now - holdCtrl.startTime) / HOLD_DURATION_MS);
    ui.holdFill.style.transform = `scaleX(${progress})`;

    if (progress >= 1) {
      completeHold();
      return;
    }
    holdCtrl.rafId = requestAnimationFrame(tick);
  };

  holdCtrl.rafId = requestAnimationFrame(tick);
}

function cancelHold() {
  if (holdCtrl.rafId) {
    cancelAnimationFrame(holdCtrl.rafId);
    holdCtrl.rafId = null;
  }
  holdCtrl.active = false;
  holdCtrl.pointerId = null;
  ui.btnHoldOpen.classList.remove('is-holding');
  ui.holdFill.style.transform = 'scaleX(0)';
}

function completeHold() {
  cancelHold();
  playSound(clickSound);
  triggerHaptic('unlock');

  if (state.resumeToLeaderConfirm && state.selectedHandIndex !== null && state.pendingClueType) {
    state.resumeToLeaderConfirm = false;
    openLeaderConfirm(state.pendingClueType);
  } else {
    state.resumeToLeaderConfirm = false;
    openLeaderScreen();
  }
}

/* --- КАРТЫ И ПОЛЕ --- */

function createClueElement(clue, large = false) {
  const frame = document.createElement('div');
  frame.className = `clue-frame ${clue.type === 'keep' ? 'is-keep' : 'is-remove'}${large ? ' clue-frame-lg' : ''}`;

  const face = document.createElement('div');
  face.className = 'clue-face';
  applyCardSprite(face, clue.card);

  frame.appendChild(face);
  return frame;
}

function renderCluesStrip(container, clues) {
  container.innerHTML = '';
  if (!clues.length) {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  clues.forEach((clue) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'clue-thumb-item';

    const frame = createClueElement(clue, false);
    const label = document.createElement('span');
    label.className = `clue-label ${clue.type === 'keep' ? 'is-keep' : 'is-remove'}`;
    label.textContent = `Р${clue.round} ${clue.type === 'keep' ? '↑' : '→'}`;

    item.appendChild(frame);
    item.appendChild(label);
    const caption = `Раунд ${clue.round} · ${clue.type === 'keep' ? 'Подходит' : 'Не подходит'}`;
    item.addEventListener('click', () => openZoom(clue.card, caption));
    container.appendChild(item);
  });
}

function getRemainingCount() {
  return state.tableCards.filter((c) => c.eliminatedRound === null).length;
}

function renderBoard(container, { revealSecret, interactive }) {
  container.innerHTML = '';

  state.tableCards.forEach((card, index) => {
    const el = document.createElement('div');
    el.className = 'board-card';
    applyCardSprite(el, card);

    const isEliminated = card.eliminatedRound !== null;
    const isSecret = index === state.secretIndex;
    const isSelected = interactive && state.selectedBoardIndices.includes(index);

    if (isEliminated) {
      el.classList.add('is-eliminated');
      const mark = document.createElement('span');
      mark.className = 'card-mark card-mark-eliminated';
      mark.textContent = `✕ Р${card.eliminatedRound}`;
      el.appendChild(mark);
    } else if (revealSecret && isSecret) {
      el.classList.add('is-secret');
      const mark = document.createElement('span');
      mark.className = 'card-mark card-mark-secret';
      mark.textContent = '★';
      el.appendChild(mark);
    } else if (isSelected) {
      el.classList.add('is-selected');
      const mark = document.createElement('span');
      mark.className = 'card-mark card-mark-selected';
      mark.textContent = '✕';
      el.appendChild(mark);
    }

    const zoomCaption = revealSecret && isSecret
      ? 'Загаданная карта'
      : isEliminated
        ? `Выбыла в раунде ${card.eliminatedRound}`
        : '';

    el.appendChild(createZoomTrigger(card, zoomCaption));

    if (interactive && !isEliminated) {
      el.addEventListener('click', () => toggleBoardSelection(index));
    } else {
      el.addEventListener('click', () => openZoom(card, zoomCaption));
    }

    container.appendChild(el);
  });
}

/* --- ЭТАП ВЕДУЩЕГО (ПОЛЕ + РУКА НА ОДНОМ ЭКРАНЕ) --- */

function scrollToEl(el) {
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateLeaderJumpButton() {
  if (screens.leader.classList.contains('hidden')) {
    ui.btnLeaderJump.classList.add('hidden');
    return;
  }

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  if (maxScroll <= 40) {
    ui.btnLeaderJump.classList.add('hidden');
    return;
  }

  ui.btnLeaderJump.classList.remove('hidden');
  const closerToTop = window.scrollY < maxScroll / 2;
  ui.btnLeaderJump.dataset.dir = closerToTop ? 'down' : 'up';
  ui.btnLeaderJump.textContent = closerToTop ? 'К руке ↓' : 'К полю ↑';
}

function openLeaderScreen({ scrollToHand = false } = {}) {
  ui.leaderTableMeta.textContent = `Осталось ${getRemainingCount()} из ${BOARD_SIZE}`;
  ui.leaderClueMeta.textContent = state.advancedMode ? 'Только «Не подходит»' : '';

  ui.btnClueKeep.classList.toggle('hidden', state.advancedMode);
  ui.directionBar.classList.toggle('is-single', state.advancedMode);

  renderBoard(ui.leaderBoardGrid, { revealSecret: true, interactive: false });
  renderCluesStrip(ui.leaderPlayedClues, state.playedClues);
  renderLeaderHand();
  updateClueDirectionButtons();
  showScreen('leader');

  requestAnimationFrame(() => {
    if (scrollToHand) {
      scrollToEl(ui.leaderHandSection);
    }
    updateLeaderJumpButton();
  });
}

function renderLeaderHand() {
  ui.leaderHandGrid.innerHTML = '';

  state.leaderHand.forEach((card, index) => {
    const el = document.createElement('div');
    el.className = 'hand-card';
    applyCardSprite(el, card);

    if (state.selectedHandIndex === index) {
      el.classList.add('is-selected');
    }

    el.appendChild(createZoomTrigger(card, 'Карта из руки'));
    el.addEventListener('click', () => {
      playSound(clickSound);
      triggerHaptic('select');
      const selecting = state.selectedHandIndex !== index;
      state.selectedHandIndex = selecting ? index : null;
      renderLeaderHand();
      updateClueDirectionButtons();
      saveGameState();
      if (selecting && window.innerWidth <= 860) {
        ui.directionBar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    ui.leaderHandGrid.appendChild(el);
  });
}

function updateClueDirectionButtons() {
  const hasSelection = state.selectedHandIndex !== null;
  ui.btnClueKeep.disabled = !hasSelection;
  ui.btnClueRemove.disabled = !hasSelection;
}

function openLeaderConfirm(type) {
  if (state.selectedHandIndex === null) return;
  playSound(dropSound);
  triggerHaptic('drop');
  state.pendingClueType = type;

  const clue = {
    card: state.leaderHand[state.selectedHandIndex],
    type,
    round: state.round,
  };

  ui.leaderConfirmShowcase.innerHTML = '';
  const frame = createClueElement(clue, true);
  frame.addEventListener('click', () =>
    openZoom(clue.card, type === 'keep' ? 'Подходит' : 'Не подходит')
  );
  ui.leaderConfirmShowcase.appendChild(frame);

  ui.leaderConfirmVerdict.className = `clue-verdict ${type === 'keep' ? 'is-keep' : 'is-remove'}`;
  ui.leaderConfirmVerdict.textContent =
    type === 'keep' ? '↑ Подходит' : '→ Не подходит';

  showScreen('leaderConfirm');
}

function confirmLeaderClue() {
  if (state.selectedHandIndex === null || !state.pendingClueType) return;
  playSound(clickSound);
  triggerHaptic('select');

  const playedCard = state.leaderHand.splice(state.selectedHandIndex, 1)[0];
  state.playedClues.push({
    card: playedCard,
    type: state.pendingClueType,
    round: state.round,
  });

  if (state.clueDrawPile.length > 0) {
    state.leaderHand.push(state.clueDrawPile.shift());
  }

  state.selectedHandIndex = null;
  state.pendingClueType = null;
  state.selectedBoardIndices = [];

  openPassScreen('guesser');
}

/* --- ЭТАПЫ УГАДЫВАЮЩИХ --- */

function openGuesserClue() {
  const latest = state.playedClues[state.playedClues.length - 1];
  const previous = state.playedClues.slice(0, -1);

  ui.guesserNewClue.innerHTML = '';
  const frame = createClueElement(latest, true);
  frame.addEventListener('click', () =>
    openZoom(latest.card, `Раунд ${latest.round} · ${latest.type === 'keep' ? 'Подходит' : 'Не подходит'}`)
  );
  ui.guesserNewClue.appendChild(frame);

  ui.guesserNewVerdict.className = `clue-verdict ${latest.type === 'keep' ? 'is-keep' : 'is-remove'}`;
  ui.guesserNewVerdict.textContent =
    latest.type === 'keep' ? '↑ Подходит' : '→ Не подходит';

  renderCluesStrip(ui.guesserHistoryClues, previous);
  showScreen('guesserClue');
}

function openGuesserTable() {
  const needed = REMOVE_COUNTS[state.round];
  ui.guesserTableTitle.textContent = `Уберите ${pluralCards(needed)}`;
  ui.guesserTableMeta.textContent = `Осталось ${getRemainingCount()}`;

  renderCluesStrip(ui.guesserPlayedClues, state.playedClues);
  renderBoard(ui.guesserBoardGrid, { revealSecret: false, interactive: true });
  updateRemoveButton();
  showScreen('guesserTable');
}

function toggleBoardSelection(index) {
  if (state.isResolving) return;
  const needed = REMOVE_COUNTS[state.round];
  const pos = state.selectedBoardIndices.indexOf(index);

  if (pos >= 0) {
    playSound(clickSound);
    triggerHaptic('tap');
    state.selectedBoardIndices.splice(pos, 1);
  } else if (state.selectedBoardIndices.length < needed) {
    playSound(clickSound);
    triggerHaptic('select');
    state.selectedBoardIndices.push(index);
  } else {
    return;
  }

  renderBoard(ui.guesserBoardGrid, { revealSecret: false, interactive: true });
  updateRemoveButton();
  saveGameState();
}

function updateRemoveButton() {
  const needed = REMOVE_COUNTS[state.round];
  const count = state.selectedBoardIndices.length;
  const ready = count === needed && !state.isResolving;

  ui.btnConfirmRemove.disabled = !ready;
  ui.btnConfirmRemove.textContent = ready
    ? `Убрать (${count}/${needed})`
    : `Выберите ещё ${needed - count}`;
}

async function resolveGuesserRemoval() {
  const needed = REMOVE_COUNTS[state.round];
  if (state.isResolving || state.selectedBoardIndices.length !== needed) return;

  state.isResolving = true;
  updateRemoveButton();

  const targets = state.selectedBoardIndices.slice();
  state.selectedBoardIndices = [];

  for (const idx of targets) {
    await pause(380);
    playSound(dropSound);
    triggerHaptic('drop');
    state.tableCards[idx].eliminatedRound = state.round;
    ui.guesserTableMeta.textContent = `Осталось ${getRemainingCount()}`;
    renderBoard(ui.guesserBoardGrid, { revealSecret: false, interactive: false });
    saveGameState();

    // По правилам Similo, удаление загаданной карты означает мгновенное поражение
    if (idx === state.secretIndex) {
      state.result = 'lose';
      state.lostRound = state.round;
      triggerHaptic('lose');
      await pause(520);
      state.isResolving = false;
      openEndScreen();
      return;
    }
  }

  await pause(420);
  state.isResolving = false;

  if (state.round === 5) {
    state.result = 'win';
    triggerHaptic('win');
    openEndScreen();
    return;
  }

  state.round += 1;
  openPassScreen('leader');
}

/* --- ФИНАЛ --- */

function openEndScreen() {
  const isWin = state.result === 'win';
  ui.endTitle.textContent = isWin ? 'Победа!' : 'Поражение';
  ui.endTitle.className = `screen-title end-title ${isWin ? 'is-win' : 'is-lose'}`;
  ui.endSub.textContent = isWin
    ? 'Загаданная карта осталась последней'
    : `Загаданная карта выбыла в раунде ${state.lostRound}`;

  const secretCard = state.tableCards[state.secretIndex];
  applyCardSprite(ui.endSecretCard, secretCard);
  renderCluesStrip(ui.endCluesStrip, state.playedClues);

  state.showEndBoard = false;
  ui.endBoardGrid.classList.add('hidden');
  ui.btnToggleEndBoard.textContent = 'Показать весь стол';

  showScreen('end');
}

/* --- ПРИВЯЗКА СОБЫТИЙ --- */

function bindEvents() {
  ui.btnHomeMenu.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    saveGameState();
    showScreen('mode', { persist: false });
  });

  ui.btnSettings.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    syncSettingsUI();
    updatePwaUI();
    ui.settingsModal.classList.remove('hidden');
  });

  ui.btnSettingsClose.addEventListener('click', () => {
    playSound(clickSound);
    ui.settingsModal.classList.add('hidden');
  });

  ui.settingsModal.addEventListener('click', (e) => {
    if (e.target === ui.settingsModal) ui.settingsModal.classList.add('hidden');
  });

  ui.toggleSound.addEventListener('change', () => {
    state.settings.sound = ui.toggleSound.checked;
    saveSettings();
    if (state.settings.sound) playSound(clickSound);
    triggerHaptic('tap');
  });

  ui.toggleHaptics.addEventListener('change', () => {
    state.settings.haptics = ui.toggleHaptics.checked;
    saveSettings();
    playSound(clickSound);
    if (state.settings.haptics) triggerHaptic('select');
  });

  ui.toggleWakeLock.addEventListener('change', () => {
    state.settings.wakeLock = ui.toggleWakeLock.checked;
    saveSettings();
    playSound(clickSound);
    triggerHaptic('tap');
    syncWakeLock();
  });

  ui.btnOpenRules.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    ui.settingsModal.classList.add('hidden');
    ui.rulesModal.classList.remove('hidden');
  });

  ui.btnRulesClose.addEventListener('click', () => {
    playSound(clickSound);
    ui.rulesModal.classList.add('hidden');
  });

  ui.rulesModal.addEventListener('click', (e) => {
    if (e.target === ui.rulesModal) ui.rulesModal.classList.add('hidden');
  });

  ui.btnHomeInstall.addEventListener('click', handleInstallClick);
  ui.btnSettingsInstall.addEventListener('click', handleInstallClick);
  ui.btnReinstallApp.addEventListener('click', handleReinstallApp);

  ui.btnIosInstallClose.addEventListener('click', () => {
    playSound(clickSound);
    ui.iosInstallModal.classList.add('hidden');
  });

  ui.btnIosInstallOk.addEventListener('click', () => {
    playSound(clickSound);
    ui.iosInstallModal.classList.add('hidden');
  });

  ui.iosInstallModal.addEventListener('click', (e) => {
    if (e.target === ui.iosInstallModal) ui.iosInstallModal.classList.add('hidden');
  });

  ui.btnSavedResume.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('select');
    const saved = loadSavedGame();
    if (saved) {
      restoreSavedGame(saved);
    } else {
      renderSavedGameCard();
    }
  });

  ui.btnSavedDiscard.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    clearSavedGame();
    state.tableCards = [];
    renderSavedGameCard();
  });

  [ui.modeSingle, ui.modeDouble].forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound(clickSound);
      triggerHaptic('tap');
      state.deckMode = btn.dataset.deckMode;
      ui.modeSingle.classList.toggle('is-active', state.deckMode === 'single');
      ui.modeDouble.classList.toggle('is-active', state.deckMode === 'double');
    });
  });

  ui.toggleAdvanced.addEventListener('change', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    state.advancedMode = ui.toggleAdvanced.checked;
  });

  ui.btnToDeckSelect.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    state.deckStep = 'table';
    updateDeckScreenTitle();
    showScreen('deck', { persist: false });
  });

  ui.btnDeckBack.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    if (state.deckMode === 'double' && state.deckStep === 'clues') {
      state.deckStep = 'table';
      updateDeckScreenTitle();
    } else {
      showScreen('mode', { persist: false });
    }
  });

  ui.btnRandomDeck.addEventListener('click', () => {
    const randomIndex = Math.floor(Math.random() * DECKS.length);
    handleDeckSelect(randomIndex);
  });

  ui.btnPassContinue.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    openGuesserClue();
  });

  // Кнопка с удержанием для защиты экрана ведущего
  ui.btnHoldOpen.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    try {
      ui.btnHoldOpen.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues
    }
    startHold(e.pointerId);
  });

  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((evt) => {
    ui.btnHoldOpen.addEventListener(evt, () => cancelHold());
  });

  ui.btnHoldOpen.addEventListener('contextmenu', (e) => e.preventDefault());

  ui.btnHoldOpen.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  });

  ui.btnHoldOpen.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      cancelHold();
    }
  });

  ui.btnLeaderJump.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    if (ui.btnLeaderJump.dataset.dir === 'down') {
      scrollToEl(ui.leaderHandSection);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  window.addEventListener('scroll', updateLeaderJumpButton, { passive: true });
  window.addEventListener('resize', updateLeaderJumpButton, { passive: true });

  ui.btnClueKeep.addEventListener('click', () => openLeaderConfirm('keep'));
  ui.btnClueRemove.addEventListener('click', () => openLeaderConfirm('remove'));

  ui.btnClueCancel.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    openLeaderScreen({ scrollToHand: window.innerWidth <= 860 });
  });

  ui.btnClueConfirm.addEventListener('click', confirmLeaderClue);

  ui.btnToGuesserTable.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    openGuesserTable();
  });

  ui.btnBackToClues.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    openGuesserClue();
  });

  ui.btnConfirmRemove.addEventListener('click', resolveGuesserRemoval);

  ui.endSecretCard.addEventListener('click', () => {
    openZoom(state.tableCards[state.secretIndex], 'Загаданная карта');
  });

  ui.endSecretCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openZoom(state.tableCards[state.secretIndex], 'Загаданная карта');
    }
  });

  ui.btnToggleEndBoard.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    state.showEndBoard = !state.showEndBoard;
    if (state.showEndBoard) {
      renderBoard(ui.endBoardGrid, { revealSecret: true, interactive: false });
      ui.endBoardGrid.classList.remove('hidden');
      ui.btnToggleEndBoard.textContent = 'Скрыть стол';
    } else {
      ui.endBoardGrid.classList.add('hidden');
      ui.btnToggleEndBoard.textContent = 'Показать весь стол';
    }
  });

  ui.btnEndReplay.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('select');
    startNewGame();
  });

  ui.btnEndMenu.addEventListener('click', () => {
    playSound(clickSound);
    triggerHaptic('tap');
    clearSavedGame();
    state.tableCards = [];
    showScreen('mode', { persist: false });
  });

  ui.btnZoomClose.addEventListener('click', closeZoom);
  ui.zoomModal.addEventListener('click', (e) => {
    if (e.target === ui.zoomModal) closeZoom();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeZoom();
      ui.rulesModal.classList.add('hidden');
      ui.settingsModal.classList.add('hidden');
      ui.iosInstallModal.classList.add('hidden');
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      cancelHold();
      saveGameState();
    } else {
      syncWakeLock();
    }
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pwa.deferredPrompt = e;
    updatePwaUI();
  });

  window.addEventListener('appinstalled', () => {
    pwa.isInstalled = true;
    pwa.deferredPrompt = null;
    updatePwaUI();
  });

  window.addEventListener('online', () => {
    updatePwaUI();
    checkOfflineCacheDirectly();
  });

  window.addEventListener('offline', () => {
    updatePwaUI();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data;
      if (data && data.type === 'SIMILO_CACHE_STATUS') {
        pwa.cacheReady = Boolean(data.ready);
        pwa.cachedCount = Number(data.cachedCount) || 0;
        pwa.cacheTotal = Number(data.total) || EXPECTED_CACHE_COUNT;
        updatePwaUI();
      }
    });
  }
}

function init() {
  syncSettingsUI();
  renderDeckGrid();
  bindEvents();
  registerScopedServiceWorker();
  syncWakeLock();

  const saved = loadSavedGame();
  if (saved) {
    restoreSavedGame(saved);
  } else {
    showScreen('mode', { persist: false });
  }
}

document.addEventListener('DOMContentLoaded', init);
