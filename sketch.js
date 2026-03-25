// --- Configuration Constants ---
const TILE_SIZE = 32;
const GRID_WIDTH = 20;
const GRID_HEIGHT = 15;
const TANK_SPEED = 2;
const ENEMY_SPEED = 1;         // Default enemy speed
const ENEMY_SPEED_FAST = 1.5;  // Faster speed for level 4 & 5 enemies
const BULLET_SPEED = 5;
const ROCKET_SPEED = 4;
const MAX_PLAYER_BULLETS = 2;
const MAX_ENEMY_BULLETS_PER_TANK = 1;
const POWERUP_DURATION = 5000;
const ROCKET_EXPLOSION_RADIUS = TILE_SIZE * 1.5;
const MAX_LEVEL = 5; // Game has 5 levels
const MAX_LIVES = 3; // Maximum player lives

// Enemy Shooting Cooldown Ranges (min, max milliseconds)
const ENEMY_SHOOT_COOLDOWN_NORMAL = [1500, 3000];
const ENEMY_SHOOT_COOLDOWN_FAST = [800, 1800]; // Faster shooting for level 5

// Tile Types
const EMPTY = 0;
const WALL = 1;   // Destructible Wall
const GRASS = 2;
const STEEL = 3;  // Indestructible Wall
const BASE = 4;   // The player's base
const STAR = 5;   // Power-up Item identifier

// Colors
const COLOR_BG = [0, 0, 0];
const COLOR_WALL = [150, 75, 0];
const COLOR_STEEL = [128, 128, 128];
const COLOR_GRASS = [0, 100, 0];
const COLOR_BASE = [200, 200, 200];
const COLOR_TANK = [0, 200, 0]; // Fallback color
const COLOR_ENEMY_TANK = [200, 0, 0]; // Fallback color
const COLOR_BULLET = [255, 255, 255];
const COLOR_ENEMY_BULLET = [255, 150, 150];
const COLOR_ROCKET = [255, 100, 0];
const COLOR_LASER = [0, 255, 255];
const COLOR_STAR = [255, 255, 0];
const COLOR_EXPLOSION = [255, 165, 0];
const COLOR_TEXT = [255, 255, 255];

// --- Game Variables ---
let gameMap = [];
let player;
let enemies = [];
let items = [];
let playerBullets = [];
let enemyBullets = [];
let effects = [];
let gameState = 'start';
let currentLevel = 1;
let playerLives = 3;
let enemiesToSpawn = 0;
let enemiesRemaining = 0;
let enemySpawnPoints = [];
let enemySpawnIndex = 0;
let lastEnemySpawnTime = 0;
const ENEMY_SPAWN_DELAY = 2800;
const MAX_ENEMIES_ON_SCREEN = 5;
let gameOverLevel = null;
let gameStartTime = null;
let finalGameTime = null;

// --- Image Variables ---
let playerTankImg;
let enemyTankImg;
let helpImg;

// --- Sound Variables ---
let fireSound;
let tankMovingSound;
let farExplosionSound;
let winSound;
let loseSound;
let xraySound;
let rocketSound;

// ===========================
// --- p5.js Core Functions ---
// ===========================

// --- Updated preload function to load sounds ---
function preload() {
  try {
    // Load images
    playerTankImg = loadImage('tank11.png');
    enemyTankImg = loadImage('tank22.png');
    helpImg = loadImage('help.png');
    console.log("Images preloaded successfully.");

    // Load sounds
    fireSound = loadSound('fire.wav');
    tankMovingSound = loadSound('tankmoving.wav');
    farExplosionSound = loadSound('farexplosion.wav');
    winSound = loadSound('win.wav');
    loseSound = loadSound('lose.wav');
    xraySound = loadSound('xray.wav');
    rocketSound = loadSound('rocket.wav');
    console.log("Sounds preloaded successfully.");
  } catch (error) {
    console.error("Error loading assets:", error);
    playerTankImg = null;
    enemyTankImg = null;
    helpImg = null;
    fireSound = null;
    tankMovingSound = null;
    farExplosionSound = null;
    winSound = null;
    loseSound = null;
    xraySound = null;
    rocketSound = null;
  }
}
// --- End of preload ---

function setup() {
  createCanvas(GRID_WIDTH * TILE_SIZE, GRID_HEIGHT * TILE_SIZE);
  noStroke();
  textAlign(CENTER, CENTER);
  imageMode(CORNER);
  rectMode(CORNER);

  // 设置音量（可选，范围 0.0 到 1.0）
  if (fireSound) fireSound.setVolume(0.5);
  if (tankMovingSound) tankMovingSound.setVolume(0.5);
  if (farExplosionSound) farExplosionSound.setVolume(0.5);
  if (winSound) winSound.setVolume(0.5);
  if (loseSound) loseSound.setVolume(0.5);
  if (xraySound) xraySound.setVolume(0.5);
  if (rocketSound) rocketSound.setVolume(0.5);
}

function draw() {
  background(COLOR_BG);

  switch (gameState) {
    case 'start':
      displayStartScreen();
      break;
    case 'paused':
      drawGameElements();
      displayPausedScreen();
      break;
    case 'playing':
      handleInput();
      trySpawnEnemy();
      if (player) player.update();
      updateEnemies();
      updateBullets();
      updateItems();
      updateEffects();
      checkCollisions();
      drawGameElements();
      if (player && enemiesRemaining <= 0 && enemies.length === 0) {
        levelComplete();
      }
      break;
    case 'showHelp':
      displayHelpScreen();
      break;
    case 'levelComplete':
      drawGameElements();
      displayLevelCompleteScreen();
      break;
    case 'gameOver':
      drawGameElements();
      displayGameOverScreen();
      break;
  }
}

function drawGameElements() {
  drawMap();
  drawItems();
  if (player) player.draw();
  drawEnemies();
  drawGrass();
  drawBullets();
  drawEffects();
  drawUI();
}

