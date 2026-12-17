/**
 * Read-through cache on top of Cloudflare KV.
 *
 * Values are stored with a logical TTL inside the payload so a single key can be
 * reused for both fresh and stale reads. On upstream failure the last known good
 * value is served instead of erroring, which keeps READMEs rendering.
 *
 * Concurrent misses for the same key are coalesced in memory: a profile README
 * renders several cards at once (title, stats, repos, languages), and without
 * this guard every one of them would hit the upstream and rewrite the KV entry
 * at the same time, multiplying GitHub API calls and KV writes.
 */

interface CacheEnvelope<T> {
	at: number;
	ttl: number;
	data: T;
}

export interface CachedResult<T> {
	data: T;
	cached: boolean;
	stale: boolean;
	updatedAt: number;
}

const inflight = new Map<string, Promise<CachedResult<unknown>>>();

async function loadAndStore<T>(
	kv: KVNamespace,
	key: string,
	ttlSeconds: number,
	loader: () => Promise<T>,
	envelope: CacheEnvelope<T> | null,
): Promise<CachedResult<T>> {
	const now = Date.now();
	try {
		const data = await loader();
		const payload: CacheEnvelope<T> = { at: now, ttl: ttlSeconds, data };
		// Keep the entry around well beyond its logical TTL so it can be served
		// as a stale fallback when the upstream is unavailable.
		const expirationTtl = Math.max(ttlSeconds * 8, 24 * 60 * 60);
		await kv.put(key, JSON.stringify(payload), { expirationTtl });
		return { data, cached: false, stale: false, updatedAt: now };
	} catch (error) {
		if (envelope) {
			return { data: envelope.data, cached: true, stale: true, updatedAt: envelope.at };
		}
		throw error;
	}
}

export async function cachedJson<T>(kv: KVNamespace, key: string, ttlSeconds: number, loader: () => Promise<T>): Promise<CachedResult<T>> {
	let envelope: CacheEnvelope<T> | null = null;
	try {
		envelope = await kv.get<CacheEnvelope<T>>(key, 'json');
	} catch {
		envelope = null;
	}

	const now = Date.now();
	if (envelope && now - envelope.at < envelope.ttl * 1000) {
		return { data: envelope.data, cached: true, stale: false, updatedAt: envelope.at };
	}

	const running = inflight.get(key);
	if (running) {
		return running as Promise<CachedResult<T>>;
	}

	const task = loadAndStore(kv, key, ttlSeconds, loader, envelope).finally(() => {
		inflight.delete(key);
	});
	inflight.set(key, task);
	return task;
}
