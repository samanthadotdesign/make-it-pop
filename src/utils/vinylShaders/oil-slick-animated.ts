// @ts-nocheck
// Oil-slick sheen · Figma source version abb17a3525ada4903a6c9db92fcc5411863905f9
// Figma uses defineProperties in the editor to describe controls.
// The app supplies those values directly to render().
function defineProperties(_component: unknown, _properties: unknown): void {}


export default function Effect() {}

export function setup(device, frame) {
  var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  baseColor: vec4f,
  rainbow_c0: vec4f,
  rainbow_c1: vec4f,
  rainbow_c2: vec4f,
  rainbow_c3: vec4f,
  rainbow_c4: vec4f,
  rainbow_c5: vec4f,
  rainbow_c6: vec4f,
  rainbow_c7: vec4f,
  rainbow_pos0: vec4f,
  rainbow_pos1: vec4f,
  rainbow_count: vec4f,
  sheenIntensity: vec4f,
  saturation: vec4f,
  bandScale: vec4f,
  bandWidth: vec4f,
  distortion: vec4f,
  sheenPosition: vec4f,
  angle: vec4f,
  grainAmount: vec4f,
  grainSize: vec4f,
  highlightBrightness: vec4f,
  highlightSharpness: vec4f,
  patternSeed: vec4f,
  bandSoftness: vec4f,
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

fn rainbowStopPos(i: u32) -> f32 {
  let lane = i & 3u;
  if (i < 4u) { return u.rainbow_pos0[lane]; }
  return u.rainbow_pos1[lane];
}

fn rainbowRamp(t: f32) -> vec4f {
  var colors = array<vec4f, 8>(u.rainbow_c0, u.rainbow_c1, u.rainbow_c2, u.rainbow_c3, u.rainbow_c4, u.rainbow_c5, u.rainbow_c6, u.rainbow_c7);
  let n = u32(u.rainbow_count.x);
  if (n == 0u) { return vec4f(0.0); }
  if (n == 1u || t <= rainbowStopPos(0u)) { return colors[0]; }
  let last = n - 1u;
  if (t >= rainbowStopPos(last)) { return colors[last]; }
  for (var i = 0u; i < last; i = i + 1u) {
    let p1 = rainbowStopPos(i + 1u);
    if (t <= p1) {
      let p0 = rainbowStopPos(i);
      return mix(colors[i], colors[i + 1u], (t - p0) / max(p1 - p0, 1e-5));
    }
  }
  return colors[last];
}

fn hashOil(p: vec2f) -> f32 {

  var h = fract(vec3f(p.xyx) * 0.1031);

  h = h + dot(h, h.yzx + 33.33);

  return fract((h.x + h.y) * h.z);

}

fn noiseOil(p: vec2f) -> f32 {

  let cell = floor(p);

  let f = fract(p);

  let w = f * f * (3.0 - 2.0 * f);

  return mix(mix(hashOil(cell), hashOil(cell + vec2f(1.0, 0.0)), w.x), mix(hashOil(cell + vec2f(0.0, 1.0)), hashOil(cell + vec2f(1.0, 1.0)), w.x), w.y);

}

fn fbmOil(p: vec2f) -> f32 {

  var q = p;

  var v = 0.0;

  var amp = 0.54;

  for (var i = 0; i < 4; i = i + 1) {

    v = v + amp * noiseOil(q);

    q = vec2f(0.8 * q.x - 0.6 * q.y, 0.6 * q.x + 0.8 * q.y) * 2.07 + vec2f(7.1, 3.7);

    amp = amp * 0.47;

  }

  return v;

}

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
  let baseColor = u.baseColor;
  let sheenIntensity = u.sheenIntensity.x;
  let saturation = u.saturation.x;
  let bandScale = u.bandScale.x;
  let bandWidth = u.bandWidth.x;
  let distortion = u.distortion.x;
  let sheenPosition = u.sheenPosition.xy;
  let angle = u.angle.x;
  let grainAmount = u.grainAmount.x;
  let grainSize = u.grainSize.x;
  let highlightBrightness = u.highlightBrightness.x;
  let highlightSharpness = u.highlightSharpness.x;
  let patternSeed = u.patternSeed.x;
  let p = (uv - sheenPosition / 100.0) * dims / min(dims.x, dims.y);
  let theta = angle * 0.01745329252;
  let q = vec2f(cos(theta) * p.x + sin(theta) * p.y, -sin(theta) * p.x + cos(theta) * p.y) / bandScale;
  let seedOffset = vec2f(patternSeed * 1.713, patternSeed * 0.971);
  // Drift only the warp fields along a closed path that starts at zero.
  let drift = 0.13 * vec2f(sin(time), cos(time) - 1.0);
  let warp = vec2f(fbmOil(q * 2.1 + seedOffset + drift), fbmOil(q * 2.3 + seedOffset + vec2f(21.7, 9.3) + vec2f(-drift.y, drift.x))) - 0.46;
  let folded = q + warp * distortion * 1.25;
  let flow = folded.y + 0.19 * sin(folded.x * 3.9 + patternSeed * 0.37) + 0.095 * sin(folded.x * 8.1 - folded.y * 2.4);
  let thickness = flow * 4.6 + fbmOil(folded * 4.7 + seedOffset) * distortion * 0.9;
  let ribbon = exp(-pow(abs(flow + 0.055) / 0.48, 2.0));
  let brokenLight = smoothstep(0.18, 0.72, fbmOil(q * 2.8 + seedOffset + vec2f(17.0, 4.0)));
  // Broad surface reflection replaces the narrow, near-black ribbon gate.
  let envelope = (0.55 + 0.45 * ribbon) * (0.78 + 0.22 * brokenLight);
  let sharpPower = mix(3.0, 48.0, highlightSharpness);
  // Gaussian convolution of the periodic COLOR and lighting, not the phase
  // itself: averaging phase would leave its crisp palette boundaries intact.
  // Local phase slope converts a point-space blur radius to phase-space width.
  // The warp/FBM is evaluated once; only the inexpensive band field is sampled.
  let softness = clamp(u.bandSoftness.x, 0.0, 1.0);
  let phaseSlope = length(vec2f(dpdx(thickness), dpdy(thickness))) * u.frameData.w;
  let radiusPt = mix(1.5, 7.0, softness);
  let phaseFloor = mix(0.012, 0.045, softness);
  let sigma = min(sqrt(phaseFloor * phaseFloor + pow(phaseSlope * radiusPt, 2.0)), 0.16);
  var softenedReflection = vec3f(0.0);
  var softenedBands = 0.0;
  var totalWeight = 0.0;
  for (var tap = 0; tap < 9; tap = tap + 1) {
    let offset = (f32(tap) - 4.0) * 0.625;
    let weight = exp(-0.5 * offset * offset);
    let film = thickness + offset * sigma;
    // Keep the richer editable palette, including older instance ramp values.
    let palette = pow(max(rainbowRamp(fract(film + 0.29)).rgb, vec3f(0.0)), vec3f(0.82));
    let luma = dot(palette, vec3f(0.2126, 0.7152, 0.0722));
    let tint = max(mix(vec3f(luma), palette, saturation), vec3f(0.0));
    let wave = 0.5 + 0.5 * cos(film * 6.2831853);
    let bands = smoothstep(-0.20, 1.0 - bandWidth * 0.65, wave);
    let trough = mix(0.20, 1.0, smoothstep(0.015, 0.22, wave));
    let edge = pow(0.5 + 0.5 * cos((film - 0.12) * 6.2831853), sharpPower);
    softenedReflection = softenedReflection + weight * tint * trough * (0.62 + 0.38 * bands + highlightBrightness * edge * 0.30);
    softenedBands = softenedBands + weight * bands;
    totalWeight = totalWeight + weight;
  }
  let grainCoord = uv * dims / max(grainSize, 0.3);
  let grain = noiseOil(grainCoord + seedOffset * 13.0) * 2.0 - 1.0;
  let etched = hashOil(floor(grainCoord * vec2f(1.0, 0.55)) + seedOffset) * 2.0 - 1.0;
  let grit = grain * 0.7 + etched * 0.3;
  let darkMetal = baseColor.rgb * (1.0 + grainAmount * grit * 1.5) + vec3f(grainAmount * 0.012 * (grit + 0.4));
  let reflection = softenedReflection / totalWeight * sheenIntensity * envelope;
  let satin = vec3f(0.045, 0.041, 0.037) * sheenIntensity * envelope * softenedBands / totalWeight;
  // Fine etched modulation stays visible without blackening the colored fields.
  let lit = max(darkMetal + (reflection + satin) * (1.0 + grainAmount * grit * 0.30), vec3f(0.0));
  let color = lit / (vec3f(1.0) + lit * 0.22);
  return vec4f(color, 1.0);
}
`
  frame.state.module = device.createShaderModule({ code: wgsl })
  frame.state.pipeline = null
  frame.state.pipelineFormat = null

  frame.state.quad = device.createBuffer({
    size: 6 * 4 * 4,
    usage: GPUBufferUsage.VERTEX,
    mappedAtCreation: true,
  })
  new Float32Array(frame.state.quad.getMappedRange()).set([
    -1, -1,   0, 1,
     1, -1,   1, 1,
    -1,  1,   0, 0,
    -1,  1,   0, 0,
     1, -1,   1, 1,
     1,  1,   1, 0,
  ])
  frame.state.quad.unmap()

  frame.state.uniformBuf = device.createBuffer({
    size: 432,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
}

export function render(device, frame) {
  var params = frame.params || {}
  function finiteNumber(value, fallback) {
    var num = Number(value)
    return Number.isFinite(num) ? num : fallback
  }
  function numberParam(name, fallback) {
    return finiteNumber(params[name], fallback)
  }
  function boolParam(name, fallback) {
    if (typeof params[name] === 'boolean') return params[name] ? 1 : 0
    return fallback ? 1 : 0
  }
  function selectParam(name, count, fallbackIndex) {
    // A select is a numeric dropdown: params[name] is the chosen option's index.
    var index = Math.round(Number(params[name]))
    return Number.isFinite(index) && index >= 0 && index < count ? index : fallbackIndex
  }
  function colorParam(name, fallback) {
    var value = params[name] || {}
    return [
      finiteNumber(value.r, fallback[0]),
      finiteNumber(value.g, fallback[1]),
      finiteNumber(value.b, fallback[2]),
      finiteNumber(value.a, fallback[3]),
    ]
  }
  function pointParam(name, fallback) {
    var value = params[name] || {}
    return [
      finiteNumber(value.x, fallback[0]),
      finiteNumber(value.y, fallback[1]),
    ]
  }
  function pointRadiusParam(name, fallback) {
    var value = params[name] || {}
    return [
      finiteNumber(value.x, fallback[0]),
      finiteNumber(value.y, fallback[1]),
      finiteNumber(value.radius, fallback[2]),
    ]
  }
  function pointPointLineParam(name, fallback) {
    var value = params[name] || {}
    return [
      finiteNumber(value.x, fallback[0]),
      finiteNumber(value.y, fallback[1]),
      finiteNumber(value.x2, fallback[2]),
      finiteNumber(value.y2, fallback[3]),
    ]
  }
  function pointAngleRadiusParam(name, fallback) {
    var value = params[name] || {}
    return [
      finiteNumber(value.x, fallback[0]),
      finiteNumber(value.y, fallback[1]),
      finiteNumber(value.radius, fallback[2]),
      finiteNumber(value.angle, fallback[3]),
    ]
  }
  function colorPointParam(name, fallback) {
    var value = params[name] || {}
    var color = value.color || {}
    return [
      finiteNumber(value.x, fallback[0]),
      finiteNumber(value.y, fallback[1]),
      0,
      0,
      finiteNumber(color.r, fallback[2]),
      finiteNumber(color.g, fallback[3]),
      finiteNumber(color.b, fallback[4]),
      finiteNumber(color.a, fallback[5]),
    ]
  }
  function gradientParam(name, fallback) {
    var value = params[name] || {}
    var stops = Array.isArray(value.stops) && value.stops.length > 0 ? value.stops : fallback
    // Layout: 8 stop colors (rgba), then 8 positions packed 4-per-vec4, then the live count.
    var out = new Array(44).fill(0)
    var count = Math.min(stops.length, 8)
    for (var i = 0; i < count; i++) {
      var stop = stops[i] || {}
      var color = stop.color || {}
      out[i * 4] = finiteNumber(color.r, 0)
      out[i * 4 + 1] = finiteNumber(color.g, 0)
      out[i * 4 + 2] = finiteNumber(color.b, 0)
      out[i * 4 + 3] = finiteNumber(color.a, 1)
      out[32 + i] = finiteNumber(stop.position, 0)
    }
    out[40] = count
    return out
  }

  var output = frame.output || {}
  var renderScale = Math.max(0.001, finiteNumber(frame.renderScale, 1))
  var width = Math.max(1, finiteNumber(output.physicalWidth, finiteNumber(output.width, 1)) / renderScale)
  var height = Math.max(1, finiteNumber(output.physicalHeight, finiteNumber(output.height, 1)) / renderScale)
  var time = (finiteNumber(frame.time, 0) % 10000) * (2 * Math.PI / 10000)
  var inputWidth = width
  var inputHeight = height

  device.queue.writeBuffer(
    frame.state.uniformBuf,
    0,
    new Float32Array([
      time, width, height, renderScale,
      inputWidth, inputHeight, 0, 0,
      ...colorParam("baseColor", [0.037,0.033,0.031,1]),
      ...gradientParam("rainbow", [{"position":0,"color":{"r":0.34,"g":0.12,"b":0.055,"a":1}},{"position":0.16,"color":{"r":0.65,"g":0.32,"b":0.11,"a":1}},{"position":0.31,"color":{"r":0.51,"g":0.15,"b":0.33,"a":1}},{"position":0.46,"color":{"r":0.21,"g":0.12,"b":0.46,"a":1}},{"position":0.61,"color":{"r":0.04,"g":0.48,"b":0.58,"a":1}},{"position":0.76,"color":{"r":0.19,"g":0.49,"b":0.22,"a":1}},{"position":0.9,"color":{"r":0.79,"g":0.61,"b":0.21,"a":1}},{"position":1,"color":{"r":0.34,"g":0.12,"b":0.055,"a":1}}]),
      numberParam("sheenIntensity", 1.1), 0, 0, 0,
      numberParam("saturation", 1.05), 0, 0, 0,
      numberParam("bandScale", 1), 0, 0, 0,
      numberParam("bandWidth", 0.8), 0, 0, 0,
      numberParam("distortion", 0.75), 0, 0, 0,
      ...pointParam("sheenPosition", [46,47]), 0, 0,
      numberParam("angle", -32), 0, 0, 0,
      numberParam("grainAmount", 0.43), 0, 0, 0,
      numberParam("grainSize", 0.75), 0, 0, 0,
      numberParam("highlightBrightness", 0.72), 0, 0, 0,
      numberParam("highlightSharpness", 0.62), 0, 0, 0,
      numberParam("patternSeed", 8), 0, 0, 0,
      numberParam("bandSoftness", 0.7), 0, 0, 0,
    ]),
  )

  var outputFormat = frame.output.format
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
    })
    frame.state.pipelineFormat = outputFormat
  }

  var bindGroup = device.createBindGroup({
    layout: frame.state.pipeline.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: frame.state.uniformBuf } },
    ],
  })

  var encoder = device.createCommandEncoder()
  var pass = encoder.beginRenderPass({
    colorAttachments: [{
      view: frame.output.createView(),
      loadOp: 'clear',
      clearValue: { r: 0, g: 0, b: 0, a: 0 },
      storeOp: 'store',
    }],
  })
  pass.setPipeline(frame.state.pipeline)
  pass.setBindGroup(0, bindGroup)
  pass.setVertexBuffer(0, frame.state.quad)
  pass.draw(6)
  pass.end()
  device.queue.submit([encoder.finish()])
}

defineProperties(Effect, {
  "baseColor": {
    type: "color",
    label: "Base color",
    defaultValue: {"r":0.037,"g":0.033,"b":0.031,"a":1},
  },
  "rainbow": {
    type: "gradient",
    label: "Rainbow color ramp",
    defaultValue: {"stops":[{"position":0,"color":{"r":0.34,"g":0.12,"b":0.055,"a":1}},{"position":0.16,"color":{"r":0.65,"g":0.32,"b":0.11,"a":1}},{"position":0.31,"color":{"r":0.51,"g":0.15,"b":0.33,"a":1}},{"position":0.46,"color":{"r":0.21,"g":0.12,"b":0.46,"a":1}},{"position":0.61,"color":{"r":0.04,"g":0.48,"b":0.58,"a":1}},{"position":0.76,"color":{"r":0.19,"g":0.49,"b":0.22,"a":1}},{"position":0.9,"color":{"r":0.79,"g":0.61,"b":0.21,"a":1}},{"position":1,"color":{"r":0.34,"g":0.12,"b":0.055,"a":1}}]},
  },
  "sheenIntensity": {
    type: "number",
    label: "Sheen intensity",
    defaultValue: 1.1,
    control: "slider",
    min: 0,
    max: 2,
    step: 0.01,
  },
  "saturation": {
    type: "number",
    label: "Color saturation",
    defaultValue: 1.05,
    control: "slider",
    min: 0,
    max: 2,
    step: 0.01,
  },
  "bandScale": {
    type: "number",
    label: "Band scale",
    defaultValue: 1,
    control: "slider",
    min: 0.25,
    max: 4,
    step: 0.01,
  },
  "bandWidth": {
    type: "number",
    label: "Band width",
    defaultValue: 0.8,
    control: "slider",
    min: 0.1,
    max: 1,
    step: 0.01,
  },
  "distortion": {
    type: "number",
    label: "Distortion",
    defaultValue: 0.75,
    control: "slider",
    min: 0,
    max: 2,
    step: 0.01,
  },
  "sheenPosition": {
    type: "point",
    label: "Sheen position",
    defaultValue: {"x":46,"y":47},
    control: "point",
    mode: "canvas_and_ui",
    unit: "%",
  },
  "angle": {
    type: "number",
    label: "Angle",
    defaultValue: -32,
    control: "slider",
    min: -180,
    max: 180,
    step: 1,
    unit: "°",
  },
  "grainAmount": {
    type: "number",
    label: "Grain amount",
    defaultValue: 0.43,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "grainSize": {
    type: "number",
    label: "Grain size",
    defaultValue: 0.75,
    control: "slider",
    min: 0.3,
    max: 4,
    step: 0.05,
  },
  "highlightBrightness": {
    type: "number",
    label: "Highlight brightness",
    defaultValue: 0.72,
    control: "slider",
    min: 0,
    max: 2,
    step: 0.01,
  },
  "highlightSharpness": {
    type: "number",
    label: "Highlight sharpness",
    defaultValue: 0.62,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "patternSeed": {
    type: "number",
    label: "Pattern seed",
    defaultValue: 8,
    control: "slider",
    min: 0,
    max: 100,
    step: 1,
  },
  "bandSoftness": {
    type: "number",
    label: "Band softness",
    defaultValue: 0.7,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
})
