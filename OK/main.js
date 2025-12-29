const canvas = document.getElementById('trailCanvas');
const ctx = canvas.getContext('2d', {
    alpha: true,
    desynchronized: true
});
const cursor = document.getElementById('custom-cursor');
const clearBtn = document.getElementById('clearBtn');
const traceBtn = document.getElementById('traceBtn');
const phaseBtn = document.getElementById('phaseBtn');
const quitBtn = document.getElementById('quitBtn');

const fpsDisplay = document.getElementById('fpsCounter');
const pointDisplay = document.getElementById('pointCounter');
const coordXDisplay = document.getElementById('coordX');
const coordYDisplay = document.getElementById('coordY');

let width = window.innerWidth;
let height = window.innerHeight;
let points = [];
let counts = { x: 0, y: 0 };
let lastTime = performance.now();
let frames = 0;
let isTracing = true;
let currentPhase = true;
let hasMoved = false;

// Config
const MAX_POINTS = 800;
const LINE_WIDTH = 2;
const ACCENT_COLOR = '#ff9100'; // DeepOrangeAccent

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * window.devicePixelRatio);
    canvas.height = Math.floor(height * window.devicePixelRatio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.clearRect(0, 0, width, height);
}

window.addEventListener('resize', resize);
resize();

// Initial visual setup
function updateVisuals(absX, absY) {
    const centerX = width / 2;
    const centerY = height / 2;

    // Mapping logic from main.dart (painter.dart):
    // final newRelativeDx = (e.position.dx - referenceWidth); // Right is positive
    // final newRelativeDy = (referenceHeight - e.position.dy); // UP is positive
    counts.x = absX - centerX;
    counts.y = centerY - absY;

    // Update HUD
    coordXDisplay.textContent = Math.round(counts.x);
    coordYDisplay.textContent = Math.round(counts.y);

    // Position custom cursor
    cursor.style.transform = `translate3d(${absX}px, ${absY}px, 0) translate(-50%, -50%)`;
}

// Set initial at center
updateVisuals(width / 2, height / 2);

window.addEventListener('mousemove', (e) => {
    hasMoved = true;
    updateVisuals(e.clientX, e.clientY);
});

// Control Functions
function clearCanvas() {
    points = [];
    ctx.clearRect(0, 0, width, height);
    hasMoved = false;
    // Note: We can't reset OS mouse position, so we reset internal counts based on current mouse pos
    // But for a true "clear", we'll just wait for the next move
}

function toggleTrace() {
    isTracing = !isTracing;
    traceBtn.classList.toggle('active', isTracing);
}

function togglePhase() {
    currentPhase = !currentPhase;
    const label = phaseBtn.querySelector('.label');
    if (label) label.textContent = currentPhase ? 'PHASE' : 'PULSE';
    phaseBtn.classList.toggle('active', currentPhase);

    // Toggle cursor mode
    cursor.classList.toggle('pulse-mode', !currentPhase);
}

// Event Listeners
clearBtn.addEventListener('click', clearCanvas);
traceBtn.addEventListener('click', toggleTrace);
phaseBtn.addEventListener('click', togglePhase);
quitBtn.addEventListener('click', () => window.close());

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
    switch (e.key) {
        case '1': toggleTrace(); break;
        case '2': clearCanvas(); break;
        case '3': togglePhase(); break;
        case '9': window.close(); break;
    }
});

function updateFPS(now) {
    frames++;
    if (now > lastTime + 500) {
        const currentFPS = Math.round((frames * 1000) / (now - lastTime));
        fpsDisplay.textContent = currentFPS;
        lastTime = now;
        frames = 0;
    }
}

function draw(now) {
    if (isTracing && hasMoved) {
        const lastPoint = points[points.length - 1];
        if (!lastPoint || lastPoint.x !== counts.x || lastPoint.y !== counts.y) {
            points.push({ x: counts.x, y: counts.y });
            if (points.length > MAX_POINTS) points.shift();
        }
    }

    pointDisplay.textContent = points.length;
    ctx.clearRect(0, 0, width, height);

    if (points.length > 2) {
        const centerX = width / 2;
        const centerY = height / 2;

        ctx.beginPath();
        ctx.strokeStyle = ACCENT_COLOR;
        ctx.lineWidth = LINE_WIDTH;

        // Map back to screen coordinates from center-relative counts
        ctx.moveTo(centerX + points[0].x, centerY - points[0].y);

        let i;
        for (i = 1; i < points.length - 2; i++) {
            const x1 = centerX + points[i].x;
            const y1 = centerY - points[i].y;
            const x2 = centerX + points[i + 1].x;
            const y2 = centerY - points[i + 1].y;

            const xc = (x1 + x2) * 0.5;
            const yc = (y1 + y2) * 0.5;
            ctx.quadraticCurveTo(x1, y1, xc, yc);
        }

        // Connect to the final point to eliminate the gap
        if (i < points.length - 1) {
            const x1 = centerX + points[i].x;
            const y1 = centerY - points[i].y;
            const x2 = centerX + points[i + 1].x;
            const y2 = centerY - points[i + 1].y;
            ctx.quadraticCurveTo(x1, y1, x2, y2);
        }

        ctx.stroke();
    }

    updateFPS(now);
    requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
