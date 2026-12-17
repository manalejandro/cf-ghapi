/**
 * cf-ghapi — animated SVG cards and a JSON API for GitHub READMEs.
 *
 * https://github.com/manalejandro/cf-ghapi
 */

import { getConfig, type AppConfig } from './config';
import { apiError, html, json, svg, text, withCors } from './lib/http';
import { getGithubData } from './lib/github';
import { getMachinesData } from './lib/machines';
import { getEnergyData } from './lib/energy';
import { normalizeVisitId, readVisits, recordVisit } from './lib/visits';
import { escapeXml, resolveTheme } from './lib/svg';
import { formatNumber, intParam } from './lib/format';
import { renderTitleCard, type TitleStat } from './cards/title';
import { renderStatsCard } from './cards/stats';
import { renderReposCard } from './cards/repos';
import { renderLanguagesCard } from './cards/languages';
import { renderMachinesCard } from './cards/machines';
import { renderEnergyCard } from './cards/energy';
import { renderVisitsBadge, renderVisitsCard } from './cards/visits';
import { cardShell, ICONS } from './cards/kit';
import { renderHome } from './pages/home';

const VISITS_CACHE = 60;

function normalizePath(pathname: string): string {
	const path = pathname.replace(/\/+$/, '');
	return path.length === 0 ? '/' : path;
}

function paletteFrom(url: URL, config: AppConfig) {
	const theme = url.searchParams.get('theme') ?? config.defaultTheme;
	const accent = url.searchParams.get('accent') ?? config.defaultAccent;
	return resolveTheme(theme, accent);
}

function userFrom(url: URL, config: AppConfig): string {
	return (url.searchParams.get('user') ?? config.githubUsername).trim() || config.githubUsername;
}

function cardCache(config: AppConfig): number {
	return intParam(String(config.cacheTtl), 300, 60, 3600);
}

function errorCard(palette: ReturnType<typeof resolveTheme>, message: string): string {
	const W = 520;
	const H = 120;
	const body = `
<g transform="translate(26 36)" color="${palette.bad}">${ICONS.bolt}</g>
<text x="50" y="42" font-size="15" font-weight="800" fill="${palette.text}" font-family="ui-sans-serif, system-ui, sans-serif">Card temporarily unavailable</text>
<text x="50" y="68" font-size="12" font-weight="500" fill="${palette.muted}" font-family="ui-monospace, monospace">${escapeXml(message.slice(0, 90))}</text>
<text x="${W - 26}" y="${H - 20}" text-anchor="end" font-size="10" font-weight="600" fill="${
		palette.muted
	}" font-family="ui-monospace, monospace">cached data will return shortly</text>`;
	return cardShell({
		width: W,
		height: H,
		palette,
		title: 'ghapi error',
		description: message,
		body,
		grid: false,
		glow: 'top-right',
	});
}

