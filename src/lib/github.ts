/** GitHub REST client and aggregation, cached in KV. */

import type { AppConfig } from '../config';
import { cachedJson, type CachedResult } from './cache';
import { languageColor } from './svg';

const API = 'https://api.github.com';
const USER_AGENT = 'cf-ghapi/1.0 (+https://github.com/manalejandro/cf-ghapi)';

interface RawUser {
	login: string;
	name: string | null;
	avatar_url: string;
	html_url: string;
	bio: string | null;
	company: string | null;
	blog: string | null;
	location: string | null;
	hireable: boolean | null;
	public_repos: number;
	public_gists: number;
	followers: number;
	following: number;
	created_at: string;
	updated_at: string;
}

interface RawRepo {
	id: number;
	name: string;
	full_name: string;
	description: string | null;
	html_url: string;
	homepage: string | null;
	stargazers_count: number;
	watchers_count: number;
	forks_count: number;
	open_issues_count: number;
	language: string | null;
	topics?: string[];
	size: number;
	archived: boolean;
	fork: boolean;
	license: { spdx_id: string | null; name: string } | null;
	default_branch: string;
	created_at: string;
	updated_at: string;
	pushed_at: string;
}

export interface GithubRepo {
	name: string;
	fullName: string;
	description: string;
	url: string;
	homepage: string;
	stars: number;
	forks: number;
	watchers: number;
	issues: number;
	language: string;
	languageColor: string;
	topics: string[];
	sizeKb: number;
	archived: boolean;
	fork: boolean;
	license: string | null;
	createdAt: string;
	updatedAt: string;
	pushedAt: string;
}

export interface GithubLanguage {
	name: string;
	color: string;
	bytes: number;
	percent: number;
	repos: number;
}

export interface GithubData {
	user: {
		login: string;
		name: string;
		avatar: string;
		url: string;
		bio: string;
		company: string;
		blog: string;
		location: string;
		hireable: boolean;
		publicRepos: number;
		publicGists: number;
		followers: number;
		following: number;
		createdAt: string;
		updatedAt: string;
		ageYears: number;
	};
	totals: {
		repos: number;
		stars: number;
		forks: number;
		watchers: number;
		issues: number;
		sizeKb: number;
		languages: number;
	};
	languages: GithubLanguage[];
	topRepos: GithubRepo[];
	recentRepos: GithubRepo[];
	updatedAt: number;
}

async function ghFetch<T>(url: string, token?: string): Promise<T> {
	const headers: Record<string, string> = {
		'user-agent': USER_AGENT,
		accept: 'application/vnd.github+json',
		'x-github-api-version': '2022-11-28',
	};
	if (token) headers.authorization = `Bearer ${token}`;
	const res = await fetch(url, {
		headers,
		// Let Cloudflare's edge cache absorb repeated calls and spare the rate limit.
		cf: { cacheTtl: 120, cacheEverything: true },
	});
	if (!res.ok) {
		throw new Error(`GitHub API ${res.status} ${res.statusText} for ${url}`);
	}
	return (await res.json()) as T;
}

function mapRepo(repo: RawRepo): GithubRepo {
	return {
		name: repo.name,
		fullName: repo.full_name,
		description: repo.description ?? '',
		url: repo.html_url,
		homepage: repo.homepage ?? '',
		stars: repo.stargazers_count,
		forks: repo.forks_count,
		watchers: repo.watchers_count,
		issues: repo.open_issues_count,
		language: repo.language ?? 'Other',
		languageColor: languageColor(repo.language),
		topics: repo.topics ?? [],
		sizeKb: repo.size,
		archived: repo.archived,
		fork: repo.fork,
		license: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : null,
		createdAt: repo.created_at,
		updatedAt: repo.updated_at,
		pushedAt: repo.pushed_at,
	};
}

async function fetchRaw(username: string, token?: string): Promise<{ user: RawUser; repos: RawRepo[] }> {
	const user = await ghFetch<RawUser>(`${API}/users/${encodeURIComponent(username)}`, token);

	const repos: RawRepo[] = [];
	const maxPages = 5;
	for (let page = 1; page <= maxPages; page++) {
		const batch = await ghFetch<RawRepo[]>(
			`${API}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&direction=desc&type=owner&page=${page}`,
			token,
		);
		repos.push(...batch);
		if (batch.length < 100) break;
	}
	return { user, repos };
}

export function aggregateGithub(user: RawUser, rawRepos: RawRepo[]): GithubData {
	const repos = rawRepos.map(mapRepo);
	const own = repos.filter((r) => !r.fork);
	const stars = own.reduce((a, r) => a + r.stars, 0);
	const forks = own.reduce((a, r) => a + r.forks, 0);
	const watchers = own.reduce((a, r) => a + r.watchers, 0);
	const issues = own.reduce((a, r) => a + r.issues, 0);
	const sizeKb = own.reduce((a, r) => a + r.sizeKb, 0);

	const langMap = new Map<string, { bytes: number; repos: number }>();
	for (const repo of own) {
		if (!repo.language || repo.language === 'Other') continue;
		const entry = langMap.get(repo.language) ?? { bytes: 0, repos: 0 };
		entry.bytes += Math.max(repo.sizeKb, 1);
		entry.repos += 1;
		langMap.set(repo.language, entry);
	}
	const langTotal = [...langMap.values()].reduce((a, v) => a + v.bytes, 0) || 1;
	const languages: GithubLanguage[] = [...langMap.entries()]
		.map(([name, v]) => ({
			name,
			color: languageColor(name),
			bytes: v.bytes,
			repos: v.repos,
			percent: (v.bytes / langTotal) * 100,
		}))
		.sort((a, b) => b.bytes - a.bytes);

	const topRepos = [...own].sort((a, b) => b.stars - a.stars || b.forks - a.forks).slice(0, 12);
	const recentRepos = [...own].sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt)).slice(0, 12);
	const createdAt = Date.parse(user.created_at);
	const ageYears = Number.isFinite(createdAt) ? (Date.now() - createdAt) / (365.25 * 24 * 3600 * 1000) : 0;

	return {
		user: {
			login: user.login,
			name: user.name ?? user.login,
			avatar: user.avatar_url,
			url: user.html_url,
			bio: user.bio ?? '',
			company: user.company ?? '',
			blog: user.blog ?? '',
			location: user.location ?? '',
			hireable: Boolean(user.hireable),
			publicRepos: user.public_repos,
			publicGists: user.public_gists,
			followers: user.followers,
			following: user.following,
			createdAt: user.created_at,
			updatedAt: user.updated_at,
			ageYears: Math.max(0, Math.round(ageYears * 10) / 10),
		},
		totals: {
			repos: own.length,
			stars,
			forks,
			watchers,
			issues,
			sizeKb,
			languages: languages.length,
		},
		languages,
		topRepos,
		recentRepos,
		updatedAt: Date.now(),
	};
}

export async function getGithubData(env: Env, config: AppConfig, username?: string): Promise<CachedResult<GithubData>> {
	const token = (env as { GITHUB_TOKEN?: string }).GITHUB_TOKEN;
	const target = (username ?? config.githubUsername).trim() || config.githubUsername;
	return cachedJson<GithubData>(env.GHAPI_KV, `github:${target.toLowerCase()}`, config.cacheTtl, async () => {
		const { user, repos } = await fetchRaw(target, token);
		return aggregateGithub(user, repos);
	});
}

export type { RawUser, RawRepo };
