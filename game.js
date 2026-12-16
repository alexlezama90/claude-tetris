'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - azul pálido
  '#ffb74d', // L - orange
  '#eceff1', // comodín (lo crea el power-up Tinte; no es una pieza)
  '#f06292', // + (pentominó)
  '#a1887f', // U (pentominó)
  '#4db6ac', // Y (pentominó)
  '#7986cb', // 1×1 (premio tras un Tetris)
  '#ff8a65', // 3×3 hueca (reto)
  '#78909c', // basura (modo Basura; no es una pieza)
];

// Valores de celda del tablero que no son piezas.
const WILDCARD = 8;
const GARBAGE = 14;
// Las celdas "invisibles" (modo Invisibles) guardan su valor + HIDDEN; se
// siguen comportando igual pero no se dibujan. `base()` quita ese desplazamiento.
const HIDDEN = 100;
const base = v => v % HIDDEN;

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  null,                                        // 8: comodín, no es una pieza
  [[0,9,0],[9,9,9],[0,9,0]],                  // 9: +
  [[10,0,10],[10,10,10],[0,0,0]],             // 10: U
  [[0,11,0,0],[11,11,11,11],[0,0,0,0],[0,0,0,0]], // 11: Y
  [[12]],                                      // 12: 1×1
  [[13,13,13],[13,0,13],[13,13,13]],          // 13: 3×3 hueca
  null,                                        // 14: basura, no es una pieza
];

// Piezas estándar (1–7) y no estándar. Las no estándar salen ocasionalmente;
// la 1×1 solo como premio tras limpiar 4 líneas de golpe.
const STANDARD_TYPES = 7;
const SINGLE = 12;
const EXTRA_TYPES = [9, 10, 11, 13];
const EXTRA_CHANCE = 0.1;
const T_TYPE = 3;

// Puntuación
const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const LINE_NAMES = ['', 'SENCILLO', 'DOBLE', 'TRIPLE', 'TETRIS'];
const B2B_FACTOR = 1.5;
const PERFECT_CLEAR = 2000;

// Power-ups: cada POWER_EVERY líneas, la siguiente pieza generada es un bloque
// especial de 1×1 que, al aterrizar, aplica su efecto en lugar de fijarse.
const POWER_EVERY = 5;
const FREEZE_MS = 5000;
const POWERS = {
  bomb:      { icon: '💣', color: '#ff7043', name: 'BOMBA' },
  lightning: { icon: '⚡', color: '#fdd835', name: 'RAYO' },
  tint:      { icon: '🎨', color: '#ab47bc', name: 'TINTE' },
  gravity:   { icon: '⬇',  color: '#5c6bc0', name: 'GRAVEDAD' },
  freeze:    { icon: '❄',  color: '#4fc3f7', name: 'CONGELAR' },
};

// Habilidades: la barra se llena con las líneas y activarla (tecla E) las gasta todas.
const ENERGY_MAX = 100;
const ENERGY_PER_LINE = 12;
const SLOW_MS = 10000;
const SLOW_FACTOR = 3;
const PREVIEW_COUNT = 4; // además de NEXT: en total se ven 5 piezas
const ABILITIES = ['preview', 'swap', 'slow', 'undo', 'hold']; // teclas 1–5
const ABILITY_NAMES = {
  preview: 'PRÓXIMAS 5',
  swap: 'PIEZA CAMBIADA',
  slow: 'TIEMPO LENTO',
  undo: 'DESHACER',
  hold: 'HOLD EXTRA',
};

