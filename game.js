"use strict";

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const MAX_FRAME_DELTA = 0.05;
const PLAYER_SPEED = 330;
const PLAYER_ACCELERATION = 1900;
const PLAYER_AIR_ACCELERATION = 1050;
const PLAYER_FRICTION = 2200;
const PLAYER_AIR_FRICTION = 350;
const GRAVITY = 1900;
const JUMP_STRENGTH = 820;
const PLATFORM_SURFACES = [
  { x: 0, y: 650, width: GAME_WIDTH },
  { x: 315, y: 535, width: 205 },
  { x: 760, y: 535, width: 205 },
  { x: 150, y: 440, width: 170 },
  { x: 960, y: 440, width: 170 },
  { x: 520, y: 365, width: 240 },
  { x: 330, y: 285, width: 135 },
  { x: 815, y: 285, width: 135 }
];

function getUiElements() {
  return {
    canvas: document.getElementById("gameCanvas"),
    loadingScreen: document.getElementById("loadingScreen"),
    loadingBar: document.getElementById("loadingBar"),
    loadingText: document.getElementById("loadingText"),
    loadingPercent: document.getElementById("loadingPercent")
  };
}

function setLoadingProgress(elements, progress, message) {
  if (!elements.loadingBar || !elements.loadingPercent || !elements.loadingText) {
    return;
  }
  const value = Math.min(100, Math.max(0, Math.round(progress)));
  elements.loadingBar.style.width = `${value}%`;
  elements.loadingPercent.textContent = `${value}%`;
  elements.loadingText.textContent = message;
}

function hideLoadingScreen(elements) {
  if (!elements.loadingScreen) {
    return;
  }
  elements.loadingScreen.classList.add("is-hidden");
  elements.loadingScreen.setAttribute("aria-hidden", "true");
}

function runLoadingSequence(elements) {
  if (!elements.loadingScreen) {
    return;
  }
  const stages = [
    { progress: 18, message: "CALIBRATING CANVAS", delay: 180 },
    { progress: 47, message: "CHARGING VACUUM ARRAY", delay: 280 },
    { progress: 76, message: "SYNCING LAB CONSOLE", delay: 300 },
    { progress: 100, message: "SYSTEM READY", delay: 360 }
  ];

  let elapsed = 0;
  stages.forEach((stage) => {
    elapsed += stage.delay;
    window.setTimeout(() => {
      setLoadingProgress(elements, stage.progress, stage.message);
    }, elapsed);
  });

  window.setTimeout(() => hideLoadingScreen(elements), elapsed + 420);
}

function prepareCanvas(canvas) {
  if (!canvas) {
    return null;
  }
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  return context;
}

function resizeCanvas(canvas, context) {
  if (!canvas || !context) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) {
    return;
  }

  const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  const backingWidth = Math.max(1, Math.round(bounds.width * pixelRatio));
  const backingHeight = Math.max(1, Math.round(bounds.height * pixelRatio));

  if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
    canvas.width = backingWidth;
    canvas.height = backingHeight;
  }

  const scale = Math.min(backingWidth / GAME_WIDTH, backingHeight / GAME_HEIGHT);
  const offsetX = (backingWidth - GAME_WIDTH * scale) / 2;
  const offsetY = (backingHeight - GAME_HEIGHT * scale) / 2;
  context.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

function clearCanvas(context, canvas) {
  if (!context || !canvas) {
    return;
  }

  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.restore();
}

