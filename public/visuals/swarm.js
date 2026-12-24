/**
 * Murmind swarm backdrop: rendered robots seen from above, moving as a mixed swarm. Robot dogs
 * trot, wheeled robots glide and turn smoothly, humanoids walk slowly, and mobile manipulators
 * drive with their arm stowed. Robots of one kind flock together; all keep apart from each other.
 * A few robots are run by a model (accent ring); now and then one calls a skill or messages its
 * neighbors, shown as a small label and a radio ring.
 *
 * Usage: <canvas data-swarm></canvas> <script type="module" src="swarm.js"></script>
 * Every canvas[data-swarm] mounts itself. Options as data attributes:
 *   data-sprites="renders/top/"  folder of the top-view robot renders (default: next to this file)
 *   data-max="200"               most robots (scaled down with the canvas area)
 *   data-labels="0"              no skill-call labels
 *   data-clear="center"          keep labels out of the middle, behind a headline
 * Colors come from the CSS custom properties --accent-line, --text and --card (palette.css). Runs at 30 frames per
 * second, pauses off screen and in hidden tabs, and draws one still frame with reduced motion.
 */
const HERE = new URL('.', import.meta.url).href;
const CALLS = ['flock()', 'explore()', 'pick_up()', 'go_to_site()', 'navigate_to(x, y)', 'bring_home()', 'search()', 'message(peer)'];
// Per kind: share of the swarm, cruise speed [px per frame], turn rate [rad per frame], gait.
const KINDS = [
	{ name: 'dog', share: 0.42, speed: 1.15, turn: 0.07, frames: 8, gait: 0.42 },
	{ name: 'amr', share: 0.32, speed: 0.9, turn: 0.03, frames: 1, gait: 0 },
	{ name: 'humanoid', share: 0.14, speed: 0.42, turn: 0.05, frames: 8, gait: 0.55 },
	{ name: 'arm_amr', share: 0.12, speed: 0.7, turn: 0.028, frames: 1, gait: 0 },
];
const R = 52;
const LIFE = 2600;

function loadSprites(base) {
	const files = [];
	KINDS.forEach((k, ki) => {
		for (let f = 0; f < k.frames; f++) files.push([ki, f, k.frames > 1 ? `${base}${k.name}_walk${f}.webp` : `${base}${k.name}.webp`]);
	});
	const sprites = KINDS.map((k) => new Array(k.frames));
	return Promise.all(
		files.map(([ki, f, src]) => new Promise((res) => {
			const im = new Image();
			im.onload = () => { sprites[ki][f] = im; res(); };
			im.onerror = res;
			im.src = src;
		})),
	).then(() => sprites);
}