// Modos de juego. Todos los tiempos en ms.
const MODES = {
  classic:   { desc: 'Sin objetivo: puntúa todo lo que puedas.' },
  sprint:    { desc: 'Limpia 40 líneas en 2:00.', goalLines: 40, timeLimit: 120000 },
  garbage:   { desc: 'Sobrevive 2:00: sube una fila de basura cada 10 s.', survive: 120000, garbageEvery: 10000 },
  fixed:     { desc: 'Limpia 20 líneas con el tablero ya lleno de bloques.', goalLines: 20, prefill: 6 },
  invisible: { desc: 'Limpia 10 líneas: las piezas se vuelven invisibles al fijarse.', goalLines: 10, hidePieces: true },
  reverse:   { desc: 'Limpia 30 líneas: desde el nivel 2 la rotación se invierte.', goalLines: 30, reverseFromLevel: 2 },
};
const FLASH_MS = 350;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const previewCanvas = document.getElementById('preview-canvas');
const previewCtx = previewCanvas.getContext('2d');
const previewSection = document.getElementById('preview-section');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const comboEl = document.getElementById('combo');
const energyEl = document.getElementById('energy');
const energyFill = document.getElementById('energy-fill');
const energyHint = document.getElementById('energy-hint');
const modeSelect = document.getElementById('mode-select');
const modeDesc = document.getElementById('mode-desc');
const objectiveEl = document.getElementById('objective');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const abilityMenu = document.getElementById('ability-menu');
const abilityButtons = document.querySelectorAll('[data-ability]');

let gridColor = '#22222e';
let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let pendingPower, pendingSingle, nextPowerAt, freezeLeft, notice;
let combo, b2b, lastMoveRotate, flashes;
let hold, holdUsed, upcoming, energy, slowLeft, snapshot, menuOpen;
let modeId = 'classic';
let elapsed, garbageAccum;

// ---------- Sonido (WebAudio, sin ficheros) ----------

let audioCtx = null;
let muted = false;

function unlockAudio() {
  if (!audioCtx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(freq, dur, type = 'square', delay = 0, vol = 0.04) {
  if (muted || !audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

function sfx(name, n = 1) {
  switch (name) {
    case 'lock':    tone(160, 0.05, 'triangle'); break;
    case 'hold':    tone(520, 0.05); tone(390, 0.06, 'square', 0.05); break;
    case 'clear':   for (let i = 0; i < n; i++) tone(440 + i * 110 + n * 20, 0.09, 'square', i * 0.07); break;
    case 'combo':   tone(330 + n * 70, 0.12, 'sawtooth', 0.12); break;
    case 'tetris':  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'square', i * 0.07)); break;
    case 'tspin':   tone(392, 0.1); tone(784, 0.16, 'square', 0.09); break;
    case 'perfect': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.09, 0.06)); break;
    case 'power':   tone(700, 0.08, 'sawtooth'); tone(900, 0.12, 'sawtooth', 0.07); break;
    case 'ability': [392, 523, 659].forEach((f, i) => tone(f, 0.1, 'triangle', i * 0.06)); break;
    case 'garbage': tone(110, 0.15, 'sawtooth'); break;
    case 'win':     [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.12, 0.06)); break;
    case 'over':    [330, 262, 196, 147].forEach((f, i) => tone(f, 0.22, 'sawtooth', i * 0.15)); break;
  }
}

// ---------- Piezas ----------

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

// Copia de una pieza en su estado inicial (sin rotar y arriba del todo).
function freshPiece(piece) {
  if (piece.power) return { ...piece, shape: [[1]], x: Math.floor(COLS / 2), y: 0 };
  return makePiece(piece.type);
}

function randomPiece() {
  return makePiece(Math.floor(Math.random() * STANDARD_TYPES) + 1);
}

// Elige la siguiente pieza. Prioridad: power-up pendiente, premio 1×1 pendiente,
// pieza no estándar ocasional y, si no, una estándar.
function nextPiece() {
  if (pendingPower) {
    pendingPower = false;
    return powerPiece();
  }
  if (pendingSingle) {
    pendingSingle = false;
    return makePiece(SINGLE);
  }
  if (Math.random() < EXTRA_CHANCE) {
    return makePiece(EXTRA_TYPES[Math.floor(Math.random() * EXTRA_TYPES.length)]);
  }
  return randomPiece();
}

