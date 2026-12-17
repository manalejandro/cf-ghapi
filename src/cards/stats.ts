/** GitHub statistics card. */

import { escapeXml, rect, MONO, type Palette } from '../lib/svg';
import type { GithubData } from '../lib/github';
import { cardShell, ICONS, statPill } from './kit';
import { formatNumber } from '../lib/format';

export interface StatsCardOptions {
	palette: Palette;
	data: GithubData;
}

const W = 540;
const H = 232;

export function renderStatsCard(opts: StatsCardOptions): string {
	const { palette, data } = opts;
	const { user, totals } = data;
	const avatarR = 24;
	const avatarCx = 54;
	const avatarCy = 52;

	const avatar = user.avatar
		? `<clipPath id="stats-avatar"><circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR}"/></clipPath>
<image href="${escapeXml(user.avatar)}" x="${avatarCx - avatarR}" y="${avatarCy - avatarR}" width="${
				avatarR * 2
			}" height="${avatarR * 2}" clip-path="url(#stats-avatar)" preserveAspectRatio="xMidYMid slice"/>`
		: rect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2, avatarR, palette.cardSoft);

	const pills = [
		{ label: 'Repositories', value: formatNumber(user.publicRepos), icon: ICONS.repo, color: palette.accentMain },
		{ label: 'Total stars', value: formatNumber(totals.stars), icon: ICONS.star, color: '#e3b341' },
		{ label: 'Followers', value: formatNumber(user.followers), icon: ICONS.users, color: palette.accentSecond },
		{ label: 'Following', value: formatNumber(user.following), icon: ICONS.users, color: palette.textSoft },
		{ label: 'Forks', value: formatNumber(totals.forks), icon: ICONS.fork, color: palette.good },
		{ label: 'Gists', value: formatNumber(user.publicGists), icon: ICONS.code, color: palette.warn },
	];

	const colW = 150;
	const gap = 11;
	const startX = 24;
	const rowY = [96, 152];
	const pillSvgs = pills
		.map((p, i) => {
			const col = i % 3;
			const row = Math.floor(i / 3);
			return statPill({
				x: startX + col * (colW + gap),
				y: rowY[row],
				label: p.label,
				value: p.value,
				palette,
				icon: p.icon,
				color: p.color,
				minWidth: colW,
				className: `a-fade a-fade-${Math.min(i + 1, 6)}`,
			}).svg;
		})
		.join('');

	const body = `
${avatar}
<circle cx="${avatarCx}" cy="${avatarCy}" r="${avatarR + 4}" fill="none" stroke="${
		palette.accentMain
	}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="5 7" class="a-spin"/>
<text x="92" y="47" font-size="19" font-weight="800" fill="${palette.text}" class="a-fade a-fade-1">${escapeXml(user.name)}</text>
<text x="92" y="67" font-size="12.5" font-weight="600" fill="${palette.muted}" font-family="${MONO}" class="a-fade a-fade-2">@${escapeXml(
		user.login,
	)} · ${user.ageYears}y on GitHub</text>
<line x1="24" y1="86" x2="${W - 24}" y2="86" stroke="${palette.border}"/>
${pillSvgs}
<text x="${W - 24}" y="${H - 14}" text-anchor="end" font-size="9.5" font-weight="600" letter-spacing="1" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-6">GITHUB · ${escapeXml(data.user.location || 'WORLDWIDE')}</text>`;

	return cardShell({
		width: W,
		height: H,
		palette,
		title: `GitHub stats for ${user.login}`,
		description: `${user.publicRepos} repositories, ${totals.stars} stars, ${user.followers} followers`,
		body,
		defs: '',
		glow: 'top-left',
	});
}
