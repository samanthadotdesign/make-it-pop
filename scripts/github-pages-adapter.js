import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { releaseMetaName, releasePath } from '../src/utils/pagesRelease.js';

export default function githubPages() {
	return {
		name: 'github-pages',
		async adapt(builder) {
			const destination = process.env.PAGES_OUTPUT_DIRECTORY || 'build/pages';
			builder.rimraf(destination);
			// The portfolio build shares the original deployment's static media.
			if (process.env.PAGES_SKIP_STATIC !== '1') builder.writeStatic(destination);
			builder.writeClient(destination);

			// Serve the same client router for the shelf and direct links to a record.
			await builder.prerender({ dest: destination, fallback: 'index.html' });
			const index = join(destination, 'index.html');
			const html = await readFile(index, 'utf8');
			if (!html.includes('</head>')) throw new Error('GitHub Pages entry has no document head.');
			const version = createHash('sha256')
				.update(html)
				.update(process.env.GITHUB_SHA ?? '')
				.digest('hex');
			await Promise.all([
				writeFile(
					index,
					html.replace('</head>', `<meta name="${releaseMetaName}" content="${version}"></head>`)
				),
				writeFile(join(destination, releasePath), JSON.stringify({ version }))
			]);
			await copyFile(index, join(destination, '404.html'));

			const albumAudio = JSON.parse(await readFile('src/utils/recordAudio.json', 'utf8'));
			const playlists = JSON.parse(await readFile('static/json/playlists.json', 'utf8'));
			const recordIds = new Set([
				...Object.keys(albumAudio),
				...playlists.items.map(({ id }) => id)
			]);
			for (const id of recordIds) {
				const directory = join(destination, 'listen', encodeURIComponent(id));
				await mkdir(directory, { recursive: true });
				await copyFile(index, join(directory, 'index.html'));
			}
		}
	};
}
