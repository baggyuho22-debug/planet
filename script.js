  /* ---------- DOM ---------- */
  const el = (id) => document.getElementById(id);

  const startScreen = el('start-screen');
  const gameScreen = el('game-screen');
  const startBtn = el('start-btn');
  const backBtn = el('back-btn');
  const earthBtn = el('earth-btn');
  const scoreboard = el('scoreboard');
  const scoreEl = el('score');
  const meteorEl = el('meteor-count');
  const planetUse = el('planet-use');
  const buffChip = el('buff-chip');
  const buffTime = el('buff-time');
  const toastEl = el('toast');
  const asteroidField = el('asteroid-field');
  const equipSlots = el('equip-slots');

  const buyBtn = el('buy-btn');
  const rollBtn = el('roll-btn');
  const astCount = el('ast-count');
  const invEquipped = el('inv-equipped');

  const cutscene = el('cutscene');
  const cutIcon = el('cutscene-icon');
  const cutGlow = el('cutscene-glow');
  const cutRank = el('cutscene-rank');
  const cutName = el('cutscene-name');

  const templates = {
    card: el('tpl-card'),
    orbit: el('tpl-orbit'),
    slot: el('tpl-slot'),
    asteroidIcon: el('tpl-asteroid-icon')
  };

  const roomChip = el('room-chip');
  const roomInput = el('room-code');
  const createRoomBtn = el('create-room');
  const joinRoomBtn = el('join-room');

  /* 함께 플레이 상태 (방에 들어가면 점수·운석·행성을 서버와 공유) */
  const net = {
    active: false,
    code: '',
    players: 0,
    signature: '',
    queue: 0,
    sending: false,
    timer: null,
    flushTimer: null,
    clientId: sessionStorage.getItem('room-client') || Math.random().toString(36).slice(2, 10)
  };
  sessionStorage.setItem('room-client', net.clientId);

  /* 패널은 같은 구조(헤더 + 닫기 + 내용)를 공유한다 */
  const panels = {
    skin: { panel: el('skin-panel'), btn: el('skin-btn'), close: el('skin-close'), grid: el('skin-grid') },
    shop: { panel: el('shop-panel'), btn: el('shop-btn'), close: el('shop-close') },
    inv: { panel: el('inv-panel'), btn: el('inv-btn'), close: el('inv-close'), grid: el('inv-grid') }
  };

  /* ---------- 데이터 ---------- */
  const STORAGE_KEY = 'planet-skin-save-v1';
  const POTION_COST = 100;
  const POTION_MS = 5 * 60 * 1000; /* 5분 */
  const ASTEROID_COST = 200;
  const MAX_EQUIPPED_ASTEROIDS = 3;

  /* score / meteors: 클릭당 추가량, drop: 획득 확률 보정(소수) */
  const PLANETS = [
    { id: 'mercury', name: '수성', score: 1, meteors: 0, drop: 0 },
    { id: 'venus', name: '금성', score: 0, meteors: 1, drop: 0 },
    { id: 'earth', name: '지구', score: 0, meteors: 0, drop: 0 },
    { id: 'mars', name: '화성', score: 0, meteors: 0, drop: 0.005 },
    { id: 'jupiter', name: '목성', score: 2, meteors: 0, drop: 0 },
    { id: 'saturn', name: '토성', score: 0, meteors: 2, drop: 0 },
    { id: 'uranus', name: '천왕성', score: 0, meteors: 0, drop: 0.003 },
    { id: 'neptune', name: '해왕성', score: 1, meteors: 1, drop: 0 }
  ];

  /* 등급별 소행성 (rate 합 = 100) */
  const ASTEROIDS = [
    { id: 'normal', rank: '일반', name: '조약돌', rate: 50, size: 16,
      score: 1, meteors: 0, drop: 0, potion: 0 },
    { id: 'rare', rank: '희귀', name: '서리파편', rate: 30, size: 18,
      score: 0, meteors: 1, drop: 0, potion: 0 },
    { id: 'epic', rank: '에픽', name: '보랏빛 결정', rate: 10, size: 20,
      score: 0, meteors: 0, drop: 0.002, potion: 0 },
    { id: 'legendary', rank: '전설', name: '황금 균열', rate: 5, size: 21,
      score: 0, meteors: 0, drop: 0, potion: 30000 },
    { id: 'mythic', rank: '신화', name: '핏빛 가시', rate: 3, size: 23,
      score: 2, meteors: 0, drop: 0, potion: 0 },
    { id: 'cosmic', rank: '우주', name: '성운 고리', rate: 2, size: 25,
      score: 0, meteors: 1, drop: 0.001, potion: 0 }
  ];

  const RANK_COLORS = {
    normal: '#a39788',
    rare: '#7fb8e8',
    epic: '#a86bff',
    legendary: '#ffb347',
    mythic: '#e0475c',
    cosmic: '#8fd8ff'
  };

  /* ---------- 상태 ---------- */
  const state = {
    owned: new Set(['earth']),
    equippedPlanet: 'earth',
    score: 0,
    meteors: 0,
    buffUntil: 0, /* 포션 종료 시각 (ms) */
    asteroidCounts: Object.fromEntries(ASTEROIDS.map((a) => [a.id, 0])),
    equippedAsteroids: []
  };

  let toastTimer = null;
  let cutRevealTimer = null;
  let cutCloseTimer = null;

  /* ---------- 작은 도우미 ---------- */
  const cloneTemplate = (template) => template.content.firstElementChild.cloneNode(true);
  const byId = (list, id) => list.find((item) => item.id === id);
  const isNumber = (value) => typeof value === 'number' && isFinite(value);
  const toCount = (value, fallback) => (isNumber(value) && value > 0 ? Math.floor(value) : fallback);
  const isPotionActive = () => state.buffUntil > Date.now();

  const emptyBonuses = () => ({ score: 0, meteors: 0, drop: 0, potion: 0 });
  const planetBonus = () => byId(PLANETS, state.equippedPlanet) || byId(PLANETS, 'earth');
  const asteroidBonuses = () => sumBonuses(state.equippedAsteroids.map((id) => byId(ASTEROIDS, id)));

  function sumBonuses(items) {
    return items.reduce((total, item) => {
      if (!item) return total;
      total.score += item.score || 0;
      total.meteors += item.meteors || 0;
      total.drop += item.drop || 0;
      total.potion += item.potion || 0;
      return total;
    }, emptyBonuses());
  }

  function formatBonuses(bonus, fallback) {
    const parts = [];
    if (bonus.score) parts.push('점수 +' + bonus.score);
    if (bonus.meteors) parts.push('운석 +' + bonus.meteors);
    if (bonus.drop) parts.push('획득률 +' + (bonus.drop * 100).toFixed(1) + '%p');
    if (bonus.potion) parts.push('포션 +' + Math.round(bonus.potion / 1000) + 's');
    return parts.length > 0 ? parts.join(' · ') : fallback;
  }

  const asteroidTypeCount = () =>
    ASTEROIDS.filter((a) => (state.asteroidCounts[a.id] || 0) > 0).length;

  function restartAnimation(node, className) {
    node.classList.remove(className);
    void node.offsetWidth; /* 애니메이션 재시작 */
    node.classList.add(className);
  }

  function addScore(amount) {
    state.score += amount;
    scoreEl.textContent = String(state.score);
  }

  function addMeteors(amount) {
    state.meteors += amount;
    meteorEl.textContent = String(state.meteors);
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 1900);
  }

  /* ---------- 저장 / 불러오기 ---------- */
  function saveState() {
    if (net.active) return; /* 방 상태는 서버가 저장한다 */

    const data = {
      owned: [...state.owned],
      equipped: state.equippedPlanet,
      score: state.score,
      meteors: state.meteors,
      buffUntil: state.buffUntil,
      asteroids: state.asteroidCounts,
      equippedAsteroids: state.equippedAsteroids.slice()
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      /* 시크릿 모드 등 저장이 막힌 환경에서는 조용히 넘어간다 */
    }
  }

  function readSave() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (error) {
      return null;
    }
  }

  function loadState() {
    const saved = readSave();
    if (!saved || typeof saved !== 'object') return;

    if (Array.isArray(saved.owned)) {
      saved.owned.forEach((id) => {
        if (byId(PLANETS, id)) state.owned.add(id);
      });
    }
    state.owned.add('earth'); /* 지구는 항상 보유 */

    state.score = toCount(saved.score, 0);
    state.meteors = toCount(saved.meteors, 0);
    if (isNumber(saved.buffUntil)) state.buffUntil = saved.buffUntil;

    /* 구버전 세이브(배열)도 개수로 변환해서 호환 */
    if (Array.isArray(saved.asteroids)) {
      saved.asteroids.forEach((id) => {
        if (state.asteroidCounts[id] !== undefined) state.asteroidCounts[id] += 1;
      });
    } else if (saved.asteroids && typeof saved.asteroids === 'object') {
      Object.keys(state.asteroidCounts).forEach((id) => {
        state.asteroidCounts[id] = toCount(saved.asteroids[id], 0);
      });
    }

    if (Array.isArray(saved.equippedAsteroids)) {
      saved.equippedAsteroids.forEach((id) => {
        const ownedCount = state.asteroidCounts[id] || 0;
        if (ownedCount > 0 &&
            !state.equippedAsteroids.includes(id) &&
            state.equippedAsteroids.length < MAX_EQUIPPED_ASTEROIDS) {
          state.equippedAsteroids.push(id);
        }
      });
    }

    const savedPlanet = byId(PLANETS, saved.equipped);
    if (savedPlanet && state.owned.has(savedPlanet.id)) {
      state.equippedPlanet = savedPlanet.id;
    }
  }

  /* ---------- 렌더링 ---------- */
  function asteroidIcon(id) {
    const node = cloneTemplate(templates.asteroidIcon);
    node.querySelector('use').setAttribute('href', '#asteroid-' + id);
    return node;
  }

  function createCard(options) {
    const node = cloneTemplate(templates.card);
    const metas = Array.from(node.querySelectorAll('[data-field="meta"]'));

    node.querySelector('svg').setAttribute('viewBox', options.viewBox);
    node.querySelector('use').setAttribute('href', options.icon);
    node.querySelector('[data-field="title"]').textContent = options.title;
    node.setAttribute('aria-label', options.label);

    metas.forEach((meta, index) => {
      const text = (options.meta && options.meta[index]) || '';
      if (text) meta.textContent = text;
      else meta.remove();
    });

    node.classList.toggle('is-locked', Boolean(options.locked));
    node.classList.toggle('is-equipped', Boolean(options.equipped));
    if (options.locked) node.disabled = true;

    Object.assign(node.dataset, options.dataset || {});
    return node;
  }

  function renderSkinGrid() {
    panels.skin.grid.replaceChildren(...PLANETS.map((planet) => {
      const owned = state.owned.has(planet.id);
      const effect = formatBonuses(planet, '기본');
      return createCard({
        viewBox: '0 0 200 200',
        icon: '#planet-' + planet.id,
        title: owned ? planet.name : '???',
        meta: [effect],
        locked: !owned,
        equipped: state.equippedPlanet === planet.id,
        label: owned ? planet.name + ', ' + effect : '미보유 행성, ' + effect,
        dataset: { planet: planet.id }
      });
    }));
  }

  function renderInventory() {
    invEquipped.textContent = String(state.equippedAsteroids.length);

    if (asteroidTypeCount() === 0) {
      const note = document.createElement('p');
      note.className = 'inv-empty';
      note.textContent = '아직 소행성이 없습니다.';
      note.append(document.createElement('br'), '상점에서 소행성을 뽑아보세요.');
      panels.inv.grid.replaceChildren(note);
      return;
    }

    panels.inv.grid.replaceChildren(...ASTEROIDS.map((asteroid) => {
      const count = state.asteroidCounts[asteroid.id] || 0;
      const equipped = state.equippedAsteroids.includes(asteroid.id);
      const effect = formatBonuses(asteroid, '효과 없음');
      const status = count === 0
        ? '미보유'
        : (equipped ? '장착 중' : '보관 중') + ' · ×' + count;

      return createCard({
        viewBox: '0 0 64 64',
        icon: '#asteroid-' + asteroid.id,
        title: asteroid.name,
        meta: [asteroid.rank + ' · ' + effect, status],
        locked: count === 0,
        equipped: equipped,
        label: asteroid.name + ', ' + asteroid.rank + ' 등급, ' + effect + ', ' + status,
        dataset: { ast: asteroid.id }
      });
    }));
  }

  function renderShop() {
    setButtonState(buyBtn, state.meteors >= POTION_COST, '구매', '운석 부족');
    setButtonState(rollBtn, state.meteors >= ASTEROID_COST, '뽑기', '운석 부족');
    astCount.textContent = String(asteroidTypeCount());
  }

  function setButtonState(button, enabled, label, disabledLabel) {
    button.disabled = !enabled;
    button.textContent = enabled ? label : disabledLabel;
  }

  /* 장착한 소행성을 행성 주변 궤도에 배치 */
  function renderAsteroids() {
    asteroidField.replaceChildren(...state.equippedAsteroids.map((id, index) => {
      const meta = byId(ASTEROIDS, id);
      const node = cloneTemplate(templates.orbit);

      node.style.setProperty('--r', (40 + (index % 3) * 4) + '%');
      node.style.setProperty('--dur', (15 + (index % 4) * 3.5) + 's');
      node.style.setProperty('--delay', -(index * 2.4) + 's');
      node.style.setProperty('--dir', index % 2 === 0 ? 'normal' : 'reverse');
      node.querySelector('.asteroid').style.setProperty('--size', (meta.size + (index % 2) * 2) + 'px');
      node.querySelector('use').setAttribute('href', '#asteroid-' + id);
      return node;
    }));
  }

  /* 게임 화면 하단 3칸 슬롯 (빈 칸은 점선) */
  function renderEquipSlots() {
    const slots = [];

    for (let index = 0; index < MAX_EQUIPPED_ASTEROIDS; index += 1) {
      const id = state.equippedAsteroids[index];
      const node = cloneTemplate(templates.slot);

      if (id) {
        node.classList.add('is-filled');
        node.setAttribute('aria-label', byId(ASTEROIDS, id).name + ' 장착');
        node.querySelector('use').setAttribute('href', '#asteroid-' + id);
      } else {
        node.setAttribute('aria-label', '빈 슬롯');
        node.querySelector('svg').remove();
      }
      slots.push(node);
    }

    equipSlots.replaceChildren(...slots);
  }

  function renderAsteroidViews() {
    renderAsteroids();
    renderEquipSlots();
  }

  function renderAll() {
    planetUse.setAttribute('href', '#planet-' + state.equippedPlanet);
    scoreEl.textContent = String(state.score);
    meteorEl.textContent = String(state.meteors);
    renderSkinGrid();
    renderAsteroidViews();
    renderInventory();
    renderShop();
    updateBuffUI();
  }

  function updateBuffUI() {
    const left = state.buffUntil - Date.now();
    if (left <= 0) {
      buffChip.classList.remove('is-on');
      return;
    }
    const seconds = Math.ceil(left / 1000);
    buffTime.textContent =
      String(Math.floor(seconds / 60)).padStart(2, '0') + ':' +
      String(seconds % 60).padStart(2, '0');
    buffChip.classList.add('is-on');
  }

  /* ---------- 게임 동작 ---------- */
  function handlePlanetClick() {
    const planet = planetBonus();
    const asteroid = asteroidBonuses();
    const multiplier = isPotionActive() ? 2 : 1;

    addScore((1 + planet.score + asteroid.score) * multiplier);
    addMeteors((1 + planet.meteors + asteroid.meteors) * multiplier);

    restartAnimation(scoreboard, 'is-bump');

    /* 함께 플레이: 클릭을 모아 서버에 보내고 결과는 동기화로 받는다 */
    if (net.active) {
      queueClick();
      return;
    }

    /* 1% + 장착 보너스 확률로 미보유 행성 획득 */
    if (Math.random() < 0.01 + planet.drop + asteroid.drop) grantRandomPlanet();

    saveState();
  }

  function grantRandomPlanet() {
    const locked = PLANETS.filter((planet) => !state.owned.has(planet.id));
    if (locked.length === 0) return;

    const won = locked[Math.floor(Math.random() * locked.length)];
    state.owned.add(won.id);
    renderSkinGrid();
    showToast(won.name + ' 획득!');
  }

  function equipPlanet(id) {
    if (net.active) {
      roomAction('equipPlanet', { id });
      return;
    }

    state.equippedPlanet = id;
    planetUse.setAttribute('href', '#planet-' + id);
    renderSkinGrid();
    saveState();
  }

  /* 클릭으로 장착/해제 (최대 3개) */
  function toggleAsteroid(id) {
    if (!state.asteroidCounts[id]) return;

    if (net.active) {
      roomAction('toggleAsteroid', { id });
      return;
    }

    const index = state.equippedAsteroids.indexOf(id);
    if (index !== -1) {
      state.equippedAsteroids.splice(index, 1);
    } else if (state.equippedAsteroids.length >= MAX_EQUIPPED_ASTEROIDS) {
      showToast('소행성은 최대 3개까지 장착할 수 있어요');
      return;
    } else {
      state.equippedAsteroids.push(id);
    }

    renderAsteroidViews();
    renderInventory();
    saveState();
  }

  function rollAsteroid() {
    let roll = Math.random() * 100;
    for (const asteroid of ASTEROIDS) {
      roll -= asteroid.rate;
      if (roll < 0) return asteroid;
    }
    return ASTEROIDS[ASTEROIDS.length - 1];
  }

  function drawAsteroid() {
    if (state.meteors < ASTEROID_COST) return;

    if (net.active) {
      roomAction('roll');
      return;
    }

    addMeteors(-ASTEROID_COST);

    const won = rollAsteroid();
    state.asteroidCounts[won.id] += 1;

    renderInventory();
    renderShop();
    saveState();
    playCutscene(won);
  }

  function buyPotion() {
    if (state.meteors < POTION_COST) return;

    if (net.active) {
      roomAction('buyPotion');
      return;
    }

    addMeteors(-POTION_COST);
    state.buffUntil = Math.max(Date.now(), state.buffUntil) + POTION_MS + asteroidBonuses().potion;

    updateBuffUI();
    renderShop();
    saveState();
    showToast('포션 사용! 5분간 클릭 2배');
  }

  /* ---------- 패널 ---------- */
  function openPanel(name) {
    closePanels();
    if (name === 'skin') renderSkinGrid();
    if (name === 'shop') renderShop();
    if (name === 'inv') renderInventory();
    panels[name].panel.hidden = false;
  }

  function closePanel(name) {
    panels[name].panel.hidden = true;
    panels[name].btn.focus();
  }

  function openPanelName() {
    return Object.keys(panels).find((name) => !panels[name].panel.hidden) || null;
  }

  function closePanels() {
    Object.values(panels).forEach((panel) => { panel.panel.hidden = true; });
  }

  /* ---------- 컷씬 ---------- */
  function playCutscene(asteroid) {
    const color = RANK_COLORS[asteroid.id] || '#ffffff';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    cutIcon.replaceChildren(asteroidIcon(asteroid.id));
    cutGlow.style.background =
      'radial-gradient(circle, ' + color + '66 0%, ' + color + '22 42%, transparent 70%)';
    cutRank.textContent = asteroid.rank + ' 등급';
    cutRank.style.color = color;
    cutName.textContent = asteroid.name;

    cutscene.hidden = false;
    cutscene.classList.remove('is-playing', 'is-reveal');
    void cutscene.offsetWidth; /* 애니메이션 재시작 */
    cutscene.classList.add('is-playing');

    clearTimeout(cutRevealTimer);
    clearTimeout(cutCloseTimer);

    cutRevealTimer = setTimeout(() => cutscene.classList.add('is-reveal'), reduceMotion ? 0 : 640);
    cutCloseTimer = setTimeout(closeCutscene, reduceMotion ? 1400 : 2700);
  }

  function closeCutscene() {
    clearTimeout(cutRevealTimer);
    clearTimeout(cutCloseTimer);
    cutscene.hidden = true;
    cutscene.classList.remove('is-playing', 'is-reveal');
  }

  /* ---------- 화면 전환 ---------- */
  function startGame() {
    if (startScreen.classList.contains('is-hidden')) return;
    startScreen.classList.add('is-hidden');
    gameScreen.classList.add('is-active');
    startBtn.blur();
  }

  function resetGame() {
    if (net.active) leaveRoom();

    startScreen.classList.remove('is-hidden');
    gameScreen.classList.remove('is-active');
    closePanels();
    startBtn.focus();
  }

  /* ---------- 함께 플레이 (공유 방) ---------- */
  async function postRoom(path, payload) {
    const response = await fetch('/api' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ clientId: net.clientId, ...(payload || {}) })
    });

    if (response.status === 404) throw new Error('room-not-found');
    if (!response.ok) throw new Error('http-' + response.status);
    return response.json();
  }

  function updateRoomChip() {
    roomChip.textContent = '함께 플레이 · ' + net.code + ' · ' + net.players + '명';
  }

  /* 서버 상태를 화면에 반영 (내용이 그대로면 숫자만 갱신) */
  function applyRoomState(view, options) {
    const applyNumbers = !options || options.numbers !== false;
    const signature = JSON.stringify([
      view.owned, view.equipped, view.asteroids, view.equippedAsteroids
    ]);
    const changed = signature !== net.signature;
    net.signature = signature;

    if (applyNumbers) {
      state.score = view.score;
      state.meteors = view.meteors;
    }
    state.buffUntil = view.buffUntil;
    state.owned = new Set(view.owned);
    state.equippedPlanet = view.equipped;
    state.asteroidCounts = { ...view.asteroids };
    state.equippedAsteroids = view.equippedAsteroids.slice();
    if (view.players) net.players = view.players;

    if (changed) {
      renderAll();
    } else {
      scoreEl.textContent = String(state.score);
      meteorEl.textContent = String(state.meteors);
      renderShop();
      updateBuffUI();
    }

    if (net.active) updateRoomChip();
  }

  function resetState() {
    state.owned = new Set(['earth']);
    state.equippedPlanet = 'earth';
    state.score = 0;
    state.meteors = 0;
    state.buffUntil = 0;
    state.asteroidCounts = Object.fromEntries(ASTEROIDS.map((a) => [a.id, 0]));
    state.equippedAsteroids = [];
  }

  function enterRoom(code, data) {
    net.active = true;
    net.code = code;
    net.signature = '';
    net.queue = 0;
    net.sending = false;
    applyRoomState(data.state);

    roomChip.hidden = false;
    roomInput.value = '';
    history.replaceState(null, '', '#room=' + code);

    clearInterval(net.timer);
    net.timer = setInterval(syncRoom, 2000);

    startGame();
    showToast('함께 플레이 · 방 ' + code);
  }

  function leaveRoom() {
    net.active = false;
    net.code = '';
    net.players = 0;
    net.signature = '';
    net.queue = 0;
    net.sending = false;
    clearInterval(net.timer);
    clearTimeout(net.flushTimer);
    net.timer = null;

    roomChip.hidden = true;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);

    resetState();
    loadState();
    renderAll();
  }

  async function createRoom() {
    createRoomBtn.disabled = true;
    try {
      const data = await postRoom('/rooms');
      enterRoom(data.code, data);
    } catch (error) {
      showToast('방을 만들지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      createRoomBtn.disabled = false;
    }
  }

  async function joinRoom(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) {
      showToast('방 코드는 4자리예요');
      return;
    }

    try {
      enterRoom(code, await postRoom('/rooms/' + code + '/join'));
    } catch (error) {
      showToast(error.message === 'room-not-found' ? '그런 방이 없어요' : '참여하지 못했어요');
    }
  }

  async function syncRoom() {
    if (!net.active) return;
    try {
      /* 아직 서버에 전송되지 않은 클릭이 있으면 점수는 낙관적 값을 유지 */
      applyRoomState((await postRoom('/rooms/' + net.code + '/sync')).state, {
        numbers: net.queue === 0
      });
    } catch (error) {
      if (error.message !== 'room-not-found') return;
      leaveRoom();
      showToast('방이 종료됐어요');
    }
  }

  /* 클릭은 묶어서 보내 요청 수를 줄인다 */
  function queueClick() {
    net.queue += 1;
    clearTimeout(net.flushTimer);
    net.flushTimer = setTimeout(flushClicks, 350);
  }

  async function flushClicks() {
    if (!net.active || net.queue === 0 || net.sending) return;

    net.sending = true;
    const count = Math.min(net.queue, 25);

    try {
      const data = await postRoom('/rooms/' + net.code + '/action', { type: 'clicks', count });
      net.queue -= count;
      if (data.message) showToast(data.message);
      applyRoomState(data.state);
    } catch (error) {
      net.sending = false;

      if (error.message === 'room-not-found') {
        leaveRoom();
        showToast('방이 종료됐어요');
        return;
      }

      /* 서버가 잠시 바쁘면 클릭을 버리지 않고 다시 보낸다 */
      clearTimeout(net.flushTimer);
      net.flushTimer = setTimeout(flushClicks, 900);
      return;
    }

    net.sending = false;
    if (net.queue > 0) flushClicks();
  }

  async function roomAction(type, payload) {
    try {
      const data = await postRoom('/rooms/' + net.code + '/action', { type, ...(payload || {}) });
      applyRoomState(data.state);
      if (data.message) showToast(data.message);
      if (data.cutscene) playCutscene(byId(ASTEROIDS, data.cutscene));
    } catch (error) {
      if (error.message !== 'room-not-found') return;
      leaveRoom();
      showToast('방이 종료됐어요');
    }
  }

  /* ---------- 이벤트 ---------- */
  Object.keys(panels).forEach((name) => {
    panels[name].btn.addEventListener('click', () => openPanel(name));
    panels[name].close.addEventListener('click', () => closePanel(name));
  });

  panels.skin.grid.addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (!card || card.disabled) return;
    equipPlanet(card.dataset.planet);
  });

  panels.inv.grid.addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (!card || card.disabled) return;
    toggleAsteroid(card.dataset.ast);
  });

  createRoomBtn.addEventListener('click', createRoom);
  joinRoomBtn.addEventListener('click', () => joinRoom(roomInput.value));
  roomInput.addEventListener('input', () => { roomInput.value = roomInput.value.toUpperCase(); });
  roomInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    joinRoom(roomInput.value);
  });

  earthBtn.addEventListener('click', handlePlanetClick);
  buyBtn.addEventListener('click', buyPotion);
  rollBtn.addEventListener('click', drawAsteroid);
  cutscene.addEventListener('click', closeCutscene);
  startBtn.addEventListener('click', startGame);
  backBtn.addEventListener('click', resetGame);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!cutscene.hidden) {
        closeCutscene();
        return;
      }
      const open = openPanelName();
      if (open) {
        closePanel(open);
        return;
      }
    }

    /* 시작 화면에서만 Enter/Space로 게임 시작 */
    if (startScreen.classList.contains('is-hidden')) return;
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      startGame();
    }
  });

  /* ---------- 시작 ---------- */
  loadState();
  renderAll();
  setInterval(updateBuffUI, 500);

  /* 공유 링크(#room=XXXX)로 들어오면 그 방에 바로 참여 */
  const initialRoom = (location.hash.match(/room=([A-Za-z0-9]{4})/) || [])[1];
  if (initialRoom) joinRoom(initialRoom);
