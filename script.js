/* ============================================================
   Snake — Game Logic
   Canvas rendering, game loop, minimax-level collision,
   particles, sound, touch + keyboard input, progressive speed
   ============================================================ */

/* ── CANVAS SETUP ── */
const canvas  = document.getElementById("gameCanvas");
const ctx     = canvas.getContext("2d");

const GRID    = 20;           // cells across & down
const CELL    = canvas.width / GRID;  // px per cell (set after resize)

/* Resize canvas to its CSS display size (pixel-perfect) */
function resizeCanvas() {
  const size = canvas.getBoundingClientRect().width;
  canvas.width  = size;
  canvas.height = size;
}

/* ── DOM REFS ── */
const scoreEl       = document.getElementById("score");
const highScoreEl   = document.getElementById("highScore");
const levelEl       = document.getElementById("level");
const speedDispEl   = document.getElementById("speedDisplay");
const overlay       = document.getElementById("overlay");
const overlayTitle  = document.getElementById("overlayTitle");
const overlaySub    = document.getElementById("overlaySub");
const overlayBtn    = document.getElementById("overlayBtn");

/* ── COLOURS (from CSS vars, so dark theme is respected) ── */
const C = {
  bg:       "#0a0e0a",
  grid:     "rgba(255,255,255,0.04)",
  snakeHead:"#39ff14",
  snakeBody:"#2bcc10",
  snakeGlow:"rgba(57,255,20,0.55)",
  food:     "#ff4757",
  foodGlow: "rgba(255,71,87,0.6)",
  particle: ["#39ff14","#ff4757","#f5e642","#ffffff"],
  text:     "#e8e8e8",
};

/* ── AUDIO (Web Audio API) ── */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function beep(freq, type, dur, vol = 0.08) {
  try {
    const ctx = getAudioCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = freq;
    o.type = type;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch {}
}

function soundEat()    { beep(660, "square", 0.06); }
function soundDie()    { beep(150, "sawtooth", 0.5, 0.12); }
function soundLevelUp(){ beep(880, "sine", 0.15, 0.08); setTimeout(() => beep(1100, "sine", 0.15, 0.07), 120); }
function soundPause()  { beep(400, "sine", 0.08, 0.05); }

/* ── GAME STATE ── */
let snake, direction, nextDirection, food;
let score, highScore, level, ticksPerSec;
let gameState  = "idle"; // idle | running | paused | dead
let loopHandle = null;
let particles  = [];
let foodPulse  = 0; // animation ticker

highScore = parseInt(localStorage.getItem("snakeHS") || "0");
highScoreEl.textContent = highScore;

/* ── INIT / RESET ── */
function initGame() {
  resizeCanvas();

  snake         = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  direction     = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score         = 0;
  level         = 1;
  ticksPerSec   = 7;
  particles     = [];
  foodPulse     = 0;

  scoreEl.textContent    = 0;
  levelEl.textContent    = 1;
  speedDispEl.textContent = 1;

  spawnFood();
}

function spawnFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID)
    };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

/* ── GAME LOOP ── */
function startGame() {
  initGame();
  hideOverlay();
  gameState = "running";
  scheduleNextTick();
  requestAnimationFrame(renderLoop);
}

function scheduleNextTick() {
  if (loopHandle) clearTimeout(loopHandle);
  if (gameState !== "running") return;
  const interval = Math.round(1000 / ticksPerSec);
  loopHandle = setTimeout(() => {
    gameTick();
    scheduleNextTick();
  }, interval);
}

function gameTick() {
  if (gameState !== "running") return;

  // Apply buffered direction
  direction = { ...nextDirection };

  // Advance head
  const head = {
    x: (snake[0].x + direction.x + GRID) % GRID,
    y: (snake[0].y + direction.y + GRID) % GRID
  };

  // Self-collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    triggerDeath();
    return;
  }

  snake.unshift(head);

  // Ate food?
  if (head.x === food.x && head.y === food.y) {
    score += 10 * level;
    scoreEl.textContent = score;
    soundEat();
    spawnParticles(food.x, food.y);
    spawnFood();
    levelUp();
  } else {
    snake.pop();
  }
}

/* ── LEVEL / SPEED ── */
function levelUp() {
  const newLevel = Math.floor(score / 100) + 1;
  if (newLevel > level) {
    level = newLevel;
    levelEl.textContent    = level;
    ticksPerSec = Math.min(7 + (level - 1) * 1.5, 22);
    speedDispEl.textContent = level;
    soundLevelUp();
  }
}

