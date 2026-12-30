// Duplicate the seam vertices so the thread coordinates wrap from 1 to 0.
const rings = 288;
const sides = 72;

export const forms = ["Trefoil", "Infinity", "Bloom"];
export const finishes = [
  { name: "Sage", accent: "#b6ce8a", rim: [0.43, 0.88, 0.78] },
  { name: "Glacier", accent: "#8ad6ff", rim: [0.44, 0.46, 1] },
  { name: "Iris", accent: "#c2a3ff", rim: [1, 0.41, 0.72] },
  { name: "Ember", accent: "#ffa479", rim: [1, 0.28, 0.19] },
  { name: "Prism", accent: "#f9bcea", rim: [0.29, 0.97, 1] },
];
export const prism = finishes.length - 1;

export type Pose = {
  time: number;
  yaw: number;
  pitch: number;
  form: number;
  nextForm: number;
  progress: number;
  finish: number;
};

const vertex = `#version 300 es
precision highp float;

uniform float time;
uniform vec2 tilt;
uniform int form;
uniform int nextForm;
uniform float progress;
uniform float size;

out vec3 position;
out vec3 normal;
out float across;
out float ambient;

const float TAU = 6.28318530718;

mat2 rotate(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, s, -s, c);
}

vec3 curve(float t, int shape) {
  if (shape == 1) {
    return vec3(2.85 * sin(t), 1.52 * sin(2.0 * t), 1.23 * cos(t));
  }
  if (shape == 2) {
    float radius = 2.2 + 0.66 * cos(5.0 * t);
    return vec3(radius * vec2(cos(t), sin(t)), 0.96 * sin(5.0 * t));
  }
  return vec3(sin(t) + 2.0 * sin(2.0 * t),
              cos(t) - 2.0 * cos(2.0 * t),
              1.22 * sin(3.0 * t));
}

// Sweep a twisting oval along the curve in its local tangent frame.
vec3 surface(float t, float v, int shape) {
  vec3 tangent = normalize(curve(t + 0.002, shape) - curve(t - 0.002, shape));
  vec3 n = normalize(vec3(tangent.y, -tangent.x, 0));
  vec3 b = cross(tangent, n);
  float twist = 2.0 * t + 0.48 * sin(3.0 * t + time * 0.36) + time * 0.22;
  vec2 offset = rotate(twist) * vec2(0.94 * cos(v), 0.43 * sin(v));
  float scale = shape == 2 ? 0.78 : 1.0;
  return curve(t, shape) + (n * offset.x + b * offset.y) * scale * (1.0 + 0.11 * sin(2.0 * t + time * 0.47));
}

vec3 orient(vec3 p) {
  p.xy = rotate(0.50 + 0.18 * sin(time * 0.24)) * p.xy;
  p.yz = rotate(-0.22 + tilt.y + 0.16 * sin(time * 0.31)) * p.yz;
  p.xz = rotate(0.28 + tilt.x + 0.19 * sin(time * 0.23)) * p.xz;
  return p;
}

void main() {
  float u = float(gl_VertexID / ${sides + 1}) * TAU / ${rings}.0;
  if (gl_VertexID / ${sides + 1} == ${rings}) u = 0.0;
  across = float(gl_VertexID % ${sides + 1}) / ${sides}.0;
  float v = across * TAU;
  vec3 p = surface(u, v, form);
  vec3 n = normalize(cross(surface(u, v + 0.003, form) - p, surface(u + 0.003, v, form) - p));

  // Break the mesh into one bright mote per vertex while changing shape.
  if (progress > 0.0) {
    float burst = sin(TAU * 0.5 * progress);
    vec3 seed = fract(float(gl_VertexID) * vec3(0.1031, 0.1030, 0.0973));
    seed += dot(seed, seed.yzx + 33.33);
    vec3 noise = fract((seed.xxy + seed.yzz) * seed.zyx);
    p = mix(p, surface(u, v, nextForm), smoothstep(0.0, 1.0, progress));
    p.xy = rotate(burst * (noise.x + 0.4)) * p.xy;
    p = p * (1.0 - burst * 0.23) + (noise - 0.5) * burst * 2.1;
    gl_PointSize = max(1.0, size * (0.002 + noise.z * 0.004));
    ambient = noise.z;
  } else {
    // Approximate how much sky the other loops block at each vertex.
    float shade = 0.0;
    for (int i = 0; i < 30; i++) {
      vec3 delta = curve(float(i) * TAU / 30.0, form) - p;
      float falloff = 1.0 / (0.45 + dot(delta, delta));
      shade += max(dot(n, delta), 0.0) * falloff * falloff;
    }
    ambient = exp(-0.92 * shade);
  }

  position = orient(p);
  normal = orient(n);
  gl_Position = vec4(position.xy / 4.36, -position.z * 0.16, 1.0 - position.z * 0.045);
}`;

