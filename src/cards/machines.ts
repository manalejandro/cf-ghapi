/** Machines fleet dashboard card (Pi/NUC fleet + UPS). */

import { escapeXml, gauge, rect, MONO, type Palette } from '../lib/svg';
import type { MachinesData } from '../lib/machines';
import { cardShell, ICONS, pctColor, statPill, tempColor } from './kit';
import { formatBytes, formatNumber, formatUptime } from '../lib/format';

export interface MachinesCardOptions {
	palette: Palette;
	data: MachinesData;
}

const W = 900;

export function renderMachinesCard(opts: MachinesCardOptions): string {
	const { palette, data } = opts;
	const { summary, machines, ups } = data;

	const leftX = 24;
	const leftY = 128;
	const leftW = 268;
	const leftH = 282;
	const rightX = leftX + leftW + 16;
	const rightY = leftY;
	const rightW = W - rightX - 24;
	const rightH = leftH;

	const header = `
<g transform="translate(26 34)" color="${palette.accentMain}">${ICONS.cpu}</g>
<text x="50" y="40" font-size="16" font-weight="800" fill="${palette.text}" class="a-fade a-fade-1">Machines fleet</text>
<text x="176" y="40" font-size="11" font-weight="600" fill="${palette.muted}" font-family="${MONO}" class="a-fade a-fade-2">machines.manalejandro.com</text>
<text x="${W - 24}" y="40" text-anchor="end" font-size="11" font-weight="600" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-3">UPDATED ${new Date(data.fetchedAt).toISOString().slice(11, 19)} UTC</text>`;

	const pills = [
		{ label: 'Fleet online', value: `${summary.online}/${summary.total}`, icon: ICONS.bolt, color: palette.good },
		{
			label: 'Avg temp',
			value: `${summary.temperatureAvg.toFixed(1)}°C`,
			icon: ICONS.thermo,
			color: tempColor(summary.temperatureAvg, palette),
		},
		{ label: 'Containers', value: formatNumber(summary.containers), icon: ICONS.box, color: palette.accentSecond },
		{ label: 'RAM used', value: `${summary.ramPercent.toFixed(0)}%`, icon: ICONS.disk, color: pctColor(summary.ramPercent, palette) },
		{ label: 'Disk used', value: `${summary.diskPercent.toFixed(0)}%`, icon: ICONS.disk, color: pctColor(summary.diskPercent, palette) },
	]
		.map(
			(p, i) =>
				statPill({
					x: 24 + i * 172,
					y: 58,
					label: p.label,
					value: p.value,
					palette,
					icon: p.icon,
					color: p.color,
					minWidth: 162,
					className: `a-fade a-fade-${i + 1}`,
				}).svg,
		)
		.join('');

	const upsBody = ups
		? (() => {
				const battery = ups.batteryPercent;
				return `
${rect(leftX, leftY, leftW, leftH, 14, palette.cardSoft)}
<rect x="${leftX + 0.5}" y="${leftY + 0.5}" width="${leftW - 1}" height="${leftH - 1}" rx="13.5" fill="none" stroke="${palette.border}"/>
<text x="${leftX + 18}" y="${leftY + 28}" font-size="11" font-weight="700" letter-spacing="1.4" fill="${
					palette.muted
				}">UNINTERRUPTIBLE PSU</text>
<text x="${leftX + 18}" y="${leftY + 47}" font-size="13" font-weight="700" fill="${
					palette.text
				}" font-family="${MONO}">${escapeXml(ups.name)}</text>
<g class="a-fade a-fade-2">
${rect(leftX + leftW - 82, leftY + 22, 64, 24, 12, palette.card)}
<circle cx="${leftX + leftW - 68}" cy="${leftY + 34}" r="4.5" fill="${ups.online ? palette.good : palette.bad}" class="a-pulse"/>
<text x="${leftX + leftW - 58}" y="${leftY + 38.5}" font-size="10.5" font-weight="700" fill="${
					ups.online ? palette.good : palette.bad
				}" font-family="${MONO}">${escapeXml(ups.status.slice(0, 6).toUpperCase())}</text>
</g>
${gauge(leftX + leftW / 2, leftY + 128, 52, 15, battery, palette, {
	color: battery > 50 ? palette.good : battery > 20 ? palette.warn : palette.bad,
	delay: 0.2,
})}
<text x="${leftX + leftW / 2}" y="${leftY + 122}" text-anchor="middle" font-size="30" font-weight="800" fill="${
					palette.text
				}" font-family="${MONO}" class="a-fade a-fade-3">${battery.toFixed(0)}%</text>
<text x="${leftX + leftW / 2}" y="${leftY + 142}" text-anchor="middle" font-size="10" font-weight="700" letter-spacing="1" fill="${
					palette.muted
				}">BATTERY</text>
<line x1="${leftX + 18}" y1="${leftY + 194}" x2="${leftX + leftW - 18}" y2="${leftY + 194}" stroke="${palette.border}"/>
<text x="${leftX + 18}" y="${leftY + 206}" font-size="11" font-weight="600" fill="${palette.muted}">Runtime</text>
<text x="${leftX + leftW - 18}" y="${leftY + 206}" text-anchor="end" font-size="12.5" font-weight="700" fill="${
					palette.textSoft
				}" font-family="${MONO}">${formatUptime(ups.runtimeSeconds)}</text>
<text x="${leftX + 18}" y="${leftY + 228}" font-size="11" font-weight="600" fill="${palette.muted}">Load</text>
<text x="${leftX + leftW - 18}" y="${leftY + 228}" text-anchor="end" font-size="12.5" font-weight="700" fill="${
					palette.textSoft
				}" font-family="${MONO}">${ups.loadPercent}%</text>
<text x="${leftX + 18}" y="${leftY + 250}" font-size="11" font-weight="600" fill="${palette.muted}">Input</text>
<text x="${leftX + leftW - 18}" y="${leftY + 250}" text-anchor="end" font-size="12.5" font-weight="700" fill="${
					palette.textSoft
				}" font-family="${MONO}">${ups.inputVoltage.toFixed(1)} V · ${ups.frequency.toFixed(0)} Hz</text>
<text x="${leftX + 18}" y="${leftY + 272}" font-size="11" font-weight="600" fill="${palette.muted}">Driver</text>
<text x="${leftX + leftW - 18}" y="${leftY + 272}" text-anchor="end" font-size="11" font-weight="700" fill="${
					palette.textSoft
				}" font-family="${MONO}">${escapeXml((ups.driver || '—').slice(0, 16))}</text>`;
			})()
		: `${rect(leftX, leftY, leftW, leftH, 14, palette.cardSoft)}<text x="${
				leftX + leftW / 2
			}" y="${leftY + leftH / 2}" text-anchor="middle" font-size="12" fill="${palette.muted}" font-family="${MONO}">UPS offline</text>`;

	const colName = rightX + 16;
	const colTemp = rightX + 150;
	const colRam = rightX + 196;
	const colDisk = rightX + 356;
	const barW = 118;
	const rowTop = rightY + 58;
	const rowStep = 28;
	const stripes = machines
		.slice(0, 8)
		.map((_, i) => (i % 2 === 0 ? rect(rightX + 8, rowTop + i * rowStep - 20, rightW - 16, 26, 8, palette.card) : ''))
		.join('');
	const rows = machines
		.slice(0, 8)
		.map((m, i) => {
			const y = rowTop + i * rowStep;
			const tempTxt = m.temperature === null ? '—' : `${m.temperature.toFixed(0)}°`;
			const tColor = m.temperature === null ? palette.muted : tempColor(m.temperature, palette);
			return `<g class="a-fade a-fade-${Math.min(i + 1, 6)}">
<circle cx="${colName - 2}" cy="${y - 6}" r="3.5" fill="${m.online ? palette.good : palette.bad}" class="${m.online ? 'a-pulse' : ''}"/>
<text x="${colName + 8}" y="${y - 2}" font-size="12" font-weight="700" fill="${
				palette.text
			}" font-family="${MONO}">${escapeXml(m.name.slice(0, 12))}</text>
<text x="${colName + 8}" y="${y + 11}" font-size="9.5" font-weight="600" fill="${
				palette.muted
			}">${formatUptime(m.uptimeSeconds)} · ${m.containers} ct</text>
<text x="${colTemp}" y="${y + 2}" font-size="13" font-weight="800" fill="${tColor}" font-family="${MONO}">${tempTxt}</text>
<rect x="${colRam}" y="${y - 9}" width="${barW}" height="6" rx="3" fill="${palette.grid}"/>
<rect x="${colRam}" y="${y - 9}" width="${((barW * m.ramPercent) / 100).toFixed(1)}" height="6" rx="3" fill="${pctColor(
				m.ramPercent,
				palette,
			)}" class="a-grow-x" style="animation-delay:${i * 0.05}s"/>
<text x="${colRam + barW + 8}" y="${y - 3}" font-size="9.5" font-weight="700" fill="${
				palette.muted
			}" font-family="${MONO}">${m.ramPercent.toFixed(0)}%</text>
<text x="${colRam}" y="${y + 9}" font-size="8.5" font-weight="600" fill="${
				palette.muted
			}">${formatBytes(m.ramUsed)} / ${formatBytes(m.ramTotal)}</text>
<rect x="${colDisk}" y="${y - 9}" width="${barW}" height="6" rx="3" fill="${palette.grid}"/>
<rect x="${colDisk}" y="${y - 9}" width="${((barW * m.diskPercent) / 100).toFixed(1)}" height="6" rx="3" fill="${pctColor(
				m.diskPercent,
				palette,
			)}" class="a-grow-x" style="animation-delay:${i * 0.05}s"/>
<text x="${colDisk + barW + 8}" y="${y - 3}" font-size="9.5" font-weight="700" fill="${
				palette.muted
			}" font-family="${MONO}">${m.diskPercent.toFixed(0)}%</text>
<text x="${colDisk}" y="${y + 9}" font-size="8.5" font-weight="600" fill="${
				palette.muted
			}">${formatBytes(m.diskUsed)} / ${formatBytes(m.diskTotal)}</text>
</g>`;
		})
		.join('');

	const rightBody = `
${rect(rightX, rightY, rightW, rightH, 14, palette.cardSoft)}
<rect x="${rightX + 0.5}" y="${rightY + 0.5}" width="${rightW - 1}" height="${
		rightH - 1
	}" rx="13.5" fill="none" stroke="${palette.border}"/>
<text x="${colName}" y="${rightY + 28}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${palette.muted}">MACHINE</text>
<text x="${colTemp}" y="${rightY + 28}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${palette.muted}">TEMP</text>
<text x="${colRam}" y="${rightY + 28}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${palette.muted}">MEMORY</text>
<text x="${colDisk}" y="${rightY + 28}" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${palette.muted}">DISK</text>
<line x1="${rightX + 8}" y1="${rightY + 36}" x2="${rightX + rightW - 8}" y2="${rightY + 36}" stroke="${palette.border}"/>
${stripes}
${rows}`;

	const body = `${header}${pills}${upsBody}${rightBody}`;

	return cardShell({
		width: W,
		height: 434,
		palette,
		title: `Machines fleet: ${summary.online}/${summary.total} online`,
		description: `Avg ${summary.temperatureAvg.toFixed(1)}°C, ${summary.containers} containers, UPS ${ups?.batteryPercent ?? 0}%`,
		body,
		glow: 'top-right',
	});
}
