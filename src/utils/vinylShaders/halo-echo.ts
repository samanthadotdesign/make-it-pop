// @ts-nocheck

// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component: unknown,
  _properties: unknown,
): void {}

export default function Effect() { }
export function setup(device, frame) {
    var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  mouseData: vec4f,
  backgroundColor: vec4f,
  baseColor: vec4f,
  accentColor: vec4f,
  highlightColor: vec4f,
  density: vec4f,
  dotSize: vec4f,
  speed: vec4f,
  pointerResponse: vec4f,
  arcCount: vec4f,
  arcGap: vec4f,
  archHeight: vec4f,
  thickness: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};



@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment fn fs_main(@location(0) outputUv_in: vec2f) -> @location(0) vec4f {
  let time = u.frameData.x;
  let outputUv = outputUv_in;
  let dims = max(u.frameData.yz, vec2f(1.0));
  let inputDims = max(u.inputDimsData.xy, vec2f(1.0));
  let inputTexel = vec2f(1.0) / inputDims;
  let uv = outputUv;
  // texel and aspect are input-relative to match uv. Zoom fills rescale texel
  // alongside their uv redefinition below (see zoomLocal).
  let texel = inputTexel;
  let aspect = inputDims.x / max(inputDims.y, 1.0);
  let mousePx = u.mouseData.xy;
  let mouse = u.mouseData.zw;
  let backgroundColor = u.backgroundColor;
  let baseColor = u.baseColor;
  let accentColor = u.accentColor;
  let highlightColor = u.highlightColor;
  let density = u.density.x;
  let dotSize = u.dotSize.x;
  let speed = u.speed.x;
  let pointerResponse = u.pointerResponse.x;
  let arcCount = u.arcCount.x;
  let arcGap = u.arcGap.x;
  let archHeight = u.archHeight.x;
  let thickness = u.thickness.x;
  let cellSize = max(min(dims.x, dims.y) / max(density, 1.0), 2.0);
  let pixel = uv * dims;
  let cellIndex = floor(pixel / cellSize);
  let cellCenter = (cellIndex + vec2f(0.5)) * cellSize;
  let x = cellCenter.x;
  let y = dims.y - cellCenter.y;
  let animTime = time * 0.001 * (speed / 50.0) * 0.9;
  let centeredMouse = vec2f(dims.x * 0.5, dims.y * 0.5);
  let hasMouse = mousePx.x > 0.0 || mousePx.y > 0.0;
  let activeMouse = select(centeredMouse, vec2f(mousePx.x, dims.y - mousePx.y), hasMouse);
  let hoverAmount = pointerResponse / 100.0;
  let leanX = (activeMouse.x - dims.x * 0.5) * 0.5 * hoverAmount;
  let leanY = (activeMouse.y - dims.y * 0.5) * 0.25 * hoverAmount;
  let count = max(arcCount, 1.0);
  let gapAmount = arcGap / 100.0;
  let heightAmount = archHeight / 100.0;
  let thicknessAmount = thickness / 100.0;
  var intensity = 0.0;
  for (var n = 0; n < 8; n = n + 1) {
    let arcIndex = f32(n);
    if (arcIndex < count) {
      let parallax = 1.0 - 0.6 * arcIndex / count;
      let centerX = dims.x * 0.5 + leanX * parallax;
      let normX = (x - centerX) / max(dims.x * 0.75, 1.0);
      let curveY = dims.y * 0.3 + arcIndex * dims.y * gapAmount + leanY * parallax - normX * normX * dims.y * heightAmount * (1.0 + 0.08 * arcIndex);
      let arcThickness = (40.0 + (1.0 - min(abs(normX), 1.0)) * 25.0) * thicknessAmount;
      let distanceToArc = abs(y - curveY);
      var brightness = max(0.0, 1.0 - distanceToArc / max(arcThickness, 0.001));
      let waveX = sin(x * 0.015 + animTime);
      let waveY = cos(y * 0.02 + animTime);
      brightness = brightness * 0.7 + waveX * waveY * 0.3 * brightness;
      brightness = brightness * max(0.0, 1.0 - pow(abs(normX), 2.5));
      brightness = brightness * (0.45 + 0.55 * (0.5 + 0.5 * sin(animTime * 1.5 - arcIndex * 0.9)));
      intensity = max(intensity, brightness);
    }
  }
  var color = backgroundColor;
  if (intensity > 0.02) {
    let side = cellSize * (dotSize / 100.0) * intensity;
    let delta = abs(pixel - cellCenter);
    let coverage = 1.0 - smoothstep(side * 0.5 - 1.0, side * 0.5 + 1.0, max(delta.x, delta.y));
    var ink = mix(baseColor, accentColor, clamp(pow(intensity, 1.1), 0.0, 1.0));
    ink = mix(ink, highlightColor, smoothstep(0.72, 1.0, intensity));
    color = mix(backgroundColor, ink, coverage * clamp(intensity * 1.6, 0.0, 1.0));
  }
  return color;
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformBuf = device.createBuffer({
        size: 240,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
}
export function render(device, frame) {
    var params = frame.params || {};
    function finiteNumber(value, fallback) {
        var num = Number(value);
        return Number.isFinite(num) ? num : fallback;
    }
    function numberParam(name, fallback) {
        return finiteNumber(params[name], fallback);
    }
    function boolParam(name, fallback) {
        if (typeof params[name] === 'boolean')
            return params[name] ? 1 : 0;
        return fallback ? 1 : 0;
    }
    function selectParam(name, count, fallbackIndex) {
        // A select is a numeric dropdown: params[name] is the chosen option's index.
        var index = Math.round(Number(params[name]));
        return Number.isFinite(index) && index >= 0 && index < count ? index : fallbackIndex;
    }
    function colorParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.r, fallback[0]),
            finiteNumber(value.g, fallback[1]),
            finiteNumber(value.b, fallback[2]),
            finiteNumber(value.a, fallback[3]),
        ];
    }
    function pointParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
        ];
    }
    function pointRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
        ];
    }
    function pointPointLineParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.x2, fallback[2]),
            finiteNumber(value.y2, fallback[3]),
        ];
    }
    function pointAngleRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
            finiteNumber(value.angle, fallback[3]),
        ];
    }
    function colorPointParam(name, fallback) {
        var value = params[name] || {};
        var color = value.color || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            0,
            0,
            finiteNumber(color.r, fallback[2]),
            finiteNumber(color.g, fallback[3]),
            finiteNumber(color.b, fallback[4]),
            finiteNumber(color.a, fallback[5]),
        ];
    }
    function gradientParam(name, fallback) {
        var value = params[name] || {};
        var stops = Array.isArray(value.stops) && value.stops.length > 0 ? value.stops : fallback;
        // Layout: 8 stop colors (rgba), then 8 positions packed 4-per-vec4, then the live count.
        var out = new Array(44).fill(0);
        var count = Math.min(stops.length, 8);
        for (var i = 0; i < count; i++) {
            var stop = stops[i] || {};
            var color = stop.color || {};
            out[i * 4] = finiteNumber(color.r, 0);
            out[i * 4 + 1] = finiteNumber(color.g, 0);
            out[i * 4 + 2] = finiteNumber(color.b, 0);
            out[i * 4 + 3] = finiteNumber(color.a, 1);
            out[32 + i] = finiteNumber(stop.position, 0);
        }
        out[40] = count;
        return out;
    }
    var output = frame.output || {};
    // Keep the authored arc thickness and dot grid at Figma's design scale.
    var scale = Math.max(0.001, finiteNumber(frame.renderScale, 1));
    var width = Math.max(1, finiteNumber(output.width, 1) / scale);
    var height = Math.max(1, finiteNumber(output.height, 1) / scale);
    var time = finiteNumber(frame.time, 0);
    var inputWidth = width;
    var inputHeight = height;
    var mousePosition = frame.mousePosition || {};
    var mouseX = finiteNumber(mousePosition.x, -1) / scale;
    var mouseY = finiteNumber(mousePosition.y, -1) / scale;
    device.queue.writeBuffer(frame.state.uniformBuf, 0, new Float32Array([
        time, width, height, 0,
        inputWidth, inputHeight, 0, 0,
        mouseX, mouseY, mouseX / width, mouseY / height,
        ...colorParam("backgroundColor", [0, 0, 0, 1]),
        ...colorParam("baseColor", [0, 0, 0, 1]),
        ...colorParam("accentColor", [1, 0.784314, 0, 1]),
        ...colorParam("highlightColor", [1, 1, 1, 1]),
        numberParam("density", 240), 0, 0, 0,
        numberParam("dotSize", 64), 0, 0, 0,
        numberParam("speed", 50), 0, 0, 0,
        numberParam("pointerResponse", 20), 0, 0, 0,
        numberParam("arcCount", 4), 0, 0, 0,
        numberParam("arcGap", 8), 0, 0, 0,
        numberParam("archHeight", 32), 0, 0, 0,
        numberParam("thickness", 206), 0, 0, 0,
    ]));
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: frame.state.uniformBuf } },
        ],
    });
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    "backgroundColor": {
        type: "color",
        label: "Background color",
        defaultValue: { "r": 0, "g": 0, "b": 0, "a": 1 },
    },
    "baseColor": {
        type: "color",
        label: "Base color",
        defaultValue: { "r": 0, "g": 0, "b": 0, "a": 1 },
    },
    "accentColor": {
        type: "color",
        label: "Accent color",
        defaultValue: { "r": 1, "g": 0.784314, "b": 0, "a": 1 },
    },
    "highlightColor": {
        type: "color",
        label: "Highlight color",
        defaultValue: { "r": 1, "g": 1, "b": 1, "a": 1 },
    },
    "density": {
        type: "number",
        label: "Density",
        defaultValue: 240,
        control: "slider",
        min: 40,
        max: 320,
        step: 1,
    },
    "dotSize": {
        type: "number",
        label: "Dot size",
        defaultValue: 64,
        control: "slider",
        min: 20,
        max: 400,
        step: 1,
        unit: "%",
    },
    "speed": {
        type: "number",
        label: "Speed",
        defaultValue: 50,
        control: "slider",
        min: 0,
        max: 100,
        step: 1,
    },
    "pointerResponse": {
        type: "number",
        label: "Pointer response",
        defaultValue: 20,
        control: "slider",
        min: 0,
        max: 200,
        step: 1,
        unit: "%",
    },
    "arcCount": {
        type: "number",
        label: "Halo count",
        defaultValue: 4,
        control: "slider",
        min: 1,
        max: 8,
        step: 1,
    },
    "arcGap": {
        type: "number",
        label: "Halo gap",
        defaultValue: 8,
        control: "slider",
        min: 2,
        max: 30,
        step: 1,
        unit: "%",
    },
    "archHeight": {
        type: "number",
        label: "Halo height",
        defaultValue: 32,
        control: "slider",
        min: 0,
        max: 300,
        step: 1,
        unit: "%",
    },
    "thickness": {
        type: "number",
        label: "Thickness",
        defaultValue: 206,
        control: "slider",
        min: 20,
        max: 400,
        step: 1,
        unit: "%",
    },
});

export const manifest = {
  "version": 2,
  "name": "Halo Echo",
  "isAnimated": true,
  "usesMouse": true
}