function keyPressed() {
  if (gameState === 'start' && keyCode === ENTER) {
    startGame();
  } else if (gameState === 'playing') {
    if (key === ' ') {
      if (player) player.shoot();
    } else if (keyCode === ESCAPE) {
      gameState = 'paused';
    }
  } else if (gameState === 'paused' && keyCode === ESCAPE) {
    gameState = 'playing';
  } else if (gameState === 'showHelp' && keyCode === ENTER) {
    gameState = 'levelComplete';
  } else if (gameState === 'levelComplete' && keyCode === ENTER) {
    if (finalGameTime !== null) {
      finalGameTime = null;
      gameOverLevel = null;
      startGame();
    } else {
      if (currentLevel < MAX_LEVEL) {
        currentLevel++;
        resetLevel(currentLevel);
        gameState = 'playing';
      }
    }
  } else if (gameState === 'gameOver' && keyCode === ENTER) {
    startGame();
  }
}

// --- Game State Management ---
function startGame() {
  if (gameStartTime === null) {
    gameStartTime = millis();
    console.log("Game timer started!");
  }
  playerLives = 3;
  if (gameOverLevel === 5) {
    console.log("Checkpoint: Restarting Level 5.");
    currentLevel = 5;
  } else {
    if (gameOverLevel !== null) {
      gameStartTime = millis();
      console.log("Timer restarted post-game over (not L5).");
    }
    currentLevel = 1;
  }
  gameOverLevel = null;
  resetLevel(currentLevel);
  gameState = 'playing';
}

function resetLevel(levelNumber) {
  playerBullets = [];
  enemyBullets = [];
  enemies = [];
  items = [];
  effects = [];
  loadLevel(levelNumber);
  spawnPlayer();
  enemySpawnIndex = 0;
  lastEnemySpawnTime = millis();
}

function gameOver() {
  if (gameState !== 'gameOver') {
    console.log("Game Over on Level:", currentLevel);
    gameOverLevel = currentLevel;
    gameState = 'gameOver';
    gameStartTime = null;
    finalGameTime = null;
    // 播放游戏失败音效
    if (loseSound) loseSound.play();
  }
}

function levelComplete() {
  if (gameState !== 'playing') return;
  console.log(`Level ${currentLevel} Complete!`);
  if (playerLives < MAX_LIVES) {
    playerLives++;
    console.log(`Life gained! Lives: ${playerLives}`);
  }
  if (currentLevel === MAX_LEVEL) {
    if (gameStartTime !== null) {
      finalGameTime = millis() - gameStartTime;
      console.log("Final Time Calculated:", formatTime(finalGameTime));
      gameStartTime = null;
    }
    // 播放游戏胜利音效
    if (winSound) winSound.play();
    gameState = 'showHelp';
  } else {
    gameState = 'levelComplete';
    setTimeout(() => {
      if (gameState !== 'levelComplete') return;
      if (currentLevel < MAX_LEVEL) {
        currentLevel++;
        resetLevel(currentLevel);
        gameState = 'playing';
      }
    }, 2000);
  }
}

// --- Screen Displays ---
function displayStartScreen() {
  fill(COLOR_TEXT);
  textSize(48);
  text("坦克大战", width / 2, height / 3);
  textSize(24);
  text("按 Enter 开始游戏", width / 2, height / 2);
  textSize(16);
  text("WASD移动, 空格射击, ESC暂停", width / 2, height * 2 / 3);
  textSize(14);
  text("捡起 ★ 获得随机武器!", width / 2, height * 3 / 4);
  text("保护基地 [B]!", width / 2, height * 3 / 4 + 20);
}

function displayPausedScreen() {
  fill(0, 0, 0, 150);
  rect(0, 0, width, height);
  fill(COLOR_TEXT);
  textSize(48);
  text("暂停", width / 2, height / 2);
  textSize(24);
  text("按 ESC 继续", width / 2, height / 2 + 50);
}

function displayHelpScreen() {
  if (helpImg) {
    imageMode(CENTER);
    image(helpImg, width / 2, height / 2, width, height);
    imageMode(CORNER);
  } else {
    fill(COLOR_TEXT);
    textSize(48);
    text("Help Screen", width / 2, height / 2);
    textSize(24);
    text("按 Enter 继续", width / 2, height / 2 + 50);
  }
}

function displayLevelCompleteScreen() {
  fill(0, 0, 0, 180);
  rect(0, 0, width, height);
  fill(COLOR_TEXT);
  textSize(48);
  if (finalGameTime !== null) {
    text("恭喜通关!", width / 2, height / 2 - 30);
    textSize(24);
    text(`最终用时: ${formatTime(finalGameTime)}`, width / 2, height / 2 + 30);
    textSize(18);
    text("按 Enter 再来一局", width / 2, height / 2 + 70);
  } else {
    text(`关卡 ${currentLevel} 完成!`, width / 2, height / 2);
    textSize(20);
    text("准备进入下一关...", width / 2, height / 2 + 50);
  }
}

function displayGameOverScreen() {
  fill(0, 0, 0, 180);
  rect(0, 0, width, height);
  fill(255, 0, 0);
  textSize(48);
  text("游戏结束", width / 2, height / 2 - 30);
  fill(COLOR_TEXT);
  textSize(24);
  text("按 Enter 返回标题", width / 2, height / 2 + 30);
}

