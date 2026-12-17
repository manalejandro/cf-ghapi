/** Animated hero/title banner card. */

import { escapeXml, rect, MONO, type Palette } from '../lib/svg';
import { cardShell, ICONS, statPill } from './kit';

export interface TitleStat {
	label: string;
	value: string;
}

export interface TitleCardOptions {
	palette: Palette;
	title: string;
	subtitle: string;
	handle: string;
	avatar?: string | null;
	stats?: TitleStat[];
	badge?: string;
}

export const TITLE_WIDTH = 900;
export const TITLE_HEIGHT = 220;

export function renderTitleCard(opts: TitleCardOptions): string {
	const { palette, title, subtitle, handle, avatar, stats = [], badge } = opts;
	const W = TITLE_WIDTH;
	const H = TITLE_HEIGHT;
	const padX = 30;
	const avatarCx = 96;
	const avatarCy = 96;
	const avatarR = 46;
	const textX = 168;

	const avatarEl = avatar
		? `<clipPath id="avatar-clip"><circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR}"/></clipPath>
<image href="${escapeXml(avatar)}" x="${avatarCx - avatarR}" y="${avatarCy - avatarR}" width="${
				avatarR * 2
			}" height="${avatarR * 2}" clip-path="url(#avatar-clip)" preserveAspectRatio="xMidYMid slice"/>`
		: `${rect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2, avatarR, palette.cardSoft)}
<text x="${avatarCx}" y="${avatarCy + 14}" font-size="40" font-weight="800" text-anchor="middle" fill="${
				palette.accentMain
			}">${escapeXml(title.slice(0, 1).toUpperCase())}</text>`;

	const pills: { svg: string; width: number }[] = [];
	let px = padX;
	const pillY = H - 64;
	const gap = 10;
	const icons = [ICONS.repo, ICONS.star, ICONS.users, ICONS.eye, ICONS.code];

	stats.slice(0, 5).forEach((stat, i) => {
		const pill = statPill({
			x: px,
			y: pillY,
			label: stat.label,
			value: stat.value,
			palette,
			icon: icons[i % icons.length],
			color: i === 1 ? '#e3b341' : palette.accentMain,
			className: `a-fade a-fade-${Math.min(i + 1, 6)}`,
		});
		pills.push(pill);
		px += pill.width + gap;
	});

	const badgeChip = badge
		? `<g class="a-fade a-fade-5">${rect(W - padX - 132, 26, 132, 30, 15, palette.cardSoft)}<rect x="${
				W - padX - 131.5
			}" y="26.5" width="131" height="29" rx="14.5" fill="none" stroke="${palette.border}"/><circle cx="${
				W - padX - 112
			}" cy="41" r="4" fill="${palette.accentMain}" class="a-pulse"/>${`<text x="${W - padX - 100}" y="45" font-size="12" font-weight="700" fill="${
				palette.textSoft
			}" font-family="${MONO}">${escapeXml(badge)}</text>`}</g>`
		: '';

	const defs = `<clipPath id="card-clip"><rect x="0" y="0" width="${W}" height="${H}" rx="18"/></clipPath>`;

	const body = `
<g clip-path="url(#card-clip)"><rect x="-200" y="-140" width="120" height="500" fill="#ffffff" opacity="0.05" transform="rotate(18 ${W / 2} ${H / 2})" class="a-shimmer"/></g>
${avatarEl}
<circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR + 8}" fill="none" stroke="${
		palette.accentMain
	}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 8" class="a-spin"/>
<circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR + 1.5}" fill="none" stroke="${
		palette.accentSecond
	}" stroke-opacity="0.7" stroke-width="2"/>
<text x="${textX}" y="66" font-size="34" font-weight="800" fill="url(#accent-grad)" class="a-fade a-fade-1">${escapeXml(title)}</text>
<text x="${textX}" y="95" font-size="15" font-weight="500" fill="${palette.textSoft}" class="a-fade a-fade-2">${escapeXml(subtitle)}</text>
<text x="${textX}" y="121" font-size="13" font-weight="600" fill="${palette.muted}" font-family="${MONO}" class="a-fade a-fade-3">@${escapeXml(
		handle,
	)}<tspan class="a-blink" fill="${palette.accentMain}">▍</tspan></text>
${badgeChip}
${pills.map((p) => p.svg).join('')}
<text x="${W - padX}" y="${H - 18}" text-anchor="end" font-size="10" font-weight="600" letter-spacing="1" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-6">GHAPI · LIVE</text>`;

	return cardShell({
		width: W,
		height: H,
		palette,
		title: `${title} — ghapi title card`,
		description: subtitle,
		body,
		defs,
		glow: 'top-right',
	});
}
