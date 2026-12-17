/** Visit counter badge (compact) and card (hero counter) backed by KV. */

import { baseStyle, escapeXml, rect, SANS, MONO, type Palette } from '../lib/svg';
import { cardShell, ICONS } from './kit';

export interface VisitsBadgeOptions {
	palette: Palette;
	label: string;
	count: number;
	id: string;
}

const BADGE_HEIGHT = 42;

/**
 * A standalone shields-style badge (no card container) so it sits flush in a
 * README next to any other badge.
 */
export function renderVisitsBadge(opts: VisitsBadgeOptions): string {
	const { palette, label, count } = opts;
	const value = new Intl.NumberFormat('en-US').format(count);
	const text = label.toUpperCase();
	const chip = 30;
	const labelX = 5 + chip + 9;
	// Monospace glyphs at 11.5px advance ~6.9px plus 1.1px letter-spacing, so
	// estimate a little over 8px per character and keep a 16px gap before the
	// value; otherwise long labels collide with the divider and the number.
	const labelWidth = Math.max(40, text.length * 8.1 + 6);
	const divider = labelX + labelWidth;
	const valueX = divider + 16;
	const valueWidth = Math.max(12, value.length * 10.4 + 2);
	const width = Math.round(valueX + valueWidth + 16);

	const defs = `<linearGradient id="vgrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${
		palette.accentMain
	}" stop-opacity="0.22"/><stop offset="1" stop-color="${palette.accentSecond}" stop-opacity="0.10"/></linearGradient>`;

	const body = `
<rect x="0.5" y="0.5" width="${width - 1}" height="${BADGE_HEIGHT - 1}" rx="10" fill="${palette.card}" stroke="${palette.border}"/>
<rect x="5" y="6" width="${chip}" height="${chip}" rx="8" fill="url(#vgrad)"/>
<rect x="5" y="6" width="${chip}" height="${chip}" rx="8" fill="none" stroke="${palette.accentMain}" stroke-opacity="0.35"/>
<g transform="translate(12 13)" color="${palette.accentMain}">${ICONS.eye}</g>
<text x="${labelX}" y="27" font-size="11.5" font-weight="700" letter-spacing="1.1" fill="${
		palette.textSoft
	}" font-family="${MONO}">${escapeXml(text)}</text>
<line x1="${divider}" y1="11" x2="${divider}" y2="31" stroke="${palette.border}"/>
<text x="${valueX}" y="28" font-size="16.5" font-weight="800" fill="${palette.accentMain}" font-family="${MONO}">${escapeXml(value)}</text>
<circle cx="9" cy="9" r="2.6" fill="${palette.good}" class="a-pulse"/>`;

	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${BADGE_HEIGHT}" viewBox="0 0 ${width} ${BADGE_HEIGHT}" role="img" font-family="${SANS}" aria-label="${escapeXml(
		`${label}: ${value}`,
	)}"><title>${escapeXml(`${label}: ${value}`)}</title><defs>${defs}</defs><style>${baseStyle()}</style>${body}</svg>`;
}

export interface VisitsCardOptions {
	palette: Palette;
	label: string;
	count: number;
	id: string;
}

export function renderVisitsCard(opts: VisitsCardOptions): string {
	const { palette, label, count, id } = opts;
	const W = 420;
	const H = 168;
	const value = new Intl.NumberFormat('en-US').format(count);
	const digits = value.length;
	const size = digits > 8 ? 46 : digits > 6 ? 56 : 64;

	const body = `
<g class="a-fade a-fade-1">
${rect(24, 24, W - 48, H - 48, 14, palette.cardSoft)}
<rect x="24.5" y="24.5" width="${W - 49}" height="${H - 49}" rx="13.5" fill="none" stroke="${palette.border}"/>
<g transform="translate(42 44)" color="${palette.accentMain}">${ICONS.eye}</g>
<text x="66" y="57" font-size="12" font-weight="700" letter-spacing="1.8" fill="${palette.muted}">${escapeXml(label.toUpperCase())}</text>
<text x="42" y="${H - 46}" font-size="${size}" font-weight="800" fill="url(#accent-grad)" font-family="${MONO}" class="a-fade a-fade-2">${escapeXml(
		value,
	)}</text>
<text x="${W - 42}" y="${H - 40}" text-anchor="end" font-size="11" font-weight="600" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-3">/${escapeXml(id)}</text>
</g>
<g class="a-fade a-fade-3">
<circle cx="${W - 58}" cy="48" r="6" fill="${palette.good}" class="a-pulse"/>
<text x="${W - 72}" y="52" text-anchor="end" font-size="10" font-weight="700" letter-spacing="1" fill="${
		palette.muted
	}" font-family="${MONO}">KV LIVE</text>
</g>`;

	return cardShell({
		width: W,
		height: H,
		palette,
		title: `ghapi visits: ${value}`,
		description: `${label} counter stored in Cloudflare KV`,
		body,
		glow: 'bottom-left',
	});
}
