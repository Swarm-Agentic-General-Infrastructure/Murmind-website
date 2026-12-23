// Generates the reusable Murmind visuals (SVG) into the website's src/visuals/.
// node scripts/visuals.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const site = join(import.meta.dirname, '..');
const out = join(site, 'src/visuals');
mkdirSync(join(out, 'icons'), { recursive: true });

const f = (v) => +v.toFixed(1);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rs = (s) => (seed = s);

// Shared look: colors from the page's custom properties when inlined, light and dark defaults
// when used on their own.
const head = (p, w, h, label, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="mv ${p}" role="img" aria-labelledby="${p}-t">
<title id="${p}-t">${label}</title>
<style>
.${p}{--a0:#0f766e;--w0:#c2410c;--t0:#0d1218;--m0:#566273;--l0:#d5dce5;--c0:#ffffff;--s10:#0d9488;--s20:#c2410c;
--A:var(--accent,var(--a0));--W:var(--warm,var(--w0));--T:var(--text,var(--t0));--M:var(--muted,var(--m0));--L:var(--line,var(--l0));--C:var(--card,var(--c0));--S1:var(--s1,var(--s10));--S2:var(--s2,var(--s20));
font-family:Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
@media (prefers-color-scheme:dark){.${p}{--a0:#2dd4bf;--w0:#fb923c;--t0:#e8edf3;--m0:#93a0b2;--l0:#2f3a48;--c0:#131922;--s10:#0fa596;--s20:#ea6a12}}
.${p} .mono{font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
.${p} .t{fill:var(--T)} .${p} .m{fill:var(--M)} .${p} .b{font-weight:700}
.${p} .fa{fill:var(--A)} .${p} .fw{fill:var(--W)} .${p} .fc{fill:var(--C)} .${p} .fm{fill:var(--M)}
.${p} .sa{stroke:var(--A)} .${p} .sw{stroke:var(--W)} .${p} .sl{stroke:var(--L)} .${p} .sm{stroke:var(--M)}
.${p} .flow{stroke-dasharray:6 7;animation:${p}-flow 1.4s linear infinite}
@keyframes ${p}-flow{to{stroke-dashoffset:-26}}
${extra}
@media (prefers-reduced-motion:reduce){.${p} *{animation:none!important}}
</style>
`;
const arrowDef = (p, cls = 'fa') => `<defs><marker id="${p}-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="${cls}"/></marker></defs>
`;
// A robot: an arrowhead pointing along angle a.
const bot = (x, y, a, s, cls, extra = '') => {
	const ux = Math.cos(a), uy = Math.sin(a), b = s * 0.55;
	const pts = [[x + ux * s, y + uy * s], [x - ux * s * 0.6 - uy * b, y - uy * s * 0.6 + ux * b], [x - ux * s * 0.6 + uy * b, y - uy * s * 0.6 - ux * b]];
	return `<path d="M${pts.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}z" class="${cls}"${extra}/>`;
};

// 1. Scale: each dot is 1,000 robots.
{
	const p = 'mv-scale';
	let s = head(p, 600, 450, '200,000 robots on one GPU. Each dot is 1,000 robots. 10,000 flocking robots run at 17x real time and 200,000 at 5.7x real time on one A100.',
		`.${p} .d{animation:${p}-w 4.8s ease-in-out infinite}@keyframes ${p}-w{0%,100%{opacity:.9}50%{opacity:.45}}`);
	s += `<text x="30" y="58" class="t b" font-size="50" letter-spacing="-1.5">200,000</text>
<text x="246" y="56" class="m" font-size="21">robots on one GPU</text>
`;
	const cols = 20, rows = 10, pitch = 27, r = 9.5, x0 = 39.5, y0 = 104;
	for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) {
		const cls = c === 0 ? 'fw' : 'fa';
		s += `<circle cx="${f(x0 + c * pitch)}" cy="${f(y0 + k * pitch)}" r="${r}" class="d ${cls}" style="animation-delay:${f(c * 0.12 + k * 0.03)}s"/>`;
	}
	s += `
<circle cx="40" cy="398" r="9.5" class="fw"/><text x="58" y="405" font-size="19"><tspan class="t b">10,000</tspan><tspan class="m"> at </tspan><tspan class="t b">17x</tspan><tspan class="m"> real time</tspan></text>
<circle cx="316" cy="398" r="9.5" class="fa"/><text x="334" y="405" font-size="19"><tspan class="t b">200,000</tspan><tspan class="m"> at </tspan><tspan class="t b">5.7x</tspan><tspan class="m"> real time</tspan></text>
<text x="30" y="440" class="m" font-size="15">Each dot is 1,000 flocking robots · measured on one A100 40GB</text>
</svg>
`;
	writeFileSync(join(out, 'scale.svg'), s);
}

// 2. Lidar on every robot.
{
	const p = 'mv-lidar';
	let s = head(p, 300, 300, 'A 32-beam lidar on every one of 100,000 robots takes 6.5 ms per reading.',
		`.${p} .sweep{transform-origin:150px 112px;animation:${p}-r 9s linear infinite}@keyframes ${p}-r{to{transform:rotate(360deg)}}`);
	const cx = 150, cy = 112, L = 88;
	s += `<g class="sweep">`;
	for (let i = 0; i < 32; i++) {
		const a = (i / 32) * Math.PI * 2;
		const len = i % 5 === 2 ? L * 0.55 : i % 7 === 4 ? L * 0.72 : L;
		const ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
		s += `<line x1="${cx}" y1="${cy}" x2="${f(ex)}" y2="${f(ey)}" class="sa" stroke-width="1.6" opacity="${len < L ? 0.9 : 0.4}"/>`;
		if (len < L) s += `<circle cx="${f(ex)}" cy="${f(ey)}" r="3.2" class="fa"/>`;
	}
	s += `</g>
<circle cx="${cx}" cy="${cy}" r="${L}" fill="none" class="sl" stroke-width="1.5" stroke-dasharray="3 5"/>
${bot(cx, cy, -Math.PI / 2, 15, 'fw')}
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
		`.${p} .mv1{animation:${p}-x 6s ease-in-out infinite alternate}.${p} .mv2{animation:${p}-x 7s ease-in-out infinite alternate-reverse}@keyframes ${p}-x{to{transform:translateX(34px)}}`);
	// Shelving rows and robots in the aisles.
	for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) s += `<rect x="${44 + c * 74}" y="${36 + r * 42}" width="62" height="16" rx="3" class="fm" opacity=".35"/>`;
	rs(11);
	for (let r = 0; r < 4; r++) {
		const y = 62 + r * 42 - 1;
		for (let k = 0; k < 4; k++) {
			const x = 50 + k * 58 + rnd() * 18;
			const cls = r % 2 ? 'mv1' : 'mv2';
			if ((k + r) % 3 === 0) s += `<g class="${cls}"><rect x="${f(x - 6)}" y="${f(y - 6)}" width="12" height="12" rx="2.5" class="fw"/></g>`;
			else s += `<g class="${cls}">${bot(x, y, r % 2 ? 0 : Math.PI, 7.5, 'fa')}</g>`;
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

// 4. Model control: local observation, model, skill calls.
{
	const p = 'mv-ctl';
	let s = head(p, 780, 410, "Each robot's model reads only what the robot senses, its own state, its neighbors and messages, and answers with skill calls that move the robot on the GPU.",
		`.${p} .ping{transform-origin:170px 195px;animation:${p}-p 3s ease-out infinite}@keyframes ${p}-p{0%{transform:scale(.2);opacity:.7}100%{transform:scale(1);opacity:0}}`);
	s += arrowDef(p);
	const cx = 170, cy = 195, R = 128;
	s += `<circle cx="${cx}" cy="${cy}" r="${R}" class="fa sa" fill-opacity=".07" stroke-width="2" stroke-dasharray="5 6"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" class="sw ping" stroke-width="2"/>
`;
	rs(3);
	const inside = [[62, -2.6], [88, -1.7], [100, -0.4], [70, 0.5], [104, 1.5], [58, 2.3], [96, 2.85]];
	inside.forEach(([d, a], i) => (s += bot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, -0.5 + (rnd() - 0.5) * 0.6, 12, 'fa')));
	const outside = [[160, -2.2], [150, -0.9], [165, 0.9], [152, 2.0], [158, 3.0]];
	outside.forEach(([d, a]) => (s += bot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, -0.5 + (rnd() - 0.5) * 1.2, 11, 'fm', ' opacity=".28"')));
	s += bot(cx, cy, -0.5, 20, 'fw');
	// A message from a neighbor.
	const nx = cx + Math.cos(-0.4) * 100, ny = cy + Math.sin(-0.4) * 100;
	s += `<line x1="${f(nx - 10)}" y1="${f(ny + 4)}" x2="${cx + 22}" y2="${cy - 8}" class="sw flow" stroke-width="2"/>
<g transform="translate(${f((nx + cx) / 2 + 2)} ${f((ny + cy) / 2 - 22)})"><rect x="-12" y="-8" width="24" height="16" rx="2.5" class="fc sw" stroke-width="1.8"/><path d="M-12 -8L0 2L12 -8" fill="none" class="sw" stroke-width="1.8"/></g>
<text x="${cx}" y="40" text-anchor="middle" class="m" font-size="17">what the robot senses</text>
<line x1="312" y1="${cy}" x2="372" y2="${cy}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<rect x="384" y="${cy - 62}" width="124" height="124" rx="24" class="fc sa" stroke-width="2.5"/>
`;
	// Model glyph: a small network.
	const L1 = [-30, 0, 30], L2 = [-38, -13, 13, 38], L3 = [-20, 20];
	const xs = [418, 446, 474];
	const layers = [L1, L2, L3];
	for (let l = 0; l < 2; l++) for (const a of layers[l]) for (const b of layers[l + 1]) s += `<line x1="${xs[l]}" y1="${cy + a}" x2="${xs[l + 1]}" y2="${cy + b}" class="sa" stroke-width="1.2" opacity=".5"/>`;
	layers.forEach((ls, l) => ls.forEach((a) => (s += `<circle cx="${xs[l]}" cy="${cy + a}" r="6" class="fa"/>`)));
	s += `
<text x="446" y="${cy + 92}" text-anchor="middle" class="t b" font-size="19">model</text>
<line x1="518" y1="${cy}" x2="560" y2="${cy}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="670" y="${cy - 92}" text-anchor="middle" class="m" font-size="17">skill calls</text>
`;
	['follow(neighbor)', 'push(object)', 'message(peer)'].forEach((t, i) => {
		const y = cy - 70 + i * 52;
		s += `<rect x="572" y="${y}" width="196" height="38" rx="19" class="fc sw" stroke-width="2"/><text x="670" y="${y + 25}" text-anchor="middle" class="mono t" font-size="16">${t}</text>`;
	});
	s += `
<path d="M670 ${cy + 92} V372 H${cx} V${cy + R + 14}" fill="none" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="420" y="400" text-anchor="middle" class="m" font-size="17">skills move the robot on the GPU</text>
</svg>
`;
	writeFileSync(join(out, 'control.svg'), s);
}

// 5. The skill loop.
{
	const p = 'mv-loop';
	const W = 860, H = 560, cx = 430, cy = 285, rx = 268, ry = 200;
	let s = head(p, W, H, 'The skill loop: robots act, the swarm summarizes new skills from their decisions, tests them, adds them to per-robot libraries, and libraries are inherited by offspring and shared between neighbors. New skills nest inside larger ones, every generation.');
	s += arrowDef(p);
	const angs = [-90, -18, 54, 126, 198].map((d) => (d * Math.PI) / 180);
	const pos = angs.map((a) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
	// Arcs between stations.
	for (let i = 0; i < 5; i++) {
		const a0 = angs[i] + 0.26, a1 = angs[i] + (Math.PI * 2) / 5 - 0.26;
		let d = '';
		for (let k = 0; k <= 30; k++) {
			const a = a0 + ((a1 - a0) * k) / 30;
			d += `${k ? 'L' : 'M'}${f(cx + rx * Math.cos(a))} ${f(cy + ry * Math.sin(a))}`;
		}
		s += `<path d="${d}" fill="none" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>`;
	}
	const icons = [
		// act: a log of skill calls
		`<rect x="-20" y="-15" width="40" height="7" rx="3.5" class="fm"/><rect x="-20" y="-3.5" width="28" height="7" rx="3.5" class="fw"/><rect x="-20" y="8" width="34" height="7" rx="3.5" class="fm"/>`,
		// summarize: three steps into one
		`<rect x="-21" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><rect x="-5.5" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><rect x="10" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><path d="M0 -3V3" class="sa" stroke-width="2"/><rect x="-21" y="6" width="42" height="11" rx="3" class="fa"/>`,
		// test
		`<path d="M-15 1L-4 12L16 -12" fill="none" class="sa" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
		// library
		`<rect x="-19" y="-16" width="8" height="32" rx="2" class="fa"/><rect x="-8" y="-11" width="8" height="27" rx="2" class="fw"/><rect x="3" y="-16" width="8" height="32" rx="2" class="fa" opacity=".6"/><rect x="13" y="-12" width="8" height="28" rx="2" class="fa" transform="rotate(12 17 16)"/>`,
		// inherit and share
		`<path d="M-4 -10L-14 10M-4 -10L6 10" class="sa" stroke-width="2"/><circle cx="-4" cy="-11" r="5.5" class="fa"/><circle cx="-14" cy="12" r="5" class="fw"/><circle cx="6" cy="12" r="5" class="fw"/><path d="M12 -16a9 9 0 0 1 0 14M17 -20a15 15 0 0 1 0 22" fill="none" class="sw" stroke-width="2" stroke-linecap="round"/>`,
	];
	const labels = [['Robots act'], ['Summarize'], ['Test'], ['Add to', 'libraries'], ['Inherit', '& share']];
	pos.forEach(([x, y], i) => {
		s += `<g transform="translate(${f(x)} ${f(y)})"><circle r="40" class="fc sa" stroke-width="2.5"/>${icons[i]}</g>`;
		const lab = labels[i];
		let lx = x, ly = y + 66, anchor = 'middle';
		if (i === 0) ly = y - 54;
		if (i === 1) { lx = x + 52; ly = y + 7; anchor = 'start'; }
		if (i === 4) { lx = x - 52; ly = y - (lab.length - 1) * 11 + 7; anchor = 'end'; }
		lab.forEach((t, k) => (s += `<text x="${f(lx)}" y="${f(ly + k * 23)}" text-anchor="${anchor}" class="t b" font-size="19">${t}</text>`));
	});
	// Centre: a skill made of skills.
	const chip = (x, y, t, w, cls = 'sl') => `<rect x="${x}" y="${y}" width="${w}" height="26" rx="7" class="fc ${cls}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 18}" text-anchor="middle" class="mono t" font-size="13.5">${t}</text>`;
	s += `<rect x="282" y="212" width="296" height="148" rx="14" fill="none" class="sw" stroke-width="2"/>
<text x="298" y="236" class="mono" font-size="13" style="fill:var(--W)">new skill</text>
<rect x="294" y="246" width="272" height="44" rx="10" class="fa" fill-opacity=".1" stroke="var(--A)" stroke-width="1.8"/>
${chip(302, 255, 'explore', 72)}${chip(380, 255, 'pick_up', 72)}${chip(458, 255, 'go_to_site', 100)}
${chip(294, 304, 'bring_home', 100)}
<text x="430" y="392" text-anchor="middle" class="m" font-size="15">every generation</text>
</svg>
`;
	writeFileSync(join(out, 'skill-loop.svg'), s);
}

// 6. Fine-tuning.
{
	const p = 'mv-ft';
	let s = head(p, 820, 340, 'Fine-tuning: decision logs from the robots are exported as datasets for TRL, verl and OpenRLHF, trained with your trainer into a LoRA adapter, and the adapter is hot-loaded per robot while the world runs.');
	s += arrowDef(p);
	const xs = [80, 250, 420, 590, 750], y = 120;
	rs(5);
	const swarm = (() => {
		let g = '';
		const pts = [[-22, -18], [2, -24], [22, -10], [-14, 4], [10, 8], [-26, 20], [0, 24], [24, 18], [-6, -4]];
		pts.forEach(([dx, dy], i) => (g += bot(dx, dy, -0.6 + (rnd() - 0.5) * 0.5, 8, i % 3 === 1 ? 'fw' : 'fa')));
		return g;
	})();
	const icons = [
		swarm,
		`<path d="M-17 -24H9L19 -14V24H-17Z" class="fc sm" stroke-width="2.2" stroke-linejoin="round"/><path d="M-10 -10H12M-10 -2H12M-10 6H12M-10 14H4" class="sm" stroke-width="2.2" stroke-linecap="round"/>`,
		`<rect x="-22" y="-20" width="44" height="40" rx="5" class="fc sa" stroke-width="2.2"/><path d="M-22 -7H22M-22 6H22M-7 -20V20M8 -20V20" class="sa" stroke-width="1.6"/>`,
		`<g class="sa" stroke-width="2.4" fill="none"><circle r="10"/><path d="M0 -24V-15M0 15V24M-24 0H-15M15 0H24M-17 -17L-10.6 -10.6M10.6 10.6L17 17M-17 17L-10.6 10.6M10.6 -10.6L17 -17"/></g>`,
		// a low-rank pair: a tall thin matrix times a wide thin one
		`<rect x="-24" y="-22" width="11" height="44" rx="3" class="fa"/><circle cx="-6" cy="0" r="2.4" class="fm"/><rect x="2" y="-5.5" width="24" height="11" rx="3" class="fw"/>`,
	];
	const labels = [['Robots', ''], ['Decision logs', 'model input + outcome'], ['Datasets', 'TRL · verl · OpenRLHF'], ['Your trainer', ''], ['LoRA adapter', '']];
	xs.forEach((x, i) => {
		s += `<g transform="translate(${x} ${y})"><circle r="46" class="fc ${i === 4 ? 'sw' : 'sl'}" stroke-width="2"/>${icons[i]}</g>`;
		s += `<text x="${x}" y="${y + 80}" text-anchor="middle" class="t b" font-size="18">${labels[i][0]}</text>`;
		if (labels[i][1]) s += `<text x="${x}" y="${y + 102}" text-anchor="middle" class="m" font-size="14">${labels[i][1]}</text>`;
		if (i < 4) s += `<line x1="${x + 52}" y1="${y}" x2="${xs[i + 1] - 56}" y2="${y}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M750 ${y + 112} V286 H80 V${y + 112}" fill="none" class="sw flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="415" y="322" text-anchor="middle" class="m" font-size="16">hot-loaded per robot while the world runs</text>
</svg>
`;
	writeFileSync(join(out, 'finetune.svg'), s);
}

// 7. The environment shapes what emerges.
{
	const p = 'mv-env';
	let s = head(p, 820, 500, 'The same starting swarm evolves on a fixed food field and on one that changes every 60 s. On fixed food it evolves to settle and aggregate, on moving food to travel with the food. Evolved speed 0.17 versus 0.52 m/s, alignment 0.19 versus 0.99, cohesion 0.58 versus 0.21, after 6 h, 3 seeds.',
		`.${p} .drift{animation:${p}-d 5s ease-in-out infinite alternate}@keyframes ${p}-d{to{transform:translateX(18px)}}`);
	s += arrowDef(p, 'fm');
	rs(21);
	for (let i = 0; i < 14; i++) s += bot(370 + rnd() * 80, 26 + rnd() * 44, rnd() * 6.28, 7, 'fm', ' opacity=".8"');
	s += `<text x="410" y="96" text-anchor="middle" class="m" font-size="15">same starting swarm</text>
<path d="M360 80 Q250 90 215 140" fill="none" class="sm" stroke-width="2" marker-end="url(#${p}-ah)"/>
<path d="M460 80 Q570 90 605 140" fill="none" class="sm" stroke-width="2" marker-end="url(#${p}-ah)"/>
<rect x="40" y="150" width="350" height="180" rx="16" class="fc sl" stroke-width="1.5"/>
<rect x="430" y="150" width="350" height="180" rx="16" class="fc sl" stroke-width="1.5"/>
<text x="60" y="180" class="t b" font-size="17">Fixed food</text>
<text x="450" y="180" class="t b" font-size="17">Food moves every 60 s</text>
`;
	// Left: dense groups settled on food patches.
	const patches = [[130, 250, 42], [280, 230, 36], [230, 296, 26]];
	patches.forEach(([x, y, r]) => (s += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--S1)" opacity=".16"/>`));
	patches.forEach(([x, y, r]) => {
		for (let i = 0; i < Math.round(r / 2.6); i++) {
			const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r * 0.75;
			s += bot(x + Math.cos(a) * d, y + Math.sin(a) * d, rnd() * 6.28, 6.5, '', ' style="fill:var(--S1)"');
		}
	});
	// Right: aligned streams following moving food.
	s += `<g class="drift">`;
	[[560, 232, 34], [690, 280, 30]].forEach(([x, y, r]) => (s += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(--S2)" opacity=".14"/><path d="M${x + r + 6} ${y}h18" class="sm" stroke-width="2" stroke-dasharray="3 4" marker-end="url(#${p}-ah)"/>`));
	s += `</g>`;
	for (let lane = 0; lane < 4; lane++) for (let i = 0; i < 7; i++) {
		const x = 460 + i * 42 + rnd() * 14 + lane * 9, y = 212 + lane * 27 + rnd() * 8;
		s += bot(x, y, 0.12 + (rnd() - 0.5) * 0.2, 6.5, '', ' style="fill:var(--S2)"');
	}
	const pill = (x, t, v) => `<rect x="${x}" y="346" width="${t.length * 9.2 + 28}" height="32" rx="16" class="fc" stroke="var(${v})" stroke-width="2"/><text x="${x + 14}" y="367" class="mono t" font-size="15">${t}</text>`;
	s += pill(40, 'settle and aggregate', '--S1') + pill(430, 'travel with the food', '--S2');
	// Evolved traits, the same scale on both sides.
	const rows = [['speed', 0.6, [0.17, 0.52], ' m/s'], ['alignment', 1, [0.19, 0.99], ''], ['cohesion', 1, [0.58, 0.21], '']];
	rows.forEach(([name, max, vals, unit], k) => {
		const y = 408 + k * 26;
		[40, 430].forEach((x0, side) => {
			const w = (vals[side] / max) * 190;
			s += `<text x="${x0}" y="${y + 5}" class="m" font-size="14">${name}</text><rect x="${x0 + 86}" y="${y - 5}" width="190" height="10" rx="5" class="fm" opacity=".14"/><rect x="${x0 + 86}" y="${y - 5}" width="${f(w)}" height="10" rx="5" style="fill:var(${side ? '--S2' : '--S1'})"><title>${name}: ${vals[side]}${unit}</title></rect><text x="${x0 + 284}" y="${y + 5}" class="t" font-size="14">${vals[side]}${unit}</text>`;
		});
	});
	s += `<text x="780" y="492" text-anchor="end" class="m" font-size="13">evolved traits after 6 h, 3 seeds</text>
</svg>
`;
	writeFileSync(join(out, 'environment.svg'), s);
}

// Portrait versions of the wide diagrams, for phones and vertical formats.
{
	const p = 'mv-ctl-t';
	let s = head(p, 400, 760, "Each robot's model reads only what the robot senses, its own state, its neighbors and messages, and answers with skill calls that move the robot on the GPU.");
	s += arrowDef(p);
	const cx = 215, cy = 190, R = 125;
	s += `<text x="${cx}" y="38" text-anchor="middle" class="m" font-size="20">what the robot senses</text>
<circle cx="${cx}" cy="${cy}" r="${R}" class="fa sa" fill-opacity=".07" stroke-width="2" stroke-dasharray="5 6"/>`;
	rs(3);
	[[62, -2.6], [88, -1.7], [100, -0.4], [70, 0.5], [100, 1.5], [58, 2.3], [96, 2.85]].forEach(([d, a]) => (s += bot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, -0.5 + (rnd() - 0.5) * 0.6, 12, 'fa')));
	[[150, -2.2], [148, -0.9], [150, 0.9], [150, 2.1]].forEach(([d, a]) => (s += bot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, -0.5 + (rnd() - 0.5) * 1.2, 11, 'fm', ' opacity=".28"')));
	s += bot(cx, cy, -0.5, 20, 'fw');
	const nx = cx + Math.cos(-0.4) * 100, ny = cy + Math.sin(-0.4) * 100;
	s += `<line x1="${f(nx - 10)}" y1="${f(ny + 4)}" x2="${cx + 22}" y2="${cy - 8}" class="sw flow" stroke-width="2"/>
<g transform="translate(${f((nx + cx) / 2 + 2)} ${f((ny + cy) / 2 - 22)})"><rect x="-12" y="-8" width="24" height="16" rx="2.5" class="fc sw" stroke-width="1.8"/><path d="M-12 -8L0 2L12 -8" fill="none" class="sw" stroke-width="1.8"/></g>
<line x1="${cx}" y1="${cy + R + 8}" x2="${cx}" y2="${cy + R + 44}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<rect x="${cx - 55}" y="370" width="110" height="110" rx="22" class="fc sa" stroke-width="2.5"/>`;
	const my = 425, xs = [cx - 28, cx, cx + 28], layers = [[-28, 0, 28], [-36, -12, 12, 36], [-18, 18]];
	for (let l = 0; l < 2; l++) for (const a of layers[l]) for (const b of layers[l + 1]) s += `<line x1="${xs[l]}" y1="${my + a}" x2="${xs[l + 1]}" y2="${my + b}" class="sa" stroke-width="1.2" opacity=".5"/>`;
	layers.forEach((ls, l) => ls.forEach((a) => (s += `<circle cx="${xs[l]}" cy="${my + a}" r="5.5" class="fa"/>`)));
	s += `<text x="${cx + 72}" y="${my + 7}" class="t b" font-size="21">model</text>
<line x1="${cx}" y1="488" x2="${cx}" y2="520" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>`;
	['follow(neighbor)', 'push(object)', 'message(peer)'].forEach((t, i) => {
		const y = 532 + i * 52;
		s += `<rect x="${cx - 110}" y="${y}" width="220" height="40" rx="20" class="fc sw" stroke-width="2"/><text x="${cx}" y="${y + 26}" text-anchor="middle" class="mono t" font-size="18">${t}</text>`;
	});
	s += `<path d="M${cx - 110} 552 H40 V${cy} H${cx - R - 12}" fill="none" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="200" y="720" text-anchor="middle" class="m" font-size="19">skills move the robot</text>
<text x="200" y="746" text-anchor="middle" class="m" font-size="19">on the GPU</text>
</svg>
`;
	writeFileSync(join(out, 'control-tall.svg'), s);
}
{
	const p = 'mv-loop-t';
	let s = head(p, 400, 800, 'The skill loop: robots act, the swarm summarizes new skills from their decisions, tests them, adds them to per-robot libraries, and libraries are inherited by offspring and shared between neighbors. New skills nest inside larger ones, every generation.');
	s += arrowDef(p);
	const chip = (x, y, t, w, cls = 'sl') => `<rect x="${x}" y="${y}" width="${w}" height="28" rx="7" class="fc ${cls}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 19}" text-anchor="middle" class="mono t" font-size="14">${t}</text>`;
	s += `<rect x="40" y="16" width="320" height="156" rx="14" fill="none" class="sw" stroke-width="2"/>
<text x="56" y="42" class="mono" font-size="14" style="fill:var(--W)">new skill</text>
<rect x="52" y="54" width="296" height="48" rx="10" class="fa" fill-opacity=".1" stroke="var(--A)" stroke-width="1.8"/>
${chip(60, 64, 'explore', 78)}${chip(144, 64, 'pick_up', 78)}${chip(228, 64, 'go_to_site', 112)}
${chip(52, 120, 'bring_home', 112)}`;
	const icons = [
		`<rect x="-20" y="-15" width="40" height="7" rx="3.5" class="fm"/><rect x="-20" y="-3.5" width="28" height="7" rx="3.5" class="fw"/><rect x="-20" y="8" width="34" height="7" rx="3.5" class="fm"/>`,
		`<rect x="-21" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><rect x="-5.5" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><rect x="10" y="-17" width="11" height="11" rx="2.5" class="fa" opacity=".55"/><path d="M0 -3V3" class="sa" stroke-width="2"/><rect x="-21" y="6" width="42" height="11" rx="3" class="fa"/>`,
		`<path d="M-15 1L-4 12L16 -12" fill="none" class="sa" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
		`<rect x="-19" y="-16" width="8" height="32" rx="2" class="fa"/><rect x="-8" y="-11" width="8" height="27" rx="2" class="fw"/><rect x="3" y="-16" width="8" height="32" rx="2" class="fa" opacity=".6"/><rect x="13" y="-12" width="8" height="28" rx="2" class="fa" transform="rotate(12 17 16)"/>`,
		`<path d="M-4 -10L-14 10M-4 -10L6 10" class="sa" stroke-width="2"/><circle cx="-4" cy="-11" r="5.5" class="fa"/><circle cx="-14" cy="12" r="5" class="fw"/><circle cx="6" cy="12" r="5" class="fw"/><path d="M12 -16a9 9 0 0 1 0 14M17 -20a15 15 0 0 1 0 22" fill="none" class="sw" stroke-width="2" stroke-linecap="round"/>`,
	];
	const labels = ['Robots act', 'Summarize', 'Test', 'Add to libraries', 'Inherit & share'];
	const x = 150, ys = [250, 360, 470, 580, 690];
	ys.forEach((y, i) => {
		s += `<g transform="translate(${x} ${y})"><circle r="40" class="fc sa" stroke-width="2.5"/>${icons[i]}</g><text x="${x + 58}" y="${y + 7}" class="t b" font-size="21">${labels[i]}</text>`;
		if (i < 4) s += `<line x1="${x}" y1="${y + 46}" x2="${x}" y2="${ys[i + 1] - 50}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M${x - 44} 690 H50 V250 H${x - 50}" fill="none" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="${x}" y="780" text-anchor="middle" class="m" font-size="18">every generation</text>
</svg>
`;
	writeFileSync(join(out, 'skill-loop-tall.svg'), s);
}
{
	const p = 'mv-ft-t';
	let s = head(p, 400, 740, 'Fine-tuning: decision logs from the robots are exported as datasets for TRL, verl and OpenRLHF, trained with your trainer into a LoRA adapter, and the adapter is hot-loaded per robot while the world runs.');
	s += arrowDef(p);
	rs(5);
	let swarm = '';
	[[-22, -18], [2, -24], [22, -10], [-14, 4], [10, 8], [-26, 20], [0, 24], [24, 18], [-6, -4]].forEach(([dx, dy], i) => (swarm += bot(dx, dy, -0.6 + (rnd() - 0.5) * 0.5, 8, i % 3 === 1 ? 'fw' : 'fa')));
	const icons = [
		swarm,
		`<path d="M-17 -24H9L19 -14V24H-17Z" class="fc sm" stroke-width="2.2" stroke-linejoin="round"/><path d="M-10 -10H12M-10 -2H12M-10 6H12M-10 14H4" class="sm" stroke-width="2.2" stroke-linecap="round"/>`,
		`<rect x="-22" y="-20" width="44" height="40" rx="5" class="fc sa" stroke-width="2.2"/><path d="M-22 -7H22M-22 6H22M-7 -20V20M8 -20V20" class="sa" stroke-width="1.6"/>`,
		`<g class="sa" stroke-width="2.4" fill="none"><circle r="10"/><path d="M0 -24V-15M0 15V24M-24 0H-15M15 0H24M-17 -17L-10.6 -10.6M10.6 10.6L17 17M-17 17L-10.6 10.6M10.6 -10.6L17 -17"/></g>`,
		`<rect x="-24" y="-22" width="11" height="44" rx="3" class="fa"/><circle cx="-6" cy="0" r="2.4" class="fm"/><rect x="2" y="-5.5" width="24" height="11" rx="3" class="fw"/>`,
	];
	const labels = [['Robots', ''], ['Decision logs', 'model input + outcome'], ['Datasets', 'TRL · verl · OpenRLHF'], ['Your trainer', ''], ['LoRA adapter', '']];
	const x = 130, ys = [60, 190, 320, 450, 580];
	ys.forEach((y, i) => {
		s += `<g transform="translate(${x} ${y})"><circle r="46" class="fc ${i === 4 ? 'sw' : 'sl'}" stroke-width="2"/>${icons[i]}</g>`;
		const ly = labels[i][1] ? y - 2 : y + 7;
		s += `<text x="${x + 64}" y="${ly}" class="t b" font-size="21">${labels[i][0]}</text>`;
		if (labels[i][1]) s += `<text x="${x + 64}" y="${y + 22}" class="m" font-size="15">${labels[i][1]}</text>`;
		if (i < 4) s += `<line x1="${x}" y1="${y + 52}" x2="${x}" y2="${ys[i + 1] - 56}" class="sa flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>`;
	});
	s += `<path d="M${x - 50} 580 H34 V60 H${x - 56}" fill="none" class="sw flow" stroke-width="2.5" marker-end="url(#${p}-ah)"/>
<text x="200" y="682" text-anchor="middle" class="m" font-size="19">hot-loaded per robot</text>
<text x="200" y="708" text-anchor="middle" class="m" font-size="19">while the world runs</text>
</svg>
`;
	writeFileSync(join(out, 'finetune-tall.svg'), s);
}

// 8. Platform icons, 24 x 24, stroke in currentColor.
const icon = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>
`;
const icons = {
	sensors: '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 12L21 8M12 12L21 16M12 12L4 5M12 12L3 13M12 12l3 9"/><path d="M5.6 18.4a9 9 0 0 1 0-12.8" opacity=".5"/>',
	scenario: '<path d="M6 2.8h8l4.2 4.2V21.2H6z"/><path d="M14 2.8V7h4.2M9 11h6M9 14.5h6M9 18h3.5"/>',
	checkpoint: '<circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="12" r="2.4"/><path d="M6 8.4v7.2M8.2 7.2c4 .6 7 2 7.8 3.4"/>',
	rl: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4h-4"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
	replay: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z" fill="currentColor"/>',
	usd: '<path d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z"/><path d="M4 7.4l8 4.6 8-4.6M12 12v9.2"/>',
	plugins: '<path d="M9 3.5v4M15 3.5v4"/><rect x="6" y="7.5" width="12" height="6.5" rx="2"/><path d="M12 14v3.2a3.3 3.3 0 0 1-3.3 3.3H7"/>',
};
for (const [k, v] of Object.entries(icons)) writeFileSync(join(out, 'icons', `${k}.svg`), icon(v));
console.log('written to', out);
