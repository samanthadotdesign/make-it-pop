import { writable } from 'svelte/store';
import {
	figmaLabelArtwork,
	figmaLabelColors,
	figmaLabelGlass,
	figmaLabelTreatments
} from './figmaVinylLabels.js';
import { figmaVinylTreatments } from './figmaVinylTreatments.js';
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
	const backdrop = vinylTreatments[record.id];
	const artwork = figmaVinylTreatments[record.id];
	const treatment = artwork
		? {
				color: backdrop?.color ?? record.color ?? '#a49bab',
				swatches: backdrop?.swatches,
				...artwork,
				backdrop
		  }
		: backdrop;
	return {
		...record,
		treatment,
		labelColor: figmaLabelColors[record.id] ?? labelColorFor(record.id),
		labelArtwork: figmaLabelArtwork(record.id),
		labelGlass: figmaLabelGlass[record.id],
		labelTreatment: figmaLabelTreatments[record.id],
		tint: treatment?.color ?? record.color ?? '#a49bab',
		path: Array.isArray(record.tracks) ? `/listen/${record.id}` : `/playlist/${record.id}`
	};
}

export const shelfRecords = recordAlbums.map(recordOnShelf);

export const activeShelfRecord = writable(shelfRecords[0]);
