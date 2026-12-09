function largestComponent(nodes) {
    const visited = new Set();
    let largest = [];
    for (const node of nodes) {
        if (visited.has(node)) continue;
        const connected = [node];
        visited.add(node);
        for (let i = 0; i < connected.length; i++) {
            for (const { to } of connected[i].exits) {
                if (visited.has(to)) continue;
                visited.add(to);
                connected.push(to);
            }
        }
        if (connected.length > largest.length) largest = connected;
    }
    return largest;
}

export function makeCity(data, width, height) {
    const scale = Math.max(width / data.width, height / data.height);
    const offsetX = (width - data.width * scale) / 2;
    const offsetY = (height - data.height * scale) / 2;
    const nodes = [];
    const roads = [];
    const mapped = data.vertices.map(([lng, lat]) => {
        const x = offsetX + lng * scale;
        const y = offsetY + lat * scale;
        if (x < -15 || x > width + 15 || y < -15 || y > height + 15) return null;
        const node = { index: nodes.length, x, y, exits: [] };
        nodes.push(node);
        return node;
    });

    for (const [a, b, major] of data.edges) {
        const from = mapped[a];
        const to = mapped[b];
        if (!from || !to) continue;
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        if (!length) continue;
        const road = { id: roads.length, from, to, major, length };
        roads.push(road);
        from.exits.push({ to, road });
        to.exits.push({ to: from, road });
    }

    return { nodes, roads, connected: largestComponent(nodes) };
}

export function chooseEndpoints(connected, width, height, previous) {
    const marginX = width * .11;
    const marginY = height * .14;
    const spacing = Math.min(width, height) * .13;
    const visible = connected.filter(({ x, y }) =>
        x >= marginX && x <= width - marginX && y >= marginY && y <= height - marginY);
    const candidates = visible.length >= 2 ? visible : connected;
    const awayFrom = ({ x, y }, point) => !point || Math.hypot(x - point.x * width, y - point.y * height) >= spacing;
    const pick = choices => choices[Math.floor(Math.random() * choices.length)];
    const starts = candidates.filter(node => awayFrom(node, previous?.start));
    const start = pick(starts);
    if (!start) return null;

    const goals = candidates.filter(node => node !== start && awayFrom(node, previous?.goal));
    const far = goals.filter(node => Math.hypot(node.x - start.x, node.y - start.y) >= .42 * Math.max(width, height));
    const goal = far.length ? pick(far) : goals.reduce((best, node) =>
        !best || Math.hypot(node.x - start.x, node.y - start.y) > Math.hypot(best.x - start.x, best.y - start.y) ? node : best, null);
    return goal ? { start, goal } : null;
}

export function shortestRoute(nodes, start, goal) {
    const open = new Set([start]);
    const closed = new Set();
    const cost = new Float64Array(nodes.length).fill(Infinity);
    const estimate = new Float64Array(nodes.length);
    const previous = new Map();
    const explored = [];
    const seenRoads = new Set();

    // A scaled straight-line estimate stays below the actual road distance.
    for (const node of nodes) estimate[node.index] = .75 * Math.hypot(goal.x - node.x, goal.y - node.y);
    cost[start.index] = 0;

    while (open.size) {
        let current;
        let best = Infinity;
        for (const candidate of open) {
            const score = cost[candidate.index] + estimate[candidate.index];
            if (score < best) {
                current = candidate;
                best = score;
            }
        }
        if (current === goal) {
            const path = [goal];
            while (path.at(-1) !== start) path.push(previous.get(path.at(-1)));
            return { explored, path: path.reverse(), distance: cost[goal.index] };
        }
        open.delete(current);
        closed.add(current);

        for (const { to, road } of current.exits) {
            if (closed.has(to)) continue;
            if (!seenRoads.has(road.id)) {
                seenRoads.add(road.id);
                explored.push({ from: current, to });
            }
            const nextCost = cost[current.index] + road.length;
            if (nextCost >= cost[to.index]) continue;
            cost[to.index] = nextCost;
            previous.set(to, current);
            open.add(to);
        }
    }
    return { explored, path: [], distance: Infinity };
}
