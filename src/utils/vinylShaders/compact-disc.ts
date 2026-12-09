// @ts-nocheck
// Compact disc · Figma source version 0e652d36100b879a27c27ac713de85d4be1b8c59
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
  silverBase: vec4f,
  brightness: vec4f,
  rainbowIntensity: vec4f,
  hueShift: vec4f,
  reflectionAngle: vec4f,
  reflectionWidth: vec4f,
  reflectionStrength: vec4f,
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
  let silverBase = u.silverBase;
  let brightness = u.brightness.x;
  let rainbowIntensity = u.rainbowIntensity.x;
  let hueShift = u.hueShift.x;
  let reflectionAngle = u.reflectionAngle.x;
  let reflectionWidth = u.reflectionWidth.x;
  let reflectionStrength = u.reflectionStrength.x;
  let pi = 3.14159265359;
  // Normalize to the host ellipse; its shape alone clips the opaque material.
  let p = uv - vec2f(0.5);
  let radial = length(p);
  let r = radial / 0.5;
  let theta = atan2(p.y, select(p.x, 0.000001, radial < 0.000001)) - reflectionAngle * pi / 180.0;
  let dataMask = smoothstep(0.278, 0.29, r);
  let width = max(reflectionWidth, 0.05);
  let lightLobe = exp(-pow(abs(sin(theta)) / (width * 0.8 + 0.04), 2.0));
  let darkLobe = exp(-pow(abs(sin(theta - 1.05)) / (width * 1.2 + 0.08), 2.0));
  let broadReflection = 0.13 * cos(theta * 2.0 + 0.4) + 0.07 * sin(theta * 4.0);
  let metalLight = max(0.12, 0.79 + reflectionStrength * (lightLobe * 0.73 - darkLobe * 0.60 + broadReflection));
  var rgb = silverBase.rgb * metalLight;
  let diffractionLobe = pow(abs(sin(theta - 0.24)), 13.0) * 0.82 + pow(abs(sin(theta + 0.43)), 26.0) * 0.24;
  let hue = 1.5 * sin(theta + 0.1) + r * 0.95 + hueShift / 360.0;
  let spectrum = 0.5 + 0.5 * cos(6.28318530718 * (vec3f(hue) + vec3f(0.0, -0.333333, 0.333333)));
  let rainbowWeight = clamp(rainbowIntensity * diffractionLobe * max(0.22, dataMask * smoothstep(0.29, 0.65, r)), 0.0, 0.9);
  rgb = mix(rgb, rgb * (vec3f(0.38) + 1.1 * spectrum) + spectrum * 0.19, rainbowWeight);
  let grooveFrequency = 1650.0;
  let grooveFilter = 1.0 - smoothstep(0.8, 3.0, fwidth(r) * grooveFrequency);
  let grooves = sin(r * grooveFrequency) * 0.014 * grooveFilter * dataMask;
  rgb = rgb + vec3f(grooves);
  // Angular reflections converge smoothly to silver at the filled center.
  rgb = mix(silverBase.rgb * 0.79, rgb, smoothstep(0.0, 0.02, r));
  let rim = exp(-pow(abs(r - 0.992) / 0.0035, 2.0));
  rgb = rgb + vec3f(rim * 0.15);
  return vec4f(clamp(rgb * brightness, vec3f(0.0), vec3f(1.0)), 1.0);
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
    size: 144,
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
  var width = Math.max(1, finiteNumber(output.physicalWidth || output.width, 1))
  var height = Math.max(1, finiteNumber(output.physicalHeight || output.height, 1))
  var time = 0
  var inputWidth = width
  var inputHeight = height

  device.queue.writeBuffer(
    frame.state.uniformBuf,
    0,
    new Float32Array([
      time, width, height, 0,
      inputWidth, inputHeight, 0, 0,
      ...colorParam("silverBase", [0.76,0.79,0.82,1]),
      numberParam("brightness", 1), 0, 0, 0,
      numberParam("rainbowIntensity", 0.46), 0, 0, 0,
      numberParam("hueShift", 0), 0, 0, 0,
      numberParam("reflectionAngle", 32), 0, 0, 0,
      numberParam("reflectionWidth", 0.32), 0, 0, 0,
      numberParam("reflectionStrength", 0.72), 0, 0, 0,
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
  "silverBase": {
    type: "color",
    label: "Silver base color",
    defaultValue: {"r":0.76,"g":0.79,"b":0.82,"a":1},
  },
  "brightness": {
    type: "number",
    label: "Brightness",
    defaultValue: 1,
    control: "slider",
    min: 0.2,
    max: 2,
    step: 0.01,
  },
  "rainbowIntensity": {
    type: "number",
    label: "Rainbow intensity",
    defaultValue: 0.46,
    control: "slider",
    min: 0,
    max: 1,
    step: 0.01,
  },
  "hueShift": {
    type: "number",
    label: "Hue shift",
    defaultValue: 0,
    control: "slider",
    min: 0,
    max: 360,
    step: 1,
    unit: "°",
  },
  "reflectionAngle": {
    type: "number",
    label: "Reflection angle",
    defaultValue: 32,
    control: "slider",
    min: 0,
    max: 360,
    step: 1,
    unit: "°",
  },
  "reflectionWidth": {
    type: "number",
    label: "Reflection width",
    defaultValue: 0.32,
    control: "slider",
    min: 0.05,
    max: 1,
    step: 0.01,
  },
  "reflectionStrength": {
    type: "number",
    label: "Reflection strength",
    defaultValue: 0.72,
    control: "slider",
    min: 0,
    max: 1.5,
    step: 0.01,
  },
})
