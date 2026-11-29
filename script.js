const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// ======================
// CANVAS
// ======================

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// ======================
// UI ELEMENTS
// ======================

const ampSlider = document.getElementById("amp");
const freqSlider = document.getElementById("freq");
const speedSlider = document.getElementById("speed");
const waveTypeSelect = document.getElementById("waveType");
const pauseBtn = document.getElementById("pauseBtn");

let paused = false;

pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "Play" : "Pause";
});

// ======================
// CAMERA
// ======================

let yaw = 0.6;
let pitch = 0.7;
let zoom = 800;

let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

canvas.addEventListener("mousedown", (e) => {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

window.addEventListener("mouseup", () => {
    isDragging = false;
});

window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;

    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;

    yaw += dx * 0.01;
    pitch += dy * 0.01;

    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

canvas.addEventListener(
    "wheel",
    (e) => {
        e.preventDefault();

        zoom += e.deltaY;
        zoom = Math.max(300, Math.min(2000, zoom));
    },
    { passive: false }
);

// ======================
// WAVE SOURCE
// ======================

let sourceX = 0;
let sourceY = 0;

// Double click to move source

canvas.addEventListener("dblclick", (e) => {
    sourceX = (e.clientX - canvas.width / 2) / 2;
    sourceY = (e.clientY - canvas.height / 2) / 2;
});

// ======================
// GRID
// ======================

const GRID_SIZE = 50;
const SPACING = 8;

const points = [];

for (let x = -GRID_SIZE; x <= GRID_SIZE; x++) {
    for (let y = -GRID_SIZE; y <= GRID_SIZE; y++) {
        points.push({
            x: x * SPACING,
            y: y * SPACING,
            z: 0
        });
    }
}

// ======================
// 3D MATH
// ======================

function rotateY(x, z, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
        x: x * cos - z * sin,
        z: x * sin + z * cos
    };
}

function rotateX(y, z, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    return {
        y: y * cos - z * sin,
        z: y * sin + z * cos
    };
}

function project(x, y, z) {

    let r1 = rotateY(x, z, yaw);

    x = r1.x;
    z = r1.z;

    let r2 = rotateX(y, z, pitch);

    y = r2.y;
    z = r2.z;

    const scale = zoom / (zoom + z + 1000);

    return {
        x: x * scale + canvas.width / 2,
        y: y * scale + canvas.height / 2,
        scale
    };
}

// ======================
// COLOR
// ======================

function getColor(z) {

    let value = (z + 30) / 60;

    if (value < 0) value = 0;
    if (value > 1) value = 1;

    const r = Math.floor(255 * value);
    const b = Math.floor(255 * (1 - value));

    return `rgb(${r}, 60, ${b})`;
}

// ======================
// ANIMATION
// ======================

let time = 0;

function updateWave() {

    const amplitude = Number(ampSlider.value);
    const frequency = Number(freqSlider.value) * 0.03;
    const waveType = waveTypeSelect.value;

    for (const point of points) {

        const dx = point.x - sourceX;
        const dy = point.y - sourceY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (waveType === "plane") {

            point.z =
                amplitude *
                Math.sin(frequency * point.x - time * 0.05);

        } else if (waveType === "standing") {

            point.z =
                amplitude *
                Math.sin(frequency * point.x) *
                Math.cos(time * 0.05);

        } else if (waveType === "damped") {

            point.z =
                amplitude *
                Math.exp(-distance * 0.01) *
                Math.sin(frequency * distance - time * 0.05);

        } else {

            point.z =
                amplitude *
                Math.sin(frequency * distance - time * 0.05);
        }
    }
}

function drawPoints() {

    for (const point of points) {

        const projected = project(
            point.x,
            point.z,
            point.y
        );

        ctx.beginPath();

        ctx.fillStyle = getColor(point.z);

        ctx.arc(
            projected.x,
            projected.y,
            Math.max(1, 2 * projected.scale),
            0,
            Math.PI * 2
        );

        ctx.fill();
    }
}

function drawEmitter() {

    const projected = project(
        sourceX,
        20,
        sourceY
    );

    ctx.beginPath();
    ctx.fillStyle = "yellow";

    ctx.arc(
        projected.x,
        projected.y,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();
}

function animate() {

    requestAnimationFrame(animate);

    if (!paused) {
        time += Number(speedSlider.value);
    }

    updateWave();

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawPoints();
    drawEmitter();
}

animate();
