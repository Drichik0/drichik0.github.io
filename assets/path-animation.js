const canvas = document.querySelector('.path-background');
const context = canvas?.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'portfolio-path-animation';
let frame;

export function findShortestPath(columns, rows, start, goal, blocked) {
    const parents = new Int32Array(columns * rows).fill(-1);
    const explored = [];
    const queue = [start];
    parents[start] = start;

    for (let head = 0; head < queue.length; head++) {
        const cell = queue[head];
        explored.push(cell);
        if (cell === goal) {
            const path = [goal];
            while (path.at(-1) !== start) path.push(parents[path.at(-1)]);
            return { explored, path: path.reverse() };
        }

        const x = cell % columns;
        const y = Math.floor(cell / columns);
        const neighbors = [
            x < columns - 1 ? cell + 1 : -1,
            x > 0 ? cell - 1 : -1,
            y < rows - 1 ? cell + columns : -1,
            y > 0 ? cell - columns : -1,
        ];
        for (const next of neighbors) {
            if (next < 0 || parents[next] >= 0 || blocked.has(next)) continue;
            parents[next] = cell;
            queue.push(next);
        }
    }
    return { explored, path: [] };
}

function makeRoute(width, height, origin) {
    const size = Math.max(24, Math.ceil(Math.max(width, height) / 72));
    const columns = Math.max(4, Math.floor(width / size));
    const rows = Math.max(4, Math.floor(height / size));
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    const point = index => ({
        x: (index % columns + .5) * cellWidth,
        y: (Math.floor(index / columns) + .5) * cellHeight,
    });
    const startColumn = Math.max(1, Math.min(columns - 2, Math.floor(origin.x / cellWidth)));
    const startRow = Math.max(1, Math.min(rows - 2, Math.floor(origin.y / cellHeight)));
    const goalColumn = startColumn < columns / 2 ? columns - 2 : 1;
    const goalRow = startRow < rows / 2
        ? Math.min(rows - 2, startRow + Math.ceil(rows / 4))
        : Math.max(1, startRow - Math.ceil(rows / 4));
    const start = startRow * columns + startColumn;
    const goal = goalRow * columns + goalColumn;
    const blocked = new Set();
    const wallColumn = Math.floor((startColumn + goalColumn) / 2);

    if (wallColumn !== startColumn && wallColumn !== goalColumn) {
        const first = Math.max(1, Math.min(startRow, goalRow) - 1);
        const last = Math.min(rows - 2, Math.max(startRow, goalRow) + 1);
        for (let row = first; row <= last; row++) blocked.add(row * columns + wallColumn);
    }
    const { explored, path } = findShortestPath(columns, rows, start, goal, blocked);
    return { explored: explored.map(point), path: path.map(point), wall: [...blocked].map(point) };
}

function stopAnimation() {
    cancelAnimationFrame(frame);
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
}

function playAnimation(origin) {
    if (reducedMotion.matches) return;
    stopAnimation();

    const { width, height } = canvas.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    const scale = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(width, height));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const { explored, path, wall } = makeRoute(width, height, origin ?? { x: width * .23, y: height * .28 });
    if (path.length < 2) return;
    const startTime = performance.now();

    function draw(now) {
        const elapsed = Math.max(0, now - startTime);
        const opacity = Math.max(0, Math.min(1, (1850 - elapsed) / 550));
        context.clearRect(0, 0, width + 1, height + 1);
        if (!opacity) return;

        const revealed = Math.floor(explored.length * Math.min(1, elapsed / 520));
        context.globalAlpha = opacity * Math.min(1, elapsed / 100);
        context.fillStyle = '#a6f0d832';
        for (let i = 0; i < revealed; i += 2) {
            const { x, y } = explored[i];
            context.fillRect(x - 1, y - 1, 2, 2);
        }
        context.fillStyle = '#c6b9fd38';
        for (const { x, y } of wall) context.fillRect(x - 3, y - 3, 6, 6);

        const travel = (path.length - 1) * Math.max(0, Math.min(1, (elapsed - 360) / 720));
        const reached = Math.floor(travel);
        const last = path[reached];
        const next = path[reached + 1] ?? last;
        const fraction = travel - reached;
        const tip = { x: last.x + (next.x - last.x) * fraction, y: last.y + (next.y - last.y) * fraction };

        context.beginPath();
        context.moveTo(path[0].x, path[0].y);
        for (let i = 1; i <= reached; i++) context.lineTo(path[i].x, path[i].y);
        context.lineTo(tip.x, tip.y);
        context.lineJoin = 'round';
        context.lineCap = 'round';
        context.strokeStyle = '#a6f0d842';
        context.lineWidth = 7;
        context.stroke();
        context.strokeStyle = '#a6f0d888';
        context.lineWidth = 1.5;
        context.stroke();
        context.fillStyle = '#a6f0d8a0';
        context.beginPath();
        context.arc(tip.x, tip.y, 3, 0, 2 * Math.PI);
        context.fill();

        frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
}

function playAfterNavigation() {
    try {
        const pending = JSON.parse(sessionStorage.getItem(storageKey));
        sessionStorage.removeItem(storageKey);
        if (pending?.destination === location.pathname + location.search && Date.now() - pending.time < 6000) {
            playAnimation();
        }
    } catch {
        // The animation still works on the current page if session storage is unavailable.
    }
}

if (context) {
    document.addEventListener('click', event => {
        const control = event.target instanceof Element && event.target.closest('button, a[href]');
        if (!control || control.matches('.skip-link') || event.defaultPrevented || reducedMotion.matches) return;

        const bounds = control.getBoundingClientRect();
        const origin = event.detail
            ? { x: event.clientX, y: event.clientY }
            : { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
        playAnimation(origin);

        if (!(control instanceof HTMLAnchorElement) || control.hasAttribute('download') ||
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
            (control.target && control.target !== '_self')) return;

        const destination = control.pathname + control.search;
        if (control.origin !== location.origin || !control.pathname.endsWith('/') ||
            destination === location.pathname + location.search) return;

        try {
            sessionStorage.setItem(storageKey, JSON.stringify({ destination, time: Date.now() }));
        } catch {
            // Navigation can proceed without replaying the animation on the next page.
        }
    });
    reducedMotion.addEventListener('change', stopAnimation);
    addEventListener('pagehide', stopAnimation);
    addEventListener('resize', stopAnimation);
    playAfterNavigation();
}
