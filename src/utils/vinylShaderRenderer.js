import { vertexShader, vinylShaders } from './vinylShaderSources.js';
import { createVinylShaderComposition } from './vinylShaderComposition.js';
import { createVinylShaderFallback } from './vinylShaderFallback.js';

const figmaShaders = {
	galaxy: () => import('./vinylShaders/galaxy.ts'),
	moving: () => import('./vinylShaders/moving-gradient.ts'),
	water: () => import('./vinylShaders/water-caustic.ts')
};

let deviceRequest;
const figmaRenderers = new Map();
let webGL;
let gradientSurface;
const nativeSetupTimeout = 2500;

function getDevice() {
	if (!navigator.gpu) return null;
	if (!deviceRequest) {
		deviceRequest = navigator.gpu
			.requestAdapter({ powerPreference: 'low-power' })
			.then((adapter) => adapter?.requestDevice())
			.catch(() => null);
		deviceRequest.then((device) => {
			device?.lost.then(() => {
				deviceRequest = undefined;
				figmaRenderers.clear();
			});
		});
	}
	return deviceRequest;
}

async function loadNativeRenderer(load, signal) {
	if (signal?.aborted) return null;
	const attempt = new AbortController();
	const abort = () => attempt.abort();
	signal?.addEventListener('abort', abort, { once: true });
	const timeout = setTimeout(abort, nativeSetupTimeout);
	const cancelled = new Promise((resolve) => {
		attempt.signal.addEventListener('abort', () => resolve(null), { once: true });
	});
	const pending = Promise.resolve()
		.then(() => load(attempt.signal))
		.then((backend) => {
			if (!attempt.signal.aborted) return backend;
			backend?.destroy?.();
			return null;
		})
		.catch(() => null);
	try {
		return await Promise.race([pending, cancelled]);
	} finally {
		clearTimeout(timeout);
		signal?.removeEventListener('abort', abort);
	}
}

async function createFigmaRenderer(kind, initialProperties, signal) {
	const device = await getDevice();
	if (!device || signal.aborted) return null;
	const shader = await figmaShaders[kind]();
	if (signal.aborted) return null;
	const surface = document.createElement('canvas');
	const context = surface.getContext('webgpu');
	if (!context) return null;
	const format = navigator.gpu.getPreferredCanvasFormat();
	context.configure({ device, format, alphaMode: 'premultiplied' });
	const state = {};
	const frame = { state, output: null, time: 0, params: initialProperties };
	let lost = false;

	function draw(width, height, time, params) {
		if (lost) return false;
		if (surface.width !== width) surface.width = width;
		if (surface.height !== height) surface.height = height;
		frame.output = context.getCurrentTexture();
		frame.params = params;
		frame.time = time;
		shader.render(device, frame);
	}

	function destroy() {
		if (lost) return;
		lost = true;
		for (const key of [
			'quad',
			'uniformBuf',
			'vertexBuffer',
			'indexBuffer',
			'msaaTexture',
			'depthTexture'
		]) {
			state[key]?.destroy();
		}
		context.unconfigure();
	}

	signal.addEventListener('abort', destroy, { once: true });
	device.pushErrorScope('validation');
	let error;
	try {
		shader.setup(device, frame);
		draw(32, 32, 0, initialProperties);
	} catch (reason) {
		error = reason;
	}
	const validationError = await device.popErrorScope().catch(() => true);
	signal.removeEventListener('abort', destroy);
	if (lost || error || validationError) {
		destroy();
		return null;
	}

	device.lost.then(destroy);
	return { surface, draw, name: 'figma-webgpu' };
}

function getFigmaRenderer(kind, properties, fullSize) {
	// The background has its own render target so it and the record can draw at different sizes.
	const key = fullSize ? `${kind}:background` : kind;
	if (!figmaRenderers.has(key)) {
		const pending = loadNativeRenderer((signal) => createFigmaRenderer(kind, properties, signal));
		figmaRenderers.set(key, pending);
		pending.then((backend) => {
			if (!backend && figmaRenderers.get(key) === pending) figmaRenderers.delete(key);
		});
	}
	return figmaRenderers.get(key);
}

