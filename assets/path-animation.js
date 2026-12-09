import { makeCity, shortestRoute } from './city-graph.js';

const canvas = document.querySelector('.path-background');
const context = canvas?.getContext('2d');
const map = document.createElement('canvas');
const mapContext = map.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'portfolio-path-animation';
let city;
let width;
let height;
let scale;
let frame;

function paintMap() {
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(map, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);
}

function setUpMap() {
    cancelAnimationFrame(frame);
    ({ width, height } = canvas.getBoundingClientRect());
    if (width < 1 || height < 1) return;

    scale = Math.min(devicePixelRatio || 1, 2, 2048 / Math.max(width, height));
    canvas.width = map.width = Math.ceil(width * scale);
    canvas.height = map.height = Math.ceil(height * scale);
    mapContext.setTransform(scale, 0, 0, scale, 0, 0);
    city = makeCity(width, height);

    const streets = new Path2D();
    const avenues = new Path2D();
    for (const { from, to, major } of city.roads) {
        const layer = major ? avenues : streets;
        layer.moveTo(from.x, from.y);
        layer.lineTo(to.x, to.y);
    }
    mapContext.lineJoin = 'round';
    mapContext.lineWidth = .8;
    mapContext.strokeStyle = '#43597557';
    mapContext.stroke(streets);
    mapContext.lineWidth = 1.25;
    mapContext.strokeStyle = '#58739260';
    mapContext.stroke(avenues);
    paintMap();
}

function nearestNode(x, y) {
    let nearest;
    let nearestDistance = Infinity;
    for (const node of city.connected) {
        const distance = (node.x - x) ** 2 + (node.y - y) ** 2;
        if (distance < nearestDistance) {
            nearest = node;
            nearestDistance = distance;
        }
    }
    return nearest;
}

function drawStreets(edges, first, end, color, lineWidth) {
    context.beginPath();
    for (let i = first; i < end; i++) {
        const { from, to } = edges[i];
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
    }
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    context.stroke();
}

function drawMarker(node, color, halo) {
    context.beginPath();
    context.arc(node.x, node.y, 8, 0, 2 * Math.PI);
    context.fillStyle = halo;
    context.fill();
    context.beginPath();
    context.arc(node.x, node.y, 3.3, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
}

function playAnimation(origin) {
    if (reducedMotion.matches || !city?.connected.length) return;
    cancelAnimationFrame(frame);
    const { x, y } = origin ?? { x: width * .20, y: height * .64 };
    const start = nearestNode(x, y);
    const goal = nearestNode(
        width * (start.x < width / 2 ? .83 : .17),
        height * (start.y < height / 2 ? .67 : .32),
    );
    const { explored, path } = shortestRoute(city.nodes, start, goal);
    if (path.length < 2) return;

    const startedAt = performance.now();
    const searchTime = 1150;
    const routeTime = 560;
    const duration = 3050;

    function draw(now) {
        const elapsed = Math.max(0, now - startedAt);
        paintMap();
        if (elapsed >= duration) return;

        const fade = Math.min(1, (duration - elapsed) / 750);
        context.globalAlpha = fade * Math.min(1, elapsed / 120);
        context.lineCap = 'round';
        context.lineJoin = 'round';
        const drawn = Math.floor(explored.length * Math.min(1, elapsed / searchTime));
        drawStreets(explored, 0, drawn, '#46bde58a', 1.5);
        if (elapsed < searchTime) drawStreets(explored, Math.max(0, drawn - 45), drawn, '#68e7ffcf', 2.15);

        if (elapsed >= searchTime) {
            const progress = (path.length - 1) * Math.min(1, (elapsed - searchTime) / routeTime);
            const reached = Math.floor(progress);
            const last = path[reached];
            const next = path[reached + 1] ?? last;
            const fraction = progress - reached;
            context.beginPath();
            context.moveTo(start.x, start.y);
            for (let i = 1; i <= reached; i++) context.lineTo(path[i].x, path[i].y);
            context.lineTo(last.x + (next.x - last.x) * fraction, last.y + (next.y - last.y) * fraction);
            context.strokeStyle = '#f2d78844';
            context.lineWidth = 8;
            context.stroke();
            context.strokeStyle = '#ffe48de8';
            context.lineWidth = 2.5;
            context.stroke();
        }

        drawMarker(start, '#a0ffe1', '#a0ffe14a');
        drawMarker(goal, '#ffbb93', '#ff975552');
        context.globalAlpha = 1;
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
        // The current page can still animate if session storage is unavailable.
    }
}

if (context && mapContext) {
    setUpMap();
    document.addEventListener('click', event => {
        const control = event.target instanceof Element && event.target.closest('button, a[href]');
        if (!control || control.matches('.skip-link') || event.defaultPrevented || reducedMotion.matches) return;

        const bounds = control.getBoundingClientRect();
        playAnimation(event.detail
            ? { x: event.clientX, y: event.clientY }
            : { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });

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

    function restoreMap() {
        cancelAnimationFrame(frame);
        paintMap();
    }

    reducedMotion.addEventListener('change', restoreMap);
    addEventListener('pagehide', restoreMap);
    addEventListener('resize', setUpMap);
    playAfterNavigation();
}
