const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

/* =========================
   CANVAS
========================= */

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

/* =========================
   UI ELEMENTS
========================= */

const ampSlider = document.getElementById("amp");
const freqSlider = document.getElementById("freq");
const speedSlider = document.getElementById("speed");
const waveTypeSelect = document.getElementById("waveType");
const pauseBtn = document.getElementById("pauseBtn");

const ampValue = document.getElementById("ampValue");
const freqValue = document.getElementById("freqValue");
const speedValue = document.getElementById("speedValue");
const wavelengthValue = document.getElementById("wavelengthValue");
const periodValue = document.getElementById("periodValue");

const showLabels =
    document.getElementById("showLabels");

const menuToggle =
    document.getElementById("menuToggle");

const ui =
    document.getElementById("ui");

menuToggle.addEventListener("click", () => {

    ui.classList.toggle("hidden");

    if (ui.classList.contains("hidden")) {

        menuToggle.textContent =
            "☰ Controls";

    } else {

        menuToggle.textContent =
            "✕ Close";
    }
});

function initializeMobileUI() {

    if (window.innerWidth <= 768) {

        ui.classList.add("hidden");
    }
}

initializeMobileUI();

/* =========================
   SIMULATION STATE
========================= */

let paused = false;
let time = 0;

/* =========================
   LIVE LABELS
========================= */

function updateSliderValues() {

    const amplitude = Number(ampSlider.value);
    const frequency = Number(freqSlider.value);
    const speed = Number(speedSlider.value);

    const wavelength = speed / frequency;
    const period = 1 / frequency;

    ampValue.textContent =
        `${amplitude} px`;

    freqValue.textContent =
        `${frequency.toFixed(1)} Hz`;

    speedValue.textContent =
        `${speed.toFixed(1)} units/s`;

    wavelengthValue.textContent =
        `${wavelength.toFixed(2)} units`;

    periodValue.textContent =
        `${period.toFixed(3)} s`;
}

ampSlider.addEventListener("input", updateSliderValues);
freqSlider.addEventListener("input", updateSliderValues);
speedSlider.addEventListener("input", updateSliderValues);

updateSliderValues();

/* =========================
   PLAY / PAUSE
========================= */

pauseBtn.addEventListener("click", () => {

    paused = !paused;

    pauseBtn.textContent =
        paused ? "Play" : "Pause";
});

/* =========================
   CAMERA
========================= */

let yaw = 0.6;
let pitch = 0.7;
let zoom = 800;

let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

let lastPinchDistance = null;

/* =========================
   MOUSE CONTROLS
========================= */

canvas.addEventListener("mousedown", (e) => {
    dragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
});

window.addEventListener("mouseup", () => {
    dragging = false;
});

window.addEventListener("mousemove", (e) => {

    if (!dragging) return;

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

        const zoomSpeed = 0.5;

        zoom += e.deltaY * zoomSpeed;

        zoom = Math.max(300, zoom);
        zoom = Math.min(2000, zoom);

    },
    { passive: false }
);

canvas.addEventListener("mousedown", () => {
    canvas.style.cursor = "grabbing";
});

window.addEventListener("mouseup", () => {
    canvas.style.cursor = "grab";
});

/* =========================
   TOUCH CONTROLS
========================= */

canvas.addEventListener(
    "touchstart",
    (e) => {

        if (e.touches.length === 1) {

            dragging = true;

            lastMouseX =
                e.touches[0].clientX;

            lastMouseY =
                e.touches[0].clientY;
        }

        if (e.touches.length === 2) {

            const dx =
                e.touches[0].clientX -
                e.touches[1].clientX;

            const dy =
                e.touches[0].clientY -
                e.touches[1].clientY;

            lastPinchDistance =
                Math.hypot(dx, dy);
        }

    },
    { passive: false }
);

canvas.addEventListener(
    "touchmove",
    (e) => {

        e.preventDefault();

        if (
            e.touches.length === 1 &&
            dragging
        ) {

            const dx =
                e.touches[0].clientX -
                lastMouseX;

            const dy =
                e.touches[0].clientY -
                lastMouseY;

            yaw += dx * 0.01;
            pitch += dy * 0.01;

            lastMouseX =
                e.touches[0].clientX;

            lastMouseY =
                e.touches[0].clientY;
        }

        if (
            e.touches.length === 2
        ) {

            const dx =
                e.touches[0].clientX -
                e.touches[1].clientX;

            const dy =
                e.touches[0].clientY -
                e.touches[1].clientY;

            const distance =
                Math.hypot(dx, dy);

            if (
                lastPinchDistance !== null
            ) {

                zoom -=
                    (distance -
                        lastPinchDistance) *
                    2;

                zoom = Math.max(
                    300,
                    zoom
                );

                zoom = Math.min(
                    2000,
                    zoom
                );
            }

            lastPinchDistance =
                distance;
        }

    },
    { passive: false }
);

canvas.addEventListener(
    "touchend",
    () => {

        dragging = false;
        lastPinchDistance = null;

    },
    { passive: false }
);



/* =========================
   WAVE SOURCE
========================= */

