const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const selectScreen = document.querySelector("#selectScreen");
const gameScreen = document.querySelector("#gameScreen");
const roster = document.querySelector("#roster");
const startButton = document.querySelector("#startButton");
const restartButton = document.querySelector("#restartButton");
const retryButton = document.querySelector("#retryButton");
const message = document.querySelector("#message");
const messageTitle = document.querySelector("#messageTitle");
const messageBody = document.querySelector("#messageBody");
const hud = {
  hunterName: document.querySelector("#hunterName"),
  score: document.querySelector("#score"),
  wave: document.querySelector("#wave"),
  healthBar: document.querySelector("#healthBar"),
};

const hunters = [
  { name: "레이븐", role: "남성 · 펄스 라이플", tone: "#32e6b4", coat: "#142f31", hair: "#111217", skin: "#d8a56f", accent: "#32e6b4", speed: 3.4, fireRate: 160, damage: 26, stats: { 기동: 78, 화력: 72, 생존: 68 } },
  { name: "아리아", role: "여성 · 듀얼 피스톨", tone: "#ff5364", coat: "#3b1720", hair: "#efe1c7", skin: "#c88d65", accent: "#ff5364", speed: 4.1, fireRate: 118, damage: 18, stats: { 기동: 92, 화력: 63, 생존: 61 } },
  { name: "카이", role: "남성 · 샷 캐논", tone: "#f0c765", coat: "#332816", hair: "#2c2019", skin: "#b77b4e", accent: "#f0c765", speed: 2.85, fireRate: 260, damage: 45, stats: { 기동: 58, 화력: 94, 생존: 76 } },
  { name: "노바", role: "여성 · 이온 SMG", tone: "#79a7ff", coat: "#151d3c", hair: "#171e34", skin: "#e0b98c", accent: "#79a7ff", speed: 3.75, fireRate: 92, damage: 14, stats: { 기동: 84, 화력: 78, 생존: 64 } },
];

let selectedHunter = hunters[0];
let player;
let bullets = [];
let zombies = [];
let particles = [];
let keys = new Set();
let mouse = { x: 0, y: 0, down: false };
let score = 0;
let wave = 1;
let gameOver = false;
let lastShot = 0;
let lastFrame = 0;
let animationId = 0;

function portraitSvg(hunter, index) {
  const jaw = index % 2 ? "M74 119 Q100 138 126 119 L119 158 Q100 174 81 158 Z" : "M75 116 Q100 132 125 116 L119 162 Q100 179 81 162 Z";
  return `
    <svg viewBox="0 0 200 360" role="img" aria-label="${hunter.name} 캐릭터 일러스트">
      <defs>
        <linearGradient id="g${index}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${hunter.accent}" stop-opacity=".95"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity=".18"/>
        </linearGradient>
        <filter id="glow${index}"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <path d="M18 332 C28 250 39 203 64 172 L136 172 C163 205 174 253 183 332 Z" fill="${hunter.coat}"/>
      <path d="M52 334 C58 250 69 196 88 164 L112 164 C132 196 144 252 149 334 Z" fill="#1b1d25"/>
      <path d="M63 186 L91 158 L109 158 L137 186 L118 226 L82 226 Z" fill="url(#g${index})" opacity=".92"/>
      <path d="${jaw}" fill="${hunter.skin}"/>
      <path d="M68 92 C70 56 92 42 114 51 C136 60 139 94 128 119 C118 143 83 143 72 119 C68 110 66 101 68 92 Z" fill="${hunter.skin}"/>
      <path d="M64 96 C58 67 76 42 99 38 C124 34 143 52 139 84 C126 72 110 69 89 73 C80 77 72 83 64 96 Z" fill="${hunter.hair}"/>
      <path d="M78 104 L93 101 M108 101 L123 104" stroke="#13151c" stroke-width="4" stroke-linecap="round"/>
      <path d="M84 129 C94 137 107 137 117 129" stroke="#7b4534" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M52 220 L24 271 L42 286 L79 232 Z" fill="${hunter.coat}"/>
      <path d="M148 220 L176 271 L158 286 L121 232 Z" fill="${hunter.coat}"/>
      <path d="M33 268 L12 300" stroke="${hunter.accent}" stroke-width="10" stroke-linecap="round" filter="url(#glow${index})"/>
      <path d="M167 268 L188 300" stroke="${hunter.accent}" stroke-width="10" stroke-linecap="round" filter="url(#glow${index})"/>
      <circle cx="100" cy="188" r="10" fill="${hunter.accent}" filter="url(#glow${index})"/>
      <path d="M34 336 H166" stroke="${hunter.accent}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    </svg>`;
}

