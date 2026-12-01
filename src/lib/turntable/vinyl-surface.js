import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat } from 'three';

// Neutral height data: the studio lights supply the highlights as the record turns.
export function createLabelRelief(size = 1024) {
	const heights = new Uint8Array(size * size);
	const ring = (radius, center, width) => Math.exp(-0.5 * ((radius - center) / width) ** 2);

	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const radius = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2;
			const pressedCenter = 1 / (1 + Math.exp((radius - 0.558) / 0.006));
			const height =
				0.5 -
				pressedCenter * 0.05 +
				0.2 * ring(radius, 0.568, 0.009) -
				0.075 * ring(radius, 0.59, 0.008) +
				0.12 * ring(radius, 0.982, 0.01) +
				0.15 * ring(radius, 0.092, 0.009);
			heights[y * size + x] = Math.round(height * 255);
		}
	}

	const texture = new DataTexture(heights, size, size, RedFormat);
	texture.name = 'Pressed center-label relief';
	texture.magFilter = LinearFilter;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.generateMipmaps = true;
	texture.needsUpdate = true;
	return texture;
}
