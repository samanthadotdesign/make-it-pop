import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

// Original geometric texture: no artwork or opaque background is baked into it.
// All dimensions are relative to the radius of an exactly inscribed record.
const SIZE = 2048;
const RADIUS = SIZE / 2;
const OUTPUT = resolve(dirname(fileURLToPath(import.meta.url)), '../static/images/vinyl-surface');
const TAU = 2 * Math.PI;
const LIGHT = -Math.SQRT1_2;
const HOLE = 0.024;
const LABEL = 0.3332;
const INNER_RING = 0.186;
const RADIAL_SAMPLES = SIZE * 8;

function smoothstep(a, b, value) {
	const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
	return t * t * (3 - 2 * t);
}

function gaussian(radius, center, width) {
	const z = (radius - center) / width;
	return Math.exp(-0.5 * z * z);
}

// Normal response of a shallow rounded ridge. The two sides catch opposite light.
function ridge(radius, center, width, amount) {
	const z = (radius - center) / width;
	return amount * z * Math.exp(0.5 - 0.5 * z * z);
}

function radialProfile(radius) {
	let directional = 0;
	let occlusion = 0;

	// Pressed label well, its shallow outer lip, and the smaller embossed hub ring.
	directional -= 0.075 * gaussian(radius, LABEL - 0.0015, 0.004);
	directional -= 0.13 * gaussian(radius, LABEL - 0.001, 0.0023);
	directional += ridge(radius, LABEL + 0.0012, 0.00105, 0.18);
	occlusion -= 0.038 * gaussian(radius, LABEL - 0.0025, 0.0015);
	directional += ridge(radius, INNER_RING, 0.00155, 0.29);
	directional -= 0.06 * gaussian(radius, INNER_RING - 0.002, 0.0021);
	occlusion -= 0.042 * gaussian(radius, INNER_RING - 0.001, 0.0011);

	// The spindle remains completely open, with a thin rounded rim around it.
	directional += ridge(radius, HOLE + 0.0016, 0.0008, 0.34);
	occlusion -= 0.05 * gaussian(radius, HOLE + 0.0005, 0.00055);

	// Fine groove relief, softly tapered at lead-in and runout. The sinusoidal
	// normal field is band-limited at this resolution to avoid hard aliased rings.
	const grooveWindow = smoothstep(0.35, 0.365, radius) * (1 - smoothstep(0.974, 0.987, radius));
	const pitch = 0.0028;
	const phase = ((radius - 0.35) / pitch) * TAU;
	const pixelAttenuation = Math.sin(Math.PI / (RADIUS * pitch)) / (Math.PI / (RADIUS * pitch));
	let trackWindow = 1;
	for (const center of [0.515, 0.706, 0.852]) {
		trackWindow *= 1 - 0.8 * gaussian(radius, center, 0.0021);
		directional += ridge(radius, center, 0.0009, 0.043);
	}
	const grooveVariation = 0.88 + 0.12 * Math.sin(radius * 157 + 1.7);
	const grooves =
		Math.sin(phase + 0.025 * Math.sin(radius * 57)) *
		0.057 *
		pixelAttenuation *
		grooveVariation *
		grooveWindow *
		trackWindow;
	directional += grooves;
	// A second scale of shallow groove relief survives shelf-size rendering.
	// Forty-two cycles per radius leave about twenty-seven across the playing band.
	directional += Math.sin(radius * TAU * 42 + 0.7) * 0.065 * grooveWindow * trackWindow;
	directional += ridge(radius, 0.351, 0.0013, 0.052);
	const reflectionWindow =
		smoothstep(0.355, 0.405, radius) * (1 - smoothstep(0.952, 0.985, radius));

	// Rounded outer edge. A narrow shadow defines the silhouette without a fill.
	directional += ridge(radius, 0.996, 0.00115, 0.29);
	occlusion -= 0.12 * gaussian(radius, 0.999, 0.0008);
	return { directional, occlusion, reflectionWindow };
}

const radialDirection = new Float64Array(RADIAL_SAMPLES + 2);
const radialOcclusion = new Float64Array(RADIAL_SAMPLES + 2);
const radialReflection = new Float64Array(RADIAL_SAMPLES + 2);
for (let i = 0; i < radialDirection.length; i++) {
	const profile = radialProfile(i / RADIAL_SAMPLES);
	radialDirection[i] = profile.directional;
	radialOcclusion[i] = profile.occlusion;
	radialReflection[i] = profile.reflectionWindow;
}

function interpolate(values, radius) {
	const position = radius * RADIAL_SAMPLES;
	const index = Math.floor(position);
	const blend = position - index;
	return values[index] * (1 - blend) + values[index + 1] * blend;
}

