/**
 * Runtime configuration. Every value can be overridden through `wrangler.jsonc`
 * vars (or a secret for the GitHub token), so the project can be forked without
 * touching the source code.
 */

export interface AppConfig {
	githubUsername: string;
	siteName: string;
	siteUrl: string;
	siteTagline: string;
	siteDescription: string;
	githubRepo: string;
	machinesApi: string;
	energyPriceApi: string;
	cacheTtl: number;
	defaultTheme: string;
	defaultAccent: string;
}

const DEFAULTS: AppConfig = {
	githubUsername: 'manalejandro',
	siteName: 'ghapi',
	siteUrl: 'https://ghapi.manalejandro.com',
	siteTagline: 'Live, animated SVG cards for your GitHub README',
	siteDescription:
		'ghapi renders animated SVG cards for GitHub READMEs from live data: title banners, a Cloudflare KV visit counter, GitHub repository stats and animations, a machines fleet dashboard and the real-time electricity price.',
	githubRepo: 'manalejandro/cf-ghapi',
	machinesApi: 'https://machines.manalejandro.com/api/machines',
	energyPriceApi: 'https://kwh.manalejandro.com/api/precio-luz',
	cacheTtl: 600,
	defaultTheme: 'dark',
	defaultAccent: 'emerald',
};

function str(value: string | undefined, fallback: string): string {
	const trimmed = (value ?? '').trim();
	return trimmed.length > 0 ? trimmed : fallback;
}

export function getConfig(env: Env): AppConfig {
	const ttl = Number.parseInt(str(env.CACHE_TTL_SECONDS, `${DEFAULTS.cacheTtl}`), 10);
	return {
		githubUsername: str(env.GITHUB_USERNAME, DEFAULTS.githubUsername),
		siteName: str(env.SITE_NAME, DEFAULTS.siteName),
		siteUrl: str(env.SITE_URL, DEFAULTS.siteUrl).replace(/\/+$/, ''),
		siteTagline: str(env.SITE_TAGLINE, DEFAULTS.siteTagline),
		siteDescription: str(env.SITE_DESCRIPTION, DEFAULTS.siteDescription),
		githubRepo: str(env.GITHUB_REPO, DEFAULTS.githubRepo),
		machinesApi: str(env.MACHINES_API, DEFAULTS.machinesApi),
		energyPriceApi: str(env.ENERGY_PRICE_API, DEFAULTS.energyPriceApi),
		cacheTtl: Number.isFinite(ttl) && ttl > 0 ? ttl : DEFAULTS.cacheTtl,
		defaultTheme: str(env.DEFAULT_THEME, DEFAULTS.defaultTheme),
		defaultAccent: str(env.DEFAULT_ACCENT, DEFAULTS.defaultAccent),
	};
}
