import { readFileSync, writeFileSync } from 'node:fs';
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// The repository keeps the KV namespace ids empty (see wrangler.jsonc).
// The local test pool only needs a syntactically valid id for the simulated
// binding, so generate a throwaway config instead of committing account ids.
const TEST_KV_ID = '00000000000000000000000000000000';
const wrangler = readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8');
const testConfig = wrangler
	.replace(/"id":\s*"[^"]*"/, `"id": "${TEST_KV_ID}"`)
	.replace(/"preview_id":\s*"[^"]*"/, `"preview_id": "${TEST_KV_ID}"`);
writeFileSync(new URL('./wrangler.test.jsonc', import.meta.url), testConfig);

export default defineConfig({
	plugins: [
		cloudflareTest({
			wrangler: { configPath: './wrangler.test.jsonc' },
		}),
	],
});
