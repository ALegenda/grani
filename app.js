import { $, button as btn, icon, thumb, sphere, elements } from './ui.js'
import { data, experiments, indices } from './data.js'
import { lattice, dopants, host, elementsFor, nominal, distance, coordination } from './lattice.js'
import { clamp, drawLattice, setup } from './render.js'
import { drawCut, drawSpectrum } from './optics.js'
import { dialogAction, openDialog } from './learn.js'
import { startChange, drawExperiment, changeTitle, changePanel, changeDock } from './experiments.js'
import { drawGrowth, growthPanel, growthDock } from './growth.js'
const scene = $('#scene'),
  stage = $('#stage'),
  tools = $('#tools')
const v = { id: 0, mode: 'lattice', page: 'lab', spin: false, growth: 0, playing: false }
const order = [0, 2, 3, 1, 4, 5]
const isMobile = () => window.innerWidth <= 900
const autoplay = () => !matchMedia('(prefers-reduced-motion: reduce)').matches
const action = (val, name, title, active) => btn(val, name, title, 'dockbtn' + (active ? ' active' : ''))
const tab = (val, name, title, active) => btn(val, name, title, active ? 'active' : '')
const hasColor = () =>
  v.model.atoms.some(
    (a) =>
      a.el === dopants[v.id][0] &&
      (v.id !== 3 || v.model.atoms.some((b) => b.el === 'Ti' && distance(a, b) < 3.15)),
  )