function drawUI() {
    fill(COLOR_TANK);
    textSize(16);
    textAlign(LEFT, TOP);
    text(`生命: ${playerLives}`, 10, 10);
    fill(COLOR_TEXT);
    textAlign(CENTER, TOP);
    text(`关卡: ${currentLevel}`, width / 2, 10);
    if (gameState === 'playing' && gameStartTime !== null) {
        let et = millis() - gameStartTime;
        let ts = formatTime(et);
        fill(COLOR_TEXT);
        textSize(14);
        textAlign(CENTER, TOP);
        text(`时间: ${ts}`, width / 2, 30);
    }
    fill(COLOR_ENEMY_TANK);
    textAlign(RIGHT, TOP);
    textSize(16);
    text(`敌人: ${enemiesRemaining}`, width - 10, 10);
    if (player && player.powerUpType !== 'none') {
        let el = millis() - player.powerUpStartTime;
        let rem = ceil((POWERUP_DURATION - el) / 1000);
        if (rem < 0) rem = 0;
        let txt = '', pCol = COLOR_TEXT;
        if (player.powerUpType === 'rocket') {
            txt = '火箭弹';
            pCol = COLOR_ROCKET;
        } else if (player.powerUpType === 'laser') {
            txt = '激光炮';
            pCol = COLOR_LASER;
        }
        fill(pCol);
        textAlign(CENTER, BOTTOM);
        textSize(14);
        text(`${txt}: ${rem}s`, width / 2, height - 10);
    }
    textAlign(CENTER, CENTER);
}

// --- Map Loading and Drawing ---
function loadLevel(levelNumber) {
    gameMap = Array(GRID_HEIGHT).fill(0).map(() => Array(GRID_WIDTH).fill(EMPTY));
    enemySpawnPoints = [];
    items = [];
    let layout = [];
    let baseFound = false;
    let baseX = -1, baseY = -1;
    if (levelNumber === 1) {
        enemiesToSpawn = 3;
        enemySpawnPoints = [[3, 1], [floor(GRID_WIDTH / 2), 1], [GRID_WIDTH - 2, 1]];
        layout = [
            "SWWWWWWWWWWWWWWWWWWS",
            "SW E E E E E E E EES",
            "SW W W W S S W W W WS",
            "S  W G G W S W G G WS",
            "S EWW E EWE E EWW ES",
            "S E E E I E E E E ES",
            "S W WW WWW WWW WW WS",
            "S W E E E E E E E WS",
            "S W E S S S S S E WS",
            "S   E S W W W S E ES",
            "SEW W S W W W S W WES",
            "SEW W S W B W S W WES",
            "SEGGG S WWW S GGGES",
            "SE E E E P E E E EES",
            "SSSSSSSSSSSSSSSSSSSS",
        ];
    } else if (levelNumber === 2) {
        enemiesToSpawn = 5;
        enemySpawnPoints = [[1, 1], [GRID_WIDTH - 2, 1], [1, 5], [GRID_WIDTH - 2, 5], [floor(GRID_WIDTH / 2), 1]];
        layout = [
            "SSSSSSSSSSSSSSSSSSSS",
            "SE E E E E E E E E ES",
            "SWEW W W W W W W WEWS",
            "S E W E E E E E W E S",
            "S W W SSSSSS SSSSWWS",
            "S G E S E IE S E G S",
            "S E W S E EE S W E S",
            "S E W SSSSSS S W E S",
            "S E W E E WWE E W E S",
            "S G W E E I EE W G S",
            "S E W WWWW WWWW W ES",
            "S E E E W B W E E ES",
            "SWEWWSE WWW SEWWES",
            "SE E E G P G E E ES",
            "SSSSSSSSSSSSSSSSSSSS",
        ];
    } else if (levelNumber === 3) {
        enemiesToSpawn = 7;
        enemySpawnPoints = [[1, 1], [GRID_WIDTH - 2, 1], [1, GRID_HEIGHT - 4], [GRID_WIDTH - 2, GRID_HEIGHT - 4], [floor(GRID_WIDTH / 3), 1], [floor(GRID_WIDTH * 2 / 3), 1], [floor(GRID_WIDTH / 2), 5]];
        layout = [
            "SWSWSWSWSWSWSWSWSW S",
            "S E E E E E E E E E S",
            "S W WW WW WW WW W WS",
            "S E E GE E E GE E E S",
            "S WW S WW WW S WW S",
            "S E E S E IE S E E S",
            "S WW S E EE E S WW S",
            "S E E S WW WW S E E S",
            "S WW S E I ES S WW S",
            "S E E S E EE S E E S",
            "S WW WW WW WW WW WW S",
            "S E E E W B W E E E S",
            "S WW WW WWW WW WW S",
            "S E E E E P E E E E S",
            "SSSSSSSSSSSSSSSSSSSS",
        ];
    } else if (levelNumber === 4) {
        enemiesToSpawn = 7;
        enemySpawnPoints = [[1, 1], [GRID_WIDTH - 2, 1], [1, 7], [GRID_WIDTH - 2, 7], [floor(GRID_WIDTH / 2), 1], [4, GRID_HEIGHT - 4], [GRID_WIDTH - 5, GRID_HEIGHT - 4]];
        layout = [
            "SSSSSWWWWWWWWW SSSSS",
            "S E E E E E E E E ES",
            "S W WW S E S WW W S",
            "S E GE S E S GE E S",
            "S W WW S E S WW W S",
            "S E E E EIE E E E S",
            "S WWWWWWW WWWWWWW S",
            "S E E E E E E E E S",
            "S WW S E E E S WW S",
            "S GE S E E E S EG S",
            "S WW S E B E S WW S",
            "S E E WWWWW E E E S",
            "S E E E P E E E E S",
            "S E E E E E E E E S",
            "SSSSSSSSSSSSSSSSSSSS",
        ];
    } else if (levelNumber === 5) {
        enemiesToSpawn = 9;
        enemySpawnPoints = [[1, 1], [18, 1], [10, 1], [1, 7], [18, 7], [4, 9], [15, 9], [4, 1], [15, 1]];
        layout = [
            "SSSSSSSSSSSSSSSSSSSS",
            "S E W E E E E E W E S",
            "S W S WW S SWW S W S",
            "S E S E GE GE S E S",
            "S W S WW S SWW S W S",
            "S E E E E E E E E ES",
            "S WWWW WW WW WWWW S",
            "S E E E SI IS E E ES",
            "S WWWW WW WW WWWW S",
            "S E E E E E E E E ES",
            "S W S WW S SWW S W S",
            "S E S GE W BW GE S E S",
            "S W S WW WWW WW S W S",
            "S E E E E P E E E ES",
            "SSSSSSSSSSSSSSSSSSSS",
        ];
    } else {
        console.error("Invalid level:", levelNumber);
        currentLevel = 1;
        loadLevel(currentLevel);
        return;
    }
    enemiesRemaining = enemiesToSpawn;
    if (layout.length !== GRID_HEIGHT || (layout[0] && layout[0].length !== GRID_WIDTH)) {
        console.error(`Level ${levelNumber} layout mismatch!`);
        return;
    }
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            let char = layout[y][x];
            let Px = x * TILE_SIZE + TILE_SIZE / 2;
            let Py = y * TILE_SIZE + TILE_SIZE / 2;
            if (char === 'W') gameMap[y][x] = WALL;
            else if (char === 'S') gameMap[y][x] = STEEL;
            else if (char === 'G') gameMap[y][x] = GRASS;
            else if (char === 'B') {
                gameMap[y][x] = BASE;
                baseX = x;
                baseY = y;
                baseFound = true;
            } else if (char === 'I') {
                items.push(new Item(Px, Py, 'star'));
                gameMap[y][x] = EMPTY;
            } else gameMap[y][x] = EMPTY;
        }
    }
    if (baseFound) {
        console.log(`Base at [${baseX}, ${baseY}]. Applying protection.`);
        for (let yO = -1; yO <= 1; yO++) {
            for (let xO = -1; xO <= 1; xO++) {
                if (xO === 0 && yO === 0) continue;
                setTile(baseX + xO, baseY + yO, WALL);
            }
        }
    } else {
        console.warn(`Base 'B' not found in layout L${levelNumber}.`);
    }
}

