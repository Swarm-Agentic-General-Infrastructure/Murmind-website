// Generates the landing page's diagrams (SVG) into src/visuals/. The robots in them are renders
// of 3D robot models in public/visuals/renders/, referenced as "renders/...", so each SVG also
// works on its own next to that folder (it is served at /visuals/<name>.svg).
// node scripts/visuals.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { palette, paletteCss, mix } from '../src/styles/palette.mjs';

const out = join(import.meta.dirname, '..', 'src/visuals');
mkdirSync(join(out, 'icons'), { recursive: true });

const PAL = palette();
const svgVars = (c) => `--a0:${c.accentLine};--at0:${c.accentText};--af0:${c.accent};--ai0:${c.accentInk};--t0:${c.text};--m0:${c.muted};--l0:${c.line};--c0:${c.card};`;

// The palette as CSS for the site and the docs, for swarm.html, and in the favicon.
const root = join(import.meta.dirname, '..');
writeFileSync(join(root, 'src/styles/palette.css'), paletteCss());
writeFileSync(join(root, 'public/visuals/palette.css'), paletteCss());
writeFileSync(join(root, 'public/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><g fill="${PAL.light.accentLine}"><circle cx="9" cy="10" r="2.4"/><circle cx="16" cy="7" r="2.4"/><circle cx="23" cy="10" r="2.4"/><circle cx="12.5" cy="17" r="2.4"/><circle cx="19.5" cy="17" r="2.4"/><circle cx="16" cy="24" r="2.4"/></g><circle cx="16" cy="17" r="1.6" fill="${PAL.light.text}"/></svg>
`);

const f = (v) => +v.toFixed(2);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rs = (s) => (seed = s);

// Industrial look: one accent color, thin technical lines, square corners, mono labels. Colors come
// from the page's theme variables when inlined, and from the palette in src/styles/palette.mjs when
// the file stands on its own.
const head = (p, w, h, label, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" class="mv ${p}" role="img" aria-labelledby="${p}-t">
<title id="${p}-t">${label}</title>
<style>
.${p}{${svgVars(PAL.light)}
--A:var(--accent-line,var(--a0));--AT:var(--accent-text,var(--at0));--AF:var(--accent,var(--af0));--AI:var(--accent-ink,var(--ai0));
--T:var(--text,var(--t0));--M:var(--muted,var(--m0));--L:var(--line,var(--l0));--C:var(--card,var(--c0));
font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
@media (prefers-color-scheme:dark){.${p}{${svgVars(PAL.dark)}}}
.${p} .mono{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
.${p} .t{fill:var(--T)} .${p} .m{fill:var(--M)} .${p} .b{font-weight:700} .${p} .a{fill:var(--AT)}
.${p} .fa{fill:var(--A)} .${p} .fc{fill:var(--C)} .${p} .fm{fill:var(--M)} .${p} .fn{fill:none}
.${p} .sa{stroke:var(--A)} .${p} .sl{stroke:var(--L)} .${p} .sm{stroke:var(--M)}
.${p} .flow{stroke-dasharray:6 6;animation:${p}-flow 1.4s linear infinite}
@keyframes ${p}-flow{to{stroke-dashoffset:-24}}
${extra}
@media (prefers-reduced-motion:reduce){.${p} *{animation:none!important}}
</style>
`;
const arrowDef = (p) => `<defs><marker id="${p}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fa"/></marker></defs>
`;
const grid = (x, y, w, h, step = 20) => {
	let s = '';
	for (let gx = x + step; gx < x + w - 0.1; gx += step) s += `M${f(gx)} ${y}V${y + h}`;
	for (let gy = y + step; gy < y + h - 0.1; gy += step) s += `M${x} ${f(gy)}H${x + w}`;
	return `<path d="${s}" class="sl" stroke-width="1" opacity=".8"/>`;
};
// Corner ticks of a technical frame.
const ticks = (x, y, w, h, k = 10) =>
	`<path d="M${x} ${y + k}V${y}H${x + k}M${x + w - k} ${y}H${x + w}V${y + k}M${x + w} ${y + h - k}V${y + h}H${x + w - k}M${x + k} ${y + h}H${x}V${y + h - k}" class="fn sa" stroke-width="2"/>`;
const frame = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="fc sl" stroke-width="1.2"/>${ticks(x, y, w, h)}`;

// Rendered robots. Top views: 1.2 m square sprites, the robot facing +x, at a common scale.
const SPR = {
	dog: (k) => `renders/top/dog_walk${k % 8}.webp`,
	humanoid: (k) => `renders/top/humanoid_walk${k % 8}.webp`,
	amr: () => 'renders/top/amr.webp',
	arm: () => 'renders/top/arm_amr.webp',
};
const bot = (kind, x, y, a, size, k = 0, extra = '') =>
	`<image href="${SPR[kind](k)}" x="${f(-size / 2)}" y="${f(-size / 2)}" width="${size}" height="${size}" transform="translate(${f(x)} ${f(y)}) rotate(${f((a * 180) / Math.PI)})"${extra}/>`;
const pic = (file, x, y, w, h, extra = '') => `<image href="renders/${file}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"${extra}/>`;
// Mostly robot dogs and AMRs.
const pick = () => {
	const r = rnd();
	return r < 0.42 ? 'dog' : r < 0.74 ? 'amr' : r < 0.88 ? 'humanoid' : 'arm';
};

// ---------------------------------------------------------------------------------------------
// 1. Scale.
{
	const p = 'mv-scale';
	let s = head(p, 600, 450, '200,000 robots on one GPU. Each icon stands for 1,000 robots. 10,000 flocking robots run at 17x real time and 200,000 at 5.7x real time on one A100.');
	s += `<text x="30" y="58" class="t b" font-size="50" letter-spacing="-1.5">200,000</text>
<text x="246" y="56" class="m" font-size="21">robots on one GPU</text>
`;
	rs(9);
	const cols = 20, rows = 10, pitch = 27, x0 = 42, y0 = 102;
	for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) {
		s += bot(pick(), x0 + c * pitch, y0 + k * pitch, -0.3 + (rnd() - 0.5) * 0.5, 40, (rnd() * 8) | 0);
	}
	s += `<rect x="${x0 - 14}" y="${y0 - 14}" width="28" height="${(rows - 1) * pitch + 28}" class="fn sa" stroke-width="2"/>
<rect x="${x0 - 14}" y="${y0 - 14}" width="${(cols - 1) * pitch + 28}" height="${(rows - 1) * pitch + 28}" class="fn sl" stroke-width="1.2"/>
<rect x="28" y="390" width="14" height="14" class="fn sa" stroke-width="2"/><text x="52" y="403" font-size="19"><tspan class="t b">10,000</tspan><tspan class="m"> at </tspan><tspan class="t b">17x</tspan><tspan class="m"> real time</tspan></text>
<rect x="306" y="390" width="14" height="14" class="fn sl" stroke-width="2"/><text x="330" y="403" font-size="19"><tspan class="t b">200,000</tspan><tspan class="m"> at </tspan><tspan class="t b">5.7x</tspan><tspan class="m"> real time</tspan></text>
<text x="30" y="440" class="m mono" font-size="13.5">each icon: 1,000 robots · one A100 40GB</text>
</svg>
`;
	writeFileSync(join(out, 'scale.svg'), s);
}

// 2. Lidar on every robot.
{
	const p = 'mv-lidar';
	let s = head(p, 300, 300, 'A 32-beam lidar on every one of 100,000 robots takes 6.5 ms per reading.',
		`.${p} .sweep{transform-origin:150px 112px;animation:${p}-r 10s linear infinite}@keyframes ${p}-r{to{transform:rotate(360deg)}}`);
	const cx = 150, cy = 112, L = 90;
	s += grid(40, 20, 220, 184, 23) + `<path d="M206 40V120M60 170H130" class="sm" stroke-width="3"/>`;
	for (let i = 0; i < 32; i++) {
		const a = (i / 32) * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
		let len = L;
		if (ux > 0.01) { const t = (206 - cx) / ux, yy = cy + uy * t; if (t < len && yy >= 40 && yy <= 120) len = t; }
		if (uy > 0.01) { const t = (170 - cy) / uy, xx = cx + ux * t; if (t < len && xx >= 60 && xx <= 130) len = t; }
		s += `<line x1="${cx}" y1="${cy}" x2="${f(cx + ux * len)}" y2="${f(cy + uy * len)}" class="sa" stroke-width="1.1" opacity="${len < L ? 0.95 : 0.35}"/>`;
		if (len < L) s += `<circle cx="${f(cx + ux * len)}" cy="${f(cy + uy * len)}" r="2.5" class="fa"/>`;
	}
	s += `<g class="sweep"><path d="M${cx} ${cy}L${cx + L} ${cy}A${L} ${L} 0 0 0 ${f(cx + L * Math.cos(-0.5))} ${f(cy + L * Math.sin(-0.5))}Z" class="fa" opacity=".12"/></g>
${bot('dog', cx, cy, -Math.PI / 2, 120, 2)}
<text x="150" y="246" text-anchor="middle" class="t b" font-size="42" letter-spacing="-1">6.5 ms</text>
<text x="150" y="274" text-anchor="middle" class="m" font-size="15.5">per reading, 32-beam lidar</text>
<text x="150" y="294" text-anchor="middle" class="m" font-size="15.5">on each of 100,000 robots</text>
</svg>
`;
	writeFileSync(join(out, 'lidar.svg'), s);
}

// 3. Mixed warehouse fleet.
{
	const p = 'mv-fleet';
	let s = head(p, 300, 300, 'A mixed warehouse fleet of 476 robots runs at about 13x real time.',
		`.${p} .mv1{animation:${p}-x 6s ease-in-out infinite alternate}.${p} .mv2{animation:${p}-x 7s ease-in-out infinite alternate-reverse}@keyframes ${p}-x{to{transform:translateX(26px)}}`);
	s += grid(30, 20, 240, 190, 20);
	s += `<defs><pattern id="${p}-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="sm" stroke-width="1.2"/></pattern></defs>`;
	for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) s += `<rect x="${40 + c * 76}" y="${26 + r * 50}" width="64" height="16" fill="url(#${p}-h)" class="sm" stroke-width="1.2"/>`;
	rs(11);
	for (let r = 0; r < 3; r++) {
		const y = 59 + r * 50;
		for (let k = 0; k < 4; k++) {
			const x = 50 + k * 58 + rnd() * 10;
			const kind = (k + r) % 3 === 0 ? 'arm' : (k + r) % 4 === 1 ? 'humanoid' : 'amr';
			s += `<g class="${r % 2 ? 'mv1' : 'mv2'}">${bot(kind, x, y, r % 2 ? 0 : Math.PI, 46, k)}</g>`;
		}
	}
	s += `
<text x="150" y="246" text-anchor="middle" class="t b" font-size="42" letter-spacing="-1">≈13x</text>
<text x="150" y="274" text-anchor="middle" class="m" font-size="15.5">real time, a mixed warehouse</text>
<text x="150" y="294" text-anchor="middle" class="m" font-size="15.5">fleet of 476 robots</text>
</svg>
`;
	writeFileSync(join(out, 'fleet.svg'), s);
}

