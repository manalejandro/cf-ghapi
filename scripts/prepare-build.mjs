#!/usr/bin/env node
/**
 * Generates `wrangler.build.jsonc` with a throwaway KV id so
 * `wrangler deploy --dry-run` can bundle the Worker in CI without Cloudflare
 * credentials or account-specific namespace ids.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'wrangler.jsonc'), 'utf8');
const dummyId = '00000000000000000000000000000000';
const config = source.replace(/"id":\s*"[^"]*"/, `"id": "${dummyId}"`).replace(/"preview_id":\s*"[^"]*"/, `"preview_id": "${dummyId}"`);
writeFileSync(join(root, 'wrangler.build.jsonc'), config);