function drawMap() {
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            let t = gameMap[y][x];
            let Px = x * TILE_SIZE;
            let Py = y * TILE_SIZE;
            if (t === WALL) {
                fill(COLOR_WALL);
                rect(Px, Py, TILE_SIZE, TILE_SIZE);
            } else if (t === STEEL) {
                fill(COLOR_STEEL);
                rect(Px, Py, TILE_SIZE, TILE_SIZE);
            } else if (t === BASE) {
                fill(COLOR_BASE);
                rect(Px, Py, TILE_SIZE, TILE_SIZE);
                fill(100);
                rect(Px + TILE_SIZE * 0.2, Py + TILE_SIZE * 0.2, TILE_SIZE * 0.6, TILE_SIZE * 0.6);
            }
        }
    }
}

function drawGrass() {
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            if (gameMap[y][x] === GRASS) {
                fill(COLOR_GRASS[0], COLOR_GRASS[1], COLOR_GRASS[2], 200);
                rect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
        }
    }
}

function getTile(tx, ty) {
    if (tx < 0 || tx >= GRID_WIDTH || ty < 0 || ty >= GRID_HEIGHT) {
        return STEEL;
    }
    if (gameMap && gameMap[ty] && gameMap[ty][tx] !== undefined) {
        return gameMap[ty][tx];
    }
    console.warn(`Invalid map tile access:(${tx},${ty})`);
    return EMPTY;
}

function getTileAt(px, py) {
    return getTile(floor(px / TILE_SIZE), floor(py / TILE_SIZE));
}

function setTile(tx, ty, newType) {
    if (tx >= 0 && tx < GRID_WIDTH && ty >= 0 && ty < GRID_HEIGHT) {
        const cur = gameMap[ty][tx];
        if (cur !== STEEL && cur !== BASE) {
            gameMap[ty][tx] = newType;
        }
    }
}

// --- Items ---
class Item {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.size = TILE_SIZE * 0.7;
        this.active = true;
        this.angle = 0;
        this.scale = 1;
        this.scaleDir = 0.01;
    }
    update() {
        if (!this.active) return;
        this.angle += 0.05;
        this.scale += this.scaleDir;
        if (this.scale > 1.1 || this.scale < 0.9) {
            this.scaleDir *= -1;
        }
    }
    draw() {
        if (!this.active) return;
        push();
        translate(this.x, this.y);
        scale(this.scale);
        rotate(this.angle);
        if (this.type === 'star') {
            fill(COLOR_STAR);
            beginShape();
            for (let i = 0; i < 5; i++) {
                let a = TWO_PI * i / 5 - HALF_PI;
                let x1 = cos(a) * this.size / 2;
                let y1 = sin(a) * this.size / 2;
                vertex(x1, y1);
                a += TWO_PI / 10;
                let x2 = cos(a) * this.size / 4;
                let y2 = sin(a) * this.size / 4;
                vertex(x2, y2);
            }
            endShape(CLOSE);
        }
        pop();
    }
}

function drawItems() {
    for (let i of items) {
        i.draw();
    }
}

function updateItems() {
    for (let i of items) {
        i.update();
    }
}

// --- Visual Effects ---
class ExplosionEffect {
    constructor(x, y, r, dur) {
        this.x = x;
        this.y = y;
        this.maxRadius = r;
        this.duration = dur;
        this.startTime = millis();
        this.active = true;
        this.currentRadius = 0;
    }
    update() {
        if (!this.active) return;
        let el = millis() - this.startTime;
        if (el > this.duration) {
            this.active = false;
            return;
        }
        this.currentRadius = map(el, 0, this.duration * 0.5, 0, this.maxRadius, true);
    }
    draw() {
        if (!this.active) return;
        let el = millis() - this.startTime;
        let alpha = map(el, this.duration * 0.3, this.duration, 255, 0, true);
        fill(COLOR_EXPLOSION[0], COLOR_EXPLOSION[1], COLOR_EXPLOSION[2], alpha);
        ellipse(this.x, this.y, this.currentRadius * 2, this.currentRadius * 2);
    }
}

class LaserEffect {
    constructor(x1, y1, x2, y2, dur) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.duration = dur;
        this.startTime = millis();
        this.active = true;
    }
    update() {
        if (millis() - this.startTime > this.duration) {
            this.active = false;
        }
    }
    draw() {
        if (!this.active) return;
        let el = millis() - this.startTime;
        let alpha = map(el, 0, this.duration, 255, 0, true);
        strokeWeight(4);
        stroke(COLOR_LASER[0], COLOR_LASER[1], COLOR_LASER[2], alpha);
        line(this.x1, this.y1, this.x2, this.y2);
        noStroke();
    }
}