export function mountSwarm(canvas) {
	const ctx = canvas.getContext('2d');
	if (!ctx || canvas.dataset.mounted) return;
	canvas.dataset.mounted = '1';
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const maxN = Number(canvas.dataset.max || 200);
	const labels = canvas.dataset.labels !== '0';
	const clearCenter = canvas.dataset.clear === 'center';
	const base = new URL(canvas.dataset.sprites || 'renders/top/', HERE).href;

	let W = 0, H = 0, dpr = 1, n = 0, px = 40; // px: drawn size of a 1.2 m sprite
	let x, y, h, v, kind, phase, model;
	let glyphs = [];
	let colors;
	let sprites = null;

	const readColors = () => {
		const s = getComputedStyle(canvas);
		const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		const c = (k, l, d) => s.getPropertyValue(k).trim() || (dark ? d : l);
		colors = { a: c('--accent-line', '#555555', '#aaaaaa'), ink: c('--text', '#111111', '#eeeeee'), card: c('--card', '#ffffff', '#181818') };
	};

	const seed = (m) => {
		n = m;
		x = new Float32Array(n); y = new Float32Array(n); h = new Float32Array(n); v = new Float32Array(n);
		phase = new Float32Array(n); kind = new Uint8Array(n); model = new Uint8Array(n);
		for (let i = 0; i < n; i++) {
			let r = Math.random(), k = 0;
			while (k < KINDS.length - 1 && r > KINDS[k].share) { r -= KINDS[k].share; k++; }
			kind[i] = k;
			// Each kind starts in a few loose groups.
			const g = (i % 3) + k * 3;
			const cx = W * (0.08 + 0.84 * ((g * 0.37 + 0.13) % 1)), cy = H * (0.1 + 0.8 * ((g * 0.61 + 0.27) % 1));
			x[i] = (cx + (Math.random() - 0.5) * W * 0.22 + W) % W;
			y[i] = (cy + (Math.random() - 0.5) * H * 0.22 + H) % H;
			h[i] = g * 1.1 + (Math.random() - 0.5) * 0.6;
			v[i] = KINDS[k].speed;
			phase[i] = Math.random() * 8;
			model[i] = Math.random() < 0.07 ? 1 : 0;
		}
		glyphs = [];
	};

	const resize = () => {
		const r = canvas.getBoundingClientRect();
		dpr = Math.min(window.devicePixelRatio || 1, 2);
		W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
		canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
		px = W < 640 ? 40 : 54;
		const want = Math.round(Math.min(W < 640 ? 90 : maxN, Math.max(50, (W * H) / 7000)));
		if (!n || Math.abs(want - n) > 30) seed(want);
	};

	let head = new Int32Array(0), next = new Int32Array(0);
	const step = () => {
		const cols = Math.max(1, Math.ceil(W / R)), rows = Math.max(1, Math.ceil(H / R));
		if (head.length !== cols * rows) head = new Int32Array(cols * rows);
		if (next.length !== n) next = new Int32Array(n);
		head.fill(-1);
		const cellOf = (q, lim) => Math.min(lim - 1, Math.max(0, (q / R) | 0));
		for (let i = 0; i < n; i++) { const c = cellOf(x[i], cols) + cols * cellOf(y[i], rows); next[i] = head[c]; head[c] = i; }
		const sep = px * 0.62;
		for (let i = 0; i < n; i++) {
			const ci = cellOf(x[i], cols), cj = cellOf(y[i], rows);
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
						if (d2 > R * R) continue;
						const d = Math.sqrt(d2) || 0.01;
						if (d < sep) { sx -= (dx / d) * (sep - d); sy -= (dy / d) * (sep - d); }
						if (kind[j] !== kind[i]) continue;
						ax += Math.cos(h[j]); ay += Math.sin(h[j]); cx += dx; cy += dy; k++;
					}
				}
			}
			let dx = Math.cos(h[i]), dy = Math.sin(h[i]);
			if (k) { dx += (ax / k) * 0.9 + (cx / k) * 0.012; dy += (ay / k) * 0.9 + (cy / k) * 0.012; }
			dx += sx * 0.08; dy += sy * 0.08;
			const K = KINDS[kind[i]];
			let dh = Math.atan2(dy, dx) - h[i];
			dh = Math.atan2(Math.sin(dh), Math.cos(dh)) + (Math.random() - 0.5) * K.turn * 0.6;
			h[i] += Math.max(-K.turn, Math.min(K.turn, dh));
			// Slow down when crowded or turning hard.
			const target = K.speed * (1 - Math.min(0.6, Math.abs(dh))) * (sx * sx + sy * sy > 4 ? 0.7 : 1);
			v[i] += (target - v[i]) * 0.08;
			phase[i] += v[i] * K.gait;
		}
		for (let i = 0; i < n; i++) {
			x[i] = (x[i] + Math.cos(h[i]) * v[i] + W) % W;
			y[i] = (y[i] + Math.sin(h[i]) * v[i] + H) % H;
		}
	};

	// Behind a headline: no labels in the middle, and none at all on narrow screens.
	const blocked = (qx, qy) => qy < 34 || (clearCenter && (W <= 700 || (Math.abs(qx - W / 2) < W * 0.34 && qy > H * 0.1 && qy < H * 0.9)));

	// Behind a headline, robots fade toward the middle.
	const dim = (qx, qy) => {
		const ex = (qx - W / 2) / (W * 0.36), ey = (qy - H / 2) / (H * 0.42);
		const d = Math.sqrt(ex * ex + ey * ey);
		return 0.12 + 0.8 * Math.min(1, Math.max(0, (d - 0.55) / 0.6));
	};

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
		if (!sprites) return;
		// Accent rings under the robots run by a model.
		ctx.strokeStyle = colors.a;
		ctx.lineWidth = 1.2;
		for (let i = 0; i < n; i++) {
			if (!model[i]) continue;
			ctx.globalAlpha = clearCenter ? 0.8 * dim(x[i], y[i]) : 0.75;
			ctx.beginPath();
			ctx.arc(x[i], y[i], px * 0.36, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
		for (let i = 0; i < n; i++) {
			const K = KINDS[kind[i]];
			const im = sprites[kind[i]][K.frames > 1 ? ((phase[i] | 0) % K.frames) : 0];
			if (!im) continue;
			const c = Math.cos(h[i]), s = Math.sin(h[i]);
			ctx.globalAlpha = clearCenter ? dim(x[i], y[i]) : 0.92;
			ctx.setTransform(c * dpr, s * dpr, -s * dpr, c * dpr, x[i] * dpr, y[i] * dpr);
			ctx.drawImage(im, -px / 2, -px / 2, px, px);
		}
		ctx.globalAlpha = 1;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.font = '500 11px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
		ctx.textBaseline = 'middle';
		for (const g of glyphs) {
			const age = (now - g.t) / LIFE;
			if (age < 0 || age > 1) continue;
			const fade = Math.min(1, age * 6, (1 - age) * 4);
			const qx = x[g.i], qy = y[g.i];
			if (g.ring) {
				ctx.globalAlpha = 0.4 * (1 - age);
				ctx.strokeStyle = colors.a;
				ctx.lineWidth = 1.2;
				ctx.beginPath();
				ctx.arc(qx, qy, px * 0.4 + age * R * 1.3, 0, Math.PI * 2);
				ctx.stroke();
			}
			const tw = ctx.measureText(g.text).width + 14;
			const bx = Math.min(W - tw - 4, Math.max(4, qx - tw / 2)), by = qy - px * 0.5 - 12;
			ctx.globalAlpha = 0.9 * fade;
			ctx.fillStyle = colors.card;
			ctx.fillRect(bx, by - 9, tw, 18);
			ctx.strokeStyle = colors.a;
			ctx.lineWidth = 1;
			ctx.strokeRect(bx + 0.5, by - 8.5, tw - 1, 17);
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

	const ready = loadSprites(base).then((s) => { sprites = s; });

	if (still) {
		const settle = () => {
			for (let k = 0; k < 240; k++) step();
			glyphs = [];
			if (labels) for (let i = 0, p = 0; i < n && p < 3; i++) {
				if (!model[i] || blocked(x[i], y[i]) || glyphs.some((g) => Math.hypot(x[g.i] - x[i], y[g.i] - y[i]) < Math.min(W, H) / 3)) continue;
				glyphs.push({ i, text: CALLS[p * 2], t: -LIFE / 2, ring: p++ === 1 });
			}
			draw(0);
		};
		ready.then(settle);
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
		if (labels && now - lastGlyph > 700) { spawnGlyph(now); lastGlyph = now; }
		glyphs = glyphs.filter((g) => now - g.t < LIFE);
		draw(now);
	};
	const start = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
	new IntersectionObserver((es) => { visible = es[0].isIntersecting; start(); }).observe(canvas);
	document.addEventListener('visibilitychange', start);
	window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
	for (let k = 0; k < 60; k++) step();
	ready.then(start);
}

document.querySelectorAll('canvas[data-swarm]').forEach(mountSwarm);
