/** Animated "top repositories" card. */

import { escapeXml, rect, MONO, type Palette } from '../lib/svg';
import type { GithubRepo } from '../lib/github';
import { cardShell, ICONS } from './kit';
import { formatNumber, truncate } from '../lib/format';

export interface ReposCardOptions {
	palette: Palette;
	repos: GithubRepo[];
	limit?: number;
	title?: string;
	subtitle?: string;
}

const W = 540;

export function renderReposCard(opts: ReposCardOptions): string {
	const { palette, repos, limit = 6, title = 'Top repositories' } = opts;
	const list = repos.slice(0, Math.max(1, Math.min(limit, 10)));
	const rowH = 42;
	const gap = 4;
	const top = 62;
	const H = top + list.length * rowH + (list.length - 1) * gap + 20;
	const maxStars = Math.max(1, ...list.map((r) => r.stars));

	const rows = list
		.map((repo, i) => {
			const y = top + i * (rowH + gap);
			const starLabel = formatNumber(repo.stars);
			const barPct = (repo.stars / maxStars) * 100;
			const desc = truncate(repo.description || repo.topics.slice(0, 3).join(' · ') || repo.name, 46);
			return `<g class="a-fade a-fade-${Math.min(i + 1, 6)}">
${rect(24, y, W - 48, rowH, 10, palette.cardSoft)}
<rect x="24.5" y="${y + 0.5}" width="${W - 49}" height="${rowH - 1}" rx="9.5" fill="none" stroke="${palette.border}"/>
<text x="38" y="${y + 26}" font-size="12" font-weight="700" fill="${palette.muted}" font-family="${MONO}">${String(i + 1).padStart(
				2,
				'0',
			)}</text>
<text x="60" y="${y + 18}" font-size="13.5" font-weight="700" fill="${
				palette.text
			}" font-family="${MONO}">${escapeXml(truncate(repo.name, 26))}</text>
<circle cx="66" cy="${y + 31}" r="4" fill="${repo.languageColor}"/>
<text x="76" y="${y + 34.5}" font-size="10.5" font-weight="600" fill="${palette.muted}">${escapeXml(repo.language)}</text>
<text x="${W - 38}" y="${y + 20}" text-anchor="end" font-size="12.5" font-weight="800" fill="${
				palette.textSoft
			}" font-family="${MONO}">${escapeXml(starLabel)} ★</text>
<text x="${W - 38}" y="${y + 34}" text-anchor="end" font-size="9.5" font-weight="600" fill="${palette.muted}">${escapeXml(desc)}</text>
<rect x="60" y="${y + 37}" width="${W - 98}" height="3" rx="1.5" fill="${palette.grid}"/>
<rect x="60" y="${y + 37}" width="${(((W - 98) * barPct) / 100).toFixed(2)}" height="3" rx="1.5" fill="url(#accent-grad)" class="a-grow-x" style="animation-delay:${
				i * 0.08
			}s"/>
</g>`;
		})
		.join('');

	const body = `
<g transform="translate(26 34)" color="${palette.accentMain}">${ICONS.star}</g>
<text x="50" y="40" font-size="15" font-weight="800" fill="${palette.text}" class="a-fade a-fade-1">${escapeXml(title)}</text>
<text x="${W - 26}" y="40" text-anchor="end" font-size="11" font-weight="600" fill="${
		palette.muted
	}" font-family="${MONO}" class="a-fade a-fade-2">BY STARS</text>
${rows}`;

	return cardShell({
		width: W,
		height: H,
		palette,
		title: `Top repositories for ${repos[0]?.fullName?.split('/')[0] ?? 'GitHub'}`,
		description: `${list.length} most starred repositories`,
		body,
		glow: 'bottom-right',
	});
}