let sourceX = 0;
let sourceY = 0;

canvas.addEventListener("dblclick", (e) => {

    sourceX =
        (e.clientX - canvas.width / 2) / 2;

    sourceY =
        (e.clientY - canvas.height / 2) / 2;
});

let lastTap = 0;

canvas.addEventListener(
    "touchend",
    (e) => {

        const currentTime =
            Date.now();

        const tapLength =
            currentTime - lastTap;

        if (
            tapLength < 350 &&
            tapLength > 0
        ) {

            const touch =
                e.changedTouches[0];

            sourceX =
                (
                    touch.clientX -
                    canvas.width / 2
                ) / 2;

            sourceY =
                (
                    touch.clientY -
                    canvas.height / 2
                ) / 2;
        }

        lastTap = currentTime;
    },
    { passive: false }
);

/* =========================
   GRID
========================= */

const GRID_SIZE = 50;
const SPACING = 8;

const points = [];

for (let z = -GRID_SIZE; z <= GRID_SIZE; z++) {

    for (let x = -GRID_SIZE; x <= GRID_SIZE; x++) {

        points.push({

            x: x * SPACING,
            y: z * SPACING,
            z: 0

        });
    }
}

/* =========================
   3D MATH
========================= */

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

    let rotatedY = rotateY(x, z, yaw);

    x = rotatedY.x;
    z = rotatedY.z;

    let rotatedX = rotateX(y, z, pitch);

    y = rotatedX.y;
    z = rotatedX.z;

    const scale =
        zoom / (zoom + z + 1000);

    return {

        x:
            x * scale +
            canvas.width / 2,

        y:
            y * scale +
            canvas.height / 2,

        scale
    };
}

/* =========================
   COLOR MAP
========================= */

function getColor(height) {

    let n = (height + 30) / 60;

    n = Math.max(0, n);
    n = Math.min(1, n);

    const r =
        Math.floor(255 * n);

    const g =
        Math.floor(
            180 * (1 - Math.abs(n - 0.5) * 2)
        );

    const b =
        Math.floor(
            255 * (1 - n)
        );

    return `rgb(${r},${g},${b})`;
}

/* =========================
   WAVE EQUATIONS
========================= */

function updateWave() {

    const amplitude =
        Number(ampSlider.value);

    const frequency =
        Number(freqSlider.value);

    const speed =
        Number(speedSlider.value);

    const wavelength =
        speed / frequency;

    const k =
        (2 * Math.PI) / wavelength;

    const omega =
        2 * Math.PI * frequency;

    const waveType =
        waveTypeSelect.value;

    for (const point of points) {

        const dx =
            point.x - sourceX;

        const dy =
            point.y - sourceY;

        const distance =
            Math.sqrt(
                dx * dx +
                dy * dy
            );

        switch (waveType) {

            case "plane":

                point.z =
                    amplitude *
                    Math.sin(
                        k * point.x -
                        omega * time
                    );

                break;

            case "standing":

                point.z =
                    amplitude *
                    Math.sin(
                        k * point.x
                    ) *
                    Math.cos(
                        omega * time
                    );

                break;

            case "damped":

                point.z =
                    amplitude *
                    Math.exp(
                        -distance * 0.01
                    ) *
                    Math.sin(
                        k * distance -
                        omega * time
                    );

                break;

            default:

                point.z =
                    amplitude *
                    Math.exp(
                        -distance * 0.002
                    ) *
                    Math.sin(
                        k * distance -
                        omega * time
                    );
        }
    }
}

/* =========================
   WAVEFRONT RINGS
========================= */

function drawWavefrontRings() {

    const frequency =
        Number(freqSlider.value);

    const speed =
        Number(speedSlider.value);

    const wavelength =
        speed / frequency;

    const center =
        project(
            sourceX,
            0,
            sourceY
        );

    const phaseDistance =
        time * speed * 25;

    ctx.strokeStyle =
        "rgba(255,255,255,0.25)";

    ctx.lineWidth = 1.2;

    for (let i = 0; i < 15; i++) {

        const radius =
            i * wavelength * 20 +
            phaseDistance;

        ctx.beginPath();

        ctx.arc(
            center.x,
            center.y,
            radius,
            0,
            Math.PI * 2
        );

        ctx.stroke();
    }
}

/* =========================
   CREST / TROUGH FINDERS
========================= */

function findHighestCrest() {

    let highest = points[0];

    for (const point of points) {

        if (point.z > highest.z) {
            highest = point;
        }
    }

    return highest;
}

function findDeepestTrough() {

    let lowest = points[0];

    for (const point of points) {

        if (point.z < lowest.z) {
            lowest = point;
        }
    }

    return lowest;
}

/* =========================
   WIREFRAME MESH
========================= */

