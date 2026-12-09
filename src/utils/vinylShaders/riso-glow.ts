// @ts-nocheck
// Riso glow · Figma source version c33ec721d00685b85ab16bdc6f2e9fff3f3d2911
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
  blobPhase: vec4f,
  colourPhase: vec4f,
  grainPhase: vec4f,
  transform: vec4f,
  texture: vec4f,
  zoom: vec4f,
  gc0: vec4f, gc1: vec4f, gc2: vec4f, gc3: vec4f,
  gc4: vec4f, gc5: vec4f, gc6: vec4f, gc7: vec4f,
  gp0: vec4f, gp1: vec4f,
  gradMeta: vec4f,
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

fn hash2(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

fn grain(px: vec2f, amount: f32) -> f32 {
  let seed = hash2(px);
  return (seed - 0.5) * amount;
}

fn getGradColor(index: i32) -> vec4f {
  switch(index) {
    case 0: { return u.gc0; }
    case 1: { return u.gc1; }
    case 2: { return u.gc2; }
    case 3: { return u.gc3; }
    case 4: { return u.gc4; }
    case 5: { return u.gc5; }
    case 6: { return u.gc6; }
    case 7: { return u.gc7; }
    default: { return u.gc0; }
  }
}

fn getGradPos(index: i32) -> f32 {
  switch(index) {
    case 0: { return u.gp0.x; }
    case 1: { return u.gp0.y; }
    case 2: { return u.gp0.z; }
    case 3: { return u.gp0.w; }
    case 4: { return u.gp1.x; }
    case 5: { return u.gp1.y; }
    case 6: { return u.gp1.z; }
    case 7: { return u.gp1.w; }
    default: { return 0.0; }
  }
}

fn sampleGradient(t: f32) -> vec4f {
  let count = i32(u.gradMeta.x);
  if (count <= 0) {
    return vec4f(0.95, 0.35, 0.6, 1.0);
  }
  if (count == 1) {
    return getGradColor(0);
  }
  let ct = clamp(t, 0.0, 1.0);
  for (var i = 0; i < 7; i++) {
    if (i >= count - 1) { break; }
    let p0 = getGradPos(i);
    let p1 = getGradPos(i + 1);
    if (ct <= p1 || i == count - 2) {
      let segT = clamp((ct - p0) / max(p1 - p0, 0.001), 0.0, 1.0);
      return mix(getGradColor(i), getGradColor(i + 1), segT);
    }
  }
  return getGradColor(count - 1);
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
  let uvRaw = outputUv;
  let aspect = inputDims.x / max(inputDims.y, 1.0);

  // Three independent phase controls
  let blobPhase = u.blobPhase.x;
  let colourPhase = u.colourPhase.x;
  let grainPhase = u.grainPhase.x;

  let transform = u.transform;
  let texture = u.texture.x;
  let zoom = u.zoom.x;
  let uv = (uvRaw - vec2f(0.5)) / zoom + vec2f(0.5);
  let texel = inputTexel / zoom;
  let TAU = 6.2831853;

  // Map each phase slider (0-100) to radians (0-TAU)
  let tBlob = blobPhase / 100.0 * TAU;
  let tColour = colourPhase / 100.0 * TAU;
  let tGrain = grainPhase / 100.0 * TAU;

  // Transform controls: origin in UV, scale from radius, flow angle
  let origin = transform.xy / 100.0;
  let scale = max(transform.z / 100.0, 0.01);
  let flowAngle = transform.w * 0.01745329;
  let cosA = cos(flowAngle);
  let sinA = sin(flowAngle);
  let uvRel = (uv - origin) * vec2f(aspect, 1.0);
  let uvWarp = vec2f(uvRel.x * cosA - uvRel.y * sinA, uvRel.x * sinA + uvRel.y * cosA);
  let p = uvWarp / scale;

  // Layered sinusoidal blobs — driven by blobPhase
  let blob1 = sin(p.x * 3.0 + tBlob) * cos(p.y * 2.0 + tBlob * 2.0) * 0.5 + 0.5;
  let blob2 = sin(p.x * 2.0 - tBlob * 3.0 + 1.5) * cos(p.y * 4.0 + tBlob) * 0.5 + 0.5;
  let blob3 = cos(p.x * 5.0 + tBlob * 2.0) * sin(p.y * 3.0 - tBlob * 4.0 + 0.8) * 0.5 + 0.5;
  let blob4 = sin((p.x + p.y) * 2.0 + tBlob * 3.0) * 0.5 + 0.5;
  let blobSum = (blob1 * 0.35 + blob2 * 0.3 + blob3 * 0.2 + blob4 * 0.15);

  // Texture slider drives grain amount and glow intensity
  let texT = texture / 100.0;
  let grainAmt = texT * 0.6;
  let glowIntensity = mix(0.0, 4.0, texT * texT);

  // Glow blooms the blobs
  let glowExp = max(0.15, 1.0 / (1.0 + glowIntensity));
  let glowed = pow(clamp(blobSum, 0.0, 1.0), glowExp);

  // Sample gradient ramp — colourPhase shifts the sampling position to cycle colours
  let gradT = fract(blobSum + tColour / TAU);
  let gradColor = sampleGradient(gradT);
  let baseRgb = vec3f(gradColor.r, gradColor.g, gradColor.b);

  let tinted = baseRgb * glowed;

  // Bloom: bright core from glow
  let bloom = glowed * glowed * glowIntensity * 0.3;
  let rgb = clamp(tinted + baseRgb * bloom, vec3f(0.0), vec3f(1.0));

  // Riso grain — grainPhase shifts the noise seed so the stipple pattern animates
  let px = uv * dims;
  let grainOffset = vec2f(sin(tGrain) * 137.0, cos(tGrain) * 241.0);
  let g = grain(px + grainOffset, grainAmt);
  let finalRgb = clamp(rgb + g, vec3f(0.0), vec3f(1.0));

  // Premultiplied alpha output using gradient alpha
  let a = gradColor.a;
  return vec4f(finalRgb * a, a);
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
    size: 304,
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
  var width = Math.max(1, finiteNumber(output.width, 1))
  var height = Math.max(1, finiteNumber(output.height, 1))
  var time = finiteNumber(frame.time, 0)
  var inputWidth = width
  var inputHeight = height

  var grad = gradientParam("colours", [
    { position: 0, color: { r: 0.95, g: 0.35, b: 0.6, a: 1 } },
    { position: 0.5, color: { r: 0.3, g: 0.6, b: 0.95, a: 1 } },
    { position: 1, color: { r: 0.95, g: 0.85, b: 0.3, a: 1 } },
  ])

  device.queue.writeBuffer(
    frame.state.uniformBuf,
    0,
    new Float32Array([
      time, width, height, 0,
      inputWidth, inputHeight, 0, 0,
      numberParam("blobPhase", 0), 0, 0, 0,
      numberParam("colourPhase", 0), 0, 0, 0,
      numberParam("grainPhase", 0), 0, 0, 0,
      ...pointAngleRadiusParam("transform", [50, 50, 30, 0]),
      numberParam("texture", 50), 0, 0, 0,
      numberParam("zoom", 1), 0, 0, 0,
      ...grad,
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
  "blobPhase": {
    type: "number",
    label: "Blob Phase",
    defaultValue: 0,
    control: "slider",
    min: 0,
    max: 100,
    step: 0.1,
  },
  "colourPhase": {
    type: "number",
    label: "Colour Phase",
    defaultValue: 0,
    control: "slider",
    min: 0,
    max: 100,
    step: 0.1,
  },
  "grainPhase": {
    type: "number",
    label: "Grain Phase",
    defaultValue: 0,
    control: "slider",
    min: 0,
    max: 100,
    step: 0.1,
  },
  "colours": {
    type: "gradient",
    label: "Colours",
    defaultValue: {
      stops: [
        { position: 0, color: { r: 0.95, g: 0.35, b: 0.6, a: 1 } },
        { position: 0.5, color: { r: 0.3, g: 0.6, b: 0.95, a: 1 } },
        { position: 1, color: { r: 0.95, g: 0.85, b: 0.3, a: 1 } },
      ],
    },
  },
  "transform": {
    type: "point-angle-radius",
    label: "Transform",
    defaultValue: { x: 50, y: 50, radius: 30, angle: 0 },
    mode: "canvas_and_ui",
    positionUnit: "%",
    radiusUnit: "%",
    minRadius: 1,
    maxRadius: 100,
  },
  "texture": {
    type: "number",
    label: "Texture",
    defaultValue: 50,
    control: "slider",
    min: 0,
    max: 100,
    step: 0.5,
  },
  "zoom": {
    type: "number",
    label: "Scale",
    defaultValue: 1,
    control: "slider",
    min: 0.1,
    max: 5,
    step: 0.01,
  },
})
