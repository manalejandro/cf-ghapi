/** Shared building blocks for every SVG card. */

import { baseStyle, gridPattern, linearGradient, rect, escapeXml, SANS, type Palette } from '../lib/svg';

export interface ShellOptions {
	width: number;
	height: number;
	palette: Palette;
	title: string;
	description?: string;
	body: string;
	defs?: string;
	style?: string;
	grid?: boolean;
	glow?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'none';
}

const GLOW_POS: Record<string, [number, number]> = {
	'top-left': [0.18, 0.0],
	'top-right': [0.85, 0.0],
	'bottom-left': [0.12, 1.0],
	'bottom-right': [0.86, 1.0],
};

/** Renders the card background, border, grid, glow and a top accent bar. */
export function cardShell(opts: ShellOptions): string {
	const { width, height, palette, body, defs = '', style = '', grid = true, glow = 'top-right' } = opts;

	const defsParts = [
		linearGradient('card-bg', palette.card, palette.cardSoft, 0, 0, 1, 1),
		linearGradient('accent-grad', palette.accentMain, palette.accentSecond, 0, 0, 1, 0),
		`<radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${palette.accentMain}" stop-opacity="0.35"/><stop offset="1" stop-color="${palette.accentMain}" stop-opacity="0"/></radialGradient>`,
		grid ? gridPattern('dot-grid', palette.grid, 22) : '',
		defs,
	]
		.filter(Boolean)
		.join('');

	const glowPos = glow !== 'none' ? (GLOW_POS[glow] ?? GLOW_POS['top-right']) : null;
	const glowEl = glowPos
		? `<ellipse cx="${(width * glowPos[0]).toFixed(1)}" cy="${(height * glowPos[1]).toFixed(1)}" rx="${
				width * 0.42
			}" ry="${height * 0.75}" fill="url(#glow)"/>`
		: '';

	const bodyOut = `${rect(0, 0, width, height, 18, palette.card)}
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="17.5" fill="url(#card-bg)"/>
${glowEl}
${grid ? `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="17.5" fill="url(#dot-grid)"/>` : ''}
<rect x="0" y="0" width="${width}" height="3" rx="1.5" fill="url(#accent-grad)"/>
${body}
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="17.5" fill="none" stroke="${palette.border}"/>`;

	return shellWrap({ width, height, defs: defsParts, style, body: bodyOut, title: opts.title, description: opts.description });
}

function shellWrap(o: {
	width: number;
	height: number;
	defs: string;
	style: string;
	body: string;
	title: string;
	description?: string;
}): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${
		o.height
	}" role="img" aria-label="${escapeXml(o.title)}" font-family="${SANS}"><title>${escapeXml(o.title)}</title>${
		o.description ? `<desc>${escapeXml(o.description)}</desc>` : ''
	}<defs>${o.defs}</defs><style>${baseStyle()}${o.style ? '\n' + o.style : ''}</style>${o.body}</svg>`;
}

export interface PillOptions {
	x: number;
	y: number;
	label: string;
	value: string;
	palette: Palette;
	color?: string;
	icon?: string;
	className?: string;
	minWidth?: number;
}

/** Small stat pill: icon + value + label. Returns the SVG and its width. */
export function statPill(opts: PillOptions): { svg: string; width: number } {
	const { x, y, label, value, palette, color = palette.accentMain, className = '' } = opts;
	const valueSize = 17;
	const labelSize = 10;
	const padX = 12;
	const iconSize = 15;
	const width = Math.max(
		opts.minWidth ?? 0,
		padX * 2 + iconSize + 7 + Math.max(value.length * valueSize * 0.6, label.length * labelSize * 0.62),
	);
	const height = 46;
	const svg = `<g class="${className}">
${rect(x, y, width, height, 12, palette.cardSoft)}
<rect x="${x + 0.5}" y="${y + 0.5}" width="${width - 1}" height="${height - 1}" rx="11.5" fill="none" stroke="${palette.border}"/>
${opts.icon ? `<g transform="translate(${x + padX} ${y + 15})" color="${color}">${opts.icon}</g>` : ''}
<text x="${x + padX + (opts.icon ? iconSize + 7 : 0)}" y="${y + 21}" font-size="${valueSize}" font-weight="700" fill="${color}">${escapeXml(
		value,
	)}</text>