function powerPiece() {
  const keys = Object.keys(POWERS);
  const power = keys[Math.floor(Math.random() * keys.length)];
  const piece = { type: 0, power, icon: POWERS[power].icon, shape: [[1]], x: Math.floor(COLS / 2), y: 0 };
  if (power === 'lightning') {
    // Un rayo limpia la fila o la columna donde aterriza (se decide al crearlo).
    piece.axis = Math.random() < 0.5 ? 'row' : 'col';
    piece.icon = piece.axis === 'row' ? '↔' : '↕';
  }
  return piece;
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function rotateCCW(shape) {
  return rotateCW(rotateCW(rotateCW(shape)));
}

function rotationReversed() {
  const from = MODES[modeId].reverseFromLevel;
  return !!from && level >= from;
}

function tryRotate() {
  const rotated = rotationReversed() ? rotateCCW(current.shape) : rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastMoveRotate = true;
      return;
    }
  }
}

// Fija la pieza en el tablero. Devuelve false si alguna celda queda por encima
// del tablero (solo pasa en el modo Basura, cuando la pila empuja a la pieza).
function merge() {
  const hide = MODES[modeId].hidePieces ? HIDDEN : 0;
  let inside = true;
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c]) {
        if (current.y + r < 0) { inside = false; continue; }
        board[current.y + r][current.x + c] = current.shape[r][c] + hide;
      }
  return inside;
}

// T-spin (regla de las 3 esquinas): última acción = rotar y al menos 3 de las
// 4 esquinas de la caja 3×3 de la T están ocupadas (el borde cuenta como ocupado).
function isTSpin() {
  if (current.type !== T_TYPE || !lastMoveRotate) return false;
  let filled = 0;
  for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
    const x = current.x + dx, y = current.y + dy;
    if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x])) filled++;
  }
  return filled >= 3;
}

function clearLines(tspin = false) {
  const full = [];
  for (let r = 0; r < ROWS; r++) if (board[r].every(v => v !== 0)) full.push(r);
  const cleared = full.length;

  if (!cleared) {
    combo = 0;
    if (tspin) {
      score += TSPIN_SCORES[0] * level;
      showNotice('T-SPIN');
      sfx('tspin');
      updateHUD();
    } else {
      sfx('lock');
    }
    return;
  }

  const wildcardHit = full.some(r => board[r].some(v => base(v) === WILDCARD));
  for (const r of full) flashes.push({ row: r, ms: FLASH_MS });
  board = board.filter((_, r) => !full.includes(r));
  while (board.length < ROWS) board.unshift(new Array(COLS).fill(0));

  // Limpiar una fila con un comodín hace desaparecer todos los comodines restantes.
  if (wildcardHit) {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (base(board[r][c]) === WILDCARD) { board[r][c] = 0; score += 50; }
  }

  const prevLevel = level;
  lines += cleared;
  level = Math.floor(lines / 10) + 1;
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  const from = MODES[modeId].reverseFromLevel;
  if (from && prevLevel < from && level >= from) showNotice('ROTACIÓN INVERSA');

  // Puntuación: línea (o T-spin) × nivel, ×1.5 si es B2B, × combo.
  combo++;
  const tier = Math.min(cleared, 4);
  const difficult = tspin || cleared >= 4;
  let pts = (tspin ? TSPIN_SCORES[tier] : LINE_SCORES[tier]) * level;
  const b2bHit = difficult && b2b;
  if (b2bHit) pts = Math.floor(pts * B2B_FACTOR);
  b2b = difficult;
  pts *= combo;
  score += pts;

  if (tspin) showNotice(`T-SPIN ${LINE_NAMES[tier]}`);
  else if (cleared >= 4) showNotice('TETRIS');
  if (b2bHit) showNotice('B2B ×1.5');
  if (combo >= 2) showNotice(`COMBO ×${combo}`);

  const perfect = board.every(row => row.every(v => !v));
  if (perfect) {
    score += PERFECT_CLEAR * level;
    showNotice('PERFECT CLEAR');
  }

  if (perfect) sfx('perfect');
  else if (tspin) sfx('tspin');
  else if (cleared >= 4) sfx('tetris');
  else sfx('clear', cleared);
  if (combo >= 2) sfx('combo', combo);

  energy = Math.min(ENERGY_MAX, energy + ENERGY_PER_LINE * cleared);
  if (cleared >= 4) pendingSingle = true; // premio tras un Tetris
  if (lines >= nextPowerAt) {
    pendingPower = true;
    nextPowerAt = (Math.floor(lines / POWER_EVERY) + 1) * POWER_EVERY;
  }
  updateHUD();
}