function drawTube(context, x, y, scale = 1) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);

  context.fillStyle = "#13231d";
  context.fillRect(-34, 105, 68, 24);
  context.fillStyle = "#244237";
  context.fillRect(-27, 129, 54, 8);

  context.strokeStyle = "rgba(190, 255, 225, 0.48)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-25, 106);
  context.lineTo(-25, 28);
  context.quadraticCurveTo(-25, 8, -6, 8);
  context.lineTo(6, 8);
  context.quadraticCurveTo(25, 8, 25, 28);
  context.lineTo(25, 106);
  context.closePath();
  context.stroke();

  context.fillStyle = "rgba(101, 255, 180, 0.055)";
  context.fill();
  context.fillStyle = "#ffb85c";
  context.shadowColor = "#ffb85c";
  context.shadowBlur = 18;
  context.beginPath();
  context.arc(0, 82, 7, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawPipeRun(context, points, width) {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x, points[index].y);
  }

  context.strokeStyle = "#06100e";
  context.lineWidth = width + 14;
  context.stroke();
  context.strokeStyle = "#31443f";
  context.lineWidth = width + 6;
  context.stroke();
  context.strokeStyle = "#9aa8a2";
  context.lineWidth = width;
  context.stroke();
  context.strokeStyle = "rgba(210, 229, 220, 0.42)";
  context.lineWidth = Math.max(2, width * 0.16);
  context.stroke();

  points.forEach((point, index) => {
    if (index === 0 || index === points.length - 1) {
      context.fillStyle = "#1a2925";
      context.beginPath();
      context.arc(point.x, point.y, width * 0.74, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "#7d918a";
      context.lineWidth = 3;
      context.stroke();
    }
  });
  context.restore();
}

