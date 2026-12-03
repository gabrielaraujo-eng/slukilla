/* Estado principal: p1 é o jogador, p2 o adversário; tempos em segundos. */
const canvas = document.getElementById('game'),
  ctx = canvas.getContext('2d');
const W = 1000,
  H = 560,
  FLOOR = 455,
  keys = new Set(),
  touchKeys = new Set();
let mode = 'bot',
  difficulty = 'normal',
  style = 'balanced',
  storyChapter = Number(localStorage.getItem('slukilla-story-chapter') || 0),
  storyPlayChapter = 0,
  selectedMap = Math.max(
    0,
    Math.min(Number(localStorage.getItem('slukilla-map') || 0), 3),
  ),
  running = false,
  ended = false,
  last = 0,
  roundTime = 0,
  roundWins = [0, 0],
  roundOver = false,
  particles = [],
  hitboxes = false,
  waitingAction = null;
const defaultKeys = {
  left: 'a',
  right: 'd',
  jump: 'w',
  light: 'f',
  heavy: 'g',
  low: 'v',
  grab: 'b',
  block: 's',
  dash: 'h',
};
let bindings = JSON.parse(
  localStorage.getItem('slukilla-bindings') ||
    localStorage.getItem('duelo-bindings') ||
    'null',
) || { ...defaultKeys };
// Estatísticas do modo Mahoraga; os pesos da rede ficam em mahoraga-brain.js.
const mahoragaDefaultMemory = {
  left: 0,
  right: 0,
  light: 0,
  heavy: 0,
  low: 0,
  grab: 0,
  jump: 0,
  dash: 0,
  block: 0,
};
let mahoragaMemory = {
    ...mahoragaDefaultMemory,
    ...(JSON.parse(
      localStorage.getItem('slukilla-mahoraga-memory') || 'null',
    ) || {}),
  },
  mahoragaSession = { ...mahoragaDefaultMemory };
let mahoragaRoundLevel = 1,
  mahoragaBestLevel = Number(
    localStorage.getItem('slukilla-mahoraga-best-level') || 0,
  ),
  mahoragaObserveCooldown = 0,
  mahoragaLastObservedMovement = '';
const labels = {
  left: 'mover para esquerda',
  right: 'mover para direita',
  jump: 'pular',
  light: 'golpe rápido',
  heavy: 'golpe forte',
  low: 'golpe baixo',
  grab: 'agarrão',
  block: 'defender / parry',
  dash: 'dash',
};
const controls = [
  {
    left: 'a',
    right: 'd',
    jump: 'w',
    light: 'f',
    heavy: 'g',
    low: 'v',
    grab: 'b',
    block: 's',
    dash: 'h',
  },
  {
    left: 'arrowleft',
    right: 'arrowright',
    jump: 'arrowup',
    light: 'k',
    heavy: 'l',
    low: ',',
    grab: '.',
    block: 'arrowdown',
    dash: '/',
  },
];
const diff = {
  treino: {
    reaction: 0.42,
    attack: 0.2,
    pressure: 0.45,
    error: 0.35,
    label: 'TREINO',
  },
  normal: {
    reaction: 0.25,
    attack: 0.24,
    pressure: 0.7,
    error: 0.22,
    label: 'NORMAL',
  },
  dificil: {
    reaction: 0.13,
    attack: 0.3,
    pressure: 0.95,
    error: 0.13,
    label: 'DIFÍCIL',
  },
  impossible: {
    reaction: 0.055,
    attack: 0.42,
    pressure: 1.3,
    error: 0.05,
    label: 'IMPOSSÍVEL',
  },
};
const mapOptions = [
  { label: 'CIDADE NOTURNA' },
  { label: 'PASSARELA DE NEON' },
  { label: 'A ÚLTIMA SAÍDA' },
  { label: 'TELHADO DA LUA' },
];
const storyChapters = [
  {
    title: 'PRIMEIRO SINAL',
    enemy: 'O DESAFIANTE',
    text: 'A arena acende as luzes. Ninguém conhece seu nome ainda. A primeira luta começa antes que você possa recuar.',
    diff: 'normal',
    scene: 'chapter-1',
    location: 'DO OUTRO LADO DA CIDADE',
    boss: 'rush',
    archetype: 'rush',
    color: '#d36763',
  },
  {
    title: 'LINHA DE PRESSÃO',
    enemy: 'A LEITORA',
    text: 'Ela não corre para cima. Ela espera. Cada golpe errado vira uma resposta.',
    diff: 'dificil',
    scene: 'chapter-2',
    location: 'ONDE O BARULHO NÃO DISTRAI',
    boss: 'reader',
    archetype: 'balanced',
    color: '#5fc3b6',
  },
  {
    title: 'SEM RECUO',
    enemy: 'O BLOQUEIO',
    text: 'A guarda dele parece impossível de abrir. Controle o espaço e force o erro.',
    diff: 'dificil',
    scene: 'chapter-3',
    location: 'A ÚLTIMA SAÍDA',
    boss: 'wall',
    archetype: 'tank',
    color: '#9b6eaf',
  },
  {
    title: 'A LUA VÊ TUDO',
    enemy: 'SLUKILLA',
    text: 'O rival final não precisa falar. Ele já viu todos os seus padrões.',
    diff: 'impossible',
    scene: 'chapter-4',
    location: 'SOB A MESMA LUA',
    boss: 'master',
    archetype: 'balanced',
    color: '#d6a85d',
  },
];
const styles = {
  balanced: {
    label: 'EQUILÍBRIO',
    speed: 1,
    damage: 1,
    hp: 100,
    reach: 1,
    recovery: 1,
    color: '#73b99b',
  },
  rush: {
    label: 'RUSH',
    speed: 1.2,
    damage: 0.82,
    hp: 86,
    reach: 0.88,
    recovery: 0.78,
    color: '#d7a05e',
  },
  tank: {
    label: 'PESO',
    speed: 0.78,
    damage: 1.28,
    hp: 116,
    reach: 1.12,
    recovery: 1.3,
    color: '#9b87c9',
  },
};
const bossProfiles = {
  rush: { label: 'RUSH', hint: 'pressiona sem dar espaço' },
  reader: { label: 'LEITORA', hint: 'espera o erro e responde' },
  wall: { label: 'BLOQUEIO', hint: 'fecha a guarda e quebra seu ritmo' },
  master: { label: 'MESTRE', hint: 'adapta-se aos seus padrões' },
};
let stats = { hits: 0, whiffs: 0, parries: 0, damage: 0 };
let p1 = fighter(260, '#73b99b', 'P1', 1),
  p2 = fighter(740, '#d36763', 'BOT', -1),
  botPattern = { light: 0, heavy: 0, low: 0, grab: 0, dash: 0 };
