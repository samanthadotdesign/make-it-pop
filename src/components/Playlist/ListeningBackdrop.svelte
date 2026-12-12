<script>
	import { createEventDispatcher, onMount } from 'svelte';
	import { getListeningEnergy } from '@utils/listeningAudio.js';
	import { listeningBackdropGradient, listeningBackdropPalette } from '@utils/listeningBackdrop.js';
	import VinylShader from './VinylShader.svelte';

	export let treatment;
	export let playing;
	export let animate;

	const dispatch = createEventDispatcher();
	let renderedTreatment;
	let pulse = 0;
	let renderSize = 800;
	const waterMotion = { from: 0, to: 6, durationMs: 4500, loopMode: 'boomerang' };

	$: kind = treatment.kind;
	$: palette = listeningBackdropPalette(treatment);
	$: fallbackGradient = listeningBackdropGradient(kind, palette);

	onMount(() => {
		const compact = window.matchMedia('(max-width: 767px)');
		const resize = () => (renderSize = compact.matches ? 448 : 800);
		resize();
		compact.addEventListener('change', resize);
		return () => compact.removeEventListener('change', resize);
	});

	function onSurface(event) {
		renderedTreatment = treatment;
		dispatch('surface', { ...event.detail, treatment });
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

<div
	class="background"
	class:ready={renderedTreatment === treatment}
	style:background-image={fallbackGradient}
>
	<VinylShader
		{kind}
		properties={palette}
		{animate}
		visible={true}
		playheadTimeline={kind === 'water' ? waterMotion : null}
		maxRenderSize={renderSize}
		{sampleMotion}
		on:surface={onSurface}
		on:frame
	/>
</div>

<style>
	.background {
		position: absolute;
		inset: 0;
	}

	.background :global(canvas) {
		opacity: 0;
	}

	.background.ready :global(canvas) {
		opacity: 1;
		transition: opacity var(--reveal-duration) ease-out;
	}
</style>
