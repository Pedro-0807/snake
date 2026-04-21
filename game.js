const cvs = document.getElementById('cvs');
const ctx = cvs.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMsg = document.getElementById('overlayMsg');
const startBtn = document.getElementById('startBtn');

const COLS = 20;
const ROWS = 20;
const CELL = cvs.width / COLS; // 20px

const DIR = { UP: [0,-1], DOWN: [0,1], LEFT: [-1,0], RIGHT: [1,0] };
const KEY_MAP = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  w: 'UP', s: 'DOWN', a: 'LEFT', d: 'RIGHT',
  W: 'UP', S: 'DOWN', A: 'LEFT', D: 'RIGHT',
};
const OPPOSITE = { UP:'DOWN', DOWN:'UP', LEFT:'RIGHT', RIGHT:'LEFT' };

let snake, dir, nextDir, food, score, best, level, speed, loopId, state;
// state: 'idle' | 'running' | 'paused' | 'over'

best = parseInt(localStorage.getItem('snake-best') || '0');
bestEl.textContent = best;

function init() {
  snake = [{ x:10, y:10 }, { x:9, y:10 }, { x:8, y:10 }];
  dir = 'RIGHT';
  nextDir = 'RIGHT';
  score = 0;
  level = 1;
  speed = 150;
  scoreEl.textContent = 0;
  levelEl.textContent = 1;
  placeFood();
}

function placeFood() {
  const occupied = new Set(snake.map(s => `${s.x},${s.y}`));
  let pos;
  do {
    pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
  } while (occupied.has(`${pos.x},${pos.y}`));
  food = pos;
}

function step() {
  dir = nextDir;
  const head = snake[0];
  const [dx, dy] = DIR[dir];
  const nx = head.x + dx;
  const ny = head.y + dy;

  // 撞墙
  if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) { gameOver(); return; }
  // 撞自身
  if (snake.some(s => s.x === nx && s.y === ny)) { gameOver(); return; }

  snake.unshift({ x: nx, y: ny });

  if (nx === food.x && ny === food.y) {
    score++;
    scoreEl.textContent = score;
    if (score > best) { best = score; bestEl.textContent = best; localStorage.setItem('snake-best', best); }
    // 每5分升一级，最快 60ms
    level = Math.floor(score / 5) + 1;
    speed = Math.max(60, 150 - (level - 1) * 10);
    levelEl.textContent = level;
    placeFood();
    // 加速需重启计时器
    clearInterval(loopId);
    loopId = setInterval(tick, speed);
  } else {
    snake.pop();
  }

  draw();
}

function tick() { if (state === 'running') step(); }

function draw() {
  ctx.clearRect(0, 0, cvs.width, cvs.height);

  // 网格（淡）
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= COLS; i++) {
    ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, cvs.height); ctx.stroke();
  }
  for (let j = 0; j <= ROWS; j++) {
    ctx.beginPath(); ctx.moveTo(0, j * CELL); ctx.lineTo(cvs.width, j * CELL); ctx.stroke();
  }

  // 食物
  const fx = food.x * CELL + CELL / 2;
  const fy = food.y * CELL + CELL / 2;
  ctx.shadowColor = '#f87171';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.arc(fx, fy, CELL / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // 蛇身
  snake.forEach((seg, i) => {
    const t = 1 - i / snake.length;
    const g = Math.round(174 + t * (222 - 174)); // 渐变绿
    ctx.fillStyle = i === 0 ? '#4ade80' : `rgb(34,${g},80)`;
    ctx.shadowColor = i === 0 ? '#4ade80' : 'transparent';
    ctx.shadowBlur = i === 0 ? 10 : 0;
    const pad = i === 0 ? 1 : 2;
    ctx.beginPath();
    ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 4);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function gameOver() {
  state = 'over';
  clearInterval(loopId);
  overlayTitle.textContent = '游戏结束';
  overlayMsg.textContent = `得分：${score}`;
  startBtn.textContent = '再来一局';
  overlay.classList.remove('hidden');
}

function startGame() {
  init();
  state = 'running';
  overlay.classList.add('hidden');
  clearInterval(loopId);
  loopId = setInterval(tick, speed);
  draw();
}

function togglePause() {
  if (state === 'running') {
    state = 'paused';
    overlayTitle.textContent = '已暂停';
    overlayMsg.textContent = '按 空格 继续';
    startBtn.textContent = '继续';
    overlay.classList.remove('hidden');
  } else if (state === 'paused') {
    state = 'running';
    overlay.classList.add('hidden');
  }
}

// 键盘事件
document.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (state === 'idle' || state === 'over') { startGame(); return; }
    if (e.key === ' ') togglePause();
    return;
  }
  const d = KEY_MAP[e.key];
  if (d && OPPOSITE[d] !== dir) {
    nextDir = d;
    e.preventDefault();
  }
});

startBtn.addEventListener('click', () => {
  if (state === 'paused') { togglePause(); }
  else { startGame(); }
});

// 初始画面
state = 'idle';
init();
draw();