const dirty = () => v.model.atoms.some((a, j) => a.el !== v.initial[j])
function viewDefault() {
  Object.assign(v, {
    pitch: v.mode === 'cut' ? 1.23 : 0.37,
    yaw: v.mode === 'cut' ? 0.42 : 0.66,
    zoom: 1,
    orth: false,
    depth: 1,
    spread: 1,
    frame: true,
    cell: false,
    bonds: true,
    labels: false,
    scaleBar: false,
    size: 1,
    over: -1,
    focus: '',
    spin: false,
    pop: '',
    projection: 'free',
    hidden: new Set(),
  })
}
function choose(i) {
  const model = lattice(i)
  if (i !== 1) model.impuritySites.forEach((a, j) => (a.el = dopants[i][j]))
  Object.assign(v, {
    id: i,
    model,
    initial: model.atoms.map((a) => a.el),
    history: [],
    selected: -1,
    editing: false,
    since: performance.now(),
    wavelength: 535,
    thickness: 1,
    playing: false,
    growth: 0,
    finish: 1,
  })
  viewDefault()
  if (v.page === 'changes') {
    startChange(v)
    v.demo.playing = autoplay()
  }
  if (v.page === 'growth') v.playing = autoplay()
  render()
}
function controls() {
  $('nav').innerHTML = [
    ['lab', 'atom', '3D-лаборатория'],
    ['changes', 'flask', 'Опыты'],
    ['growth', 'grow', 'Рост кристаллов'],
    ['compare', 'compare', 'Сравнение'],
    ['quiz', 'quiz', 'Тест'],
  ]
    .map(([id, name, t]) => tab(id, name, t, v.page === id))
    .join('')
  $('#collection').innerHTML = order
    .map(
      (i) =>
        '<button class="stone ' +
        (i === v.id ? 'active' : '') +
        '" data-action="select:' +
        i +
        '" aria-pressed="' +
        (i === v.id) +
        '">' +
        thumb(i) +
        '<span><strong>' +
        data[i][0] +
        '</strong><small>' +
        data[i][1] +
        '</small></span></button>',
    )
    .join('')
  const d = data[v.id]
  const output = v.page === 'lab' ? (hasColor() ? (v.id === 1 ? 'Жёлтый алмаз' : d[0]) : nominal[v.id]) : d[0]
  $('#heading').innerHTML = '<h1>' + output + '</h1><p><b>' + d[5] + '</b><i></i>' + d[6] + ' система</p>'
  const grow = v.page === 'growth' || v.page === 'changes'
  if (v.page === 'changes') $('#heading').innerHTML = changeTitle(v)
  $('#modes').innerHTML = grow
    ? ''
    : [
        ['lattice', 'atom', 'Решётка'],
        ['cut', 'cut', 'Огранка'],
        ['light', 'light', 'Свет'],
      ]
        .map(([id, name, t]) => tab('mode:' + id, name, t, v.mode === id))
        .join('')
  $('#modes').hidden = grow
  $('#jewel').style.display = v.page === 'changes' || (!grow && v.mode === 'cut') ? 'block' : 'none'
  stage.className = grow ? 'growth' : v.mode
  const ex = $('main').classList.contains('expanded')
  $('.top button').innerHTML = icon(ex ? 'shrink' : 'expand')
  $('.top button').title = ex ? 'Свернуть' : 'Развернуть модель'
  $('.top button').setAttribute('aria-label', $('.top button').title)
}
function popover() {
  const cb = (id, t) =>
    '<label><input type="checkbox" data-opt="' + id + '" ' + (v[id] ? 'checked' : '') + '>' + t + '</label>'
  const range = (id, lo, hi, label) =>
    '<label>' +
    label +
    '<input type="range" min="' +
    lo +
    '" max="' +
    hi +
    '" step="0.01" data-opt="' +
    id +
    '" value="' +
    v[id] +
    '"></label>'
  if (!v.pop) return ''
  return (
    '<div class="pop"><div class="row"><h3>' +
    { proj: 'Проекции', layers: 'Слои решётки', look: 'Отображение' }[v.pop] +
    '</h3>' +
    btn('dismiss', 'close', '', '', 'Закрыть настройки') +
    '</div>' +
    (v.pop === 'proj'
      ? '<div class="seg">' +
        ['3D', 'Сверху', 'Спереди', 'Сбоку']
          .map((t, j) => tab('view:' + j, null, t, v.projection === String(j)))
          .join('') +
        '</div><div class="row">' +
        (v.mode === 'lattice'
          ? cb('orth', 'Без перспективы') + cb('scaleBar', 'Масштаб')
          : '<small>Ортографическая проекция</small>') +
        '</div>'
      : v.pop === 'layers'
        ? range('depth', 0, 1, 'Высота среза') +
          range('spread', 1, 2, 'Разнести слои') +
          '<small>Срез идёт снизу вверх вдоль оси Z. Разнесение слоёв меняет только изображение.</small>'
        : range('size', 0.48, 1.35, 'Радиус атомов') +
          '<div class="row">' +
          cb('bonds', 'Связи') +
          cb('labels', 'Символы') +
          cb('frame', 'Контур') +
          '</div>' +
          cb('cell', 'Показать размеры ячейки') +
          (v.cell
            ? '<small>Контур ячейки в центре модели. Положение начала координат условно.</small>'
            : '')) +
    '</div>'
  )
}
function dock() {
  if (v.page === 'changes') {
    $('#dock').innerHTML = changeDock(v)
    $('#floating').innerHTML = ''
    return
  }
  const grow = v.page === 'growth',
    light = v.mode === 'light'
  const inModel = !grow && !light
  $('#dock').innerHTML = grow
    ? growthDock(v)
    : light
      ? ''
      : action('spin', v.spin ? 'pause' : 'rotate', v.spin ? 'Пауза' : 'Вращать', v.spin) +
        action('proj', 'cube', 'Проекции', v.pop === 'proj') +
        (v.mode === 'lattice'
          ? action('layers', 'layer', 'Слои', v.pop === 'layers') +
            btn('look', 'eye', '', 'dockbtn' + (v.pop === 'look' ? ' active' : ''), 'Отображение')
          : action('finish', 'cut', v.finish ? 'Кристалл' : 'Огранить', false))
  $('#floating').innerHTML = !inModel
    ? ''
    : '<div class="zoom">' +
      btn('in', 'plus', '', '', 'Приблизить') +
      btn('out', 'minus', '', '', 'Отдалить') +
      btn('resetView', 'reset', '', '', 'Сбросить вид') +
      '</div>' +
      (v.pop
        ? popover()
        : '<div class="hint">' +
          icon('move') +
          (v.mode === 'lattice'
            ? v.editing
              ? 'Выберите атом или пустой узел'
              : 'Вращайте модель · Нажмите на атом'
            : 'Вращайте камень, чтобы увидеть игру света') +
          '</div>')
}
function experiment() {
  const d = experiments[v.id],
    on = hasColor()
  return (
    '<div class="panel experiment"><div class="caption">' +
    icon('flask') +
    'Эксперимент</div><h3>' +
    d[0] +
    '</h3><p>' +
    d[1] +
    '</p><div class="shelf"><div class="plain">' +
    thumb(v.id) +
    '</div>' +
    icon('arrow') +
    '<div class="tinted ' +
    (on ? (v.id === 1 ? 'yellow' : '') : 'plain') +
    '">' +
    thumb(v.id) +
    '</div><strong>' +
    (on ? (v.id === 1 ? 'Жёлтый алмаз' : data[v.id][0]) : nominal[v.id]) +
    '</strong></div>' +
    btn('dope', on ? 'minus' : 'plus', d[on ? 2 : 3], 'primary wide') +
    '</div>'
  )
}
function inspector() {
  const i = v.id,
    d = data[i],
    a = v.model.atoms[v.selected]
  let html = ''
  if (v.page === 'changes') html = changePanel(v)
  else if (v.page === 'growth') html = growthPanel(v)
  else if (v.mode === 'lattice') {
    const title =
      '<div class="sectiontitle"><h3>' +
      (v.editing ? 'Редактор атомов' : 'Состав решётки') +
      '</h3><div class="rowstart">' +
      (v.history.length ? btn('undo', 'undo', '', '', 'Отменить изменение') : '') +
      (v.editing
        ? btn('finishEdit', 'close', '', '', 'Закрыть редактор')
        : btn('science', 'info', '', '', 'О модели')) +
      '</div></div>'
    if (v.editing) {
      html = '<div class="panel editor">' + title
      if (a) {
        const neighbors = a.neighbors.filter((q) => q.el)
        const cand = [a.base, ...(a.base === host[i] ? dopants[i] : [])]
        html +=
          '<h3 class="rowstart">' +
          (a.el ? sphere(a.el) + elements[a.el][0] + ' · ' + a.el : 'Пустой узел') +
          ' <small>№ ' +
          (a.idx + 1) +
          '</small></h3><div class="stats">' +
          (a.el ? '<small>Атомный номер · ' + elements[a.el][3] + '</small>' : '') +
          'Соседей в модели · ' +
          neighbors.length +
          '<small>' +
          (neighbors.length
            ? neighbors.map((q) => q.el + ' ' + distance(q, a).toFixed(2) + ' Å').join(' · ')
            : 'Нет заполненных соседних узлов') +
          '</small></div>'
        const measure = coordination(a, v.pair)
        if (measure)
          html +=
            '<button class="angle" data-action="angle" title="Показать следующий угол"><span>' +
            measure.x.el +
            ' – ' +
            a.el +
            ' – ' +
            measure.y.el +
            '</span> <b>' +
            measure.angle.toFixed(1).replace('.', ',') +
            '°</b>' +
            icon('next') +
            '</button>'
        html +=
          '<p>' +
          (a.el
            ? a.el === a.base
              ? 'Выбран узел основной решётки.'
              : 'Этот атом занимает место ' + a.base + '.'
            : 'Это вакансия. Заполните её, чтобы восстановить связи.') +
          '</p>'
        const options = cand.filter((x) => x !== a.el)
        if (options.length)
          html +=
            '<small>' +
            (a.el ? 'Заменить на' : 'Добавить атом') +
            '</small><div class="choices">' +
            options
              .map(
                (x) =>
                  '<button class="outline" data-action="set:' +
                  x +
                  '">' +
                  sphere(x) +
                  elements[x][0] +
                  '</button>',
              )
              .join('') +
            '</div>'
        if (a.el) html += btn('remove', 'trash', 'Удалить атом', 'outline danger')
        html +=
          '<div class="row">' +
          btn('prev', null, '← Назад', 'outline') +
          btn('nextAtom', null, 'Далее →', 'outline') +
          '</div>'
      } else {
        const vacancies = v.model.atoms.filter((q) => !q.el)
        html +=
          '<p>Нажмите на шарик в модели, чтобы убрать атом или заменить его примесью. Пустой узел отмечен плюсом.</p><div class="scroll-list">' +
          vacancies
            .map((q) => btn('pick:' + q.idx, 'plus', 'Вакансия № ' + (q.idx + 1), 'outline'))
            .join('') +
          elementsFor[i]
            .map(
              (x) =>
                v.model.atoms
                  .filter((q) => q.el === x)
                  .sort((a, b) => b.neighbors.length - a.neighbors.length)[0],
            )
            .filter(Boolean)
            .map(
              (q) =>
                '<button class="outline" data-action="pick:' +
                q.idx +
                '">' +
                sphere(q.el) +
                'Выбрать ' +
                elements[q.el][0].toLowerCase() +
                '</button>',
            )
            .join('') +
          '</div>'
      }
      if (dirty()) html += btn('restore', 'reset', 'Исходный состав', 'outline')
      html += '</div>'
    } else {
      html =
        '<div class="panel">' +
        title +
        elementsFor[i]
          .map((x) => {
            const num = v.model.atoms.filter((a) => a.el === x).length,
              hidden = v.hidden.has(x)
            return (
              '<div class="element ' +
              (hidden ? 'dim' : '') +
              '"><button ' +
              (!num ? 'disabled' : '') +
              ' data-action="focus:' +
              x +
              '" title="Выделить атомы" ' +
              (v.focus === x ? 'style="color:var(--a)"' : '') +
              '>' +
              sphere(x) +
              '<strong>' +
              x +
              '</strong><span>' +
              elements[x][0] +
              '</span><small>' +
              num +
              '</small></button>' +
              btn('hide:' + x, hidden ? 'hide' : 'eye', '', '', hidden ? 'Показать ' + x : 'Скрыть ' + x) +
              '</div>'
            )
          })
          .join('') +
        btn('edit', 'edit', 'Редактор атомов', 'outline wide') +
        '</div>'
    }
    html += experiment()
  } else if (v.mode === 'cut') {
    html =
      '<div class="panel"><div class="sectiontitle"><h3>' +
      (v.finish ? 'Огранённый камень' : 'Габитус кристалла') +
      '</h3>' +
      btn('science', 'info', '', '', 'О модели') +
      '</div><p>' +
      (v.finish
        ? d[9]
        : [
            'Шестигранная призма берилла',
            'Октаэдр алмаза',
            'Бочонковидный кристалл корунда',
            'Бочонковидный кристалл корунда',
            'Призма кварца с пирамидальной головкой',
            'Призма кварца с пирамидальной головкой',
          ][i] + '. Природная форма зависит от условий роста.') +
      '</p><div class="row n"><small>Показатель преломления</small><strong>≈ ' +
      indices[i] +
      '</strong></div><label>Сила окраски<input data-opt="thickness" type="range" min=".12" max="2.4" step=".02" value="' +
      v.thickness +
      '"></label>' +
      btn('finish', 'cut', v.finish ? 'До огранки' : 'Показать огранку', 'outline wide') +
      '</div>' +
      experiment()
  } else {
    html =
      '<div class="panel"><div class="sectiontitle"><h3>Спектр пропускания</h3>' +
      btn('science', 'info', '', '', 'О модели') +
      '</div><p>Выберите длину волны. Чем выше кривая, тем больше света проходит сквозь образец.</p><div class="row n">Длина волны <b id="wave">' +
      v.wavelength +
      ' нм</b></div><input class="rainbow" data-opt="wavelength" aria-label="Длина волны" type="range" min="400" max="700" step="1" value="' +
      v.wavelength +
      '"><label>Толщина образца<input data-opt="thickness" type="range" min=".12" max="2.4" step=".02" value="' +
      v.thickness +
      '"></label><small>Условные кривые для качественного сравнения.</small></div>' +
      experiment()
  }
  tools.innerHTML = html
}
function render() {
  controls()
  inspector()
  dock()
  invalidate()
}
let raf = 0,
  prev = 0
