import { coordination } from './lattice.js'
import { elements } from './ui.js'

const tau = Math.PI * 2
const { cos, sin, min, max, abs } = Math
const sprites = {}
export const clamp = (x, lo, hi) => min(hi, max(lo, x))
export function setup(c, w, h, ratio) {
  const r = ratio || min(2, devicePixelRatio)
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) {
    c.width = w * r
    c.height = h * r
  }
  const ctx = c.getContext('2d')
  ctx.setTransform(r, 0, 0, r, 0, 0)
  ctx.clearRect(0, 0, w, h)
  return ctx
}
function color(hex, mul, add = 0) {
  return (
    'rgb(' +
    [1, 3, 5].map((n, i) => Math.floor(parseInt(hex.substr(n, 2), 16) * mul + add + i * 4)).join(',') +
    ')'
  )
}
export function ballSprite(col) {
  if (sprites[col]) return sprites[col]
  const c = document.createElement('canvas')
  c.width = c.height = 144
  const g = c.getContext('2d')
  const fill = (x, y, r, stops) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    stops.forEach(([t, c]) => gr.addColorStop(t, c))
    g.fillStyle = gr
    g.fillRect(0, 0, 144, 144)
  }
  g.beginPath()
  g.arc(72, 72, 71, 0, tau)
  g.clip()
  fill(50, 37, 102, [
    [0, color(col, 1.13, 58)],
    [0.25, color(col, 1.1, 12)],
    [0.47, col],
    [0.65, color(col, 0.7)],
    [0.85, color(col, 0.25)],
    [1, color(col, 0.45, 8)],
  ])
  fill(72, 72, 71, [
    [0, '#00143600'],
    [0.72, '#00143115'],
    [0.88, '#03143830'],
    [0.965, color(col, 0.91, 13) + ''],
    [1, '#e6fbff'],
  ])
  fill(46, 32, 25, [
    [0, 'white'],
    [0.28, '#ffffffdb'],
    [0.55, '#ffffff65'],
    [1, '#ffffff00'],
  ])
  fill(99, 38, 17, [
    [0, '#ffffff6d'],
    [1, '#ffffff00'],
  ])
  fill(81, 125, 23, [
    [0, '#77eaff4d'],
    [1, '#8fedff00'],
  ])
  return (sprites[col] = c)
}
export function projection(view, w, h, mobile = false) {
  const { pitch, yaw, zoom, orth, id } = view
  const width = w - (mobile ? 54 : 80),
    height = h - (mobile ? 216 : 283)
  const span = [15.9, 12.1, 15.1, 15.1, 13.7, 13.7][id]
  const scale = view.objectSize ? (view.objectSize / span) * zoom : (min(width, height * 1.04) / span) * zoom
  const cx = w * 0.49,
    cy = h * 0.5 + (view.objectSize ? 0 : mobile ? 14 : 10)
  const mat = [
    [cos(yaw), sin(yaw), 0],
    [-sin(yaw) * sin(pitch), cos(yaw) * sin(pitch), cos(pitch)],
    [sin(yaw) * cos(pitch), -cos(yaw) * cos(pitch), sin(pitch)],
  ]
  function apply(p) {
    return mat.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2])
  }
  function project(p) {
    const [x, y, z] = apply(p),
      s = scale * (orth ? 1 : 34 / (34 - z))
    return { x: cx + x * s, y: cy - y * s, z, s }
  }
  return { apply, project, scale, cx, cy, mat }
}
export function line(ctx, x, y, X, Y, col, lw = 1) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(X, Y)
  ctx.strokeStyle = col
  ctx.lineWidth = lw
  ctx.stroke()
}
export function circle(ctx, x, y, r, fill, stroke, lw = 1) {
  ctx.beginPath()
  ctx.arc(x, y, max(0.01, r), 0, tau)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.stroke()
  }
}
function cylinder(ctx, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    L = Math.hypot(dx, dy)
  if (L < 1) return
  const r = (a.s + b.s) * 0.056
  const nx = (-dy * r) / L,
    ny = (dx * r) / L
  const grad = ctx.createLinearGradient(a.x - nx, a.y - ny, a.x + nx, a.y + ny)
  const stops = ['#344663', '#7b95b6', '#d4e7ff', '#95b1d0', '#415876', '#1e334c', '#6487a7']
  if (nx + ny > 0) stops.reverse()
  stops.forEach((c, i) => grad.addColorStop(i / 6, c))
  line(ctx, a.x, a.y, b.x, b.y, grad, r * 2)
}
export function triad(ctx, apply, x, y, r = 25) {
  const dirs = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].map((p, i) => [...apply(p), i])
  for (let [a, b, , i] of dirs.sort((a, b) => a[2] - b[2])) {
    const col = ['#ff7e88', '#53ebbb', '#66aaff'][i]
    line(ctx, x, y, x + a * r, y - b * r, col, 1.8)
    circle(ctx, x + a * r, y - b * r, 2.6, col)
    ctx.font = '600 11px Manrope, sans-serif'
    ctx.fillStyle = col
    ctx.textAlign = 'center'
    ctx.fillText('XYZ'[i], x + a * (r + 10), y - b * (r + 10) + 4)
  }
  circle(ctx, x, y, 3, '#eaf3ff')
}
export function drawLattice(ctx, v, w, h, now) {
  const mobile = w < 560,
    { apply, project, scale, cx, cy } = projection(v, w, h, mobile)
  const { atoms, edges, cell } = v.model
  const zMin = min(...atoms.map((a) => a.p[2])),
    zMax = max(...atoms.map((a) => a.p[2]))
  const cut = zMin + v.depth * (zMax - zMin)
  const show = atoms.filter((a) => a.p[2] <= cut + 0.002 && !v.hidden.has(a.el))
  const selected = atoms[v.selected],
    focus = selected ? new Set([selected, ...selected.neighbors]) : null
  const pieces = [],
    memo = new Map()
  const anim = clamp((now - v.since) / 850, 0, 1)
  const expand = 1 + Math.pow(1 - anim, 3) * 0.3
  const selectedGroup = v.focus
  function intensity(a) {
    return focus ? (focus.has(a) ? 1 : 0.15) : selectedGroup ? (selectedGroup === a.el ? 1 : 0.13) : 1
  }
  const spread = v.spread
  const transform = (p) => p.map((x, i) => x * expand * (i === 2 ? spread : 1))
  const xyz = (p) => project(transform(p))
  // Dashed bounding guide. It follows the lattice, including the layer spacing.
  if (v.frame) {
    const hex = v.id !== 1,
      sides = hex ? 6 : 4
    const radius = [6.1, 5.04, 5, 5, 5.45, 5.45][v.id]
    const corner = (i, z) =>
      xyz([
        cos(((i + (hex ? 0 : 0.5)) * tau) / sides) * radius,
        sin(((i + (hex ? 0 : 0.5)) * tau) / sides) * radius,
        z,
      ])
    ctx.setLineDash([4, 6])
    for (let i = 0; i < sides; i++) {
      const low = corner(i, zMin),
        high = corner(i, cut)
      for (const [p, q] of [
        [low, high],
        [low, corner(i + 1, zMin)],
        [high, corner(i + 1, cut)],
      ]) {
        line(ctx, p.x, p.y, q.x, q.y, '#86cfff48', 1.15)
      }
    }
    ctx.setLineDash([])
  }
  if (v.cell) {
    const p = Array.from({ length: 8 }, (_, k) =>
      xyz(cell.basis[0].map((_, j) => cell.basis.reduce((s, b, l) => s + (((k >> l) & 1) - 0.5) * b[j], 0))),
    )
    for (let k = 0; k < 8; k++)
      for (const mask of [1, 2, 4])
        if (!(mask & k)) {
          const a = p[k],
            b = p[k | mask]
          line(ctx, a.x, a.y, b.x, b.y, '#69f4dbb0', 1.6)
        }
  }
  for (const a of show) {
    const t = clamp((now - (a.start || -5000)) / 670, 0, 1)
    const p = transform(a.p)
    if (t < 1 && a.el) p[2] += 4 * (1 - t) ** 3
    const pt = project(p)
    const radius = elements[a.el || a.base][2] * pt.s * v.size
    const r = radius * (a.el ? 1 + 0.24 * sin(t * Math.PI) : 0.87)
    const { x, y, z } = pt,
      el = a.el,
      changed = el && el !== a.base
    const isSelected = a === selected,
      over = a.idx === v.over
    Object.assign(pt, { r, a })
    memo.set(a, pt)
    pieces.push({
      z: isSelected ? 999 : z,
      draw() {
        ctx.globalAlpha = intensity(a) * clamp(0.94 + z * 0.03, 0.65, 1)
        if (over || isSelected || changed || t < 1) {
          const c = el ? elements[el][1] : '#ff9576'
          ctx.globalAlpha = 1
          const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.3)
          glow.addColorStop(0.15, c + '8c')
          glow.addColorStop(1, c + '00')
          circle(ctx, x, y, r * 2.3, glow)
          if (over || isSelected || changed)
            circle(ctx, x, y, r + 4, null, isSelected ? '#fff' : over ? '#afffeb' : c, 1.5)
          if (t < 1) circle(ctx, x, y, r * (1 + 2 * t), null, c + '80', 2)
        }
        if (el) {
          ctx.drawImage(ballSprite(elements[el][1]), x - r, y - r, r * 2, r * 2)
        } else {
          ctx.setLineDash([3, 3])
          circle(ctx, x, y, r, '#07192eee', '#73f2d4', 1.7)
          ctx.setLineDash([])
          line(ctx, x - r * 0.45, y, x + r * 0.45, y, '#73f2d4', 1.8)
          line(ctx, x, y - r * 0.45, x, y + r * 0.45, '#73f2d4', 1.8)
        }
        if (el && (v.labels || over || isSelected) && r > 8) {
          ctx.font = '800 ' + clamp(r * 0.83, 9, 18) + 'px Manrope, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillStyle = '#071832'
          ctx.fillText(el, x, y + r * 0.27)
        }
      },
    })
  }
  if (v.bonds)
    for (const [a, b] of edges) {
      const p = memo.get(a),
        q = memo.get(b)
      if (!p || !q || !a.el || !b.el) continue
      pieces.push({
        z: min(p.z, q.z) - 0.01,
        draw() {
          ctx.globalAlpha = min(intensity(a), intensity(b)) * clamp(0.86 + (p.z + q.z) * 0.024, 0.43, 1)
          cylinder(ctx, p, q)
        },
      })
    }
  pieces.sort((a, b) => a.z - b.z).forEach((o) => o.draw())
  ctx.globalAlpha = 1
  v.hits = [...memo.values()].sort((a, b) => b.z - a.z)
  const q = coordination(selected, v.pair)
  if (q && memo.has(selected) && memo.has(q.x) && memo.has(q.y)) {
    const middle = memo.get(selected)
    for (const other of [memo.get(q.x), memo.get(q.y)]) {
      const dx = other.x - middle.x,
        dy = other.y - middle.y,
        L = Math.hypot(dx, dy)
      if (L > middle.r + other.r)
        line(
          ctx,
          middle.x + (dx * middle.r) / L,
          middle.y + (dy * middle.r) / L,
          other.x - (dx * other.r) / L,
          other.y - (dy * other.r) / L,
          '#ffdf83',
          2.6,
        )
      circle(ctx, other.x, other.y, other.r + 2, null, '#ffdf83', 1.7)
    }
  }
  const anchor = selected || show.find((a) => a.idx === v.over) || show.find((a) => a.el && a.el !== a.base)
  const point = memo.get(anchor)
  if (!v.experiment && point && (!v.focus || anchor.el === v.focus) && (!v.labels || selected)) {
    const { x, y, r } = point
    const el = anchor.el,
      title = el ? el + '  ·  ' + elements[el][0] : 'Вакансия'
    const c = el ? elements[el][1] : '#71eacc'
    ctx.font = '700 13px Manrope, sans-serif'
    ctx.textAlign = 'left'
    const box = ctx.measureText(title).width + 24
    const sign = x > cx ? 1 : -1
    const l = clamp(x + sign * (r + 72) - (sign < 0 ? box : 0), 10, w - 10 - box)
    const Y = clamp(y - 45 - r, mobile ? 135 : 165, h - 112)
    if (x >= 0 && x < w && y >= 0 && y < h) {
      line(ctx, x, y - r - 2, l + box * 0.5, Y, c + 'd0', 1.1)
      circle(ctx, x, y - r - 2, 2.7, c)
      ctx.beginPath()
      ctx.roundRect(l, Y - 16, box, 32, 9)
      ctx.fillStyle = '#0c1b2bf7'
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = c + '85'
      ctx.stroke()
      ctx.fillStyle = c
      ctx.fillText(title, l + 12, Y + 5)
    }
  }
  if (!mobile && !v.experiment) triad(ctx, apply, 61, h - 137)
  ctx.fillStyle = '#8aa2bf'
  ctx.textAlign = 'left'
  ctx.font = '500 11px Manrope, sans-serif'
  if (v.scaleBar) {
    const len = scale > 82 ? 1 : 2,
      x = 24,
      y = h - 91
    line(ctx, x, y, x + scale * len, y, '#b8ccde')
    for (const X of [x, x + len * scale]) line(ctx, X, y - 3, X, y + 3, '#b8ccde')
    ctx.fillText(len + ' Å', x, y - 6)
  }
}
