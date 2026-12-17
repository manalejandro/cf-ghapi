/** Client for the machines.manalejandro.com monitoring API, cached in KV. */

import type { AppConfig } from '../config';
import { cachedJson, type CachedResult } from './cache';

interface RawMachine {
	machine: string;
	success: boolean;
	error?: string;
	temperature?: number | null;
	load?: { load_1min: number | null; load_5min: number | null; load_15min: number | null } | null;
	docker_containers?: number | null;
	ram?: { total: number; used: number; free: number } | null;
	swap?: { total: number; used: number; free: number } | null;
	disk?: { total: number; used: number; free: number } | null;
	uptime_seconds?: number | null;
}

interface RawMachinesResponse {
	ok: boolean;
	fetchedAt: string;
	temperature?: {
		summary?: {
			total_machines?: number;
			successful?: number;
			failed?: number;
			aggregate_ram?: { total: number; used: number; free: number };
			aggregate_disk?: { total: number; used: number; free: number };
			timestamp?: string;
		};
		results?: RawMachine[];
	};
	ups?: {
		success: boolean;
		data?: {
			ups?: string;
			timestamp?: string;
			status?: { raw?: string; labels?: string[]; online?: boolean; onBattery?: boolean; lowBattery?: boolean };
			battery?: { chargePercent?: number; runtimeSeconds?: number; type?: string };
			input?: { voltageV?: number; frequencyHz?: number };
			output?: { voltageV?: number };
			loadPercent?: number;
			driver?: { name?: string; version?: string };
		};
	};
	errors?: Record<string, unknown>;
}

export interface MachineInfo {
	name: string;
	online: boolean;
	temperature: number | null;
	load1: number | null;
	load5: number | null;
	cpuPercent: number | null;
	ramUsed: number;
	ramTotal: number;
	ramPercent: number;
	diskUsed: number;
	diskTotal: number;
	diskPercent: number;
	containers: number;
	uptimeSeconds: number;
}

export interface UpsInfo {
	name: string;
	online: boolean;
	onBattery: boolean;
	status: string;
	batteryPercent: number;
	runtimeSeconds: number;
	loadPercent: number;
	inputVoltage: number;
	outputVoltage: number;
	frequency: number;
	driver: string;
	updatedAt: string;
}

export interface MachinesData {
	ok: boolean;
	fetchedAt: string;
	summary: {
		total: number;
		online: number;
		offline: number;
		containers: number;
		temperatureAvg: number;
		temperatureMax: number;
		hot: number;
		ramTotal: number;
		ramUsed: number;
		ramPercent: number;
		diskTotal: number;
		diskUsed: number;
		diskPercent: number;
	};
	machines: MachineInfo[];
	ups: UpsInfo | null;
	updatedAt: number;
}

function safePct(used: number, total: number): number {
	return total > 0 ? (used / total) * 100 : 0;
}

/** Rough CPU load estimate: load average relative to available cores (fallback 4). */
function cpuFromLoad(load1: number | null | undefined, ramTotal: number): number | null {
	if (load1 === null || load1 === undefined || !Number.isFinite(load1)) return null;
	const cores = ramTotal > 0 && ramTotal < 2 * 1024 ** 3 ? 4 : 4;
	return Math.min(100, (load1 / cores) * 100);
}

function mapMachine(m: RawMachine): MachineInfo {
	const ramTotal = m.ram?.total ?? 0;
	const ramUsed = m.ram?.used ?? 0;
	const diskTotal = m.disk?.total ?? 0;
	const diskUsed = m.disk?.used ?? 0;
	return {
		name: m.machine,
		online: m.success !== false,
		temperature: typeof m.temperature === 'number' ? m.temperature : null,
		load1: m.load?.load_1min ?? null,
		load5: m.load?.load_5min ?? null,
		cpuPercent: cpuFromLoad(m.load?.load_1min, ramTotal),
		ramUsed,
		ramTotal,
		ramPercent: safePct(ramUsed, ramTotal),
		diskUsed,
		diskTotal,
		diskPercent: safePct(diskUsed, diskTotal),
		containers: m.docker_containers ?? 0,
		uptimeSeconds: m.uptime_seconds ?? 0,
	};
}

export function aggregateMachines(raw: RawMachinesResponse): MachinesData {
	const results = raw.temperature?.results ?? [];
	const machines = results.map(mapMachine);
	const online = machines.filter((m) => m.online);
	const temps = machines.map((m) => m.temperature).filter((t): t is number => typeof t === 'number');
	const aggRam = raw.temperature?.summary?.aggregate_ram ?? { total: 0, used: 0, free: 0 };
	const aggDisk = raw.temperature?.summary?.aggregate_disk ?? { total: 0, used: 0, free: 0 };
	const upsRaw = raw.ups?.success ? raw.ups.data : undefined;

	const ups: UpsInfo | null = upsRaw
		? {
				name: upsRaw.ups ?? 'UPS',
				online: upsRaw.status?.online ?? false,
				onBattery: upsRaw.status?.onBattery ?? false,
				status: upsRaw.status?.labels?.[0] ?? upsRaw.status?.raw ?? 'Unknown',
				batteryPercent: upsRaw.battery?.chargePercent ?? 0,
				runtimeSeconds: upsRaw.battery?.runtimeSeconds ?? 0,
				loadPercent: upsRaw.loadPercent ?? 0,
				inputVoltage: upsRaw.input?.voltageV ?? 0,
				outputVoltage: upsRaw.output?.voltageV ?? 0,
				frequency: upsRaw.input?.frequencyHz ?? 0,
				driver: upsRaw.driver?.name ?? '',
				updatedAt: upsRaw.timestamp ?? raw.fetchedAt,
			}
		: null;

	return {
		ok: raw.ok !== false,
		fetchedAt: raw.fetchedAt,
		summary: {
			total: raw.temperature?.summary?.total_machines ?? machines.length,
			online: online.length,
			offline: machines.length - online.length,
			containers: machines.reduce((a, m) => a + m.containers, 0),
			temperatureAvg: temps.length ? temps.reduce((a, t) => a + t, 0) / temps.length : 0,
			temperatureMax: temps.length ? Math.max(...temps) : 0,
			hot: machines.filter((m) => (m.temperature ?? 0) >= 70).length,
			ramTotal: aggRam.total,
			ramUsed: aggRam.used,
			ramPercent: safePct(aggRam.used, aggRam.total),
			diskTotal: aggDisk.total,
			diskUsed: aggDisk.used,
			diskPercent: safePct(aggDisk.used, aggDisk.total),
		},
		machines: machines.sort((a, b) => (b.temperature ?? 0) - (a.temperature ?? 0)),
		ups,
		updatedAt: Date.now(),
	};
}

export async function getMachinesData(env: Env, config: AppConfig): Promise<CachedResult<MachinesData>> {
	return cachedJson<MachinesData>(env.GHAPI_KV, `machines:${config.machinesApi}`, config.cacheTtl, async () => {
		const res = await fetch(config.machinesApi, {
			headers: { 'user-agent': 'cf-ghapi/1.0', accept: 'application/json' },
			cf: { cacheTtl: 60, cacheEverything: true },
		});
		if (!res.ok) throw new Error(`Machines API ${res.status} ${res.statusText}`);
		const data = (await res.json()) as RawMachinesResponse;
		return aggregateMachines(data);
	});
}

export type { RawMachinesResponse };
