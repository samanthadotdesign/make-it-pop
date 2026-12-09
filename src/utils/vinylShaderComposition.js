import { figmaShaderModules } from './vinylShaders/figmaRegistry.js';

// Figma paints are listed back to front. Effects receive the composited paint texture.
const compositeSource = /* wgsl */ `
struct Paint {
	color: vec4f,
	opacity: f32,
	useColor: f32,
	premultiplied: f32,
	useMask: f32,
};

@group(0) @binding(0) var paintSampler: sampler;
@group(0) @binding(1) var paintTexture: texture_2d<f32>;
@group(0) @binding(2) var<uniform> paint: Paint;
@group(0) @binding(3) var maskTexture: texture_2d<f32>;

struct Vertex {
	@builtin(position) position: vec4f,
	@location(0) uv: vec2f,
};

@vertex fn vertex(@builtin(vertex_index) index: u32) -> Vertex {
	let x = f32((index << 1u) & 2u);
	let y = f32(index & 2u);
	return Vertex(vec4f(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0), vec2f(x, y));
}

@fragment fn fragment(input: Vertex) -> @location(0) vec4f {
	let sampled = textureSample(paintTexture, paintSampler, input.uv);
	let color = select(sampled, paint.color, paint.useColor > 0.5);
	let rgb = select(color.rgb * color.a, color.rgb, paint.premultiplied > 0.5);
	let coverage = select(1.0, textureSample(maskTexture, paintSampler, input.uv).a, paint.useMask > 0.5);
	return vec4f(rgb, color.a) * (paint.opacity * coverage);
}
`;

const compositors = new WeakMap();

function compositorFor(device, format) {
	let compositor = compositors.get(device);
	if (compositor) return compositor;
	const module = device.createShaderModule({ code: compositeSource });
	const blend = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
	const pipeline = device.createRenderPipeline({
		layout: 'auto',
		vertex: { module, entryPoint: 'vertex' },
		fragment: {
			module,
			entryPoint: 'fragment',
			targets: [{ format, blend: { color: blend, alpha: blend } }]
		}
	});
	const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
	const placeholder = device.createTexture({
		size: [1, 1],
		format,
		usage: GPUTextureUsage.TEXTURE_BINDING
	});

	// Each pass is submitted before its uniform buffer is reused by the next pass.
	const uniform = device.createBuffer({
		size: 32,
		usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
	});

	compositor = (
		output,
		{ texture = placeholder, mask, rgba, opacity = 1, premultiplied = true }
	) => {
		const color = rgba ?? [0, 0, 0, 0];
		device.queue.writeBuffer(
			uniform,
			0,
			new Float32Array([...color, opacity, Number(!!rgba), Number(premultiplied), Number(!!mask)])
		);
		const bindings = device.createBindGroup({
			layout: pipeline.getBindGroupLayout(0),
			entries: [
				{ binding: 0, resource: sampler },
				{ binding: 1, resource: texture.createView() },
				{ binding: 2, resource: { buffer: uniform } },
				{ binding: 3, resource: (mask ?? placeholder).createView() }
			]
		});
		const encoder = device.createCommandEncoder();
		const pass = encoder.beginRenderPass({
			colorAttachments: [{ view: output.createView(), loadOp: 'load', storeOp: 'store' }]
		});
		pass.setPipeline(pipeline);
		pass.setBindGroup(0, bindings);
		pass.draw(3);
		pass.end();
		device.queue.submit([encoder.finish()]);
	};
	compositors.set(device, compositor);
	return compositor;
}

function clearTexture(device, texture) {
	const encoder = device.createCommandEncoder();
	encoder
		.beginRenderPass({
			colorAttachments: [{ view: texture.createView(), loadOp: 'clear', storeOp: 'store' }]
		})
		.end();
	device.queue.submit([encoder.finish()]);
}

function sampleProperties(layer, time) {
	const { properties = {}, motion } = layer;
	if (!motion) return properties;
	const { property, amplitude, periodMs, min = -Infinity, max = Infinity } = motion;
	const value = (properties[property] ?? 0) + amplitude * Math.sin((time / periodMs) * 2 * Math.PI);
	return {
		...properties,
		[property]: Math.max(min, Math.min(max, value))
	};
}

function colorChannels(color) {
	if (typeof color === 'object') return [color.r, color.g, color.b, color.a ?? 1];
	const channels = color
		.slice(1)
		.match(/../g)
		.map((channel) => parseInt(channel, 16) / 255);
	return [channels[0], channels[1], channels[2], channels[3] ?? 1];
}

async function loadImage(url, signal) {
	const image = new Image();
	const abort = () => image.removeAttribute('src');
	signal?.addEventListener('abort', abort, { once: true });
	image.src = url;
	try {
		await image.decode();
		return image;
	} finally {
		signal?.removeEventListener('abort', abort);
	}
}

async function loadLayer(layer, signal) {
	const maskImage = layer.mask ? await loadImage(layer.mask, signal) : null;
	if (signal?.aborted) return null;
	if (layer.shader) {
		const load = figmaShaderModules[layer.shader];
		if (!load) throw new Error(`Missing vinyl shader ${layer.shader}`);
		return { ...layer, maskImage, module: await load(), state: {} };
	}
	if (layer.kind === 'image') {
		return { ...layer, maskImage, image: await loadImage(layer.image, signal) };
	}
	if (layer.kind === 'solid') return { ...layer, maskImage, rgba: colorChannels(layer.color) };
	throw new Error(`Unsupported vinyl paint ${layer.kind}`);
}

