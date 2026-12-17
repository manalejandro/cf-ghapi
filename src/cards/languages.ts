/** Language distribution donut card. */

import { escapeXml, donut, MONO, type Palette } from '../lib/svg';
import type { GithubLanguage } from '../lib/github';
import { cardShell, ICONS } from './kit';

export interface LanguagesCardOptions {
	palette: Palette;
	languages: GithubLanguage[];
	limit?: number;
}

const W = 540;
const H = 252;

export function renderLanguagesCard(opts: LanguagesCardOptions): string {
	const { palette, languages, limit = 6 } = opts;
	const top = languages.slice(0, Math.max(1, limit));
	const otherValue = languages.slice(limit).reduce((a, l) => a + l.percent, 0);
	const segments = top.map((l) => ({ value: l.percent, color: l.color }));
	if (otherValue > 0.5) segments.push({ value: otherValue, color: palette.muted });

	const cx = 140;
	const cy = 142;
	const r = 66;
	const stroke = 22;
	const lead = top[0];

	const legend = top
		.map((lang, i) => {
			const y = 92 + i * 26;
			return `<g class="a-fade a-fade-${Math.min(i + 1, 6)}">
<circle cx="268" cy="${y - 4}" r="5" fill="${lang.color}"/>
<text x="282" y="${y}" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(lang.name)}</text>
<text x="${W - 28}" y="${y}" text-anchor="end" font-size="13" font-weight="700" fill="${
				palette.textSoft
			}" font-family="${MONO}">${lang.percent.toFixed(1)}%</text>
<text x="${W - 82}" y="${y}" text-anchor="end" font-size="10.5" font-weight="600" fill="${palette.muted}">${lang.repos} repos</text>
</g>`;
		})
		.join('');

	const body = `
<g transform="translate(26 34)" color="${palette.accentSecond}">${ICONS.code}</g>
<text x="50" y="40" font-size="15" font-weight="800" fill="${palette.text}" class="a-fade a-fade-1">Languages</text>
<text x="${W - 26}" y="40" text-anchor="end" font-size="11" font-weight="600" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-2">${languages.length} DETECTED</text>
${donut(cx, cy, r, stroke, segments, { palette, delay: 0.15 })}
<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="800" fill="${
		palette.text
	}" font-family="${MONO}" class="a-fade a-fade-3">${lead ? lead.percent.toFixed(0) + '%' : '—'}</text>
<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" font-weight="700" fill="${
		palette.muted
	}">${escapeXml(lead ? lead.name.toUpperCase() : '')}</text>
${legend}`;

	return cardShell({
		width: W,
		height: H,
		palette,
		title: 'Language distribution',
		description: top.map((l) => `${l.name} ${l.percent.toFixed(0)}%`).join(', '),
		body,
		glow: 'bottom-left',
	});
}