// ---------------------------------------------------------------------------------------------
// 4. Model control: the robot's local observation becomes a prompt (text, and a camera image for
// vision-language models), a foundation model served by vLLM, SGLang or any OpenAI-compatible
// server reads it and answers with a skill call, and the skill runs on the robot on the GPU.
const ctlScene = (cx, cy, R) => {
	const k = R / 128;
	let s = `<circle cx="${cx}" cy="${cy}" r="${R}" class="fn sa" stroke-width="1.6" stroke-dasharray="4 5"/>
<path d="M${cx - R - 6} ${cy}H${cx - R + 6}M${cx + R - 6} ${cy}H${cx + R + 6}M${cx} ${cy - R - 6}V${cy - R + 6}M${cx} ${cy + R - 6}V${cy + R + 6}" class="sa" stroke-width="1.6"/>
<circle cx="${cx}" cy="${cy}" r="${R}" class="fn sa ping" stroke-width="2"/>`;
	rs(3);
	[[64, -2.5, 'amr'], [92, -1.65, 'dog'], [100, -0.35, 'dog'], [72, 0.55, 'humanoid'], [100, 1.45, 'amr'], [60, 2.3, 'dog'], [98, 2.85, 'arm']].forEach(
		([d, a, kind], i) => (s += bot(kind, cx + Math.cos(a) * d * k, cy + Math.sin(a) * d * k, -0.5 + (rnd() - 0.5) * 0.6, 62 * k, i)),
	);
	[[150, -2.2], [146, -0.9], [152, 0.9], [146, 2.0], [150, 3.0]].forEach(
		([d, a], i) => (s += bot(pick(), cx + Math.cos(a) * d * k, cy + Math.sin(a) * d * k, -0.5 + (rnd() - 0.5) * 1.2, 56 * k, i, ' opacity=".3"')),
	);
	s += `<circle cx="${cx}" cy="${cy}" r="${30 * k}" class="fn sa" stroke-width="2"/>` + bot('dog', cx, cy, -0.5, 96 * k, 3);
	const nx = cx + Math.cos(-0.35) * 100 * k, ny = cy + Math.sin(-0.35) * 100 * k;
	s += `<path d="M${f(nx - 12)} ${f(ny + 4)}L${f(cx + 30 * k)} ${f(cy - 10 * k)}" class="sa flow" stroke-width="1.8"/>
<g transform="translate(${f((nx + cx) / 2 + 4)} ${f((ny + cy) / 2 - 24)})"><rect x="-12" y="-8" width="24" height="16" class="fc sa" stroke-width="1.6"/><path d="M-12 -8L0 2L12 -8" class="fn sa" stroke-width="1.6"/></g>`;
	return s;
};
// Cards stacked behind a card: the same thing for the other robots.
const stack = (x, y, w, h, n = 2, d = 8) => {
	let s = '';
	for (let i = n; i > 0; i--) s += `<rect x="${x + i * d}" y="${y - i * d}" width="${w}" height="${h}" class="fc sl" stroke-width="1.2"/>`;
	return s;
};
// The camera image of a vision-language model: a small top-down picture around the robot, heading up.
const camera = (x, y, w) => {
	const c = x + w / 2;
	let s = `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="#0b0b0b"/><path d="M${c} ${y + w * 0.62}L${x} ${y + w * 0.05}V${y}H${x + w}V${y + w * 0.05}Z" fill="#2c2c2c"/>`;
	s += bot('dog', c, y + w * 0.62, -Math.PI / 2, w * 0.36, 2) + bot('amr', x + w * 0.27, y + w * 0.24, 0.4, w * 0.3) + bot('dog', x + w * 0.74, y + w * 0.3, 2.6, w * 0.3, 5);
	let g = '';
	for (let i = 1; i < 12; i++) g += `M${f(x + (w * i) / 12)} ${y}V${y + w}M${x} ${f(y + (w * i) / 12)}H${x + w}`;
	return s + `<path d="${g}" stroke="#000" stroke-width=".6" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${w}" class="fn sm" stroke-width="1"/>`;
};
const PROMPT = [
	['system', 'You are a foraging robot.'],
	['user', 'home 8.2 m, holding nothing'],
	['', 'neighbor:1 2.1 m, carrying'],
	['', 'neighbor:2: "seeds at 12, 4"'],
	['', 'skills: go_to_site, pick_up,'],
	['', '  search, bring_home'],
];
const PROMPT_LH = 17;
const promptH = (fs, cam) => 30 + PROMPT.length * PROMPT_LH * (fs / 11.5) + 14 + cam + 14;
const promptCard = (x, y, w, fs, cam) => {
	const lh = PROMPT_LH * (fs / 11.5), gut = fs * 0.6 * 7.6, h = promptH(fs, cam);
	let s = stack(x, y, w, h) + `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="fc sm" stroke-width="1.4"/>
<rect x="${x}" y="${y}" width="${w}" height="24" class="fl"/><text x="${x + 10}" y="${y + 16.5}" class="mono t" font-size="${fs}">prompt · robot 17</text>`;
	PROMPT.forEach(([role, t], i) => {
		const ty = f(y + 24 + 20 + i * lh);
		if (role) s += `<text x="${x + 10}" y="${ty}" class="mono a" font-size="${fs}">${role}</text>`;
		s += `<text x="${f(x + 10 + gut)}" y="${ty}" class="mono t" font-size="${fs}" xml:space="preserve">${t.replaceAll('"', '&quot;')}</text>`;
	});
	const cy = f(y + 24 + 14 + PROMPT.length * lh);
	s += `<text x="${x + 10}" y="${f(cy + 13)}" class="mono a" font-size="${fs}">image</text>` + camera(f(x + 10 + gut), cy, cam);
	s += `<text x="${f(x + 10 + gut + cam + 12)}" y="${f(cy + cam / 2 - 3)}" class="m" font-size="${fs + 1}">camera, for</text><text x="${f(x + 10 + gut + cam + 12)}" y="${f(cy + cam / 2 + 14)}" class="m" font-size="${fs + 1}">vision-language</text><text x="${f(x + 10 + gut + cam + 12)}" y="${f(cy + cam / 2 + 31)}" class="m" font-size="${fs + 1}">models</text>`;
	return { s, h };
};
// Tokens streaming from the prompt into the model.
const tokens = (x0, y0, x1, y1, n = 6) => {
	let s = '';
	for (let i = 0; i < n; i++) {
		const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
		s += `<rect x="${f(x - 4.5)}" y="${f(y - 4.5)}" width="9" height="9" class="fa tok" style="animation-delay:${f(-1.2 + (i * 1.2) / n)}s"/>`;
	}
	return s;
};
// A foundation model: a stack of transformer layers, one of several models that can be swapped in.
const MODELS = ['Qwen3-8B', 'Qwen3-32B', 'your fine-tune'];
const modelBlock = (x, y, w, h) => {
	let s = '';
	const tab = (tx, ty, t, front) => `<rect x="${tx}" y="${ty}" width="${f(t.length * 6.9 + 16)}" height="18" class="${front ? 'fc sa' : 'fc sl'}" stroke-width="1.2"/><text x="${tx + 8}" y="${ty + 13}" class="mono ${front ? 't' : 'm'}" font-size="11.5">${t}</text>`;
	for (let i = 2; i > 0; i--) s += `<rect x="${x + i * 14}" y="${y - i * 22}" width="${w}" height="${h}" class="fc sl" stroke-width="1.2"/>` + tab(x + i * 14 + w - (MODELS[i].length * 6.9 + 16), y - i * 22 - 18, MODELS[i], false);
	s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="fc sa" stroke-width="2"/>` + ticks(x, y, w, h) + tab(x + w - (MODELS[0].length * 6.9 + 16), y - 18, MODELS[0], true);
	s += `<text x="${x + 16}" y="${y + 30}" class="t b" font-size="19">Foundation model</text><text x="${x + 16}" y="${y + 50}" class="mono a b" font-size="13">LLM / VLM</text>`;
	// Layers: rows of units, a few of them lit.
	const cols = Math.floor((w - 32) / 11), rows = 7, gx = x + (w - cols * 11 + 3) / 2, gy = y + 66;
	rs(5);
	let units = '', lit = '';
	for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
		const ux = f(gx + c * 11), uy = f(gy + r * 12), v = rnd();
		if (v > 0.84) lit += `<rect x="${ux}" y="${uy}" width="8" height="8" class="fa" opacity="${f(0.5 + v / 2)}"/>`;
		else units += `<rect x="${ux}" y="${uy}" width="8" height="8" class="fm" opacity="${f(0.14 + v * 0.3)}"/>`;
	}
	s += units + lit;
	const fy = gy + rows * 12 + 6;
	s += `<path d="M${x + 12} ${fy}H${x + w - 12}" class="sl" stroke-width="1"/>
<text x="${x + 16}" y="${fy + 18}" class="m" font-size="12">served by vLLM, SGLang or</text><text x="${x + 16}" y="${fy + 34}" class="m" font-size="12">any OpenAI-compatible server</text>`;
	return s;
};
const callBox = (x, y, w, fs) => {
	const lh = fs * 1.45;
	let s = stack(x, y, w, lh * 2 + 22, 2, 7) + `<rect x="${x}" y="${y}" width="${w}" height="${f(lh * 2 + 22)}" class="fc sa" stroke-width="1.8"/><path d="M${x} ${y + 9}V${y}H${x + 9}" class="fn sa" stroke-width="3.5"/>
<text x="${x + 12}" y="${f(y + 11 + lh * 0.8)}" class="mono" font-size="${fs}" xml:space="preserve"><tspan class="m">{"skill": </tspan><tspan class="a b">"go_to_site"</tspan><tspan class="m">,</tspan></text>
<text x="${x + 12}" y="${f(y + 11 + lh * 1.8)}" class="mono" font-size="${fs}" xml:space="preserve"><tspan class="m"> "args": {</tspan><tspan class="t">"x": 12, "y": 4</tspan><tspan class="m">}}</tspan></text>`;
	return s;
};
// Robots carrying out their own calls on the GPU.
const RUNS = [['side/dog', 'go_to_site(12, 4)'], ['task/pick_up', 'pick_up()'], ['side/humanoid', 'search()'], ['side/amr', 'bring_home()']];
const runSlot = (cx, y, sw, sh, i) => {
	const [file, call] = RUNS[i], cw = f(call.length * 6.6 + 14), hot = i === 0;
	return `<rect x="${f(cx - cw / 2)}" y="${y}" width="${cw}" height="20" class="${hot ? 'af' : 'fc sa'}" stroke-width="1.2"/><text x="${cx}" y="${y + 14}" text-anchor="middle" class="mono ${hot ? 'ai b' : 't'}" font-size="11">${call}</text>
${pic(file, f(cx - sw / 2 + 6), y + 26, sw - 12, sh - 30)}`;
};
const gpuStrip = (x, y, cols, rows, sw, sh) => {
	const w = cols * sw + 16, h = 30 + rows * sh + 6;
	let s = frame(x, y, w, h) + `<text x="${x + 12}" y="${y + 20}" class="m mono" font-size="12.5">SKILLS RUN ON THE GPU</text>`;
	for (let i = 0; i < cols * rows; i++) s += runSlot(x + 8 + ((i % cols) + 0.5) * sw, y + 30 + Math.floor(i / cols) * sh, sw, sh, i);
	return { s, w, h };
};
const ctlCss = (p, cx, cy) =>
	`.${p} .ping{transform-origin:${cx}px ${cy}px;animation:${p}-p 3s ease-out infinite}@keyframes ${p}-p{0%{transform:scale(.15);opacity:.8}100%{transform:scale(1);opacity:0}}
.${p} .fl{fill:var(--L)} .${p} .af{fill:var(--AF)} .${p} .ai{fill:var(--AI)}
.${p} .tok{animation:${p}-tok 1.2s linear infinite}@keyframes ${p}-tok{0%{opacity:.15}50%{opacity:1}100%{opacity:.15}}`;
const CTL_LABEL = "Each robot's local observation becomes a prompt, text and optionally a camera image. A foundation model, a large language or vision-language model served by vLLM, SGLang or any OpenAI-compatible server, reads it and answers with a skill call, and the skill runs on the robot on the GPU. Every robot has its own prompt and its own call.";
{
	const p = 'mv-ctl';
	const cx = 130, cy = 186, R = 100;
	let s = head(p, 960, 530, CTL_LABEL, ctlCss(p, cx, cy)) + arrowDef(p);
	s += `<text x="${cx}" y="50" text-anchor="middle" class="m mono" font-size="13">OBSERVATION</text>` + ctlScene(cx, cy, R);
	s += `<line x1="${cx + R + 10}" y1="${cy}" x2="${cx + R + 38}" y2="${cy}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	const card = promptCard(266, 76, 262, 11.5, 66);
	s += card.s;
	s += `<text x="${f(582)}" y="${cy - 14}" text-anchor="middle" class="m mono" font-size="11">tokens</text>` + tokens(556, cy, 606, cy, 4);
	s += `<line x1="602" y1="${cy}" x2="610" y2="${cy}" class="sa" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	const mx = 616, mw = 220, mh = 206, my = 86;
	s += modelBlock(mx, my, mw, mh);
	const mcx = mx + mw / 2;
	s += `<line x1="${mcx}" y1="${my + mh + 6}" x2="${mcx}" y2="${my + mh + 46}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>
<text x="${mcx + 12}" y="${my + mh + 32}" class="m mono" font-size="12">SKILL CALL</text>`;
	s += callBox(mcx - 130, my + mh + 56, 260, 12.5);
	const g = gpuStrip(30, 352, 4, 1, 132, 130);
	s += g.s;
	const cby = my + mh + 56 + 25;
	s += `<line x1="${mcx - 136}" y1="${cby}" x2="${30 + g.w + 8}" y2="${cby}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	const dx = 30 + 8 + 66;
	s += `<path d="M${dx} 346 V${cy + R + 30} H${cx} V${cy + R + 12}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	s += `<text x="${mcx}" y="${cby + 82}" text-anchor="middle" class="m" font-size="15">every robot: its own prompt,</text><text x="${mcx}" y="${cby + 102}" text-anchor="middle" class="m" font-size="15">its own call</text>
</svg>
`;
	writeFileSync(join(out, 'control.svg'), s);
}
{
	const p = 'mv-ctl-t';
	const cx = 200, cy = 150, R = 96;
	let s = arrowDef(p);
	s += `<text x="${cx}" y="32" text-anchor="middle" class="m mono" font-size="14">OBSERVATION</text>` + ctlScene(cx, cy, R);
	s += `<line x1="${cx}" y1="${cy + R + 10}" x2="${cx}" y2="${cy + R + 40}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	const cardY = cy + R + 60, card = promptCard(36, cardY, 312, 12.5, 72);
	s += card.s;
	const ty0 = cardY + card.h + 8, my = ty0 + 84, mx = 70, mw = 240, mh = 210;
	s += modelBlock(mx, my, mw, mh);
	s += `<text x="${110}" y="${ty0 + 34}" text-anchor="end" class="m mono" font-size="12">tokens</text>` + tokens(122, ty0 + 6, 122, my - 8, 4);
	const mcx = 122;
	s += `<line x1="${mcx}" y1="${my + mh + 6}" x2="${mcx}" y2="${my + mh + 40}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>
<text x="${mcx + 12}" y="${my + mh + 28}" class="m mono" font-size="13">SKILL CALL</text>`;
	const cby = my + mh + 50;
	s += callBox(36, cby, 312, 12.5);
	const sy = cby + 92;
	s += `<line x1="${mcx}" y1="${cby + 66}" x2="${mcx}" y2="${sy - 6}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	const g = gpuStrip(24, sy, 2, 2, 168, 136);
	s += g.s;
	s += `<path d="M${24 - 2} ${sy + 110} H12 V${cy} H${cx - R - 12}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	s += `<text x="200" y="${sy + g.h + 34}" text-anchor="middle" class="m" font-size="17">every robot: its own prompt, its own call</text>
</svg>
`;
	writeFileSync(join(out, 'control-tall.svg'), head(p, 400, Math.ceil(sy + g.h + 52), CTL_LABEL, ctlCss(p, cx, cy)) + s);
}

// ---------------------------------------------------------------------------------------------
// 5. The skill loop, with rendered robots doing the steps of a learned skill.
const TILE = 108;
const tile = (x, y, name, file) =>
	`<rect x="${x}" y="${y}" width="${TILE}" height="${TILE + 14}" class="fc sl" stroke-width="1.2"/>${pic(file, x + 4, y + 4, TILE - 8, TILE - 14)}<text x="${x + TILE / 2}" y="${y + TILE + 6}" text-anchor="middle" class="mono t" font-size="12.5">${name}</text>`;
const STEPS = [['search', 'task/search'], ['pick_up', 'task/pick_up'], ['carry', 'task/carry']];
const composite = (x, y, two = false) => {
	const inner = 3 * TILE + 2 * 6 + 12;
	let s = `<text x="${x}" y="${y - 10}" class="mono a" font-size="13">${two ? 'new_skill' : 'new_skill = [ search → pick_up → carry ] → hand_over'}</text>`;
	s += ticks(x - 8, y - 2, two ? inner + 16 : inner + TILE + 28, two ? 2 * (TILE + 14) + 36 : TILE + 40);
	s += `<rect x="${x}" y="${y + 6}" width="${inner}" height="${TILE + 24}" class="fa" opacity=".07"/>` + ticks(x, y + 6, inner, TILE + 24, 8);
	STEPS.forEach(([n, file], i) => (s += tile(x + 6 + i * (TILE + 6), y + 12, n, file)));
	s += two ? tile(x, y + TILE + 44, 'hand_over', 'task/handover') : tile(x + inner + 12, y + 12, 'hand_over', 'task/handover');
	return s;
};
const STATION = [
	// act: rendered robots
	bot('dog', -14, -12, 0, 46, 1) + bot('amr', 15, -10, 0, 46) + bot('humanoid', 0, 15, 0, 46, 2),
	// summarize: steps into one skill
	`<rect x="-21" y="-17" width="11" height="11" class="fn sa" stroke-width="1.6"/><rect x="-5.5" y="-17" width="11" height="11" class="fn sa" stroke-width="1.6"/><rect x="10" y="-17" width="11" height="11" class="fn sa" stroke-width="1.6"/><path d="M0 -3V3" class="sa" stroke-width="1.6"/><rect x="-21" y="6" width="42" height="11" class="fa"/>`,
	// test
	`<path d="M-15 1L-4 12L16 -12" class="fn sa" stroke-width="4"/>`,
	// library: a shelf of skills
	`<path d="M-22 18H22" class="sa" stroke-width="2"/><rect x="-19" y="-16" width="8" height="33" class="fn sa" stroke-width="1.6"/><rect x="-8" y="-10" width="8" height="27" class="fa"/><rect x="3" y="-16" width="8" height="33" class="fn sa" stroke-width="1.6"/><rect x="13" y="-12" width="7" height="29" class="fn sa" stroke-width="1.6"/>`,
	// inherit and share: robots and a radio link
	bot('dog', -14, 9, -0.4, 46, 2) + bot('dog', 14, 9, 0.4, 46, 5) + `<path d="M-5 -12a7 7 0 0 1 10 0M-10 -18a14 14 0 0 1 20 0" class="fn sa" stroke-width="1.8"/>`,
];
const station = (x, y, i) => `<g transform="translate(${f(x)} ${f(y)})"><rect x="-40" y="-40" width="80" height="80" class="fc sl" stroke-width="1.2"/>${ticks(-40, -40, 80, 80, 9)}${STATION[i]}</g>`;
const STATION_LABELS = ['Robots act', 'Summarize', 'Test', 'Add to libraries', 'Inherit &amp; share'];
const LOOP_LABEL = 'The skill loop: robots act, the swarm summarizes new skills from their decisions, tests them, adds them to per-robot libraries, and libraries are inherited by offspring and shared between neighbors. New skills nest inside larger ones: here search, pick up and carry nest in a new skill followed by a hand-over.';
{
	const p = 'mv-loop';
	const cx = 480, cy = 300, rx = 340, ry = 228;
	let s = head(p, 960, 610, LOOP_LABEL) + arrowDef(p);
	const angs = [-90, -18, 54, 126, 198].map((d) => (d * Math.PI) / 180);
	const pos = angs.map((a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
	for (let i = 0; i < 5; i++) {
		const a0 = angs[i] + 0.24, a1 = angs[i] + (Math.PI * 2) / 5 - 0.24;
		let d = '';
		for (let k = 0; k <= 30; k++) {
			const a = a0 + ((a1 - a0) * k) / 30;
			d += `${k ? 'L' : 'M'}${f(cx + rx * Math.cos(a))} ${f(cy + ry * Math.sin(a))}`;
		}
		s += `<path d="${d}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	}
	pos.forEach(([x, y], i) => {
		s += station(x, y, i);
		let lx = x, ly = y + 66, anchor = 'middle', lab = [STATION_LABELS[i]];
		if (i === 0) ly = y - 54;
		if (i === 1) { lx = x + 54; ly = y + 7; anchor = 'start'; }
		if (i === 4) { lx = x - 54; lab = ['Inherit', '&amp; share']; ly = y - 4; anchor = 'end'; }
		lab.forEach((t, k) => (s += `<text x="${f(lx)}" y="${f(ly + k * 23)}" text-anchor="${anchor}" class="t b" font-size="19">${t}</text>`));
	});
	s += composite(244, 244);
	s += `<text x="${cx}" y="430" text-anchor="middle" class="m mono" font-size="14">EVERY GENERATION</text>
</svg>
`;
	writeFileSync(join(out, 'skill-loop.svg'), s);
}
{
	const p = 'mv-loop-t';
	let s = head(p, 400, 960, LOOP_LABEL) + arrowDef(p) + composite(28, 34, true);
	const x = 150, ys = [410, 520, 630, 740, 850];
	ys.forEach((y, i) => {
		s += station(x, y, i) + `<text x="${x + 58}" y="${y + 7}" class="t b" font-size="21">${STATION_LABELS[i]}</text>`;
		if (i < 4) s += `<line x1="${x}" y1="${y + 46}" x2="${x}" y2="${ys[i + 1] - 50}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M${x - 44} 850 H50 V410 H${x - 50}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>
<text x="${x}" y="940" text-anchor="middle" class="m mono" font-size="15">EVERY GENERATION</text>
</svg>
`;
	writeFileSync(join(out, 'skill-loop-tall.svg'), s);
}

// ---------------------------------------------------------------------------------------------
// 6. Fine-tuning: the robots' decisions train an adapter that goes back to them.
const FT_ICONS = [
	null,
	`<path d="M-17 -24H9L19 -14V24H-17Z" class="fc sa" stroke-width="1.8" stroke-linejoin="round"/><path d="M-10 -10H12M-10 -2H12M-10 6H12M-10 14H4" class="sa" stroke-width="1.8"/>`,
	`<rect x="-22" y="-20" width="44" height="40" class="fc sa" stroke-width="1.8"/><path d="M-22 -7H22M-22 6H22M-7 -20V20M8 -20V20" class="sa" stroke-width="1.2"/><rect x="-22" y="-20" width="44" height="13" class="fa" opacity=".25"/>`,
	`<g class="sa" stroke-width="2" fill="none"><circle r="10"/><path d="M0 -24V-15M0 15V24M-24 0H-15M15 0H24M-17 -17L-10.6 -10.6M10.6 10.6L17 17M-17 17L-10.6 10.6M10.6 -10.6L17 -17"/></g>`,
	`<rect x="-24" y="-22" width="11" height="44" class="fa"/><path d="M-6 -3L-3 0L-6 3" class="fn sa" stroke-width="1.6"/><rect x="2" y="-5.5" width="24" height="11" class="fn sa" stroke-width="1.8"/>`,
];
const FT_LABELS = [['Robots', ''], ['Decision logs', 'model input + outcome'], ['Datasets', 'TRL · verl · OpenRLHF'], ['Your trainer', ''], ['LoRA adapter', '']];
const ftNode = (x, y, i) =>
	i === 0
		? `<rect x="${x - 80}" y="${y - 58}" width="160" height="116" class="fc sl" stroke-width="1.2"/>${ticks(x - 80, y - 58, 160, 116)}${pic('group/fleet', x - 76, y - 54, 152, 108)}`
		: `<g transform="translate(${x} ${y})"><rect x="-46" y="-46" width="92" height="92" class="fc sl" stroke-width="1.2"/>${ticks(-46, -46, 92, 92, 9)}${FT_ICONS[i]}</g>`;
const FT_LABEL = 'Fine-tuning: decision logs from the robots are exported as datasets for TRL, verl and OpenRLHF, trained with your trainer into a LoRA adapter, and the adapter is hot-loaded per robot while the world runs.';
{
	const p = 'mv-ft';
	let s = head(p, 900, 350, FT_LABEL) + arrowDef(p);
	const xs = [100, 300, 470, 640, 810], y = 120;
	xs.forEach((x, i) => {
		s += ftNode(x, y, i);
		s += `<text x="${x}" y="${y + 86}" text-anchor="middle" class="t b" font-size="18">${FT_LABELS[i][0]}</text>`;
		if (FT_LABELS[i][1]) s += `<text x="${x}" y="${y + 108}" text-anchor="middle" class="m" font-size="14">${FT_LABELS[i][1]}</text>`;
		if (i < 4) s += `<line x1="${x + (i ? 52 : 86)}" y1="${y}" x2="${xs[i + 1] - 56}" y2="${y}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M810 ${y + 118} V294 H100 V${y + 118}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>
<text x="455" y="332" text-anchor="middle" class="m" font-size="16">hot-loaded per robot while the world runs</text>
</svg>
`;
	writeFileSync(join(out, 'finetune.svg'), s);
}
{
	const p = 'mv-ft-t';
	let s = head(p, 400, 780, FT_LABEL) + arrowDef(p);
	const ys = [80, 228, 353, 478, 603];
	ys.forEach((y, i) => {
		const x = i ? 140 : 200;
		s += ftNode(x, y, i);
		if (i) {
			const ly = FT_LABELS[i][1] ? y - 2 : y + 7;
			s += `<text x="${x + 64}" y="${ly}" class="t b" font-size="21">${FT_LABELS[i][0]}</text>`;
			if (FT_LABELS[i][1]) s += `<text x="${x + 64}" y="${y + 22}" class="m" font-size="15">${FT_LABELS[i][1]}</text>`;
		}
		if (i < 4) s += `<line x1="140" y1="${y + (i ? 52 : 64)}" x2="140" y2="${ys[i + 1] - 56}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M90 603 H34 V80 H${200 - 86}" class="fn sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>
<text x="200" y="710" text-anchor="middle" class="m" font-size="19">hot-loaded per robot</text>
<text x="200" y="736" text-anchor="middle" class="m" font-size="19">while the world runs</text>
</svg>
`;
	writeFileSync(join(out, 'finetune-tall.svg'), s);
}

// ---------------------------------------------------------------------------------------------
// 7. The environment shapes what emerges.
{
	const p = 'mv-env';
	let s = head(p, 820, 500, 'The same starting swarm evolves on a fixed food field and on one that changes every 60 s. On fixed food it evolves to settle and aggregate, on moving food to travel with the food. Evolved speed 0.17 versus 0.52 m/s, alignment 0.19 versus 0.99, cohesion 0.58 versus 0.21, after 6 h, 3 seeds.',
		`.${p} .drift{animation:${p}-d 5s ease-in-out infinite alternate}@keyframes ${p}-d{to{transform:translateX(18px)}}`);
	s += arrowDef(p);
	s += `<defs><pattern id="${p}-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" class="sa" stroke-width="1.4" opacity=".45"/></pattern></defs>`;
	rs(21);
	for (let i = 0; i < 10; i++) s += bot('dog', 372 + rnd() * 76, 26 + rnd() * 42, rnd() * 6.28, 34, i);
	s += `<text x="410" y="98" text-anchor="middle" class="m mono" font-size="13">SAME STARTING SWARM</text>
<path d="M360 82 Q250 92 215 140" class="fn sm" stroke-width="1.6" marker-end="url(#${p}-ah)"/>
<path d="M460 82 Q570 92 605 140" class="fn sm" stroke-width="1.6" marker-end="url(#${p}-ah)"/>
${frame(40, 150, 350, 180)}${grid(40, 150, 350, 180, 25)}
${frame(430, 150, 350, 180)}${grid(430, 150, 350, 180, 25)}
<rect x="41" y="151" width="130" height="26" class="fc"/><text x="52" y="169" class="mono t" font-size="13">FIXED FOOD</text>
<rect x="431" y="151" width="200" height="26" class="fc"/><text x="442" y="169" class="mono t" font-size="13">FOOD MOVES EVERY 60 S</text>
`;
	const patches = [[130, 254, 40], [290, 234, 34], [230, 300, 24]];
	patches.forEach(([x, y, r]) => (s += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}-h)" class="sa" stroke-width="1" stroke-dasharray="3 3"/>`));
	patches.forEach(([x, y, r]) => {
		for (let i = 0; i < Math.round(r / 4); i++) {
			const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r * 0.7;
			s += bot('dog', x + Math.cos(a) * d, y + Math.sin(a) * d, rnd() * 6.28, 30, i);
		}
	});
	s += `<g class="drift">`;
	[[560, 238, 30], [690, 286, 26]].forEach(([x, y, r]) => (s += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}-h)" class="sa" stroke-width="1" stroke-dasharray="3 3"/><path d="M${x + r + 6} ${y}h18" class="sa" stroke-width="1.6" marker-end="url(#${p}-ah)"/>`));
	s += `</g>`;
	for (let lane = 0; lane < 4; lane++) for (let i = 0; i < 6; i++) {
		const x = 462 + i * 48 + rnd() * 12 + lane * 8, y = 205 + lane * 32 + rnd() * 8;
		s += bot('dog', x, y, 0.1 + (rnd() - 0.5) * 0.2, 30, i + lane);
	}
	const tag = (x, t) => `<rect x="${x}" y="346" width="${t.length * 9.2 + 28}" height="32" class="fc sa" stroke-width="1.6"/><text x="${x + 14}" y="367" class="mono t" font-size="15">${t}</text>`;
	s += tag(40, 'settle_and_aggregate') + tag(430, 'travel_with_the_food');
	const rows = [['speed', 0.6, [0.17, 0.52], ' m/s'], ['alignment', 1, [0.19, 0.99], ''], ['cohesion', 1, [0.58, 0.21], '']];
	rows.forEach(([name, max, vals, unit], k) => {
		const y = 408 + k * 26;
		[40, 430].forEach((x0, sd) => {
			const w = (vals[sd] / max) * 190;
			s += `<text x="${x0}" y="${y + 5}" class="m mono" font-size="12.5">${name}</text><rect x="${x0 + 86}" y="${y - 5}" width="190" height="10" class="fm" opacity=".14"/><rect x="${x0 + 86}" y="${y - 5}" width="${f(w)}" height="10" class="fa"><title>${name}: ${vals[sd]}${unit}</title></rect><text x="${x0 + 284}" y="${y + 5}" class="t mono" font-size="13">${vals[sd]}${unit}</text>`;
		});
	});
	s += `<text x="780" y="492" text-anchor="end" class="m" font-size="13">evolved traits after 6 h, 3 seeds</text>
</svg>
`;
	writeFileSync(join(out, 'environment.svg'), s);
}

// ---------------------------------------------------------------------------------------------
// 8b. From one robot to a swarm: one humanoid learns long skills alone, robots join one by one and
// insert interaction actions into their skills (their own actions stay), the swarm grows stage by
// stage, and every stage gets its own fine-tuned model.
const LAD_LABEL = 'From one robot to a swarm. One robot learns long skills alone from its own actions. Robots then join the swarm one by one and insert interaction actions into their skills while their own actions stay. The swarm grows stage by stage, 1, 5, 20 and 100 robots, with the model fine-tuned at every stage.';
const LAD = [
	{ n: '1', unit: 'robot', label: 'Learn alone', skill: 'ooooo' },
	{ n: '5', unit: 'robots', label: 'Join one by one', skill: 'ooIooo' },
	{ n: '20', unit: 'robots', label: 'Grow the swarm', skill: 'oIooIoo' },
	{ n: '100', unit: 'robots', label: 'Target scale', skill: 'IoIooIoo' },
];
// A hex cluster of n top-view robots around (cx, cy), with links between near neighbors.
const ladCluster = (n, cx, cy, pitch, size, s0, link = 0.6, op = 0.55) => {
	rs(s0);
	const pts = [];
	for (let r = -12; r <= 12; r++) for (let c = -12; c <= 12; c++) {
		const x = (c + (r & 1) * 0.5) * pitch, y = r * pitch * 0.87;
		pts.push([x, y, Math.hypot(x, y * 1.15)]);
	}
	pts.sort((a, b) => a[2] - b[2]);
	const use = pts.slice(0, n).map(([x, y]) => [cx + x + (rnd() - 0.5) * pitch * 0.3, cy + y + (rnd() - 0.5) * pitch * 0.3]);
	let links = '';
	use.forEach(([x, y], i) => use.forEach(([u, v], j) => {
		if (j > i && Math.hypot(x - u, y - v) < pitch * 1.2 && rnd() < link) links += `M${f(x)} ${f(y)}L${f(u)} ${f(v)}`;
	}));
	let s = `<path d="${links}" class="sa" stroke-width="1" opacity="${op}"/>`;
	use.forEach(([x, y], i) => (s += bot(rnd() < 0.55 ? 'humanoid' : 'dog', x, y, -0.4 + (rnd() - 0.5) * 0.8, size, i)));
	return s;
};
const ladHuman = (cx, top, h, extra = '') => pic('robots/humanoid', f(cx - h * 0.45), top, f(h * 0.9), h, extra);
// Tile contents in local coordinates, 190 x 180.
const LAD_TILE = [
	() => ladHuman(95, 10, 162),
	(p) => {
		let s = `<path d="M20 40H52" class="fn sa" stroke-width="1.8" stroke-dasharray="4 4" marker-end="url(#${p}-ah)"/>`;
		s += ladHuman(30, 54, 82);
		[[110, 12], [152, 12], [92, 64], [136, 64]].forEach(([x, t]) => (s += ladHuman(x, t + 18, 82)));
		return s;
	},
	() => ladCluster(20, 95, 92, 36, 34, 5),
	() => ladCluster(100, 95, 90, 16.5, 17, 8, 0.3, 0.4),
];
const ladTile = (p, i) => frame(0, 0, 190, 180) + grid(0, 0, 190, 180, 20) + LAD_TILE[i](p);
const ladSkill = (x, y, pat, w, h, gap) => {
	let s = '';
	[...pat].forEach((c, k) => {
		const bx = f(x + k * (w + gap));
		s += c === 'I' ? `<rect x="${bx}" y="${y}" width="${w}" height="${h}" class="fa"/>` : `<rect x="${bx}" y="${y}" width="${w}" height="${h}" class="fn sa" stroke-width="1.6"/>`;
	});
	return s;
};
const ladSkillW = (pat, w, gap) => pat.length * w + (pat.length - 1) * gap;
const ladLegend = (x, y, fs) =>
	`<rect x="${x}" y="${y - 11}" width="16" height="12" class="fn sa" stroke-width="1.6"/><text x="${x + 24}" y="${y}" class="m" font-size="${fs}">own actions</text>` +
	`<rect x="${x + 24 + fs * 6.2}" y="${y - 11}" width="16" height="12" class="fa"/><text x="${f(x + 48 + fs * 6.2)}" y="${y}" class="m" font-size="${fs}">interaction actions</text>`;
{
	const p = 'mv-lad';
	let s = head(p, 960, 370, LAD_LABEL) + arrowDef(p);
	const xs = [25, 265, 505, 745];
	LAD.forEach((st, i) => {
		const x = xs[i];
		s += `<text x="${x}" y="38" font-size="30"><tspan class="t b" letter-spacing="-1">${st.n}</tspan><tspan class="m" font-size="15" dx="8">${st.unit}</tspan></text>`;
		s += `<g transform="translate(${x} 54)">${ladTile(p, i)}</g>`;
		if (i < 3) s += `<line x1="${x + 198}" y1="144" x2="${xs[i + 1] - 10}" y2="144" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
		s += `<text x="${x}" y="266" class="t b" font-size="18">${st.label}</text>`;
		s += ladSkill(x, 282, st.skill, 18, 14, 4);
	});
	s += `<path d="M25 322H935" class="sl" stroke-width="1"/>` + ladLegend(25, 350, 15) +
		`<text x="935" y="350" text-anchor="end" class="m mono" font-size="13">MODEL FINE-TUNED AT EVERY STAGE</text>
</svg>
`;
	writeFileSync(join(out, 'workflow.svg'), s);
}
{
	const p = 'mv-lad-t';
	const k = 0.8, th = 180 * k, gap = 40, y0 = 16;
	let s = head(p, 400, 780, LAD_LABEL) + arrowDef(p);
	LAD.forEach((st, i) => {
		const y = y0 + i * (th + gap), tx = 24;
		s += `<g transform="translate(${tx} ${y}) scale(${k})">${ladTile(p, i)}</g>`;
		const x = tx + 190 * k + 22;
		s += `<text x="${x}" y="${y + 40}" font-size="30"><tspan class="t b" letter-spacing="-1">${st.n}</tspan><tspan class="m" font-size="15" dx="8">${st.unit}</tspan></text>`;
		s += `<text x="${x}" y="${y + 72}" class="t b" font-size="18">${st.label}</text>`;
		s += ladSkill(x, y + 90, st.skill, 14, 12, 3);
		if (i < 3) s += `<line x1="${tx + 95 * k}" y1="${y + th + 6}" x2="${tx + 95 * k}" y2="${y + th + gap - 8}" class="sa flow" stroke-width="2" marker-end="url(#${p}-ah)"/>`;
	});
	const ly = y0 + 4 * th + 3 * gap + 36;
	s += `<path d="M24 ${ly - 22}H376" class="sl" stroke-width="1"/>` + ladLegend(24, ly, 15) +
		`<text x="24" y="${ly + 28}" class="m mono" font-size="13">MODEL FINE-TUNED AT EVERY STAGE</text>
</svg>
`;
	writeFileSync(join(out, 'workflow-tall.svg'), s);
}

// ---------------------------------------------------------------------------------------------
// 9. Flagship result: deliveries per robot per minute of the four frozen test arms, a dot per seed.
// Data: src/data/flagship.json.
{
	const data = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'src/data/flagship.json'), 'utf8'));
	const base = data.arms[0].mean;
	const pct = (m) => `+${Math.round((m / base - 1) * 100)}%`;
	const LABEL = `Deliveries per robot per minute, 20 robots, frozen test on 5 fresh seeds. ${data.arms
		.map((a, i) => `${a.name} (${a.sub}): ${a.mean.toFixed(3)}${i ? `, ${pct(a.mean)}` : ''}`)
		.join('; ')}.`;
	// Fills: the base model in gray, fine-tuning alone light accent, learned skills solid accent.
	const fill = ['class="fm" opacity=".45"', 'class="fa"', 'class="fa" opacity=".42"', 'class="fa"'];
	const bars = (x0, x1, y0, pitch, bh, max, opts) => {
		const X = (v) => f(x0 + ((x1 - x0) * v) / max);
		let s = '';
		for (let v = 0; v <= max + 1e-9; v += 0.1) {
			// Wide: one line through all rows; tall: a segment per row, clear of the labels above the bars.
			if (opts.rowGrid) for (let i = 0; i < 4; i++) s += `<line x1="${X(v)}" y1="${y0 + i * pitch - 8}" x2="${X(v)}" y2="${y0 + i * pitch + bh + 8}" class="sl" stroke-width="1"/>`;
			else s += `<line x1="${X(v)}" y1="${y0 - 14}" x2="${X(v)}" y2="${y0 + 4 * pitch - pitch + bh + 14}" class="sl" stroke-width="1"/>`;
			s += `<text x="${X(v)}" y="${y0 + 3 * pitch + bh + 34}" text-anchor="middle" class="m mono" font-size="${opts.tick}">${v.toFixed(1)}</text>`;
		}
		data.arms.forEach((a, i) => {
			const y = y0 + i * pitch;
			s += opts.label(a, i, y);
			s += `<rect x="${x0}" y="${y}" width="${f(X(a.mean) - x0)}" height="${bh}" ${fill[i]}><title>${a.name}: ${a.mean.toFixed(3)} deliveries per robot per minute</title></rect>`;
			s += `<line x1="${X(a.mean)}" y1="${y - 4}" x2="${X(a.mean)}" y2="${y + bh + 4}" class="st" stroke-width="2"/>`;
			Object.entries(a.seeds).forEach(([seed, v], k) => {
				const cy = f(y + bh / 2 + (k - 2) * (bh / 6.5));
				s += `<circle cx="${X(v)}" cy="${cy}" r="${opts.dot}" class="ft sc" stroke-width="1.6"><title>seed ${seed}: ${v.toFixed(3)}</title></circle>`;
			});
			const right = Math.max(a.mean, ...Object.values(a.seeds));
			s += `<text x="${f(X(right) + opts.dot + opts.gap)}" y="${f(y + bh / 2 + opts.val * 0.36)}" font-size="${opts.val}"><tspan class="t b">${a.mean.toFixed(3)}</tspan>${i ? `<tspan class="a b" dx="10">${pct(a.mean)}</tspan>` : ''}</text>`;
		});
		return s;
	};
	const extra = (p) => `.${p} .ft{fill:var(--T)} .${p} .st{stroke:var(--T)} .${p} .sc{stroke:var(--C)}`;
	{
		const p = 'mv-flag';
		let s = head(p, 880, 400, LABEL, extra(p));
		s += `<text x="30" y="40" class="m mono" font-size="14">DELIVERIES PER ROBOT PER MINUTE</text>
<text x="850" y="40" text-anchor="end" class="m" font-size="14">20 robots · frozen test · dots: 5 fresh seeds</text>
`;
		s += bars(330, 740, 84, 66, 34, 0.6, {
			tick: 13, dot: 4.6, gap: 12, val: 18,
			label: (a, i, y) => `<text x="30" y="${y + 14}" class="t b" font-size="17">${a.name}</text><text x="30" y="${y + 34}" class="m" font-size="13.5">${a.sub}</text>`,
		});
		s += `<text x="535" y="392" text-anchor="middle" class="m" font-size="13">mean of 5 seeds, simulated minutes 2-15</text>
</svg>
`;
		writeFileSync(join(out, 'flagship.svg'), s);
	}
	{
		const p = 'mv-flag-t';
		let s = head(p, 400, 560, LABEL, extra(p));
		s += `<text x="24" y="36" class="m mono" font-size="13">DELIVERIES PER ROBOT PER MINUTE</text>
<text x="24" y="58" class="m" font-size="13">20 robots · frozen test · dots: 5 fresh seeds</text>
`;
		s += bars(24, 250, 130, 104, 30, 0.6, {
			tick: 12, dot: 4.2, gap: 8, val: 16, rowGrid: true,
			label: (a, i, y) => `<text x="24" y="${y - 30}" class="t b" font-size="16">${a.name}</text><text x="24" y="${y - 12}" class="m" font-size="12.5">${a.sub}</text>`,
		});
		s += `<text x="137" y="550" text-anchor="middle" class="m" font-size="12.5">mean of 5 seeds, simulated minutes 2-15</text>
</svg>
`;
		writeFileSync(join(out, 'flagship-tall.svg'), s);
	}
}

// ---------------------------------------------------------------------------------------------
// 8. Platform icons (UI icons), 24 x 24, stroke in currentColor.
const icon = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${body}</svg>
`;
const icons = {
	sensors: '<rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/><path d="M12 12L21 8M12 12L21 16M12 12L4 5M12 12L3 13M12 12l3 9"/><path d="M5.6 18.4a9 9 0 0 1 0-12.8" opacity=".5"/>',
	scenario: '<path d="M6 2.8h8l4.2 4.2V21.2H6z"/><path d="M14 2.8V7h4.2M9 11h6M9 14.5h6M9 18h3.5"/>',
	checkpoint: '<rect x="3.6" y="3.6" width="4.8" height="4.8"/><rect x="3.6" y="15.6" width="4.8" height="4.8"/><rect x="15.6" y="9.6" width="4.8" height="4.8"/><path d="M6 8.4v7.2M8.4 6c4 0 7.2 1.2 9.6 3.6"/>',
	rl: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4h-4"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/>',
	replay: '<rect x="3" y="4" width="18" height="16"/><path d="M10 8.5v7l5.5-3.5z" fill="currentColor"/>',
	usd: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>',
	plugins: '<path d="M9 3.5v4M15 3.5v4"/><rect x="6" y="7.5" width="12" height="6.5"/><path d="M12 14v3.2a3.3 3.3 0 0 1-3.3 3.3H7"/>',
};
for (const [k, v] of Object.entries(icons)) writeFileSync(join(out, 'icons', `${k}.svg`), icon(v));
// ---------------------------------------------------------------------------------------------
// 10. Example covers (1280 x 720, always dark): the skill library and skills learned from
// experience, as cards with a pictogram of each skill's motion. Written as SVG next to the
// diagrams and exported to PNG in src/assets/figures/ (the renders are embedded for the export).
const MONO_W = 0.6; // advance of a monospace character, in em
const GLYPH = {
	flock: '<path d="M-24 -14H8M-18 0H18M-24 14H8"/><path d="M1 -20L9 -14L1 -8M11 -6L19 0L11 6M1 8L9 14L1 20"/>',
	follow: '<path d="M-14 12C-4 12 2 -10 12 -10" stroke-dasharray="5 4"/><circle cx="-19" cy="12" r="5.5"/><circle cx="19" cy="-10" r="6.5" class="gf"/>',
	navigate_to: '<path d="M-22 18C-22 -2 -4 6 6 -6"/><circle cx="-22" cy="18" r="3.5" class="gf"/><circle cx="14" cy="-13" r="10"/><path d="M14 -27V1M0 -13H28"/>',
	explore: '<path d="M-24 16L-14 -6L-4 10L6 -16L16 4L24 -6"/><circle cx="-24" cy="16" r="3.5" class="gf"/><path d="M16 -10L24 -6L22 3"/>',
	search: `<path d="${(() => {
		let d = '';
		for (let k = 0; k <= 60; k++) {
			const a = k * 0.32, r = 1.5 + k * 0.42;
			d += `${k ? 'L' : 'M'}${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;
		}
		return d;
	})()}"/><circle r="3.5" class="gf"/>`,
	pick_up: '<path d="M0 -28V-16M-15 4V-16H15V4"/><rect x="-8" y="-4" width="16" height="16" class="gf"/><path d="M-24 22H24"/>',
	push: '<path d="M-26 0H-8M-15 -7L-8 0L-15 7"/><rect x="-3" y="-11" width="22" height="22" class="gf"/><path d="M24 -6H29M24 6H29"/>',
	bring_home: '<path d="M6 4L17 -8L28 4V20H6Z"/><path d="M-26 12H-2M-9 5L-2 12L-9 19"/><rect x="-24" y="-10" width="13" height="13" class="gf"/>',
	send_message: '<circle cx="-16" cy="14" r="5" class="gf"/><path d="M-8 2A12 12 0 0 1 -4 22M-2 -8A26 26 0 0 1 6 28M5 -18A40 40 0 0 1 16 32" transform="rotate(-38 -16 14)"/>',
};
const glyph = (name, x, y, s = 1, cls = 'gt') =>
	`<g transform="translate(${f(x)} ${f(y)}) scale(${s})" class="${cls}" fill="none" stroke-width="${f(3.4 / s)}" stroke-linecap="square">${GLYPH[name]}</g>`;
// Literal colors, not theme variables: the covers stay dark, and the PNG export does not resolve var().
const coverHead = (p, w, h, label) => {
	const c = PAL.dark;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="${p}" role="img" aria-labelledby="${p}-t">
<title id="${p}-t">${label}</title>
<style>
.${p}{font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
.${p} .mono{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
.${p} .t{fill:${c.text}} .${p} .m{fill:${c.muted}} .${p} .a{fill:${c.accentText}} .${p} .b{font-weight:700}
.${p} .fa{fill:${c.accentLine}} .${p} .fm{fill:${c.muted}} .${p} .fn{fill:none}
.${p} .sa{stroke:${c.accentLine}} .${p} .sm{stroke:${mix(c.text, c.bg, 0.3)}}
.${p} .gt{stroke:${c.text}} .${p} .gt .gf{fill:${c.text}} .${p} .ga{stroke:${c.accentLine}} .${p} .ga .gf{fill:${c.accentLine}}
.${p} .gm{stroke:${c.muted}} .${p} .gm .gf{fill:${c.muted}}
.${p} .card{fill:${mix(c.text, c.bg, 0.06)};stroke:${mix(c.text, c.bg, 0.3)}}
.${p} .lcard{fill:${mix(c.accentLine, c.bg, 0.14)};stroke:${c.accentLine}}
.${p} .flow{stroke-dasharray:9 7} .${p} .sl{stroke:${c.line}}
</style>
<defs><marker id="${p}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c.accentLine}"/></marker></defs>
`;
};
const coverBg = (w, h) => `<rect width="${w}" height="${h}" fill="${PAL.dark.bg2}"/>`;
// A skill card: the pictogram, then the name. At thumbnail size (about a fifth of the cover) only
// big marks read, so the cards are few and large.
const CARD = { h: 120, g: 84, fs: 36, pad: 22, s: 1.35 };
const cardW = (name) => Math.ceil(CARD.pad + CARD.g + 14 + name.length * CARD.fs * MONO_W + CARD.pad);
const skillCard = (x, y, name, w = cardW(name), learned = false) =>
	`<rect x="${x}" y="${y}" width="${w}" height="${CARD.h}" class="${learned ? 'lcard' : 'card'}" stroke-width="2"/>` +
	glyph(name, x + CARD.pad + CARD.g / 2, y + CARD.h / 2, CARD.s, learned ? 'ga' : 'gt') +
	`<text x="${x + CARD.pad + CARD.g + 14}" y="${f(y + CARD.h / 2 + CARD.fs * 0.35)}" class="mono ${learned ? 'a' : 't'}" font-size="${CARD.fs}">${name}</text>`;
// A base skill as an upright tile: the pictogram above the name.
const skillTile = (x, y, w, h, name) =>
	`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="card" stroke-width="2"/>` +
	glyph(name, x + w / 2, y + h * 0.42, 1.75, 'gt') +
	`<text x="${f(x + w / 2)}" y="${f(y + h - 26)}" text-anchor="middle" class="mono t" font-size="${CARD.fs}">${name}</text>`;
// A learned composite: the steps' cards chained by arrows, inside an accent frame.
const ARROW_GAP = 54;
const chainW = (names) => names.reduce((s, n) => s + cardW(n), 0) + (names.length - 1) * ARROW_GAP;
const chain = (p, x, y, names) => {
	let s = '', cx = x;
	names.forEach((n, i) => {
		if (i) {
			s += `<line x1="${cx + 8}" y1="${y + CARD.h / 2}" x2="${cx + ARROW_GAP - 10}" y2="${y + CARD.h / 2}" class="sa" stroke-width="4" marker-end="url(#${p}-ah)"/>`;
			cx += ARROW_GAP;
		}
		s += skillCard(cx, y, n, cardW(n), true);
		cx += cardW(n);
	});
	return s + ticks(x - 10, y - 10, chainW(names) + 20, CARD.h + 20, 16);
};
const embedRenders = async (svg) => {
	const sharp = (await import('sharp')).default;
	const files = [...new Set([...svg.matchAll(/href="renders\/([^"]+)"/g)].map((m) => m[1]))];
	for (const file of files) {
		const png = await sharp(join(root, 'public/visuals/renders', file)).png().toBuffer();
		svg = svg.replaceAll(`href="renders/${file}"`, `href="data:image/png;base64,${png.toString('base64')}"`);
	}
	return svg;
};
const cover = async (name, png, svg) => {
	writeFileSync(join(out, `${name}.svg`), svg);
	const sharp = (await import('sharp')).default;
	await sharp(Buffer.from(await embedRenders(svg)), { density: 72 }).png().toFile(join(root, 'src/assets/figures', png));
};
const label = (x, y, t, cls = 'm', anchor = 'start', fs = 30) =>
	`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" class="mono ${cls}" font-size="${fs}" letter-spacing="2">${t}</text>`;
const flowArrow = (p, x1, y1, x2, y2) =>
	`<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" class="fn sa flow" stroke-width="4" marker-end="url(#${p}-ah)"/>`;

// A skill library: classic base skills on the upper shelf, a learned composite on the lower one,
// and the library passed on to offspring and neighbors.
{
	const p = 'mv-cov-lib';
	const W = 1280, H = 720;
	const LABEL = 'A skill library: base skills (flock, follow, navigate_to, explore) and a learned composite (search, then pick_up, then bring_home), inherited by offspring and shared with neighbors.';
	let s = coverHead(p, W, H, LABEL) + coverBg(W, H);
	const x0 = 60, tw = 278, gap = 16, top = 92, th = 184;
	const rack = (y) => `<path d="M40 ${y}H${W - 40}" class="sm" stroke-width="5"/>`;
	s += label(x0, top - 24, 'SKILL LIBRARY');
	['flock', 'follow', 'navigate_to', 'explore'].forEach((n, i) => (s += skillTile(x0 + i * (tw + gap), top, tw, th, n)));
	s += rack(top + th + 16);
	const yl = top + th + 82;
	s += label(x0, yl - 22, 'LEARNED', 'a');
	s += chain(p, x0 + 10, yl, ['search', 'pick_up', 'bring_home']);
	s += rack(yl + CARD.h + 22);
	// The library spreads: to offspring and to neighbors.
	const yr = yl + CARD.h + 40;
	s += pic('side/dog', 60, yr, 230, 130);
	s += flowArrow(p, 310, yr + 76, 470, yr + 76) + label(390, yr + 50, 'inherited', 'a', 'middle', 28);
	s += pic('side/dog', 490, yr + 20, 190, 110);
	s += flowArrow(p, 700, yr + 76, 860, yr + 76) + label(780, yr + 50, 'shared', 'a', 'middle', 28);
	s += pic('side/arm_amr', 880, yr - 6, 190, 140);
	s += '</svg>\n';
	await cover('cover-skill-library', 'skill_library.png', s);
}

// Skills learned from experience: a frequent sequence in the decision log becomes a learned skill,
// admitted when an A/B test shows it saves decisions (numbers of the skill learning example).
{
	const p = 'mv-cov-learn';
	const W = 1280, H = 720;
	const LABEL = 'Skills learned from experience: the frequent sequence navigate_to then flock in the decision log is summarized into one learned skill; with it the robots need 3.09 instead of 4.18 decisions per robot-minute, and it is admitted.';
	let s = coverHead(p, W, H, LABEL) + coverBg(W, H);
	const LOG = ['explore', 'navigate_to', 'flock', 'follow', 'navigate_to', 'flock', 'push'];
	const lx = 60, ly = 92, lh = 82;
	s += label(lx, 68, 'DECISION LOG');
	s += `<rect x="${lx - 14}" y="${ly - 8}" width="436" height="${LOG.length * lh + 16}" class="card" stroke-width="2"/>`;
	LOG.forEach((n, i) => {
		const y = ly + i * lh, hit = (n === 'navigate_to' && LOG[i + 1] === 'flock') || (n === 'flock' && LOG[i - 1] === 'navigate_to');
		if (n === 'navigate_to' && hit) s += `<rect x="${lx - 4}" y="${y + 2}" width="416" height="${2 * lh - 4}" class="fa" opacity=".16"/><path d="M${lx - 4} ${y + 2}V${y + 2 * lh - 2}" class="sa" stroke-width="7"/>`;
		s += glyph(n, lx + 44, y + lh / 2, 0.95, hit ? 'ga' : 'gm');
		s += `<text x="${lx + 96}" y="${f(y + lh / 2 + 12)}" class="mono ${hit ? 'a' : 'm'}" font-size="36">${n}</text>`;
	});
	const cx = 530, cy = 142, c = ['navigate_to', 'flock'];
	s += flowArrow(p, 488, 300, cx - 14, cy + CARD.h / 2 + 30);
	s += label(cx, cy - 32, 'LEARNED SKILL', 'a');
	s += chain(p, cx, cy, c);
	const ty = 380, bx = 760, bw = 330, max = 4.5;
	s += label(cx, ty, 'A/B TEST') + label(cx + 170, ty, 'decisions / robot-min', 'm', 'start', 22);
	[['without', 4.18, 'fm', '.6'], ['with', 3.09, 'fa', '1']].forEach(([n, v, cls, op], i) => {
		const y = ty + 22 + i * 84;
		s += `<text x="${cx}" y="${y + 44}" class="mono t" font-size="36">${n}</text>`;
		s += `<rect x="${bx}" y="${y + 8}" width="${f((bw * v) / max)}" height="52" class="${cls}" opacity="${op}"/>`;
		s += `<text x="${f(bx + (bw * v) / max + 16)}" y="${y + 47}" class="mono t b" font-size="36">${v.toFixed(2)}</text>`;
	});
	s += `<path d="M${cx} ${ty + 236}l18 18l34 -36" class="fn sa" stroke-width="7"/><text x="${cx + 76}" y="${ty + 262}" class="mono" font-size="36"><tspan class="t b">admitted</tspan><tspan class="a b" dx="22">−26%</tspan></text>`;
	s += '</svg>\n';
	await cover('cover-skill-learning', 'skill_learning_cover.png', s);
}

// Collective transport: a crate too heavy for one humanoid is carried by three, by hand, to the goal.
// Renders: dev/website/covers/render_transport.py.
{
	const p = 'mv-cov-transport';
	const W = 1280, H = 720;
	const LABEL = 'Collective transport: three humanoids carry a heavy crate that needs three carriers to the goal; a humanoid alone cannot lift it.';
	let s = coverHead(p, W, H, LABEL) + coverBg(W, H);
	// One humanoid alone: stuck.
	s += pic('task/lift_alone', 20, 30, 320, 296);
	s += label(60, 368, '1/3', 'm b', 'start', 40) + label(150, 368, 'stuck', 'm', 'start', 30);
	// Three carriers.
	const tx = 230, ty = 112, tw = 790, th = 600;
	s += label(tx + 520, ty + 10, 'heavy · needs 3', 'a', 'middle', 36);
	s += pic('task/carry_team', tx, ty, tw, th);
	s += `<rect x="${tx + 446}" y="${ty + 222}" width="132" height="64" class="fa"/><text x="${tx + 512}" y="${ty + 268}" text-anchor="middle" class="mono b" font-size="44" fill="${PAL.dark.accentInk}">3/3</text>`;
	// Goal, a floor marking.
	const gx = 1140, gy = 600;
	s += `<ellipse cx="${gx}" cy="${gy}" rx="112" ry="42" class="fn sa flow" stroke-width="4"/><path d="M${gx - 46} ${gy}H${gx + 46}M${gx} ${gy - 18}V${gy + 18}" class="sa" stroke-width="3"/>`;
	s += label(gx, gy + 86, 'GOAL', 'a', 'middle');
	s += flowArrow(p, tx + tw - 30, ty + 380, gx - 60, gy - 54);
	s += '</svg>\n';
	await cover('cover-transport', 'transport_cover.png', s);
}

// Sensors: one wheeled robot, top view, with what each of its sensors covers.
{
	const p = 'mv-cov-sensors';
	const W = 1280, H = 720;
	const LABEL = 'Sensors of one robot, top view: 32 lidar beams that stop at pillars and robots, a 120 degree camera, a 240 degree neighbor sensor that does not see through obstacles, a range-and-bearing radio and eight touch sectors.';
	let s = coverHead(p, W, H, LABEL) + coverBg(W, H);
	const cx = 560, cy = 372;
	const pillars = [[750, 282, 34], [430, 590, 34], [820, 560, 30], [360, 170, 30]];
	const robots = [['dog', 850, 410, 2.9, 2], ['amr', 700, 610, 2.2, 0], ['dog', 300, 400, 0.3, 4], ['humanoid', 250, 150, 0.6, 1]];
	const occluded = [880, 200];
	const blockers = [...pillars, ...robots.map(([, x, y]) => [x, y, 40]), [...occluded, 40]];
	// Neighbor sensor: 240 degrees ahead, range 340.
	const arc = (r, a0, a1) => {
		const P = (a) => `${f(cx + r * Math.cos((a * Math.PI) / 180))} ${f(cy + r * Math.sin((a * Math.PI) / 180))}`;
		return `M${P(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${P(a1)}`;
	};
	s += `<path d="${arc(340, -120, 120)}" class="fn sm flow" stroke-width="3"/>`;
	s += `<path d="M${cx} ${cy}L${f(cx + 340 * Math.cos((-2 * Math.PI) / 3))} ${f(cy + 340 * Math.sin((-2 * Math.PI) / 3))}M${cx} ${cy}L${f(cx + 340 * Math.cos((2 * Math.PI) / 3))} ${f(cy + 340 * Math.sin((2 * Math.PI) / 3))}" class="sm" stroke-width="2" stroke-dasharray="4 6"/>`;
	// Camera: 120 degrees ahead.
	const cr = 290, ca = Math.PI / 3;
	s += `<path d="M${cx} ${cy}L${f(cx + cr * Math.cos(-ca))} ${f(cy + cr * Math.sin(-ca))}${arc(cr, -60, 60).replace(/^M[^A]+/, '')}Z" fill="${PAL.dark.text}" fill-opacity=".07" stroke="${PAL.dark.text}" stroke-width="2.5"/>`;
	// Lidar: 32 beams to the first pillar or robot, range 320.
	let rays = '', hits = '';
	for (let k = 0; k < 32; k++) {
		const a = (k * 2 * Math.PI) / 32, ux = Math.cos(a), uy = Math.sin(a);
		let t = 320, hit = false;
		for (const [ox, oy, r] of blockers) {
			const bx = ox - cx, by = oy - cy, b = bx * ux + by * uy, d2 = bx * bx + by * by - b * b;
			if (b > 0 && d2 < r * r) {
				const tt = b - Math.sqrt(r * r - d2);
				if (tt < t) (t = tt), (hit = true);
			}
		}
		rays += `M${f(cx + 60 * ux)} ${f(cy + 60 * uy)}L${f(cx + t * ux)} ${f(cy + t * uy)}`;
		if (hit) hits += `<circle cx="${f(cx + t * ux)}" cy="${f(cy + t * uy)}" r="6" class="fa"/>`;
	}
	s += `<path d="${rays}" class="sa" stroke-width="2" opacity=".85"/>${hits}`;
	// Pillars and robots.
	for (const [x, y, r] of pillars) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${mix(PAL.dark.text, PAL.dark.bg, 0.22)}" stroke="${PAL.dark.muted}" stroke-width="2"/>`;
	for (const [kind, x, y, a, k] of robots) s += bot(kind, x, y, a, 110, k);
	s += bot('dog', occluded[0], occluded[1], 2.6, 110, 6, ' opacity=".35"');
	s += `<path d="M${occluded[0] - 30} ${occluded[1] - 30}l60 60m0 -60l-60 60" class="sm" stroke-width="3"/>`;
	// Radio: range and bearing to a sender.
	const [rx, ry] = [250, 150];
	s += `<path d="M${cx} ${cy}L${rx + 34} ${ry + 24}" class="fn sa" stroke-width="3" stroke-dasharray="10 8"/>`;
	s += `<path d="${arc(150, 196, 236)}" class="fn sa" stroke-width="3"/><path d="${arc(186, 200, 232)}" class="fn sa" stroke-width="3"/>`;
	// Touch: eight contact sectors, one bumped.
	for (let k = 0; k < 8; k++) {
		const a0 = ((k * 45 - 22.5 + 3) * Math.PI) / 180, a1 = ((k * 45 + 22.5 - 3) * Math.PI) / 180, r0 = 74, r1 = 92;
		const P = (r, a) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
		s += `<path d="M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z" ${k === 1 ? 'class="fa"' : `fill="none" stroke="${PAL.dark.muted}" stroke-width="2"`}/>`;
	}
	s += bot('amr', cx, cy, 0, 132);
	// Labels.
	s += label(cx + 300, cy + 10, 'camera 120°', 't', 'start', 28);
	s += label(cx - 330, cy + 300, 'lidar ×32', 'a', 'start', 28);
	s += label(cx + 150, 34, 'neighbors 240°', 'm', 'start', 28);
	s += label(occluded[0] + 70, occluded[1] + 10, 'occluded', 'm', 'start', 28);
	s += label(rx - 30, ry - 70, 'radio r, θ', 'a', 'middle', 28);
	s += label(cx + 40, cy + 140, 'touch', 'a', 'start', 28);
	s += '</svg>\n';
	await cover('cover-sensors', 'sensors_cover.png', s);
}

console.log('written to', out);