function updateEffects() {
    for (let i = effects.length - 1; i >= 0; i--) {
        effects[i].update();
        if (!effects[i].active) {
            effects.splice(i, 1);
        }
    }
}

function drawEffects() {
    for (let e of effects) {
        e.draw();
    }
}

// --- Tank Base Class ---
class BaseTank {
    constructor(x, y, col, spd) {
        this.x = x;
        this.y = y;
        this.color = col;
        this.speed = spd;
        this.size = TILE_SIZE * 0.8;
        this.dir = 'down';
        this.lastShotTime = 0;
        this.shootCooldown = 1000;
        this.isPlayer = false;
        this.active = true;
        this.powerUpType = 'none';
        this.powerUpStartTime = 0;
    }
    draw() {
        if (!this.active) return;
        push();
        translate(this.x, this.y);
        let angle = 0;
        switch (this.dir) {
            case 'up': angle = 0; break;
            case 'down': angle = PI; break;
            case 'left': angle = -HALF_PI; break;
            case 'right': angle = HALF_PI; break;
        }
        rotate(angle);
        if (this.isPlayer && this.powerUpType !== 'none') {
            let gc;
            if (this.powerUpType === 'rocket') gc = color(COLOR_ROCKET[0], COLOR_ROCKET[1], COLOR_ROCKET[2], 100);
            else if (this.powerUpType === 'laser') gc = color(COLOR_LASER[0], COLOR_LASER[1], COLOR_LASER[2], 100);
            if (gc) {
                noStroke();
                fill(gc);
                ellipse(0, 0, this.size * 1.5, this.size * 1.5);
            }
        }
        let imgToDraw = this.isPlayer ? playerTankImg : enemyTankImg;
        if (imgToDraw) {
            imageMode(CENTER);
            image(imgToDraw, 0, 0, this.size * 1.3, this.size * 1.3);
        } else {
            fill(this.color);
            rectMode(CENTER);
            rect(0, 0, this.size, this.size);
            fill(100);
            rectMode(CORNER);
            rect(-this.size * 0.1, -this.size * 0.8, this.size * 0.2, this.size * 0.6);
        }
        pop();
        rectMode(CORNER);
        imageMode(CORNER);
    }
    canMoveTo(tx, ty) {
        let hs = this.size / 2;
        let i = 1;
        let corners = [
            { x: tx - hs + i, y: ty - hs + i },
            { x: tx + hs - i, y: ty - hs + i },
            { x: tx - hs + i, y: ty + hs - i },
            { x: tx + hs - i, y: ty + hs - i }
        ];
        for (let c of corners) {
            if (c.x <= 0 || c.x >= width || c.y <= 0 || c.y >= height) return false;
            let tile = getTileAt(c.x, c.y);
            if (tile === WALL || tile === STEEL || tile === BASE) return false;
            if (player && player.active && this !== player) {
                if (distSq(tx, ty, player.x, player.y) < pow((this.size + player.size) / 2 * 0.9, 2)) return false;
            }
            for (let o of enemies) {
                if (o.active && this !== o) {
                    if (distSq(tx, ty, o.x, o.y) < pow(this.size * 0.9, 2)) return false;
                }
            }
        }
        return true;
    }
    hit() {
        if (!this.active) return;
        this.active = false;
        effects.push(new ExplosionEffect(this.x, this.y, this.size * 1.2, 300));
    }
}