/* ── DEATH ── */
function triggerDeath() {
  gameState = "dead";
  clearTimeout(loopHandle);
  soundDie();

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("snakeHS", highScore);
    highScoreEl.textContent = highScore;
  }

  // Brief death flash
  setTimeout(() => {
    showOverlay(
      "GAME OVER",
      `Score: ${score}${score >= highScore && score > 0 ? " 🏆 NEW BEST!" : ""}`,
      "▶ PLAY AGAIN",
      startGame
    );
  }, 500);
}

/* ── PAUSE / RESUME ── */
function togglePause() {
  if (gameState === "running") {
    gameState = "paused";
    clearTimeout(loopHandle);
    soundPause();
    showOverlay("PAUSED", "Press SPACE to resume", "▶ RESUME", resumeGame);
  } else if (gameState === "paused") {
    resumeGame();
  }
}

function resumeGame() {
  hideOverlay();
  gameState = "running";
  scheduleNextTick();
  soundPause();
}

/* ── RENDER LOOP (requestAnimationFrame — smooth 60fps visuals) ── */
function renderLoop(ts) {
  requestAnimationFrame(renderLoop);
  foodPulse = ts * 0.003; // drives food pulse animation
  draw();
}

/* ── DRAW ── */
function getCellPx() { return canvas.width / GRID; }

function draw() {
  const cp = getCellPx();
  const w  = canvas.width;

  ctx.clearRect(0, 0, w, w);

  // Background
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, w, w);

  // Grid lines
  ctx.strokeStyle = C.grid;
  ctx.lineWidth   = 0.5;
  for (let i = 1; i < GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cp, 0);
    ctx.lineTo(i * cp, w);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * cp);
    ctx.lineTo(w, i * cp);
    ctx.stroke();
  }

  // Particles
  drawParticles(cp);

  // Food (pulsing glow ring)
  drawFood(cp);

  // Snake
  drawSnake(cp);

  // Death flash
  if (gameState === "dead") {
    ctx.fillStyle = "rgba(255,71,87,0.07)";
    ctx.fillRect(0, 0, w, w);
  }
}