function drawWireframe() {

    const cols =
        GRID_SIZE * 2 + 1;

    const rows =
        GRID_SIZE * 2 + 1;

    ctx.lineWidth = 1;

    for (let row = 0; row < rows; row++) {

        for (let col = 0; col < cols; col++) {

            const index =
                row * cols + col;

            const p1 =
                points[index];

            const proj1 =
                project(
                    p1.x,
                    p1.z,
                    p1.y
                );

            if (col < cols - 1) {

                const p2 =
                    points[index + 1];

                const proj2 =
                    project(
                        p2.x,
                        p2.z,
                        p2.y
                    );

                ctx.strokeStyle =
                    getColor(
                        (p1.z + p2.z) / 2
                    );

                ctx.beginPath();

                ctx.moveTo(
                    proj1.x,
                    proj1.y
                );

                ctx.lineTo(
                    proj2.x,
                    proj2.y
                );

                ctx.stroke();
            }

            if (row < rows - 1) {

                const p3 =
                    points[
                        index + cols
                    ];

                const proj3 =
                    project(
                        p3.x,
                        p3.z,
                        p3.y
                    );

                ctx.strokeStyle =
                    getColor(
                        (p1.z + p3.z) / 2
                    );

                ctx.beginPath();

                ctx.moveTo(
                    proj1.x,
                    proj1.y
                );

                ctx.lineTo(
                    proj3.x,
                    proj3.y
                );

                ctx.stroke();
            }
        }
    }
}

/* =========================
   EMITTER
========================= */

function drawEmitter() {

    const p =
        project(
            sourceX,
            20,
            sourceY
        );

    ctx.beginPath();

    ctx.fillStyle = "#ffff00";

    ctx.arc(
        p.x,
        p.y,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.strokeStyle =
        "#ffffff";

    ctx.lineWidth = 2;

    ctx.stroke();
}

/* =========================
   CREST / TROUGH FINDERS
========================= */

function findHighestCrest() {

    let highest = points[0];

    for (const point of points) {

        if (point.z > highest.z) {
            highest = point;
        }
    }

    return highest;
}

function findDeepestTrough() {

    let lowest = points[0];

    for (const point of points) {

        if (point.z < lowest.z) {
            lowest = point;
        }
    }

    return lowest;
}

/* =========================
   DRAW LABEL
========================= */

function drawLabels() {

    if (!showLabels.checked) return;

    if (Math.abs(pitch) > 1.4) return;

    const frequency =
        Number(freqSlider.value);

    const speed =
        Number(speedSlider.value);

    const wavelength =
        speed / frequency;

    ctx.font = "14px Arial";
    ctx.textBaseline = "middle";

    /* =====================
       SOURCE
    ===================== */

    const source =
        project(
            sourceX,
            20,
            sourceY
        );

    drawLabel(
        "Wave Source",
        source.x + 15,
        source.y - 20,
        "#ffff00"
    );

    /* =====================
       HIGHEST CREST
    ===================== */

    const crestPoint =
        findHighestCrest();

    const crest =
        project(
            crestPoint.x,
            crestPoint.z,
            crestPoint.y
        );

    drawLabel(
        "Crest",
        crest.x + 15,
        crest.y - 15,
        "#ff6666"
    );

    /* =====================
       DEEPEST TROUGH
    ===================== */

    const troughPoint =
        findDeepestTrough();

    const trough =
        project(
            troughPoint.x,
            troughPoint.z,
            troughPoint.y
        );

    drawLabel(
        "Trough",
        trough.x + 15,
        trough.y + 15,
        "#66aaff"
    );

    /* =====================
       WAVELENGTH MARKER
    ===================== */

    const start =
        project(
            sourceX,
            0,
            sourceY
        );

    const end =
        project(
            sourceX + wavelength * 40,
            0,
            sourceY
        );

    ctx.strokeStyle =
        "#ffff00";

    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(
        start.x,
        start.y
    );

    ctx.lineTo(
        end.x,
        end.y
    );

    ctx.stroke();

    drawLabel(
        `λ = ${wavelength.toFixed(2)}`,
        (start.x + end.x) / 2,
        start.y - 25,
        "#ffff00"
    );
}

/* =========================
   PHYSICS INFO
========================= */

function drawPhysicsInfo() {

    if (!showLabels.checked) return;

    const frequency =
        Number(freqSlider.value);

    const speed =
        Number(speedSlider.value);

    const wavelength =
        speed / frequency;

    const period =
        1 / frequency;

    ctx.fillStyle =
        "rgba(255,255,255,0.9)";

    ctx.font =
        "14px Arial";

    ctx.fillText(
        `f = ${frequency.toFixed(1)} Hz`,
        20,
        canvas.height - 100
    );

    ctx.fillText(
        `v = ${speed.toFixed(1)} units/s`,
        20,
        canvas.height - 80
    );

    ctx.fillText(
        `λ = ${wavelength.toFixed(2)} units`,
        20,
        canvas.height - 60
    );

    ctx.fillText(
        `T = ${period.toFixed(3)} s`,
        20,
        canvas.height - 40
    );
}

/* =========================
   ANIMATION
========================= */

function animate() {

    requestAnimationFrame(
        animate
    );

    if (!paused) {

        time += 0.02;
    }

    updateWave();

    ctx.fillStyle = "#000";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    drawWavefrontRings();
    drawWireframe();
    drawEmitter();
    drawLabels();
    drawPhysicsInfo();
}

animate();