function renderRoster() {
  roster.innerHTML = hunters.map((hunter, index) => {
    const stats = Object.entries(hunter.stats).map(([name, value]) => `<span class="stat">${name}<i style="--value:${value}%"></i></span>`).join("");
    return `<button class="hunter-card ${index === 0 ? "is-selected" : ""}" style="--tone:${hunter.tone}" data-index="${index}" type="button">
      <div class="portrait">${portraitSvg(hunter, index)}</div>
      <div class="hunter-meta"><h2>${hunter.name}</h2><p>${hunter.role}</p><div class="stats">${stats}</div></div>
    </button>`;
  }).join("");
}

function fitCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(rect.width * ratio);
  canvas.height = Math.floor(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function startGame() {
  selectScreen.classList.add("is-hidden");
  gameScreen.classList.remove("is-hidden");
  fitCanvas();
  hud.hunterName.textContent = selectedHunter.name;
  resetGame();
}

function resetGame() {
  const rect = canvas.getBoundingClientRect();
  player = { x: rect.width / 2, y: rect.height / 2, r: 18, health: 100, invincible: 0 };
  bullets = [];
  zombies = [];
  particles = [];
  score = 0;
  wave = 1;
  gameOver = false;
  lastShot = 0;
  lastFrame = performance.now();
  message.classList.add("is-hidden");
  spawnWave();
  updateHud();
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(loop);
}

function spawnWave() {
  const rect = canvas.getBoundingClientRect();
  const count = 7 + wave * 3;
  for (let i = 0; i < count; i += 1) {
    const edge = Math.floor(Math.random() * 4);
    zombies.push({
      x: edge === 0 ? -40 : edge === 1 ? rect.width + 40 : Math.random() * rect.width,
      y: edge === 2 ? -40 : edge === 3 ? rect.height + 40 : Math.random() * rect.height,
      r: 17 + Math.random() * 8,
      speed: 0.72 + wave * 0.075 + Math.random() * 0.25,
      health: 45 + wave * 10,
      wobble: Math.random() * Math.PI * 2,
    });
  }
}

function updateHud() {
  hud.score.textContent = score;
  hud.wave.textContent = wave;
  hud.healthBar.style.width = `${Math.max(0, player.health)}%`;
}

function loop(now) {
  const dt = Math.min(32, now - lastFrame);
  lastFrame = now;
  update(dt, now);
  draw(now);
  if (!gameOver) animationId = requestAnimationFrame(loop);
}

function update(dt, now) {
  const rect = canvas.getBoundingClientRect();
  let dx = 0;
  let dy = 0;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  const len = Math.hypot(dx, dy) || 1;
  player.x = clamp(player.x + (dx / len) * selectedHunter.speed * dt * 0.75, player.r, rect.width - player.r);
  player.y = clamp(player.y + (dy / len) * selectedHunter.speed * dt * 0.75, player.r + 70, rect.height - player.r);
  player.invincible = Math.max(0, player.invincible - dt);
  if (mouse.down) shoot(now);

  bullets.forEach((bullet) => {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
  });
  bullets = bullets.filter((bullet) => bullet.life > 0 && bullet.x > -60 && bullet.y > -60 && bullet.x < rect.width + 60 && bullet.y < rect.height + 60);

  zombies.forEach((zombie) => {
    zombie.wobble += dt * 0.005;
    const angle = Math.atan2(player.y - zombie.y, player.x - zombie.x) + Math.sin(zombie.wobble) * 0.13;
    zombie.x += Math.cos(angle) * zombie.speed * dt * 0.08;
    zombie.y += Math.sin(angle) * zombie.speed * dt * 0.08;
    if (Math.hypot(player.x - zombie.x, player.y - zombie.y) < player.r + zombie.r && player.invincible <= 0) {
      player.health -= 12;
      player.invincible = 520;
      burst(player.x, player.y, "#ff5364", 12);
      if (player.health <= 0) endGame();
    }
  });

  bullets.forEach((bullet) => {
    zombies.forEach((zombie) => {
      if (!bullet.hit && Math.hypot(bullet.x - zombie.x, bullet.y - zombie.y) < zombie.r + 5) {
        bullet.hit = true;
        zombie.health -= selectedHunter.damage;
        burst(zombie.x, zombie.y, selectedHunter.accent, 5);
      }
    });
  });

  const defeated = zombies.filter((zombie) => zombie.health <= 0);
  defeated.forEach((zombie) => {
    score += 10 + wave * 2;
    burst(zombie.x, zombie.y, "#9dff75", 14);
  });
  zombies = zombies.filter((zombie) => zombie.health > 0);
  bullets = bullets.filter((bullet) => !bullet.hit);

  particles.forEach((particle) => {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  });
  particles = particles.filter((particle) => particle.life > 0);

  if (zombies.length === 0 && !gameOver) {
    wave += 1;
    player.health = Math.min(100, player.health + 14);
    spawnWave();
  }
  updateHud();
}

function shoot(now) {
  if (now - lastShot < selectedHunter.fireRate) return;
  lastShot = now;
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  const spread = selectedHunter.name === "카이" ? [-0.14, 0, 0.14] : [0];
  spread.forEach((offset) => {
    bullets.push({
      x: player.x + Math.cos(angle) * 22,
      y: player.y + Math.sin(angle) * 22,
      vx: Math.cos(angle + offset) * 1.05,
      vy: Math.sin(angle + offset) * 1.05,
      life: 780,
    });
  });
  burst(player.x + Math.cos(angle) * 26, player.y + Math.sin(angle) * 26, selectedHunter.accent, 3);
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 0.18 + 0.04;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, life: 280 + Math.random() * 260, r: 1.5 + Math.random() * 3 });
  }
}

