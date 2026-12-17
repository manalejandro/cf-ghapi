import { env, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

async function call(path: string, init?: RequestInit): Promise<Response> {
	const request = new IncomingRequest(`https://ghapi.manalejandro.com${path}`, init);
	const ctx = createExecutionContext();
	const response = await worker.fetch(request, env, ctx);
	await waitOnExecutionContext(ctx);
	return response;
}

const GH_USER = {
	login: 'manalejandro',
	name: 'Ale',
	avatar_url: 'https://avatars.githubusercontent.com/u/8077120?v=4',
	html_url: 'https://github.com/manalejandro',
	bio: 'Edge tinkerer',
	company: 'Ayesa',
	blog: 'https://manalejandro.dev',
	location: 'Spain',
	hireable: true,
	public_repos: 2,
	public_gists: 3,
	followers: 49,
	following: 64,
	created_at: '2014-07-05T20:20:05Z',
	updated_at: '2026-09-15T23:27:58Z',
};

const GH_REPOS = [
	{
		id: 1,
		name: 'cf-realtime',
		full_name: 'manalejandro/cf-realtime',
		description: 'Realtime experiments on the edge',
		html_url: 'https://github.com/manalejandro/cf-realtime',
		homepage: null,
		stargazers_count: 4,
		watchers_count: 4,
		forks_count: 1,
		open_issues_count: 0,
		language: 'TypeScript',
		topics: ['cloudflare', 'workers'],
		size: 512,
		archived: false,
		fork: false,
		license: { spdx_id: 'MIT', name: 'MIT License' },
		default_branch: 'main',
		created_at: '2024-01-01T00:00:00Z',
		updated_at: '2024-06-01T00:00:00Z',
		pushed_at: '2024-06-01T00:00:00Z',
	},
	{
		id: 2,
		name: 'rustkernel',
		full_name: 'manalejandro/rustkernel',
		description: 'A little kernel in Rust',
		html_url: 'https://github.com/manalejandro/rustkernel',
		homepage: null,
		stargazers_count: 3,
		watchers_count: 3,
		forks_count: 0,
		open_issues_count: 1,
		language: 'Rust',
		topics: [],
		size: 256,
		archived: false,
		fork: false,
		license: null,
		default_branch: 'main',
		created_at: '2023-01-01T00:00:00Z',
		updated_at: '2024-05-01T00:00:00Z',
		pushed_at: '2024-05-01T00:00:00Z',
	},
];

const MACHINES = {
	ok: true,
	fetchedAt: '2026-09-17T01:11:52.432Z',
	temperature: {
		summary: {
			total_machines: 2,
			successful: 2,
			failed: 0,
			aggregate_ram: { total: 8_000_000_000, used: 4_000_000_000, free: 4_000_000_000 },
			aggregate_disk: { total: 100_000_000_000, used: 50_000_000_000, free: 50_000_000_000 },
			timestamp: '2026-09-17T01:11:52.466Z',
		},
		results: [
			{
				machine: 'Pi4',
				success: true,
				temperature: 61.2,
				load: { load_1min: 0.1, load_5min: 0.1, load_15min: 0.1 },
				docker_containers: 4,
				ram: { total: 4_000_000_000, used: 2_000_000_000, free: 2_000_000_000 },
				swap: { total: 0, used: 0, free: 0 },
				disk: { total: 60_000_000_000, used: 30_000_000_000, free: 30_000_000_000 },
				uptime_seconds: 100_000,
			},
			{
				machine: 'NUC',
				success: true,
				temperature: 48.1,
				load: { load_1min: 0.4, load_5min: 0.3, load_15min: 0.2 },
				docker_containers: 6,
				ram: { total: 4_000_000_000, used: 2_000_000_000, free: 2_000_000_000 },
				swap: { total: 0, used: 0, free: 0 },
				disk: { total: 40_000_000_000, used: 20_000_000_000, free: 20_000_000_000 },
				uptime_seconds: 200_000,
			},
		],
	},
	ups: {
		success: true,
		data: {
			ups: 'nutdev1',
			timestamp: '2026-09-17T01:11:57.368Z',
			status: { raw: 'OL', labels: ['Online'], online: true, onBattery: false, lowBattery: false },
			battery: { chargePercent: 100, runtimeSeconds: 7200, type: 'PbAC' },
			input: { voltageV: 236.9, frequencyHz: 50 },
			output: { voltageV: 236.9 },
			loadPercent: 21,
			driver: { name: 'usbhid-ups', version: '2.8.1' },
		},
	},
	errors: {},
};

const PRICES = {
	ivaRate: '10',
	priceDataToday: Array.from({ length: 24 }, (_, i) => ({
		hora: `${String(i).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
		precio: 0.1 + (i % 8) * 0.02,
		id: i + 1,
		dia: '17/09/2026',
		category: i % 3 === 0 ? 'low' : i % 3 === 1 ? 'average' : 'high',
		categoryClass: '',
	})),
	priceDataTomorrow: [],
};

function stubUpstreams(): void {
	vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

		const jsonResponse = (data: unknown) =>
			new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });

		if (url.startsWith('https://api.github.com/users/') && url.includes('/repos')) {
			return jsonResponse(GH_REPOS);
		}
		if (url.startsWith('https://api.github.com/users/')) {
			return jsonResponse(GH_USER);
		}
		if (url.includes('/api/machines')) {
			return jsonResponse(MACHINES);
		}
		if (url.includes('/api/precio-luz')) {
			return jsonResponse(PRICES);
		}
		return new Response('not found', { status: 404 });
	});
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('pages and health', () => {
	it('serves the landing page', async () => {
		const res = await call('/');
		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toContain('text/html');
		const body = await res.text();
		expect(body).toContain('Animated cards for your');
		expect(body).toContain('/card/title');
		expect(body).toContain('navigator.clipboard');
	});

	it('exposes a health probe', async () => {
		const res = await call('/health');
		expect(res.status).toBe(200);
		const body = (await res.json()) as { ok: boolean };
		expect(body.ok).toBe(true);
	});

	it('returns 404 for unknown API paths', async () => {
		const res = await call('/api/nope');
		expect(res.status).toBe(404);
		const body = (await res.json()) as { ok: boolean };
		expect(body.ok).toBe(false);
	});

	it('describes itself on /api', async () => {
		const res = await call('/api');
		const body = (await res.json()) as { ok: boolean; cards: unknown[] };
		expect(body.ok).toBe(true);
		expect(body.cards.length).toBeGreaterThan(3);
	});
});

describe('visit counter', () => {
	it('increments and persists into KV', async () => {
		const badge = await call('/badge/visits?id=test-views&label=Test');
		expect((await badge.text()).length).toBeGreaterThan(0);

		const res = await call('/api/visits?id=test-views');
		const body = (await res.json()) as { data: { count: number }; storage: string };
		expect(body.storage).toBe('cloudflare-kv');
		expect(body.data.count).toBeGreaterThanOrEqual(1);

		await call('/api/visits?id=test-views&inc=1');
		const readOnly = await call('/api/visits?id=test-views&inc=0');
		const readBody = (await readOnly.json()) as { data: { count: number } };
		expect(readBody.data.count).toBeGreaterThanOrEqual(2);
	});

	it('renders an svg badge', async () => {
		const res = await call('/badge/visits?inc=0');
		expect(res.headers.get('content-type')).toContain('image/svg+xml');
		const body = await res.text();
		expect(body.startsWith('<svg')).toBe(true);
	});
});

describe('svg cards', () => {
	it('renders the title banner with GitHub stats', async () => {
		stubUpstreams();
		const res = await call('/card/title?title=Hello&subtitle=World');
		expect(res.headers.get('content-type')).toContain('image/svg+xml');
		const body = await res.text();
		expect(body).toContain('Hello');
		expect(body).toContain('World');
		expect(body).toContain('@manalejandro');
	});

	it('renders the github stats card', async () => {
		stubUpstreams();
		const res = await call('/card/stats?user=manalejandro&theme=light&accent=sky');
		const body = await res.text();
		expect(body).toContain('REPOSITORIES');
		expect(body).toContain('#d7e0ea');
	});

	it('renders the repositories card', async () => {
		stubUpstreams();
		const body = await (await call('/card/repos?user=manalejandro&limit=2')).text();
		expect(body).toContain('cf-realtime');
		expect(body).toContain('rustkernel');
	});

	it('renders the languages card', async () => {
		stubUpstreams();
		const body = await (await call('/card/languages?user=manalejandro')).text();
		expect(body).toContain('TypeScript');
		expect(body).toContain('Rust');
	});

	it('coalesces concurrent cache misses into a single upstream fetch', async () => {
		let githubCalls = 0;
		vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			const jsonResponse = (data: unknown) =>
				new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
			if (url.startsWith('https://api.github.com/')) {
				githubCalls += 1;
				return jsonResponse(url.includes('/repos') ? GH_REPOS : GH_USER);
			}
			return new Response('not found', { status: 404 });
		});

		// A unique user guarantees an empty KV cache for this key.
		const user = `coalesce-${Math.random().toString(36).slice(2)}`;
		const [stats, languages] = await Promise.all([call(`/card/stats?user=${user}`), call(`/card/languages?user=${user}`)]);
		expect(stats.status).toBe(200);
		expect(languages.status).toBe(200);
		// One /users call plus one /repos page, shared by both cards.
		expect(githubCalls).toBe(2);
	});

	it('renders the machines card', async () => {
		stubUpstreams();
		const body = await (await call('/card/machines')).text();
		expect(body).toContain('Machines fleet');
		expect(body).toContain('Pi4');
		expect(body).toContain('NUC');
	});

	it('renders the energy card', async () => {
		stubUpstreams();
		const body = await (await call('/card/energy')).text();
		expect(body).toContain('Electricity price');
		expect(body).toContain('PRICE');
		expect(body).not.toContain('Consumption');
	});
});

describe('json api', () => {
	it('returns normalized machines data', async () => {
		stubUpstreams();
		const res = await call('/api/machines');
		const body = (await res.json()) as { ok: boolean; data: { summary: { online: number }; machines: unknown[] } };
		expect(body.ok).toBe(true);
		expect(body.data.summary.online).toBe(2);
		expect(body.data.machines.length).toBe(2);
	});

	it('returns normalized energy data', async () => {
		stubUpstreams();
		const res = await call('/api/energy');
		const body = (await res.json()) as { ok: boolean; data: { hours: unknown[] } };
		expect(body.ok).toBe(true);
		expect(body.data.hours.length).toBe(24);
	});

	it('returns github data', async () => {
		stubUpstreams();
		const res = await call('/api/github?user=manalejandro');
		const body = (await res.json()) as { ok: boolean; data: { user: { login: string }; totals: { stars: number } } };
		expect(body.data.user.login).toBe('manalejandro');
		expect(body.data.totals.stars).toBe(7);
	});
});