<text x="${x + padX + (opts.icon ? iconSize + 7 : 0)}" y="${y + 36}" font-size="${labelSize}" font-weight="600" fill="${
		palette.muted
	}" letter-spacing="0.6">${escapeXml(label.toUpperCase())}</text>
</g>`;
	return { svg, width };
}

/** Inline SVG paths used as small icons (16x16 coordinate space). */
export const ICONS = {
	star: `<path d="M8 1.2l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="#e3b341"/>`,
	fork: `<path d="M4 1.5a2.3 2.3 0 00-1 4.4v1.3c0 .7.6 1.3 1.3 1.3h1.4v1.2a2.3 2.3 0 101.3 0V8.5h1.4c.7 0 1.3-.6 1.3-1.3V5.9a2.3 2.3 0 10-1.3 0v1.3H5.6V5.9A2.3 2.3 0 004 1.5z" fill="currentColor"/>`,
	eye: `<path d="M8 3.5C4.9 3.5 2.4 5.7 1.3 8c1.1 2.3 3.6 4.5 6.7 4.5s5.6-2.2 6.7-4.5C13.6 5.7 11.1 3.5 8 3.5zm0 7.2A2.7 2.7 0 118 5.3a2.7 2.7 0 010 5.4zm0-1.3a1.4 1.4 0 100-2.8 1.4 1.4 0 000 2.8z" fill="currentColor"/>`,
	repo: `<path d="M2 2.5A1.5 1.5 0 013.5 1h7A1.5 1.5 0 0112 2.5v11l-5-3-5 3z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>`,
	users: `<path d="M6 7.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zm-5 6c0-2 2.2-3.2 5-3.2s5 1.2 5 3.2v.5H1z" fill="currentColor"/><path d="M11.5 7.2a2 2 0 100-4 2 2 0 000 4zm-.6 1.1c1.9.2 3.1 1.2 3.1 2.7v.5h-2.2c0-1.3-.5-2.4-1.4-3.1z" fill="currentColor" opacity="0.7"/>`,
	bolt: `<path d="M9 1L3 9h4l-1 6 6-8H8z" fill="currentColor"/>`,
	cpu: `<rect x="3" y="3" width="10" height="10" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="6" y="6" width="4" height="4" rx="0.8" fill="currentColor"/><path d="M5 1v2M8 1v2M11 1v2M5 13v2M8 13v2M11 13v2M1 5h2M1 8h2M1 11h2M13 5h2M13 8h2M13 11h2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`,
	thermo: `<path d="M8 1.8a1.7 1.7 0 011.7 1.7v5.1a3 3 0 11-3.4 0V3.5A1.7 1.7 0 018 1.8z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="11" r="1.6" fill="currentColor"/>`,
	disk: `<ellipse cx="8" cy="3.6" rx="5.5" ry="2.1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.5 3.6v8.4c0 1.2 2.5 2.1 5.5 2.1s5.5-.9 5.5-2.1V3.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.5 8c0 1.2 2.5 2.1 5.5 2.1s5.5-.9 5.5-2.1" fill="none" stroke="currentColor" stroke-width="1.3"/>`,
	code: `<path d="M5.5 4L2 8l3.5 4M10.5 4L14 8l-3.5 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
	clock: `<circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`,
	box: `<path d="M8 1.5l6 3.2v6.6L8 14.5l-6-3.2V4.7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M2 4.7L8 8l6-3.3M8 8v6.5" fill="none" stroke="currentColor" stroke-width="1.3"/>`,
} as const;

/** Wraps icon markup with a color and translation. */
export function icon(path: string, color: string, size = 16): string {
	return `<g color="${color}" width="${size}" height="${size}">${path}</g>`;
}

export function sectionLabel(x: number, y: number, label: string, palette: Palette): string {
	return `<text x="${x}" y="${y}" font-size="10.5" font-weight="700" letter-spacing="1.6" fill="${palette.muted}">${escapeXml(
		label.toUpperCase(),
	)}</text>`;
}

export function pctColor(pct: number, palette: Palette): string {
	if (pct >= 90) return palette.bad;
	if (pct >= 70) return palette.warn;
	return palette.good;
}

export function tempColor(temp: number, palette: Palette): string {
	if (temp >= 75) return palette.bad;
	if (temp >= 60) return palette.warn;
	return palette.good;
}
