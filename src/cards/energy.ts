/** Electricity price card (PVPC, hour by hour). */

import { escapeXml, rect, MONO, type Palette } from '../lib/svg';
import type { EnergyData, EnergyHour } from '../lib/energy';
import { cardShell, ICONS, statPill } from './kit';

export interface EnergyCardOptions {
	palette: Palette;
	data: EnergyData;
}

const W = 900;
const CHART_X = 24;
const CHART_Y = 128;
const CHART_W = W - 48;
const CHART_H = 252;
const BASE_Y = CHART_Y + 220;
const TOP_Y = CHART_Y + 42;

function categoryColor(category: string, palette: Palette): string {
	if (category === 'low') return palette.good;
	if (category === 'high') return palette.bad;
	return palette.accentMain;
}

export function renderEnergyCard(opts: EnergyCardOptions): string {
	const { palette, data } = opts;
	const { stats, hours, date, ivaRate } = data;
	const maxPrice = Math.max(0.0001, ...hours.map((h) => h.price));

	const header = `
<g transform="translate(26 34)" color="${palette.accentMain}">${ICONS.bolt}</g>
<text x="50" y="40" font-size="16" font-weight="800" fill="${palette.text}" class="a-fade a-fade-1">Electricity price</text>
<text x="192" y="40" font-size="11" font-weight="600" fill="${palette.muted}" font-family="${MONO}" class="a-fade a-fade-2">kwh.manalejandro.com · PVPC ${escapeXml(
		date,
	)}</text>
<g class="a-fade a-fade-3">
${rect(W - 130, 22, 106, 26, 13, palette.cardSoft)}
<rect x="${W - 129.5}" y="22.5" width="105" height="25" rx="12.5" fill="none" stroke="${palette.border}"/>
<text x="${W - 77}" y="39" text-anchor="middle" font-size="11" font-weight="700" fill="${
		palette.accentSecond
	}" font-family="${MONO}">IVA ${escapeXml(ivaRate)}%</text>
</g>`;

	const cur = stats.current;
	const pills = [
		{
			label: 'Current',
			value: cur ? `${cur.price.toFixed(3)}€` : '—',
			icon: ICONS.bolt,
			color: cur ? categoryColor(cur.category, palette) : palette.muted,
		},
		{
			label: `Cheapest ${stats.min.label.split('-')[0]}h`,
			value: `${stats.min.price.toFixed(3)}€`,
			icon: ICONS.clock,
			color: palette.good,
		},
		{ label: `Priciest ${stats.max.label.split('-')[0]}h`, value: `${stats.max.price.toFixed(3)}€`, icon: ICONS.clock, color: palette.bad },
		{ label: 'Daily average', value: `${stats.avg.toFixed(3)}€`, icon: ICONS.code, color: palette.accentSecond },
	]
		.map(
			(p, i) =>
				statPill({
					x: 24 + i * 216,
					y: 58,
					label: p.label,
					value: p.value,
					palette,
					icon: p.icon,
					color: p.color,
					minWidth: 204,
					className: `a-fade a-fade-${i + 1}`,
				}).svg,
		)
		.join('');

	const gridlines = [0, 0.25, 0.5, 0.75, 1]
		.map((f) => {
			const y = BASE_Y - f * (BASE_Y - TOP_Y);
			return `<line x1="${CHART_X + 12}" y1="${y.toFixed(1)}" x2="${CHART_X + CHART_W - 12}" y2="${y.toFixed(
				1,
			)}" stroke="${palette.grid}" stroke-dasharray="3 5" opacity="0.7"/>`;
		})
		.join('');

	const innerW = CHART_W - 24;
	const gap = 6;
	const barW = (innerW - gap * (hours.length - 1)) / hours.length;
	const startX = CHART_X + 12;

	const bars = hours
		.map((h, i) => {
			const x = startX + i * (barW + gap);
			const norm = (h.price - 0) / (maxPrice - 0);
			const height = 8 + norm * (BASE_Y - TOP_Y - 8);
			const y = BASE_Y - height;
			const color = categoryColor(h.category, palette);
			const label =
				i % 2 === 0 || h.isCurrent
					? `<text x="${(x + barW / 2).toFixed(1)}" y="${BASE_Y + 16}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${
							h.isCurrent ? palette.accentMain : palette.muted
						}" font-family="${MONO}">${escapeXml(h.label.split('-')[0])}</text>`
					: '';
			const currentMark = h.isCurrent
				? `<rect x="${(x - 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${(barW + 4).toFixed(1)}" height="${(height + 4).toFixed(
						1,
					)}" rx="5" fill="none" stroke="${palette.accentSecond}" stroke-width="1.5" opacity="0.9"/>
<circle cx="${(x + barW / 2).toFixed(1)}" cy="${(y - 10).toFixed(1)}" r="3" fill="${palette.accentSecond}" class="a-pulse"/>`
				: '';
			return `<g><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${height.toFixed(
				1,
			)}" rx="4" fill="${color}" opacity="${h.isCurrent ? 1 : 0.82}" class="a-grow-y" style="animation-delay:${(i * 0.025).toFixed(
				3,
			)}s"/></g>${currentMark}${label}`;
		})
		.join('');

	const chart = `
${rect(CHART_X, CHART_Y, CHART_W, CHART_H, 14, palette.cardSoft)}
<rect x="${CHART_X + 0.5}" y="${CHART_Y + 0.5}" width="${CHART_W - 1}" height="${
		CHART_H - 1
	}" rx="13.5" fill="none" stroke="${palette.border}"/>
<text x="${CHART_X + 14}" y="${CHART_Y + 24}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${
		palette.muted
	}">PRICE €/kWh · HOUR BY HOUR</text>
${gridlines}
${bars}`;

	const legend = `
<g class="a-fade a-fade-5">
<circle cx="${CHART_X + 560}" cy="${CHART_Y + 21}" r="4" fill="${palette.good}"/>
<text x="${CHART_X + 570}" y="${CHART_Y + 24.5}" font-size="9.5" font-weight="600" fill="${palette.muted}">cheap</text>
<circle cx="${CHART_X + 616}" cy="${CHART_Y + 21}" r="4" fill="${palette.accentMain}"/>
<text x="${CHART_X + 626}" y="${CHART_Y + 24.5}" font-size="9.5" font-weight="600" fill="${palette.muted}">average</text>
<circle cx="${CHART_X + 690}" cy="${CHART_Y + 21}" r="4" fill="${palette.bad}"/>
<text x="${CHART_X + 700}" y="${CHART_Y + 24.5}" font-size="9.5" font-weight="600" fill="${palette.muted}">expensive</text>
</g>`;

	const body = `${header}${pills}${chart}${legend}`;

	return cardShell({
		width: W,
		height: 416,
		palette,
		title: `Electricity price for ${date}`,
		description: `Current ${cur ? cur.price.toFixed(3) : '—'} €/kWh, average ${stats.avg.toFixed(3)} €/kWh`,
		body,
		glow: 'bottom-right',
	});
}
