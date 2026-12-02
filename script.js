// Get the canvas element and its 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD elements and state for score, level, difficulty, and countdown timer
const scoreValueEl = document.getElementById("scoreValue");
const levelValueEl = document.getElementById("levelValue");
const coinsValueEl = document.getElementById("coinsValue");
const difficultyValueEl = document.getElementById("difficultyValue");
const weatherIconEl = document.getElementById("weatherIcon");
const weatherNameEl = document.getElementById("weatherName");
const timerValueEl = document.getElementById("timerValue");
const mainMenuScreen = document.getElementById("mainMenuScreen");
const instructionsScreen = document.getElementById("instructionsScreen");
const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const backToMenuBtn = document.getElementById("backToMenuBtn");
const gameOverActions = document.getElementById("gameOverActions");
const playAgainBtn = document.getElementById("playAgainBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const winActions = document.getElementById("winActions");
const winPlayAgainBtn = document.getElementById("winPlayAgainBtn");
const winMenuBtn = document.getElementById("winMenuBtn");

// Automatic level-based difficulty and weather environment configurations (Levels 1 to 5)
const levelConfigs = {
  1: {
    difficultyLabel: "Easy",
    weatherName: "Sunny",
    weatherIcon: "☀️",
    bodyBg: "#142218",
    grassLight: "#2e843a",
    grassDark: "#277332",
    ambientOverlay: null,
    wetField: false,
    rainCount: 0,
    rainSpeedBonus: 0,
    fogAlpha: 0,
    windStrength: 0,
    windDirection: 1,
    stormFlash: false,
    defenderCount: 2,
    defenderRadius: 14,
    defenderSpeed: 1.2,
    smartChasers: 0,
    obstacleCount: 1,
    obstacleSpeed: 1.2,
    ballSpeed: 1.6,
  },
  2: {
    difficultyLabel: "Medium",
    weatherName: "Cloudy & Windy",
    weatherIcon: "⛅",
    bodyBg: "#172320",
    grassLight: "#2b7939",
    grassDark: "#246831",
    ambientOverlay: "rgba(180, 200, 215, 0.1)",
    wetField: false,
    rainCount: 0,
    rainSpeedBonus: 0,
    fogAlpha: 0.04,
    windStrength: 0.4,
    windDirection: 1,
    stormFlash: false,
    defenderCount: 3,
    defenderRadius: 15,
    defenderSpeed: 1.9,
    smartChasers: 0,
    obstacleCount: 2,
    obstacleSpeed: 1.8,
    ballSpeed: 2.1,
  },
  3: {
    difficultyLabel: "Hard",
    weatherName: "Rainy",
    weatherIcon: "🌧️",
    bodyBg: "#111e1d",
    grassLight: "#226a36",
    grassDark: "#1c5a2d",
    ambientOverlay: "rgba(35, 70, 95, 0.16)",
    wetField: true,
    rainCount: 90,
    rainSpeedBonus: 1.5,
    fogAlpha: 0.06,
    windStrength: 0.5,
    windDirection: -1,
    stormFlash: false,
    defenderCount: 4,
    defenderRadius: 16,
    defenderSpeed: 2.5,
    smartChasers: 0,
    obstacleCount: 3,
    obstacleSpeed: 2.3,
    ballSpeed: 2.6,
  },
  4: {
    difficultyLabel: "Extra Hard",
    weatherName: "Heavy Rain & Fog",
    weatherIcon: "🌫️",
    bodyBg: "#0f171c",
    grassLight: "#1d5b32",
    grassDark: "#184c2a",
    ambientOverlay: "rgba(25, 45, 65, 0.25)",
    wetField: true,
    rainCount: 140,
    rainSpeedBonus: 3.5,
    fogAlpha: 0.22,
    windStrength: 0.9,
    windDirection: 1,
    stormFlash: false,
    defenderCount: 5,
    defenderRadius: 17,
    defenderSpeed: 3.0,
    smartChasers: 1,
    obstacleCount: 4,
    obstacleSpeed: 2.8,
    ballSpeed: 3.1,
  },
  5: {
    difficultyLabel: "Extreme",
    weatherName: "Stormy",
    weatherIcon: "⛈️",
    bodyBg: "#090f15",
    grassLight: "#174b2b",
    grassDark: "#123e23",
    ambientOverlay: "rgba(12, 22, 38, 0.34)",
    wetField: true,
    rainCount: 185,
    rainSpeedBonus: 5.2,
    fogAlpha: 0.28,
    windStrength: 1.25,
    windDirection: -1,
    stormFlash: true,
    defenderCount: 6,
    defenderRadius: 17,
    defenderSpeed: 3.4,
    smartChasers: 2,
    obstacleCount: 5,
    obstacleSpeed: 3.2,
    ballSpeed: 3.5,
  },
};

let isGameStarted = false;
let score = 0;
let level = 1;
const maxLevel = 5;
let coinsCollected = 0;
let timeLeft = 60;
let gameWon = false;
let isGameOver = false;
let timerIntervalId = null;

function getCurrentLevelConfig(targetLevel = level) {
  return levelConfigs[targetLevel] || levelConfigs[1];
}

function updateWeatherDisplay() {
  const config = getCurrentLevelConfig();
  weatherIconEl.textContent = config.weatherIcon;
  weatherNameEl.textContent = config.weatherName;
  document.body.style.backgroundColor = config.bodyBg;
}

function updateHud() {
  const config = getCurrentLevelConfig();
  scoreValueEl.textContent = score;
  levelValueEl.textContent = level;
  coinsValueEl.textContent = coinsCollected;
  difficultyValueEl.textContent = config.difficultyLabel;
  updateWeatherDisplay();
  timerValueEl.textContent = timeLeft;
}

// Start or restart the 1-second countdown timer
function startTimer() {
  clearInterval(timerIntervalId);
  timerIntervalId = setInterval(() => {
    if (!isGameStarted || isGameOver || gameWon) {
      clearInterval(timerIntervalId);
      return;
    }

    if (timeLeft > 0) {
      timeLeft -= 1;
      updateHud();
    } else {
      clearInterval(timerIntervalId);
    }
  }, 1000);
}

// Initialize HUD values before starting the game
updateHud();

// Web Audio API sound effect helpers (no external audio files required)
let audioCtx = null;
let lastMoveSoundTime = 0;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  return audioCtx;
}

