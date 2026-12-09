function isGlb(buffer) {
	return buffer.byteLength >= 12 && new DataView(buffer).getUint32(0, true) === 0x46546c67;
}

export async function fetchTurntableModel(url, { preferCompressed, signal }) {
	if (preferCompressed && typeof DecompressionStream === 'function') {
		try {
			const response = await fetch(`${url}.gz`, { signal });
			if (response.ok) {
				const compressed = await response.arrayBuffer();
				// If the host served Content-Encoding: gzip, fetch has already decoded it.
				if (isGlb(compressed)) return compressed;
				const bytes = new Uint8Array(compressed);
				if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
					const stream = new Blob([compressed]).stream();
					const decoded = await new Response(
						stream.pipeThrough(new DecompressionStream('gzip'), { signal })
					).arrayBuffer();
					if (isGlb(decoded)) return decoded;
				}
			}
		} catch {
			// Older browsers and hosts without the compressed copy can use the original.
		}
	}
	if (signal.aborted) return null;
	const response = await fetch(url, { signal });
	return response.ok ? response.arrayBuffer() : null;
}
