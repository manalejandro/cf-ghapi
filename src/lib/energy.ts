/** Client for the kwh.manalejandro.com PVPC price API, cached in KV. */

import type { AppConfig } from '../config';
import { cachedJson, type CachedResult } from './cache';

interface RawHour {
	hora: string;
	precio: number;
	id: number;
	dia: string;
	category: string;
	categoryClass: string;
}

interface RawPriceResponse {
	ivaRate: string;
	priceDataToday: RawHour[];
	priceDataTomorrow: RawHour[];
}

export type PriceCategory = 'low' | 'average' | 'high' | string;

export interface EnergyHour {
	label: string;
	price: number;
	priceWithVat: number;
	category: PriceCategory;
	isCurrent: boolean;
	hourIndex: number;
}

export interface EnergyStats {
	min: EnergyHour;
	max: EnergyHour;
	avg: number;
	spread: number;
	current: EnergyHour | null;
}

export interface EnergyData {
	date: string;
	ivaRate: number;
	hours: EnergyHour[];
	tomorrow: EnergyHour[];
	stats: EnergyStats;
	updatedAt: number;
}

function madridHour(date = new Date()): number {
	try {
		const formatted = new Intl.DateTimeFormat('en-GB', {
			timeZone: 'Europe/Madrid',
			hour: '2-digit',
			hour12: false,
		}).format(date);
		const n = Number.parseInt(formatted, 10);
		return Number.isFinite(n) ? n % 24 : date.getUTCHours();
	} catch {
		return date.getUTCHours();
	}
}

function indexFromLabel(label: string): number {
	const start = label.split('-')[0];
	const n = Number.parseInt(start, 10);
	return Number.isFinite(n) ? n : -1;
}

function mapHours(raw: RawHour[], ivaRate: number, currentIndex: number): EnergyHour[] {
	return raw.map((h) => {
		const hourIndex = indexFromLabel(h.hora);
		return {
			label: h.hora,
			price: h.precio,
			priceWithVat: h.precio * (1 + ivaRate / 100),
			category: h.category,
			hourIndex,
			isCurrent: hourIndex === currentIndex,
		};
	});
}

export function aggregateEnergy(price: RawPriceResponse): EnergyData {
	const ivaRate = Number.parseFloat(price.ivaRate ?? '0') || 0;
	const currentIndex = madridHour();
	const hours = mapHours(price.priceDataToday ?? [], ivaRate, currentIndex);
	const tomorrow = mapHours(price.priceDataTomorrow ?? [], ivaRate, currentIndex);

	const comparable = hours.length > 0 ? hours : tomorrow;
	const sorted = [...comparable].sort((a, b) => a.price - b.price);
	const min = sorted[0] ?? { label: '—', price: 0, priceWithVat: 0, category: 'low', isCurrent: false, hourIndex: -1 };
	const max = sorted[sorted.length - 1] ?? min;
	const avg = comparable.length ? comparable.reduce((a, h) => a + h.price, 0) / comparable.length : 0;
	const current = hours.find((h) => h.isCurrent) ?? null;

	return {
		date: price.priceDataToday?.[0]?.dia ?? '—',
		ivaRate,
		hours,
		tomorrow,
		stats: { min, max, avg, spread: max.price - min.price, current },
		updatedAt: Date.now(),
	};
}

export async function getEnergyData(env: Env, config: AppConfig): Promise<CachedResult<EnergyData>> {
	return cachedJson<EnergyData>(env.GHAPI_KV, `energy:${config.energyPriceApi}`, config.cacheTtl, async () => {
		const res = await fetch(config.energyPriceApi, {
			headers: { 'user-agent': 'cf-ghapi/1.0', accept: 'application/json' },
			cf: { cacheTtl: 60, cacheEverything: true },
		});
		if (!res.ok) throw new Error(`Energy price API ${res.status} ${res.statusText}`);
		const price = (await res.json()) as RawPriceResponse;
		return aggregateEnergy(price);
	});
}

export type { RawPriceResponse };