// --- Player Tank ---
class PlayerTank extends BaseTank {
    constructor(x, y) {
        super(x, y, COLOR_TANK, TANK_SPEED);
        this.shootCooldown = 500;
        this.dir = 'up';
        this.isPlayer = true;
        this.isMoving = false; // 用于控制移动音效
    }
    update() {
        if (!this.active) return;
        if (this.powerUpType !== 'none' && millis() - this.powerUpStartTime > POWERUP_DURATION) {
            console.log("Power-up expired!");
            this.powerUpType = 'none';
        }
        // 如果坦克停止移动，停止移动音效
        if (this.isMoving && !keyIsDown(87) && !keyIsDown(83) && !keyIsDown(65) && !keyIsDown(68)) {
            if (tankMovingSound) tankMovingSound.stop();
            this.isMoving = false;
        }
    }
    move(dir) {
        if (!this.active) return;
        this.dir = dir;
        let nx = this.x, ny = this.y;
        switch (dir) {
            case 'up': ny -= this.speed; break;
            case 'down': ny += this.speed; break;
            case 'left': nx -= this.speed; break;
            case 'right': nx += this.speed; break;
        }
        if (this.canMoveTo(nx, ny)) {
            this.x = nx;
            this.y = ny;
            // 播放移动音效
            if (!this.isMoving && tankMovingSound) {
                tankMovingSound.loop(); // 循环播放移动音效
                this.isMoving = true;
            }
        }
    }
    shoot() {
        if (!this.active) return;
        let now = millis();
        let sx = this.x, sy = this.y;
        let offset = this.size / 2 + 5;
        switch (this.dir) {
            case 'up': sy -= offset; break;
            case 'down': sy += offset; break;
            case 'left': sx -= offset; break;
            case 'right': sx += offset; break;
        }
        if (this.powerUpType === 'rocket') {
            let cd = this.shootCooldown * 1.5;
            if (now - this.lastShotTime > cd) {
                console.log("Firing Rocket!");
                playerBullets.push(new Rocket(sx, sy, this.dir, true));
                this.lastShotTime = now;
                // 播放火箭弹音效
                if (rocketSound) rocketSound.play();
            }
        } else if (this.powerUpType === 'laser') {
            let cd = this.shootCooldown * 2;
            if (now - this.lastShotTime > cd) {
                console.log("Attempting Laser!");
                try {
                    this.fireLaser(sx, sy);
                    this.lastShotTime = now;
                    console.log("Laser ok");
                } catch (e) {
                    console.error("Laser Error:", e);
                    this.lastShotTime = now;
                }
            }
        } else {
            let curNorm = playerBullets.filter(b => b instanceof Bullet && !(b instanceof Rocket)).length;
            if (curNorm < MAX_PLAYER_BULLETS && now - this.lastShotTime > this.shootCooldown) {
                console.log("Firing Bullet!");
                playerBullets.push(new Bullet(sx, sy, this.dir, true));
                this.lastShotTime = now;
                // 播放普通子弹音效
                if (fireSound) fireSound.play();
            }
        }
    }
    fireLaser(sx, sy) {
        console.log("LASER!");
        // 播放激光炮音效
        if (xraySound) xraySound.play();
        let ex = sx, ey = sy;
        let step = TILE_SIZE / 4;
        let cx = sx, cy = sy;
        let stop = false;
        let dx = 0, dy = 0;
        if (this.dir === 'up') dy = -step;
        else if (this.dir === 'down') dy = step;
        else if (this.dir === 'left') dx = -step;
        else if (this.dir === 'right') dx = step;
        while (true) {
            cx += dx;
            cy += dy;
            if (cx < 0 || cx >= width || cy < 0 || cy >= height) {
                ex = max(0, min(width, cx));
                ey = max(0, min(height, cy));
                break;
            }
            let tx = floor(cx / TILE_SIZE);
            let ty = floor(cy / TILE_SIZE);
            let tile = getTile(tx, ty);
            if (tile === WALL) {
                setTile(tx, ty, EMPTY);
            } else if (tile === STEEL || tile === BASE) {
                stop = true;
                if (dx > 0) ex = tx * TILE_SIZE;
                else if (dx < 0) ex = (tx + 1) * TILE_SIZE;
                else ex = cx;
                if (dy > 0) ey = ty * TILE_SIZE;
                else if (dy < 0) ey = (ty + 1) * TILE_SIZE;
                else ey = cy;
                break;
            }
            if (!stop) {
                for (let en of enemies) {
                    if (en.active && cx > en.x - en.size / 2 && cx < en.x + en.size / 2 && cy > en.y - en.size / 2 && cy < en.y + en.size / 2) {
                        en.hit();
                    }
                }
            }
            if (!stop) {
                ex = cx;
                ey = cy;
            } else {
                break;
            }
            if (abs(dx) > 0 && abs(cx - sx) > width * 1.5) break;
            if (abs(dy) > 0 && abs(cy - sy) > height * 1.5) break;
        }
        effects.push(new LaserEffect(sx, sy, ex, ey, 150));
    }
    collectItem(item) {
        if (!this.active || !item.active) return;
        console.log("Collected:", item.type);
        item.active = false;
        if (item.type === 'star') {
            this.powerUpType = random(['rocket', 'laser']);
            this.powerUpStartTime = millis();
            console.log("Power-up:", this.powerUpType);
        }
    }
    hit() {
        if (!this.active) return;
        playerLives--;
        this.active = false;
        this.powerUpType = 'none';
        effects.push(new ExplosionEffect(this.x, this.y, this.size * 1.5, 400));
        if (playerLives <= 0) {
            gameOver();
        } else {
            setTimeout(() => {
                if (gameState !== 'gameOver' && gameState !== 'start') {
                    spawnPlayer();
                }
            }, 1500);
        }
    }
}

// --- Enemy Tank ---
class EnemyTank extends BaseTank {
    constructor(x, y, speed = ENEMY_SPEED, shootCooldownRange = ENEMY_SHOOT_COOLDOWN_NORMAL) {
        super(x, y, COLOR_ENEMY_TANK, speed);
        this.dir = random(['up', 'down', 'left', 'right']);
        this.moveTimer = millis() + random(1000, 3000);
        this.shootCooldownRange = shootCooldownRange;
        this.shootCooldown = random(this.shootCooldownRange[0], this.shootCooldownRange[1]);
        this.lastShotTime = 0;
    }
    update() {
        if (!this.active) return;
        this.tryMove();
        if (millis() > this.moveTimer) {
            this.changeDirection();
            this.moveTimer = millis() + random(1000, 4000);
        }
        this.tryShoot();
    }
    tryMove() {
        let nextX = this.x, nextY = this.y;
        switch (this.dir) {
            case 'up': nextY -= this.speed; break;
            case 'down': nextY += this.speed; break;
            case 'left': nextX -= this.speed; break;
            case 'right': nextX += this.speed; break;
        }
        if (this.canMoveTo(nextX, nextY)) {
            this.x = nextX;
            this.y = nextY;
        } else {
            this.changeDirection();
            this.moveTimer = millis() + random(200, 800);
        }
        if (this.x <= 0 || this.x >= width || this.y <= 0 || this.y >= height) {
            this.active = false;
            return;
        }
    }
    changeDirection() {
        let dirs = ['up', 'down', 'left', 'right'];
        let opp;
        if (this.dir === 'up') opp = 'down';
        else if (this.dir === 'down') opp = 'up';
        else if (this.dir === 'left') opp = 'right';
        else opp = 'left';
        let poss = dirs.filter(d => d !== this.dir && d !== opp);
        if (poss.length > 0 && random() < 0.8) {
            this.dir = random(poss);
        } else {
            let other = dirs.filter(d => d !== this.dir);
            if (other.length > 0) {
                this.dir = random(other);
            } else {
                this.dir = random(dirs);
            }
        }
    }
    tryShoot() {
        let now = millis();
        let myB = enemyBullets.filter(b => b.owner === this && b.active).length;
        if (myB < MAX_ENEMY_BULLETS_PER_TANK && now - this.lastShotTime > this.shootCooldown) {
            let bx = this.x, by = this.y;
            let offset = this.size / 2 + 5;
            switch (this.dir) {
                case 'up': by -= offset; break;
                case 'down': by += offset; break;
                case 'left': bx -= offset; break;
                case 'right': bx += offset; break;
            }
            let newB = new Bullet(bx, by, this.dir, false);
            newB.owner = this;
            enemyBullets.push(newB);
            this.lastShotTime = now;
            this.shootCooldown = random(this.shootCooldownRange[0], this.shootCooldownRange[1]);
        }
    }
    hit() {
        if (!this.active) return;
        super.hit();
        enemiesRemaining--;
    }
}

