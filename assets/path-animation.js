import { chooseEndpoints, makeCity, shortestRoute } from './city-graph.js?v=manila';

const canvas = document.querySelector('.path-background');
const context = canvas?.getContext('2d');
const map = document.createElement('canvas');
const mapContext = map.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'portfolio-map-route';
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
};
let city;
let width;
let height;
let scale;
let frame;

function paintMap() {
    context.resetTransform();
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(map, 0, 0);
    context.setTransform(scale, 0, 0, scale, 0, 0);
}

function setUpMap(data) {
    cancelAnimationFrame(frame);
    ({ width, height } = canvas.getBoundingClientRect());
    if (width < 1 || height < 1) return;

    scale = Math.min(devicePixelRatio || 1, 2, 2048 / Math.max(width, height));
    canvas.width = map.width = Math.ceil(width * scale);
    canvas.height = map.height = Math.ceil(height * scale);
    mapContext.setTransform(scale, 0, 0, scale, 0, 0);
    city = makeCity(data, width, height);

    const streets = new Path2D();
    const avenues = new Path2D();
    for (const { from, to, major } of city.roads) {
        const layer = major ? avenues : streets;
        layer.moveTo(from.x, from.y);
        layer.lineTo(to.x, to.y);
    }
    mapContext.lineJoin = 'round';
    mapContext.lineCap = 'round';
    mapContext.lineWidth = .75;
    mapContext.strokeStyle = '#4c648249';
    mapContext.stroke(streets);
    mapContext.lineWidth = 1.2;
    mapContext.strokeStyle = '#6485aa5d';
    mapContext.stroke(avenues);
    paintMap();
}

function nearestNode(point) {
    let nearest;
    let nearestDistance = Infinity;
    for (const node of city.connected) {
        const distance = (node.x / width - point.x) ** 2 + (node.y / height - point.y) ** 2;
        if (distance < nearestDistance) {
            nearest = node;
            nearestDistance = distance;
        }
    }
    return nearest;
}

function drawMarker(node, color, halo) {
    context.beginPath();
    context.arc(node.x, node.y, 8, 0, 2 * Math.PI);
    context.fillStyle = halo;
    context.fill();
    context.beginPath();
    context.arc(node.x, node.y, 3, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
}

function playAnimation(start, goal) {
    if (!start || !goal || start === goal || reducedMotion.matches) return;
    cancelAnimationFrame(frame);
    const { explored, path } = shortestRoute(city.nodes, start, goal);
    if (path.length < 2) return;

    const lengths = [0];
    for (let i = 1; i < path.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    }
    const revealed = new Path2D();
    let completed = 0;
    const startedAt = performance.now();
    const searchTime = 1840;
    const routeTime = 960;
    const fadeTime = 900;
    const duration = searchTime + routeTime + 620 + fadeTime;
    const waveWidth = Math.max(8, Math.round(explored.length * .095));

    function draw(now) {
        const elapsed = Math.max(0, now - startedAt);
        paintMap();
        if (elapsed >= duration) return;

        const opacity = ease(elapsed / 330) * ease((duration - elapsed) / fadeTime);
        context.globalAlpha = opacity;
        context.lineCap = 'round';
        context.lineJoin = 'round';

        const reveal = (explored.length + waveWidth) * ease(elapsed / searchTime);
        const finished = Math.max(0, Math.min(explored.length, Math.floor(reveal - waveWidth)));
        while (completed < finished) {
            const { from, to } = explored[completed++];
            revealed.moveTo(from.x, from.y);
            revealed.lineTo(to.x, to.y);
        }
        context.lineWidth = 1.35;
        context.strokeStyle = '#49b3df74';
        context.stroke(revealed);

        context.beginPath();
        for (let i = completed; i < Math.min(explored.length, Math.ceil(reveal)); i++) {
            const { from, to } = explored[i];
            const fraction = ease((reveal - i) / waveWidth);
            context.moveTo(from.x, from.y);
            context.lineTo(from.x + (to.x - from.x) * fraction, from.y + (to.y - from.y) * fraction);
        }
        context.lineWidth = 2;
        context.strokeStyle = '#80e6ffc9';
        context.stroke();

        if (elapsed >= searchTime) {
            const travel = lengths.at(-1) * ease((elapsed - searchTime) / routeTime);
            let segment = 0;
            context.beginPath();
            context.moveTo(start.x, start.y);
            while (segment + 1 < path.length && lengths[segment + 1] <= travel) {
                segment++;
                context.lineTo(path[segment].x, path[segment].y);
            }
            if (segment + 1 < path.length) {
                const current = path[segment];
                const next = path[segment + 1];
                const fraction = (travel - lengths[segment]) / (lengths[segment + 1] - lengths[segment]);
                context.lineTo(current.x + (next.x - current.x) * fraction, current.y + (next.y - current.y) * fraction);
            }
            context.strokeStyle = '#e7cc7434';
            context.lineWidth = 7;
            context.stroke();
            context.strokeStyle = '#ffe49cea';
            context.lineWidth = 2.25;
            context.stroke();
        }

        drawMarker(start, '#a4ffe4', '#77ffd54a');
        drawMarker(goal, '#ffbb93', '#ff975548');
        frame = requestAnimationFrame(draw);
    }

    frame = requestAnimationFrame(draw);
}

function readState() {
    try {
        return JSON.parse(sessionStorage.getItem(storageKey)) ?? {};
    } catch {
        return {};
    }
}

function saveState(state) {
    try {
        sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
        // The current page can still animate if session storage is unavailable.
    }
}

function getDestination(control, event) {
    if (!(control instanceof HTMLAnchorElement) || control.hasAttribute('download') ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        (control.target && control.target !== '_self')) return null;

    const destination = control.pathname + control.search;
    if (control.origin === location.origin && control.pathname.endsWith('/') &&
        destination !== location.pathname + location.search) return destination;
    return null;
}

async function initialize() {
    const response = await fetch(new URL('manila-roads.json', import.meta.url));
    if (!response.ok) return;
    const data = await response.json();
    setUpMap(data);
    const state = readState();
    let previous = state.last;
    const navigation = state.navigation;
    if (navigation) {
        saveState({ last: previous });
        if (navigation.destination === location.pathname + location.search &&
            Date.now() - navigation.time < 6000 && previous) {
            playAnimation(nearestNode(previous.start), nearestNode(previous.goal));
        }
    }

    document.addEventListener('click', event => {
        const control = event.target instanceof Element && event.target.closest('button, a[href]');
        if (!control || control.matches('.skip-link') || event.defaultPrevented || reducedMotion.matches) return;

        const endpoints = chooseEndpoints(city.connected, width, height, previous);
        if (!endpoints) return;
        const { start, goal } = endpoints;
        previous = { start: { x: start.x / width, y: start.y / height }, goal: { x: goal.x / width, y: goal.y / height } };
        const destination = getDestination(control, event);
        saveState({ last: previous, navigation: destination && { destination, time: Date.now() } });
        playAnimation(start, goal);
    });

    function restoreMap() {
        cancelAnimationFrame(frame);
        paintMap();
    }

    reducedMotion.addEventListener('change', restoreMap);
    addEventListener('pagehide', restoreMap);
    addEventListener('resize', () => setUpMap(data));
}

if (context && mapContext) {
    initialize().catch(() => {
        // The portfolio stays usable if the map asset is temporarily unavailable.
    });
}
