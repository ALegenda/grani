import { clamp, ballSprite, drawLattice, circle, line } from './render.js'
import { lattice, host, dopants, distance } from './lattice.js'
import { $, button as btn, icon, elements } from './ui.js'
import { drawCut, attenuation } from './optics.js'
import { data } from './data.js'

const routes = [
  [
    'Берилл и хром',
    'Появление изумруда',
    ['Гошенит', 'Замещение', 'Изумруд'],
    [
      'Чистый берилл бесцветен. Здесь в центре октаэдра из шести атомов кислорода находится алюминий.',
      'При росте Cr³⁺ может занять место Al³⁺. У этих ионов одинаковый заряд. Движение шариков показывает смену состава.',
      'В окружении кислорода уровни энергии хрома расщепляются. Проходящий свет приобретает зелёный оттенок.',
    ],
  ],
  [
    'Алмаз и азот',
    'Изменение окраски',
    ['Алмаз', 'Замещение', 'Жёлтый алмаз'],
    [
      'Четыре соседа вокруг центрального атома образуют тетраэдр. Сеть продолжается во все стороны.',
      'При росте алмаза место углерода может занять азот. Здесь показан одиночный атом азота.',
      'Такой дефект поглощает часть синего света. Скопления азота могут влиять на цвет иначе.',
    ],
  ],
  [
    'Рубин и сапфир',
    'Две окраски корунда',
    ['Рубин', 'Чистый корунд', 'Синий сапфир'],
    [
      'В первом образце место алюминия занимает Cr³⁺. Корунд с насыщенной красной окраской называют рубином.',
      'Для сравнения вернём на оба места Al³⁺. Без окрашивающих примесей корунд бесцветен.',
      'В другом образце два соседних места занимают Fe²⁺ и Ti⁴⁺. Суммарный заряд пары сохраняется. Становится возможен перенос электрона.',
    ],
  ],
  [
    'Аметист → цитрин',
    'Нагрев природного кварца',
    ['Аметист', 'Потеря цвета', 'Цитрин'],
    [
      'У фиолетового кварца есть центры окраски, связанные с железом. Они возникают под действием облучения.',
      'При нагреве часть центров разрушается. Атомы на схеме колеблются сильнее, основной каркас кварца сохраняется.',
      'У некоторых образцов возникает жёлтая окраска, связанная с железом. В других случаях кварц бледнеет или зеленеет.',
    ],
  ],
]
const map = [0, 1, 2, 2, 3, 3]
export function startChange(v) {
  const route = map[v.id]
  const id = [0, 1, 3, 4][route],
    m = lattice(id)
  const centers = m.impuritySites
  const spots = new Set(centers)
  for (const a of centers) for (const b of a.neighbors) spots.add(b)
  const mid = [0, 1, 2].map((k) => centers.reduce((r, a) => r + a.p[k] / centers.length, 0))
  for (const a of spots) {
    a.home = a.p.map((x, k) => x - mid[k])
    a.p = [...a.home]
  }
  v.demo = {
    route,
    t: 0,
    playing: false,
    id,
    centers,
    model: { atoms: [...spots], edges: m.edges.filter(([a, b]) => spots.has(a) && spots.has(b)) },
    over: -1,
    selected: -1,
    depth: 1,
    hidden: new Set(),
    size: 1.07,
    zoom: [2.6, 2.45, 1.88, 2.55][route],
    pitch: 0.26,
    yaw: 0.56,
    orth: true,
    spread: 1,
    frame: false,
    labels: true,
    bonds: true,
    cell: false,
    focus: '',
    since: -2000,
    experiment: true,
    finish: 1,
    thickness: 1,
  }
}
export function changeTitle(v) {
  const route = routes[v.demo.route]
  return '<h1>' + route[0] + '</h1><p>' + route[1] + '</p>'
}
const phase = (d) => (d.t < 0.28 ? 0 : d.t < 0.72 ? 1 : 2)
function narrative(d) {
  const route = routes[d.route]
  return (
    '<small>Шаг ' +
    (phase(d) + 1) +
    ' из 3</small><h3>' +
    route[2][phase(d)] +
    '</h3><p>' +
    route[3][phase(d)] +
    '</p>'
  )
}
export function changePanel(v) {
  const d = v.demo
  return (
    '<div class="panel editor"><div class="caption">' +
    icon('flask') +
    'Опыты</div>' +
    routes
      .map((r, i) => btn('route:' + i, null, r[0], 'outline ' + (i === d.route ? 'active' : '')))
      .join('') +
    '</div>' +
    '<div class="panel"><div id="readout" data-step="' +
    phase(d) +
    '">' +
    narrative(d) +
    '</div></div><div class="panel"><p>' +
    [
      'Сравниваются составы при росте. Здесь показан один из возможных механизмов окраски изумруда.',
      'Схема сравнивает алмазы с разными примесями. Отдельный дефект показан в увеличенном масштабе.',
      'Это три разных состава. Нагрев рубина не заменит хром на железо с титаном.',
      'Ускоренный пример для подходящего образца. После нагрева природный камень остаётся природным, но считается обработанным.',
    ][d.route] +
    '</p></div>'
  )
}
export function changeDock(v) {
  const d = v.demo
  return (
    '<div class="timeline"><div class="row">' +
    btn('animate', d.playing ? 'pause' : 'play', d.playing ? 'Пауза' : 'Запуск', 'primary') +
    '<input type="range" data-opt="demo" aria-label="Ход опыта" value="' +
    d.t +
    '" min="0" max="1" step=".001">' +
    btn('replay', 'reset', '', 'square', 'Сначала') +
    '</div>' +
    '<div class="row">' +
    routes[d.route][2].map((t, i) => btn('jump:' + i, null, t, phase(d) === i ? 'current' : '')).join('') +
    '</div></div>'
  )
}
const smooth = (x) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
function interpolate(a, b, t) {
  return a.map((e, i) => e * (1 - t) + t * b[i])
}
export function drawExperiment(ctx, v, w, h, dt, now) {
  const d = v.demo
  if (d.playing) {
    d.t = Math.min(1, d.t + dt / 9600)
    if (d.t === 1) d.playing = false
  }
  const t = d.t,
    i = d.route
  const rd = $('#readout')
  if (+rd.dataset.step !== phase(d)) {
    rd.dataset.step = phase(d)
    rd.innerHTML = narrative(d)
  }
  if ($('#dock .primary span').textContent !== (d.playing ? 'Пауза' : 'Запуск'))
    $('#dock').innerHTML = changeDock(v)
  $('#dock input').value = t
  document
    .querySelectorAll('#dock .timeline .row:last-child button')
    .forEach((b, j) => b.classList.toggle('current', phase(d) === j))
  const u = smooth((t - 0.26) / 0.47),
    r = smooth((t - 0.14) / 0.26),
    b = smooth((t - 0.55) / 0.32)
  const blank = [0.045, 0.035, 0.025]
  d.tint =
    i === 2 || i === 3
      ? interpolate(interpolate(attenuation[i === 2 ? 2 : 4], blank, r), attenuation[i === 2 ? 3 : 5], b)
      : interpolate(blank, attenuation[i], u)
  const sel = d.centers[0]
  sel.el =
    i === 0
      ? t < 0.5
        ? 'Al'
        : 'Cr'
      : i === 1
        ? t < 0.5
          ? 'C'
          : 'N'
        : i === 2
          ? t < 0.28
            ? 'Cr'
            : t < 0.71
              ? 'Al'
              : 'Fe'
          : 'Fe'
  if (i === 2) d.centers[1].el = t < 0.71 ? 'Al' : 'Ti'
  const transition = i === 2 ? (t < 0.5 ? r : b) : u
  for (const a of d.model.atoms) {
    a.p = a.home.map((x, k) => {
      if (i === 3) return x + 0.14 * t * Math.sin(t * 145 + k + a.idx)
      if (!d.centers.includes(a) || k !== 2 || (i === 2 && a !== sel && t < 0.5)) return x
      return x + Math.pow(Math.sin(transition * Math.PI), 3) * (transition < 0.5 ? 2 : -2)
    })
  }
  const compact = w < 515
  const cx = compact ? w / 2 : w * 0.265,
    cy = compact ? h * 0.335 : h * 0.485
  const gx = compact ? w / 2 : w * 0.745,
    gy = compact ? h * 0.652 : h * 0.49
  const size = Math.min(w * (compact ? 0.4 : 0.43), h * (compact ? 0.245 : 0.54))
  d.yaw = 0.6 + t * 2.5
  d.pitch = 0.31
  ctx.save()
  ctx.translate(cx - size / 2, cy - size / 2)
  d.objectSize = size
  drawLattice(ctx, d, size, size, now)
  ctx.restore()
  const title = (x, y, s, col = '#d9e7f9', font = 14) => {
    ctx.fillStyle = col
    ctx.textAlign = 'center'
    ctx.font = '700 ' + font + 'px Manrope, sans-serif'
    ctx.fillText(s, x, y)
  }
  if (!compact) title(w * 0.514, cy + 4, '→', '#72efce', 29)
  const gap = size * 0.63
  title(
    cx,
    cy + gap,
    i === 3
      ? 'Центр окраски с Fe'
      : i === 2
        ? t < 0.28
          ? 'Cr³⁺ и Al³⁺'
          : t < 0.71
            ? 'Al³⁺ и Al³⁺'
            : 'Fe²⁺ и Ti⁴⁺'
        : elements[sel.el][0],
  )
  title(gx, gy + gap, routes[i][2][phase(d)], '#6aefd2')
  drawCut(
    ctx,
    {
      ...d,
      zoom: 1,
      id: [0, 1, 2, 5][i],
      pitch: 1.14,
      yaw: 0.24 + 0.84 * t,
      location: [gx, gy, size * 0.36],
      moving: d.playing || v.scrub,
    },
    w,
    h,
    true,
    now,
  )
}
