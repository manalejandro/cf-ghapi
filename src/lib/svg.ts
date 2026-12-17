/**
 * SVG toolkit: theme palettes, animation keyframes and small shape/text
 * builders used by every card in the project.
 */

export type ThemeName = 'dark' | 'light';
export type AccentName = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose' | 'github';

export const THEMES: ThemeName[] = ['dark', 'light'];
export const ACCENTS: AccentName[] = ['emerald', 'sky', 'violet', 'amber', 'rose', 'github'];

export interface Accent {
	main: string;
	second: string;
}

export const ACCENT_MAP: Record<AccentName, Accent> = {
	emerald: { main: '#34d399', second: '#22d3ee' },
	sky: { main: '#38bdf8', second: '#818cf8' },
	violet: { main: '#a78bfa', second: '#f472b6' },
	amber: { main: '#fbbf24', second: '#fb923c' },
	rose: { main: '#fb7185', second: '#f472b6' },
	github: { main: '#58a6ff', second: '#8b949e' },
};

export interface Palette {
	theme: ThemeName;
	accent: AccentName;
	accentMain: string;
	accentSecond: string;
	bg: string;
	bgSoft: string;
	card: string;
	cardSoft: string;
	border: string;
	grid: string;
	text: string;
	textSoft: string;
	muted: string;
	good: string;
	warn: string;
	bad: string;
}

export function resolveTheme(theme: string | null | undefined, accent: string | null | undefined): Palette {
	const t: ThemeName = theme === 'light' ? 'light' : 'dark';
	const a: AccentName = (ACCENTS as string[]).includes(accent ?? '') ? (accent as AccentName) : 'emerald';
	const acc = ACCENT_MAP[a];

	if (t === 'light') {
		return {
			theme: t,
			accent: a,
			accentMain: acc.main,
			accentSecond: acc.second,
			bg: '#f4f7fb',
			bgSoft: '#e9eff7',
			card: '#ffffff',
			cardSoft: '#f8fafc',
			border: '#d7e0ea',
			grid: '#e2e9f2',
			text: '#0b1420',
			textSoft: '#26374a',
			muted: '#5d6f85',
			good: '#059669',
			warn: '#d97706',
			bad: '#dc2626',
		};
	}

	return {
		theme: t,
		accent: a,
		accentMain: acc.main,
		accentSecond: acc.second,
		bg: '#070b12',
		bgSoft: '#0b1220',
		card: '#0d1420',
		cardSoft: '#111b2b',
		border: '#1e293b',
		grid: '#16202f',
		text: '#e7eef8',
		textSoft: '#c3d0e0',
		muted: '#7f90a6',
		good: '#34d399',
		warn: '#fbbf24',
		bad: '#f87171',
	};
}

export const SANS =
	"ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Ubuntu, Cantarell, 'Helvetica Neue', Arial, sans-serif";
export const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

export function escapeXml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

export interface SvgOptions {
	width: number;
	height: number;
	defs?: string;
	style?: string;
	body: string;
	title?: string;
	description?: string;
	className?: string;
}

/** Wrap card body into a complete, self-contained SVG document. */
export function svgDocument(opts: SvgOptions): string {
	const { width, height, defs = '', style = '', body, title, description, className = '' } = opts;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(
		title ?? 'ghapi card',
	)}" font-family="${SANS}" class="${className}">${
		title ? `<title>${escapeXml(title)}</title>` : ''
	}${description ? `<desc>${escapeXml(description)}</desc>` : ''}<defs>${defs}</defs><style>${style}</style>${body}</svg>`;
}

/** Shared animation keyframes. Injected into every card. */
export function baseStyle(): string {
	return `
