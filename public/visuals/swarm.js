/**
 * Murmind swarm backdrop: a few hundred robots flocking on a canvas. A few are run by a model
 * (warm color); now and then one of them calls a skill or messages its neighbors, shown as a small
 * label and a radio ring.
 *
 * Usage: <canvas data-swarm></canvas> <script type="module" src="swarm.js"></script>
 * Every canvas[data-swarm] mounts itself. Options as data attributes:
 *   data-max="320"      most robots (scaled down with the canvas area)
 *   data-labels="0"     no skill-call labels
 *   data-clear="center" keep labels out of the middle, behind a headline
 * Colors come from the CSS custom properties --accent, --warm, --text, --card, inherited by the
 * canvas, with light and dark defaults. Runs at 30 frames per second, pauses off screen and in
 * hidden tabs, and draws one still frame with prefers-reduced-motion.
 */
const CALLS = ['flock()', 'explore()', 'pick_up()', 'go_to_site()', 'navigate_to(x, y)', 'bring_home()', 'search()', 'message(peer)'];
const R = 46;
const R2 = R * R;
const SEP2 = 15 * 15;
const LIFE = 2600;

export function mountSwarm(canvas) {
	const ctx = canvas.getContext('2d');
	if (!ctx || canvas.dataset.mounted) return;
	canvas.dataset.mounted = '1';
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const maxN = Number(canvas.dataset.max || 320);
	const labels = canvas.dataset.labels !== '0';
	const clearCenter = canvas.dataset.clear === 'center';

	let W = 0, H = 0, dpr = 1, n = 0;
	let x, y, vx, vy, model;
	let glyphs = [];
	let goal = { x: 0, y: 0, t: 0 };
	let colors;

	const readColors = () => {
		const s = getComputedStyle(canvas);
		const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		const v = (k, l, d) => s.getPropertyValue(k).trim() || (dark ? d : l);
		colors = {
			a: v('--accent', '#0f766e', '#2dd4bf'),
			w: v('--warm', '#c2410c', '#fb923c'),
			ink: v('--text', '#0d1218', '#e8edf3'),
			card: v('--card', '#ffffff', '#131922'),
		};
	};

	const seed = (m) => {
		n = m;
		x = new Float32Array(n); y = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
		model = new Uint8Array(n);
		const groups = 5;
		for (let i = 0; i < n; i++) {
			const g = i % groups;
			const cx = W * (0.12 + 0.76 * ((g * 0.37 + 0.1) % 1)), cy = H * (0.15 + 0.7 * ((g * 0.61 + 0.2) % 1));
			x[i] = (cx + (Math.random() - 0.5) * W * 0.3 + W) % W;
			y[i] = (cy + (Math.random() - 0.5) * H * 0.3 + H) % H;
			const h = g * 1.3 + (Math.random() - 0.5) * 0.8;
			vx[i] = Math.cos(h); vy[i] = Math.sin(h);
			model[i] = Math.random() < 0.07 ? 1 : 0;
		}
		glyphs = [];
	};

	const resize = () => {
		const r = canvas.getBoundingClientRect();
		dpr = Math.min(window.devicePixelRatio || 1, 1.5);
		W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
		canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
		const want = Math.round(Math.min(maxN, Math.max(80, (W * H) / 4200)));
		if (!n || Math.abs(want - n) > 40) seed(want);
	};

	let head = new Int32Array(0), next = new Int32Array(0);
	const step = () => {
		const cols = Math.max(1, Math.ceil(W / R)), rows = Math.max(1, Math.ceil(H / R));
		if (head.length !== cols * rows) head = new Int32Array(cols * rows);
		if (next.length !== n) next = new Int32Array(n);
		head.fill(-1);
		const cell = (px, py) => Math.min(cols - 1, Math.max(0, (px / R) | 0)) + cols * Math.min(rows - 1, Math.max(0, (py / R) | 0));
		for (let i = 0; i < n; i++) { const c = cell(x[i], y[i]); next[i] = head[c]; head[c] = i; }
		if (--goal.t <= 0) goal = { x: W * (0.15 + 0.7 * Math.random()), y: H * (0.2 + 0.6 * Math.random()), t: 420 };
		for (let i = 0; i < n; i++) {
			const ci = Math.min(cols - 1, Math.max(0, (x[i] / R) | 0)), cj = Math.min(rows - 1, Math.max(0, (y[i] / R) | 0));
			let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, k = 0;
			for (let dj = -1; dj <= 1; dj++) {
				const jj = (cj + dj + rows) % rows;
				for (let di = -1; di <= 1; di++) {
					const ii = (ci + di + cols) % cols;
					for (let j = head[ii + cols * jj]; j >= 0; j = next[j]) {
						if (j === i) continue;
						let dx = x[j] - x[i], dy = y[j] - y[i];
						if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
						if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H;
						const d2 = dx * dx + dy * dy;
						if (d2 > R2) continue;
						ax += vx[j]; ay += vy[j]; cx += dx; cy += dy; k++;
						if (d2 < SEP2 && d2 > 0.01) { sx -= dx / d2; sy -= dy / d2; }
					}
				}
			}
			let fx = sx * 1.6, fy = sy * 1.6;
			if (k) {
				fx += (ax / k - vx[i]) * 0.05 + (cx / k) * 0.0009;
				fy += (ay / k - vy[i]) * 0.05 + (cy / k) * 0.0009;
			}
			if (model[i]) {
				const gx = goal.x - x[i], gy = goal.y - y[i], gd = Math.hypot(gx, gy) || 1;
				fx += (gx / gd) * 0.03; fy += (gy / gd) * 0.03;
			}
			vx[i] += fx + (Math.random() - 0.5) * 0.04;
			vy[i] += fy + (Math.random() - 0.5) * 0.04;
			const s = Math.hypot(vx[i], vy[i]) || 1, sp = Math.min(1.25, Math.max(0.55, s));
			vx[i] = (vx[i] / s) * sp; vy[i] = (vy[i] / s) * sp;
		}
		for (let i = 0; i < n; i++) { x[i] = (x[i] + vx[i] + W) % W; y[i] = (y[i] + vy[i] + H) % H; }
	};

	const blocked = (px, py) => py < 34 || (clearCenter && W > 700 && Math.abs(px - W / 2) < W * 0.34 && py > H * 0.1 && py < H * 0.9);

	const spawnGlyph = (now) => {
		for (let tries = 0; tries < 12; tries++) {
			const i = (Math.random() * n) | 0;
			if (!model[i] || blocked(x[i], y[i]) || glyphs.some((g) => g.i === i)) continue;
			glyphs.push({ i, text: CALLS[(Math.random() * CALLS.length) | 0], t: now, ring: Math.random() < 0.5 });
			return;
		}
	};

	const draw = (now) => {
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, W, H);
		for (let pass = 0; pass < 2; pass++) {
			ctx.fillStyle = pass ? colors.w : colors.a;
			ctx.globalAlpha = pass ? 0.9 : 0.55;
			ctx.beginPath();
			const L = pass ? 6 : 4.6, B = pass ? 3.2 : 2.5;
			for (let i = 0; i < n; i++) {
				if (model[i] !== pass) continue;
				const s = Math.hypot(vx[i], vy[i]) || 1, ux = vx[i] / s, uy = vy[i] / s;
				ctx.moveTo(x[i] + ux * L, y[i] + uy * L);
				ctx.lineTo(x[i] - ux * L * 0.6 - uy * B, y[i] - uy * L * 0.6 + ux * B);
				ctx.lineTo(x[i] - ux * L * 0.6 + uy * B, y[i] - uy * L * 0.6 - ux * B);
				ctx.closePath();
			}
			ctx.fill();
		}
		ctx.font = '500 11px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
		ctx.textBaseline = 'middle';
		for (const g of glyphs) {
			const age = (now - g.t) / LIFE;
			if (age < 0 || age > 1) continue;
			const fade = Math.min(1, age * 6, (1 - age) * 4);
			const px = x[g.i], py = y[g.i];
			if (g.ring) {
				ctx.globalAlpha = 0.45 * (1 - age);
				ctx.strokeStyle = colors.w;
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				ctx.arc(px, py, 6 + age * R * 1.2, 0, Math.PI * 2);
				ctx.stroke();
			}
			const tw = ctx.measureText(g.text).width + 14;
			const bx = Math.min(W - tw - 4, Math.max(4, px - tw / 2)), by = py - 24;
			ctx.globalAlpha = 0.95 * fade;
			ctx.fillStyle = colors.card;
			ctx.strokeStyle = colors.w;
			ctx.lineWidth = 1;
			ctx.beginPath();
			if (ctx.roundRect) ctx.roundRect(bx, by - 9, tw, 18, 9); else ctx.rect(bx, by - 9, tw, 18);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = colors.ink;
			ctx.fillText(g.text, bx + 7, by + 0.5);
		}
		ctx.globalAlpha = 1;
	};

	readColors();
	resize();
	const recolor = () => { readColors(); if (still) draw(0); };
	new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', recolor);

	if (still) {
		const settle = () => {
			for (let k = 0; k < 240; k++) step();
			glyphs = [];
			// Three labels, well apart from each other.
			if (labels) for (let i = 0, p = 0; i < n && p < 3; i++) {
				if (!model[i] || blocked(x[i], y[i]) || glyphs.some((g) => Math.hypot(x[g.i] - x[i], y[g.i] - y[i]) < Math.min(W, H) / 3)) continue;
				glyphs.push({ i, text: CALLS[p * 2], t: -LIFE / 2, ring: p++ === 1 });
			}
			draw(0);
		};
		settle();
		window.addEventListener('resize', () => { resize(); settle(); });
		return;
	}
	let visible = true, raf = 0, last = 0, lastGlyph = 0, rt = 0;
	const frame = (now) => {
		raf = 0;
		if (!visible || document.hidden) return;
		raf = requestAnimationFrame(frame);
		if (now - last < 1000 / 30) return;
		last = now;
		step();
		if (labels && now - lastGlyph > 650) { spawnGlyph(now); lastGlyph = now; }
		glyphs = glyphs.filter((g) => now - g.t < LIFE);
		draw(now);
	};
	const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
	new IntersectionObserver((es) => { visible = es[0].isIntersecting; start(); }).observe(canvas);
	document.addEventListener('visibilitychange', start);
	window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
	for (let k = 0; k < 60; k++) step();
	start();
}

document.querySelectorAll('canvas[data-swarm]').forEach(mountSwarm);