function showNotice(text) {
  if (notice.ms > 0 && notice.lines.length < 4) notice.lines.push(text);
  else notice.lines = [text];
  notice.ms = 1800;
}

// Efecto del power-up actual. `current` es un bloque de 1×1 en (x, y), ya apoyado.
function applyPower() {
  const { x, y, power } = current;
  let destroyed = 0;
  switch (power) {
    case 'bomb':
      for (let r = y - 1; r <= y + 1; r++)
        for (let c = x - 1; c <= x + 1; c++)
          if (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c]) {
            board[r][c] = 0;
            destroyed++;
          }
      break;
    case 'lightning':
      if (current.axis === 'row') {
        destroyed = board[y].filter(Boolean).length;
        board.splice(y, 1);
        board.unshift(new Array(COLS).fill(0));
      } else {
        for (let r = 0; r < ROWS; r++) {
          if (board[r][x]) destroyed++;
          board[r][x] = 0;
        }
      }
      break;
    case 'tint': {
      // Color del bloque sobre el que aterriza; si cae al suelo, el más abundante.
      let target = y + 1 < ROWS ? base(board[y + 1][x]) : 0;
      if (!target || target === WILDCARD) {
        const counts = new Array(COLORS.length).fill(0);
        for (const row of board) for (const v of row) if (v && base(v) !== WILDCARD) counts[base(v)]++;
        const max = Math.max(...counts);
        target = max ? counts.indexOf(max) : 0;
      }
      if (target) {
        for (const row of board)
          for (let c = 0; c < COLS; c++)
            if (row[c] && base(row[c]) === target) {
              row[c] = WILDCARD + (row[c] >= HIDDEN ? HIDDEN : 0);
              destroyed++;
            }
      }
      break;
    }
    case 'gravity':
      for (let c = 0; c < COLS; c++) {
        const stack = [];
        for (let r = ROWS - 1; r >= 0; r--) if (board[r][c]) stack.push(board[r][c]);
        for (let i = 0; i < ROWS; i++) board[ROWS - 1 - i][c] = stack[i] || 0;
      }
      break;
    case 'freeze':
      freezeLeft = FREEZE_MS;
      dropAccum = 0;
      break;
  }
  // Tinte no destruye nada, así que no puntúa por bloque.
  if (power !== 'tint') score += destroyed * 10;
  showNotice(POWERS[power].name);
  sfx('power');
  updateHUD();
}

// ---------- Hold ----------

function holdPiece() {
  if (holdUsed) return;
  holdUsed = true;
  if (!hold) {
    hold = current;
    spawn();
  } else {
    const stored = hold;
    hold = current;
    current = freshPiece(stored);
    lastMoveRotate = false;
    if (collide(current.shape, current.x, current.y)) endGame();
  }
  dropAccum = 0;
  sfx('hold');
  drawHold();
}

// ---------- Habilidades ----------

function abilityAvailable(name) {
  switch (name) {
    case 'swap': return !current.power;
    case 'undo': return !!snapshot;
    case 'hold': return holdUsed;
    default: return true;
  }
}

// Cada habilidad devuelve false si no pudo aplicarse (entonces no gasta energía).
const ABILITY_FNS = {
  preview() {
    while (upcoming.length < PREVIEW_COUNT) upcoming.push(nextPiece());
    drawPreview();
    return true;
  },
  swap() {
    // Otra pieza estándar al azar, colocada arriba del todo.
    let type;
    do type = Math.floor(Math.random() * STANDARD_TYPES) + 1; while (type === current.type);
    const piece = makePiece(type);
    if (collide(piece.shape, piece.x, piece.y)) return false;
    current = piece;
    lastMoveRotate = false;
    return true;
  },
  slow() {
    slowLeft = SLOW_MS;
    return true;
  },
  undo() {
    undoLast();
    return true;
  },
  hold() {
    holdUsed = false;
    holdPiece();
    return true;
  },
};

function openMenu() {
  if (menuOpen) return;
  if (energy < ENERGY_MAX) { showNotice('ENERGÍA INSUFICIENTE'); return; }
  menuOpen = true;
  cancelAnimationFrame(animId);
  abilityButtons.forEach(btn => { btn.disabled = !abilityAvailable(btn.dataset.ability); });
  abilityMenu.classList.remove('hidden');
}

