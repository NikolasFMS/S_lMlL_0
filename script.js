'use strict';

const COLS_IN_SPRITE = 6;
const REMOVE_COUNTS = [0, 1, 2, 3, 4, 1];
const HAND_SIZE = 5;
const BOARD_SIZE = 12;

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
  passTarget: 'leader',
  selectedHandIndex: null,
  pendingClueType: null,
  selectedBoardIndices: [],
  isResolving: false,
  result: null,
  lostRound: null,
  showEndBoard: false,
  soundEnabled: loadSoundPref(),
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
  btnSound: document.getElementById('btnSound'),
  iconSoundOn: document.getElementById('iconSoundOn'),
  iconSoundOff: document.getElementById('iconSoundOff'),
  btnRules: document.getElementById('btnRules'),
  btnRestartMenu: document.getElementById('btnRestartMenu'),

  modeSingle: document.getElementById('modeSingle'),
  modeDouble: document.getElementById('modeDouble'),
  toggleAdvanced: document.getElementById('toggleAdvanced'),
  btnToDeckSelect: document.getElementById('btnToDeckSelect'),

  deckTitle: document.getElementById('deckTitle'),
  deckGrid: document.getElementById('deckGrid'),
  btnDeckBack: document.getElementById('btnDeckBack'),
  btnRandomDeck: document.getElementById('btnRandomDeck'),

  passKicker: document.getElementById('passKicker'),
  passTitle: document.getElementById('passTitle'),
  passSub: document.getElementById('passSub'),
  btnPassContinue: document.getElementById('btnPassContinue'),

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

  zoomModal: document.getElementById('zoomModal'),
  zoomCard: document.getElementById('zoomCard'),
  zoomCaption: document.getElementById('zoomCaption'),
  btnZoomClose: document.getElementById('btnZoomClose'),

  rulesModal: document.getElementById('rulesModal'),
  btnRulesClose: document.getElementById('btnRulesClose'),
};

function loadSoundPref() {
  try {
    return localStorage.getItem('similo_sound') !== 'off';
  } catch {
    return true;
  }
}

function saveSoundPref(enabled) {
  try {
    localStorage.setItem('similo_sound', enabled ? 'on' : 'off');
  } catch {
    // ignore storage errors
  }
}

function playSound(audio) {
  if (!state.soundEnabled) return;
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

function updateSoundIcon() {
  ui.iconSoundOn.classList.toggle('hidden', !state.soundEnabled);
  ui.iconSoundOff.classList.toggle('hidden', state.soundEnabled);
}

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

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== name);
  });

  const inGame = !['mode', 'deck'].includes(name);
  ui.roundStepper.classList.toggle('hidden', !inGame);
  ui.btnRestartMenu.classList.toggle('hidden', !inGame);

  updateRoundStepper(name === 'end');
  window.scrollTo({ top: 0, behavior: 'instant' });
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

  openPassScreen('leader');
}

