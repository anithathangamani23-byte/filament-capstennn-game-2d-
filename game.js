"use strict";

const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const MAX_FRAME_DELTA = 0.05;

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

function drawLabBackground(context) {
  const gradient = context.createRadialGradient(640, 315, 30, 640, 315, 630);
  gradient.addColorStop(0, "#17372d");
  gradient.addColorStop(0.48, "#0b1d18");
  gradient.addColorStop(1, "#050908");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  context.strokeStyle = "rgba(101, 255, 180, 0.055)";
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

  context.fillStyle = "#08110f";
  context.fillRect(0, 565, GAME_WIDTH, 155);
  context.strokeStyle = "rgba(101, 255, 180, 0.16)";
  context.beginPath();
  context.moveTo(0, 565);
  context.lineTo(GAME_WIDTH, 565);
  context.stroke();

  drawTube(context, 120, 395, 1.15);
  drawTube(context, 1160, 395, 1.15);
  drawTube(context, 270, 440, 0.82);
  drawTube(context, 1010, 440, 0.82);

  context.fillStyle = "rgba(101, 255, 180, 0.08)";
  context.fillRect(390, 508, 500, 57);
  context.strokeStyle = "rgba(101, 255, 180, 0.25)";
  context.strokeRect(390, 508, 500, 57);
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
  context.fillText("AWAITING GAMEPLAY MODULE", 640, 320);

  context.strokeStyle = "rgba(255, 184, 92, 0.55)";
  context.lineWidth = 2;
  context.strokeRect(500, 365, 280, 54);
  context.fillStyle = `rgba(255, 184, 92, ${0.72 + state.pulse * 0.28})`;
  context.font = "12px Courier New";
  context.fillText("SYSTEM STANDBY", 640, 398);
}

function createGameState() {
  return {
    elapsed: 0,
    pulse: 0,
    lastTimestamp: 0
  };
}

function updateGame(state, deltaTime) {
  state.elapsed += deltaTime;
  state.pulse = (Math.sin(state.elapsed * 2.4) + 1) / 2;
}

function renderGame(context, canvas, state) {
  clearCanvas(context, canvas);
  drawLabBackground(context);
  drawStandbyPanel(context, state);
}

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
  runLoadingSequence(elements);

  const handleResize = () => resizeCanvas(elements.canvas, context);
  window.addEventListener("resize", handleResize);

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(elements.canvas);
  }

  window.requestAnimationFrame((timestamp) => {
    gameLoop(context, elements.canvas, state, timestamp);
  });
}

document.addEventListener("DOMContentLoaded", initializeGame);
