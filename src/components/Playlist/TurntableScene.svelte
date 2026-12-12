<script>
	import { base } from '$app/paths';
	import { createEventDispatcher, onMount } from 'svelte';
	import { fetchTurntableModel } from '$lib/turntable/fetch-model.js';

	export let recordColor;
	export let labelColor;
	export let labelArtwork = null;
	export let labelSource = null;
	export let recordSource = null;
	export let backdropSurface = null;
	export let backdropActive = false;
	export let inspectable = false;
	export let visible = true;
	export let preview = false;

	const dispatch = createEventDispatcher();
	const desktopQuery = '(min-width: 768px)';
	const restingPhases = new Set(['product', 'paused', 'playing', 'exchange']);
	const fallbackMotion = { sequenceComplete: true, exchangeReady: true };
	let canvas;
	let runtime;
	let raycaster;
	let pointer;
	let model;
	let camera;
	let controls;
	let press;
	let recordTexture;
	let recordFramePending = false;
	let labelTexture;
	let labelTextureKey;
	let labelFramePending = false;
	let backdropTexture;
	let backdropFramePending = false;
	let renderedBackdropSurface = null;
	let ready = false;
	let unavailable = false;
	let pendingAssembly = false;
	let pendingExchange = false;
	let needsDraw = true;
	let finishMotion = false;

	$: if (model) applyRecordDesign(model, recordSource, recordColor);
	$: if (model) applyLabelDesign(model, labelSource, labelArtwork, labelColor);
	$: if (visible) needsDraw = true;
	$: if (preview) needsDraw = true;
	$: backdropSource = backdropSurface?.canvas ?? null;
	$: showCanvas =
		ready && renderedBackdropSurface === backdropSurface && (!backdropActive || !!backdropSource);

	function makeCanvasTexture(source, flipY = true) {
		const texture = new runtime.CanvasTexture(source);
		texture.flipY = flipY;
		texture.colorSpace = runtime.SRGBColorSpace;
		texture.generateMipmaps = false;
		texture.minFilter = runtime.LinearFilter;
		texture.magFilter = runtime.LinearFilter;
		texture.userData.canvasWidth = source.width;
		texture.userData.canvasHeight = source.height;
		return texture;
	}

	function matchesCanvasTexture(texture, source) {
		if (!texture) return !source;
		// WebGL texture storage retains its original dimensions when a canvas resizes.
		return (
			texture.image === source &&
			texture.userData.canvasWidth === source.width &&
			texture.userData.canvasHeight === source.height
		);
	}

	function applyRecordDesign(deck, source, color) {
		const vinyl = deck.parts.VinylDisc.material;
		const nextSource = source?.width && source?.height ? source : null;

		if (!matchesCanvasTexture(recordTexture, nextSource)) {
			recordTexture?.dispose();
			// The model already projects the round artwork through its planar glTF UVs.
			recordTexture = nextSource ? makeCanvasTexture(nextSource, false) : null;
			recordFramePending = false;
			vinyl.map = recordTexture;
			vinyl.needsUpdate = true;
		}

		vinyl.color.set(recordTexture ? '#ffffff' : color ?? '#535350');
		needsDraw = true;
	}

	function setLabelMap(label, texture) {
		label.map = texture;
		label.transparent = !!texture;
		label.depthWrite = !texture;
		label.needsUpdate = true;
		needsDraw = true;
	}

	function applyLabelDesign(deck, source, artwork, color) {
		const label = deck.materials.label;
		const key = source ?? artwork;
		if (key !== labelTextureKey || (source && !matchesCanvasTexture(labelTexture, source))) {
			labelTextureKey = key;
			labelTexture?.dispose();
			labelTexture = undefined;
			labelFramePending = false;
			setLabelMap(label, null);

			if (source) {
				labelTexture = makeCanvasTexture(source);
				setLabelMap(label, labelTexture);
			} else if (artwork) {
				const loader = new runtime.TextureLoader();
				const texture = loader.load(
					artwork,
					() => {
						if (labelTexture !== texture || model !== deck) return;
						label.color.set('#ffffff');
						setLabelMap(label, texture);
					},
					undefined,
					() => {
						if (labelTexture !== texture) return;
						labelTexture.dispose();
						labelTexture = undefined;
					}
				);
				labelTexture = texture;
			}
			if (labelTexture) {
				// The label's planar V axis is opposite the vinyl body's glTF V axis.
				labelTexture.flipY = true;
				labelTexture.colorSpace = runtime.SRGBColorSpace;
			}
		}
		label.color.set(label.map ? '#ffffff' : color ?? '#f0e6ce');
		needsDraw = true;
	}

	function publishMotion(motion) {
		if (pendingAssembly && motion.sequenceComplete) {
			pendingAssembly = false;
			dispatch('assembled');
		}
		if (pendingExchange && motion.exchangeReady) {
			pendingExchange = false;
			dispatch('exchange');
		}
	}

	function redrawMotion() {
		needsDraw = true;
		finishMotion = true;
	}

	export function refreshBackdrop() {
		backdropFramePending = true;
	}

	export function refreshRecordArtwork(source) {
		if (source !== recordTexture?.image) return;
		if (!matchesCanvasTexture(recordTexture, source)) applyRecordDesign(model, source, recordColor);
		else recordFramePending = true;
	}

	export function refreshLabelArtwork(source) {
		if (source !== labelTexture?.image) return;
		if (!matchesCanvasTexture(labelTexture, source)) {
			applyLabelDesign(model, source, labelArtwork, labelColor);
		} else labelFramePending = true;
	}

	function updateBackdrop(stage) {
		if (!matchesCanvasTexture(backdropTexture, backdropSource)) {
			backdropTexture?.dispose();
			backdropTexture = backdropSource ? makeCanvasTexture(backdropSource) : null;
			if (backdropTexture) backdropTexture.matrixAutoUpdate = false;
			stage.setBackdrop(backdropTexture);
			needsDraw = true;
		}
		if (!backdropTexture) return;

		if (backdropFramePending) {
			backdropFramePending = false;
			backdropTexture.needsUpdate = true;
			needsDraw = true;
		}

		// Match the room shader even when the canvas slides to make room for the track list.
		const room = backdropSource.getBoundingClientRect();
		const viewport = canvas.getBoundingClientRect();
		if (!room.width || !room.height) return;
		const x = (viewport.left - room.left) / room.width;
		const y = (room.bottom - viewport.bottom) / room.height;
		const width = viewport.width / room.width;
		const height = viewport.height / room.height;
		const { offset, repeat } = backdropTexture;
		if (offset.x !== x || offset.y !== y || repeat.x !== width || repeat.y !== height) {
			offset.set(x, y);
			repeat.set(width, height);
			backdropTexture.updateMatrix();
			needsDraw = true;
		}
	}

	export function start() {
		if (pendingAssembly || model?.playback.state.wantsPlayback) return;
		pendingAssembly = true;
		pendingExchange = false;
		model?.playback.startPlayback();
		redrawMotion();
		if (unavailable) publishMotion(fallbackMotion);
	}

	export function pause() {
		pendingAssembly = false;
		if (model?.playback.state.wantsPlayback) {
			model.playback.pausePlayback();
			redrawMotion();
		}
	}

	export function unload() {
		pendingAssembly = false;
		pendingExchange = true;
		model?.playback.unloadPlayback();
		redrawMotion();
		if (!ready || !visible || preview) {
			// No record is visible in these states, so an exchange need not wait for animation.
			model?.playback.update(12);
			publishMotion(fallbackMotion);
		}
	}

	export function reset() {
		pendingAssembly = false;
		pendingExchange = false;
		if (model) {
			model.playback.showProduct();
			model.playback.update(12);
		}
		redrawMotion();
	}

	export function inspectPaused() {
		model?.playback.inspectPaused();
		redrawMotion();
	}

	function pointerDown(event) {
		if (!inspectable || !event.isPrimary || event.button !== 0) {
			press = undefined;
			return;
		}
		press = { id: event.pointerId, x: event.clientX, y: event.clientY };
	}

	function pointerMove(event) {
		if (
			press?.id === event.pointerId &&
			Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6
		) {
			press = undefined;
		}
	}

	function pointerUp(event) {
		pointerMove(event);
		if (press?.id !== event.pointerId) return;
		press = undefined;
		if (!ready || !inspectable) return;

		const bounds = canvas.getBoundingClientRect();
		pointer.set(
			2 * ((event.clientX - bounds.left) / bounds.width) - 1,
			1 - 2 * ((event.clientY - bounds.top) / bounds.height)
		);
		if (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return;
		raycaster.setFromCamera(pointer, camera);
		for (const { object } of raycaster.intersectObject(model.root, true)) {
			let ancestor = object;
			while (ancestor?.visible) ancestor = ancestor.parent;
			if (ancestor) continue;
			dispatch('inspect');
			break;
		}
	}

	function pointerCancel() {
		press = undefined;
	}

	function onKeydown(event) {
		if (!inspectable || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		if (!event.repeat) dispatch('inspect');
	}

	function disposeModel(root) {
		const resources = new Set();
		const bitmaps = new Set();
		root.traverse((object) => {
			if (!object.isMesh) return;
			resources.add(object.geometry);
			for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
				resources.add(material);
				for (const value of Object.values(material)) {
					if (!value?.isTexture) continue;
					resources.add(value);
					if (typeof value.image?.close === 'function') bitmaps.add(value.image);
				}
			}
		});
		for (const resource of resources) resource.dispose();
		for (const bitmap of bitmaps) bitmap.close();
	}

	onMount(() => {
		let disposed = false;
		let renderer;
		let stage;
		let optics;
		let observer;
		let viewportWidth;
		let viewportHeight;
		const desktopLayout = window.matchMedia(desktopQuery);
		const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
		const modelRequest = new AbortController();

		function release() {
			if (disposed) return;
			disposed = true;
			modelRequest.abort();
			canvas?.removeEventListener('webglcontextlost', usePoster);
			observer?.disconnect();
			renderer?.setAnimationLoop(null);
			controls?.dispose();
			optics?.dispose();
			stage?.dispose();
			backdropTexture?.dispose();
			if (labelTexture !== model?.materials.label.map) labelTexture?.dispose();
			labelTexture = undefined;
			if (model) disposeModel(model.root);
			renderer?.dispose();
			model = undefined;
			recordTexture = null;
		}

		function usePoster() {
			if (disposed) return;
			release();
			ready = false;
			unavailable = true;
			publishMotion(fallbackMotion);
		}

		async function open() {
			const compact = !desktopLayout.matches;
			// Fetch the model and engine together while the room and playback controls are visible.
			const modelBytes = fetchTurntableModel(`${base}/models/acrylic-turntable.glb`, {
				preferCompressed: compact,
				signal: modelRequest.signal
			}).catch(() => null);
			runtime = await import('$lib/turntable/runtime.js');
			if (disposed) return;
			const {
				MathUtils,
				MOUSE,
				NeutralToneMapping,
				OrbitControls,
				PCFShadowMap,
				PerspectiveCamera,
				Raycaster,
				Scene,
				TOUCH,
				Vector2,
				WebGLRenderer,
				createAcrylicRenderPass,
				createStudioStage,
				loadTurntable
			} = runtime;
			raycaster = new Raycaster();
			pointer = new Vector2();
			renderer = new WebGLRenderer({ canvas, antialias: true });
			canvas.addEventListener('webglcontextlost', usePoster);
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5));
			renderer.toneMapping = NeutralToneMapping;
			renderer.toneMappingExposure = 1.02;
			renderer.shadowMap.enabled = true;
			renderer.shadowMap.type = PCFShadowMap;

			const bytes = await modelBytes;
			if (disposed) return;
			if (!bytes) {
				usePoster();
				return;
			}
			const loaded = await loadTurntable(bytes, { labelReliefSize: compact ? 512 : 1024 });
			if (disposed) {
				disposeModel(loaded.root);
				return;
			}

			model = loaded;
			const previewPose = { ...model.playback.state };
			applyRecordDesign(model, recordSource, recordColor);
			applyLabelDesign(model, labelSource, labelArtwork, labelColor);

			const scene = new Scene();
			scene.add(model.root);
			stage = createStudioStage(renderer, scene, model.root, {
				reflectionSize: compact ? 256 : 512,
				shadowSize: compact ? 512 : 1024
			});
			optics = createAcrylicRenderPass(renderer, model.root);

			camera = new PerspectiveCamera(31, 1, 0.01, 8);
			camera.position.set(0.695, 0.592, 1.03);
			controls = new OrbitControls(camera, canvas);
			controls.target.set(0, 0.13, 0);
			controls.enableDamping = true;
			controls.minDistance = 0.32;
			controls.maxDistance = 2.4;
			controls.maxPolarAngle = Math.PI / 2 - 0.035;
			controls.mouseButtons.LEFT = MOUSE.PAN;
			controls.mouseButtons.RIGHT = MOUSE.ROTATE;
			controls.touches.ONE = TOUCH.PAN;
			controls.listenToKeyEvents(canvas);

			function resize() {
				const width = canvas.clientWidth;
				const height = canvas.clientHeight;
				if (!width || !height) return;
				viewportWidth = width;
				viewportHeight = height;
				camera.aspect = width / height;
				renderer.setSize(width, height, false);
				needsDraw = true;
			}
			observer = new ResizeObserver(resize);
			observer.observe(canvas);
			resize();

			if (pendingAssembly) model.playback.startPlayback({ fromExploded: true });
			else if (pendingExchange) model.playback.unloadPlayback();
			let previousTime = performance.now();
			let previousExplosion = 0;
			let previousRotation = 0;
			let previousCover = 1;
			let previousPhase;
			let textureTime = 0;

			renderer.setAnimationLoop((now) => {
				if (disposed) return;
				const reduceMotion = motionPreference.matches;
				controls.enableDamping = !reduceMotion;
				// Finish the mechanical sequence quickly when reduced motion is enabled.
				const step =
					reduceMotion && finishMotion ? 12 : Math.min((now - previousTime) / 1000, 0.05);
				const playbackMotion = model.playback.update(step);
				previousTime = now;
				finishMotion = false;

				// Keep record exchanges moving while the stage is hidden or the shader is loading.
				if (!visible || (backdropActive && !backdropSource)) {
					publishMotion(playbackMotion);
					return;
				}
				updateBackdrop(stage);
				// Preview the empty deck while the selected record continues underneath.
				const motion = preview ? previewPose : playbackMotion;

				const rotation = reduceMotion ? 0 : motion.rotation;
				const coverMoving = Math.abs(motion.cover - previousCover) > 0.0001;
				const recordVisible = motion.showRecord;
				const liveArtwork =
					(recordFramePending || labelFramePending) && recordVisible && now - textureTime >= 80;
				const lift = (motion.explosion - previousExplosion) * 0.035;
				// Move the framing with the exploded deck without overwriting a user's pan.
				controls.target.y += lift;
				camera.position.y += lift;
				const cameraMoved = controls.update();
				const motionChanged = motion.phase !== previousPhase || !restingPhases.has(motion.phase);
				if (
					!needsDraw &&
					!cameraMoved &&
					!motionChanged &&
					!coverMoving &&
					!liveArtwork &&
					rotation === previousRotation
				) {
					publishMotion(playbackMotion);
					return;
				}

				try {
					model.applyMotion(motion);
					model.parts.Record.rotation.y = rotation;
					model.parts.Platter.rotation.y = rotation;
					stage.setExplosion(motion.explosion);
					const standardZoom = (1 - 0.23 * motion.explosion) * Math.min(1, camera.aspect / 0.87);
					if (desktopLayout.matches && recordVisible && viewportWidth) {
						// Pull in as the lid closes, keeping the record clear of the list on narrow desktops.
						const closeUp = (1 - motion.cover) * (1 - motion.explosion);
						const frameWidth = MathUtils.clamp(viewportWidth / 1500, 0.68, 1);
						const playingZoom = Math.min(2.35, camera.aspect * frameWidth);
						camera.zoom = MathUtils.lerp(standardZoom, playingZoom, closeUp);
						camera.setViewOffset(
							viewportWidth,
							viewportHeight,
							0,
							viewportHeight * 0.063 * Math.max(0, camera.zoom - 1),
							viewportWidth,
							viewportHeight
						);
					} else {
						camera.zoom = standardZoom;
						camera.clearViewOffset();
					}

					if (liveArtwork) {
						if (recordFramePending) recordTexture.needsUpdate = true;
						if (labelFramePending) labelTexture.needsUpdate = true;
						recordFramePending = false;
						labelFramePending = false;
						textureTime = now;
					}
					optics.render(scene, camera, motion.explosion);
				} catch {
					usePoster();
					return;
				}

				needsDraw = false;
				previousRotation = rotation;
				previousPhase = motion.phase;
				previousExplosion = motion.explosion;
				previousCover = motion.cover;
				renderedBackdropSurface = backdropSurface;
				if (!ready) ready = true;
				publishMotion(playbackMotion);
			});
		}

		open().catch(usePoster);
		return release;
	});
