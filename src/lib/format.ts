/** Tiny formatting helpers shared by the JSON API and the SVG cards. */

export function formatNumber(value: number | null | undefined): string {
	if (value === null || value === undefined || !Number.isFinite(value)) return '—';
	const abs = Math.abs(value);
	if (abs >= 1_000_000) return trim(value / 1_000_000) + 'M';
	if (abs >= 1_000) return trim(value / 1_000) + 'k';
	return `${Math.round(value)}`;
}

function trim(n: number): string {
	const s = n.toFixed(1);
	return s.endsWith('.0') ? s.slice(0, -2) : s;
}

export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
	if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return '—';
	if (bytes === 0) return '0 B';
	const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
	const i = Math.min(units.length - 1, Math.floor(Math.log(Math.abs(bytes)) / Math.log(1024)));
	return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : decimals)} ${units[i]}`;
}

export function formatPercent(value: number | null | undefined, decimals = 0): string {
	if (value === null || value === undefined || !Number.isFinite(value)) return '—';
	return `${value.toFixed(decimals)}%`;
}

export function formatUptime(seconds: number | null | undefined): string {
	if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '—';
	const days = Math.floor(seconds / 86400);
	const hours = Math.floor((seconds % 86400) / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	if (days > 0) return `${days}d ${hours}h`;
	if (hours > 0) return `${hours}h ${minutes}m`;
	return `${minutes}m`;
}

export function formatPrice(value: number | null | undefined, unit = '€/kWh'): string {
	if (value === null || value === undefined || !Number.isFinite(value)) return '—';
	return `${value.toFixed(4)} ${unit}`;
}

export function formatWatts(value: number | null | undefined): string {
	if (value === null || value === undefined || !Number.isFinite(value)) return '—';
	if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(2)} kW`;
	return `${value.toFixed(1)} W`;
}

export function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}

/** Parses a bounded integer query parameter. */
export function intParam(value: string | null, fallback: number, min: number, max: number): number {
	const n = Number.parseInt(value ?? '', 10);
	if (!Number.isFinite(n)) return fallback;
	return clamp(n, min, max);
}

export function truncate(value: string | null | undefined, max: number): string {
	const s = String(value ?? '').trim();
	return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function relativeTime(date: string | number | Date | null | undefined): string {
	if (!date) return '—';
	const then = new Date(date).getTime();
	if (!Number.isFinite(then)) return '—';
	const diff = Date.now() - then;
	if (diff < 0) return 'just now';
	const minutes = Math.floor(diff / 60000);
	if (minutes < 1) return 'just now';
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 30) return `${days}d ago`;
	const months = Math.floor(days / 30);
	if (months < 12) return `${months}mo ago`;
	return `${Math.floor(months / 12)}y ago`;
}

export function titleCase(value: string): string {
	return value.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
