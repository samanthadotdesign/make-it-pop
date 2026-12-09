const labelRatio = 160 / 481.28;
const spindleRadius = 5.6 / 80;
// The source crop includes a margin so refraction can pull in surrounding vinyl.
const cropScale = 1.15;
const maxSize = 160;
const glassLabels = new WeakMap();

function unit(value) {
	return Math.max(0, Math.min(1, value));
}

function smoothstep(value) {
	const t = unit(value);
	return t * t * (3 - 2 * t);
}

function sourceDimensions(source) {
	return [
		source.naturalWidth ?? source.videoWidth ?? source.width,
		source.naturalHeight ?? source.videoHeight ?? source.height
	];
}

function createPixelReader(size) {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	return canvas.getContext('2d', { willReadFrequently: true });
}

function glassTint(settings) {
	if (!settings.tintColor || !(settings.tintOpacity > 0)) return null;
	const hex = settings.tintColor.slice(1);
	return [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

function prepareLens(canvas, size, settings) {
	canvas.width = canvas.height = size;
	const context = canvas.getContext('2d');
	const cropContext = createPixelReader(size);
	if (!context || !cropContext) return null;
	const image = context.createImageData(size, size);
	const pixels = size * size;
	const coordinates = new Uint32Array(pixels * 3);
	const shade = new Float32Array(pixels);
	const highlight = new Float32Array(pixels);
	const alpha = new Uint8Array(pixels);
	const rim = (settings.rimWidth || settings.innerRimWidth) && new Uint8Array(pixels);
	const useLabelSource = settings.source === 'label';
	const samplingScale = useLabelSource ? 1 : cropScale;
	const tint = glassTint(settings);
	const tintOpacity = tint ? unit(settings.tintOpacity) : 0;
	const {
		refraction = 0.67,
		depth = 35,
		dispersion = 0.41,
		lightAngle = -45,
		lightIntensity = 0.8
	} = settings;
	const angle = (lightAngle * Math.PI) / 180;
	const lightX = Math.cos(angle);
	const lightY = -Math.sin(angle);
	const distortion = Math.min(0.24, (refraction * depth) / 145);
	const half = size / 2;

	function coordinate(x, y) {
		const toFixed = (value) =>
			Math.min(
				(size - 1) * 256 - 1,
				Math.max(0, Math.round((half * (1 + value / samplingScale) - 0.5) * 256))
			);
		return (toFixed(y) << 16) | toFixed(x);
	}

	for (let index = 0; index < pixels; index += 1) {
		const x = ((index % size) + 0.5) / half - 1;
		const y = (Math.floor(index / size) + 0.5) / half - 1;
		const radius = Math.hypot(x, y);
		const coverage = unit((1 - radius) * half + 0.5) * unit((radius - spindleRadius) * half + 0.5);
		alpha[index] = Math.round(coverage * 255);
		if (!alpha[index]) continue;
		if (rim) {
			const outer =
				settings.rimWidth > 0 ? unit((radius - 1 + settings.rimWidth / 80) * half + 0.5) : 0;
			const inner =
				settings.innerRimWidth > 0
					? unit((spindleRadius + settings.innerRimWidth / 80 - radius) * half + 0.5)
					: 0;
			rim[index] = Math.round(Math.max(outer, inner) * 255);
		}

		const bevel = smoothstep((radius - 0.62) / 0.38);
		// Keep the sampled spindle hole aligned with the physical cutout.
		const refractionFade = smoothstep((radius - spindleRadius) / 0.3);
		const lens = 1 - distortion * refractionFade * (0.72 + 0.28 * bevel);
		const offset = distortion * refractionFade * 0.13 * (1 - bevel);
		const sampleX = x * lens + lightX * offset;
		const sampleY = y * lens + lightY * offset;
		const fringe = distortion * dispersion * bevel * 0.28;
		coordinates[index * 3] = coordinate(sampleX - x * fringe, sampleY - y * fringe);
		coordinates[index * 3 + 1] = coordinate(sampleX, sampleY);
		coordinates[index * 3 + 2] = coordinate(sampleX + x * fringe, sampleY + y * fringe);

		const facing = (1 + (x * lightX + y * lightY) / Math.max(radius, 0.001)) / 2;
		const edge = smoothstep(1 - (1 - radius) / 0.018);
		highlight[index] = lightIntensity * (0.5 * edge * facing + 0.05 * bevel * facing);
		shade[index] = 1 - 0.12 * bevel * (1 - facing);
	}

	return {
		size,
		settings,
		context,
		cropContext,
		image,
		coordinates,
		shade,
		highlight,
		alpha,
		rim,
		useLabelSource,
		tint,
		tintOpacity
	};
}

function sample(data, size, coordinate, channel, premultiplied = false) {
	const left = (coordinate >>> 8) & 255;
	const top = coordinate >>> 24;
	const x = (coordinate & 255) / 256;
	const y = ((coordinate >>> 16) & 255) / 256;
	const index = (top * size + left) * 4 + channel;
	const bottom = index + size * 4;
	if (premultiplied) {
		const alpha = index + (3 - channel);
		const bottomAlpha = alpha + size * 4;
		const upper = data[index] * data[alpha] * (1 - x) + data[index + 4] * data[alpha + 4] * x;
		const lower =
			data[bottom] * data[bottomAlpha] * (1 - x) + data[bottom + 4] * data[bottomAlpha + 4] * x;
		const coverage =
			(data[alpha] * (1 - x) + data[alpha + 4] * x) * (1 - y) +
			(data[bottomAlpha] * (1 - x) + data[bottomAlpha + 4] * x) * y;
		return coverage ? (upper * (1 - y) + lower * y) / coverage : 0;
	}
	const upper = data[index] * (1 - x) + data[index + 4] * x;
	const lower = data[bottom] * (1 - x) + data[bottom + 4] * x;
	return upper * (1 - y) + lower * y;
}

function readCrop(context, source, width, height, size, cropSize, blur = 0) {
	const scale = size / cropSize;
	context.clearRect(0, 0, size, size);
	context.filter = blur > 0 ? `blur(${blur}px)` : 'none';
	// Scale the complete source before cropping so frost can sample the surrounding vinyl.
	context.drawImage(
		source,
		(size - width * scale) / 2,
		(size - height * scale) / 2,
		width * scale,
		height * scale
	);
	return context.getImageData(0, 0, size, size).data;
}

function readMask(lens, maskImage) {
	if (!maskImage) return null;
	if (lens.maskImage !== maskImage) {
		const [width, height] = sourceDimensions(maskImage);
		const side = Math.min(width, height);
		if (!side) return null;
		const context = createPixelReader(lens.size);
		lens.maskData = readCrop(context, maskImage, width, height, lens.size, side);
		lens.maskImage = maskImage;
	}
	return lens.maskData;
}

export function drawVinylGlassLabel(canvas, bodySource, settings, maskImage) {
	if (!canvas || !bodySource || !settings) return false;
	const [width, height] = sourceDimensions(bodySource);
	const side = Math.min(width, height);
	if (!side) return false;
	const lensSide = side * (settings.source === 'label' ? 1 : labelRatio);
	const size = Math.min(maxSize, Math.max(24, Math.round(lensSide)));
	let lens = glassLabels.get(canvas);
	if (!lens || lens.size !== size || lens.settings !== settings) {
		lens = prepareLens(canvas, size, settings);
		if (!lens) return false;
		glassLabels.set(canvas, lens);
	}
	const {
		context,
		cropContext,
		image,
		coordinates,
		shade,
		highlight,
		alpha,
		rim,
		useLabelSource,
		tint,
		tintOpacity
	} = lens;
	const cropSize = lensSide * (useLabelSource ? 1 : cropScale);
	const blur = Math.min(size * 0.26, ((settings.radius ?? 0) * size) / 160);
	try {
		const mask = readMask(lens, maskImage);
		const data = readCrop(cropContext, bodySource, width, height, size, cropSize, blur);
		// The label artwork under a mask is outside the optical effect. Keep it sharp and aligned.
		const masked = mask || rim;
		let base = data;
		if (masked && (blur || !useLabelSource)) {
			lens.baseContext ??= createPixelReader(size);
			base = readCrop(lens.baseContext, bodySource, width, height, size, lensSide);
		}
		for (let pixel = 0; pixel < alpha.length; pixel += 1) {
			if (!alpha[pixel]) continue;
			const offset = pixel * 4;
			const coverage = mask ? mask[offset + 3] / 255 : rim ? rim[pixel] / 255 : 1;
			if (!coverage) {
				image.data[offset] = base[offset];
				image.data[offset + 1] = base[offset + 1];
				image.data[offset + 2] = base[offset + 2];
				image.data[offset + 3] = (base[offset + 3] * alpha[pixel]) / 255;
				continue;
			}
			const light = highlight[pixel];
			const dark = shade[pixel] * (1 - light);
			const sourceAlpha = useLabelSource ? sample(data, size, coordinates[pixel * 3 + 1], 3) : 255;
			const opticalAlpha = sourceAlpha * coverage;
			const baseAlpha = masked ? base[offset + 3] * (1 - coverage) : 0;
			const totalAlpha = opticalAlpha + baseAlpha;
			for (let channel = 0; channel < 3; channel += 1) {
				const value = sample(data, size, coordinates[pixel * 3 + channel], channel, useLabelSource);
				const tinted = tint ? value * (1 - tintOpacity) + tint[channel] * tintOpacity : value;
				const glass = tinted * dark + 255 * light;
				image.data[offset + channel] = totalAlpha
					? (glass * opticalAlpha + base[offset + channel] * baseAlpha) / totalAlpha
					: 0;
			}
			image.data[offset + 3] = (totalAlpha * alpha[pixel]) / 255;
		}
	} catch {
		// An unavailable or cross-origin body should leave the existing label fallback visible.
		return false;
	}
	context.putImageData(image, 0, 0);
	if (settings.strokeWidth > 0 && settings.strokeOpacity > 0) {
		const lineWidth = (settings.strokeWidth * size) / 160;
		context.save();
		context.globalAlpha = settings.strokeOpacity;
		context.strokeStyle = settings.strokeColor;
		context.lineWidth = lineWidth;
		context.beginPath();
		context.arc(size / 2, size / 2, size / 2 - lineWidth / 2, 0, Math.PI * 2);
		context.stroke();
		context.restore();
	}
	return true;
}