function drawPipeFlange(context, x, y, radius) {
  context.save();
  context.fillStyle = "#263934";
  context.strokeStyle = "#84968f";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = "#111b18";
  context.beginPath();
  context.arc(x, y, radius * 0.48, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawPlatform(context, x, y, width, depth = 24) {
  context.save();
  context.fillStyle = "#172520";
  context.fillRect(x, y + 7, width, depth);
  context.fillStyle = "#4b615a";
  context.fillRect(x, y, width, 8);
  context.fillStyle = "#a3b1ac";
  context.fillRect(x + 5, y, width - 10, 2);
  context.fillStyle = "#0a1210";
  context.fillRect(x + 8, y + depth + 7, width - 16, 9);
  context.strokeStyle = "#61756e";
  context.lineWidth = 2;
  context.strokeRect(x, y, width, depth + 7);

  for (let boltX = x + 18; boltX < x + width - 10; boltX += 42) {
    context.fillStyle = "#ffb85c";
    context.beginPath();
    context.arc(boltX, y + 4, 2.2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawMachinery(context, state) {
  context.save();
  const glow = 0.68 + state.pulse * 0.32;
  context.shadowColor = "#ff9f43";
  context.shadowBlur = 12 + state.pulse * 10;

  [105, 1175].forEach((x) => {
    context.fillStyle = "#1c2b27";
    context.fillRect(x - 48, 272, 96, 182);
    context.fillStyle = "#536861";
    context.fillRect(x - 38, 285, 76, 14);
    context.fillStyle = "#0b1311";
    context.fillRect(x - 30, 320, 60, 94);
    context.fillStyle = `rgba(255, 184, 92, ${glow})`;
    context.beginPath();
    context.arc(x, 368, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#ffdfad";
    context.beginPath();
    context.arc(x, 368, 4, 0, Math.PI * 2);
    context.fill();
  });

  context.shadowBlur = 18 + state.pulse * 12;
  context.fillStyle = "#182923";
  context.fillRect(558, 155, 164, 88);
  context.strokeStyle = "#71877f";
  context.lineWidth = 4;
  context.strokeRect(558, 155, 164, 88);
  context.fillStyle = `rgba(255, 159, 67, ${glow})`;
  context.fillRect(574, 178, 132, 8);
  context.fillStyle = "#ffdfad";
  context.fillRect(590, 178, 36, 8);
  context.restore();
}

function drawAtmosphere(context, state) {
  context.save();
  context.globalCompositeOperation = "screen";
  const beam = context.createLinearGradient(0, 0, 900, 650);
  beam.addColorStop(0, `rgba(101, 255, 180, ${0.035 + state.pulse * 0.018})`);
  beam.addColorStop(0.42, "rgba(101, 255, 180, 0.015)");
  beam.addColorStop(1, "rgba(101, 255, 180, 0)");
  context.fillStyle = beam;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(520, 0);
  context.lineTo(920, 650);
  context.lineTo(390, 650);
  context.closePath();
  context.fill();

  const amberGlow = context.createRadialGradient(640, 555, 10, 640, 555, 340);
  amberGlow.addColorStop(0, `rgba(255, 159, 67, ${0.055 + state.pulse * 0.025})`);
  amberGlow.addColorStop(1, "rgba(255, 159, 67, 0)");
  context.fillStyle = amberGlow;
  context.fillRect(300, 215, 680, 500);
  context.restore();
}

function drawLabBackground(context, state) {
  const gradient = context.createRadialGradient(640, 315, 30, 640, 315, 690);
  gradient.addColorStop(0, "#28453b");
  gradient.addColorStop(0.42, "#10251f");
  gradient.addColorStop(0.78, "#091410");
  gradient.addColorStop(1, "#030606");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  context.strokeStyle = "rgba(101, 255, 180, 0.07)";
  context.lineWidth = 1;
  for (let x = 0; x <= GAME_WIDTH; x += 64) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, GAME_HEIGHT);
    context.stroke();
  }
  for (let y = 0; y <= GAME_HEIGHT; y += 64) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(GAME_WIDTH, y);
    context.stroke();
  }

  context.fillStyle = "#07100d";
  context.fillRect(0, 650, GAME_WIDTH, 70);
  context.fillStyle = "#1a2824";
  context.fillRect(0, 642, GAME_WIDTH, 8);
  context.fillStyle = "#6a7b76";
  context.fillRect(0, 642, GAME_WIDTH, 2);
  context.strokeStyle = "rgba(101, 255, 180, 0.22)";
  context.beginPath();
  context.moveTo(0, 650);
  context.lineTo(GAME_WIDTH, 650);
  context.stroke();

  drawPipeRun(context, [
    { x: 0, y: 105 },
    { x: 180, y: 105 },
    { x: 180, y: 250 },
    { x: 355, y: 250 }
  ], 24);
  drawPipeRun(context, [
    { x: 1280, y: 78 },
    { x: 1090, y: 78 },
    { x: 1090, y: 225 },
    { x: 930, y: 225 }
  ], 24);
  drawPipeRun(context, [
    { x: 55, y: 650 },
    { x: 55, y: 500 },
    { x: 210, y: 500 },
    { x: 210, y: 410 }
  ], 17);
  drawPipeRun(context, [
    { x: 1225, y: 650 },
    { x: 1225, y: 490 },
    { x: 1070, y: 490 },
    { x: 1070, y: 405 }
  ], 17);
  drawPipeFlange(context, 180, 105, 21);
  drawPipeFlange(context, 1090, 78, 21);
  drawPipeFlange(context, 55, 500, 16);
  drawPipeFlange(context, 1225, 490, 16);

  drawMachinery(context, state);
  drawAtmosphere(context, state);

  drawPlatform(context, 315, 535, 205, 26);
  drawPlatform(context, 760, 535, 205, 26);
  drawPlatform(context, 150, 440, 170, 24);
  drawPlatform(context, 960, 440, 170, 24);
  drawPlatform(context, 520, 365, 240, 25);
  drawPlatform(context, 330, 285, 135, 22);
  drawPlatform(context, 815, 285, 135, 22);

  drawTube(context, 120, 395, 0.72);
  drawTube(context, 1160, 395, 0.72);
}

function drawStandbyPanel(context, state) {
  context.textAlign = "center";
  context.fillStyle = "#65ffb4";
  context.font = "22px Courier New";
  context.fillText("VACUUM-TUBE LABORATORY", 640, 248);

  context.fillStyle = "#d8ffe8";
  context.font = "16px Courier New";
  context.fillText("CANVAS ENGINE INITIALIZED", 640, 288);

  context.fillStyle = "#78968a";
  context.font = "13px Courier New";
  context.fillText("PLAYER CONTROL ONLINE", 640, 320);

  context.strokeStyle = "rgba(255, 184, 92, 0.55)";
  context.lineWidth = 2;
  context.strokeRect(500, 365, 280, 54);
  context.fillStyle = `rgba(255, 184, 92, ${0.72 + state.pulse * 0.28})`;
  context.font = "12px Courier New";
  context.fillText("PLAYER READY", 640, 398);
}

function createPlayer() {
  return {
    x: 613,
    y: 568,
    width: 54,
    height: 82,
    facing: 1,
    visualState: "idle",
    runPhase: 0,
    velocityX: 0,
    velocityY: 0,
    grounded: true
  };
}

function createGameState() {
  return {
    elapsed: 0,
    pulse: 0,
    lastTimestamp: 0,
    keys: new Set(),
    jumpRequested: false,
    player: createPlayer()
  };
}

function moveToward(current, target, maximumDelta) {
  if (current < target) {
    return Math.min(current + maximumDelta, target);
  }
  if (current > target) {
    return Math.max(current - maximumDelta, target);
  }
  return target;
}

function detectLanding(player, previousBottom) {
  const currentBottom = player.y + player.height;
  const playerRight = player.x + player.width;
  let landingSurface = null;

  PLATFORM_SURFACES.forEach((surface) => {
    const horizontalOverlap =
      playerRight > surface.x && player.x < surface.x + surface.width;
    const crossedSurface =
      previousBottom <= surface.y + 2 && currentBottom >= surface.y;

    if (
      horizontalOverlap &&
      crossedSurface &&
      player.velocityY >= 0 &&
      (!landingSurface || surface.y < landingSurface.y)
    ) {
      landingSurface = surface;
    }
  });

  if (landingSurface) {
    player.y = landingSurface.y - player.height;
    player.velocityY = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }
}

function updateGame(state, deltaTime) {
  state.elapsed += deltaTime;
  state.pulse = (Math.sin(state.elapsed * 2.4) + 1) / 2;

  const leftPressed = state.keys.has("left");
  const rightPressed = state.keys.has("right");
  const movement = Number(rightPressed) - Number(leftPressed);
  const player = state.player;

  if (movement !== 0) {
    player.facing = movement;
  }

  const acceleration = player.grounded
    ? PLAYER_ACCELERATION
    : PLAYER_AIR_ACCELERATION;
  const friction = player.grounded ? PLAYER_FRICTION : PLAYER_AIR_FRICTION;
  const targetVelocity = movement * PLAYER_SPEED;
  const velocityChange = movement !== 0 ? acceleration : friction;
  player.velocityX = moveToward(
    player.velocityX,
    targetVelocity,
    velocityChange * deltaTime
  );
  player.x += player.velocityX * deltaTime;

  if (state.jumpRequested && player.grounded) {
    player.velocityY = -JUMP_STRENGTH;
    player.grounded = false;
  }
  state.jumpRequested = false;

  const previousBottom = player.y + player.height;
  player.velocityY += GRAVITY * deltaTime;
  player.y += player.velocityY * deltaTime;
  detectLanding(player, previousBottom);

  player.visualState = Math.abs(player.velocityX) > 20 ? "running" : "idle";
  if (player.visualState === "running") {
    player.runPhase += deltaTime * 11;
  }

  player.x = Math.max(0, Math.min(GAME_WIDTH - player.width, player.x));
  player.y = Math.max(0, Math.min(GAME_HEIGHT - player.height, player.y));
}

function drawPlayer(context, player, state) {
  context.save();
  context.translate(player.x + player.width / 2, player.y);
  context.scale(player.facing, 1);
  context.translate(-player.width / 2, 0);

  const idleBob = player.visualState === "idle"
    ? Math.sin(state.elapsed * 3.2) * 1.5
    : 0;
  const stride = player.visualState === "running"
    ? Math.sin(player.runPhase) * 8
    : 0;
  const armSwing = player.visualState === "running"
    ? Math.sin(player.runPhase + Math.PI) * 7
    : 0;

  context.translate(0, idleBob);
  context.fillStyle = "#0a1110";
  context.strokeStyle = "#8ba099";
  context.lineWidth = 3;

  context.save();
  context.translate(16, 58);
  context.rotate(stride * Math.PI / 180);
  context.fillRect(-5, 0, 10, 24);
  context.strokeRect(-5, 0, 10, 24);
  context.restore();

  context.save();
  context.translate(38, 58);
  context.rotate(-stride * Math.PI / 180);
  context.fillRect(-5, 0, 10, 24);
  context.strokeRect(-5, 0, 10, 24);
  context.restore();

  context.fillStyle = "#263b35";
  context.fillRect(9, 28, 36, 34);
  context.strokeRect(9, 28, 36, 34);
  context.fillStyle = "#4d665f";
  context.fillRect(13, 33, 28, 7);
  context.fillStyle = "#ffb85c";
  context.fillRect(18, 45, 18, 4);

  context.save();
  context.translate(10, 35);
  context.rotate(armSwing * Math.PI / 180);
  context.fillStyle = "#1b2b26";
  context.fillRect(-8, 0, 10, 27);
  context.strokeRect(-8, 0, 10, 27);
  context.restore();

  context.save();
  context.translate(44, 35);
  context.rotate(-armSwing * Math.PI / 180);
  context.fillStyle = "#1b2b26";
  context.fillRect(-2, 0, 10, 27);
  context.strokeRect(-2, 0, 10, 27);
  context.restore();

  context.fillStyle = "#1b2b26";
  context.fillRect(13, 8, 28, 24);
  context.strokeRect(13, 8, 28, 24);
  context.fillStyle = "#65ffb4";
  context.shadowColor = "#65ffb4";
  context.shadowBlur = 10;
  context.fillRect(18, 14, 19, 8);
  context.fillStyle = "#d9fff0";
  context.fillRect(31, 16, 6, 4);
  context.restore();
}

function renderGame(context, canvas, state) {
  clearCanvas(context, canvas);
  drawLabBackground(context, state);
  drawStandbyPanel(context, state);
  drawPlayer(context, state.player, state);
}

function handleKeyDown(event) {
  const key = event.code;
  if (key === "ArrowLeft" || key === "KeyA") {
    gameState.keys.add("left");
    event.preventDefault();
  } else if (key === "ArrowRight" || key === "KeyD") {
    gameState.keys.add("right");
    event.preventDefault();
  } else if (key === "Space") {
    event.preventDefault();
    if (!event.repeat && gameState && gameState.player.grounded) {
      gameState.jumpRequested = true;
    }
  }
}

function handleKeyUp(event) {
  const key = event.code;
  if (key === "ArrowLeft" || key === "KeyA") {
    gameState.keys.delete("left");
    event.preventDefault();
  } else if (key === "ArrowRight" || key === "KeyD") {
    gameState.keys.delete("right");
    event.preventDefault();
  } else if (key === "Space") {
    event.preventDefault();
  }
}

let gameState = null;

function gameLoop(context, canvas, state, timestamp) {
  if (!state.lastTimestamp) {
    state.lastTimestamp = timestamp;
  }

  const deltaTime = Math.min(
    Math.max(0, (timestamp - state.lastTimestamp) / 1000),
    MAX_FRAME_DELTA
  );
  state.lastTimestamp = timestamp;

  updateGame(state, deltaTime);
  renderGame(context, canvas, state);
  window.requestAnimationFrame((nextTimestamp) => {
    gameLoop(context, canvas, state, nextTimestamp);
  });
}

function initializeGame() {
  const elements = getUiElements();
  if (!elements.canvas) {
    console.error("Game canvas was not found.");
    return;
  }

  const context = prepareCanvas(elements.canvas);
  if (!context) {
    console.error("HTML5 canvas is not supported by this browser.");
    return;
  }

  resizeCanvas(elements.canvas, context);
  const state = createGameState();
  gameState = state;
  runLoadingSequence(elements);

  const handleResize = () => resizeCanvas(elements.canvas, context);
  window.addEventListener("resize", handleResize);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => state.keys.clear());

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(elements.canvas);
  }

  window.requestAnimationFrame((timestamp) => {
    gameLoop(context, elements.canvas, state, timestamp);
  });
}

document.addEventListener("DOMContentLoaded", initializeGame);