function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  abilityMenu.classList.add('hidden');
  if (gameOver) return;
  lastTime = performance.now();
  animId = requestAnimationFrame(loop);
}

function useAbility(name) {
  if (!menuOpen || energy < ENERGY_MAX || !abilityAvailable(name)) return false;
  if (!ABILITY_FNS[name]()) return false;
  energy = 0;
  showNotice(ABILITY_NAMES[name]);
  sfx('ability');
  updateHUD();
  closeMenu();
  draw();
  return true;
}

// ---------- Deshacer ----------

function takeSnapshot() {
  snapshot = {
    board: board.map(row => [...row]),
    piece: freshPiece(current),
    next: freshPiece(next),
    hold,
    holdUsed,
    score, lines, level, dropInterval, nextPowerAt, pendingPower, pendingSingle, combo, b2b,
  };
}

function undoLast() {
  const s = snapshot;
  snapshot = null;
  board = s.board;
  ({ score, lines, level, dropInterval, nextPowerAt, pendingPower, pendingSingle, combo, b2b } = s);
  hold = s.hold;
  holdUsed = s.holdUsed;
  upcoming.unshift(next);
  next = s.next;
  current = s.piece;
  lastMoveRotate = false;
  dropAccum = 0;
  drawNext();
  drawPreview();
  drawHold();
  updateHUD();
}

// ---------- Modos de juego ----------

function prefillBoard(rows) {
  for (let r = ROWS - rows; r < ROWS; r++) {
    const hole = Math.floor(Math.random() * COLS); // nunca una fila completa
    for (let c = 0; c < COLS; c++)
      board[r][c] = c !== hole && Math.random() < 0.7 ? Math.floor(Math.random() * STANDARD_TYPES) + 1 : 0;
  }
}

function addGarbageRow() {
  if (board[0].some(Boolean)) { endGame(); return; } // la pila se sale por arriba
  board.shift();
  const hole = Math.floor(Math.random() * COLS);
  board.push(Array.from({ length: COLS }, (_, c) => (c === hole ? 0 : GARBAGE)));
  // La pieza activa sube si la nueva fila la aplasta.
  while (collide(current.shape, current.x, current.y) && current.y > -3) current.y--;
  if (collide(current.shape, current.x, current.y)) { endGame(); return; }
  snapshot = null; // deshacer devolvería un tablero sin la basura
  sfx('garbage');
}

// Devuelve true si el modo acaba la partida (victoria o derrota por tiempo).
function checkObjective() {
  const m = MODES[modeId];
  if (m.goalLines && lines >= m.goalLines) { endGame('¡VICTORIA!', true); return true; }
  if (m.survive && elapsed >= m.survive) { endGame('¡SOBREVIVISTE!', true); return true; }
  if (m.timeLimit && elapsed >= m.timeLimit) { endGame('TIEMPO AGOTADO'); return true; }
  return false;
}

function formatTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function updateObjective() {
  const m = MODES[modeId];
  const parts = [];
  if (m.goalLines) parts.push(`Líneas ${Math.min(lines, m.goalLines)}/${m.goalLines}`);
  if (m.timeLimit) parts.push(`⏱ ${formatTime(m.timeLimit - elapsed)}`);
  if (m.survive) parts.push(`⏱ ${formatTime(m.survive - elapsed)}`);
  if (m.garbageEvery) parts.push(`Basura en ${Math.ceil((m.garbageEvery - garbageAccum) / 1000)}s`);
  if (rotationReversed()) parts.push('↺ rotación inversa');
  const text = parts.join(' · ') || '—';
  if (objectiveEl.textContent !== text) objectiveEl.textContent = text;
}

// ---------- Movimiento y bloqueo ----------

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  if (gy > current.y) lastMoveRotate = false;
  const scoreBefore = score;
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
  // "Deshacer" también devuelve los puntos de la caída.
  if (snapshot) snapshot.score = scoreBefore;
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    lastMoveRotate = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  takeSnapshot();
  const tspin = !current.power && isTSpin();
  const inside = current.power ? (applyPower(), true) : merge();
  if (!inside) { endGame(); return; }
  clearLines(tspin);
  holdUsed = false;
  if (checkObjective()) return;
  spawn();
}

