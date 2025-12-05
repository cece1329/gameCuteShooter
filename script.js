// === Canvas & Context ===
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// === Player ===
const player = {
  x: 100,
  y: canvas.height / 2,
  size: 30,
  speed: 7,
  hp: 100
};

// === Game state ===
const bullets = [];
const enemies = [];
const particles = [];
let boss = null;
let bossBullets = [];
let bossHP = 50;

let score = 0;
let level = 1;
let gameOver = false;
let gameRunning = false;
let enemySpeedBoost = 0;

// === Spawners & Intervals ===
let enemySpawner = null;
let bossShooter = null;
let spawnRate = 1000; // default level 1

// === Boss death animation ===
let bossDying = false;
let bossDeathTimer = 0;
let screenShake = 0;

// === Level completion flags ===
let level1Complete = false;
let level2Complete = false;

// === Audio ===
const sfxShoot = new Audio("shoot.mp3");
const sfxHit = new Audio("hit.mp3");
const sfxGameOver = new Audio("https://actions.google.com/sounds/v1/cartoon/concussive_hit_guitar_boing.ogg");
const sfxWin = new Audio("win.mp3");
sfxWin.volume = 0.7;

const bgMusic = new Audio("maxwell.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.4;
let musicOn = true;

// === UI Elements ===
const scoreDisplay = document.getElementById("score");
const musicBtn = document.getElementById("musicToggle");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// Level button
const nextLevelBtn = document.createElement("button");
nextLevelBtn.innerText = "Lanjut Level";
nextLevelBtn.style.position = "absolute";
nextLevelBtn.style.top = "50%";
nextLevelBtn.style.left = "50%";
nextLevelBtn.style.transform = "translate(-50%, -50%)";
nextLevelBtn.style.padding = "15px 25px";
nextLevelBtn.style.borderRadius = "10px";
nextLevelBtn.style.fontSize = "20px";
nextLevelBtn.style.display = "none";
document.body.appendChild(nextLevelBtn);

// === Music Toggle ===
musicBtn.onclick = () => {
  if (musicOn) {
    bgMusic.pause();
    musicBtn.innerText = "🎵 Musik: OFF";
  } else {
    bgMusic.play();
    musicBtn.innerText = "🎵 Musik: ON";
  }
  musicOn = !musicOn;
};

// === Input ===
const keys = {};
document.addEventListener("keydown", (e) => {
  keys[e.key] = true;
  if (e.key === " " && gameRunning) {
    bullets.push({ x: player.x, y: player.y, speed: 11 });
    sfxShoot.cloneNode().play();
  }
});
document.addEventListener("keyup", (e) => delete keys[e.key]);

// === SPAWNER ===
function startEnemySpawner() {
  stopEnemySpawner();
  if (level >= 3) return;
  enemySpawner = setInterval(() => {
    if (gameRunning && !gameOver) spawnEnemy();
  }, spawnRate);
}
function stopEnemySpawner() {
  if (enemySpawner) {
    clearInterval(enemySpawner);
    enemySpawner = null;
  }
}
function spawnEnemy() {
  const size = 25 + Math.random() * 20;
  enemies.push({
    x: canvas.width + 50,
    y: Math.random() * (canvas.height - 100) + 50,
    size,
    dx: -(2 + enemySpeedBoost + Math.random() * 1.5), 
    dy: (Math.random() - 0.5) * 4
  });
}

// === EFFECTS ===
function createExplosion(x, y) {
  for (let i = 0; i < 15; i++) {
    particles.push({
      x, y,
      dx: (Math.random() - 0.5) * 6,
      dy: (Math.random() - 0.5) * 6,
      size: 3 + Math.random() * 3,
      life: 20 + Math.random() * 20
    });
  }
}
function createBossDeathEffect() {
  for (let i = 0; i < 20; i++) {
    particles.push({
      x: boss.x + (Math.random() - 0.5) * boss.size,
      y: boss.y + (Math.random() - 0.5) * boss.size,
      dx: (Math.random() - 0.5) * 12,
      dy: (Math.random() - 0.5) * 12,
      size: 6 + Math.random() * 6,
      life: 30 + Math.random() * 30
    });
  }
  screenShake = Math.max(screenShake, 12);
}

// === DRAW ===
function drawPlayer() {
  ctx.fillStyle = "cyan";
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x - player.size, player.y + player.size);
  ctx.lineTo(player.x - player.size, player.y - player.size);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "red";
  ctx.fillRect(20, canvas.height - 40, 200, 20);
  ctx.fillStyle = "lime";
  ctx.fillRect(20, canvas.height - 40, Math.max(0, player.hp) * 2, 20);
}
function drawEnemies() {
  enemies.forEach(e => {
    ctx.fillStyle = level === 1 ? "violet" : "orange";
    const sides = 5;
    const step = (2 * Math.PI) / sides;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const angle = i * step;
      ctx.lineTo(e.x + Math.cos(angle) * e.size, e.y + Math.sin(angle) * e.size);
    }
    ctx.fill();
  });
}
function drawBullets() {
  ctx.fillStyle = "red";
  bullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}
