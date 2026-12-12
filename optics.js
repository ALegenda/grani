import { indices, paint } from './data.js'
import { projection, line, triad, circle, clamp } from './render.js'
import { $ } from './ui.js'

const shader = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 center;
uniform float size,eta;
uniform vec3 tint;
uniform vec4 planes[96];
uniform int count;
uniform mat3 cam;
vec3 studio(vec3 d) {
  vec3 v=transpose(cam)*d;
  float k=v.y;
  float light=.21+.17*k+.06*sin(14.*d.x+6.*d.z);
  light+=smoothstep(.19,.21,v.y)*.9;
  light+=smoothstep(.60,.62,v.y)*1.35;
  light+=smoothstep(.875,.88,-v.x)*1.85;
  light+=smoothstep(.765,.77,v.x)*.9;
  light*=1.-.86*smoothstep(.86,.87,abs(v.z));
  light*=1.-.92*smoothstep(.87,.895,cos(v.x*13.+v.y*2.));
  if(v.z<-.73 && v.y<-.05)light=.095;
  if(v.y<-.58 && v.x>.2) light=1.5;
  return light*vec3(.87,.94,1.08)+.025;
}
// Intersections with a convex stone expressed as inward half spaces.
// Each internal hit reflects a fraction of the ray or produces total internal reflection.
void main(){
 vec2 px=(gl_FragCoord.xy-center)/size;
 if(dot(px,px)>2.12)discard;
 vec3 origin=cam*vec3(px,3.);
 vec3 ray=-cam[2];
 float lo=-100., hi=100.;
 vec3 normal=vec3(0);
 for(int i=0;i<96;i++){
   if(i>=count)break;
   vec4 plane=planes[i];
   float h=plane.w-dot(plane.xyz,origin);
   float den=dot(plane.xyz,ray);
   if(abs(den)<.000001){if(h<0.)discard; continue;}
   float t=h/den;
   if(den>0.)hi=min(hi,t);
   else if(t>lo){lo=t;normal=plane.xyz;}
 }
 if(lo>hi)discard;
 vec3 p=origin+ray*lo;
 float r0=pow((eta-1.)/(eta+1.),2.);
 float gloss=r0+(1.-r0)*pow(clamp(1.+dot(ray,normal),0.,1.),5.);
 vec3 refl=reflect(ray,normal);
 vec3 result=studio(refl)*gloss*.39;
 result+=vec3(.71,.94,1.)*pow(max(dot(refl,cam*normalize(vec3(.53,.72,.33))),0.),62.);
 vec3 energy=vec3(1.-gloss);
 ray=refract(ray,normal,1./eta);
 for(int b=0;b<9;b++){
  float dist=100.;
  for(int j=0;j<96;j++){
   if(j>=count)break;
   vec4 q=planes[j];
   float a=dot(ray,q.xyz);
   if(a>.000001){
    float d=(q.w-dot(q.xyz,p))/a;
    if(d<dist){dist=d;normal=q.xyz;}
   }
  }
  p+=ray*dist;
  energy*=exp(-tint*dist);
  vec3 outDir=refract(ray,-normal,eta);
  if(dot(outDir,outDir)>.1){
    float fr=r0+(1.-r0)*pow(1.-clamp(dot(outDir,normal),0.,1.),5.);
    result+=energy*studio(outDir)*(1.-fr);
    energy*=fr;
    if(max(max(energy.r,energy.g),energy.b)<.025) break;
  }
  ray=reflect(ray,normal);
 }
 result+=energy*.16;
 color=vec4(pow(result/(result+.97)*1.39,vec3(.62)),1.);
}`
let gpu
function init(c) {
  const gl = c.getContext('webgl2', { alpha: true, preserveDrawingBuffer: true, antialias: false })
  if (!gl) return null
  const p = gl.createProgram()
  for (const [type, source] of [
    [
      gl.VERTEX_SHADER,
      `#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`,
    ],
    [gl.FRAGMENT_SHADER, shader],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  const u = (k) => gl.getUniformLocation(p, k)
  return { gl, u }
}
export const attenuation = [
  [1.45, 0.165, 0.62],
  [0.06, 0.23, 1.6],
  [0.16, 1.88, 1.05],
  [1.98, 1.08, 0.095],
  [0.55, 1.48, 0.14],
  [0.08, 0.55, 1.98],
]
const tau = Math.PI * 2
function planesFor(id, cut) {
  const planes = []
  function add(x, y, z, d) {
    let len = Math.hypot(x, y, z)
    planes.push([x / len, y / len, z / len, d / len])
  }
  function ring(n, slope, d, offset = 0) {
    for (let i = 0; i < n; i++) {
      const a = ((i + offset) * tau) / n
      let x = Math.cos(a),
        y = Math.sin(a),
        width = 1
      if (id === 0 && cut) {
        width = i % 2 ? 1.14 : 1
        x /= 0.78
        y /= 1.08
      }
      if ([2, 4, 5].includes(id) && cut) {
        x /= 0.9
        y /= 1.1
      }
      if (id === 3 && cut) width = 1 - 0.066 * Math.cos(4 * a)
      if (id === 4 && cut) width *= 1 + 0.105 * y
      add(x, y, slope * width, d * width)
    }
  }
  if (cut) {
    add(0, 0, 1, 0.39)
    add(0, 0, -1, 0.94)
    const n = id === 0 ? 8 : 16,
      shift = id === 0 ? 0 : 0.5
    ring(n, 0, 1)
    ring(n, 0.61, 1.016)
    ring(n, 1.32, 1.142, shift)
    ring(n, -0.84, 1.014, shift)
    ring(n, -1.15, 1.11)
  } else if (id === 1) {
    ring(4, 1, 0.88, 0.5)
    ring(4, -1, 0.88, 0.5)
  } else {
    ring(6, 0, 0.76)
    if (id === 0) {
      add(0, 0, 1, 1.19)
      add(0, 0, -1, 1.19)
      ring(6, 0.9, 1.74)
      ring(6, -0.9, 1.74)
    } else if (id >= 4) {
      ring(6, 1.05, 1.5)
      ring(6, -1.05, 1.5)
    } else {
      ring(6, 0.4, 0.91)
      ring(6, -0.4, 0.91)
      add(0, 0, 1, 1.02)
      add(0, 0, -1, 1.02)
    }
  }
  return planes
}
// Clip a large polygon in each facet plane against all the other half spaces.
// This preserves the same cut in the Canvas fallback, even without WebGL 2.
const cache = new Map()
function surface(id, finish) {
  const key = id + '-' + finish
  if (cache.has(key)) return cache.get(key)
  const planes = planesFor(id, finish),
    faces = []
  const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x]
  const normalize = (p) => p.map((x) => x / Math.hypot(...p))
  for (const plane of planes) {
    const n = plane.slice(0, 3)
    const u = normalize(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]))
    const v = cross(n, u)
    let vertices = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ].map(([a, b]) => n.map((val, j) => plane[3] * val + a * u[j] + b * v[j]))
    for (const other of planes) {
      if (other === plane) continue
      const d = (pt) => other[3] - pt.reduce((s, num, k) => s + num * other[k], 0)
      const out = []
      for (let j = 0; j < vertices.length; j++) {
        const a = vertices[j],
          b = vertices[(j + 1) % vertices.length],
          da = d(a),
          db = d(b)
        if (da >= 0) out.push(a)
        if (da >= 0 !== db >= 0) out.push(a.map((x, k) => x + ((b[k] - x) * da) / (da - db)))
      }
      vertices = out
      if (vertices.length < 3) break
    }
    if (vertices.length >= 3) faces.push({ n, vertices })
  }
  cache.set(key, faces)
  return faces
}
function drawFallback(ctx, v, apply, cx, cy, scale, col) {
  for (const { n, vertices } of surface(v.id, v.finish)) {
    const [x, y, z] = apply(n)
    if (z <= 0) continue
    ctx.beginPath()
    for (const p of vertices) {
      const [a, b] = apply(p)
      ctx.lineTo(cx + a * scale, cy - b * scale)
    }
    ctx.closePath()
    const intensity = Math.sin(x * 19 - y * 13 + z * 5)
    const gradient = ctx.createLinearGradient(cx - scale, cy - scale, cx + scale, cy + scale)
    gradient.addColorStop(0, '#c6faff')
    gradient.addColorStop(0.48, col)
    gradient.addColorStop(1, '#06152e')
    ctx.fillStyle = gradient
    ctx.fill()
    ctx.fillStyle =
      intensity < 0 ? 'rgba(0,5,15,' + -intensity * 0.7 + ')' : 'rgba(220,254,255,' + intensity * 0.44 + ')'
    ctx.fill()
    ctx.lineWidth = 0.7
    ctx.strokeStyle = '#d7f5ff35'
    ctx.stroke()
  }
}
export function drawCut(ctx, v, w, h, on, now) {
  const c = $('#jewel')
  if (gpu === undefined) gpu = init(c)
  let { apply, mat, cx, cy } = projection(v, w, h, w < 560)
  let base = Math.min(w * 0.31, (h - (w < 560 ? 200 : 285)) * 0.38)
  if (v.location) [cx, cy, base] = v.location
  const scale = base * v.zoom
  const floor = ctx.createRadialGradient(cx, cy + base, 0, cx, cy + base, base)
  floor.addColorStop(
    0,
    v.tint
      ? 'rgb(' + v.tint.map((x) => Math.round(235 * Math.exp(-x * 1.7))).join(' ') + ' / .23)'
      : (on ? paint[v.id] : '#b5c2ff') + '38',
  )
  floor.addColorStop(1, 'transparent')
  ctx.save()
  ctx.translate(0, (cy + base) * 0.74)
  ctx.scale(1, 0.26)
  ctx.fillStyle = floor
  ctx.fillRect(0, cy, w, 2 * base)
  ctx.restore()
  if (w > 560 && !v.location) triad(ctx, apply, 61, h - 137)
  if (!gpu) {
    const tint = v.tint || (on ? attenuation[v.id].map((x) => x * v.thickness) : [0.08, 0.05, 0.025])
    return drawFallback(
      ctx,
      v,
      apply,
      cx,
      cy,
      scale,
      'rgb(' + tint.map((x) => Math.round(235 * Math.exp(-x * 1.7))).join(',') + ')',
    )
  }
  const { gl, u } = gpu
  const moving = v.spin || v.moving || v.scrub
  // Keep ray tracing interactive even with a software rasterizer.
  const elapsed = now - (gpu.last || now)
  if (moving && gpu.motion)
    gpu.speed = clamp((gpu.speed || 1) * (elapsed > 52 ? 0.76 : elapsed < 25 ? 1.08 : 1), 0.25, 1)
  gpu.last = now
  gpu.motion = moving
  const ratio = Math.min(
    moving ? Math.min(1.15, 220 / scale) * (gpu.speed || 0.75) : Math.min(1.55, 455 / scale),
    devicePixelRatio,
  )
  if (c.width !== Math.floor(w * ratio) || c.height !== Math.floor(h * ratio)) {
    c.width = w * ratio
    c.height = h * ratio
  }
  const planes = planesFor(v.id, v.finish)
  gl.viewport(0, 0, c.width, c.height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform4fv(u('planes[0]'), planes.flat())
  gl.uniform1i(u('count'), planes.length)
  gl.uniform2f(u('center'), cx * ratio, (h - cy) * ratio)
  gl.uniform1f(u('size'), scale * ratio)
  gl.uniform1f(u('eta'), indices[v.id])
  gl.uniform3fv(
    u('tint'),
    v.tint ? v.tint : on ? attenuation[v.id].map((x) => x * v.thickness) : [0.045, 0.035, 0.025],
  )
  gl.uniformMatrix3fv(u('cam'), false, mat.flat())
  gl.enable(gl.SCISSOR_TEST)
  gl.scissor(
    (cx - scale * 1.6) * ratio,
    (h - cy - scale * 1.6) * ratio,
    scale * 3.2 * ratio,
    scale * 3.2 * ratio,
  )
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.disable(gl.SCISSOR_TEST)
}
// Schematic absorption bands, not an identification database.
const bands = [
  [
    [438, 43, 2.5],
    [618, 46, 2.15],
    [683, 7, 0.63],
  ],
  [[401, 45, 2.35]],
  [
    [415, 40, 2.45],
    [548, 46, 2.72],
    [690, 6, 0.43],
  ],
  [
    [590, 58, 2.55],
    [705, 48, 1.4],
  ],
  [
    [545, 50, 2.35],
    [402, 27, 0.56],
  ],
  [[418, 63, 2.45]],
]
function waveColor(x) {
  return 'hsl(' + clamp((670 - x) * 1.03, 0, 275) + ',98%,60%)'
}
export function drawSpectrum(ctx, v, w, h, on) {
  const x0 = w * 0.11,
    x1 = w * 0.89,
    wide = x1 - x0,
    top = w < 500 ? 151 : 192,
    base = h - 84
  const middle = top + (base - top) * 0.46
  const trans = (x) =>
    Math.exp(
      -v.thickness *
        (0.03 +
          (on
            ? bands[v.id].reduce((a, [mu, s, amp]) => a + amp * Math.exp(-0.5 * ((x - mu) / s) ** 2), 0)
            : 0)),
    )
  const t = trans(v.wavelength),
    wave = waveColor(v.wavelength)
  const text = (s, x, y, c = '#d0e0ef', size = 13) => {
    ctx.fillStyle = c
    ctx.textAlign = 'center'
    ctx.font = '600 ' + size + 'px Manrope,sans-serif'
    ctx.fillText(s, x, y)
  }
  const beamY = (top + middle) * 0.5,
    hw = wide * (0.045 + v.thickness * 0.048)
  ctx.shadowColor = wave
  ctx.shadowBlur = 15
  line(ctx, x0, beamY, w / 2 - hw, beamY, wave, 6)
  ctx.globalAlpha = t
  line(ctx, w / 2 + hw, beamY, x1, beamY, wave, 6)
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
  const grad = ctx.createLinearGradient(w / 2 - hw, 0, w / 2 + hw, 0)
  const color = on ? paint[v.id] : '#d2eeff'
  grad.addColorStop(0, color + 'be')
  grad.addColorStop(0.2, color + '65')
  grad.addColorStop(0.85, color + '32')
  grad.addColorStop(1, color + 'a3')
  ctx.fillStyle = grad
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(w / 2 - hw, beamY - 43, hw * 2, 86, 8)
  ctx.fill()
  ctx.stroke()
  text(v.wavelength + ' нм', x0 + 33, beamY - 20, wave, 16)
  text('100 %', x0 + 31, beamY + 32)
  text('Выход', x1 - 27, beamY - 20)
  text(Math.round(t * 100) + ' %', x1 - 27, beamY + 32, '#fff', 16)
  const X = (x) => x0 + (wide * (x - 400)) / 300,
    Y = (t) => base - (base - middle) * t
  for (let j = 0; j <= 2; j++) {
    line(ctx, x0, Y(j / 2), x1, Y(j / 2), '#7896b34d')
    text(j * 50 + '%', x0 - 21, Y(j / 2) + 4, '#95adc7', 11)
  }
  for (let x = 400; x <= 700; x++) {
    const X0 = X(x)
    if (x % 50 === 0) text(x, X0, base + 39, '#91a5bd', 12)
    ctx.fillStyle = waveColor(x)
    ctx.fillRect(X0, base + 6, wide / 300 + 1, 10)
    ctx.globalAlpha = 0.18
    ctx.fillRect(X0, Y(trans(x)), wide / 300 + 1, base - Y(trans(x)))
    ctx.globalAlpha = 1
    line(ctx, X0, Y(trans(x)), X(x + 1), Y(trans(x + 1)), '#defff6', 2.5)
  }
  const px = X(v.wavelength)
  line(ctx, px, middle - 12, px, base + 18, '#fff9', 1.5)
  circle(ctx, px, Y(t), 6, wave, '#fff', 2)
  text('Длина волны, нм', w / 2, base + 67)
}