// --- Enemy Management ---
function trySpawnEnemy() {
    let now = millis();
    if (enemiesToSpawn > 0 && enemies.length < MAX_ENEMIES_ON_SCREEN && now - lastEnemySpawnTime > ENEMY_SPAWN_DELAY) {
        if (!enemySpawnPoints || enemySpawnPoints.length === 0) {
            console.warn("No spawn points.");
            enemiesToSpawn = 0;
            return;
        }
        let spawnIndex = enemySpawnIndex % enemySpawnPoints.length;
        let spawnPoint = enemySpawnPoints[spawnIndex];
        let spawnTileX = spawnPoint[0];
        let spawnTileY = spawnPoint[1];
        if (getTile(spawnTileX, spawnTileY) !== EMPTY) {
            console.warn(`Spawn point ${spawnIndex} at [${spawnTileX}, ${spawnTileY}] is not EMPTY (${getTile(spawnTileX, spawnTileY)}), skipping.`);
            enemySpawnIndex++;
            lastEnemySpawnTime = now - ENEMY_SPAWN_DELAY * 0.75;
            return;
        }
        let spawnPx = spawnTileX * TILE_SIZE + TILE_SIZE / 2;
        let spawnPy = spawnTileY * TILE_SIZE + TILE_SIZE / 2;
        let isClear = true;
        let clearanceSq = pow(TILE_SIZE * 1.5, 2);
        if (player && player.active && distSq(spawnPx, spawnPy, player.x, player.y) < clearanceSq) {
            isClear = false;
        }
        if (isClear) {
            for (let en of enemies) {
                if (en.active && distSq(spawnPx, spawnPy, en.x, en.y) < clearanceSq) {
                    isClear = false;
                    break;
                }
            }
        }
        if (isClear) {
            let enemySpeed = (currentLevel >= 4) ? ENEMY_SPEED_FAST : ENEMY_SPEED;
            let shootRange = (currentLevel === 5) ? ENEMY_SHOOT_COOLDOWN_FAST : ENEMY_SHOOT_COOLDOWN_NORMAL;
            console.log(`Spawning enemy (Pool:${enemiesToSpawn}) spd:${enemySpeed.toFixed(1)} shootCD:[${shootRange[0]}-${shootRange[1]}] at [${spawnTileX},${spawnTileY}]`);
            enemies.push(new EnemyTank(spawnPx, spawnPy, enemySpeed, shootRange));
            enemiesToSpawn--;
            enemySpawnIndex++;
            lastEnemySpawnTime = now;
        } else {
            console.log(`Spawn point ${spawnIndex} at [${spawnTileX}, ${spawnTileY}] blocked by tank, delaying.`);
            lastEnemySpawnTime = now - ENEMY_SPAWN_DELAY * 0.75;
        }
    }
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        if (enemies[i].active) {
            enemies[i].update();
        } else {
            enemies.splice(i, 1);
        }
    }
}

function drawEnemies() {
    for (let e of enemies) {
        e.draw();
    }
}

// --- Player Spawn ---
function spawnPlayer() {
    let sx = floor(GRID_WIDTH / 2) - 2;
    let sy = GRID_HEIGHT - 2;
    let found = false;
    for (let r = 0; r < max(GRID_WIDTH, GRID_HEIGHT) / 2; r++) {
        for (let xo = -r; xo <= r; xo++) {
            for (let yo = -r; yo <= r; yo++) {
                let cx = sx + xo;
                let cy = sy + yo;
                if (cx > 0 && cx < GRID_WIDTH - 1 && cy > 0 && cy < GRID_HEIGHT - 1) {
                    if (getTile(cx, cy) === EMPTY) {
                        sx = cx;
                        sy = cy;
                        found = true;
                        break;
                    }
                }
            }
            if (found) break;
        }
        if (found) break;
    }
    if (!found) {
        console.error("No player spawn!");
        sx = 1;
        sy = 1;
    }
    let spX = sx * TILE_SIZE + TILE_SIZE / 2;
    let spY = sy * TILE_SIZE + TILE_SIZE / 2;
    if (!player) {
        player = new PlayerTank(spX, spY);
    } else {
        player.x = spX;
        player.y = spY;
        player.dir = 'up';
        player.active = true;
        player.powerUpType = 'none';
    }
    console.log(`Player spawned at (${sx},${sy})`);
}

// --- Bullets ---
class Bullet {
    constructor(x, y, dir, isP) {
        this.x = x;
        this.y = y;
        this.dir = dir;
        this.speed = BULLET_SPEED;
        this.size = 8;
        this.isPlayerBullet = isP;
        this.color = isP ? COLOR_BULLET : COLOR_ENEMY_BULLET;
        this.active = true;
        this.owner = null;
    }
    update() {
        if (!this.active) return;
        switch (this.dir) {
            case 'up': this.y -= this.speed; break;
            case 'down': this.y += this.speed; break;
            case 'left': this.x -= this.speed; break;
            case 'right': this.x += this.speed; break;
        }
        if (this.x < 0 || this.x >= width || this.y < 0 || this.y >= height) {
            this.active = false;
        }
    }
    draw() {
        if (!this.active) return;
        fill(this.color);
        push();
        translate(this.x, this.y);
        if (this.dir === 'up' || this.dir === 'down') {
            rect(-this.size / 4, -this.size / 2, this.size / 2, this.size);
        } else {
            rect(-this.size / 2, -this.size / 4, this.size, this.size / 2);
        }
        pop();
    }
    hitEffect() {
        if (!this.active) return;
        this.active = false;
    }
}

