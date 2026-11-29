function mix(color, target, amount) {
	return color.map((channel, index) => channel + (target[index] - channel) * amount);
}

function hex(color) {
	return '#' + color.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('');
}

export function shelfPalette(record) {
	const tint = /^#[\da-f]{6}$/i.test(record?.tint) ? record.tint : '#a49bab';
	const rgb = hexChannels(tint);
	const brightness = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
	const base =
		brightness < 128 ? mix(rgb, [255, 255, 255], (128 - brightness) / (255 - brightness)) : rgb;
	const swatches = record?.treatment?.swatches;
	const light = swatches ? hexChannels(swatches.light) : [139, 179, 218];
	const accent = swatches ? hexChannels(swatches.accent) : [244, 189, 161];

	return [
		mix(base, [248, 244, 236], 0.4),
		mix(base, [163, 153, 182], 0.35),
		mix(base, accent, 0.44),
		mix(base, light, 0.48)
	].map(hex);
}

function hexChannels(color) {
	return color
		.slice(1)
		.match(/../g)
		.map((channel) => parseInt(channel, 16));
}
