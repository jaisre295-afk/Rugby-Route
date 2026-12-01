// Get the canvas element and its 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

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
  jerseyColor: "#1565c0",
  accentColor: "#ffd54f",
  skinColor: "#f1c27d",
  ballColor: "#8d4e24",
};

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

  // Oval rugby ball tucked under the right arm
  ctx.fillStyle = ballColor;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x + radius - 2, y - 4, 5, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

// Render the rugby field and player once on load
function drawRugbyField() {
  drawGrass();
  drawFieldMarkings();
  drawGoalPosts();
}

drawRugbyField();
drawPlayer();
