import { data, paint } from './data.js'
import { $, button as btn, icon } from './ui.js'
import { clamp, line, circle, ballSprite } from './render.js'

const stories = [
  [
    [
      'В породе',
      'Горячие растворы встречаются с породами, содержащими хром или ванадий.',
      'Из раствора осаждается берилл. Для изумруда нужен ещё и источник окраски.',
      'Новые слои нарастают на гранях. Кристалл может захватить каплю раствора или соседний минерал.',
      'Зелёный берилл с характерной окраской изумруда может сохранить следы роста в виде включений.',
    ],
    [
      'Гидротермальный рост',
      'В герметичном аппарате компоненты берилла растворяются в горячей воде под давлением.',
      'В зоне роста закреплена затравка. На её поверхности уже есть упорядоченная решётка.',
      'Поток раствора подводит компоненты к затравке. Разность температур помогает поддерживать рост.',
      'Синтетический изумруд имеет структуру берилла. В нём тоже возможны включения и зоны роста.',
    ],
  ],
  [
    [
      'В мантии',
      'На глубине порядка 150–200 км давление и температура благоприятны для алмаза. Углерод поступает из флюида или расплава.',
      'Атомы углерода выстраиваются в алмазную решётку. У каждого внутреннего атома четыре соседа.',
      'Кристалл наращивает новые грани. Между эпизодами роста могут проходить миллионы лет.',
      'Вулканическая порода быстро выносит уже сформированный алмаз к поверхности.',
    ],
    [
      'Рост HPHT',
      'Пресс создаёт высокое давление. Источник углерода и металлический растворитель нагреваются.',
      'Затравка алмаза задаёт строение будущего кристалла.',
      'Углерод растворяется в горячем металле и кристаллизуется в более прохладной зоне на затравке.',
      'Получается алмаз. Могут остаться металлические включения или секторы роста. Ещё один метод синтеза — CVD.',
    ],
  ],
  [
    [
      'В породе',
      'При метаморфизме богатых алюминием пород в среде с малым содержанием кремнезёма может расти корунд.',
      'В устойчивом зародыше корунда каждый ион алюминия окружён шестью ионами кислорода.',
      'Примеси попадают на места алюминия в ходе роста. Их распределение может быть неравномерным.',
      'Грани сохраняют историю роста. Для природного корунда возможны прямые или угловатые полосы окраски.',
    ],
    [
      'Метод Вернейля',
      'В горелку поступает тонкий порошок оксида алюминия с добавками для окраски.',
      'Капли расплавленного материала попадают на опору, где начинается кристаллизация.',
      'Опора медленно опускается. Расплав сверху затвердевает, наращивая округлую булю.',
      'В такой буле можно обнаружить изогнутые полосы роста и газовые пузырьки. Это признаки конкретного метода.',
    ],
  ],
  [
    [
      'В породе',
      'Раствор, богатый кремнезёмом, заполняет трещины и пустоты породы.',
      'На стенке полости образуется зародыш кварца. Тетраэдры SiO₄ объединяются через общие вершины.',
      'В свободном пространстве растут призматические кристаллы. В них могут попасть следы железа.',
      'Окраска может возникнуть после роста. Для аметиста важно облучение, для некоторых цитринов — нагрев.',
    ],
    [
      'Гидротермальный рост',
      'В автоклаве в горячем растворе под давлением растворяют исходный кварц.',
      'Затравочная пластина задаёт ориентацию нового кварца.',
      'Из раствора на затравке осаждается кремнезём. Ионы примесей могут встраиваться в кристалл.',
      'Цвет зависит от примесей и дальнейшей обработки. Подходящий кварц с железом может стать фиолетовым при облучении.',
    ],
  ],
]
const titles = ['Исходная среда', 'Начало роста', 'Новые слои', 'Сформированный кристалл']
const stageAt = (v) => Math.min(3, Math.floor(v.growth * 3 + 0.0001))
const story = (v) => stories[[0, 1, 2, 2, 3, 3][v.id]]
const section = (name, t, body) =>
  '<div class="panel explanation"><div class="caption">' + icon(name) + t + '</div><p>' + body + '</p></div>'