export async function createVinylShaderComposition(device, treatment, signal) {
	if (signal?.aborted) return null;
	const [fills, effects] = await Promise.all([
		Promise.all(treatment.fills.map((layer) => loadLayer(layer, signal))),
		Promise.all((treatment.effects ?? []).map((layer) => loadLayer(layer, signal)))
	]);
	if (signal?.aborted) return null;
	const surface = document.createElement('canvas');
	const context = surface.getContext('webgpu');
	if (!context) return null;
	const format = navigator.gpu.getPreferredCanvasFormat();
	context.configure({ device, format, alphaMode: 'premultiplied' });
	const layers = [...fills, ...effects];
	const direct =
		fills.length === 1 &&
		!effects.length &&
		fills[0].module &&
		!fills[0].maskImage &&
		fills[0].premultiplied &&
		(fills[0].opacity ?? 1) === 1;
	let resources = [];
	const status = { lost: false };
	let destroyed = false;
	let frameNumber = 0;
	let lastTime = 0;
	const frame = {
		input: null,
		output: null,
		renderScale: 1,
		time: 0,
		deltaTime: 0,
		frame: 0,
		mousePosition: { x: 0, y: 0 },
		state: null,
		params: null
	};
	let composite;

	function texture(width, height, usage = 0) {
		return device.createTexture({
			size: [width, height],
			format,
			usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | usage
		});
	}

	function uploadImage(source) {
		const { naturalWidth: width, naturalHeight: height } = source;
		const target = texture(width, height, GPUTextureUsage.COPY_DST);
		device.queue.copyExternalImageToTexture(
			{ source },
			{ texture: target, premultipliedAlpha: true },
			[width, height]
		);
		return target;
	}

	function render(layer, output, input = null) {
		frame.state = layer.state;
		frame.params = sampleProperties(layer, frame.time);
		frame.output = output;
		frame.input = input;
		layer.module.render(device, frame);
	}

	function draw(width, height, time) {
		if (status.lost) return false;
		const resized = surface.width !== width || surface.height !== height;
		if (resized) {
			surface.width = width;
			surface.height = height;
		}
		frame.renderScale = Math.min(width, height) / (treatment.designWidth ?? 481.28);
		frame.time = time;
		frame.deltaTime = Math.max(0, time - lastTime);
		frame.frame = frameNumber++;
		frame.mousePosition.x = width / 2;
		frame.mousePosition.y = height / 2;
		lastTime = time;

		if (direct) {
			render(fills[0], context.getCurrentTexture());
			return;
		}
		if (!resources.length || resized) {
			for (const resource of resources) resource?.destroy();
			resources = [
				texture(width, height),
				effects.length ? texture(width, height) : null,
				fills.some((layer) => layer.module) ? texture(width, height) : null
			];
		}
		let [target, alternate, paintTarget] = resources;
		clearTexture(device, target);
		for (const layer of fills) {
			const opacity = layer.opacity ?? 1;
			const mask = layer.maskTexture;
			if (layer.module) {
				render(layer, paintTarget);
				composite(target, {
					texture: paintTarget,
					mask,
					opacity,
					premultiplied: layer.premultiplied ?? false
				});
			} else if (layer.texture) {
				composite(target, { texture: layer.texture, mask, opacity });
			} else {
				composite(target, { rgba: layer.rgba, mask, opacity, premultiplied: false });
			}
		}
		for (const layer of effects) {
			render(layer, alternate, target);
			[target, alternate] = [alternate, target];
		}

		const output = context.getCurrentTexture();
		clearTexture(device, output);
		composite(output, { texture: target });
	}

	function destroy() {
		if (destroyed) return;
		destroyed = true;
		status.lost = true;
		for (const resource of resources) resource?.destroy();
		for (const layer of layers) {
			layer.texture?.destroy();
			layer.maskTexture?.destroy();
			for (const value of Object.values(layer.state ?? {})) {
				if (value instanceof GPUBuffer || value instanceof GPUTexture) value.destroy();
			}
		}
		resources = [];
		context.unconfigure();
	}

	signal?.addEventListener('abort', destroy, { once: true });
	device.pushErrorScope('validation');
	let error;
	try {
		if (!direct) composite = compositorFor(device, format);
		for (const layer of layers) {
			if (layer.maskImage) layer.maskTexture = uploadImage(layer.maskImage);
			if (layer.module) {
				frame.state = layer.state;
				frame.params = layer.properties ?? {};
				layer.module.setup(device, frame);
			} else if (layer.image) {
				layer.texture = uploadImage(layer.image);
			}
		}
		draw(32, 32, 0);
	} catch (cause) {
		error = cause;
	}
	const validationError = await device.popErrorScope().catch((cause) => cause);
	signal?.removeEventListener('abort', destroy);
	if (destroyed) return null;
	if (error || validationError) {
		destroy();
		throw error ?? new Error(validationError.message);
	}
	device.lost.then(() => {
		status.lost = true;
	});
	frameNumber = 0;
	return { surface, draw, destroy, name: 'figma-composition' };
}