</script>

<div class="turntable stage" class:backdrop={backdropActive}>
	{#if !backdropActive}
		<img
			class:poster-obscured={showCanvas}
			src="{base}/models/studio-hero.jpg"
			alt={unavailable ? 'Clear acrylic turntable with silver hardware' : ''}
			decoding="async"
			fetchpriority="high"
		/>
		{#if !ready && !unavailable}
			<p class="loading" role="status">Loading turntable…</p>
		{/if}
	{/if}
	<canvas
		bind:this={canvas}
		class:ready={showCanvas}
		tabindex={showCanvas ? 0 : -1}
		aria-label={inspectable
			? '3D turntable. Drag or use the arrow keys to pan. Press Enter to see the separated parts.'
			: '3D turntable. Drag or use the arrow keys to pan.'}
		on:pointerdown={pointerDown}
		on:pointermove={pointerMove}
		on:pointerup={pointerUp}
		on:pointercancel={pointerCancel}
		on:lostpointercapture={pointerCancel}
		on:keydown={onKeydown}
	/>
</div>

<style>
	.stage {
		--fade-depth: min(72px, 18%);
		--stage-mask: linear-gradient(
			transparent,
			black var(--fade-depth),
			black calc(100% - var(--fade-depth)),
			transparent
		);
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		background: var(--player-background, #c8c8c8);
	}

	.stage.backdrop {
		background: transparent;
	}

	img,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		-webkit-mask-image: var(--stage-mask);
		mask-image: var(--stage-mask);
	}

	img {
		object-fit: contain;
	}

	.poster-obscured {
		visibility: hidden;
		transition: visibility 0s linear var(--reveal-duration);
	}

	.loading {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: end center;
		padding-bottom: min(54px, 12%);
		color: #414141;
		font-size: 0.875rem;
		opacity: 0;
		animation: show-loading 150ms ease-out 250ms forwards;
	}

	@keyframes show-loading {
		to {
			opacity: 1;
		}
	}

	canvas {
		visibility: hidden;
		opacity: 0;
		cursor: grab;
		touch-action: none;
		transition: opacity var(--reveal-duration) ease-out;
	}

	.backdrop canvas.ready {
		/* Let the full-room shader finish fading in before showing the sampled frame. */
		transition-delay: var(--reveal-duration);
	}

	canvas:active {
		cursor: grabbing;
	}

	canvas.ready {
		visibility: visible;
		opacity: 1;
	}

	.stage:has(canvas:focus-visible) {
		outline: 2px solid #323232;
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.loading {
			animation-duration: 0s;
		}
	}
</style>