function drawParticles() {
  particles.forEach((p, i) => {
    ctx.fillStyle = "yellow";
    ctx.fillRect(p.x, p.y, p.size, p.size);
    p.x += p.dx;
    p.y += p.dy;
    p.life--;
    if (p.life <= 0) particles.splice(i, 1);
  });
}
function drawBoss() {
  if (!boss) return;
  if (bossDying && Math.random() < 0.4) return;
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, boss.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.fillRect(boss.x - 60, boss.y - boss.size - 20, 120, 10);
  ctx.fillStyle = "lime";
  ctx.fillRect(boss.x - 60, boss.y - boss.size - 20, (bossHP / 50) * 120, 10);
}
function drawBossBullets() {
  ctx.fillStyle = "yellow";
  bossBullets.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius || 8, 0, Math.PI * 2);
    ctx.fill();
  });
}

// === MOVEMENT ===
function movePlayer() {
  if (keys["ArrowUp"] && player.y > 30) player.y -= player.speed;
  if (keys["ArrowDown"] && player.y < canvas.height - 30) player.y += player.speed;
  if (keys["ArrowLeft"] && player.x > 30) player.x -= player.speed;
  if (keys["ArrowRight"] && player.x < canvas.width / 2) player.x += player.speed;
}
function moveEnemies() {
  enemies.forEach((e, i) => {
    e.x += e.dx;
    e.y += e.dy;
    if (e.y < 40 || e.y > canvas.height - 40) e.dy *= -1;
    if (e.x < -150) enemies.splice(i, 1);
  });
}
function moveBullets() {
  bullets.forEach((b, i) => {
    b.x += b.speed;
    if (b.x > canvas.width + 50) bullets.splice(i, 1);
  });
}
function moveBoss() {
  if (!boss) return;
  if (!bossDying) {
    boss.x += boss.dx * 0.6;
    boss.y += boss.dy * 0.6;
    if (boss.y < 120 || boss.y > canvas.height - 120) boss.dy *= -1;
    if (boss.x < 300) boss.x = 300;
  }
}
function moveBossBullets() {
  bossBullets.forEach((b, i) => {
    b.x += b.dx;
    b.y += b.dy;
    if (b.x < -50 || b.y < -50 || b.y > canvas.height + 50) bossBullets.splice(i, 1);
  });
}

// === COLLISIONS ===
function checkCollisions() {
  bullets.forEach((b, bi) => {
    enemies.forEach((e, ei) => {
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < e.size) {
        bullets.splice(bi,1);
        enemies.splice(ei,1);
        createExplosion(e.x,e.y);
        sfxHit.cloneNode().play();
        score++;
        scoreDisplay.innerText = `Score: ${score}`;

        if(level ===1 && score>=20 && !level1Complete){
          level1Complete=true;
          showNextLevelButton("LEVEL 1 COMPLETE! Klik untuk lanjut level 2",()=>enterLevel(2));
        }

        if(level===2 && score>=40 && !level2Complete){
          level2Complete=true;
          showNextLevelButton("LEVEL 2 COMPLETE! Klik untuk lanjut level 3",()=>enterLevel(3));
        }
      }
    });
  });

  enemies.forEach(e=>{
    const dx=player.x-e.x;
    const dy=player.y-e.y;
    if(Math.sqrt(dx*dx+dy*dy)<player.size+e.size-10){
      player.hp-=20;
      if(player.hp<=0) loseLife();
    }
  });

  if(boss && !bossDying){
    bullets.forEach((b,bi)=>{
      const dx=b.x-boss.x;
      const dy=b.y-boss.y;
      if(Math.sqrt(dx*dx+dy*dy)<boss.size){
        bullets.splice(bi,1);
        bossHP--;
        createExplosion(boss.x,boss.y);
        if(bossHP<=0){
          bossDying=true;
          bossDeathTimer=40;
          stopBossShooting();
        }
      }
    });
  }

  bossBullets.forEach((b,i)=>{
    const dx=player.x-b.x;
    const dy=player.y-b.y;
    if(Math.sqrt(dx*dx+dy*dy)<player.size+(b.radius||8)){
      player.hp-=5;
      bossBullets.splice(i,1);
      if(player.hp<=0) loseLife();
    }
  });
}

// === LOSE / WIN ===
function loseLife(){
  stopEnemySpawner();
  stopBossShooting();
  gameRunning=false;
  gameOver=true;
  sfxGameOver.cloneNode().play();
  restartBtn.classList.add("show");
}

// === SHOW NEXT LEVEL BUTTON ===
function showNextLevelButton(text,onClick){
  stopEnemySpawner();
  gameRunning=false;
  ctx.fillStyle="white";
  ctx.font="40px Poppins";
  ctx.fillText(text,canvas.width/2-250,canvas.height/2-50);
  nextLevelBtn.style.display="block";
  nextLevelBtn.onclick=()=>{
    nextLevelBtn.style.display="none";
    onClick();
  }
}

