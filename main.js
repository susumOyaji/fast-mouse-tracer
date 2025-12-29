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

const coordXDisplay = document.getElementById('coordX');
const coordYDisplay = document.getElementById('coordY');

let width = window.innerWidth;
let height = window.innerHeight;
let points = [];
let counts = { x: 0, y: 0 };
let isTracing = true;
let currentPhase = true;
let hasMoved = false;

// ... (Config remains same) ...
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

// Internal virtual cursor position (starts at center)
let virtualX = width / 2;
let virtualY = height / 2;

// Set initial at center
updateVisuals(virtualX, virtualY);

window.addEventListener('mousemove', (e) => {
    hasMoved = true;

    // Use movement deltas for infinite/virtual tracking
    // This allows us to reset the position programmatically
    virtualX += e.movementX;
    virtualY += e.movementY;

    // Optional: Clamp to screen bounds to keep cursor visible? 
    // Or let it go infinite? For a "Check" tool, staying on screen is usually better initially, 
    // but infinite is better for range testing. 
    // Let's Clamp for visual consistency with the window.
    // virtualX = Math.max(0, Math.min(width, virtualX));
    // virtualY = Math.max(0, Math.min(height, virtualY));
    // -> COMMENTED OUT CLAMP to allow "Infinite" tracking if desired, 
    // or uncomment if bounds are needed. 
    // User asked for "Fast Mouse Tracer", usually implies infinite or screen bounded.
    // Let's start with Infinite behavior but visually simply updating:

    // However, if we want the cursor to stay visible, we should clamp for the VISUAL cursor,
    // but maybe count infinite?
    // Let's Clamp the visual cursor position to window, but counts can go higher?
    // "Trackball check" usually wants to see the cursor.
    if (document.pointerLockElement === canvas) {
        // Infinite mode logic
        // Keep virtualX/Y unbounded? Or bounded?
        // Let's bind it to screen for the visual cursor
        if (virtualX < 0) virtualX = 0;
        if (virtualX > width) virtualX = width;
        if (virtualY < 0) virtualY = 0;
        if (virtualY > height) virtualY = height;
    } else {
        // Fallback to absolute if not locked (to sync with real mouse initially)
        // But this breaks "Reset" continuity. 
        // Let's try to stick to relative if possible, or hybrid.
        // Hybrid: If not locked, just take client positions.
        virtualX = e.clientX;
        virtualY = e.clientY;
    }

    updateVisuals(virtualX, virtualY);
});

// Control Functions
function clearCanvas() {
    points = [];
    ctx.clearRect(0, 0, width, height);
    hasMoved = false;
    // Reset counts and visual display
    counts.x = 0;
    counts.y = 0;
    coordXDisplay.textContent = '0';
    coordYDisplay.textContent = '0';

    // Visually reset cursor to center
    const centerX = width / 2;
    const centerY = height / 2;
    virtualX = centerX;
    virtualY = centerY;

    cursor.style.transform = `translate3d(${centerX}px, ${centerY}px, 0) translate(-50%, -50%)`;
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

function draw(now) {
    if (isTracing && hasMoved) {
        const lastPoint = points[points.length - 1];
        if (!lastPoint || lastPoint.x !== counts.x || lastPoint.y !== counts.y) {
            points.push({ x: counts.x, y: counts.y });
            if (points.length > MAX_POINTS) points.shift();
        }
    }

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

    requestAnimationFrame(draw);
}

requestAnimationFrame(draw);