function explanation(v) {
  const j = stageAt(v),
    [natural, lab] = story(v)
  return (
    '<div class="panel"><small>Этап ' +
    (j + 1) +
    ' из 4</small><h3>' +
    titles[j] +
    '</h3></div>' +
    section('grow', 'Природа', natural[j + 1]) +
    section('flask', 'Лаборатория', lab[j + 1])
  )
}
export function growthPanel(v) {
  return (
    '<div id="readout" data-step="' +
    stageAt(v) +
    '">' +
    explanation(v) +
    '</div>' +
    btn('diagnose', 'focus', 'Определить происхождение', 'outline')
  )
}
export function growthDock(v) {
  return (
    '<div class="timeline"><div class="row">' +
    btn('play', v.playing ? 'pause' : 'play', '', 'primary', v.playing ? 'Пауза' : 'Запустить рост') +
    '<input type="range" data-opt="growth" aria-label="Этап роста" value="' +
    v.growth +
    '" min="0" max="1" step=".001">' +
    btn('restart', 'reset', '', 'square', 'Сначала') +
    '</div>' +
    '<div class="row">' +
    ['Среда', 'Зародыш', 'Рост', 'Результат']
      .map((t, i) => btn('step:' + i, null, t, stageAt(v) === i ? 'current' : ''))
      .join('') +
    '</div></div>'
  )
}
function poly(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath()
  for (const p of points) ctx.lineTo(...p)
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}
const random = (i) => Math.abs(Math.sin(i * 454.354 + 679.45) * 6521.274) % 1
function rock(ctx, r) {
  const p = (i, a) => {
    let t = (i / 24) * Math.PI * 2
    return [Math.cos(t) * a * r, Math.sin(t) * a * r]
  }
  for (let i = 0; i < 24; i++) {
    const a = p(i, 0.71 + random(i) * 0.26),
      b = p(i + 1, 0.71 + random((i + 1) % 24) * 0.26)
    const c = p(i, 1.06),
      d = p(i + 1, 1.06)
    poly(ctx, [a, b, c], 'hsl(212,20%,' + (17 + random(i + 4) * 27) + '%)')
    poly(ctx, [b, c, d], 'hsl(210,20%,' + (12 + random(i + 1) * 15) + '%)')
    poly(ctx, [a, b, [a[0] * 1.11, a[1] * 1.1]], '#bccfec35')
  }
}
function chamber(ctx, r, id) {
  const grad = ctx.createLinearGradient(-r, 0, r, 0)
  ;['#1f3554', '#607997', '#1c3652', '#223b51', '#99b7cd', '#162538'].forEach((color, i) =>
    grad.addColorStop(i / 5, color),
  )
  ctx.beginPath()
  ctx.roundRect(-0.75 * r, -0.84 * r, 1.5 * r, 1.68 * r, 0.23 * r)
  ctx.fillStyle = '#0c1d2a'
  ctx.fill()
  ctx.lineWidth = r * 0.083
  ctx.strokeStyle = grad
  ctx.stroke()
  for (const dir of [-1, 1]) {
    ctx.fillStyle = grad
    ctx.fillRect(-r * 0.78, r * dir * 0.83 - r * 0.08, r * 1.56, r * 0.16)
    for (let k = -1; k <= 1; k += 2) circle(ctx, k * r * 0.66, dir * r * 0.83, r * 0.04, '#cad8e7', '#43526a')
    for (let k = -3; k <= 3; k++)
      line(ctx, dir * r * 0.86, k * r * 0.17, dir * r * 0.72, k * r * 0.17, '#fe7e4e', r * 0.045)
  }
  const heat = ctx.createLinearGradient(0, -r, 0, r)
  heat.addColorStop(0, '#76d7ff44')
  heat.addColorStop(0.48, '#34779f1a')
  heat.addColorStop(1, '#ff843b75')
  ctx.fillStyle = heat
  ctx.fillRect(-r * 0.68, -r * 0.74, r * 1.36, r * 1.48)
  for (let i = 0; i < 50; i++) {
    const x = (random(i) - 0.5) * r * 1.22,
      y = (random(i + 50) * 0.1 + 0.625) * r
    circle(ctx, x, y, random(i + 100) * r * 0.047, id === 1 ? '#526078' : '#b0c8da77')
  }
}
function flame(ctx, r, t) {
  const k = ctx.createLinearGradient(-r * 0.5, 0, r * 0.5, 0)
  k.addColorStop(0, '#406796')
  k.addColorStop(0.5, '#acbbc6')
  k.addColorStop(1, '#243451')
  ctx.fillStyle = k
  ctx.fillRect(-r * 0.13, -r, r * 0.26, r * 0.31)
  ctx.fillRect(-r * 0.16, r * 0.48, r * 0.32, r * 0.51)
  ctx.fillRect(-r * 0.37, r * 0.5, r * 0.74, r * 0.12)
  for (let j = 0; j < 10; j++) {
    const w = (0.43 - j * 0.028) * r
    const g = ctx.createLinearGradient(0, -r * 0.68, 0, 0.15 * r)
    g.addColorStop(0, j > 6 ? '#eeffeea0' : '#36b9f58c')
    g.addColorStop(1, '#ff704700')
    poly(
      ctx,
      [
        [-w * 0.25, -r * 0.69],
        [w * 0.25, -r * 0.69],
        [w, r * (0.06 + Math.sin(t * 100 + j) * 0.1)],
        [-w, r * 0.15],
      ],
      g,
    )
  }
}
// The radial and axial dimensions advance independently as each face grows.
function growthMesh(ctx, id, r, t, color, lab) {
  const boule = lab && (id === 2 || id === 3)
  const n = boule ? 18 : id === 1 ? 4 : 6
  let scales =
    id === 1
      ? [
          [0.001, -1.1],
          [1.06, 0],
          [0.001, 1.1],
        ]
      : id === 0
        ? [
            [0.65, -1],
            [0.66, 0.95],
            [0.53, 1.05],
          ]
        : id >= 4
          ? [
              [0.55, -1],
              [0.6, 0.52],
              [0.002, 1.26],
            ]
          : [
              [0.48, -1],
              [0.82, -0.39],
              [0.82, 0.39],
              [0.48, 1],
            ]
  if (boule)
    scales = [
      [0.2, -1],
      [0.46, -0.45],
      [0.65, 0.45],
      [0.62, 0.8],
      [0.52, 0.95],
      [0.14, 1],
    ]
  const angle = t * 2.2 + 0.3
  const rings = scales.map(([rad, z]) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI + angle,
        x = Math.cos(a) * r * rad,
        y = Math.sin(a) * r * rad
      return [x, -z * r + y * 0.27, y]
    }),
  )
  const faces = [rings.at(-1)]
  for (let j = 1; j < rings.length; j++)
    for (let k = 0; k < n; k++) {
      const a = rings[j - 1],
        b = rings[j],
        l = (k + 1) % n
      faces.push([a[k], a[l], b[l], b[k]])
    }
  const depth = (f) => f.reduce((s, p) => s + p[2] / f.length, 0)
  faces.sort((a, b) => depth(a) - depth(b))
  for (const f of faces) {
    const gradient = ctx.createLinearGradient(f[0][0], -r, f[1][0] + 1, r)
    gradient.addColorStop(0, '#e4ffffce')
    gradient.addColorStop(0.14, color + 'de')
    gradient.addColorStop(0.66, color + 'a0')
    gradient.addColorStop(1, '#011429db')
    poly(ctx, f, gradient, '#dcffff88', 0.8)
    const light = 0.5 + Math.sin(f[0][0] * 0.048) * 0.5
    poly(ctx, f, 'rgba(0,13,38,' + light * 0.48 + ')')
    if (f.length === 4 && f[0][2] + f[1][2] > 0)
      for (let q = 0.1; q < 1; q += 0.13) {
        const a = f[0].map((x, i) => x * (1 - q) + f[3][i] * q),
          b = f[1].map((x, i) => x * (1 - q) + f[2][i] * q)
        line(ctx, a[0], a[1], b[0], b[1], '#d0faff4d', 0.8)
      }
  }
  poly(ctx, rings.at(-1), '#e1ffff4f', '#eeffffa5')
}
export function drawGrowth(ctx, v, w, h, dt) {
  if (v.playing) {
    v.growth = Math.min(1, v.growth + dt / 12500)
    if (v.growth >= 1) v.playing = false
  }
  const rd = $('#readout')
  if (rd && +rd.dataset.step !== stageAt(v)) {
    rd.dataset.step = stageAt(v)
    rd.innerHTML = explanation(v)
  }
  const slider = $('#dock input')
  if (slider) slider.value = v.growth
  const play = $('#dock [data-action="play"]')
  if (play && play.title !== (v.playing ? 'Пауза' : 'Запустить рост')) $('#dock').innerHTML = growthDock(v)
  document
    .querySelectorAll('#dock .timeline .row:last-child button')
    .forEach((b, j) => b.classList.toggle('current', stageAt(v) === j))
  const t = v.growth,
    small = w < 480,
    y = h * 0.5
  const r = Math.min(w * 0.21, (h - 285) * 0.38)
  const label = (str, x, y, s, col = '#d7e5f6') => {
    ctx.fillStyle = col
    ctx.font = '650 ' + s + 'px Manrope, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(str, x, y)
  }
  for (let j = 0; j <= 1; j++) {
    const x = w * (0.26 + j * 0.48),
      hot = j && (v.id === 2 || v.id === 3)
    label(j ? 'Лаборатория' : 'Природа', x, y - r - 29, small ? 14 : 18, j ? '#63efd3' : '#e6f3ff')
    ctx.save()
    ctx.translate(x, y)
    if (!j) {
      const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      bg.addColorStop(0, '#15314a')
      bg.addColorStop(1, v.id === 1 ? '#b25034' : '#0a2538')
      circle(ctx, 0, 0, r, bg)
      rock(ctx, r)
    } else if (hot) flame(ctx, r, t)
    else chamber(ctx, r, v.id)
    const sprite = ballSprite(v.id === 1 ? '#b0dcff' : paint[v.id])
    for (let i = 0; i < 65; i++) {
      const k = (t * 5 + random(i + 5)) % 1,
        angle = i * 3.243 + 0.45 * Math.sin(t * 8 + i),
        rad = r * (0.74 - k * 0.6)
      const xx = hot ? (random(i) - 0.5) * 0.39 * r : Math.cos(angle) * rad * (j ? 0.87 : 1),
        yy = hot ? (k - 0.68) * r : Math.sin(angle) * rad
      const radius = (0.009 + random(i) * 0.017) * r
      ctx.globalAlpha = 0.65 * (1 - t * t) * Math.sin(k * Math.PI)
      ctx.drawImage(sprite, xx - radius, yy - radius, radius * 2, radius * 2)
    }
    ctx.globalAlpha = 1
    const growth = clamp((t - 0.17) * 1.3, 0, 1)
    if (growth > 0 || (j && !hot)) {
      const size = (0.067 + 0.47 * growth) * r
      if (hot) ctx.translate(0, r * 0.54 - size)
      if (j && !hot) {
        ctx.fillStyle = '#eaffffd0'
        ctx.fillRect(-r * 0.19, 0, r * 0.38, r * 0.048)
      }
      growthMesh(ctx, v.id, size, t, v.id === 1 ? '#d3ecff' : paint[v.id], j)
    }
    ctx.restore()
    label(story(v)[j][0], x, y + r + 29, small ? 11 : 14)
  }
  label(
    'Условная шкала времени · ' + titles[stageAt(v)].toLowerCase(),
    w / 2,
    h - 129,
    small ? 11 : 13,
    '#97abc2',
  )
}
