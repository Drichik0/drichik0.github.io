const workflows = {
    consultations: {
        rule: 'Confirming a request closes competing requests for the same time.',
        result: 'One request was confirmed and the overlapping request was cancelled.',
        color: '#a6f0d8',
    },
    matching: {
        rule: 'A group can have one adviser and up to two editors.',
        result: 'The tests blocked a second adviser and a third editor.',
        color: '#c6b9fd',
    },
    manuscripts: {
        rule: 'Students submit a PDF through an open submission bin.',
        result: 'A valid PDF submission passed. A closed bin disabled the upload action.',
        color: '#f8c991',
    },
};

const panel = document.querySelector('[data-trace]');
if (panel) {
    const canvas = panel.querySelector('[data-chart]');
    const context = canvas.getContext('2d');
    const nodes = [...panel.querySelectorAll('.node')];
    const rule = panel.querySelector('[data-rule]');
    const result = panel.querySelector('[data-result]');
    const buttons = [...panel.querySelectorAll('[data-flow]')];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current = workflows.consultations;
    let frame;
    let points = [];
    let width = 0;
    let height = 0;

    function connect() {
        const coordinates = points.map(point => [point.x, point.y]);
        context.beginPath();
        for (const [index, [x, y]] of coordinates.entries()) {
            const next = coordinates[index + 1];
            if (!index) context.moveTo(x, y);
            if (next) {
                const middle = (x + next[0]) / 2;
                context.bezierCurveTo(middle, y, middle, next[1], ...next);
            }
        }
    }

    function draw(fraction = 1) {
        context.clearRect(0, 0, width, height);
        context.fillStyle = '#68718c65';
        for (let x = 11; x < width; x += 15) {
            for (let y = 11; y < height; y += 15) context.fillRect(x, y, 1, 1);
        }
        context.lineWidth = 1;
        context.strokeStyle = '#4c536e68';
        context.beginPath();
        for (const point of points) {
            context.moveTo(point.x, 0);
            context.lineTo(point.x, height);
            context.moveTo(0, point.y);
            context.lineTo(width, point.y);
        }
        context.stroke();
        connect();
        context.lineWidth = 1.6;
        context.strokeStyle = '#7b83a5';
        context.stroke();
        const pathLength = width + height;
        context.save();
        context.setLineDash([pathLength, pathLength]);
        context.lineDashOffset = pathLength * (1 - fraction);
        context.strokeStyle = current.color;
        context.lineWidth = 2;
        context.shadowColor = current.color;
        context.shadowBlur = 10;
        context.stroke();
        context.restore();
    }

    function measure() {
        if (!context) return;
        const bounds = canvas.getBoundingClientRect();
        width = bounds.width;
        height = bounds.height;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        points = nodes.map(node => {
            const nodeBounds = node.getBoundingClientRect();
            return { x: nodeBounds.left - bounds.left + nodeBounds.width / 2,
                y: nodeBounds.top - bounds.top + nodeBounds.height / 2 };
        });
        draw();
    }

    function animate() {
        if (!context) return;
        cancelAnimationFrame(frame);
        if (reduce.matches) {
            draw();
            return;
        }
        const start = performance.now();
        function tick(now) {
            const time = Math.min((now - start) / 720, 1);
            draw(1 - (1 - time) ** 3);
            if (time < 1) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
    }

    for (const button of buttons) {
        button.addEventListener('click', () => {
            current = workflows[button.dataset.flow];
            for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
            rule.textContent = current.rule;
            result.textContent = current.result;
            animate();
        });
    }
    if (context) {
        new ResizeObserver(measure).observe(canvas);
        measure();
        animate();
    }
}