function invalidate() {
  if (!raf) raf = requestAnimationFrame(frame)
}
function frame(now) {
  raf = 0
  const w = stage.clientWidth,
    h = stage.clientHeight
  const ctx = setup(scene, w, h)
  const dt = clamp(now - prev, 0, 135)
  prev = now
  const growth = v.page === 'growth'
  if (v.spin && !growth) {
    v.yaw += dt * 0.00035
    v.projection = 'free'
  }
  if (v.page === 'changes') drawExperiment(ctx, v, w, h, dt, now)
  else if (growth) drawGrowth(ctx, v, w, h, dt)
  else if (v.mode === 'lattice') drawLattice(ctx, v, w, h, now)
  else if (v.mode === 'cut') drawCut(ctx, v, w, h, hasColor(), now)
  else drawSpectrum(ctx, v, w, h, hasColor())
  if (
    v.spin ||
    v.playing ||
    (v.page === 'changes' && v.demo.playing) ||
    (v.page === 'lab' && v.mode === 'lattice' && (now - v.since < 880 || now - v.changed < 740))
  )
    invalidate()
}
new ResizeObserver(invalidate).observe(stage)
function save() {
  v.history.push(v.model.atoms.map((a) => a.el))
  if (v.history.length > 100) v.history.shift()
}
function setAtom(a, el) {
  if (a.el === el) return
  a.el = el
  a.start = v.changed = performance.now()
  v.hidden.delete(el)
  v.focus = ''
}
function applyList(list) {
  v.model.atoms.forEach((a, j) => setAtom(a, list[j]))
}
function dope() {
  save()
  const active = hasColor(),
    i = v.id
  if (active) {
    for (const a of v.model.atoms) if (a.el && a.el !== a.base) setAtom(a, a.base)
  } else {
    v.model.impuritySites.forEach((a, j) => setAtom(a, dopants[i][j]))
  }
  v.selected = -1
  v.depth = 1
  v.focus = ''
  v.over = -1
  v.hidden.clear()
  render()
}
function selectAtom(j) {
  if ($('main').classList.contains('expanded')) $('main').classList.remove('expanded')
  v.selected = j
  v.pair = 0
  v.focus = ''
  v.editing = true
  v.spin = false
  v.pop = ''
  if (j >= 0) {
    v.hidden.delete(v.model.atoms[j].el)
    v.depth = 1
  }
  render()
  if (isMobile()) tools.firstElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}
