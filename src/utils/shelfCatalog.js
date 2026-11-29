import { writable } from 'svelte/store';
import { recordAlbums } from './recordAlbums.js';
import { vinylLabelPalettes } from './vinylLabelPalettes.js';
import { vinylTreatments } from './vinylTreatments.js';

function labelColorFor(id) {
	const palette = vinylLabelPalettes[id];
	if (!palette?.length) return undefined;
	// Seed the choice by ID so an album has the same label on the shelf and the turntable.
	let hash = 2166136261;
	for (let i = 0; i < id.length; i++) {
		hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
	}
	return palette[(hash >>> 0) % palette.length];
}

export function recordOnShelf(record) {
	const treatment = vinylTreatments[record.id];
	return {
		...record,
		treatment,
		labelColor: labelColorFor(record.id),
		tint: treatment?.color ?? record.color ?? '#a49bab',
		path: Array.isArray(record.tracks) ? `/listen/${record.id}` : `/playlist/${record.id}`
	};
}

export const shelfRecords = recordAlbums.map(recordOnShelf);

export const activeShelfRecord = writable(shelfRecords[0]);