function compile(gl, type, source) {
	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
	gl.deleteShader(shader);
	return null;
}

const galaxyDefaults = {
	movementSpeed: 1,
	starDensity: 0.5,
	gradientStart: { r: 0.039, g: 0.039, b: 0.18 },
	gradientEnd: { r: 0, g: 0, b: 0.02 },
	nebulaColor: { r: 0.29, g: 0.1, b: 0.478 },
	galaxyRotation: 0,
	starSize: 0.3
};

const waterDefaults = {
	waterColor: { r: 0, g: 0.388, b: 0.706, a: 1 },
	highlightColor: { r: 0.804, g: 0.961, b: 1, a: 1 },
	intensity: 0.5,
	playhead: 0,
	scale: 1,
	center: { x: 50, y: 50 }
};

const movingDefaultStops = [
	{ position: 0, color: { r: 0.43, g: 0.43, b: 1 } },
	{ position: 0.5, color: { r: 0.67, g: 0.44, b: 0.86 } },
	{ position: 1, color: { r: 1, g: 0, b: 0.6078 } }
];

function movingStops(properties) {
	return properties.gradient?.stops?.length ? properties.gradient.stops : movingDefaultStops;
}

function createGradientRenderer(kind) {
	if (!gradientSurface) gradientSurface = document.createElement('canvas');
	const surface = gradientSurface;
	const context = surface.getContext('2d');
	const cssColor = ({ r, g, b, a = 1 }) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`;

	return {
		surface,
		name: 'animated-2d-fallback',
		draw(width, height, time, properties) {
			if (surface.width !== width) surface.width = width;
			if (surface.height !== height) surface.height = height;
			const phase = time * 0.00055;
			const gradient = context.createRadialGradient(
				width * (0.33 + 0.16 * Math.sin(phase)),
				height * (0.37 + 0.12 * Math.sin(phase * 0.72)),
				0,
				width * 0.5,
				height * 0.5,
				width * 0.71
			);
			if (kind === 'moving') {
				for (const { position, color } of movingStops(properties)) {
					gradient.addColorStop(Math.max(0, Math.min(1, position)), cssColor(color));
				}
			} else if (kind === 'galaxy') {
				const { nebulaColor, gradientStart, gradientEnd } = { ...galaxyDefaults, ...properties };
				gradient.addColorStop(0, cssColor(nebulaColor));
				gradient.addColorStop(0.5, cssColor(gradientStart));
				gradient.addColorStop(1, cssColor(gradientEnd));
			} else {
				const { highlightColor, waterColor } = { ...waterDefaults, ...properties };
				gradient.addColorStop(0, cssColor(highlightColor));
				gradient.addColorStop(0.6, cssColor(waterColor));
			}
			context.clearRect(0, 0, width, height);
			context.fillStyle = gradient;
			context.fillRect(0, 0, width, height);
		}
	};
}

function webGlUniforms(kind, props) {
	if (kind === 'galaxy') return { ...galaxyDefaults, ...props };
	if (kind === 'water') return { ...waterDefaults, ...props };
	const stops = movingStops(props);
	const first = stops[0];
	const middle = stops[Math.floor(stops.length / 2)];
	const last = stops[stops.length - 1];
	return {
		color1: first.color,
		color2: middle.color,
		color3: last.color,
		firstStop: first.position,
		middleStop: middle.position,
		lastStop: last.position,
		gradientBalance: props.gradientBalance ?? 0,
		intensity: props.intensity ?? 4.29,
		detail: props.detail ?? 1.78,
		zoom: props.zoom ?? 72,
		twist: props.twist ?? 0.04,
		warp: props.warp ?? 0.26,
		morphSpeed: props.morphSpeed ?? 3.74,
		rotationSpeed: props.rotationSpeed ?? 12
	};
}

function createWebGLSurface() {
	const surface = document.createElement('canvas');
	const gl = surface.getContext('webgl2', { alpha: true, preserveDrawingBuffer: true });
	const renderers = new Map();
	surface.addEventListener('webglcontextlost', (event) => event.preventDefault());
	surface.addEventListener('webglcontextrestored', () => renderers.clear());
	return { surface, gl, renderers };
}

function getWebGLRenderer(kind) {
	if (!webGL) webGL = createWebGLSurface();
	const { surface, gl, renderers } = webGL;
	if (!gl || gl.isContextLost()) return null;
	if (!renderers.has(kind)) renderers.set(kind, createWebGLRenderer(surface, gl, kind));
	return renderers.get(kind);
}

function createWebGLRenderer(surface, gl, kind) {
	const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
	const fragment = compile(gl, gl.FRAGMENT_SHADER, vinylShaders[kind]);
	if (!vertex || !fragment) {
		if (vertex) gl.deleteShader(vertex);
		if (fragment) gl.deleteShader(fragment);
		return null;
	}
	const program = gl.createProgram();
	gl.attachShader(program, vertex);
	gl.attachShader(program, fragment);
	gl.linkProgram(program);
	gl.deleteShader(vertex);
	gl.deleteShader(fragment);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program);
		return null;
	}
	const uniforms = new Map();
	for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
		const { name, type } = gl.getActiveUniform(program, i);
		uniforms.set(name, { location: gl.getUniformLocation(program, name), type });
	}

	function draw(width, height, time, props) {
		if (gl.isContextLost() || webGL.renderers.get(kind) !== renderer) return false;
		if (surface.width !== width) surface.width = width;
		if (surface.height !== height) surface.height = height;
		gl.viewport(0, 0, width, height);
		gl.useProgram(program);
		const values = webGlUniforms(kind, props);
		for (const [name, { location, type }] of uniforms) {
			const value = values[name];
			if (name === 'resolution') gl.uniform2f(location, width, height);
			else if (name === 'elapsed') gl.uniform1f(location, time / 1000);
			else if (type === gl.FLOAT) gl.uniform1f(location, value);
			else if (type === gl.FLOAT_VEC2) gl.uniform2f(location, value.x, value.y);
			else if (type === gl.FLOAT_VEC3) gl.uniform3f(location, value.r, value.g, value.b);
			else if (type === gl.FLOAT_VEC4)
				gl.uniform4f(location, value.r, value.g, value.b, value.a ?? 1);
		}
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	const renderer = {
		surface,
		draw,
		name: kind === 'moving' ? 'gradient-webgl-fallback' : 'figma-webgl-port'
	};
	return renderer;
}

function playheadTimeline({ kind, properties, playheadTimeline }) {
	if (playheadTimeline || kind !== 'water') return playheadTimeline;
	const from = properties.playhead ?? 0;
	return { from, to: from + 2, durationMs: 2000, loopMode: 'boomerang' };
}

function easeInOut(progress) {
	// Solve the x coordinate of CSS ease-in-out, cubic-bezier(0.42, 0, 0.58, 1).
	let t = progress;
	for (let step = 0; step < 4; step += 1) {
		const inverse = 1 - t;
		const x = 1.26 * inverse * inverse * t + 1.74 * inverse * t * t + t * t * t;
		const slope = 1.26 * inverse * inverse + 0.96 * inverse * t + 1.26 * t * t;
		t -= (x - progress) / slope;
	}
	return t * t * (3 - 2 * t);
}

function sampleLayerTrack(track, position, fallback) {
	if (!track?.length) return fallback;
	if (position <= track[0][0]) return track[0][1];
	for (let i = 1; i < track.length; i += 1) {
		const [end, to] = track[i];
		if (position > end) continue;
		const [start, from] = track[i - 1];
		return from + (to - from) * easeInOut((position - start) / (end - start));
	}
	return track[track.length - 1][1];
}

export function drawVinylLayer(context, surface, time, treatment) {
	const motion = treatment?.layerMotion;
	if (!motion || !time) {
		context.drawImage(surface, 0, 0);
		return;
	}

	const { width, height } = surface;
	const position = (time % motion.durationMs) / motion.durationMs;
	const rotation = sampleLayerTrack(motion.rotation, position, 0);
	const opacity = sampleLayerTrack(motion.opacity, position, 1);
	context.save();
	context.translate(width / 2, height / 2);
	context.rotate((rotation * Math.PI) / 180);
	context.drawImage(surface, -width / 2, -height / 2);
	context.restore();

	// The pressing is visible through the shader when the layer fades.
	// Apply the same composite to the shelf canvas and the Three texture.
	if (opacity < 1) {
		context.save();
		context.globalCompositeOperation = 'source-atop';
		context.globalAlpha = 1 - opacity;
		context.fillStyle = treatment.color;
		context.fillRect(0, 0, width, height);
		context.restore();
	}
}

export function attachVinylShader(canvas, initialOptions) {
	const context = canvas.getContext('2d');
	if (!context) return {};
	const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
	let options = initialOptions;
	let timeline = playheadTimeline(options);
	let renderer;
	let initialization;
	let revision = 0;
	let disposed = false;
	let intersecting = false;
	let needsRender = true;
	let frame = 0;
	let elapsed = 0;
	let previousTime = null;
	let ready = false;

	function canRender() {
		return !document.hidden && (options.visible ?? intersecting);
	}

	function shouldAnimate() {
		return (
			options.animate &&
			!reducedMotion.matches &&
			(renderer?.animated !== false || options.treatment?.layerMotion) &&
			(options.kind !== 'water' || timeline.loopMode !== 'once' || elapsed < timeline.durationMs)
		);
	}

	function getProperties(properties) {
		if (!timeline || reducedMotion.matches) return properties;
		const position = timeline.durationMs > 0 ? elapsed / timeline.durationMs : 1;
		let progress = Math.min(1, position);
		if (timeline.loopMode === 'loop') progress = position % 1;
		if (timeline.loopMode === 'boomerang') progress = 1 - Math.abs((position % 2) - 1);
		return {
			...properties,
			playhead: timeline.from + (timeline.to - timeline.from) * progress
		};
	}

	function invalidate() {
		needsRender = true;
		schedule();
	}

	function park() {
		cancelAnimationFrame(frame);
		frame = 0;
		previousTime = null;
	}

	function schedule() {
		if (disposed || frame || !canRender()) return;
		if (!renderer) {
			if (!initialization) initialize();
			return;
		}
		if (needsRender || shouldAnimate()) frame = requestAnimationFrame(draw);
	}

	function draw(time) {
		frame = 0;
		if (disposed || !canRender()) return;
		const playing = shouldAnimate();
		const delta = previousTime === null ? 0 : time - previousTime;
		if (!needsRender && playing && previousTime !== null && delta < 31) {
			schedule();
			return;
		}
		const motion = playing ? options.sampleMotion?.(options.properties, delta) : null;
		if (playing) elapsed += delta * (motion?.speed ?? 1);
		previousTime = playing ? time : null;
		const canvasWidth = canvas.clientWidth || 320;
		const canvasHeight = canvas.clientHeight || 320;
		const ratio = Math.min(
			window.devicePixelRatio || 1,
			1.5,
			(options.maxRenderSize ?? Infinity) / Math.max(canvasWidth, canvasHeight)
		);
		const width = Math.max(1, Math.round(canvasWidth * ratio));
		const height = Math.max(1, Math.round(canvasHeight * ratio));
		const artworkTime = reducedMotion.matches ? 0 : elapsed;
		const drawnRevision = revision;
		const backend = renderer;
		let drewFrame = false;
		try {
			const result = backend.draw(
				width,
				height,
				artworkTime,
				getProperties(motion?.properties ?? options.properties)
			);
			if (disposed || drawnRevision !== revision) return;
			if (result !== false) {
				if (canvas.width !== width) canvas.width = width;
				if (canvas.height !== height) canvas.height = height;
				context.clearRect(0, 0, width, height);
				drawVinylLayer(context, backend.surface, artworkTime, options.treatment);
				drewFrame = true;
			}
		} catch {
			// A lost render context can report failure while drawing or copying its surface.
		}
		if (disposed || drawnRevision !== revision) return;
		if (!drewFrame) {
			recoverRenderer();
			return;
		}
		needsRender = false;
		if (canvas.dataset.shaderRenderer !== renderer.name) {
			canvas.dataset.shaderRenderer = renderer.name;
		}
		if (!ready) {
			ready = true;
			options.surface(canvas);
		}
		if (disposed || drawnRevision !== revision) return;
		options.frame(canvas);
		schedule();
	}

	function legacyFallback(kind, allowWebGL = true) {
		if (allowWebGL) {
			try {
				const backend = getWebGLRenderer(kind);
				if (backend) return backend;
			} catch {
				// A failed graphics context can still use the 2D approximation.
			}
		}
		return createGradientRenderer(kind);
	}

	function recoverRenderer() {
		const failed = renderer;
		renderer = null;
		previousTime = null;
		failed.destroy?.();
		if (options.kind === 'figma') {
			if (failed.name !== 'figma-artwork-fallback') initialize(true);
		} else if (failed.name !== 'animated-2d-fallback') {
			renderer = legacyFallback(options.kind, failed.name === 'figma-webgpu');
			invalidate();
		}
	}

	async function initialize(fallbackOnly = false) {
		const { kind, properties, maxRenderSize, treatment } = options;
		if (kind !== 'figma' && !figmaShaders[kind]) return;
		const request = new AbortController();
		initialization = request;
		let backend;
		try {
			if (kind === 'figma') {
				if (!fallbackOnly && treatment.fills?.length) {
					backend = await loadNativeRenderer(async (signal) => {
						const device = await getDevice();
						if (!device || signal.aborted) return null;
						return createVinylShaderComposition(device, treatment, signal);
					}, request.signal);
				}
				if (!request.signal.aborted) backend ??= await createVinylShaderFallback(treatment);
			} else {
				backend = await getFigmaRenderer(kind, properties, !!maxRenderSize);
				if (!request.signal.aborted) backend ??= legacyFallback(kind);
			}
		} catch {
			// Leave the current artwork's static preview in place if no backend can initialize.
		}
		if (request !== initialization || disposed) {
			backend?.destroy?.();
			return;
		}
		initialization = null;
		if (backend) {
			renderer = backend;
			invalidate();
		}
	}

	function visibilityChanged() {
		if (!canRender()) {
			park();
			return;
		}
		previousTime = null;
		invalidate();
	}

	function resetArtwork(replaceRenderer) {
		revision += 1;
		park();
		initialization?.abort();
		initialization = null;
		if (replaceRenderer) {
			renderer?.destroy?.();
			renderer = null;
		}
		ready = false;
		elapsed = 0;
		context.clearRect(0, 0, canvas.width, canvas.height);
		delete canvas.dataset.shaderRenderer;
	}

	const size = typeof ResizeObserver === 'function' ? new ResizeObserver(invalidate) : null;
	size?.observe(canvas);
	const visibility =
		typeof IntersectionObserver === 'function'
			? new IntersectionObserver(([entry]) => {
					intersecting = entry.isIntersecting;
					if (options.visible == null) visibilityChanged();
			  })
			: null;
	visibility?.observe(canvas);
	intersecting = !visibility;
	function motionChanged() {
		previousTime = null;
		invalidate();
	}
	reducedMotion.addEventListener('change', motionChanged);
	document.addEventListener('visibilitychange', visibilityChanged);
	schedule();

	return {
		update(next) {
			const changedKind = options.kind !== next.kind;
			const changedArtwork =
				changedKind ||
				(next.kind === 'figma'
					? options.treatment !== next.treatment
					: options.properties !== next.properties);
			if (options.visible !== next.visible || options.animate !== next.animate) previousTime = null;
			options = next;
			timeline = playheadTimeline(options);
			if (changedArtwork) {
				resetArtwork(changedKind || next.kind === 'figma');
			}
			if (!canRender()) park();
			invalidate();
		},
		destroy() {
			disposed = true;
			initialization?.abort();
			initialization = null;
			renderer?.destroy?.();
			park();
			reducedMotion.removeEventListener('change', motionChanged);
			document.removeEventListener('visibilitychange', visibilityChanged);
			visibility?.disconnect();
			size?.disconnect();
		}
	};
}