async function route(request: Request, url: URL, path: string, env: Env, ctx: ExecutionContext, config: AppConfig): Promise<Response> {
	// ------------------------------------------------------------------ pages
	if (path === '/') {
		return html(renderHome(config), 3600);
	}

	if (path === '/health') {
		return json({ ok: true, service: config.siteName, time: new Date().toISOString() });
	}

	if (path === '/robots.txt') {
		return text(`User-agent: *\nAllow: /\nSitemap: ${config.siteUrl}/sitemap.xml\n`);
	}

	if (path === '/favicon.svg') {
		const palette = resolveTheme(config.defaultTheme, config.defaultAccent);
		const icon = cardShell({
			width: 64,
			height: 64,
			palette,
			title: config.siteName,
			body: `<path d="M18 44l14-22 14 22" fill="none" stroke="url(#accent-grad)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="19" r="5" fill="${
				palette.accentMain
			}"/>`,
			grid: false,
			glow: 'top-right',
		});
		return svg(icon, 86400);
	}

	// ------------------------------------------------------------------ visits
	if (path === '/badge/visits' || path === '/card/visits') {
		const palette = paletteFrom(url, config);
		const id = normalizeVisitId(url.searchParams.get('id') ?? url.searchParams.get('repo') ?? 'profile');
		const label = url.searchParams.get('label') ?? 'profile views';
		const increment = url.searchParams.get('inc') !== '0';
		const count = increment ? await recordVisit(env.GHAPI_KV, id, ctx) : await readVisits(env.GHAPI_KV, id);
		const body =
			path === '/badge/visits' ? renderVisitsBadge({ palette, label, count, id }) : renderVisitsCard({ palette, label, count, id });
		return svg(body, VISITS_CACHE);
	}

	// ------------------------------------------------------------------- title
	if (path === '/card/title') {
		const palette = paletteFrom(url, config);
		const user = userFrom(url, config);
		const withStats = url.searchParams.get('stats') !== '0';
		let title = url.searchParams.get('title')?.trim() ?? '';
		let subtitle = url.searchParams.get('subtitle')?.trim() ?? '';
		let avatar = url.searchParams.get('avatar');
		let stats: TitleStat[] = [];

		if (withStats) {
			try {
				const { data } = await getGithubData(env, config, user);
				title ||= data.user.name;
				subtitle ||= data.user.bio || config.siteTagline;
				avatar ||= data.user.avatar;
				const visits = await readVisits(env.GHAPI_KV, normalizeVisitId(url.searchParams.get('visitId') ?? 'profile'));
				stats = [
					{ label: 'Repositories', value: formatNumber(data.totals.repos) },
					{ label: 'Total stars', value: formatNumber(data.totals.stars) },
					{ label: 'Followers', value: formatNumber(data.user.followers) },
					{ label: 'Following', value: formatNumber(data.user.following) },
					{ label: 'Profile views', value: formatNumber(visits) },
				];
			} catch {
				stats = [];
			}
		}

		title ||= user;
		subtitle ||= config.siteTagline;
		const badge = url.searchParams.get('badge') ?? `${config.siteName} · live`;
		return svg(renderTitleCard({ palette, title, subtitle, handle: user, avatar, stats, badge }), cardCache(config));
	}

	// ------------------------------------------------------- github data cards
	if (path === '/card/stats' || path === '/card/repos' || path === '/card/languages') {
		const palette = paletteFrom(url, config);
		const user = userFrom(url, config);
		const limit = intParam(url.searchParams.get('limit'), path === '/card/repos' ? 6 : 6, 1, 10);
		const { data, stale } = await getGithubData(env, config, user);

		let body: string;
		if (path === '/card/stats') {
			body = renderStatsCard({ palette, data });
		} else if (path === '/card/repos') {
			body = renderReposCard({ palette, repos: data.topRepos, limit });
		} else {
			body = renderLanguagesCard({ palette, languages: data.languages, limit });
		}
		const response = svg(body, cardCache(config));
		response.headers.set('x-ghapi-stale', String(stale));
		return response;
	}

	// ----------------------------------------------------------- machines/energy
	if (path === '/card/machines') {
		const palette = paletteFrom(url, config);
		const { data, stale } = await getMachinesData(env, config);
		const response = svg(renderMachinesCard({ palette, data }), cardCache(config));
		response.headers.set('x-ghapi-stale', String(stale));
		return response;
	}

	if (path === '/card/energy') {
		const palette = paletteFrom(url, config);
		const { data, stale } = await getEnergyData(env, config);
		const response = svg(renderEnergyCard({ palette, data }), cardCache(config));
		response.headers.set('x-ghapi-stale', String(stale));
		return response;
	}

	// ---------------------------------------------------------------- JSON API
	if (path === '/api') {
		return json(
			{
				ok: true,
				name: config.siteName,
				description: config.siteDescription,
				githubUser: config.githubUsername,
				repo: `https://github.com/${config.githubRepo}`,
				theme: { default: config.defaultTheme, accent: config.defaultAccent },
				cacheTtlSeconds: config.cacheTtl,
				cards: [
					{ path: '/card/title', query: ['title', 'subtitle', 'user', 'avatar', 'badge', 'stats', 'theme', 'accent'] },
					{ path: '/badge/visits', query: ['label', 'id', 'inc', 'theme', 'accent'] },
					{ path: '/card/visits', query: ['label', 'id', 'inc', 'theme', 'accent'] },
					{ path: '/card/stats', query: ['user', 'theme', 'accent'] },
					{ path: '/card/repos', query: ['user', 'limit', 'theme', 'accent'] },
					{ path: '/card/languages', query: ['user', 'limit', 'theme', 'accent'] },
					{ path: '/card/machines', query: ['theme', 'accent'] },
					{ path: '/card/energy', query: ['theme', 'accent'] },
				],
				endpoints: ['/api/github', '/api/visits', '/api/machines', '/api/energy', '/health'],
			},
			{ cache: 300 },
		);
	}

	if (path === '/api/visits') {
		const id = normalizeVisitId(url.searchParams.get('id') ?? url.searchParams.get('repo') ?? 'profile');
		const increment = url.searchParams.get('inc') === '1';
		const count = increment ? await recordVisit(env.GHAPI_KV, id, ctx) : await readVisits(env.GHAPI_KV, id);
		return json({ ok: true, data: { id, count }, storage: 'cloudflare-kv' });
	}

	if (path === '/api/github') {
		const { data, cached, stale, updatedAt } = await getGithubData(env, config, userFrom(url, config));
		return json({ ok: true, data, meta: { cached, stale, updatedAt, source: 'github.com' } }, { cache: cardCache(config) });
	}

	if (path === '/api/machines') {
		const { data, cached, stale, updatedAt } = await getMachinesData(env, config);
		return json({ ok: true, data, meta: { cached, stale, updatedAt, source: config.machinesApi } }, { cache: cardCache(config) });
	}

	if (path === '/api/energy') {
		const { data, cached, stale, updatedAt } = await getEnergyData(env, config);
		return json({ ok: true, data, meta: { cached, stale, updatedAt, source: config.energyPriceApi } }, { cache: cardCache(config) });
	}

	if (path.startsWith('/api/')) {
		return apiError(404, `Unknown API endpoint: ${path}`);
	}

	return html(renderNotFound(config), 300, 404);
}