class Rocket extends Bullet {
    constructor(x, y, dir, isP) {
        super(x, y, dir, isP);
        this.speed = ROCKET_SPEED;
        this.color = COLOR_ROCKET;
        this.size = 10;
    }
    update() {
        if (!this.active) return;
        switch (this.dir) {
            case 'up': this.y -= this.speed; break;
            case 'down': this.y += this.speed; break;
            case 'left': this.x -= this.speed; break;
            case 'right': this.x += this.speed; break;
        }
        if (this.x <= 0 || this.x >= width || this.y <= 0 || this.y >= height) {
            this.explode();
            return;
        }
        this.checkRocketCollision();
    }
    checkRocketCollision() {
        if (!this.active) return;
        let tx = floor(this.x / TILE_SIZE);
        let ty = floor(this.y / TILE_SIZE);
        let tile = getTile(tx, ty);
        if (tile === WALL || tile === STEEL || tile === BASE) {
            this.explode();
            return;
        }
        if (this.isPlayerBullet) {
            for (let en of enemies) {
                if (en.active && checkBulletTankCollision(this, en)) {
                    this.explode();
                    return;
                }
            }
        }
    }
    explode() {
        if (!this.active) return;
        this.active = false;
        console.log("Rocket Exploded!");
        effects.push(new ExplosionEffect(this.x, this.y, ROCKET_EXPLOSION_RADIUS, 400));
        let rSq = pow(ROCKET_EXPLOSION_RADIUS, 2);
        let ctx = floor(this.x / TILE_SIZE);
        let cty = floor(this.y / TILE_SIZE);
        let rTiles = ceil(ROCKET_EXPLOSION_RADIUS / TILE_SIZE);
        for (let ty = cty - rTiles; ty <= cty + rTiles; ty++) {
            for (let tx = ctx - rTiles; tx <= ctx + rTiles; tx++) {
                let tcx = tx * TILE_SIZE + TILE_SIZE / 2;
                let tcy = ty * TILE_SIZE + TILE_SIZE / 2;
                if (distSq(this.x, this.y, tcx, tcy) <= rSq) {
                    if (getTile(tx, ty) === WALL) {
                        setTile(tx, ty, EMPTY);
                    }
                }
            }
        }
        if (this.isPlayerBullet) {
            for (let en of enemies) {
                if (en.active && distSq(this.x, this.y, en.x, en.y) <= rSq) {
                    en.hit();
                }
            }
        }
    }
    hitEffect() {
        this.explode();
    }
}

function updateBullets() {
    for (let i = playerBullets.length - 1; i >= 0; i--) {
        if (playerBullets[i]) {
            playerBullets[i].update();
            if (!playerBullets[i].active) {
                playerBullets.splice(i, 1);
            }
        }
    }
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        if (enemyBullets[i]) {
            enemyBullets[i].update();
            if (!enemyBullets[i].active) {
                enemyBullets.splice(i, 1);
            }
        }
    }
}

function drawBullets() {
    for (let b of playerBullets) {
        b.draw();
    }
    for (let b of enemyBullets) {
        b.draw();
    }
}

// --- Collision Detection ---
function checkCollisions() {
    if (player && player.active) {
        for (let i = items.length - 1; i >= 0; i--) {
            let item = items[i];
            if (item.active && distSq(player.x, player.y, item.x, item.y) < pow((player.size + item.size) / 2, 2)) {
                player.collectItem(item);
            }
        }
    }
    for (let i = playerBullets.length - 1; i >= 0; i--) {
        let b = playerBullets[i];
        if (!b || !(b instanceof Bullet) || b instanceof Rocket || !b.active) continue;
        let tx = floor(b.x / TILE_SIZE);
        let ty = floor(b.y / TILE_SIZE);
        let tile = getTile(tx, ty);
        if (tile === WALL) {
            b.hitEffect();
            setTile(tx, ty, EMPTY);
            continue;
        }
        if (tile === STEEL || tile === BASE) {
            b.hitEffect();
            continue;
        }
        for (let j = enemies.length - 1; j >= 0; j--) {
            let en = enemies[j];
            if (en.active && checkBulletTankCollision(b, en)) {
                b.hitEffect();
                en.hit();
                // 播放爆炸音效
                if (farExplosionSound) farExplosionSound.play();
                break;
            }
        }
    }
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        let b = enemyBullets[i];
        if (!b || !b.active) continue;
        let tx = floor(b.x / TILE_SIZE);
        let ty = floor(b.y / TILE_SIZE);
        let tile = getTile(tx, ty);
        if (tile === WALL) {
            b.hitEffect();
            setTile(tx, ty, EMPTY);
            continue;
        }
        if (tile === STEEL) {
            b.hitEffect();
            continue;
        }
        if (tile === BASE) {
            b.hitEffect();
            console.log("BASE HIT!");
            effects.push(new ExplosionEffect(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE * 1.5, 500));
            gameOver();
            continue;
        }
        if (player && player.active && checkBulletTankCollision(b, player)) {
            b.hitEffect();
            player.hit();
        }
    }
}

// --- Helpers ---
function checkBulletTankCollision(b, t) {
    let tl = t.x - t.size / 2;
    let tr = t.x + t.size / 2;
    let tt = t.y - t.size / 2;
    let tb = t.y + t.size / 2;
    return (b.x >= tl && b.x <= tr && b.y >= tt && b.y <= tb);
}

function distSq(x1, y1, x2, y2) {
    let dx = x1 - x2;
    let dy = y1 - y2;
    return dx * dx + dy * dy;
}

function handleInput() {
    if (!player || !player.active) return;
    if (keyIsDown(87)) player.move('up');
    else if (keyIsDown(83)) player.move('down');
    else if (keyIsDown(65)) player.move('left');
    else if (keyIsDown(68)) player.move('right');
}

function formatTime(ms) {
    if (ms === null || ms < 0) return "--:--";
    let ts = floor(ms / 1000);
    let m = floor(ts / 60);
    let s = ts % 60;
    let minStr = nf(m, 2);
    let secStr = nf(s, 2);
    return `${minStr}:${secStr}`;
}