// Criação dos lutadores e preparação de cada round.
function fighter(x, color, name, side, archetype = 'balanced') {
  const s = styles[archetype];
  return {
    x,
    y: FLOOR - 82,
    w: 43,
    h: 82,
    vx: 0,
    vy: 0,
    color,
    name,
    side,
    facing: side === 1 ? 1 : -1,
    hp: s.hp,
    maxHp: s.hp,
    onGround: true,
    attack: null,
    attackCooldown: 0,
    stun: 0,
    dash: 0,
    block: false,
    blockAge: 0,
    grabButtonDown: false,
    flash: 0,
    combo: 0,
    comboTimer: 0,
    lastAttack: '',
    aiTimer: 0,
    guard: 100,
    maxGuard: 100,
    guardRecover: 0,
    archetype,
  };
}
function playMahoragaWheel() {
  const wheel = document.getElementById('mahoraga-wheel');
  if (!wheel) return;
  wheel.classList.remove('hidden', 'spin');
  void wheel.offsetWidth;
  wheel.classList.add('spin');
  setTimeout(() => wheel.classList.add('hidden'), 1050);
}
function updateMahoragaRoundName() {
  if (mode === 'mahoraga')
    document.getElementById('opponent-name').textContent =
      `MAHORAGA · NÍVEL ${mahoragaRoundLevel}`;
}
function recordMahoragaCommand(command) {
  if (mode === 'mahoraga' && mahoragaSession[command] !== undefined) {
    mahoragaSession[command]++;
    MahoragaBrain.observe(command, mahoragaContext());
    renderMahoragaStatus();
  }
}
function mahoragaContext() {
  const dx = p2.x - p1.x,
    direction = dx < 0 ? -1 : dx > 0 ? 1 : 0;
  return {
    distance: Math.abs(dx) / 850,
    relativeX: dx / 850,
    playerHealth: p1.hp / p1.maxHp,
    opponentHealth: p2.hp / p2.maxHp,
    playerGrounded: p1.onGround,
    playerBlocking: p1.block,
    playerDashing: p1.dash > 0,
    closingSpeed: ((p1.vx - p2.vx) * direction) / 520,
  };
}
function observeMahoragaMovement(dir, blocking) {
  const command = blocking
    ? 'block'
    : dir < 0
      ? 'left'
      : dir > 0
        ? 'right'
        : '';
  if (
    command &&
    (command !== mahoragaLastObservedMovement || mahoragaObserveCooldown <= 0)
  ) {
    recordMahoragaCommand(command);
    mahoragaObserveCooldown = 0.38;
  }
  mahoragaLastObservedMovement = command;
}
function totalMahoragaMemory() {
  return Object.values(mahoragaMemory).reduce((sum, value) => sum + value, 0);
}
function mergeMahoragaMemory() {
  Object.keys(mahoragaDefaultMemory).forEach((command) => {
    mahoragaMemory[command] =
      (mahoragaMemory[command] || 0) + (mahoragaSession[command] || 0);
  });
  localStorage.setItem(
    'slukilla-mahoraga-memory',
    JSON.stringify(mahoragaMemory),
  );
  renderMahoragaStatus();
}
function renderMahoragaStatus() {
  const status = document.getElementById('mahoraga-status');
  if (!status) return;
  const samples = MahoragaBrain.samples;
  status.textContent = `MAHORAGA · REDE NEURAL: ${samples} OBSERVAÇÕES · RECORDE: NÍVEL ${mahoragaBestLevel}`;
  status.classList.toggle('hidden', mode !== 'mahoraga');
  const count = document.getElementById('adaptation-count');
  if (count) count.textContent = samples;
}
function resetRound() {
  const c = storyChapters[Math.min(storyPlayChapter, storyChapters.length - 1)],
    boss = mode === 'story' ? c : null,
    mahoraga = mode === 'mahoraga';
  updateMahoragaRoundName();
  if (mahoraga) playMahoragaWheel();
  p1 = fighter(260, styles[style].color, 'P1', 1, style);
  p2 = fighter(
    740,
    mahoraga ? '#9b87c9' : boss ? boss.color : '#d36763',
    mahoraga
      ? 'MAHORAGA'
      : mode === 'bot'
        ? difficulty === 'impossible'
          ? 'BOT · LEITURA'
          : 'BOT'
        : boss
          ? boss.enemy
          : mode === 'training'
            ? 'ALVO'
            : 'P2',
    -1,
    boss ? boss.archetype : 'balanced',
  );
  p1.grabButtonDown = pressed(bindings.grab);
  p2.grabButtonDown = pressed(controls[1].grab);
  if (boss && boss.boss === 'wall') {
    p2.guard = 125;
    p2.maxGuard = 125;
  }
  roundTime = 0;
  roundOver = false;
  particles = [];
  stats = { hits: 0, whiffs: 0, parries: 0, damage: 0 };
  document.getElementById('message').textContent =
    mode === 'training' ? 'treino livre' : 'prepare-se';
  document.getElementById('frame-data').textContent = 'aguardando';
  sfx('round');
}
function resetMatch() {
  setTouchControls(true);
  roundWins = [0, 0];
  ended = false;
  mahoragaSession = { ...mahoragaDefaultMemory };
  if (mode === 'mahoraga') {
    MahoragaBrain.flush();
    MahoragaBrain.resetSequence();
    mahoragaRoundLevel = 1;
    mahoragaObserveCooldown = 0;
    mahoragaLastObservedMovement = '';
  }
  document.getElementById('result').classList.add('hidden');
  if (mode === 'story')
    difficulty =
      storyChapters[Math.min(storyPlayChapter, storyChapters.length - 1)].diff;
  if (mode === 'mahoraga') difficulty = 'dificil';
  resetRound();
  document.getElementById('opponent-name').textContent =
    mode === 'bot'
      ? `BOT · ${diff[difficulty].label}`
      : mode === 'mahoraga'
        ? `MAHORAGA · NÍVEL ${mahoragaRoundLevel}`
        : mode === 'story'
          ? storyChapters[Math.min(storyPlayChapter, storyChapters.length - 1)]
              .enemy
          : mode === 'training'
            ? 'ALVO'
            : 'P2';
  document
    .getElementById('training-hud')
    .classList.toggle('hidden', mode !== 'training');
  document
    .getElementById('stats-hud')
    .classList.toggle('hidden', mode === 'training');
  document
    .getElementById('adaptation-hud')
    .classList.toggle('hidden', mode !== 'mahoraga');
  renderMahoragaStatus();
}
// Telas de história, menus, arenas e seleção do modo de jogo.
function storyIntro() {
  const c = storyChapters[Math.min(storyPlayChapter, storyChapters.length - 1)],
    r = document.getElementById('result');
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('match-ui').classList.add('hidden');
  setTouchControls(false);
  r.classList.remove('hidden');
  r.innerHTML = `<div class=\"story-camera ${c.scene}\"><div class=\"story-skyline\"></div><div class=\"story-moon\"></div><div class=\"camera-vignette\"></div><div class=\"camera-title\"><small>CAPÍTULO ${storyPlayChapter + 1} / ${storyChapters.length}</small><h2>${c.title}</h2><span>${c.location}</span><b>${c.enemy}</b></div></div>`;
  running = false;
  setTimeout(() => {
    r.classList.add('hidden');
    document.getElementById('match-ui').classList.remove('hidden');
    setTouchControls(true);
    running = true;
    resetMatch();
  }, 1350);
}
function renderMapSelection() {
  document
    .querySelectorAll('[data-map]')
    .forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.map) === selectedMap),
    );
}
function renderChapterMenu() {
  const list = document.getElementById('chapter-list');
  list.innerHTML = storyChapters
    .map((c, i) => {
      const unlocked = i <= Math.min(storyChapter, storyChapters.length - 1),
        complete = i < storyChapter;
      return unlocked
        ? `<button class=\"chapter-option ${complete ? 'complete' : ''}\" data-chapter=\"${i}\"><span>${complete ? '✓' : '○'} ${String(i + 1).padStart(2, '0')}</span><b>${c.title}</b><small>${c.enemy} · ${c.diff.toUpperCase()}</small></button>`
        : `<div class=\"chapter-option locked\"><span>🔒 ${String(i + 1).padStart(2, '0')}</span><b>${c.title}</b><small>CAPÍTULO BLOQUEADO</small></div>`;
    })
    .join('');
  list.querySelectorAll('[data-chapter]').forEach(
    (b) =>
      (b.onclick = () => {
        storyPlayChapter = Number(b.dataset.chapter);
        document.getElementById('chapter-menu').classList.add('hidden');
        storyIntro();
      }),
  );
}
function start(m) {
  mode = m;
  if (mode === 'story') {
    storyPlayChapter = Math.min(storyChapter, storyChapters.length - 1);
    document.getElementById('menu').classList.add('hidden');
    storyIntro();
    return;
  }
  running = true;
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('controls-menu').classList.add('hidden');
  document.getElementById('match-ui').classList.remove('hidden');
  setTouchControls(true);
  resetMatch();
}
function keyName(k) {
  return k.length === 1
    ? k.toUpperCase()
    : {
        arrowleft: '←',
        arrowright: '→',
        arrowup: '↑',
        arrowdown: '↓',
        space: 'ESPAÇO',
      }[k] || k.toUpperCase();
}
function renderKeys() {
  const el = document.getElementById('key-list');
  el.innerHTML = Object.keys(labels)
    .map(
      (a) =>
        `<div class="controls-row"><span>${labels[a]}</span><button data-action="${a}" class="${waitingAction === a ? 'waiting' : ''}">${waitingAction === a ? 'pressione...' : keyName(bindings[a])}</button></div>`,
    )
    .join('');
  document.querySelectorAll('#key-list button').forEach(
    (b) =>
      (b.onclick = () => {
        waitingAction = b.dataset.action;
        renderKeys();
      }),
  );
  document.getElementById('keys-summary').innerHTML =
    `P1: ${keyName(bindings.left)}/${keyName(bindings.right)} mover · ${keyName(bindings.light)} rápido · ${keyName(bindings.heavy)} forte · ${keyName(bindings.block)} defesa · <span class="hint">suas teclas ficam salvas neste navegador</span>`;
}
// Áudio procedural e configurações do jogo.
let audioCtx = null,
  audioEnabled = localStorage.getItem('slukilla-audio') !== 'off';
