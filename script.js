// Get the canvas element and its 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD elements and state for score, level, difficulty, and countdown timer
const scoreValueEl = document.getElementById("scoreValue");
const levelValueEl = document.getElementById("levelValue");
const difficultyValueEl = document.getElementById("difficultyValue");
const timerValueEl = document.getElementById("timerValue");
const mainMenuScreen = document.getElementById("mainMenuScreen");
const instructionsScreen = document.getElementById("instructionsScreen");
const playBtn = document.getElementById("playBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const backToMenuBtn = document.getElementById("backToMenuBtn");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");
const gameOverActions = document.getElementById("gameOverActions");
const playAgainBtn = document.getElementById("playAgainBtn");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const winActions = document.getElementById("winActions");
const winPlayAgainBtn = document.getElementById("winPlayAgainBtn");
const winMenuBtn = document.getElementById("winMenuBtn");

const difficultySettings = {
  easy: { label: "Easy", defenderSpeed: 1.2, radiusOffset: -2, spreadOffset: 0.02 },
  medium: { label: "Medium", defenderSpeed: 2.3, radiusOffset: 0, spreadOffset: 0 },
  hard: { label: "Hard", defenderSpeed: 3.5, radiusOffset: 2, spreadOffset: -0.02 },
};

let selectedDifficulty = "medium";
let isGameStarted = false;
let score = 0;
let level = 1;
const maxLevel = 5;
let timeLeft = 60;
let gameWon = false;
let isGameOver = false;
let timerIntervalId = null;

