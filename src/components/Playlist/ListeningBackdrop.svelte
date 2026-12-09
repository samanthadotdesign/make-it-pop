<script>
	import { onMount } from 'svelte';
	import { getListeningEnergy } from '@utils/listeningAudio.js';
	import VinylShader from './VinylShader.svelte';

	export let treatment;
	export let playing;
	export let animate;

	let pulse = 0;
	let renderSize = 800;
	const waterMotion = { from: 0, to: 6, durationMs: 4500, loopMode: 'boomerang' };

	$: ({ kind, properties } = treatment);
	$: palette = lightenPalette(kind, properties);
	$: fallbackGradient = initialGradient(kind, palette);

	onMount(() => {
		const compact = window.matchMedia('(max-width: 767px)');
		const resize = () => (renderSize = compact.matches ? 448 : 800);
		resize();
		compact.addEventListener('change', resize);
		return () => compact.removeEventListener('change', resize);
	});

	function tint(color, amount) {
		return {
			...color,
			r: color.r + (1 - color.r) * amount,
			g: color.g + (1 - color.g) * amount,
			b: color.b + (1 - color.b) * amount
		};
	}

	function lightenPalette(kind, properties) {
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

	function initialGradient(kind, palette) {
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

	function sampleMotion(properties, delta) {
		if (!playing) {
			pulse = 0;
			return { speed: 0.22 };
		}
		const { bass, energy } = getListeningEnergy();
		const level = 0.55 * bass + 0.45 * energy;
		const responseTime = level > pulse ? 68 : 220;
		pulse += (level - pulse) * (1 - Math.exp(-delta / responseTime));
		const speed = 0.22 + 2.8 * pulse;
		if (kind === 'galaxy') {
			properties = { ...properties, galaxyRotation: properties.galaxyRotation + 20 * pulse };
		} else if (kind === 'water') {
			properties = { ...properties, intensity: Math.min(1, properties.intensity + 0.4 * pulse) };
		} else {
			properties = { ...properties, warp: properties.warp + 0.8 * pulse };
		}
		return { speed, properties };
	}
</script>

<div class="background" style:background-image={fallbackGradient}>
	<VinylShader
		{kind}
		properties={palette}
		{animate}
		visible={true}
		playheadTimeline={kind === 'water' ? waterMotion : null}
		maxRenderSize={renderSize}
		{sampleMotion}
		on:surface
		on:frame
	/>
</div>

<style>
	.background {
		position: absolute;
		inset: 0;
	}
</style>