function draw(now) {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  drawArena(rect, now);
  particles.forEach(drawParticle);
  bullets.forEach(drawBullet);
  zombies.forEach((zombie) => drawZombie(zombie, now));
  drawPlayer(now);
}

function drawArena(rect, now) {
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, "#10131a");
  gradient.addColorStop(0.5, "#11151d");
  gradient.addColorStop(1, "#080a0d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.strokeStyle = "rgba(255,255,255,0.055)";
  ctx.lineWidth = 1;
  const grid = 52;
  const drift = (now * 0.012) % grid;
  for (let x = -grid + drift; x < rect.width; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, rect.height);
    ctx.stroke();
  }
  for (let y = -grid + drift; y < rect.height; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(rect.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(50,230,180,0.08)";
  ctx.fillRect(0, 0, rect.width, 72);
}

function drawPlayer(now) {
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(angle);
  ctx.shadowColor = selectedHunter.accent;
  ctx.shadowBlur = 18;
  ctx.fillStyle = selectedHunter.accent;
  ctx.fillRect(12, -4, 30, 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = selectedHunter.coat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = selectedHunter.skin;
  ctx.beginPath();
  ctx.arc(4, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = player.invincible > 0 && Math.floor(now / 80) % 2 ? "#fff" : selectedHunter.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 23, 0, Math.PI * 2);
  ctx.stroke();
}

function drawZombie(zombie, now) {
  const pulse = Math.sin(now * 0.006 + zombie.wobble) * 2;
  ctx.save();
  ctx.translate(zombie.x, zombie.y);
  ctx.fillStyle = "#35543a";
  ctx.beginPath();
  ctx.ellipse(0, 0, zombie.r + pulse, zombie.r * 0.86, zombie.wobble * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9dff75";
  ctx.beginPath();
  ctx.arc(-6, -4, 3, 0, Math.PI * 2);
  ctx.arc(7, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(157,255,117,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, zombie.r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBullet(bullet) {
  ctx.shadowColor = selectedHunter.accent;
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(bullet.x, bullet.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawParticle(particle) {
  ctx.globalAlpha = Math.max(0, particle.life / 520);
  ctx.fillStyle = particle.color;
  ctx.beginPath();
  ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animationId);
  messageTitle.textContent = "GAME OVER";
  messageBody.textContent = `${selectedHunter.name}의 기록: ${score}점 · ${wave}웨이브`;
  message.classList.remove("is-hidden");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

renderRoster();

roster.addEventListener("click", (event) => {
  const card = event.target.closest(".hunter-card");
  if (!card) return;
  selectedHunter = hunters[Number(card.dataset.index)];
  document.querySelectorAll(".hunter-card").forEach((item) => item.classList.remove("is-selected"));
  card.classList.add("is-selected");
});

startButton.addEventListener("click", startGame);
retryButton.addEventListener("click", resetGame);
restartButton.addEventListener("click", () => {
  cancelAnimationFrame(animationId);
  gameScreen.classList.add("is-hidden");
  selectScreen.classList.remove("is-hidden");
});
window.addEventListener("keydown", (event) => keys.add(event.key.toLowerCase()));
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("resize", fitCanvas);
canvas.addEventListener("pointermove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = event.clientX - rect.left;
  mouse.y = event.clientY - rect.top;
});
canvas.addEventListener("pointerdown", (event) => {
  mouse.down = true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointerup", () => { mouse.down = false; });
canvas.addEventListener("pointerleave", () => { mouse.down = false; });
