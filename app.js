const videoElement = document.getElementById("videoInput");
const outputCanvas = document.getElementById("outputCanvas");
const ctx = outputCanvas.getContext("2d");

const modeLabel = document.getElementById("modeLabel");
const statusDot = document.getElementById("statusDot");
const overlayMsg = document.getElementById("overlayMsg");
const overlayText = document.getElementById("overlayText");
const swatches = Array.from(document.querySelectorAll(".swatch"));

// Offscreen persistent ink layer (equivalent to `canvas = np.zeros(...)` in Python)
const inkCanvas = document.createElement("canvas");
const inkCtx = inkCanvas.getContext("2d");

let currentColor = "#e6beff";
let isEraser = false;
let showSkeleton = true;
let prevX = 0;
let prevY = 0;

function selectTool(swatchEl) {
  swatches.forEach((s) => s.classList.remove("active"));
  swatchEl.classList.add("active");
  const val = swatchEl.dataset.color;
  if (val === "ERASER") {
    isEraser = true;
  } else {
    isEraser = false;
    currentColor = val;
  }
}

swatches.forEach((swatch) => {
  swatch.addEventListener("click", () => selectTool(swatch));
});

function clearInk() {
  inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
  prevX = 0;
  prevY = 0;
}

document.getElementById("clearBtn").addEventListener("click", clearInk);

document.getElementById("skeletonToggle").addEventListener("click", (e) => {
  showSkeleton = !showSkeleton;
  e.target.textContent = `Skeleton: ${showSkeleton ? "ON" : "OFF"}`;
});

document.getElementById("saveBtn").addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = `aircanvas-${Date.now()}.png`;
  link.href = outputCanvas.toDataURL("image/png");
  link.click();
});

window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "c") clearInk();
});

function ensureCanvasSize(w, h) {
  if (outputCanvas.width !== w || outputCanvas.height !== h) {
    outputCanvas.width = w;
    outputCanvas.height = h;
    inkCanvas.width = w;
    inkCanvas.height = h;
  }
}

function drawTopOverlayPalette(w) {
  const boxW = w / swatches.length;
  swatches.forEach((swatch, i) => {
    const val = swatch.dataset.color;
    const x = i * boxW;
    ctx.fillStyle = val === "ERASER" ? "rgba(15, 23, 42, 0.85)" : val;
    ctx.fillRect(x, 0, boxW, 52);

    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.strokeRect(x, 0, boxW, 52);

    ctx.fillStyle = val === "ERASER" ? "#f8fafc" : "#090d16";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(swatch.dataset.name, x + boxW / 2, 31);
  });
}

function onResults(results) {
  overlayMsg.classList.add("hidden");
  statusDot.classList.add("live");

  const w = results.image.width || 1280;
  const h = results.image.height || 720;
  ensureCanvasSize(w, h);

  // Mirror webcam feed horizontally
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(results.image, 0, 0, w, h);

  if (showSkeleton && results.multiHandLandmarks) {
    for (const landmarks of results.multiHandLandmarks) {
      drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
        color: "#38bdf8",
        lineWidth: 2,
      });
      drawLandmarks(ctx, landmarks, {
        color: "#e6beff",
        lineWidth: 1,
        radius: 3,
      });
    }
  }
  ctx.restore();

  // Composite persistent drawing layer onto live frame
  ctx.drawImage(inkCanvas, 0, 0);
  drawTopOverlayPalette(w);

  let mode = "READY";

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    const hand = results.multiHandLandmarks[0];
    const indexUp = hand[8].y < hand[6].y;
    const middleUp = hand[12].y < hand[10].y;

    // Mirror X coordinate to match flipped display
    const x = (1 - hand[8].x) * w;
    const y = hand[8].y * h;

    if (indexUp && middleUp) {
      mode = "SELECT COLOR";
      prevX = 0;
      prevY = 0;

      if (y < 56) {
        const idx = Math.min(
          swatches.length - 1,
          Math.max(0, Math.floor(x / (w / swatches.length)))
        );
        selectTool(swatches[idx]);
      }

      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = isEraser ? "#ffffff" : currentColor;
      ctx.fill();
    } else if (indexUp && !middleUp) {
      mode = isEraser ? "ERASING" : "DRAWING";

      ctx.beginPath();
      ctx.arc(x, y, isEraser ? 20 : 8, 0, Math.PI * 2);
      ctx.fillStyle = isEraser ? "rgba(255,255,255,0.6)" : currentColor;
      ctx.fill();

      if (prevX === 0 && prevY === 0) {
        prevX = x;
        prevY = y;
      }

      inkCtx.save();
      inkCtx.lineCap = "round";
      inkCtx.lineJoin = "round";
      if (isEraser) {
        inkCtx.globalCompositeOperation = "destination-out";
        inkCtx.lineWidth = 42;
      } else {
        inkCtx.globalCompositeOperation = "source-over";
        inkCtx.strokeStyle = currentColor;
        inkCtx.lineWidth = 8;
      }
      inkCtx.beginPath();
      inkCtx.moveTo(prevX, prevY);
      inkCtx.lineTo(x, y);
      inkCtx.stroke();
      inkCtx.restore();

      prevX = x;
      prevY = y;
    } else {
      prevX = 0;
      prevY = 0;
    }
  } else {
    prevX = 0;
    prevY = 0;
  }

  modeLabel.textContent = `MODE: ${mode}`;
}
let facingMode = "user"; // "user" = front camera, "environment" = rear camera
let activeStream = null;
let animFrameId = null;

const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6,
});

hands.onResults(onResults);

async function processFrame() {
  if (videoElement.readyState >= 2) {
    await hands.send({ image: videoElement });
  }
  animFrameId = requestAnimationFrame(processFrame);
}

async function startCamera() {
  try {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    if (activeStream) {
      activeStream.getTracks().forEach((track) => track.stop());
    }

    activeStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: facingMode,
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    videoElement.srcObject = activeStream;
    await videoElement.play();
    processFrame();
  } catch (err) {
    modeLabel.textContent = "CAMERA BLOCKED";
    overlayMsg.classList.remove("hidden");
    overlayText.textContent =
      "Camera access denied or unavailable. Open via HTTPS and allow camera permission in browser settings.";
  }
}

document.getElementById("flipCamBtn").addEventListener("click", () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  prevX = 0;
  prevY = 0;
  startCamera();
});

startCamera();