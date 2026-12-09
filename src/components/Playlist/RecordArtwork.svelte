<script>
	import { base } from '$app/paths';
	import { createEventDispatcher } from 'svelte';
	import { drawVinylGlassLabel } from '../../utils/vinylGlassLabel.js';
	import VinylShader from './VinylShader.svelte';

	export let record;
	export let spinning = false;
	export let smoothSpin = false;
	export let reducedMotion = false;
	export let visible = null;
	export let beveled = false;
	export let textureStrength = 'strong';

	const dispatch = createEventDispatcher();
	const surfaceRoot = `${base}/images/vinyl-surface`;
	let labelImage;
	let glassImage;
	let glassMask;
	let bodySurface;
	let glassCanvas;
	let labelShaderSurface;
	let labelSurface;
	$: pressingColor = record.treatment?.color ?? record.color ?? record.tint;
	$: labelImageReady = !!labelImage && record.labelArtwork === labelImage.getAttribute('src');
	$: labelReady = !!labelSurface || labelImageReady;
	$: glassUsesLabel = record.labelGlass?.source === 'label';
	$: glassSource = glassUsesLabel
		? labelShaderSurface ?? glassImage ?? (record.labelTreatment ? undefined : labelImage)
		: bodySurface;
	$: if (glassCanvas && glassSource && record.labelGlass) {
		drawGlassLabel(glassCanvas, glassSource, record.labelGlass, glassMask);
	}
	$: surfaceStrength =
		(record.textureStrength ?? textureStrength) === 'strong' ? 'strong' : 'subtle';

	function captureImage(image) {
		function loaded() {
			const size = Math.min(image.naturalWidth, image.naturalHeight);
			if (!size) return;
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = Math.min(size, 1024);
			const context = canvas.getContext('2d');
			if (!context) return;
			context.fillStyle = pressingColor ?? '#535350';
			context.fillRect(0, 0, canvas.width, canvas.height);
			context.drawImage(
				image,
				(image.naturalWidth - size) / 2,
				(image.naturalHeight - size) / 2,
				size,
				size,
				0,
				0,
				canvas.width,
				canvas.height
			);
			publishBodySurface(canvas);
		}

		image.addEventListener('load', loaded);
		if (image.complete) loaded();
		return { destroy: () => image.removeEventListener('load', loaded) };
	}

	function publishBodySurface(canvas) {
		bodySurface = canvas;
		dispatch('surface', { canvas });
	}

	function publishBodyFrame(event) {
		if (glassCanvas && !glassUsesLabel && record.labelGlass && labelSurface) {
			drawGlassLabel(glassCanvas, event.detail.canvas, record.labelGlass, glassMask);
		}
		dispatch('frame', event.detail);
	}

	function drawGlassLabel(canvas, source, settings, mask) {
		if ((settings.mask && !mask) || !drawVinylGlassLabel(canvas, source, settings, mask))
			return false;
		publishLabelFrame(canvas);
		return true;
	}

	function publishLabelShaderFrame(canvas) {
		labelShaderSurface = canvas;
		if (
			glassCanvas &&
			glassUsesLabel &&
			drawGlassLabel(glassCanvas, canvas, record.labelGlass, glassMask)
		) {
			return;
		}
		if (!glassCanvas || labelSurface !== glassCanvas) publishLabelFrame(canvas);
	}

	function publishLabelFrame(canvas) {
		if (canvas !== labelSurface) {
			labelSurface = canvas;
			dispatch('labelsurface', { canvas });
		}
		dispatch('labelframe', { canvas });
	}

	function trackLabelArtwork(image, source = 'label') {
		const loaded = () => {
			if (!image.naturalWidth) return;
			if (source === 'mask') glassMask = image;
			else if (source === 'glass') glassImage = image;
			else labelImage = image;
		};
		image.addEventListener('load', loaded);
		if (image.complete) loaded();
		return {
			destroy() {
				image.removeEventListener('load', loaded);
				if (glassMask === image) glassMask = undefined;
				if (glassImage === image) glassImage = undefined;
				if (labelImage === image) labelImage = undefined;
			}
		};
	}

	function spinRecord(node, initialOptions) {
		let rotation;
		let frame;
		let rate = 0;

		function update({ spinning, smoothSpin, reducedMotion }) {
			cancelAnimationFrame(frame);
			if (reducedMotion) {
				rotation?.cancel();
				rotation = undefined;
				rate = 0;
				return;
			}
			if (!rotation && !spinning) return;
			if (!rotation) {
				rotation = node.animate(
					[{ transform: 'rotateZ(0turn)' }, { transform: 'rotateZ(1turn)' }],
					{ duration: 12000, iterations: Infinity }
				);
				rotation.playbackRate = 0;
			}

			const targetRate = spinning ? 1 : 0;
			if (!smoothSpin || rate === targetRate) {
				rate = targetRate;
				rotation.updatePlaybackRate(rate);
				if (spinning) rotation.play();
				else rotation.pause();
				return;
			}

			const startRate = rate;
			const start = performance.now();
			const duration = 440 * Math.abs(targetRate - startRate);
			if (spinning) rotation.play();

			function ramp(now) {
				const t = Math.max(0, Math.min(1, (now - start) / duration));
				const eased = t * t * (3 - 2 * t);
				rate = startRate + (targetRate - startRate) * eased;
				// Change speed while keeping the record at its current angle.
				rotation.updatePlaybackRate(rate);
				if (t < 1) frame = requestAnimationFrame(ramp);
				else if (!spinning) rotation.pause();
			}

			frame = requestAnimationFrame(ramp);
		}

		update(initialOptions);
		return {
			update,
			destroy() {
				cancelAnimationFrame(frame);
				rotation?.cancel();
			}
		};
	}
