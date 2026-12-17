/**
 * Visit counter backed by Cloudflare KV.
 *
 * KV has no atomic increment, so increments are accumulated in memory per
 * isolate and flushed to KV at most once per `FLUSH_INTERVAL_MS` (5 minutes),
 * or as soon as `FLUSH_THRESHOLD` views pile up. Reads return the persisted
 * value plus the not-yet-flushed delta, so the badge always reflects the
 * current request without writing on every hit. The long interval keeps the
 * counter well inside the KV write quota even on a busy profile.
 */

const FLUSH_INTERVAL_MS = 300_000;
const FLUSH_THRESHOLD = 25;

const pending = new Map<string, number>();
const lastFlush = new Map<string, number>();

function keyFor(id: string): string {
	return `visits:${id}`;
}

export function normalizeVisitId(value: string | null | undefined): string {
	const id = (value ?? 'profile')
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9._/-]+/g, '-')
		.replace(/^[-/]+|[-/]+$/g, '');
	return id.length > 0 && id.length <= 100 ? id : 'profile';
}

async function persistedCount(kv: KVNamespace, id: string): Promise<number> {
	const raw = await kv.get(keyFor(id));
	const n = Number.parseInt(raw ?? '0', 10);
	return Number.isFinite(n) && n > 0 ? n : 0;
}

async function flush(kv: KVNamespace, id: string): Promise<void> {
	const delta = pending.get(id) ?? 0;
	if (delta <= 0) return;
	pending.set(id, 0);
	lastFlush.set(id, Date.now());
	try {
		const current = await persistedCount(kv, id);
		await kv.put(keyFor(id), String(current + delta));
	} catch {
		// Re-queue the delta when the write fails so it is not lost.
		pending.set(id, (pending.get(id) ?? 0) + delta);
	}
}

/** Reads the counter without incrementing it (base + buffered delta). */
export async function readVisits(kv: KVNamespace, id: string): Promise<number> {
	const base = await persistedCount(kv, id);
	return base + (pending.get(id) ?? 0);
}

/** Records a visit, returns the up-to-date count and schedules a throttled flush. */
export async function recordVisit(kv: KVNamespace, id: string, ctx: ExecutionContext): Promise<number> {
	pending.set(id, (pending.get(id) ?? 0) + 1);
	const total = await readVisits(kv, id);

	const delta = pending.get(id) ?? 0;
	const since = Date.now() - (lastFlush.get(id) ?? 0);
	if (delta >= FLUSH_THRESHOLD || since >= FLUSH_INTERVAL_MS) {
		ctx.waitUntil(flush(kv, id));
	}
	return total;
}

/** Persists every buffered counter for this isolate (used by the admin route). */
export async function flushAll(kv: KVNamespace): Promise<number> {
	const ids = [...pending.keys()];
	await Promise.all(ids.map((id) => flush(kv, id)));
	return ids.length;
}
