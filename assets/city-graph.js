function randomSequence(seed) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
}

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

export function makeCity(width, height) {
    const random = randomSequence(8917);
    const columns = Math.max(11, Math.min(62, Math.round(width / 22)));
    const rows = Math.max(12, Math.min(44, Math.round(height / 22)));
    const cellWidth = width / columns;
    const cellHeight = height / rows;
    const nodes = [];
    const roads = [];
    const grid = Array.from({ length: rows }, () => Array(columns).fill(null));
    const river = y => width * (.51 + .062 * Math.sin(y / height * 6.5 - .7));
    const riverGap = Math.min(24, Math.max(8, width * .016));
    const bridgeRows = [.15, .31, .49, .66, .83].map(share => Math.round(share * (rows - 1)));
    const nearBridge = row => bridgeRows.some(bridge => Math.abs(row - bridge) <= .5);

    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const u = 2 * (column + .5) / columns - 1;
            const v = 2 * (row + .5) / rows - 1;
            const boundary = 1.06 + .105 * Math.sin(u * 8 + v * 4) + .075 * Math.cos(v * 12 - u * 3);
            if (u * u + v * v > boundary) continue;

            const x = (column + .5 + .42 * Math.sin(row * .21 + column * .1) + (random() - .5) * .49) * cellWidth;
            const y = (row + .5 + .57 * Math.sin(column * .18 - row * .1) + (random() - .5) * .49) * cellHeight;
            const bank = x - river(y);
            if (Math.abs(bank) < riverGap && !nearBridge(row)) continue;
            const node = { index: nodes.length, x, y, bank, exits: [] };
            nodes.push(node);
            grid[row][column] = node;
        }
    }

    function connect(from, to, major, bridge) {
        if (!to || (Math.sign(from.bank) !== Math.sign(to.bank) && !bridge)) return;
        const road = { id: roads.length, from, to, major, length: Math.hypot(to.x - from.x, to.y - from.y) };
        roads.push(road);
        from.exits.push({ to, road });
        to.exits.push({ to: from, road });
    }

    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            const from = grid[row][column];
            if (!from) continue;
            const bridge = nearBridge(row);
            const east = grid[row][column + 1];
            const south = grid[row + 1]?.[column];
            const avenue = row % 6 === 2;
            const boulevard = column % 8 === 3;
            if (avenue || bridge || random() > .15) connect(from, east, avenue || bridge, bridge);
            if (boulevard || random() > .16) connect(from, south, boulevard, false);
            if (random() > .78) {
                const direction = (Math.floor(row / 5) + Math.floor(column / 6)) % 2 ? -1 : 1;
                connect(from, grid[row + 1]?.[column + direction], false, false);
            }
        }
    }

    return { nodes, roads, connected: largestComponent(nodes) };
}

export function shortestRoute(nodes, start, goal) {
    const open = new Set([start]);
    const closed = new Set();
    const cost = new Float64Array(nodes.length).fill(Infinity);
    const estimate = new Float64Array(nodes.length);
    const previous = new Map();
    const explored = [];
    const seenRoads = new Set();

    // A scaled straight-line estimate is a lower bound on road distance.
    // It keeps A* optimal while showing a wider band of streets as it searches.
    for (const node of nodes) estimate[node.index] = .80 * Math.hypot(goal.x - node.x, goal.y - node.y);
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
