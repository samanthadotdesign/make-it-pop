export function listeningBackdropTreatment(record) {
	const treatment = record?.treatment?.backdrop ?? record?.treatment;
	return ['moving', 'galaxy', 'water'].includes(treatment?.kind) ? treatment : null;
}

function tint(color, amount) {
	return {
		...color,
		r: color.r + (1 - color.r) * amount,
		g: color.g + (1 - color.g) * amount,
		b: color.b + (1 - color.b) * amount
	};
}

export function listeningBackdropPalette({ kind, properties }) {
	if (kind === 'galaxy') {
		return {
			...properties,
			gradientStart: tint(properties.gradientStart, 0.75),
			gradientEnd: tint(properties.gradientEnd, 0.62),
			nebulaColor: tint(properties.nebulaColor, 0.36),
			starDensity: properties.starDensity * 0.44,
			starSize: properties.starSize * 0.52
		};
	}
	if (kind === 'water') {
		return {
			...properties,
			waterColor: tint(properties.waterColor, 0.67),
			highlightColor: tint(properties.highlightColor, 0.38),
			scale: properties.scale * 1.35
		};
	}
	return {
		...properties,
		gradient: {
			...properties.gradient,
			stops: properties.gradient.stops.map((stop) => ({
				...stop,
				color: tint(stop.color, 0.58)
			}))
		}
	};
}

export function listeningBackdropGradient(kind, palette) {
	let colors;
	if (kind === 'galaxy') {
		colors = [palette.gradientEnd, palette.gradientStart, palette.nebulaColor];
	} else if (kind === 'water') {
		colors = [palette.waterColor, palette.highlightColor, palette.waterColor];
	} else {
		colors = palette.gradient.stops.map(({ color }) => color);
	}
	const stops = colors.map(({ r, g, b }) => `rgb(${r * 255} ${g * 255} ${b * 255})`);
	return `linear-gradient(145deg, ${stops.join(', ')})`;
}