function openPassScreen(target) {
  state.passTarget = target;
  const toRemove = REMOVE_COUNTS[state.round];
  ui.passKicker.textContent = `Раунд ${state.round} из 5`;

  if (target === 'leader') {
    ui.passTitle.textContent = 'Ход ведущего';
    ui.passSub.textContent =
      state.round === 1
        ? 'Посмотрите загаданную карту и выберите подсказку'
        : `Угадывающие уберут ${pluralCards(toRemove)}`;
  } else {
    ui.passTitle.textContent = 'Ход угадывающих';
    ui.passSub.textContent = `Изучите подсказку и уберите ${pluralCards(toRemove)}`;
  }

  showScreen('pass');
}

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
      const selecting = state.selectedHandIndex !== index;
      state.selectedHandIndex = selecting ? index : null;
      renderLeaderHand();
      updateClueDirectionButtons();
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
    state.selectedBoardIndices.splice(pos, 1);
  } else if (state.selectedBoardIndices.length < needed) {
    playSound(clickSound);
    state.selectedBoardIndices.push(index);
  } else {
    return;
  }

  renderBoard(ui.guesserBoardGrid, { revealSecret: false, interactive: true });
  updateRemoveButton();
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
    state.tableCards[idx].eliminatedRound = state.round;
    ui.guesserTableMeta.textContent = `Осталось ${getRemainingCount()}`;
    renderBoard(ui.guesserBoardGrid, { revealSecret: false, interactive: false });

    // По правилам Similo, удаление загаданной карты означает мгновенное поражение
    if (idx === state.secretIndex) {
      state.result = 'lose';
      state.lostRound = state.round;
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
  ui.btnSound.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    saveSoundPref(state.soundEnabled);
    updateSoundIcon();
    if (state.soundEnabled) playSound(clickSound);
  });

  ui.btnRules.addEventListener('click', () => {
    playSound(clickSound);
    ui.rulesModal.classList.remove('hidden');
  });

  ui.btnRulesClose.addEventListener('click', () => {
    playSound(clickSound);
    ui.rulesModal.classList.add('hidden');
  });

  ui.rulesModal.addEventListener('click', (e) => {
    if (e.target === ui.rulesModal) ui.rulesModal.classList.add('hidden');
  });

  ui.btnRestartMenu.addEventListener('click', () => {
    playSound(clickSound);
    showScreen('mode');
  });

  [ui.modeSingle, ui.modeDouble].forEach((btn) => {
    btn.addEventListener('click', () => {
      playSound(clickSound);
      state.deckMode = btn.dataset.deckMode;
      ui.modeSingle.classList.toggle('is-active', state.deckMode === 'single');
      ui.modeDouble.classList.toggle('is-active', state.deckMode === 'double');
    });
  });

  ui.toggleAdvanced.addEventListener('change', () => {
    playSound(clickSound);
    state.advancedMode = ui.toggleAdvanced.checked;
  });

  ui.btnToDeckSelect.addEventListener('click', () => {
    playSound(clickSound);
    state.deckStep = 'table';
    updateDeckScreenTitle();
    showScreen('deck');
  });

  ui.btnDeckBack.addEventListener('click', () => {
    playSound(clickSound);
    if (state.deckMode === 'double' && state.deckStep === 'clues') {
      state.deckStep = 'table';
      updateDeckScreenTitle();
    } else {
      showScreen('mode');
    }
  });

  ui.btnRandomDeck.addEventListener('click', () => {
    const randomIndex = Math.floor(Math.random() * DECKS.length);
    handleDeckSelect(randomIndex);
  });

  ui.btnPassContinue.addEventListener('click', () => {
    playSound(clickSound);
    if (state.passTarget === 'leader') {
      openLeaderScreen();
    } else {
      openGuesserClue();
    }
  });

  ui.btnLeaderJump.addEventListener('click', () => {
    playSound(clickSound);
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
    openLeaderScreen({ scrollToHand: window.innerWidth <= 860 });
  });

  ui.btnClueConfirm.addEventListener('click', confirmLeaderClue);

  ui.btnToGuesserTable.addEventListener('click', () => {
    playSound(clickSound);
    openGuesserTable();
  });

  ui.btnBackToClues.addEventListener('click', () => {
    playSound(clickSound);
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
    startNewGame();
  });

  ui.btnEndMenu.addEventListener('click', () => {
    playSound(clickSound);
    showScreen('mode');
  });

  ui.btnZoomClose.addEventListener('click', closeZoom);
  ui.zoomModal.addEventListener('click', (e) => {
    if (e.target === ui.zoomModal) closeZoom();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeZoom();
      ui.rulesModal.classList.add('hidden');
    }
  });
}

function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  }

  updateSoundIcon();
  renderDeckGrid();
  bindEvents();
  showScreen('mode');
}

document.addEventListener('DOMContentLoaded', init);