function renderNotFound(config: AppConfig): string {
	return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>404 · ${escapeXml(
		config.siteName,
	)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070b12;color:#e7eef8;font-family:ui-sans-serif,system-ui,sans-serif;text-align:center}a{color:#34d399}code{background:rgba(148,163,184,.12);padding:.15em .45em;border-radius:6px}</style></head><body><div><h1 style="font-size:3rem;margin:0">404</h1><p style="color:#7f90a6">Nothing lives at this path.</p><p><a href="/">← Back to ${escapeXml(
		config.siteName,
	)}</a> · <a href="/api">JSON API</a></p></div></body></html>`;
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const url = new URL(request.url);
		const path = normalizePath(url.pathname);
		const config = getConfig(env);

		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: withCors() });
		}

		if (request.method !== 'GET' && request.method !== 'HEAD') {
			return json({ ok: false, error: { code: 405, message: 'Method not allowed. Use GET.' } }, { status: 405 });
		}

		try {
			const response = await route(request, url, path, env, ctx, config);
			if (request.method === 'HEAD') {
				return new Response(null, { status: response.status, headers: response.headers });
			}
			return response;
		} catch (error) {
			const message = error instanceof Error ? error.message : 'Unexpected error';
			console.error(`[ghapi] ${path}: ${message}`);

			if (path.startsWith('/api') || path === '/health') {
				return apiError(502, `Upstream error: ${message}`);
			}
			// Never break a README: render a graceful SVG error card instead.
			const palette = paletteFrom(url, config);
			return svg(errorCard(palette, message), 60);
		}
	},
} satisfies ExportedHandler<Env>;
