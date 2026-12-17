#!/usr/bin/env node
/**
 * Generates `wrangler.deploy.jsonc` for `wrangler dev`, `wrangler deploy` and
 * `wrangler types`.
 *
 * The repository deliberately keeps the `GHAPI_KV` namespace ids empty: they
 * are account-specific and should not be committed. This script looks the
 * namespace up by title in the authenticated Cloudflare account and writes a
 * temporary (gitignored) config with the real ids.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'wrangler.jsonc'), 'utf8');
const needsProductionId = /"id":\s*""/.test(source);
const needsPreviewId = /"preview_id":\s*""/.test(source);

if (!needsProductionId && !needsPreviewId) {
	writeFileSync(join(root, 'wrangler.deploy.jsonc'), source);
	process.exit(0);
}

// `wrangler kv namespace list` validates the config before running, so give it
// a throwaway, syntactically valid id first; the real one does not exist yet.
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const dummyId = '00000000000000000000000000000000';
const listConfigPath = join(root, 'wrangler.list.jsonc');
const listConfig = source.replace(/"id":\s*"[^"]*"/, `"id": "${dummyId}"`).replace(/"preview_id":\s*"[^"]*"/, `"preview_id": "${dummyId}"`);
writeFileSync(listConfigPath, listConfig);

let output;
try {
	output = execFileSync(npx, ['wrangler', 'kv', 'namespace', 'list', '--config', listConfigPath], {
		cwd: root,
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'inherit'],
	}).replace(/\u001b\[[0-9;]*m/g, '');
} finally {
	unlinkSync(listConfigPath);
}

const start = output.indexOf('[');
const end = output.lastIndexOf(']');
if (start === -1 || end === -1) {
	throw new Error('Could not parse `wrangler kv namespace list` output');
}

const namespaces = JSON.parse(output.slice(start, end + 1));
const production = namespaces.find((ns) => ns.title === 'GHAPI_KV');
if (!production) {
	throw new Error('Cloudflare KV namespace "GHAPI_KV" was not found in this account');
}
const preview = namespaces.find((ns) => ns.title === 'GHAPI_KV_preview') ?? production;

let config = source;
if (needsProductionId) config = config.replace(/"id":\s*""/, `"id": "${production.id}"`);
if (needsPreviewId) config = config.replace(/"preview_id":\s*""/, `"preview_id": "${preview.id}"`);
writeFileSync(join(root, 'wrangler.deploy.jsonc'), config);
console.log(`Resolved Cloudflare KV namespace "${production.title}" for this run.`);