function initAudio() {
  try {
    audioCtx =
      audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}
function tone(freq, duration, type = 'sine', gain = 0.035, slide = 0) {
  initAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime,
    o = audioCtx.createOscillator(),
    g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (slide)
    o.frequency.linearRampToValueAtTime(
      Math.max(30, freq + slide),
      now + duration,
    );
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  o.connect(g).connect(audioCtx.destination);
  o.start(now);
  o.stop(now + duration + 0.02);
}
function sfx(name) {
  if (!audioEnabled) return;
  const sounds = {
    swing: [145, 0.08, 'sawtooth', 0.018, -55],
    heavy: [85, 0.14, 'square', 0.028, -35],
    hit: [72, 0.1, 'triangle', 0.055, 35],
    parry: [620, 0.16, 'sine', 0.045, 280],
    guard: [210, 0.12, 'square', 0.035, -80],
    break: [110, 0.28, 'sawtooth', 0.05, -70],
    dash: [260, 0.08, 'sawtooth', 0.018, 180],
    jump: [330, 0.09, 'sine', 0.018, 80],
    block: [180, 0.06, 'square', 0.015, 0],
    win: [440, 0.15, 'sine', 0.04, 180],
    lose: [180, 0.3, 'triangle', 0.035, -90],
    round: [300, 0.12, 'sine', 0.03, 80],
  };
  const a = sounds[name];
  if (a) tone(...a);
}
function renderAudio() {
  const b = document.getElementById('toggle-audio');
  if (b) {
    b.textContent = audioEnabled ? 'ATIVADO' : 'DESATIVADO';
    b.classList.toggle('off', !audioEnabled);
  }
}
function saveKeys() {
  localStorage.setItem('slukilla-bindings', JSON.stringify(bindings));
  renderKeys();
}
function pressed(k) {
  return keys.has(k) || touchKeys.has(k);
}
function setTouchControls(visible) {
  const controlsEl = document.getElementById('touch-controls');
  if (!controlsEl) return;
  controlsEl.classList.toggle('hidden', !visible);
  if (!visible) touchKeys.clear();
}
// Comandos do jogador, defesa e início dos golpes.
function beginAttack(p, type) {
  if (p.stun > 0 || p.attack || p.attackCooldown > 0 || p.dash > 0 || p.block)
    return;
  if (p === p1) recordMahoragaCommand(type);
  if (p === p1) sfx(type === 'heavy' ? 'heavy' : 'swing');
  else sfx(type === 'heavy' ? 'heavy' : 'swing');
  // Valores: duração total, preparação, janela ativa, dano base e alcance.
  const s = styles[p.archetype],
    base = {
      light: [0.34, 0.09, 0.09, 8, 59],
      heavy: [0.67, 0.25, 0.14, 18, 76],
      low: [0.48, 0.15, 0.1, 11, 62],
      grab: [0.5, 0.22, 0.09, 10, 44],
    }[type];
  const air = !p.onGround;
  p.attack = {
    type,
    t: 0,
    total: base[0] * s.recovery,
    wind: base[1] * s.recovery,
    active: base[2],
    damage: Math.round((base[3] + (air ? 2 : 0)) * s.damage),
    reach: base[4] * s.reach,
    air,
    done: false,
    hit: false,
  };
  p.attackCooldown =
    (type === 'heavy' ? 0.7 : type === 'grab' ? 0.52 : 0.4) * s.recovery;
  p.lastAttack = type;
  botPattern[type]++;
}
function playerInput(p, c, dt) {
  if (p === p1 && mode === 'mahoraga')
    mahoragaObserveCooldown = Math.max(0, mahoragaObserveCooldown - dt);
  const grabIsDown = pressed(c.grab);
  const grabJustPressed = grabIsDown && !p.grabButtonDown;
  p.grabButtonDown = grabIsDown;
  if (p.stun > 0) {
    p.block = false;
    return;
  }
  p.block = pressed(c.block);
  p.blockAge = p.block ? p.blockAge + dt : 0;
  const s = styles[p.archetype],
    dir = (pressed(c.right) ? 1 : 0) - (pressed(c.left) ? 1 : 0);
  if (p === p1 && mode === 'mahoraga') observeMahoragaMovement(dir, p.block);
  if (p.attack || p.dash > 0) return;
  if (dir) {
    p.vx = dir * 190 * s.speed;
    p.facing = dir;
  } else p.vx *= 0.72;
  if (pressed(c.jump) && p.onGround) {
    if (p === p1) recordMahoragaCommand('jump');
    p.vy = -415;
    p.onGround = false;
    sfx('jump');
  }
  if (pressed(c.light)) beginAttack(p, 'light');
  if (pressed(c.heavy)) beginAttack(p, 'heavy');
  if (pressed(c.low)) beginAttack(p, 'low');
  if (grabJustPressed) beginAttack(p, 'grab');
  if (pressed(c.dash) && p.dash <= 0) {
    if (p === p1) recordMahoragaCommand('dash');
    sfx('dash');
    p.dash = 0.16;
    p.vx = p.facing * 520 * s.speed;
    botPattern.dash++;
  }
}
// Usa a previsão da rede neural para escolher uma resposta do Mahoraga.
function mahoragaRespondToPrediction(ad) {
  if (MahoragaBrain.samples < 6 || p2.attack || p2.stun > 0) return false;
  const prediction = MahoragaBrain.predict(mahoragaContext());
  if (prediction.confidence < 0.28) return false;
  const responseChance = Math.min(
    0.86,
    0.18 + Math.max(0, prediction.confidence - 0.28) * 1.35,
  );
  if (Math.random() > responseChance) return false;
  const towardPlayer = p1.x > p2.x ? 1 : -1,
    canAttack = p2.attackCooldown <= 0 && p2.dash <= 0 && !p2.block,
    action = prediction.action;
  let responded = false;
  if (action === 'low') {
    if (p2.onGround) {
      p2.vy = -415;
      p2.onGround = false;
      responded = true;
    } else {
      p2.block = true;
      p2.blockAge = 0;
      responded = true;
    }
  } else if (action === 'grab') {
    p2.vx = (p2.x > p1.x ? 1 : -1) * 190;
    p2.block = false;
    responded = true;
  } else if (action === 'light' || action === 'heavy') {
    p2.block = true;
    p2.blockAge = 0;
    responded = true;
  } else if (action === 'block') {
    if (ad < 160 && canAttack) {
      beginAttack(p2, 'grab');
      responded = !!p2.attack;
    } else if (ad >= 160) {
      p2.vx = towardPlayer * 205;
      responded = true;
    }
  } else if (action === 'jump') {
    if (ad < 160 && canAttack) {
      beginAttack(p2, 'heavy');
      responded = !!p2.attack;
    } else {
      p2.vx = towardPlayer * 185;
      responded = true;
    }
  } else if (action === 'dash') {
    if (ad < 180) {
      p2.block = true;
      p2.blockAge = 0;
      responded = true;
    } else {
      p2.vx = towardPlayer * 210;
      responded = true;
    }
  } else if (action === 'left' || action === 'right') {
    const movesToward =
      (action === 'right' && p1.x < p2.x) || (action === 'left' && p1.x > p2.x);
    if (movesToward && ad < 165 && canAttack) {
      beginAttack(p2, 'low');
      responded = !!p2.attack;
    } else {
      p2.vx = towardPlayer * 205;
      responded = true;
    }
  }
  if (responded) {
    document.getElementById('adaptation-copy').textContent =
      `REDE PREVIU ${action.toUpperCase()} · ${Math.round(prediction.confidence * 100)}%`;
  }
  return responded;
}
function botThink(dt) {
  const d = diff[difficulty],
    dx = p1.x - p2.x,
    ad = Math.abs(dx),
    boss =
      mode === 'story'
        ? storyChapters[Math.min(storyPlayChapter, storyChapters.length - 1)]
            .boss
        : mode === 'mahoraga'
          ? 'mahoraga'
          : 'standard';
  p2.facing = dx > 0 ? 1 : -1;
  p2.aiTimer -= dt;
  if (p2.stun > 0) return;
  const read =
      botPattern.light + botPattern.heavy + botPattern.low + botPattern.grab,
    habit = read ? botPattern.light / read : 0;
  const pressure =
    boss === 'rush'
      ? d.pressure * 1.35
      : boss === 'wall'
        ? d.pressure * 0.8
        : d.pressure;
  const reaction =
    boss === 'reader'
      ? d.reaction * 0.72
      : boss === 'master'
        ? d.reaction * 0.58
        : d.reaction;
  if (p1.attack && ad < 170 && !p2.attack) {
    const defend =
      boss === 'reader'
        ? 0.88
        : boss === 'wall'
          ? 0.72
          : boss === 'master'
            ? 0.78
            : d.attack;
    if (Math.random() < defend) {
      p2.blockAge = 0;
      p2.block = true;
      if (p1.attack.type === 'grab' && Math.random() < 0.82) {
        p2.vx = -p1.facing * 160;
        p2.block = false;
      } else if (boss === 'reader' && ad < 110) {
        p2.blockAge = 0.08;
      }
      return;
    }
  }
  if (p2.aiTimer > 0) return;
  p2.aiTimer = reaction + Math.random() * 0.1;
  p2.block = false;
  if (boss === 'mahoraga' && mahoragaRespondToPrediction(ad)) return;
  if (boss === 'wall' && ad < 150 && Math.random() < 0.52) {
    p2.block = true;
    p2.blockAge = 0;
    if (p1.block && ad < 100 && Math.random() < 0.7) beginAttack(p2, 'grab');
    return;
  }
  if (
    boss === 'reader' &&
    !p1.attack &&
    p1.lastAttack &&
    ad < 145 &&
    Math.random() < 0.72
  ) {
    beginAttack(p2, 'heavy');
    return;
  }
  if (boss === 'master' && p1.dash > 0 && ad < 210) {
    p2.vx = -p1.facing * 150;
    beginAttack(p2, habit > 0.38 ? 'low' : 'heavy');
    return;
  }
  if (p1.dash > 0 && ad < 180 && p2.dash <= 0) {
    p2.vx = -p1.facing * 120;
    beginAttack(p2, 'heavy');
    return;
  }
  if (p1.block && ad < 100 && Math.random() < pressure) {
    beginAttack(
      p2,
      boss === 'wall' ? 'grab' : Math.random() < 0.55 ? 'grab' : 'low',
    );
    return;
  }
  if (
    ad < 82 &&
    Math.random() <
      (boss === 'rush' ? 0.82 : boss === 'master' ? 0.72 : d.attack)
  ) {
    const type =
      boss === 'rush'
        ? Math.random() < 0.52
          ? 'light'
          : Math.random() < 0.7
            ? 'low'
            : 'heavy'
        : boss === 'wall'
          ? 'heavy'
          : habit > 0.5
            ? 'heavy'
            : Math.random() < 0.25
              ? 'grab'
              : 'light';
    beginAttack(p2, type);
    return;
  }
  if (ad < 125 && Math.random() < pressure * 0.5) {
    p2.vx = (dx > 0 ? 1 : -1) * (boss === 'rush' ? 230 : 170);
    return;
  }
  if (ad > 140) p2.vx = (dx > 0 ? 1 : -1) * (boss === 'rush' ? 245 : 205);
  else p2.vx *= 0.35;
  if ((p2.x < 95 || p2.x > 865) && ad < 230 && Math.random() < pressure) {
    p2.dash = 0.16;
    p2.vx = (dx > 0 ? 1 : -1) * (boss === 'rush' ? 570 : 520);
    sfx('dash');
  }
}
// Física, colisões e aplicação de dano.
function updateFighter(p, op, dt) {
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.stun > 0) p.stun -= dt;
  if (p.guardRecover > 0) p.guardRecover -= dt;
  else if (!p.block && !p.attack && p.stun <= 0)
    p.guard = Math.min(p.maxGuard, p.guard + 18 * dt);
  if (p.dash > 0) p.dash -= dt;
  if (p.flash > 0) p.flash -= dt;
  if (p.comboTimer > 0) p.comboTimer -= dt;
  else p.combo = 0;
  if (p.attack) {
    p.attack.t += dt;
    if (
      p.attack.t > p.attack.wind &&
      p.attack.t < p.attack.wind + p.attack.active &&
      !p.attack.done
    ) {
      p.attack.done = true;
      hitCheck(p, op);
    }
  }
  if (!p.attack && !p.dash) p.vx *= 0.9;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vy += 1050 * dt;
  if (p.y >= FLOOR - p.h) {
    p.y = FLOOR - p.h;
    p.vy = 0;
    p.onGround = true;
  } else p.onGround = false;
  p.x = Math.max(35, Math.min(W - 35 - p.w, p.x));
  if (p.attack && p.attack.t > p.attack.total) {
    if (p === p1 && !p.attack.hit) stats.whiffs++;
    p.attack = null;
  }
  if (Math.abs(p.vx) < 3 && !p.attack) p.vx = 0;
}
function hitBox(att) {
  const a = att.attack,
    y = a.type === 'low' ? att.y + 45 : att.y + 16;
  return {
    x: att.facing > 0 ? att.x + att.w : att.x - a.reach,
    y,
    w: a.reach,
    h: a.type === 'low' ? 27 : 48,
  };
}
function hitCheck(att, def) {
  const a = att.attack,
    box = hitBox(att);
  if (!overlap(box, def) || def.dash > 0) return;
  a.hit = true;
  if (a.type === 'grab' && def.block) {
    const wasParried = def.blockAge < 0.15;
    att.stun = wasParried ? 0.55 : 0.25;
    att.attack = null;
    att.vx = -att.facing * (wasParried ? 160 : 120);
    if (wasParried) {
      stats.parries++;
      sfx('parry');
      burst(att.x + att.w / 2, att.y + 30, '#e7d39a', 15);
      document.getElementById('frame-data').textContent =
        'PARRY · AGARRÃO PUNIDO';
    } else {
      def.vx = att.facing * 35;
      sfx('guard');
      burst(def.x + def.w / 2, def.y + 35, '#e7d39a', 12);
      document.getElementById('frame-data').textContent =
        'AGARRÃO DEFENDIDO';
    }
    return;
  }
  let dmg = a.damage;
  if (def.block && a.type !== 'grab') {
    if (def.blockAge < 0.15) {
      att.stun = 0.55;
      att.vx = -att.facing * 100;
      stats.parries++;
      sfx('parry');
      burst(def.x + def.w / 2, def.y + 30, '#e7d39a', 15);
      document.getElementById('frame-data').textContent = 'PARRY · + vantagem';
      return;
    }
    const guardDamage = a.type === 'heavy' ? 28 : a.type === 'low' ? 16 : 10;
    def.guard = Math.max(0, def.guard - guardDamage);
    def.guardRecover = 1.15;
    dmg = Math.round(dmg * 0.18);
    def.vx = att.facing * 55;
    sfx('guard');
    if (def.guard <= 0) {
      sfx('break');
      def.stun = 0.82;
      def.vx = att.facing * 260;
      burst(def.x + def.w / 2, def.y + 30, '#f0c86e', 22);
      document.getElementById('message').textContent =
        `${def.name} · GUARD BREAK`;
    }
  } else {
    def.stun = a.type === 'heavy' ? 0.42 : 0.22;
    def.vx = att.facing * (a.type === 'heavy' ? 235 : 145);
    att.combo = att.comboTimer > 0 ? att.combo + 1 : 1;
    att.comboTimer = 0.85;
    sfx('hit');
    burst(def.x + def.w / 2, def.y + 30, att.color, 10);
    if (att === p1) {
      stats.hits++;
      stats.damage += dmg;
    }
    document.getElementById('frame-data').textContent =
      `${a.type.toUpperCase()} · ${Math.round(a.total * 60)}f`;
  }
  def.hp = Math.max(0, def.hp - dmg);
  def.flash = 0.12;
}
function overlap(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}
function burst(x, y, c, n) {
  for (let i = 0; i < n; i++)
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 210,
      vy: (Math.random() - 0.5) * 210,
      life: 0.35,
      c,
    });
}
function updateParticles(dt) {
  particles.forEach((q) => {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 250 * dt;
    q.life -= dt;
  });
  particles = particles.filter((q) => q.life > 0);
}
// Desenho da arena, HUD e personagens no canvas.
function drawFighter(p) {
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
  ctx.scale(p.facing, 1);
  if (p.flash > 0) ctx.globalAlpha = 0.45;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0b1117';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-8, 25);
  ctx.lineTo(-14, 42);
  ctx.moveTo(8, 25);
  ctx.lineTo(15, 42);
  ctx.stroke();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-8, 25);
  ctx.lineTo(-14, 42);
  ctx.moveTo(8, 25);
  ctx.lineTo(15, 42);
  ctx.stroke();
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(-17, -15);
  ctx.lineTo(17, -15);
  ctx.lineTo(13, 29);
  ctx.lineTo(-13, 29);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0b1117';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#e0d7c3';
  ctx.beginPath();
  ctx.arc(0, -29, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0b1117';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#10161a';
  ctx.beginPath();
  ctx.arc(0, -34, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (p.block) {
    ctx.moveTo(13, -3);
    ctx.lineTo(29, -19);
  } else if (p.attack) {
    ctx.moveTo(12, -3);
    ctx.lineTo(p.attack.type === 'heavy' ? 54 : 43, -8);
  } else {
    ctx.moveTo(13, -4);
    ctx.lineTo(29, 10);
  }
  ctx.stroke();
  ctx.fillStyle =
    p.attack && p.attack.type === 'heavy'
      ? '#d9b466'
      : p.attack && p.attack.type === 'low'
        ? '#8ca8d3'
        : '#d9d6af';
  if (p.attack) {
    ctx.beginPath();
    ctx.arc(p.attack.type === 'heavy' ? 54 : 43, -8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.block) {
    ctx.strokeStyle = '#d8c17d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(20, -4, 32, -1.1, 1.1);
    ctx.stroke();
  }
  ctx.restore();
  if (
    hitboxes &&
    p.attack &&
    p.attack.t > p.attack.wind &&
    p.attack.t < p.attack.wind + p.attack.active
  ) {
    const b = hitBox(p);
    ctx.strokeStyle = '#ff6d6d';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }
  if (p.combo > 1) {
    ctx.fillStyle = '#e4cb86';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${p.combo} HIT`, p.x - 3, p.y - 35);
  }
}
function drawArenaBackground() {
  const chapter =
    mode === 'story' ? Math.min(storyPlayChapter, 3) : selectedMap;
  const themes = [
    {
      top: '#080f27',
      mid: '#16274b',
      bottom: '#392b3b',
      building: '#10192d',
      window: '#d8b96a',
      floor: '#222938',
      edge: '#30384a',
      moon: '#f5e8b5',
    },
    {
      top: '#071a28',
      mid: '#124458',
      bottom: '#173b45',
      building: '#0c2633',
      window: '#68d1c5',
      floor: '#1d3035',
      edge: '#345b5d',
      moon: '#a9dfd4',
    },
    {
      top: '#1b1228',
      mid: '#51304c',
      bottom: '#8b5148',
      building: '#241b2f',
      window: '#e7ae67',
      floor: '#292532',
      edge: '#5a4651',
      moon: '#e6ba83',
    },
    {
      top: '#040817',
      mid: '#101f43',
      bottom: '#293b69',
      building: '#0b142d',
      window: '#f0d48a',
      floor: '#202a40',
      edge: '#41516e',
      moon: '#f7edbd',
    },
  ][chapter];
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, themes.top);
  sky.addColorStop(0.58, themes.mid);
  sky.addColorStop(1, themes.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const starOffset = chapter * 17;
  for (let i = 0; i < 42; i++) {
    const sx = (i * 83 + 31 + starOffset) % W,
      sy = (i * 47 + 19 + chapter * 11) % 260;
    ctx.fillStyle = i % 5 === 0 ? themes.window : '#b7c9e8';
    ctx.globalAlpha = i % 4 === 0 ? 0.9 : 0.55;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  if (chapter === 2) {
    ctx.fillStyle = '#e6ba83';
    ctx.shadowColor = '#e6ba8366';
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.arc(790, 145, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    const moonSize = chapter === 3 ? 68 : chapter === 1 ? 35 : 43;
    const mx = chapter === 3 ? 760 : 790,
      my = chapter === 3 ? 125 : chapter === 1 ? 105 : 112;
    ctx.fillStyle = themes.moon;
    ctx.shadowColor = themes.moon;
    ctx.shadowBlur = chapter === 3 ? 42 : 28;
    ctx.beginPath();
    ctx.arc(mx, my, moonSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (chapter !== 1) {
      ctx.fillStyle = themes.mid;
      ctx.beginPath();
      ctx.arc(mx + 15, my - 14, moonSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = themes.building;
  for (let x = -20; x < W + 80; x += 92) {
    const bh = 80 + Math.abs((x * 13 + chapter * 37) % 90);
    ctx.fillRect(x, FLOOR - 75 - bh, 74, bh + 75);
    ctx.fillStyle = themes.window;
    for (let wy = FLOOR - 63 - bh; wy < FLOOR - 25; wy += 20) {
      ctx.fillRect(x + 14, wy, 6, 8);
      ctx.fillRect(x + 39, wy + 5, 6, 8);
    }
    ctx.fillStyle = themes.building;
  }
  if (chapter === 1) {
    ctx.strokeStyle = '#77d8ce44';
    ctx.lineWidth = 2;
    for (let x = -100; x < W + 100; x += 31) {
      ctx.beginPath();
      ctx.moveTo(x, 120 + (x % 70));
      ctx.lineTo(x + 14, 360);
      ctx.stroke();
    }
  }
  if (chapter === 2) {
    ctx.fillStyle = '#1b1727';
    for (let x = 75; x < W; x += 190) {
      ctx.fillRect(x, FLOOR - 190, 24, 190);
      ctx.fillRect(x - 9, FLOOR - 205, 42, 18);
    }
  }
  ctx.fillStyle = themes.floor;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = themes.edge;
  ctx.fillRect(0, FLOOR, W, 8);
  ctx.strokeStyle =
    chapter === 1 ? '#4c7775' : chapter === 2 ? '#66505d' : '#596579';
  for (let x = 0; x < W; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR + 8);
    ctx.lineTo(x - 110, H);
    ctx.stroke();
  }
}
function draw() {
  drawArenaBackground();
  ctx.fillStyle = '#d4c292';
  ctx.font = '11px monospace';
  ctx.fillText(
    mode === 'training'
      ? 'MODO TREINO · TESTE SEU TIMING'
      : mapOptions[
          mode === 'story' ? Math.min(storyPlayChapter, 3) : selectedMap
        ].label,
    W / 2 - 100,
    105,
  );
  ctx.strokeStyle = '#b29d68';
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(70, FLOOR);
  ctx.lineTo(930, FLOOR);
  ctx.stroke();
  ctx.setLineDash([]);
  drawFighter(p1);
  drawFighter(p2);
  particles.forEach((q) => {
    ctx.globalAlpha = Math.max(0, q.life / 0.35);
    ctx.fillStyle = q.c;
    ctx.fillRect(q.x, q.y, 4, 4);
    ctx.globalAlpha = 1;
  });
  document.querySelector('.bar.p1 i').style.width =
    `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`;
  document.querySelector('.bar.p2 i').style.width =
    `${Math.max(0, (p2.hp / p2.maxHp) * 100)}%`;
  document.querySelector('.guard.p1 i').style.width =
    `${Math.max(0, (p1.guard / p1.maxGuard) * 100)}%`;
  document.querySelector('.guard.p2 i').style.width =
    `${Math.max(0, (p2.guard / p2.maxGuard) * 100)}%`;
  document.querySelector('.guard.p1').className =
    `guard p1 ${p1.guard < 25 ? 'danger' : p1.guard < 55 ? 'low' : ''}`;
  document.querySelector('.guard.p2').className =
    `guard p2 ${p2.guard < 25 ? 'danger' : p2.guard < 55 ? 'low' : ''}`;
  document.getElementById('rounds').textContent =
    mode === 'training'
      ? '∞ — ∞'
      : mode === 'mahoraga'
        ? `VITÓRIAS ${roundWins[0]}`
        : `${roundWins[0]} — ${roundWins[1]}`;
  document.getElementById('hits-stat').textContent = stats.hits;
  document.getElementById('whiffs-stat').textContent = stats.whiffs;
  document.getElementById('parry-stat').textContent = stats.parries;
  document.getElementById('damage-stat').textContent = stats.damage;
}
// Progressão dos rounds, tela de fim de run e loop principal.
function roundFinish(winner) {
  if (roundOver || mode === 'training') return;
  sfx(winner === p1 ? 'round' : 'lose');
  roundOver = true;
  const wi = winner === p1 ? 0 : 1;
  roundWins[wi]++;
  if (mode === 'mahoraga') {
    MahoragaBrain.flush();
    if (winner === p1) {
      mahoragaRoundLevel++;
      updateMahoragaRoundName();
      document.getElementById('message').textContent =
        `ROUND VENCIDO · PRÓXIMO NÍVEL ${mahoragaRoundLevel}`;
      setTimeout(resetRound, 900);
    } else finish(winner);
    return;
  }
  if (roundWins[wi] >= 2) {
    finish(winner);
    return;
  }
  document.getElementById('message').textContent =
    `${winner.name} venceu o round`;
  setTimeout(resetRound, 900);
}
function finish(winner) {
  ended = true;
  setTouchControls(false);
  sfx(winner === p1 ? 'win' : 'lose');
  const r = document.getElementById('result');
  r.classList.remove('hidden');
  if (mode === 'mahoraga') {
    MahoragaBrain.flush();
    mergeMahoragaMemory();
    mahoragaBestLevel = Math.max(mahoragaBestLevel, mahoragaRoundLevel);
    localStorage.setItem(
      'slukilla-mahoraga-best-level',
      String(mahoragaBestLevel),
    );
    renderMahoragaStatus();
    r.innerHTML = `<div class="result-card"><small>FIM DA RUN · MAHORAGA</small><h2>RUN ENCERRADA</h2><p>Você chegou ao nível ${mahoragaRoundLevel}. A rede neural guardou o aprendizado neste navegador.</p><div class="metrics">NÍVEL ALCANÇADO: ${mahoragaRoundLevel}<br>ROUNDS VENCIDOS: ${roundWins[0]}<br>RECORDE HISTÓRICO: NÍVEL ${mahoragaBestLevel}<br>AMOSTRAS DA REDE: ${MahoragaBrain.samples}<br>COMANDOS LIDOS: ${totalMahoragaMemory()}</div><button id="again">NOVA RUN</button><button id="to-menu">MENU</button></div>`;
    document.getElementById('again').onclick = resetMatch;
    document.getElementById('to-menu').onclick = () => {
      r.classList.add('hidden');
      setTouchControls(false);
      document.getElementById('match-ui').classList.add('hidden');
      document.getElementById('menu').classList.remove('hidden');
      running = false;
    };
    return;
  }
  if (mode === 'story' && winner === p1) {
    storyChapter = Math.max(
      storyChapter,
      Math.min(storyPlayChapter + 1, storyChapters.length),
    );
    localStorage.setItem('slukilla-story-chapter', String(storyChapter));
    const done = storyChapter >= storyChapters.length;
    r.innerHTML = `<div class="result-card story-card"><small>${done ? 'CAMPANHA CONCLUÍDA' : 'CAPÍTULO CONCLUÍDO'}</small><h2>${done ? 'SLUKILLA' : storyChapters[storyPlayChapter].title}</h2><p>${done ? 'Você venceu todos os duelos sob a lua.' : 'O próximo adversário já está esperando.'}</p><button id="story-next">${done ? 'JOGAR NOVAMENTE' : 'PRÓXIMO CAPÍTULO'}</button><button id="to-menu">MENU</button></div>`;
    document.getElementById('story-next').onclick = () => {
      if (done) {
        storyPlayChapter = 0;
      } else {
        storyPlayChapter = Math.min(
          storyPlayChapter + 1,
          storyChapters.length - 1,
        );
      }
      r.classList.add('hidden');
      storyIntro();
    };
    document.getElementById('to-menu').onclick = () => {
      r.classList.add('hidden');
      setTouchControls(false);
      document.getElementById('match-ui').classList.add('hidden');
      document.getElementById('menu').classList.remove('hidden');
      running = false;
    };
    return;
  }
  r.innerHTML = `<div class="result-card"><h2>${winner.name} VENCEU</h2><p>${mode === 'bot' ? 'Cada erro deixa uma leitura para o próximo duelo.' : 'Duelo encerrado.'}</p><div class="metrics">ACERTES: ${stats.hits}<br>PARRIES: ${stats.parries}<br>DANO CAUSADO: ${stats.damage}<br>ERROS: ${stats.whiffs}</div><button id="again">REMATCH</button><button id="to-menu">MENU</button></div>`;
  document.getElementById('again').onclick = resetMatch;
  document.getElementById('to-menu').onclick = () => {
    r.classList.add('hidden');
    document.getElementById('match-ui').classList.add('hidden');
    document.getElementById('menu').classList.remove('hidden');
    running = false;
  };
}
function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.04);
  last = t;
  if (running && !ended && !roundOver) {
    roundTime += dt;
    if (mode === 'bot' || mode === 'story' || mode === 'mahoraga') botThink(dt);
    playerInput(p1, bindings, dt);
    if (mode === 'local') playerInput(p2, controls[1], dt);
    updateFighter(p1, p2, dt);
    updateFighter(p2, p1, dt);
    updateParticles(dt);
    if (mode === 'training') {
      p2.hp = p2.maxHp;
      if (p2.stun < 0) p2.stun = 0;
    }
    if (p1.hp <= 0) roundFinish(p2);
    if (p2.hp <= 0) roundFinish(p1);
    if (!roundOver)
      document.getElementById('message').textContent =
        mode === 'training'
          ? `${roundTime.toFixed(1)}s · ${p1.combo > 1 ? p1.combo + ' HIT' : ''}`
          : `${roundTime.toFixed(1)}s · ${p1.combo > 1 ? p1.combo + ' HIT' : ''}`;
  }
  draw();
  requestAnimationFrame(loop);
}
window.addEventListener('pointerdown', initAudio);
window.addEventListener('keydown', (e) => {
  initAudio();
  const k = e.key.toLowerCase();
  if (waitingAction) {
    e.preventDefault();
    bindings[waitingAction] = k;
    waitingAction = null;
    saveKeys();
    return;
  }
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', '/'].includes(k))
    e.preventDefault();
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
document.querySelectorAll('[data-touch]').forEach((button) => {
  const action = button.dataset.touch;
  const press = (event) => {
    event.preventDefault();
    initAudio();
    if (button.setPointerCapture && event.pointerId !== undefined)
      button.setPointerCapture(event.pointerId);
    touchKeys.add(bindings[action]);
  };
  const release = (event) => {
    event.preventDefault();
    touchKeys.delete(bindings[action]);
  };
  button.addEventListener('pointerdown', press);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('pointerleave', release);
  button.addEventListener('lostpointercapture', release);
});
document.querySelectorAll('[data-mode]').forEach(
  (b) =>
    (b.onclick = () => {
      mode = b.dataset.mode;
      document
        .querySelectorAll('[data-mode]')
        .forEach((x) => x.classList.toggle('active', x === b));
      document
        .getElementById('difficulty-wrap')
        .classList.toggle('hidden', mode !== 'bot');
      document.getElementById('start-match').textContent =
        mode === 'story'
          ? 'COMEÇAR HISTÓRIA'
          : mode === 'mahoraga'
            ? 'ENFRENTAR MAHORAGA'
            : 'COMEÇAR DUELO';
      document
        .getElementById('open-chapters')
        .classList.toggle('hidden', mode !== 'story');
      renderMahoragaStatus();
    }),
);
document.querySelectorAll('[data-diff]').forEach(
  (b) =>
    (b.onclick = () => {
      difficulty = b.dataset.diff;
      document
        .querySelectorAll('[data-diff]')
        .forEach((x) => x.classList.toggle('active', x === b));
    }),
);
document.getElementById('start-match').onclick = () => start(mode);
document.getElementById('open-chapters').onclick = () => {
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('chapter-menu').classList.remove('hidden');
  renderChapterMenu();
};
document.getElementById('close-chapters').onclick = () => {
  document.getElementById('chapter-menu').classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
};
document.getElementById('open-credits').onclick = () => {
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('credits-menu').classList.remove('hidden');
};
const closeCredits = () => {
  document.getElementById('credits-menu').classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
};
document.getElementById('close-credits').onclick = closeCredits;
document.getElementById('close-credits-bottom').onclick = closeCredits;
document.getElementById('open-controls').onclick = () => {
  document.getElementById('controls-menu').classList.remove('hidden');
  renderKeys();
  renderAudio();
  renderMapSelection();
};
document.getElementById('close-controls').onclick = () =>
  document.getElementById('controls-menu').classList.add('hidden');
document.querySelectorAll('[data-map]').forEach(
  (b) =>
    (b.onclick = () => {
      selectedMap = Number(b.dataset.map);
      localStorage.setItem('slukilla-map', String(selectedMap));
      renderMapSelection();
    }),
);
document.getElementById('toggle-audio').onclick = () => {
  audioEnabled = !audioEnabled;
  localStorage.setItem('slukilla-audio', audioEnabled ? 'on' : 'off');
  renderAudio();
  if (audioEnabled) sfx('round');
};
document.getElementById('reset-keys').onclick = () => {
  bindings = { ...defaultKeys };
  saveKeys();
};
document.getElementById('restart').onclick = resetMatch;
document.getElementById('back').onclick = () => {
  running = false;
  setTouchControls(false);
  document.getElementById('match-ui').classList.add('hidden');
  document.getElementById('menu').classList.remove('hidden');
};
document.getElementById('toggle-hitboxes').onclick = () => {
  hitboxes = !hitboxes;
  document.getElementById('hitbox-state').textContent = hitboxes ? 'ON' : 'OFF';
};
document.getElementById('reset-position').onclick = () => {
  p1.x = 260;
  p2.x = 740;
  p1.vx = p2.vx = 0;
};
renderKeys();
renderAudio();
renderMapSelection();
renderMahoragaStatus();
requestAnimationFrame(loop);