*{font-synthesis:none}
.a-fade{opacity:0;animation:fadeUp .7s cubic-bezier(.22,1,.36,1) forwards}
.a-fade-1{animation-delay:.05s}.a-fade-2{animation-delay:.15s}.a-fade-3{animation-delay:.25s}
.a-fade-4{animation-delay:.35s}.a-fade-5{animation-delay:.45s}.a-fade-6{animation-delay:.55s}
.a-pulse{animation:pulse 1.8s ease-in-out infinite}
.a-blink{animation:blink 1.1s steps(1) 6}
.a-spin{transform-origin:center;animation:spin 14s linear infinite;transform-box:fill-box}
.a-grow-x{transform-box:fill-box;transform-origin:left center;animation:growX 1.1s cubic-bezier(.22,1,.36,1) forwards}
.a-grow-y{transform-box:fill-box;transform-origin:bottom center;animation:growY 1s cubic-bezier(.22,1,.36,1) forwards}
.a-shimmer{animation:shimmer 3.2s linear 2}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes growX{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes growY{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes shimmer{0%{transform:translateX(-140%)}60%,100%{transform:translateX(240%)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`
		.replace(/\s+/g, ' ')
		.trim();
}

export function rect(x: number, y: number, w: number, h: number, r: number, fill: string, extra = ''): string {
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${extra ? ' ' + extra : ''}/>`;
}

export function strokeRect(x: number, y: number, w: number, h: number, r: number, stroke: string, extra = ''): string {
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${stroke}"${extra ? ' ' + extra : ''}/>`;
}

export interface TextOptions {
	x: number;
	y: number;
	size?: number;
	weight?: number | string;
	fill: string;
	anchor?: 'start' | 'middle' | 'end';
	family?: string;
	opacity?: number;
	letterSpacing?: number;
	className?: string;
	content: string | number;
}

export function text(opts: TextOptions): string {
	const { x, y, size = 14, weight = 400, fill, anchor = 'start', family = SANS, opacity, letterSpacing, className, content } = opts;
	const attrs = [
		`x="${x}"`,
		`y="${y}"`,
		`font-size="${size}"`,
		`font-weight="${weight}"`,
		`fill="${fill}"`,
		`font-family="${family}"`,
		anchor !== 'start' ? `text-anchor="${anchor}"` : '',
		opacity !== undefined ? `opacity="${opacity}"` : '',
		letterSpacing !== undefined ? `letter-spacing="${letterSpacing}"` : '',
		className ? `class="${className}"` : '',
	]
		.filter(Boolean)
		.join(' ');
	return `<text ${attrs}>${escapeXml(content)}</text>`;
}

/** Linear gradient definition helper. */
export function linearGradient(id: string, from: string, to: string, x1 = 0, y1 = 0, x2 = 1, y2 = 1, stops?: string): string {
	return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${
		stops ?? `<stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>`
	}</linearGradient>`;
}

/** Animated progress bar that grows from the left when the SVG is loaded. */
export function progressBar(
	x: number,
	y: number,
	w: number,
	h: number,
	pct: number,
	palette: Palette,
	opts: { delay?: number; track?: string; gradient?: string } = {},
): string {
	const clamped = Math.max(0, Math.min(100, pct));
	const delay = opts.delay ?? 0;
	const fillW = Math.max(h, (w * clamped) / 100);
	const fill = opts.gradient ? `url(#${opts.gradient})` : palette.accentMain;
	return `<g>${rect(x, y, w, h, h / 2, opts.track ?? palette.grid)}<rect x="${x}" y="${y}" width="${fillW.toFixed(
		2,
	)}" height="${h}" rx="${h / 2}" fill="${fill}" class="a-grow-x" style="animation-delay:${delay}s"/></g>`;
}

/** Circular gauge whose stroke grows in with a SMIL animation. */
export function gauge(
	cx: number,
	cy: number,
	radius: number,
	stroke: number,
	pct: number,
	palette: Palette,
	opts: { color?: string; delay?: number } = {},
): string {
	const clamped = Math.max(0, Math.min(100, pct));
	const circ = 2 * Math.PI * radius;
	const dash = (circ * clamped) / 100;
	const color = opts.color ?? palette.accentMain;
	const begin = opts.delay ?? 0;
	return `<g transform="rotate(-90 ${cx} ${cy})">
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${palette.grid}" stroke-width="${stroke}"/>
<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(
		2,
	)} ${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}">
<animate attributeName="stroke-dashoffset" from="${circ.toFixed(2)}" to="${(circ - dash).toFixed(
		2,
	)}" dur="1.2s" begin="${begin}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1"/>
</circle>
</g>`;
}

/** Donut chart from weighted segments; each arc grows in with a SMIL animation. */
export function donut(
	cx: number,
	cy: number,
	radius: number,
	stroke: number,
	segments: { value: number; color: string }[],
	opts: { delay?: number; palette?: Palette } = {},
): string {
	const total = segments.reduce((a, s) => a + s.value, 0) || 1;
	const circ = 2 * Math.PI * radius;
	let offset = 0;
	const rings: string[] = [];
	segments.forEach((seg, i) => {
		const len = (circ * seg.value) / total;
		const begin = (opts.delay ?? 0) + i * 0.09;
		rings.push(
			`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${
				seg.color
			}" stroke-width="${stroke}" stroke-dasharray="0 ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(
				2,
			)}" transform="rotate(-90 ${cx} ${cy})">
<animate attributeName="stroke-dasharray" from="0 ${circ.toFixed(2)}" to="${len.toFixed(2)} ${(circ - len).toFixed(
				2,
			)}" dur="0.9s" begin="${begin}s" fill="freeze"/>
</circle>`,
		);
		offset += len;
	});
	return `<g><circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${
		opts.palette?.grid ?? '#16202f'
	}" stroke-width="${stroke}"/>${rings.join('')}</g>`;
}

/** Decorative dot-grid background using a <pattern>. */
export function gridPattern(id: string, color: string, size = 22): string {
	return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><circle cx="1.4" cy="1.4" r="1.4" fill="${color}" opacity="0.5"/></pattern>`;
}

export function languageColor(lang: string | null | undefined): string {
	if (!lang) return '#8b949e';
	const map: Record<string, string> = {
		TypeScript: '#3178c6',
		JavaScript: '#f1e05a',
		Python: '#3572A5',
		Rust: '#dea584',
		Go: '#00ADD8',
		Kotlin: '#A97BFF',
		Java: '#b07219',
		C: '#555555',
		'C++': '#f34b7d',
		'C#': '#178600',
		CSS: '#563d7c',
		HTML: '#e34c26',
		Shell: '#89e051',
		PHP: '#4F5D95',
		TeX: '#3D6117',
		Vue: '#41b883',
		Svelte: '#ff3e00',
		Dockerfile: '#384d54',
		HCL: '#844FBA',
		Ruby: '#701516',
		Swift: '#F05138',
	};
	return map[lang] ?? '#8b949e';
}