function updateHud() {
  scoreValueEl.textContent = score;
  levelValueEl.textContent = level;
  difficultyValueEl.textContent = difficultySettings[selectedDifficulty].label;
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

// Cheerful ascending chime when scoring a try (and winning Level 5)
function playTryScoredSound(isWin) {
  playTone({ frequency: 523, duration: 0.1, type: "triangle", volume: 0.14, delay: 0 });
  playTone({ frequency: 659, duration: 0.1, type: "triangle", volume: 0.14, delay: 0.09 });
  playTone({ frequency: 784, duration: 0.16, type: "triangle", volume: 0.16, delay: 0.18 });

  if (isWin) {
    playTone({ frequency: 1046, duration: 0.25, type: "triangle", volume: 0.18, delay: 0.28 });
  }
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

// Draw the green grass background with alternating mowed stripes
function drawGrass() {
  ctx.fillStyle = "#2b7a36";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const stripeCount = 12;
  const stripeWidth = fieldWidth / stripeCount;

  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#2e843a" : "#277332";
    ctx.fillRect(fieldX + i * stripeWidth, fieldY, stripeWidth, fieldHeight);
  }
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
  clampPlayerToField();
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

  // Oval rugby ball tucked under the right arm (moves with player.x and player.y)
  ctx.fillStyle = ballColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x + radius - 2, y - 4, 5, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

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

// Three stationary defenders positioned above the player on the field
const defenders = [
  {
    x: fieldX + fieldWidth * 0.3,
    y: fieldY + 190,
    radius: 16,
    jerseyColor: "#d32f2f",
    stripeColor: "#ffcdd2",
    skinColor: "#f1c27d",
  },
  {
    x: fieldX + fieldWidth * 0.5,
    y: fieldY + 140,
    radius: 16,
    jerseyColor: "#7b1fa2",
    stripeColor: "#e1bee7",
    skinColor: "#e0ac69",
  },
  {
    x: fieldX + fieldWidth * 0.7,
    y: fieldY + 190,
    radius: 16,
    jerseyColor: "#263238",
    stripeColor: "#cfd8dc",
    skinColor: "#c68642",
  },
];

// Draw a single stationary defender using simple shapes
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

// Update defender positions, size, and patrol speed for the current level and difficulty
function applyLevelDifficulty(currentLevel) {
  const settings = difficultySettings[selectedDifficulty];
  const step = currentLevel - 1;
  const spread = Math.max(0.08, 0.2 - step * 0.02 + settings.spreadOffset);
  const flankY = fieldY + 195 - step * 3;
  const centerY = fieldY + 135 - step * 5;
  const defenderRadius = Math.max(12, 16 + step * 3 + settings.radiusOffset);
  const defenderSpeed = settings.defenderSpeed + step * 0.25;
  const leftEdge = fieldX + defenderRadius + 8;
  const rightEdge = fieldX + fieldWidth - defenderRadius - 8;

  defenders[0].x = fieldX + fieldWidth * (0.5 - spread);
  defenders[0].y = flankY;
  defenders[0].radius = defenderRadius;
  defenders[0].speed = defenderSpeed;
  defenders[0].direction = -1;
  defenders[0].minX = leftEdge;
  defenders[0].maxX = halfwayX - defenderRadius - 4;

  defenders[1].x = fieldX + fieldWidth * 0.5;
  defenders[1].y = centerY;
  defenders[1].radius = defenderRadius;
  defenders[1].speed = defenderSpeed;
  defenders[1].direction = 1;
  defenders[1].minX = leftEdge;
  defenders[1].maxX = rightEdge;

  defenders[2].x = fieldX + fieldWidth * (0.5 + spread);
  defenders[2].y = flankY;
  defenders[2].radius = defenderRadius;
  defenders[2].speed = defenderSpeed;
  defenders[2].direction = 1;
  defenders[2].minX = halfwayX + defenderRadius + 4;
  defenders[2].maxX = rightEdge;
}

// Select difficulty before starting the game
function selectDifficulty(difficulty) {
  if (!difficultySettings[difficulty]) {
    return;
  }

  selectedDifficulty = difficulty;
  for (const button of difficultyButtons) {
    button.classList.toggle("selected", button.dataset.difficulty === difficulty);
  }

  applyLevelDifficulty(level);
  updateHud();
}

// Remove focus from UI buttons so keyboard controls never accidentally trigger them
function clearActiveButtonFocus() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

// Begin gameplay once the user clicks Play on the main menu
function startGame() {
  isGameStarted = true;
  mainMenuScreen.hidden = true;
  instructionsScreen.hidden = true;
  gameOverActions.hidden = true;
  winActions.hidden = true;
  clearActiveButtonFocus();
  applyLevelDifficulty(level);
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

for (const button of difficultyButtons) {
  button.addEventListener("click", () => {
    playButtonClickSound();
    selectDifficulty(button.dataset.difficulty);
  });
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

// Tracks whether the player is currently touching a defender
let isBlockedByDefender = false;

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
  timeLeft = 60;
  gameWon = false;
  isGameOver = false;
  hasScoredTry = false;
  tryMessageUntil = 0;
  levelBannerText = "";
  levelBannerUntil = 0;
  isBlockedByDefender = false;
  selectedRoute = null;

  keys.up = false;
  keys.down = false;
  keys.left = false;
  keys.right = false;

  resetPlayerPosition();
  applyLevelDifficulty(level);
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

// Move defenders horizontally according to the selected difficulty and stop after game over
function updateDefenders() {
  if (!isGameStarted || isGameOver || gameWon) {
    return;
  }

  for (const defender of defenders) {
    defender.x += defender.direction * defender.speed;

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

  drawStatusBanner("Defender Blocked You!", fieldY + 18, 270, 40, "#ef5350", "#ffffff", 18);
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

  hasScoredTry = true;
  score += 10;
  tryMessageUntil = Date.now() + 2200;
  playTryScoredSound(level >= maxLevel);

  if (level < maxLevel) {
    level += 1;
    levelBannerText = `LEVEL ${level}!`;
    levelBannerUntil = Date.now() + 2200;
    applyLevelDifficulty(level);
    resetPlayerPosition();
    hasScoredTry = false;
  } else {
    gameWon = true;
    levelBannerText = "YOU WIN!";
    winActions.hidden = false;
  }

  updateHud();
}

// Display try scored, level-up, and win messages
function drawTryMessage() {
  const now = Date.now();
  const showTryBanner = gameWon || now < tryMessageUntil;
  const showLevelBanner = gameWon || now < levelBannerUntil;

  if (showTryBanner) {
    drawStatusBanner("TRY SCORED!", tryZone.y + tryZone.height + 16, 240, 44, "#ffd54f", "#ffd54f", 20);
  }

  if (showLevelBanner && levelBannerText) {
    const borderColor = gameWon ? "#66bb6a" : "#4fc3f7";
    const textColor = gameWon ? "#66bb6a" : "#ffffff";
    drawStatusBanner(levelBannerText, tryZone.y + tryZone.height + 68, 240, 42, borderColor, textColor, 20);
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
  ctx.fillText("Defender Blocked You!", centerX, boxY + 80);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText(`Final Score: ${score}`, centerX, boxY + 116);

  ctx.fillStyle = "#ffd54f";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.fillText(`Current Level: ${level}`, centerX, boxY + 148);

  ctx.restore();
}

// Render the rugby field
function drawRugbyField() {
  drawGrass();
  drawTryZone();
  drawFieldMarkings();
  drawGoalPosts();
}

// Main animation loop for smooth player movement
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateDefenders();
  updatePlayer();
  drawRugbyField();
  drawRoutes();
  drawDefenders();
  drawPlayer();
  drawBlockedMessage();
  drawTryMessage();
  drawGameOverScreen();
  requestAnimationFrame(gameLoop);
}

applyLevelDifficulty(level);
gameLoop();