// Play a single synthesized tone with smooth fade-out
function playTone({ frequency, endFrequency = frequency, duration = 0.1, type = "sine", volume = 0.12, delay = 0 }) {
  const ctxAudio = getAudioContext();
  if (!ctxAudio) {
    return;
  }

  const startTime = ctxAudio.currentTime + delay;
  const oscillator = ctxAudio.createOscillator();
  const gainNode = ctxAudio.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  if (endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), startTime + duration);
  }

  gainNode.gain.setValueAtTime(volume, startTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(ctxAudio.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

// Crisp click sound for UI buttons
function playButtonClickSound() {
  playTone({ frequency: 620, endFrequency: 420, duration: 0.06, type: "triangle", volume: 0.12 });
}

// Soft throttled footstep sound while the player is moving
function playMoveSound() {
  const now = Date.now();
  if (now - lastMoveSoundTime < 180) {
    return;
  }

  lastMoveSoundTime = now;
  playTone({ frequency: 160, endFrequency: 95, duration: 0.055, type: "sine", volume: 0.07 });
}

// Cheerful ascending chime when scoring a try (and extra notes for golden bonus or winning)
function playTryScoredSound(isWin, isGolden = false) {
  playTone({ frequency: 523, duration: 0.1, type: "triangle", volume: 0.14, delay: 0 });
  playTone({ frequency: 659, duration: 0.1, type: "triangle", volume: 0.14, delay: 0.09 });
  playTone({ frequency: 784, duration: 0.16, type: "triangle", volume: 0.16, delay: 0.18 });

  if (isGolden) {
    playTone({ frequency: 988, duration: 0.14, type: "triangle", volume: 0.16, delay: 0.25 });
    playTone({ frequency: 1175, duration: 0.2, type: "triangle", volume: 0.17, delay: 0.34 });
  }

  if (isWin) {
    playTone({ frequency: 1046, duration: 0.25, type: "triangle", volume: 0.18, delay: isGolden ? 0.44 : 0.28 });
  }
}

// Bright chime when collecting a coin
function playCoinPickupSound() {
  playTone({ frequency: 988, duration: 0.06, type: "sine", volume: 0.11, delay: 0 });
  playTone({ frequency: 1319, duration: 0.09, type: "sine", volume: 0.12, delay: 0.05 });
}

// Bright double chime when collecting the moving rugby ball
function playBallPickupSound() {
  playTone({ frequency: 660, duration: 0.07, type: "triangle", volume: 0.13, delay: 0 });
  playTone({ frequency: 880, duration: 0.1, type: "triangle", volume: 0.15, delay: 0.06 });
}

// Short tackle thud when colliding with a defender
function playCollisionSound() {
  playTone({ frequency: 180, endFrequency: 65, duration: 0.12, type: "sawtooth", volume: 0.14 });
}

// Descending tones played when the game ends
function playGameOverSound() {
  playTone({ frequency: 330, duration: 0.14, type: "sawtooth", volume: 0.11, delay: 0.1 });
  playTone({ frequency: 247, duration: 0.14, type: "sawtooth", volume: 0.11, delay: 0.24 });
  playTone({ frequency: 165, duration: 0.28, type: "sawtooth", volume: 0.12, delay: 0.38 });
}

// Field layout dimensions inside the canvas
const padding = 30;
const fieldX = padding;
const fieldY = padding;
const fieldWidth = canvas.width - padding * 2;
const fieldHeight = canvas.height - padding * 2;

// Key vertical line positions across the width of the pitch
const inGoalWidth = fieldWidth * 0.1;
const leftTryLine = fieldX + inGoalWidth;
const rightTryLine = fieldX + fieldWidth - inGoalWidth;
const playableWidth = rightTryLine - leftTryLine;

const halfwayX = leftTryLine + playableWidth * 0.5;
const left22Line = leftTryLine + playableWidth * 0.22;
const right22Line = rightTryLine - playableWidth * 0.22;
const left10Line = halfwayX - playableWidth * 0.1;
const right10Line = halfwayX + playableWidth * 0.1;

// Try Zone located at the top end of the rugby field
const tryZone = {
  x: fieldX,
  y: fieldY,
  width: fieldWidth,
  height: 55,
};

// Tracks whether the player has already scored a try and timed status banners
let hasScoredTry = false;
let tryMessageUntil = 0;
let levelBannerText = "";
let levelBannerUntil = 0;
let needBallMessageUntil = 0;
let ballCollectedMessageUntil = 0;
let goldenBonusMessageUntil = 0;
let lastTryWasGolden = false;

// Collectible animated coins spawned across the playing field
let coins = [];

// Special Golden Try Zone that appears randomly along the top Try Zone
const goldenTryZone = {
  active: false,
  x: fieldX + fieldWidth / 2 - 85,
  y: tryZone.y,
  width: 170,
  height: tryZone.height,
  nextToggleAt: 0,
};

// Spawn coins suited to the current level inside the playable field
function spawnCoinsForLevel(currentLevel) {
  const coinCount = 2 + currentLevel; // Level 1: 3 coins up to Level 5: 7 coins
  const minX = fieldX + 45;
  const maxX = fieldX + fieldWidth - 45;
  const minY = tryZone.y + tryZone.height + 35;
  const maxY = fieldY + fieldHeight - 75;

  coins = [];

  for (let i = 0; i < coinCount; i++) {
    let coinX = minX + Math.random() * (maxX - minX);
    let coinY = minY + Math.random() * (maxY - minY);

    for (let attempt = 0; attempt < 20; attempt++) {
      const candidateX = minX + Math.random() * (maxX - minX);
      const candidateY = minY + Math.random() * (maxY - minY);
      const farFromPlayer = Math.hypot(candidateX - player.x, candidateY - player.y) > 70;
      const farFromCoins = coins.every(
        (existing) => Math.hypot(candidateX - existing.x, candidateY - existing.y) > 55
      );

      if (farFromPlayer && farFromCoins) {
        coinX = candidateX;
        coinY = candidateY;
        break;
      }
    }

    coins.push({
      x: coinX,
      y: coinY,
      radius: 11,
      phase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }
}

// Collect coins when the player touches them
function checkCoinCollection() {
  for (const coin of coins) {
    if (coin.collected) {
      continue;
    }

    const distance = Math.hypot(player.x - coin.x, player.y - coin.y);
    if (distance <= player.radius + coin.radius) {
      coin.collected = true;
      coinsCollected += 1;
      updateHud();
      playCoinPickupSound();
    }
  }
}

// Draw animated spinning/bobbing coins on the field
function drawCoins() {
  const time = Date.now() * 0.005;

  for (const coin of coins) {
    if (coin.collected) {
      continue;
    }

    const anim = time + coin.phase;
    const scaleX = 0.55 + 0.45 * Math.abs(Math.cos(anim));
    const bobY = Math.sin(anim) * 3;

    ctx.save();
    ctx.translate(coin.x, coin.y + bobY);

    // Soft golden glow behind the coin
    ctx.fillStyle = "rgba(255, 213, 79, 0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    // Spinning 2D coin body
    ctx.scale(scaleX, 1);

    ctx.fillStyle = "#ffb300";
    ctx.strokeStyle = "#fff8e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffd54f";
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius - 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Vertical shine bar inside the coin
    ctx.strokeStyle = "#fff8e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(0, 5);
    ctx.stroke();

    ctx.restore();
  }
}

// Configure and schedule the random Golden Try Zone for the current level
function resetGoldenTryZone(currentLevel) {
  goldenTryZone.width = Math.max(108, 180 - (currentLevel - 1) * 18);
  goldenTryZone.active = false;
  goldenTryZone.nextToggleAt = Date.now() + 1000 + Math.random() * 1400;
}

function placeGoldenTryZoneRandomly() {
  const margin = 16;
  const minX = fieldX + margin;
  const maxX = fieldX + fieldWidth - goldenTryZone.width - margin;
  goldenTryZone.x = minX + Math.random() * Math.max(0, maxX - minX);
}

// Randomly show, relocate, and hide the Golden Try Zone during gameplay
function updateGoldenTryZone() {
  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  const now = Date.now();
  if (now < goldenTryZone.nextToggleAt) {
    return;
  }

  if (goldenTryZone.active) {
    goldenTryZone.active = false;
    goldenTryZone.nextToggleAt = now + 1500 + Math.random() * 1500;
  } else {
    placeGoldenTryZoneRandomly();
    goldenTryZone.active = true;
    goldenTryZone.nextToggleAt = now + 4500 + Math.random() * 2500;
  }
}

// Draw the glowing Golden Try Zone when active inside the top Try Zone
function drawGoldenTryZone() {
  if (!goldenTryZone.active) {
    return;
  }

  const pulse = 0.65 + 0.35 * Math.sin(Date.now() * 0.008);

  ctx.save();
  ctx.fillStyle = `rgba(255, 193, 7, ${0.42 + pulse * 0.25})`;
  ctx.fillRect(goldenTryZone.x, goldenTryZone.y, goldenTryZone.width, goldenTryZone.height);

  ctx.strokeStyle = "#fff59d";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(goldenTryZone.x, goldenTryZone.y, goldenTryZone.width, goldenTryZone.height);

  ctx.fillStyle = "#18241c";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    "★ GOLDEN +15 ★",
    goldenTryZone.x + goldenTryZone.width / 2,
    goldenTryZone.y + goldenTryZone.height / 2
  );
  ctx.restore();
}

// Dynamic rugby ball that moves randomly across the playable field
const ball = {
  x: fieldX + fieldWidth / 2,
  y: fieldY + fieldHeight * 0.62,
  radius: 12,
  speed: 2.1,
  vx: 0,
  vy: 0,
  collected: false,
  nextDirectionChangeAt: 0,
};

function setRandomBallDirection() {
  const config = getCurrentLevelConfig();
  ball.speed = config.ballSpeed;
  const angle = Math.random() * Math.PI * 2;
  ball.vx = Math.cos(angle) * ball.speed;
  ball.vy = Math.sin(angle) * ball.speed;
  ball.nextDirectionChangeAt = Date.now() + 1000 + Math.random() * 1200;
}

// Spawn the loose rugby ball in a fair playable midfield spot
function resetBall() {
  ball.collected = false;
  const minSpawnX = fieldX + 70;
  const maxSpawnX = fieldX + fieldWidth - 70;
  const minSpawnY = tryZone.y + tryZone.height + 90;
  const maxSpawnY = fieldY + fieldHeight - 120;

  let spawnX = fieldX + fieldWidth / 2;
  let spawnY = fieldY + fieldHeight * 0.62;

  for (let attempt = 0; attempt < 15; attempt++) {
    const candidateX = minSpawnX + Math.random() * (maxSpawnX - minSpawnX);
    const candidateY = minSpawnY + Math.random() * (maxSpawnY - minSpawnY);
    const farFromPlayer = Math.hypot(candidateX - player.x, candidateY - player.y) > 85;
    const farFromDefenders = defenders.every(
      (defender) => Math.hypot(candidateX - defender.x, candidateY - defender.y) > defender.radius + ball.radius + 30
    );

    if (farFromPlayer && farFromDefenders) {
      spawnX = candidateX;
      spawnY = candidateY;
      break;
    }
  }

  ball.x = spawnX;
  ball.y = spawnY;
  setRandomBallDirection();
}

// Move the rugby ball randomly within the field boundaries while uncollected
function updateBall() {
  if (!isGameStarted || isGameOver || gameWon || ball.collected) {
    return;
  }

  const config = getCurrentLevelConfig();

  if (Date.now() >= ball.nextDirectionChangeAt) {
    setRandomBallDirection();
  }

  // Apply gentle wind drift in windy/stormy weather levels
  const windPushX = config.windDirection * config.windStrength * 0.55;
  ball.x += ball.vx + windPushX;
  ball.y += ball.vy;

  const minX = fieldX + ball.radius + 14;
  const maxX = fieldX + fieldWidth - ball.radius - 14;
  const minY = tryZone.y + tryZone.height + ball.radius + 14;
  const maxY = fieldY + fieldHeight - ball.radius - 14;

  if (ball.x <= minX) {
    ball.x = minX;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x >= maxX) {
    ball.x = maxX;
    ball.vx = -Math.abs(ball.vx);
  }

  if (ball.y <= minY) {
    ball.y = minY;
    ball.vy = Math.abs(ball.vy);
  } else if (ball.y >= maxY) {
    ball.y = maxY;
    ball.vy = -Math.abs(ball.vy);
  }
}

// Let the player collect the moving rugby ball on contact
function checkBallCollection() {
  if (ball.collected) {
    return;
  }

  const distance = Math.hypot(player.x - ball.x, player.y - ball.y);
  if (distance <= player.radius + ball.radius) {
    ball.collected = true;
    needBallMessageUntil = 0;
    ballCollectedMessageUntil = Date.now() + 1500;
    playBallPickupSound();
  }
}

// Draw the loose moving rugby ball on the field until collected
function drawBall() {
  if (ball.collected) {
    return;
  }

  ctx.save();

  // Highlight ring so the moving ball is easy to spot
  ctx.strokeStyle = "rgba(255, 213, 79, 0.85)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
  ctx.stroke();

  // Brown oval rugby ball with white outline
  ctx.translate(ball.x, ball.y);
  ctx.rotate(-0.35);

  ctx.fillStyle = player.ballColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Simple rugby ball laces
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(0, 5);
  ctx.moveTo(-3, -2);
  ctx.lineTo(3, -2);
  ctx.moveTo(-3, 2);
  ctx.lineTo(3, 2);
  ctx.stroke();

  ctx.restore();
}

// Draw the Try Zone at the top end of the field
function drawTryZone() {
  ctx.save();

  ctx.fillStyle = "rgba(255, 213, 79, 0.26)";
  ctx.fillRect(tryZone.x, tryZone.y, tryZone.width, tryZone.height);

  // Highlighted bottom edge of the Try Zone
  ctx.strokeStyle = "#ffd54f";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tryZone.x, tryZone.y + tryZone.height);
  ctx.lineTo(tryZone.x + tryZone.width, tryZone.y + tryZone.height);
  ctx.stroke();

  // Try Zone label
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TRY ZONE", tryZone.x + tryZone.width / 2, tryZone.y + tryZone.height / 2);

  ctx.restore();
}

// Draw the green grass background with level-based lighting stripes
function drawGrass() {
  const config = getCurrentLevelConfig();
  ctx.fillStyle = config.grassDark;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const stripeCount = 12;
  const stripeWidth = fieldWidth / stripeCount;

  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? config.grassLight : config.grassDark;
    ctx.fillRect(fieldX + i * stripeWidth, fieldY, stripeWidth, fieldHeight);
  }
}

// Draw wet-field puddles and subtle rain splash ripples on rainy/stormy levels
function drawWetFieldEffect() {
  const config = getCurrentLevelConfig();
  if (!config.wetField) {
    return;
  }

  const time = Date.now() * 0.003;

  ctx.save();
  for (let i = 0; i < 6; i++) {
    const puddleX = fieldX + 120 + ((i * 155) % (fieldWidth - 220));
    const puddleY = tryZone.y + tryZone.height + 65 + ((i * 83) % (fieldHeight - 150));

    ctx.fillStyle = "rgba(130, 200, 235, 0.14)";
    ctx.beginPath();
    ctx.ellipse(puddleX, puddleY, 34, 14, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Expanding raindrop ripple inside the puddle
    const rippleProgress = (time + i * 0.37) % 1;
    ctx.strokeStyle = `rgba(210, 240, 255, ${(1 - rippleProgress) * 0.35})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(puddleX, puddleY, 6 + rippleProgress * 20, 3 + rippleProgress * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// Helper function to draw a straight white line
function drawLine(x1, y1, x2, y2, isDashed = false, lineWidth = 2.5) {
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = lineWidth;

  if (isDashed) {
    ctx.setLineDash([10, 10]);
  }

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// Draw all standard white rugby pitch markings
function drawFieldMarkings() {
  // Outer boundary (touchlines and dead-ball lines)
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(fieldX, fieldY, fieldWidth, fieldHeight);

  // Try lines (solid)
  drawLine(leftTryLine, fieldY, leftTryLine, fieldY + fieldHeight, false, 3);
  drawLine(rightTryLine, fieldY, rightTryLine, fieldY + fieldHeight, false, 3);

  // 22-meter lines (solid)
  drawLine(left22Line, fieldY, left22Line, fieldY + fieldHeight);
  drawLine(right22Line, fieldY, right22Line, fieldY + fieldHeight);

  // Halfway line (solid)
  drawLine(halfwayX, fieldY, halfwayX, fieldY + fieldHeight, false, 3);

  // Center kickoff spot
  drawCircle(halfwayX, fieldY + fieldHeight / 2, 5);

  // 10-meter lines (dashed)
  drawLine(left10Line, fieldY, left10Line, fieldY + fieldHeight, true);
  drawLine(right10Line, fieldY, right10Line, fieldY + fieldHeight, true);

  // 5-meter and 15-meter horizontal dashed lines along top and bottom touchlines
  const offset5m = fieldHeight * 0.08;
  const offset15m = fieldHeight * 0.22;

  drawLine(leftTryLine, fieldY + offset5m, rightTryLine, fieldY + offset5m, true, 2);
  drawLine(leftTryLine, fieldY + fieldHeight - offset5m, rightTryLine, fieldY + fieldHeight - offset5m, true, 2);

  drawLine(leftTryLine, fieldY + offset15m, rightTryLine, fieldY + offset15m, true, 2);
  drawLine(leftTryLine, fieldY + fieldHeight - offset15m, rightTryLine, fieldY + fieldHeight - offset15m, true, 2);
}

// Helper function to draw a small filled circle
function drawCircle(x, y, radius) {
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// Draw simple H-shaped goalposts centered on each try line
function drawGoalPosts() {
  const centerY = fieldY + fieldHeight / 2;
  const postOffset = 22;

  // Left try line posts
  drawCircle(leftTryLine, centerY - postOffset, 4);
  drawCircle(leftTryLine, centerY + postOffset, 4);
  drawLine(leftTryLine, centerY - postOffset, leftTryLine, centerY + postOffset, false, 3);

  // Right try line posts
  drawCircle(rightTryLine, centerY - postOffset, 4);
  drawCircle(rightTryLine, centerY + postOffset, 4);
  drawLine(rightTryLine, centerY - postOffset, rightTryLine, centerY + postOffset, false, 3);
}

// Player object positioned at the bottom center of the rugby field
const player = {
  x: fieldX + fieldWidth / 2,
  y: fieldY + fieldHeight - 45,
  radius: 16,
  speed: 4,
  jerseyColor: "#1565c0",
  accentColor: "#ffd54f",
  skinColor: "#f1c27d",
  ballColor: "#8d4e24",
};

// Track which movement keys are currently pressed
const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
};

function setKeyState(key, isPressed) {
  const normalizedKey = key.toLowerCase();

  if (key === "ArrowUp" || normalizedKey === "w") {
    keys.up = isPressed;
  } else if (key === "ArrowDown" || normalizedKey === "s") {
    keys.down = isPressed;
  } else if (key === "ArrowLeft" || normalizedKey === "a") {
    keys.left = isPressed;
  } else if (key === "ArrowRight" || normalizedKey === "d") {
    keys.right = isPressed;
  }
}

// Running route options displayed from the player's current position
const routeOptions = [
  { id: "left", label: "Left", offsetX: -95, offsetY: -120, color: "#ff7043" },
  { id: "center", label: "Center", offsetX: 0, offsetY: -135, color: "#4fc3f7" },
  { id: "right", label: "Right", offsetX: 95, offsetY: -120, color: "#ff66a3" },
];

// Stores the currently selected route ("left", "center", "right", or null)
let selectedRoute = null;

window.addEventListener("keydown", (event) => {
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  // Select a running route using Left, Up, or Right arrow keys
  if (event.key === "ArrowLeft") {
    selectedRoute = "left";
  } else if (event.key === "ArrowUp") {
    selectedRoute = "center";
  } else if (event.key === "ArrowRight") {
    selectedRoute = "right";
  }

  setKeyState(event.key, true);
});

window.addEventListener("keyup", (event) => {
  setKeyState(event.key, false);
});

// Reset key states if the browser window loses focus
window.addEventListener("blur", () => {
  keys.up = false;
  keys.down = false;
  keys.left = false;
  keys.right = false;
});

// Keep the player, highlight ring, and tucked ball inside the field lines
function clampPlayerToField() {
  const boundaryMargin = player.radius + 6;
  const minX = fieldX + boundaryMargin;
  const maxX = fieldX + fieldWidth - boundaryMargin;
  const minY = fieldY + boundaryMargin;
  const maxY = fieldY + fieldHeight - boundaryMargin;

  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(minY, Math.min(maxY, player.y));
}

// Update player position and keep the player (and ball) inside the field boundaries
function updatePlayer() {
  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  let moveX = 0;
  let moveY = 0;

  if (keys.up) moveY -= 1;
  if (keys.down) moveY += 1;
  if (keys.left) moveX -= 1;
  if (keys.right) moveX += 1;

  // Normalize diagonal movement so speed stays consistent in all directions
  if (moveX !== 0 && moveY !== 0) {
    const diagonalScale = Math.SQRT1_2;
    moveX *= diagonalScale;
    moveY *= diagonalScale;
  }

  const isMoving = moveX !== 0 || moveY !== 0;

  player.x += moveX * player.speed;
  player.y += moveY * player.speed;

  clampPlayerToField();
  handleDefenderCollisions();
  if (isGameOver) {
    return;
  }
  handleObstacleCollisions();
  if (isGameOver) {
    return;
  }
  clampPlayerToField();
  checkCoinCollection();
  checkBallCollection();
  checkTryZone();

  if (isMoving && !isGameOver) {
    playMoveSound();
  }
}

// Draw the rugby player using simple shapes so they stand out from defenders
function drawPlayer() {
  const { x, y, radius, jerseyColor, accentColor, skinColor, ballColor } = player;

  ctx.save();

  // Outer highlight ring to mark the user's player
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
  ctx.stroke();

  // Player shoulders / jersey body
  ctx.fillStyle = jerseyColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gold jersey stripe across the shoulders
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - radius + 4, y);
  ctx.lineTo(x + radius - 4, y);
  ctx.stroke();

  // Player head
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Oval rugby ball tucked under the right arm once collected
  if (ball.collected) {
    ctx.fillStyle = ballColor;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x + radius - 2, y - 4, 5, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// Draw a single route arrow from the player's position toward a target point
function drawRouteArrow(route, isSelected) {
  const startX = player.x;
  const startY = player.y;

  // Keep arrow endpoints inside the field boundaries
  const endX = Math.max(fieldX + 16, Math.min(fieldX + fieldWidth - 16, startX + route.offsetX));
  const endY = Math.max(fieldY + 16, Math.min(fieldY + fieldHeight - 16, startY + route.offsetY));

  const distance = Math.hypot(endX - startX, endY - startY);
  if (distance < 8) {
    return;
  }

  const angle = Math.atan2(endY - startY, endX - startX);
  const headLength = isSelected ? 15 : 11;
  const lineEndX = endX - Math.cos(angle) * (headLength * 0.6);
  const lineEndY = endY - Math.sin(angle) * (headLength * 0.6);

  ctx.save();
  ctx.lineCap = "round";

  // Dim unselected routes slightly once a route has been chosen
  ctx.globalAlpha = isSelected ? 1 : selectedRoute ? 0.45 : 0.85;

  // Gold glow/backing behind the selected route so it stands out clearly
  if (isSelected) {
    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(lineEndX, lineEndY);
    ctx.stroke();
  }

  // Main colored route shaft
  ctx.strokeStyle = route.color;
  ctx.lineWidth = isSelected ? 4.5 : 3;
  if (!isSelected) {
    ctx.setLineDash([8, 6]);
  }
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(lineEndX, lineEndY);
  ctx.stroke();

  // Arrowhead triangle
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - headLength * Math.cos(angle - Math.PI / 6),
    endY - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    endX - headLength * Math.cos(angle + Math.PI / 6),
    endY - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();

  if (isSelected) {
    ctx.strokeStyle = "#ffd54f";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = route.color;
  ctx.fill();

  // Route label near the tip of the arrow
  ctx.font = isSelected ? "bold 13px system-ui, sans-serif" : "bold 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  const labelY = Math.max(fieldY + 14, endY - 8);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
  ctx.strokeText(route.label, endX, labelY);
  ctx.fillStyle = isSelected ? "#ffd54f" : "#ffffff";
  ctx.fillText(route.label, endX, labelY);

  ctx.restore();
}

// Draw all three running routes, rendering the selected route on top
function drawRoutes() {
  for (const route of routeOptions) {
    if (route.id !== selectedRoute) {
      drawRouteArrow(route, false);
    }
  }

  const activeRoute = routeOptions.find((route) => route.id === selectedRoute);
  if (activeRoute) {
    drawRouteArrow(activeRoute, true);
  }
}

// Color styles used as the number of defenders scales up with each level
const defenderStyles = [
  { jerseyColor: "#d32f2f", stripeColor: "#ffcdd2", skinColor: "#f1c27d" },
  { jerseyColor: "#7b1fa2", stripeColor: "#e1bee7", skinColor: "#e0ac69" },
  { jerseyColor: "#263238", stripeColor: "#cfd8dc", skinColor: "#c68642" },
  { jerseyColor: "#00796b", stripeColor: "#b2dfdb", skinColor: "#f1c27d" },
  { jerseyColor: "#e65100", stripeColor: "#ffe0b2", skinColor: "#e0ac69" },
  { jerseyColor: "#283593", stripeColor: "#c5cae9", skinColor: "#c68642" },
];

// Active defenders for the current level
let defenders = [];

// Draw a single defender using simple shapes
function drawDefender(defender) {
  const { x, y, radius, jerseyColor, stripeColor, skinColor } = defender;

  ctx.save();

  // Defender shoulders / jersey body
  ctx.fillStyle = jerseyColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Defender shoulder stripe
  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - radius + 4, y);
  ctx.lineTo(x + radius - 4, y);
  ctx.stroke();

  // Defender head
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Build defenders and scale count, speed, and smart tracking for the current level
function applyLevelDifficulty(currentLevel) {
  const config = getCurrentLevelConfig(currentLevel);
  const defenderCount = config.defenderCount;
  const defenderRadius = config.defenderRadius;
  const defenderSpeed = config.defenderSpeed;
  const leftEdge = fieldX + defenderRadius + 10;
  const rightEdge = fieldX + fieldWidth - defenderRadius - 10;
  const topRowY = tryZone.y + tryZone.height + 42;
  const bottomRowY = fieldY + 285;

  defenders = [];

  for (let i = 0; i < defenderCount; i++) {
    const style = defenderStyles[i % defenderStyles.length];
    const rowRatio = defenderCount === 1 ? 0.5 : i / (defenderCount - 1);
    const y = topRowY + rowRatio * (bottomRowY - topRowY);
    const xRatio = (i + 1) / (defenderCount + 1);
    const isSmart = i >= defenderCount - config.smartChasers;

    defenders.push({
      x: fieldX + fieldWidth * xRatio,
      y,
      radius: defenderRadius,
      speed: defenderSpeed,
      direction: i % 2 === 0 ? -1 : 1,
      minX: leftEdge,
      maxX: rightEdge,
      isSmart,
      jerseyColor: style.jerseyColor,
      stripeColor: style.stripeColor,
      skinColor: style.skinColor,
    });
  }
}

// Remove focus from UI buttons so keyboard controls never accidentally trigger them
function clearActiveButtonFocus() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

// Begin gameplay from Level 1 with automatic level-based weather & difficulty
function startGame() {
  isGameStarted = true;
  mainMenuScreen.hidden = true;
  instructionsScreen.hidden = true;
  gameOverActions.hidden = true;
  winActions.hidden = true;
  clearActiveButtonFocus();
  applyLevelDifficulty(level);
  spawnObstaclesForLevel(level);
  setRandomBallDirection();
  resetGoldenTryZone(level);
  updateHud();
  startTimer();
}

function showInstructions() {
  mainMenuScreen.hidden = true;
  instructionsScreen.hidden = false;
}

function showMainMenu() {
  instructionsScreen.hidden = true;
  mainMenuScreen.hidden = false;
}

playBtn.addEventListener("click", () => {
  playButtonClickSound();
  startGame();
});

instructionsBtn.addEventListener("click", () => {
  playButtonClickSound();
  showInstructions();
});

backToMenuBtn.addEventListener("click", () => {
  playButtonClickSound();
  showMainMenu();
});

// Move the player back to the starting position at the bottom center
function resetPlayerPosition() {
  player.x = fieldX + fieldWidth / 2;
  player.y = fieldY + fieldHeight - 45;
}

// Draw all defenders
function drawDefenders() {
  for (const defender of defenders) {
    drawDefender(defender);
  }
}

// Tracks whether the player is currently touching a defender or obstacle
let isBlockedByDefender = false;
let gameOverReason = "Defender Blocked You!";

// Moving obstacles (tackle bags, cones, hurdles) and dodge visual effects
let obstacles = [];
let dodgeEffects = [];

const obstacleBlueprints = [
  { type: "tackleBag", width: 34, height: 24 },
  { type: "cone", width: 24, height: 26 },
  { type: "hurdle", width: 44, height: 18 },
];

// Spawn horizontal and vertical moving obstacles scaled automatically to the current level
function spawnObstaclesForLevel(currentLevel) {
  const config = getCurrentLevelConfig(currentLevel);
  const obstacleCount = config.obstacleCount;
  const speed = config.obstacleSpeed;

  obstacles = [];
  dodgeEffects = [];

  for (let i = 0; i < obstacleCount; i++) {
    const blueprint = obstacleBlueprints[i % obstacleBlueprints.length];
    const axis = i % 2 === 0 ? "horizontal" : "vertical";
    const minX = fieldX + 22;
    const maxX = fieldX + fieldWidth - blueprint.width - 22;
    const minY = tryZone.y + tryZone.height + 24;
    const maxY = fieldY + fieldHeight - blueprint.height - 85;

    let x;
    let y;
    let vx = 0;
    let vy = 0;

    if (axis === "horizontal") {
      const rowFraction = (i + 1) / (obstacleCount + 1);
      y = minY + 30 + rowFraction * Math.max(40, maxY - minY - 40);
      x = i % 4 === 0 ? minX + 40 : maxX - 40;
      vx = (i % 4 === 0 ? 1 : -1) * speed;
    } else {
      // Keep vertical obstacles offset from the bottom-center player spawn
      const laneOffset = i % 4 === 1 ? 0.24 : 0.76;
      x = Math.max(minX, Math.min(maxX, fieldX + fieldWidth * laneOffset - blueprint.width / 2));
      y = minY + 25;
      vy = speed;
    }

    obstacles.push({
      type: blueprint.type,
      width: blueprint.width,
      height: blueprint.height,
      x,
      y,
      minX,
      maxX,
      minY,
      maxY,
      axis,
      vx,
      vy,
      wasNear: false,
      passedUp: false,
      lastDodgeAt: 0,
      dodgeFlashUntil: 0,
    });
  }
}

// Create a brief visual ring + floating text when the player avoids an obstacle
function spawnDodgeEffect(x, y) {
  dodgeEffects.push({
    x,
    y: y - 10,
    text: "DODGED!",
    createdAt: Date.now(),
    duration: 750,
  });
}

// Move obstacles continuously horizontally or vertically within field boundaries
function updateObstacles() {
  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  for (const obstacle of obstacles) {
    obstacle.x += obstacle.vx;
    obstacle.y += obstacle.vy;

    if (obstacle.x <= obstacle.minX) {
      obstacle.x = obstacle.minX;
      obstacle.vx = Math.abs(obstacle.vx);
    } else if (obstacle.x >= obstacle.maxX) {
      obstacle.x = obstacle.maxX;
      obstacle.vx = -Math.abs(obstacle.vx);
    }

    if (obstacle.y <= obstacle.minY) {
      obstacle.y = obstacle.minY;
      obstacle.vy = Math.abs(obstacle.vy);
    } else if (obstacle.y >= obstacle.maxY) {
      obstacle.y = obstacle.maxY;
      obstacle.vy = -Math.abs(obstacle.vy);
    }
  }
}

// Check player collisions against moving obstacles and trigger dodge effects on clean avoids
function handleObstacleCollisions() {
  const now = Date.now();

  for (const obstacle of obstacles) {
    const closestX = Math.max(obstacle.x, Math.min(player.x, obstacle.x + obstacle.width));
    const closestY = Math.max(obstacle.y, Math.min(player.y, obstacle.y + obstacle.height));
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    const distance = Math.hypot(dx, dy);

    if (distance < player.radius) {
      isBlockedByDefender = true;
      gameOverReason = "Hit a Moving Obstacle!";

      if (distance === 0) {
        player.y = obstacle.y + obstacle.height + player.radius;
      } else {
        const normalX = dx / distance;
        const normalY = dy / distance;
        player.x = closestX + normalX * player.radius;
        player.y = closestY + normalY * player.radius;
      }

      if (!isGameOver && !gameWon) {
        playCollisionSound();
      }
      triggerGameOver();
      return;
    }

    // Track near-miss or clean upward pass to trigger an avoid visual effect
    const edgeGap = distance - player.radius;
    const canTriggerDodge = now - obstacle.lastDodgeAt > 900;

    if (edgeGap < 36) {
      obstacle.wasNear = true;
    } else if (obstacle.wasNear && edgeGap > 50 && canTriggerDodge) {
      obstacle.wasNear = false;
      obstacle.lastDodgeAt = now;
      obstacle.dodgeFlashUntil = now + 450;
      spawnDodgeEffect(player.x, player.y);
    }

    if (
      obstacle.axis === "horizontal" &&
      !obstacle.passedUp &&
      player.y + player.radius < obstacle.y &&
      Math.abs(player.x - (obstacle.x + obstacle.width / 2)) < obstacle.width + 65 &&
      canTriggerDodge
    ) {
      obstacle.passedUp = true;
      obstacle.lastDodgeAt = now;
      obstacle.dodgeFlashUntil = now + 450;
      spawnDodgeEffect(player.x, player.y);
    }
  }
}

// Draw each moving obstacle type (tackle bag, cone, or hurdle)
function drawObstacles() {
  const now = Date.now();

  for (const obstacle of obstacles) {
    const { x, y, width, height, type, dodgeFlashUntil } = obstacle;
    const isDodged = now < dodgeFlashUntil;

    ctx.save();

    if (isDodged) {
      ctx.strokeStyle = "#69f0ae";
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 4, y - 4, width + 8, height + 8);
    }

    if (type === "tackleBag") {
      ctx.fillStyle = "#0277bd";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, width, height);
      ctx.strokeRect(x, y, width, height);

      ctx.fillStyle = "#ffd54f";
      ctx.fillRect(x + 5, y + height / 2 - 3, width - 10, 6);
    } else if (type === "cone") {
      // Base plate
      ctx.fillStyle = "#e65100";
      ctx.fillRect(x, y + height - 5, width, 5);

      // Cone triangle body
      ctx.fillStyle = "#ff6d00";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + width / 2, y);
      ctx.lineTo(x + width - 2, y + height - 5);
      ctx.lineTo(x + 2, y + height - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // White reflective band
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + height * 0.55);
      ctx.lineTo(x + width - 6, y + height * 0.55);
      ctx.stroke();
    } else {
      // Training hurdle posts and striped bar
      ctx.fillStyle = "#37474f";
      ctx.fillRect(x, y, 6, height);
      ctx.fillRect(x + width - 6, y, 6, height);

      ctx.fillStyle = "#e53935";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.fillRect(x + 4, y + 3, width - 8, height - 6);
      ctx.strokeRect(x + 4, y + 3, width - 8, height - 6);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + width / 2 - 5, y + 4, 10, height - 8);
    }

    ctx.restore();
  }
}

// Draw expanding ring and floating text effects when avoiding obstacles
function drawDodgeEffects() {
  const now = Date.now();
  dodgeEffects = dodgeEffects.filter((effect) => now - effect.createdAt < effect.duration);

  for (const effect of dodgeEffects) {
    const progress = (now - effect.createdAt) / effect.duration;
    const alpha = 1 - progress;
    const ringRadius = 18 + progress * 26;
    const textY = effect.y - progress * 24;

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.strokeStyle = "#69f0ae";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.strokeText(effect.text, effect.x, textY);
    ctx.fillStyle = "#69f0ae";
    ctx.fillText(effect.text, effect.x, textY);

    ctx.restore();
  }
}

// End the game when the player collides with a defender
function triggerGameOver() {
  if (isGameOver || gameWon) {
    return;
  }

  isGameOver = true;
  clearInterval(timerIntervalId);
  gameOverActions.hidden = false;
  playGameOverSound();
}

// Shared helper to reset all round state back to Level 1 defaults
function resetGameState() {
  score = 0;
  level = 1;
  coinsCollected = 0;
  timeLeft = 60;
  gameWon = false;
  isGameOver = false;
  hasScoredTry = false;
  tryMessageUntil = 0;
  levelBannerText = "";
  levelBannerUntil = 0;
  needBallMessageUntil = 0;
  ballCollectedMessageUntil = 0;
  goldenBonusMessageUntil = 0;
  lastTryWasGolden = false;
  isBlockedByDefender = false;
  gameOverReason = "Defender Blocked You!";
  selectedRoute = null;

  keys.up = false;
  keys.down = false;
  keys.left = false;
  keys.right = false;

  resetPlayerPosition();
  applyLevelDifficulty(level);
  spawnObstaclesForLevel(level);
  resetBall();
  spawnCoinsForLevel(level);
  resetGoldenTryZone(level);
  gameOverActions.hidden = true;
  winActions.hidden = true;
  updateHud();
}

// Restart the game immediately from the beginning without refreshing the browser
function restartGame() {
  resetGameState();
  clearActiveButtonFocus();
  isGameStarted = true;
  startTimer();
}

// Return to the main menu screen after the game ends
function returnToMainMenu() {
  clearInterval(timerIntervalId);
  isGameStarted = false;
  resetGameState();
  showMainMenu();
}

playAgainBtn.addEventListener("click", () => {
  playButtonClickSound();
  restartGame();
});

gameOverMenuBtn.addEventListener("click", () => {
  playButtonClickSound();
  returnToMainMenu();
});

winPlayAgainBtn.addEventListener("click", () => {
  playButtonClickSound();
  restartGame();
});

winMenuBtn.addEventListener("click", () => {
  playButtonClickSound();
  returnToMainMenu();
});

// Move defenders horizontally (with smart lane tracking at higher levels) and stop after game over
function updateDefenders() {
  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  for (const defender of defenders) {
    if (defender.isSmart && Math.abs(player.y - defender.y) < 165) {
      const diffX = player.x - defender.x;
      if (Math.abs(diffX) > 6) {
        defender.direction = diffX > 0 ? 1 : -1;
      }
      defender.x += defender.direction * (defender.speed * 0.85);
    } else {
      defender.x += defender.direction * defender.speed;
    }

    if (defender.x <= defender.minX) {
      defender.x = defender.minX;
      defender.direction = 1;
    } else if (defender.x >= defender.maxX) {
      defender.x = defender.maxX;
      defender.direction = -1;
    }
  }
}

// Check collision between the player and each defender, preventing pass-through
function handleDefenderCollisions() {
  isBlockedByDefender = false;

  for (const defender of defenders) {
    const dx = player.x - defender.x;
    const dy = player.y - defender.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = player.radius + defender.radius;

    if (distance < minDistance) {
      isBlockedByDefender = true;
      gameOverReason = "Defender Blocked You!";

      if (distance === 0) {
        player.y = defender.y + minDistance;
      } else {
        const normalX = dx / distance;
        const normalY = dy / distance;
        player.x = defender.x + normalX * minDistance;
        player.y = defender.y + normalY * minDistance;
      }

      if (!isGameOver && !gameWon) {
        playCollisionSound();
      }
      triggerGameOver();
      return;
    } else if (distance <= minDistance + 0.5) {
      isBlockedByDefender = true;
    }
  }
}

// Helper to draw a centered status banner on the field
function drawStatusBanner(message, boxY, boxWidth, boxHeight, borderColor, textColor, fontSize = 18) {
  const boxX = (canvas.width - boxWidth) / 2;

  ctx.save();
  ctx.fillStyle = "rgba(20, 20, 20, 0.88)";
  ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(message, canvas.width / 2, boxY + boxHeight / 2);
  ctx.restore();
}

// Display a simple message when the player touches a defender
function drawBlockedMessage() {
  if (!isBlockedByDefender) {
    return;
  }

  drawStatusBanner(gameOverReason, fieldY + 18, 285, 40, "#ef5350", "#ffffff", 18);
}

// Score 10 points and advance the level once when the player reaches the Try Zone
function checkTryZone() {
  if (hasScoredTry || gameWon || isGameOver) {
    return;
  }

  const reachedTryZone = player.y - player.radius <= tryZone.y + tryZone.height;
  if (!reachedTryZone) {
    return;
  }

  if (!ball.collected) {
    needBallMessageUntil = Date.now() + 1400;
    return;
  }

  const scoredInGoldenZone =
    goldenTryZone.active &&
    player.x >= goldenTryZone.x &&
    player.x <= goldenTryZone.x + goldenTryZone.width;

  hasScoredTry = true;
  lastTryWasGolden = scoredInGoldenZone;
  score += scoredInGoldenZone ? 25 : 10;
  tryMessageUntil = Date.now() + 2200;
  if (scoredInGoldenZone) {
    goldenBonusMessageUntil = Date.now() + 2200;
  }
  playTryScoredSound(level >= maxLevel, scoredInGoldenZone);

  if (level < maxLevel) {
    level += 1;
    levelBannerText = `LEVEL ${level}!`;
    levelBannerUntil = Date.now() + 2200;
    applyLevelDifficulty(level);
    spawnObstaclesForLevel(level);
    resetPlayerPosition();
    resetBall();
    spawnCoinsForLevel(level);
    resetGoldenTryZone(level);
    hasScoredTry = false;
  } else {
    gameWon = true;
    levelBannerText = "YOU WIN!";
    winActions.hidden = false;
  }

  updateHud();
}

// Display try scored, golden bonus, level-up, ball prompt, and win messages
function drawTryMessage() {
  const now = Date.now();
  const showTryBanner = gameWon || now < tryMessageUntil;
  const showGoldenBanner = (gameWon && lastTryWasGolden) || now < goldenBonusMessageUntil;
  const showLevelBanner = gameWon || now < levelBannerUntil;

  if (showTryBanner) {
    drawStatusBanner("TRY SCORED!", tryZone.y + tryZone.height + 14, 240, 40, "#ffd54f", "#ffd54f", 20);
  }

  if (showGoldenBanner) {
    drawStatusBanner("GOLDEN TRY BONUS! +15", tryZone.y + tryZone.height + 60, 290, 38, "#ffca28", "#fff59d", 17);
  }

  if (showLevelBanner && levelBannerText) {
    const levelBoxY = showGoldenBanner ? tryZone.y + tryZone.height + 104 : tryZone.y + tryZone.height + 60;
    const borderColor = gameWon ? "#66bb6a" : "#4fc3f7";
    const textColor = gameWon ? "#66bb6a" : "#ffffff";
    drawStatusBanner(levelBannerText, levelBoxY, 240, 40, borderColor, textColor, 20);
  }

  if (!isGameOver && !gameWon && now < needBallMessageUntil) {
    drawStatusBanner("Collect the Ball First!", tryZone.y + tryZone.height + 14, 270, 40, "#ff9800", "#ffffff", 17);
  } else if (!isGameOver && !gameWon && now < ballCollectedMessageUntil && !showTryBanner) {
    drawStatusBanner("Ball Collected! Head to Try Zone!", tryZone.y + tryZone.height + 14, 330, 38, "#66bb6a", "#ffffff", 16);
  }
}

// Display a clear Game Over overlay over the existing game
function drawGameOverScreen() {
  if (!isGameOver) {
    return;
  }

  const boxWidth = 390;
  const boxHeight = 255;
  const boxX = (canvas.width - boxWidth) / 2;
  const boxY = (canvas.height - boxHeight) / 2;
  const centerX = canvas.width / 2;

  ctx.save();

  // Dim the field behind the Game Over card
  ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Game Over card
  ctx.fillStyle = "#18241c";
  ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

  ctx.strokeStyle = "#ef5350";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);

  // Title and stats
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#ef5350";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText("GAME OVER!", centerX, boxY + 42);

  ctx.fillStyle = "#cfd8dc";
  ctx.font = "600 16px system-ui, sans-serif";
  ctx.fillText(gameOverReason, centerX, boxY + 80);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText(`Final Score: ${score}`, centerX, boxY + 116);

  ctx.fillStyle = "#ffd54f";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(`Current Level: ${level}`, centerX, boxY + 148);

  ctx.restore();
}

// Lightweight 2D weather effects (rain, wind streaks, fog, and storm lighting)
const maxRaindrops = 185;
const windStreakCount = 24;
const fogBandCount = 5;
let raindrops = [];
let windStreaks = [];
let fogBands = [];

function createRaindrop(randomY = false) {
  return {
    x: fieldX + Math.random() * fieldWidth,
    y: randomY ? fieldY + Math.random() * fieldHeight : fieldY - Math.random() * 20,
    length: 10 + Math.random() * 10,
    speedY: 6.5 + Math.random() * 3.5,
    alpha: 0.32 + Math.random() * 0.35,
  };
}

function initWeatherEffects() {
  raindrops = [];
  for (let i = 0; i < maxRaindrops; i++) {
    raindrops.push(createRaindrop(true));
  }

  windStreaks = [];
  for (let i = 0; i < windStreakCount; i++) {
    windStreaks.push({
      x: fieldX + Math.random() * fieldWidth,
      y: fieldY + Math.random() * fieldHeight,
      length: 35 + Math.random() * 45,
      speed: 4 + Math.random() * 4,
      alpha: 0.18 + Math.random() * 0.22,
    });
  }

  fogBands = [];
  for (let i = 0; i < fogBandCount; i++) {
    fogBands.push({
      x: fieldX + (i / fogBandCount) * fieldWidth,
      y: fieldY + 60 + ((i * 95) % (fieldHeight - 120)),
      radiusX: 150 + Math.random() * 70,
      radiusY: 55 + Math.random() * 25,
      speed: 0.35 + Math.random() * 0.3,
    });
  }
}

// Update active rain, wind, and fog animations based on the current level's weather
function updateWeatherEffects() {
  const config = getCurrentLevelConfig();

  if (config.rainCount > 0) {
    const windSlantX = config.windDirection * config.windStrength * 2.2;
    for (let i = 0; i < config.rainCount; i++) {
      const drop = raindrops[i];
      drop.x += windSlantX;
      drop.y += drop.speedY + config.rainSpeedBonus;

      if (drop.y > fieldY + fieldHeight || drop.x < fieldX - 15 || drop.x > fieldX + fieldWidth + 15) {
        drop.x = fieldX + Math.random() * fieldWidth;
        drop.y = fieldY - drop.length;
      }
    }
  }

  if (config.windStrength > 0) {
    for (const streak of windStreaks) {
      streak.x += config.windDirection * streak.speed * (0.7 + config.windStrength * 0.8);
      if (config.windDirection > 0 && streak.x > fieldX + fieldWidth + 20) {
        streak.x = fieldX - streak.length;
        streak.y = fieldY + Math.random() * fieldHeight;
      } else if (config.windDirection < 0 && streak.x < fieldX - streak.length - 20) {
        streak.x = fieldX + fieldWidth + 20;
        streak.y = fieldY + Math.random() * fieldHeight;
      }
    }
  }

  if (config.fogAlpha > 0) {
    for (const band of fogBands) {
      band.x += config.windDirection * (band.speed + config.windStrength * 0.35);
      if (band.x > fieldX + fieldWidth + band.radiusX) {
        band.x = fieldX - band.radiusX;
      } else if (band.x < fieldX - band.radiusX) {
        band.x = fieldX + fieldWidth + band.radiusX;
      }
    }
  }
}

// Draw ambient sky tint and occasional Level 5 storm lightning flash
function drawAmbientLighting() {
  const config = getCurrentLevelConfig();
  if (!config.ambientOverlay && !config.stormFlash) {
    return;
  }

  ctx.save();
  if (config.ambientOverlay) {
    ctx.fillStyle = config.ambientOverlay;
    ctx.fillRect(fieldX, fieldY, fieldWidth, fieldHeight);
  }

  if (config.stormFlash) {
    const cycle = Date.now() % 4200;
    if (cycle < 110 || (cycle > 170 && cycle < 240)) {
      ctx.fillStyle = "rgba(225, 242, 255, 0.24)";
      ctx.fillRect(fieldX, fieldY, fieldWidth, fieldHeight);
    }
  }
  ctx.restore();
}

// Draw lightweight angled raindrops clipped inside the playing field
function drawRain() {
  const config = getCurrentLevelConfig();
  if (config.rainCount <= 0) {
    return;
  }

  const windSlantX = config.windDirection * config.windStrength * 2.4;

  ctx.save();
  ctx.beginPath();
  ctx.rect(fieldX, fieldY, fieldWidth, fieldHeight);
  ctx.clip();

  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";

  for (let i = 0; i < config.rainCount; i++) {
    const drop = raindrops[i];
    ctx.strokeStyle = `rgba(185, 228, 255, ${drop.alpha})`;
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x + windSlantX, drop.y + drop.length);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw moving wind streaks across the field on windy/stormy levels
function drawWindEffects() {
  const config = getCurrentLevelConfig();
  if (config.windStrength <= 0) {
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(fieldX, fieldY, fieldWidth, fieldHeight);
  ctx.clip();

  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";

  for (const streak of windStreaks) {
    ctx.strokeStyle = `rgba(225, 245, 255, ${streak.alpha * Math.min(1, config.windStrength)})`;
    ctx.beginPath();
    ctx.moveTo(streak.x, streak.y);
    ctx.lineTo(streak.x + streak.length, streak.y + 3);
    ctx.stroke();
  }

  ctx.restore();
}

// Draw soft drifting fog layers above the pitch on foggy/stormy levels
function drawFogEffect() {
  const config = getCurrentLevelConfig();
  if (config.fogAlpha <= 0) {
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(fieldX, fieldY, fieldWidth, fieldHeight);
  ctx.clip();

  ctx.fillStyle = `rgba(220, 232, 240, ${config.fogAlpha * 0.55})`;
  ctx.fillRect(fieldX, fieldY, fieldWidth, fieldHeight);

  for (const band of fogBands) {
    ctx.fillStyle = `rgba(235, 244, 250, ${config.fogAlpha * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(band.x, band.y, band.radiusX, band.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Render the rugby field
function drawRugbyField() {
  drawGrass();
  drawWetFieldEffect();
  drawTryZone();
  drawGoldenTryZone();
  drawFieldMarkings();
  drawGoalPosts();
}

// Main animation loop for smooth player movement
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateDefenders();
  updateObstacles();
  updateGoldenTryZone();
  updateBall();
  updatePlayer();
  updateWeatherEffects();
  drawRugbyField();
  drawRoutes();
  drawCoins();
  drawBall();
  drawObstacles();
  drawDefenders();
  drawPlayer();
  drawDodgeEffects();
  drawAmbientLighting();
  drawWindEffects();
  drawRain();
  drawFogEffect();
  drawBlockedMessage();
  drawTryMessage();
  drawGameOverScreen();
  requestAnimationFrame(gameLoop);
}

applyLevelDifficulty(level);
spawnObstaclesForLevel(level);
resetBall();
spawnCoinsForLevel(level);
resetGoldenTryZone(level);
initWeatherEffects();
updateHud();
gameLoop();