const fragment = `#version 300 es
precision highp float;

uniform vec3 pigment;
uniform vec3 rimColor;
uniform bool iridescent;
uniform float progress;

in vec3 position;
in vec3 normal;
in float across;
in float ambient;
out vec4 color;

const float TAU = 6.28318530718;

void main() {
  if (progress > 0.0) {
    float intensity = 1.0 - smoothstep(0.12, 0.5, length(gl_PointCoord - 0.5));
    vec3 hue = mix(rimColor, pigment, ambient);
    color = vec4(hue * (0.15 + ambient) * intensity, intensity);
    return;
  }
  vec3 N = normalize(normal);
  vec3 V = normalize(vec3(0, 0, 22) - position);
  vec3 R = reflect(-V, N);
  float edge = 1.0 - clamp(dot(V, N), 0.0, 1.0);

  // Silk threads follow the surface. Fade to their average below pixel size.
  float thread = across * 88.0;
  float phase = TAU * thread;
  float detail = 1.0 - smoothstep(0.12, 0.46, fwidth(thread));
  float groove = cos(phase) * detail;

  // Broad key light, strip reflection and contrasting edge light.
  float light = dot(N, normalize(vec3(-0.6, 0.84, 0.32)));
  float top = smoothstep(-0.5, 1.0, light);
  float front = smoothstep(-1.7, 1.6, position.z);
  vec3 base = mix(rimColor * 0.09, pigment, top * top);
  vec3 tint = mix(rimColor, pigment * 0.65 + vec3(0.49, 0.38, 0.32), R.y * 0.5 + 0.5);
  if (iridescent) {
    float hue = dot(position, vec3(0.14, 0.09, -0.08)) + 0.23 * R.y;
    vec3 spectrum = 0.63 + 0.37 * cos(TAU * (hue + vec3(0.0, 0.33, 0.67)));
    base = spectrum * (0.21 + 0.84 * top * top);
    tint = mix(spectrum, vec3(1.0), 0.34);
  }
  float strip = pow(max(0.0, 1.0 - abs(R.y - 0.5)), 8.0);
  float rim = pow(max(0.0, dot(R, normalize(vec3(0.9, -0.2, -0.4)))), 11.0);
  float spec = 0.68 * strip + 0.83 * rim + 0.6 * pow(edge, 2.4);
  vec3 rgb = base * (0.85 + groove * 0.38) + tint * spec * (1.0 + groove * 0.55);
  rgb *= (0.49 + 0.51 * front) * ambient;
  color = vec4(rgb, 1.0);
}`;

function mesh() {
  const indices = new Uint16Array(rings * sides * 6);
  let offset = 0;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      indices.set([a, a + 1, b, b, a + 1, b + 1], offset);
      offset += 6;
    }
  }
  return indices;
}

export function createKnot(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return;
  }
  const indices = mesh();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("time");
  const tilt = uniform("tilt");
  const form = uniform("form");
  const nextForm = uniform("nextForm");
  const progress = uniform("progress");
  const size = uniform("size");
  const pigment = uniform("pigment");
  const rim = uniform("rimColor");
  const iridescent = uniform("iridescent");
  gl.blendFunc(gl.ONE, gl.ONE);

  return {
    draw(pose: Pose) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(time, pose.time);
      gl.uniform2f(tilt, pose.yaw, pose.pitch);
      gl.uniform1i(form, pose.form);
      gl.uniform1i(nextForm, pose.nextForm);
      gl.uniform1f(progress, pose.progress);
      gl.uniform1f(size, gl.drawingBufferWidth);
      const finish = finishes[pose.finish];
      const rgb = parseInt(finish.accent.slice(1), 16);
      gl.uniform3f(pigment, (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
      gl.uniform3fv(rim, finish.rim);
      gl.uniform1i(iridescent, Number(pose.finish === prism));
      if (pose.progress > 0) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.drawArrays(gl.POINTS, 0, (rings + 1) * (sides + 1));
      } else {
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    dispose() {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(null);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