function drawFood(cp) {
  const fx   = food.x * cp + cp / 2;
  const fy   = food.y * cp + cp / 2;
  const r    = cp * 0.32;
  const glow = 1 + 0.18 * Math.sin(foodPulse);

  // Outer glow ring
  ctx.save();
  ctx.shadowBlur  = 18 * glow;
  ctx.shadowColor = C.foodGlow;
  ctx.beginPath();
  ctx.arc(fx, fy, r * glow, 0, Math.PI * 2);
  ctx.fillStyle = C.food;
  ctx.fill();
  ctx.restore();

  // Inner highlight dot
  ctx.beginPath();
  ctx.arc(fx - r * 0.28, fy - r * 0.28, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();
}

function drawSnake(cp) {
  snake.forEach((seg, i) => {
    const x = seg.x * cp;
    const y = seg.y * cp;
    const pad = cp * 0.07;
    const r   = cp * 0.22;
    const isHead = i === 0;

    ctx.save();

    if (isHead) {
      ctx.shadowBlur  = 14;
      ctx.shadowColor = C.snakeGlow;
    }

    // Fade body toward tail
    const alpha = 1 - (i / snake.length) * 0.45;
    ctx.globalAlpha = alpha;

    ctx.fillStyle = isHead ? C.snakeHead : C.snakeBody;
    roundRect(ctx, x + pad, y + pad, cp - pad * 2, cp - pad * 2, r);
    ctx.fill();

    ctx.restore();

    // Eyes on head
    if (isHead) {
      drawEyes(seg, cp);
    }
  });
}

function drawEyes(head, cp) {
  const cx  = head.x * cp + cp / 2;
  const cy  = head.y * cp + cp / 2;
  const er  = cp * 0.1;
  const off = cp * 0.18;

  const { x: dx, y: dy } = direction;
  const perp = { x: -dy, y: dx };

  const eyePositions = [
    { x: cx + dx * off + perp.x * off, y: cy + dy * off + perp.y * off },
    { x: cx + dx * off - perp.x * off, y: cy + dy * off - perp.y * off }
  ];

  eyePositions.forEach(e => {
    ctx.beginPath();
    ctx.arc(e.x, e.y, er, 0, Math.PI * 2);
    ctx.fillStyle = "#0a0e0a";
    ctx.fill();

    // pupil
    ctx.beginPath();
    ctx.arc(e.x + dx * er * 0.3, e.y + dy * er * 0.3, er * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

/* ── PARTICLES ── */
function spawnParticles(gx, gy) {
  const cp = getCellPx();
  const cx = gx * cp + cp / 2;
  const cy = gy * cp + cp / 2;

  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 1.5 + Math.random() * 3;
    particles.push({
      x:   cx,
      y:   cy,
      vx:  Math.cos(angle) * speed,
      vy:  Math.sin(angle) * speed,
      r:   2 + Math.random() * 3,
      color: C.particle[Math.floor(Math.random() * C.particle.length)],
      life: 1,
      decay: 0.04 + Math.random() * 0.03
    });
  }
}

function drawParticles(cp) {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x   += p.vx;
    p.y   += p.vy;
    p.vy  += 0.15; // gravity
    p.life -= p.decay;

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.restore();
  });
}

/* ── OVERLAY ── */
function showOverlay(title, sub, btnText, btnAction) {
  overlayTitle.textContent = title;
  overlaySub.textContent   = sub;
  overlayBtn.textContent   = btnText;
  overlayBtn.onclick       = btnAction;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

/* ── KEYBOARD INPUT ── */
const DIR_MAP = {
  ArrowUp:    { x: 0, y: -1 },
  ArrowDown:  { x: 0, y:  1 },
  ArrowLeft:  { x: -1, y: 0 },
  ArrowRight: { x:  1, y: 0 },
  w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
  s: { x: 0, y:  1 }, S: { x: 0, y:  1 },
  a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
  d: { x:  1, y: 0 }, D: { x:  1, y: 0 },
};

document.addEventListener("keydown", e => {
  if (e.key === " " || e.key === "Escape") {
    e.preventDefault();
    if (gameState === "idle" || gameState === "dead") {
      startGame();
    } else {
      togglePause();
    }
    return;
  }

  const newDir = DIR_MAP[e.key];
  if (!newDir) return;
  e.preventDefault();

  // Prevent 180° reversal
  if (newDir.x === -direction.x && newDir.y === -direction.y) return;
  nextDirection = newDir;
});

/* ── TOUCH / SWIPE ── */
let touchStart = null;

canvas.addEventListener("touchstart", e => {
  e.preventDefault();
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: false });

canvas.addEventListener("touchend", e => {
  if (!touchStart) return;
  const dx = e.changedTouches[0].clientX - touchStart.x;
  const dy = e.changedTouches[0].clientY - touchStart.y;
  touchStart = null;

  // Tap (not swipe) — start or pause
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
    if (gameState === "idle" || gameState === "dead") {
      startGame();
    } else {
      togglePause();
    }
    return;
  }

  let newDir;
  if (Math.abs(dx) > Math.abs(dy)) {
    newDir = dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 };
  } else {
    newDir = dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
  }

  if (newDir.x === -direction.x && newDir.y === -direction.y) return;
  nextDirection = newDir;
}, { passive: false });

/* ── TOUCH BUTTON CONTROLS ── */
function bindTouchBtn(id, dir) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const act = () => {
    if (gameState === "idle" || gameState === "dead") { startGame(); return; }
    if (dir.x === -direction.x && dir.y === -direction.y) return;
    nextDirection = dir;
  };
  btn.addEventListener("touchstart", e => { e.preventDefault(); act(); }, { passive: false });
  btn.addEventListener("mousedown",  act);
}

bindTouchBtn("btnUp",    { x:  0, y: -1 });
bindTouchBtn("btnDown",  { x:  0, y:  1 });
bindTouchBtn("btnLeft",  { x: -1, y:  0 });
bindTouchBtn("btnRight", { x:  1, y:  0 });

document.getElementById("btnPause").addEventListener("touchstart", e => {
  e.preventDefault();
  if (gameState === "idle" || gameState === "dead") startGame();
  else togglePause();
}, { passive: false });

document.getElementById("btnPause").addEventListener("mousedown", () => {
  if (gameState === "idle" || gameState === "dead") startGame();
  else togglePause();
});

/* ── RESIZE HANDLER ── */
window.addEventListener("resize", () => {
  if (gameState !== "running" && gameState !== "paused") {
    resizeCanvas();
    draw();
  }
});

/* ── SERVICE WORKER ── */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js").catch(() => {});
}

/* ── INITIAL RENDER ── */
resizeCanvas();
requestAnimationFrame(ts => { foodPulse = ts * 0.003; draw(); });
