// @ts-nocheck
// Silvery chrome · Figma source version f8b588477f4894f2186734564a6929ab7da62d21
// The app supplies Figma's control values directly to render().
function defineProperties(_component: unknown, _properties: unknown): void {}


export default function Effect() {}

export function setup(device, frame) {
  var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  reflectionAngle: vec4f,
  softness: vec4f,
  contrast: vec4f,
  silverTint: vec4f,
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
  let reflectionAngle = u.reflectionAngle.x;
  let softness = u.softness.x;
  let contrast = u.contrast.x;
  let silverTint = u.silverTint;
  // Fit the rotated reflection field to the layer without stretching the curves.
  let angle = radians(reflectionAngle);
  let axis = vec2f(cos(angle), sin(angle));
  let normal = vec2f(-axis.y, axis.x);
  let size = dims / max(max(dims.x, dims.y), 1.0);
  let p = (uv - 0.5) * size;
  let along = dot(p, axis);
  let span = max(dot(abs(normal), size), 0.001);
  // Move the reflection field along its normal without moving the silhouette.
  let sweep = 0.065 * sin(time * 1.5707963268);
  let t = dot(p, normal) / span + 0.60 * along * along + 0.075 * along * along * along - sweep;
  // Broad sky reflection, sharp horizon, and a graduated ground reflection.
  let blur = clamp(softness * 0.01, 0.0, 1.0);
  let edge = max(0.008 + 0.067 * blur, 0.75 * fwidth(t));
  let sky = mix(0.29, 0.88, smoothstep(-0.51, -0.14, t));
  let horizon = smoothstep(0.015 - edge, 0.015 + edge, t);
  let ground = mix(0.069, 0.73, smoothstep(0.08, 0.43, t));
  var value = mix(sky, ground, horizon);
  let glint = smoothstep(-0.104 - edge, -0.070, t)
    * (1.0 - smoothstep(-0.059, -0.038 + edge, t));
  value = mix(value, 0.994, glint * 0.98);
  let separation = mix(0.46, 1.12, clamp(contrast * 0.01, 0.0, 1.0));
  value = clamp(0.5 + (value - 0.5) * separation, 0.025, 0.995);
  // Color only the midtones, protecting both the highlights and the shadows.
  let tintLuma = dot(silverTint.rgb, vec3f(0.2126, 0.7152, 0.0722));
  let tintWeight = 1.15 * value * (1.0 - value) * silverTint.a;
  let rgb = clamp(vec3f(value) + (silverTint.rgb - vec3f(tintLuma)) * tintWeight,
                  vec3f(0.0), vec3f(1.0));
  return vec4f(rgb, 1.0);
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
    size: 96,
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
  var width = Math.max(1, finiteNumber(output.width, 1))
  var height = Math.max(1, finiteNumber(output.height, 1))
  var time = (finiteNumber(frame.time, 0) % 4000) * 0.001
  var inputWidth = width
  var inputHeight = height

  device.queue.writeBuffer(
    frame.state.uniformBuf,
    0,
    new Float32Array([
      time, width, height, 0,
      inputWidth, inputHeight, 0, 0,
      numberParam("reflectionAngle", -32), 0, 0, 0,
      numberParam("softness", 24), 0, 0, 0,
      numberParam("contrast", 84), 0, 0, 0,
      ...colorParam("silverTint", [0.8,0.85,0.9,1]),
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
  "reflectionAngle": {
    type: "number",
    label: "Reflection angle",
    defaultValue: -32,
    control: "slider",
    min: -180,
    max: 180,
    step: 1,
    unit: "°",
  },
  "softness": {
    type: "number",
    label: "Reflection softness",
    defaultValue: 24,
    control: "slider",
    min: 0,
    max: 100,
    step: 1,
    unit: "%",
  },
  "contrast": {
    type: "number",
    label: "Contrast",
    defaultValue: 84,
    control: "slider",
    min: 0,
    max: 100,
    step: 1,
    unit: "%",
  },
  "silverTint": {
    type: "color",
    label: "Silver tint",
    defaultValue: {"r":0.8,"g":0.85,"b":0.9,"a":1},
  },
})