// === LEVEL FLOW ===
function enterLevel(lvl){
  stopEnemySpawner();
  stopBossShooting();
  enemies.length=0;
  bullets.length=0;
  particles.length=0;
  bossBullets.length=0;
  boss=null;
  bossDying=false;

  level=lvl;
  player.hp=100;
  gameOver=false;
  
  // PERBAIKAN PENTING: Reset Kecepatan dan Spawn Rate ke default Level 1
  enemySpeedBoost = 0; 
  spawnRate = 1000;

  if(lvl===1){
    score=0;
    level1Complete=false;
    level2Complete=false;
    scoreDisplay.innerText=`Score: ${score}`;
    startEnemySpawner();
    gameRunning=true;
    drawGame();
  } else if(lvl===2){
    enemySpeedBoost=2;
    spawnRate=600;
    scoreDisplay.innerText=`Score: ${score}`;
    startEnemySpawner();
    gameRunning=true;
    drawGame();
  } else if(lvl===3){
    stopEnemySpawner();
    spawnBoss();
    startBossShooting();
    gameRunning=true;
    drawGame();
  }
}

// === BOSS SPAWN & SHOOT ===
function spawnBoss(){
  boss={
    x:canvas.width+200,
    y:canvas.height/2,
    size:120,
    dx:-2,
    dy:2
  };
  bossHP=50;
  bossBullets=[];
  bossDying=false;
}
function startBossShooting(){
  stopBossShooting();
  bossShooter=setInterval(()=>{
    if(!boss || !gameRunning || bossDying) return;
    const angleY=(player.y-boss.y)*0.02;
    bossBullets.push({x:boss.x-boss.size-10,y:boss.y,dx:-3,dy:angleY,radius:8});
  },900);
}
function stopBossShooting(){
  if(bossShooter){
    clearInterval(bossShooter);
    bossShooter=null;
  }
}

// === WIN GAME ===
function winGame(){
  stopEnemySpawner();
  stopBossShooting();
  gameRunning=false;
  
  // Hentikan musik latar saat sound win dimainkan
  if (musicOn) bgMusic.pause();
  
  // PERBAIKAN AUDIO: Panggil .play() tanpa .cloneNode() agar bisa dihentikan
  sfxWin.play();

  ctx.fillStyle="yellow";
  ctx.font="50px Poppins";
  ctx.fillText("YOU WIN!", canvas.width/2-120, canvas.height/2);

  // Reset level ke 1 supaya restart mulai dari level 1
  level = 1;

  setTimeout(()=>{
    restartBtn.classList.add("show");
  }, 800);
}

// === MAIN LOOP ===
function drawGame(){
  if(!gameRunning) return;
  if(screenShake>0){
    ctx.save();
    ctx.translate((Math.random()-0.5)*screenShake,(Math.random()-0.5)*screenShake);
    screenShake-=1.2;
    if(screenShake<0) screenShake=0;
  }

  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawPlayer();
  drawEnemies();
  drawBullets();
  drawParticles();
  if(boss) drawBoss();
  drawBossBullets();

  movePlayer();
  moveEnemies();
  moveBullets();
  moveBoss();
  moveBossBullets();
  checkCollisions();

  if(bossDying && boss){
    boss.size*=0.93;
    if(Math.random()<0.35) createBossDeathEffect();
    bossDeathTimer--;
    if(bossDeathTimer<=0){
      createBossDeathEffect();
      screenShake=Math.max(screenShake,12);
      stopBossShooting();
      boss=null;
      bossDying=false;
      winGame();
    }
  }

  if(screenShake>0) ctx.restore();
  requestAnimationFrame(drawGame);
}

// === START / RESTART ===
function startGame(){
  stopEnemySpawner();
  stopBossShooting();
  startBtn.classList.remove("show");
  restartBtn.classList.remove("show");

  // Play musik jika Music ON
  if (musicOn) bgMusic.play();

  // Reset semua state permainan
  score = 0;
  level = 1;
  level1Complete = false;
  level2Complete = false;
  gameOver = false;
  gameRunning = true;
  enemySpeedBoost = 0; 
  spawnRate = 1000; 

  scoreDisplay.innerText = `Score: ${score}`;
  enterLevel(1); // selalu mulai dari level 1
}

restartBtn.onclick = () => {
  restartBtn.classList.remove("show");
  
  // PERBAIKAN AUDIO: Hentikan suara kemenangan yang mungkin masih berjalan dan reset
  sfxWin.pause(); 
  sfxWin.currentTime = 0; 

  // PERBAIKAN SPEED: Reset state Level 1 secara eksplisit sebelum memanggil enterLevel
  score = 0;
  level = 1;
  enemySpeedBoost = 0; 
  spawnRate = 1000; 
  
  // Putar ulang musik Maxwell
  if (musicOn) bgMusic.play();
  
  // Panggil enterLevel(1) untuk membersihkan array dan memulai game loop
  enterLevel(1);
};

// wire Start button
startBtn.classList.add("show");
startBtn.onclick = startGame;

// initial HUD
scoreDisplay.innerText = `Score: ${score}`;