function doAction(raw) {
  const [s, arg] = raw.split(':'),
    n = Number(arg)
  const list = v.model.atoms
  if (['guide', 'help', 'science', 'quiz', 'compare', 'diagnose'].includes(s)) {
    if (v.demo) v.demo.playing = false
    v.playing = false
    v.spin = false
    dock()
  }
  if (dialogAction(raw, v)) return
  switch (s) {
    case 'select':
      choose(n)
      return
    case 'home':
      v.page = 'lab'
      v.mode = 'lattice'
      choose(0)
      return
    case 'route':
      choose([0, 1, 2, 4][n])
      if (isMobile()) stage.scrollIntoView({ block: 'start' })
      return
    case 'changes':
      v.page = s
      v.playing = false
      v.spin = false
      startChange(v)
      v.demo.playing = autoplay()
      break
    case 'animate':
      if (v.demo.t === 1) v.demo.t = 0
      v.demo.playing = !v.demo.playing
      dock()
      invalidate()
      return
    case 'replay':
    case 'jump':
      v.demo.t = s === 'jump' ? n / 2 : 0
      v.demo.playing = false
      dock()
      invalidate()
      return
    case 'lab':
    case 'growth':
      v.page = s
      v.playing = s === 'growth' && v.growth === 0 && autoplay()
      v.spin = false
      v.pop = ''
      break
    case 'guide':
    case 'help':
    case 'science':
    case 'quiz':
    case 'compare':
      openDialog(s, v)
      return
    case 'mode':
      v.mode = arg
      viewDefault()
      v.selected = -1
      v.editing = false
      break
    case 'expand':
      $('main').classList.toggle('expanded')
      break
    case 'spin':
      v.spin = !v.spin
      v.pop = ''
      dock()
      invalidate()
      return
    case 'in':
    case 'out':
      v.zoom = clamp(v.zoom * (s === 'in' ? 1.2 : 1 / 1.2), 0.42, 3.5)
      invalidate()
      return
    case 'resetView':
      viewDefault()
      break
    case 'proj':
    case 'layers':
    case 'look':
      v.pop = v.pop === s ? '' : s
      dock()
      return
    case 'dismiss':
      v.pop = ''
      dock()
      return
    case 'view':
      v.spin = false
      v.projection = arg
      v.pitch = [0.37, Math.PI / 2, 0, 0][n]
      v.yaw = [0.43, 0, 0, Math.PI / 2][n]
      v.orth = n !== 0
      if (!v.orth) v.scaleBar = false
      v.pop = ''
      break
    case 'focus':
      v.focus = arg === v.focus ? '' : arg
      v.hidden.delete(arg)
      v.selected = -1
      break
    case 'hide':
      if (v.hidden.has(arg)) v.hidden.delete(arg)
      else v.hidden.add(arg)
      v.focus = ''
      break
    case 'edit':
      selectAtom(-1)
      return
    case 'finishEdit':
      v.editing = false
      v.selected = -1
      break
    case 'angle':
      v.pair++
      v.depth = 1
      v.hidden.clear()
      break
    case 'pick':
      selectAtom(n)
      return
    case 'nextAtom':
    case 'prev':
      selectAtom((v.selected + (s === 'prev' ? -1 : 1) + list.length) % list.length)
      return
    case 'remove':
    case 'set':
      save()
      setAtom(list[v.selected], arg || null)
      break
    case 'restore':
      save()
      applyList(v.initial)
      break
    case 'undo':
      if (v.history.length) applyList(v.history.pop())
      break
    case 'dope':
      dope()
      return
    case 'finish':
      v.finish = 1 - v.finish
      break
    case 'play':
      if (v.growth >= 1) v.growth = 0
      v.playing = !v.playing
      break
    case 'restart':
      v.growth = 0
      v.playing = false
      break
    case 'step':
      v.playing = false
      v.growth = n / 3
      break
    default:
      return
  }
  render()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]')
  if (b) doAction(b.dataset.action)
})
let endScrub
document.addEventListener('input', (e) => {
  const k = e.target.dataset.opt
  if (!k) return
  if (k === 'demo' || k === 'thickness') {
    v.scrub = true
    clearTimeout(endScrub)
    endScrub = setTimeout(() => {
      v.scrub = false
      invalidate()
    }, 140)
  }
  if (k === 'demo') {
    v.demo.t = +e.target.value
    v.demo.playing = false
    const b = $('#dock [data-action="animate"]')
    b.innerHTML = icon('play') + '<span>Запуск</span>'
    invalidate()
    return
  }
  v[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
  if (k === 'wavelength') $('#wave').textContent = v.wavelength + ' нм'
  if (k === 'growth') {
    v.playing = false
    const b = $('#dock [data-action="play"]')
    b.title = 'Запустить рост'
    b.innerHTML = icon('play')
  }
  if (k === 'scaleBar' && v.scaleBar) v.orth = true
  if (k === 'orth' && !v.orth) v.scaleBar = false
  if (k === 'orth' || k === 'scaleBar') dock()
  if (k === 'cell') dock()
  invalidate()
})
document.querySelectorAll('i[data-i]').forEach((e) => (e.outerHTML = icon(e.dataset.i)))
const modelActive = () => v.page === 'lab' && v.mode !== 'light'
const pointers = new Map()
function at(e) {
  const box = scene.getBoundingClientRect(),
    x = e.clientX - box.left,
    y = e.clientY - box.top
  return v.hits?.find((p) => Math.hypot(x - p.x, y - p.y) < Math.max(p.r, 10) + 2)?.a.idx ?? -1
}
let drag = 0,
  pinch = 0
scene.onpointerdown = (e) => {
  if (!modelActive()) return
  scene.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  v.moving = true
  if (pointers.size === 1) {
    drag = 0
    pinch = 0
  }
  if (v.spin) {
    v.spin = false
    dock()
  }
}
scene.onpointermove = (e) => {
  if (!modelActive()) return
  if (!pointers.has(e.pointerId)) {
    if (v.mode === 'lattice' && e.pointerType === 'mouse') {
      const idx = at(e)
      if (idx !== v.over) {
        v.over = idx
        scene.style.cursor = idx >= 0 ? 'pointer' : 'grab'
        invalidate()
      }
    }
    return
  }
  const o = pointers.get(e.pointerId)
  pointers.set(e.pointerId, e)
  v.moving = true
  if (pointers.size > 1) {
    const [a, b] = pointers.values(),
      dst = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
    if (pinch) v.zoom = clamp((v.zoom * dst) / pinch, 0.42, 3.5)
    pinch = dst
    drag = 200
  } else {
    const dx = e.clientX - o.clientX,
      dy = e.clientY - o.clientY
    drag += Math.hypot(dx, dy)
    if (drag > 4) {
      v.yaw -= dx * 0.009
      v.pitch = clamp(v.pitch + dy * 0.009, -Math.PI / 2, Math.PI / 2)
      v.projection = 'free'
      v.over = -1
    }
  }
  invalidate()
}
scene.onpointerleave = () => {
  v.over = -1
  invalidate()
}
scene.onpointercancel = (e) => {
  pointers.delete(e.pointerId)
  v.moving = false
  invalidate()
}
scene.onpointerup = (e) => {
  v.moving = false
  invalidate()
  if (!pointers.delete(e.pointerId) || drag > 4) return
  if (v.pop) {
    v.pop = ''
    dock()
    return
  }
  const a = at(e)
  if (v.mode === 'lattice' && a >= 0) selectAtom(a)
  else if (v.editing) doAction('finishEdit')
  else if (v.focus) {
    v.focus = ''
    inspector()
    invalidate()
  }
}
scene.onwheel = (e) => {
  if (!modelActive()) return
  e.preventDefault()
  v.zoom = clamp(v.zoom * Math.exp(-e.deltaY * 0.0012), 0.42, 3.5)
  invalidate()
}
scene.onkeydown = (e) => {
  if (!modelActive()) return
  if (e.key === '+' || e.key === '-') doAction(e.key === '+' ? 'in' : 'out')
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    v.yaw += e.key === 'ArrowRight' ? 0.15 : e.key === 'ArrowLeft' ? -0.15 : 0
    v.pitch = clamp(
      v.pitch + (e.key === 'ArrowUp' ? 0.15 : e.key === 'ArrowDown' ? -0.15 : 0),
      -Math.PI / 2,
      Math.PI / 2,
    )
    invalidate()
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || $('dialog').open) return
  if (v.pop) doAction('dismiss')
  else if ($('main').classList.contains('expanded')) doAction('expand')
  else if (v.editing) doAction('finishEdit')
})
scene.addEventListener('pointerdown', (e) => {
  if (v.page !== 'lab' || v.mode !== 'light') return
  const box = scene.getBoundingClientRect()
  if (e.clientY - box.top < box.height * 0.51) return
  scene.setPointerCapture(e.pointerId)
  setWavelength(e)
})
scene.addEventListener('pointermove', (e) => {
  if (v.page === 'lab' && v.mode === 'light' && scene.hasPointerCapture(e.pointerId)) setWavelength(e)
})
function setWavelength(e) {
  const box = scene.getBoundingClientRect()
  v.wavelength = Math.round(400 + 300 * clamp(((e.clientX - box.left) / box.width - 0.11) / 0.78, 0, 1))
  $('[data-opt="wavelength"]').value = v.wavelength
  $('#wave').textContent = v.wavelength + ' нм'
  invalidate()
}
choose(0)