function spawn() {
  current = next;
  next = upcoming.length ? upcoming.shift() : nextPiece();
  lastMoveRotate = false;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
  drawPreview();
  drawHold();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  comboEl.textContent = combo >= 1 ? `×${combo}` : '—';
  energyFill.style.width = `${(energy / ENERGY_MAX) * 100}%`;
  const ready = energy >= ENERGY_MAX;
  energyEl.classList.toggle('full', ready);
  energyHint.textContent = ready ? 'Pulsa E' : `${Math.floor(energy)}%`;
}

// ---------- Dibujo ----------

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex || colorIndex >= HIDDEN) return; // vacío o invisible
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  if (colorIndex === WILDCARD) drawGlyph(context, x, y, '?', size, '#546e7a');
  context.globalAlpha = 1;
}

function drawGlyph(context, x, y, glyph, size, color) {
  context.fillStyle = color;
  context.font = `bold ${Math.round(size * 0.6)}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(glyph, x * size + size / 2, y * size + size / 2 + 1);
}

// Dibuja una celda de `piece`: bloque normal o, si es un power-up, su icono.
function drawPieceCell(context, piece, x, y, value, size, alpha) {
  if (!value) return;
  if (!piece.power) { drawBlock(context, x, y, value, size, alpha); return; }
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = POWERS[piece.power].color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  drawGlyph(context, x, y, piece.icon, size, '#fff');
  context.globalAlpha = 1;
}

// Dibuja una pieza centrada en una caja de 4×4 celdas cuya esquina es (gx, gy).
function drawMini(context, piece, size, gx, gy) {
  const shape = piece.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawPieceCell(context, piece, gx + offX + c, gy + offY + r, shape[r][c], size);
}

function drawStatusText() {
  const texts = [];
  if (notice.ms > 0) texts.push(...notice.lines);
  if (freezeLeft > 0) texts.push(`❄ ${Math.ceil(freezeLeft / 1000)}s`);
  if (slowLeft > 0) texts.push(`⏳ ${Math.ceil(slowLeft / 1000)}s`);
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.fillStyle = '#fff';
  texts.forEach((text, i) => {
    ctx.strokeText(text, canvas.width / 2, 8 + i * 22);
    ctx.fillText(text, canvas.width / 2, 8 + i * 22);
  });
}

function drawGrid() {
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawPieceCell(ctx, current, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawPieceCell(ctx, current, current.x + c, current.y + r, current.shape[r][c], BLOCK);

  // destello de las filas recién limpiadas
  for (const f of flashes) {
    ctx.fillStyle = `rgba(255,255,255,${0.7 * (f.ms / FLASH_MS)})`;
    ctx.fillRect(0, f.row * BLOCK, COLS * BLOCK, BLOCK);
  }

  drawStatusText();
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  drawMini(nextCtx, next, 30, 0, 0);
}

function drawHold() {
  holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (hold) drawMini(holdCtx, freshPiece(hold), 30, 0, 0);
  holdCanvas.classList.toggle('used', holdUsed);
}

// Las piezas reveladas por la habilidad "Próximas 5", en una cuadrícula de 2×2.
function drawPreview() {
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  upcoming.slice(0, PREVIEW_COUNT).forEach((piece, i) => {
    drawMini(previewCtx, piece, 15, (i % 2) * 4, Math.floor(i / 2) * 4);
  });
  previewSection.classList.toggle('hidden', upcoming.length === 0);
}

// ---------- Estados de la partida ----------

function endGame(title = 'GAME OVER', win = false) {
  if (gameOver) return;
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = title;
  overlayTitle.classList.toggle('win', win);
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  sfx(win ? 'win' : 'over');
  if (current) draw();
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  elapsed += dt;
  if (notice.ms > 0) notice.ms -= dt;
  for (const f of flashes) f.ms -= dt;
  flashes = flashes.filter(f => f.ms > 0);
  if (slowLeft > 0) slowLeft = Math.max(0, slowLeft - dt);
  if (freezeLeft > 0) freezeLeft = Math.max(0, freezeLeft - dt);
  else dropAccum += slowLeft > 0 ? dt / SLOW_FACTOR : dt;

  // reglas de tiempo del modo: fin por tiempo y basura periódica
  if (!checkObjective()) {
    const every = MODES[modeId].garbageEvery;
    if (every) {
      garbageAccum += dt;
      if (garbageAccum >= every) {
        garbageAccum -= every;
        addGarbageRow();
      }
    }
  }

  if (!gameOver && dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastMoveRotate = false;
    } else {
      lockPiece();
    }
  }
  draw();
  updateObjective();
  // lockPiece() puede terminar el juego desde dentro de este mismo frame;
  // no hay que reprogramar el loop o el juego sigue corriendo tras el game over.
  if (gameOver) return;
  animId = requestAnimationFrame(loop);
}

function init() {
  const mode = MODES[modeId];
  board = createBoard();
  if (mode.prefill) prefillBoard(mode.prefill);
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  menuOpen = false;
  dropInterval = 1000;
  dropAccum = 0;
  pendingPower = false;
  pendingSingle = false;
  nextPowerAt = POWER_EVERY;
  freezeLeft = 0;
  slowLeft = 0;
  combo = 0;
  b2b = false;
  lastMoveRotate = false;
  flashes = [];
  hold = null;
  holdUsed = false;
  upcoming = [];
  energy = 0;
  snapshot = null;
  elapsed = 0;
  garbageAccum = 0;
  notice = { lines: [], ms: 0 };
  lastTime = performance.now();
  next = randomPiece(); // la primera pieza siempre es estándar
  spawn();
  modeDesc.textContent = mode.desc;
  updateHUD();
  updateObjective();
  overlay.classList.add('hidden');
  overlayTitle.classList.remove('win');
  abilityMenu.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// ---------- Entrada ----------

const GAME_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space',
  'KeyX', 'KeyC', 'KeyE', 'KeyP', 'KeyM', 'ShiftLeft', 'ShiftRight',
]);

document.addEventListener('keydown', e => {
  unlockAudio();
  // Con el selector de modo enfocado, las teclas de juego no deben cambiarlo.
  if (e.target === modeSelect && GAME_KEYS.has(e.code)) {
    e.preventDefault();
    modeSelect.blur();
  }

  if (menuOpen) {
    const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (digit) useAbility(ABILITIES[Number(digit[1]) - 1]);
    else if (e.code === 'Escape' || e.code === 'KeyE') closeMenu();
    return;
  }

  if (e.code === 'KeyP') { togglePause(); return; }
  if (e.code === 'KeyM') {
    muted = !muted;
    showNotice(muted ? 'SONIDO OFF' : 'SONIDO ON');
    return;
  }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) { current.x--; lastMoveRotate = false; }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) { current.x++; lastMoveRotate = false; }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
    case 'KeyE':
      openMenu();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

abilityButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    useAbility(btn.dataset.ability);
    btn.blur(); // evita que Space reactive el botón durante el juego
  });
});

modeSelect.addEventListener('change', () => {
  if (MODES[modeSelect.value]) modeId = modeSelect.value;
  modeSelect.blur();
  init();
});

// Tema: oscuro por defecto; el switch alterna a claro y viceversa.
const themeToggle = document.getElementById('theme-toggle');
const themeText = document.getElementById('theme-text');

function applyTheme(theme) {
  const light = theme === 'light';
  if (light) document.body.setAttribute('data-theme', 'light');
  else document.body.removeAttribute('data-theme');
  themeToggle.setAttribute('aria-checked', String(light));
  themeText.textContent = light ? 'Claro' : 'Oscuro';
  gridColor = getComputedStyle(document.body).getPropertyValue('--grid').trim() || gridColor;
  if (current) draw();
}

themeToggle.addEventListener('click', () => {
  const light = document.body.getAttribute('data-theme') !== 'light';
  applyTheme(light ? 'light' : 'dark');
  themeToggle.blur(); // evita que Space reactive el botón durante el juego
});

applyTheme('dark');

init();