</script>

<div class="record" class:beveled aria-hidden="true" style:--pressing={pressingColor}>
	{#if beveled}
		<span class="rim">
			<span class="rim-side" />
		</span>
	{/if}

	<div class="face">
		<div class="rotor" class:spinning use:spinRecord={{ spinning, smoothSpin, reducedMotion }}>
			{#if record.treatment}
				<div class="artwork">
					{#if record.treatment.kind === 'image'}
						<img
							class="artwork-image"
							src={record.treatment.image}
							alt=""
							draggable="false"
							loading="lazy"
							use:captureImage
						/>
					{:else}
						<VinylShader
							kind={record.treatment.kind}
							properties={record.treatment.properties}
							treatment={record.treatment}
							animate={!reducedMotion && record.treatment.animated !== false}
							{visible}
							playheadTimeline={record.treatment.playheadTimeline ?? null}
							on:surface={(event) => publishBodySurface(event.detail.canvas)}
							on:frame={publishBodyFrame}
						/>
					{/if}
				</div>
			{:else}
				<div class="pressing" />
			{/if}
			<span
				class="label"
				class:plain-label={!record.treatment && !labelReady}
				style:background-color={labelReady ? undefined : record.labelColor}
			>
				{#if record.labelArtwork}
					{#key record.labelArtwork}
						<img
							class="label-image"
							class:label-ready={labelImageReady && !labelSurface}
							src={record.labelArtwork}
							alt=""
							draggable="false"
							loading="lazy"
							use:trackLabelArtwork
						/>
					{/key}
				{/if}
				{#if record.labelGlass?.image && record.labelGlass.image !== record.labelArtwork}
					{#key record.labelGlass.image}
						<img src={record.labelGlass.image} alt="" hidden use:trackLabelArtwork={'glass'} />
					{/key}
				{/if}
				{#if record.labelGlass?.mask}
					{#key record.labelGlass.mask}
						<img src={record.labelGlass.mask} alt="" hidden use:trackLabelArtwork={'mask'} />
					{/key}
				{/if}
				{#if record.labelTreatment}
					<span
						class="label-shader"
						class:glass-sampling={glassCanvas && labelSurface === glassCanvas}
					>
						<VinylShader
							kind={record.labelTreatment.kind}
							treatment={record.labelTreatment}
							animate={!reducedMotion && record.labelTreatment.animated !== false}
							{visible}
							maxRenderSize={192}
							on:frame={(event) => publishLabelShaderFrame(event.detail.canvas)}
						/>
					</span>
				{/if}
				{#if record.labelGlass}
					<canvas bind:this={glassCanvas} class="glass-label" aria-hidden="true" />
				{/if}
			</span>
		</div>
		<!-- The surface catches a fixed light while the artwork rotates beneath it. -->
		<img
			class="surface"
			src="{surfaceRoot}/vinyl-surface-{surfaceStrength}.png"
			alt=""
			draggable="false"
		/>
	</div>
</div>

<style>
	.record,
	.face,
	.rotor,
	.pressing,
	.artwork,
	.rim {
		position: absolute;
		inset: 0;
	}

	.record {
		pointer-events: none;
	}

	.beveled,
	.rim {
		transform-style: preserve-3d;
	}

	.rim {
		/* The playable model's pressing is 0.0225 units thick and 3.003 units across. */
		--rim-depth: calc(var(--size) * 0.0075);
		--rim-light: color-mix(in srgb, var(--pressing) 84%, white);
		--rim-shade: color-mix(in srgb, var(--pressing) 80%, #17151d);
	}

	.rim::before,
	.rim-side,
	.rim::after {
		content: '';
		position: absolute;
		inset: 0;
		/* Only the outer edge should be opaque behind the face at steep angles. */
		--rim-mask: radial-gradient(
			circle closest-side,
			transparent 95%,
			#000 96% 99.65%,
			transparent 100%
		);
		-webkit-mask-image: var(--rim-mask);
		mask-image: var(--rim-mask);
	}

	.rim::before {
		background: var(--rim-light);
		transform: translateZ(calc(var(--rim-depth) * -0.3)) scale(0.998);
	}

	.rim-side {
		background: var(--pressing);
		transform: translateZ(calc(var(--rim-depth) * -0.65)) scale(0.997);
	}

	.rim::after {
		background: var(--rim-shade);
		transform: translateZ(calc(-1 * var(--rim-depth))) scale(0.992);
	}

	.face {
		/* The 0.072-unit spindle opening is 2.4% of the model's record diameter. */
		--face-mask: radial-gradient(
			circle closest-side,
			transparent 2.3%,
			#000 2.5% 99.6%,
			transparent 100%
		);
		-webkit-mask-image: var(--face-mask);
		mask-image: var(--face-mask);
	}

	.rotor {
		transform-origin: 50% 50%;
	}

	.spinning {
		will-change: transform;
	}

	.artwork {
		background-color: var(--pressing);
	}

	.artwork-image {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.surface,
	.label {
		position: absolute;
		display: block;
	}

	.surface {
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.label {
		inset: 33.34%;
		border-radius: 50%;
		overflow: hidden;
	}

	.label-image {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		visibility: hidden;
	}

	.label-ready {
		visibility: visible;
	}

	.label-shader,
	.glass-label {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.glass-sampling {
		visibility: hidden;
	}

	.pressing {
		background: var(--pressing);
	}

	.plain-label {
		background: color-mix(in srgb, var(--pressing) 30%, #f2ede3);
	}

	@media (prefers-reduced-motion: reduce) {
		.rotor {
			will-change: auto;
		}
	}
</style>