function pixelMark(x, y, strength) {
	const radius = Math.hypot(x, y);
	if (radius >= 1 || radius <= HOLE) return 0;
	const lightDirection = ((x + y) / radius) * LIGHT;
	const directional = interpolate(radialDirection, radius);
	const occlusion = interpolate(radialOcclusion, radius);
	// Opposing broad specular fans remain fixed under the upper-left studio light.
	// Their isolated maximum alpha is 0.072 subtle / 0.128 strong.
	const reflection =
		Math.pow(Math.abs(lightDirection), 10) * interpolate(radialReflection, radius) * 0.095;
	const edgeCoverage =
		smoothstep(HOLE, HOLE + 0.75 / RADIUS, radius) * (1 - smoothstep(1 - 0.75 / RADIUS, 1, radius));
	return (
		Math.max(
			-0.6,
			Math.min(0.6, (directional * lightDirection + occlusion + reflection) * strength)
		) * edgeCoverage
	);
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, value) => {
	let crc = value;
	for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
	return crc >>> 0;
});

function crc32(bytes) {
	let crc = 0xffffffff;
	for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
	const name = Buffer.from(type, 'ascii');
	const size = Buffer.alloc(4);
	size.writeUInt32BE(data.length);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
	return Buffer.concat([size, name, data, crc]);
}

function encodePng(rgba) {
	const header = Buffer.alloc(13);
	header.writeUInt32BE(SIZE, 0);
	header.writeUInt32BE(SIZE, 4);
	header[8] = 8;
	header[9] = 6; // 8-bit RGBA, with genuine per-pixel transparency.
	const scanlines = Buffer.alloc((SIZE * 4 + 1) * SIZE);
	for (let y = 0; y < SIZE; y++) {
		const destination = y * (SIZE * 4 + 1);
		scanlines[destination] = 1; // PNG Sub filter keeps thin circular detail compact.
		for (let x = 0; x < SIZE * 4; x++) {
			const source = y * SIZE * 4 + x;
			scanlines[destination + 1 + x] = (rgba[source] - (x >= 4 ? rgba[source - 4] : 0)) & 0xff;
		}
	}
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('sRGB', Buffer.from([0])),
		chunk('IDAT', deflateSync(scanlines, { level: 9 })),
		chunk('IEND', Buffer.alloc(0))
	]);
}

function makeTexture(strength) {
	const pixels = Buffer.alloc(SIZE * SIZE * 4);
	let maxAlpha = 0;
	let sumAlpha = 0;
	let nonzero = 0;
	let neutral = true;
	// Four subpixel samples retain the very narrow spindle and pressing edges.
	const offsets = [-0.25, 0.25];
	for (let y = 0; y < SIZE; y++) {
		for (let x = 0; x < SIZE; x++) {
			let mark = 0;
			for (const dy of offsets) {
				for (const dx of offsets) {
					mark += pixelMark(
						(x + 0.5 + dx - RADIUS) / RADIUS,
						(y + 0.5 + dy - RADIUS) / RADIUS,
						strength
					);
				}
			}
			mark /= 4;
			const alpha = Math.round(Math.abs(mark) * 255);
			const value = mark > 0 && alpha > 0 ? 255 : 0;
			const index = (y * SIZE + x) * 4;
			pixels[index] = value;
			pixels[index + 1] = value;
			pixels[index + 2] = value;
			pixels[index + 3] = alpha;
			maxAlpha = Math.max(maxAlpha, alpha);
			sumAlpha += alpha;
			if (alpha > 0) nonzero++;
			neutral &&= pixels[index] === pixels[index + 1] && pixels[index] === pixels[index + 2];
		}
	}
	const sample = (x, y) => [...pixels.subarray((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)];
	return {
		pixels,
		statistics: {
			dimensions: [SIZE, SIZE],
			maxAlpha,
			meanAlpha: Number((sumAlpha / (SIZE * SIZE)).toFixed(3)),
			nontransparentPercent: Number(((nonzero / (SIZE * SIZE)) * 100).toFixed(2)),
			neutral,
			corner: sample(0, 0),
			spindle: sample(SIZE / 2, SIZE / 2),
			clearLabelFace: sample(SIZE / 2, SIZE / 2 - 100),
			innerRingUpperLeft: sample(889, 889),
			labelBoundaryUpperLeft: sample(782, 782)
		}
	};
}

await mkdir(OUTPUT, { recursive: true });
for (const [name, strength] of [
	['subtle', 0.76],
	['strong', 1.35]
]) {
	const { pixels, statistics } = makeTexture(strength);
	const filename = resolve(OUTPUT, `vinyl-surface-${name}.png`);
	const png = encodePng(pixels);
	await writeFile(filename, png);
	console.log(JSON.stringify({ file: filename, bytes: png.length, ...statistics }, null, 2));
}
