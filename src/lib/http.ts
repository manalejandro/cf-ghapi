/** HTTP response helpers: CORS, cache-control and typed payloads. */

const CORS_HEADERS: Record<string, string> = {
	'access-control-allow-origin': '*',
	'access-control-allow-methods': 'GET, HEAD, OPTIONS',
	'access-control-allow-headers': 'content-type',
	'access-control-max-age': '86400',
};

export function withCors(headers: HeadersInit = {}): Headers {
	const h = new Headers(headers);
	for (const [key, value] of Object.entries(CORS_HEADERS)) h.set(key, value);
	return h;
}

/** Cache for `seconds` in the browser/CDN (used by SVG cards). */
export function publicCache(seconds: number, headers: HeadersInit = {}): Headers {
	return withCors({
		'cache-control': `public, max-age=${seconds}, s-maxage=${seconds}, stale-while-revalidate=${Math.min(seconds * 4, 86400)}`,
		...headers,
	});
}

/** Never cache (used by the visit counter and JSON API). */
export function noCache(headers: HeadersInit = {}): Headers {
	return withCors({ 'cache-control': 'no-store, no-cache, must-revalidate, max-age=0', ...headers });
}

export function json(data: unknown, init: { status?: number; headers?: HeadersInit; cache?: number } = {}): Response {
	const headers = init.cache ? publicCache(init.cache) : noCache();
	if (init.headers) for (const [k, v] of new Headers(init.headers)) headers.set(k, v);
	return new Response(JSON.stringify(data, null, 2), {
		status: init.status ?? 200,
		headers: withCors({ ...Object.fromEntries(headers), 'content-type': 'application/json; charset=utf-8' }),
	});
}

export function svg(body: string, cacheSeconds: number): Response {
	// GitHub re-serves these images through camo, so keep the payload small:
	// drop the indentation/newlines between elements without touching text nodes.
	const compact = body.replace(/>\s+</g, '><').trim();
	return new Response(compact, {
		headers: publicCache(cacheSeconds, {
			'content-type': 'image/svg+xml; charset=utf-8',
			'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:",
			'x-content-type-options': 'nosniff',
		}),
	});
}

export function html(body: string, cacheSeconds: number, status = 200): Response {
	return new Response(body, {
		status,
		headers: withCors({
			'content-type': 'text/html; charset=utf-8',
			'cache-control': `public, max-age=${cacheSeconds}, s-maxage=${cacheSeconds}`,
			'x-content-type-options': 'nosniff',
		}),
	});
}

export function text(body: string, contentType = 'text/plain; charset=utf-8', status = 200): Response {
	return new Response(body, {
		status,
		headers: withCors({ 'content-type': contentType }),
	});
}

export interface ApiError {
	ok: false;
	error: { code: number; message: string };
}

export function apiError(status: number, message: string): Response {
	return json({ ok: false, error: { code: status, message } } satisfies ApiError, { status });
}

export function methodNotAllowed(allowed = 'GET, HEAD, OPTIONS'): Response {
	return apiError(405, `Method not allowed. Allowed: ${allowed}`).clone();
}
