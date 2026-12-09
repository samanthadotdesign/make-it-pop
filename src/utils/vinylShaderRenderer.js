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

async function createFigmaRenderer(kind, initialProperties) {
	const device = await getDevice();
	if (!device) return null;
	const shader = await figmaShaders[kind]();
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

	device.pushErrorScope('validation');
	let error;
	try {
		shader.setup(device, frame);
		draw(32, 32, 0, initialProperties);
	} catch (reason) {
		error = reason;
	}
	const validationError = await device.popErrorScope();
	if (error || validationError) {
		destroy();
		return null;
	}

	device.lost.then(() => {
		lost = true;
		destroy();
	});
	return { surface, draw, name: 'figma-webgpu' };
}

function getFigmaRenderer(kind, properties, fullSize) {
	// The background has its own render target so it and the record can draw at different sizes.
	const key = fullSize ? `${kind}:background` : kind;
	if (!figmaRenderers.has(key)) {
		figmaRenderers.set(
			key,
			createFigmaRenderer(kind, properties).catch(() => null)
		);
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
	let initialization = 0;
	let initializing = false;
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

	function schedule() {
		if (disposed || frame || !canRender()) return;
		if (!renderer) {
			if (!initializing) initialize();
			return;
		}
		if (needsRender || shouldAnimate()) frame = requestAnimationFrame(draw);
	}

	function draw(time) {
		frame = 0;
		if (!canRender()) return;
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
		if (canvas.width !== width) canvas.width = width;
		if (canvas.height !== height) canvas.height = height;
		const artworkTime = reducedMotion.matches ? 0 : elapsed;
		let result;
		try {
			result = renderer.draw(
				width,
				height,
				artworkTime,
				getProperties(motion?.properties ?? options.properties)
			);
		} catch (error) {
			if (options.kind !== 'figma') throw error;
			result = false;
		}
		if (result === false) {
			if (options.kind === 'figma') {
				renderer.destroy?.();
				renderer = null;
				initialize(true);
			} else {
				setRenderer(null);
				invalidate();
			}
			return;
		}
		context.clearRect(0, 0, width, height);
		drawVinylLayer(context, renderer.surface, artworkTime, options.treatment);
		if (!ready) {
			ready = true;
			options.surface(canvas);
		}
		options.frame(canvas);
		needsRender = false;
		schedule();
	}

	function setRenderer(backend) {
		renderer = backend ?? getWebGLRenderer(options.kind) ?? createGradientRenderer(options.kind);
		canvas.dataset.shaderRenderer = renderer.name;
	}

	async function initialize(fallbackOnly = false) {
		const { kind, properties, maxRenderSize, treatment } = options;
		if (kind === 'figma') {
			const version = ++initialization;
			initializing = true;
			let backend;
			if (!fallbackOnly && treatment.fills?.length) {
				try {
					const device = await getDevice();
					if (device) backend = await createVinylShaderComposition(device, treatment);
				} catch {
					// Keep the Figma artwork visible on devices that cannot run its shader.
				}
			}
			backend ??= await createVinylShaderFallback(treatment);
			if (disposed || version !== initialization) {
				backend.destroy?.();
				return;
			}
			initializing = false;
			setRenderer(backend);
			invalidate();
			return;
		}
		if (!figmaShaders[kind]) return;
		const version = ++initialization;
		initializing = true;
		const backend = await getFigmaRenderer(kind, properties, !!maxRenderSize);
		if (disposed || version !== initialization) return;
		initializing = false;
		setRenderer(backend);
		invalidate();
	}

	const size = typeof ResizeObserver === 'function' ? new ResizeObserver(invalidate) : null;
	size?.observe(canvas);
	const visibility =
		typeof IntersectionObserver === 'function'
			? new IntersectionObserver(([entry]) => {
					intersecting = entry.isIntersecting;
					if (!intersecting) previousTime = null;
					schedule();
			  })
			: null;
	visibility?.observe(canvas);
	intersecting = !visibility;
	function motionChanged() {
		previousTime = null;
		invalidate();
	}
	reducedMotion.addEventListener('change', motionChanged);
	document.addEventListener('visibilitychange', motionChanged);
	schedule();

	return {
		update(next) {
			const changedArtwork =
				options.kind !== next.kind ||
				(next.kind === 'figma' && options.treatment !== next.treatment);
			if (options.visible !== next.visible || options.animate !== next.animate) previousTime = null;
			options = next;
			timeline = playheadTimeline(options);
			if (changedArtwork) {
				initialization += 1;
				initializing = false;
				cancelAnimationFrame(frame);
				frame = 0;
				renderer?.destroy?.();
				renderer = null;
				ready = false;
				elapsed = 0;
				previousTime = null;
			}
			invalidate();
		},
		destroy() {
			disposed = true;
			renderer?.destroy?.();
			cancelAnimationFrame(frame);
			reducedMotion.removeEventListener('change', motionChanged);
			document.removeEventListener('visibilitychange', motionChanged);
			visibility?.disconnect();
			size?.disconnect();
		}
	};
}
