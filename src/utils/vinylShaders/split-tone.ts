// @ts-nocheck
// Split tone · Figma source version 350218db649b71371e64b42ca9f8a0890c1a32e1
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
  highlightColor: vec4f,
  highlightStrength: vec4f,
  shadowColor: vec4f,
  shadowStrength: vec4f,
  balance: vec4f,
  softness: vec4f,
  preserveLuminance: vec4f,
  overallMix: vec4f,
  animation: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var inputTex: texture_2d<f32>;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

fn sampleInput(p: vec2f) -> vec4f {
  return textureSampleLevel(inputTex, samp, clamp(p, vec2f(0.0), vec2f(1.0)), 0.0);
}

// Like sampleInput but returns transparent (premultiplied zero) outside the
// input rect instead of repeating the edge texel.
fn sampleInputOrZero(p: vec2f) -> vec4f {
  let inside = step(vec2f(0.0), p) * step(p, vec2f(1.0));
  return sampleInput(p) * (inside.x * inside.y);
}



// Small rotations around the neutral axis keep the selected split-tone identity.
fn cycleTint(rgb: vec3f, angle: f32) -> vec3f {
  let axis = vec3f(0.577350269);
  let c = cos(angle);
  return clamp(rgb * c + cross(axis, rgb) * sin(angle) + axis * dot(axis, rgb) * (1.0 - c), vec3f(0.0), vec3f(1.0));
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
  var highlightColor = u.highlightColor;
  let highlightStrength = u.highlightStrength.x;
  var shadowColor = u.shadowColor;
  let shadowStrength = u.shadowStrength.x;
  let balance = u.balance.x;
  let softness = u.softness.x;
  let preserveLuminance = u.preserveLuminance.x >= 0.5;
  let overallMix = u.overallMix.x;
  let animated = u.animation.x >= 0.5;
  if (animated) {
    let shift = clamp(u.animation.y, 0.0, 1.0) * 0.65;
    highlightColor = vec4f(cycleTint(highlightColor.rgb, sin(time) * shift), highlightColor.a);
    shadowColor = vec4f(cycleTint(shadowColor.rgb, -sin(time + 0.7) * shift), shadowColor.a);
  }
  let inputColor = sampleInput(uv);
  // Grade unassociated RGB, then restore the exact source coverage.
  let original = clamp(inputColor.rgb / max(inputColor.a, 0.000001), vec3f(0.0), vec3f(1.0));
  let weights = vec3f(0.2126, 0.7152, 0.0722);
  let luminance = dot(original, weights);
  // Positive balance gives the warm highlights more of the tonal range.
  let midpoint = 0.5 - clamp(balance, -100.0, 100.0) * 0.0035;
  let width = mix(0.025, 0.5, clamp(softness, 0.0, 1.0));
  let highlights = smoothstep(midpoint - width, midpoint + width, luminance);
  let h = highlights * clamp(highlightStrength * highlightColor.a, 0.0, 1.0) * 0.65;
  let s = (1.0 - highlights) * clamp(shadowStrength * shadowColor.a, 0.0, 1.0) * 0.65;
  var graded = original * (1.0 - h - s) + highlightColor.rgb * h + shadowColor.rgb * s;
  if (preserveLuminance) {
    // Keep luminance exact, reducing chroma only when needed to fit gamut.
    let chroma = graded - vec3f(dot(graded, weights));
    var gamut = 1.0;
    for (var channel = 0; channel < 3; channel = channel + 1) {
      let c = chroma[channel];
      if (c > 0.000001) {
        gamut = min(gamut, (1.0 - luminance) / c);
      } else if (c < -0.000001) {
        gamut = min(gamut, luminance / -c);
      }
    }
    graded = vec3f(luminance) + chroma * clamp(gamut, 0.0, 1.0);
  }
  if (animated) {
    // Distances in height-normalized space keep the moving pool round at any aspect.
    let lightCenter = vec2f(0.5 + 0.32 * cos(time), 0.5 + 0.3 * sin(time));
    let offset = (uv - lightCenter) * vec2f(aspect, 1.0);
    let pool = exp(-dot(offset, offset) * 3.5);
    let stops = clamp(u.animation.z, 0.0, 1.0) * (0.85 * (pool - 0.4) + 0.18 * sin(time));
    let gain = exp2(stops);
    // Bounded exposure curve: preserve endpoints and texture without hard clipping.
    graded = graded * gain / (vec3f(1.0) + graded * (gain - 1.0));
  }
  let result = vec4f(graded * inputColor.a, inputColor.a);
  return mix(inputColor, result, clamp(overallMix, 0.0, 1.0));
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
    size: 176,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  frame.state.sampler = device.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge',
  })

  frame.state.placeholder = device.createTexture({
    size: [1, 1, 1],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
  device.queue.writeTexture(
    { texture: frame.state.placeholder },
    new Uint8Array([0, 0, 0, 0]),
    { bytesPerRow: 4 },
    { width: 1, height: 1, depthOrArrayLayers: 1 },
  )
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
  var width = Math.max(1, finiteNumber(output.physicalWidth, finiteNumber(output.width, 1)))
  var height = Math.max(1, finiteNumber(output.physicalHeight, finiteNumber(output.height, 1)))
  var time = finiteNumber(frame.time, 0) * 0.001 * (Math.PI * 2 / 24) * Math.max(0, Math.min(3, numberParam("animationSpeed", 1)))
  var inputWidth = width
  var inputHeight = height

  device.queue.writeBuffer(
    frame.state.uniformBuf,
    0,
    new Float32Array([
      time, width, height, 0,
      inputWidth, inputHeight, 0, 0,
      ...colorParam("highlightColor", [1,0,0.75,1]),
      numberParam("highlightStrength", 0.5), 0, 0, 0,
      ...colorParam("shadowColor", [0,0.85,1,1]),
      numberParam("shadowStrength", 0.45), 0, 0, 0,
      numberParam("balance", 0), 0, 0, 0,
      numberParam("softness", 0.5), 0, 0, 0,
      boolParam("preserveLuminance", true), 0, 0, 0,
      numberParam("overallMix", 1), 0, 0, 0,
      boolParam("animationEnabled", true), numberParam("colourShiftAmount", 0.65), numberParam("lightingAmount", 0.35), 0,
    ]),
  )

  var inputView = frame.input != null
    ? frame.input.createView()
    : frame.state.placeholder.createView()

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
      { binding: 1, resource: frame.state.sampler },
      { binding: 2, resource: inputView },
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
  "animationEnabled": {
    type: "boolean",
    label: "Animate",
    defaultValue: true,
  },
  "animationSpeed": {
    type: "number",
    label: "Animation speed",
    defaultValue: 1,
    control: "slider",
    min: 0,
    max: 3,
    step: 0.05,
  },
  "colourShiftAmount": {
    type: "number",
    label: "Colour shift amount",
    defaultValue: 0.65,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "lightingAmount": {
    type: "number",
    label: "Lighting amount",
    defaultValue: 0.35,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "highlightColor": {
    type: "color",
    label: "Highlight colour",
    defaultValue: {"r":1,"g":0,"b":0.75,"a":1},
  },
  "highlightStrength": {
    type: "number",
    label: "Highlight strength",
    defaultValue: 0.5,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "shadowColor": {
    type: "color",
    label: "Shadow colour",
    defaultValue: {"r":0,"g":0.85,"b":1,"a":1},
  },
  "shadowStrength": {
    type: "number",
    label: "Shadow strength",
    defaultValue: 0.45,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "balance": {
    type: "number",
    label: "Tonal balance",
    defaultValue: 0,
    control: "slider",
    min: -100,
    max: 100,
    step: 1,
  },
  "softness": {
    type: "number",
    label: "Transition softness",
    defaultValue: 0.5,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "preserveLuminance": {
    type: "boolean",
    label: "Preserve luminance",
    defaultValue: true,
  },
  "overallMix": {
    type: "number",
    label: "Mix",
    defaultValue: 1,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
})
