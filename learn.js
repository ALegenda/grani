import { $, button as btn, icon, thumb } from './ui.js'
import { data, questions, indices, paint } from './data.js'
import { lattice, dopants } from './lattice.js'
import { drawLattice, setup, circle, line, clamp } from './render.js'

const dialog = $('dialog'),
  body = $('article')
function modal(title, html) {
  $('#modalTitle').textContent = title
  body.innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    dialog.close()
})
const picker = (name, i) =>
  '<select aria-label="' +
  name +
  '" data-control="' +
  name +
  '">' +
  data
    .map((d, j) => '<option value="' + j + '" ' + (i === j ? 'selected' : '') + '>' + d[0] + '</option>')
    .join('') +
  '</select>'
let a = 0,
  b = 2,
  q = 0,
  points = 0,
  diagnosis = 0
const pose = { pitch: 0.37, yaw: 0.4 }
function compare() {
  modal(
    'Сравнение камней',
    '<div class="pair"><div>' +
      picker('Первый камень', a) +
      '</div><div>' +
      picker('Второй камень', b) +
      '</div></div><canvas id="pair" aria-label="Две вращаемые решётки"></canvas><small>Вращайте обе модели одним движением. Масштаб подобран отдельно для каждого образца.</small>' +
      '<table>' +
      ['Минерал', 'Формула', 'Система', 'Твёрдость по Моосу', 'Плотность, г/см³', 'Преломление, n']
        .map((s, j) => {
          const val = (i) => (j === 5 ? indices[i] : data[i][[1, 5, 6, 2, 7][j]])
          return '<tr><td>' + s + '</td><td>' + val(a) + '</td><td>' + val(b) + '</td></tr>'
        })
        .join('') +
      '</table><p>' +
      (a === b
        ? 'Выберите другой образец для сравнения.'
        : data[a][1] === data[b][1]
          ? a >= 4
            ? 'Оба камня состоят из кварца. Различные центры окраски могут давать разные цвета при одинаковой геометрии решётки.'
            : 'Оба камня состоят из корунда. Взгляните на узлы, где алюминий замещён хромом или парой железо–титан.'
          : [a, b].sort().join() === '0,2'
            ? 'В этих примерах за цвет отвечает хром. Различное окружение одного и того же иона в берилле и корунде меняет спектр поглощения.'
            : 'Сравните число и расположение соседей. Значения твёрдости отражают устойчивость к царапинам. Шкала Мооса нелинейна.') +
      '</p>',
  )
  const canvas = $('#pair'),
    models = [a, b].map((id) => {
      const model = lattice(id)
      if (id !== 1) model.impuritySites.forEach((p, j) => (p.el = dopants[id][j]))
      return { id, model }
    })
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      c = setup(canvas, w, h)
    models.forEach(({ id, model }, j) => {
      c.save()
      c.translate((j * w) / 2, 0)
      drawLattice(
        c,
        {
          ...pose,
          id,
          model,
          objectSize: Math.min(w / 2, h) * 0.88,
          depth: 1,
          zoom: 1,
          spread: 1,
          selected: -1,
          over: -1,
          hidden: new Set(),
          bonds: true,
          size: 1.06,
          experiment: true,
          since: -2000,
        },
        w / 2,
        h - 14,
        performance.now(),
      )
      c.restore()
    })
  }
  draw()
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      pose.yaw -= e.movementX * 0.015
      pose.pitch = clamp(pose.pitch + e.movementY * 0.015, -1.57, 1.57)
      draw()
    }
  }
}
function guide(id) {
  const d = data[id]
  modal(
    'Справочник',
    '<div class="row"><div>' +
      picker('Образец', id) +
      '<h3 style="margin-top:12px">' +
      d[5] +
      ' · ' +
      d[1] +
      '</h3></div>' +
      thumb(id) +
      '</div><p>' +
      d[4] +
      '</p>' +
      ['Структура', 'Огранка', 'Включения', 'В природе', 'В лаборатории']
        .map(
          (s, j) =>
            '<details ' +
            (j === 0 ? 'open' : '') +
            '><summary>' +
            s +
            '</summary><p>' +
            d[j + 8] +
            '</p></details>',
        )
        .join('') +
      '<p>Твёрдость по Моосу — ' +
      d[2] +
      '. Плотность около ' +
      d[7] +
      ' г/см³.</p>' +
      btn('diagnose', 'focus', 'Практикум по определению происхождения', 'primary'),
  )
}
function quiz() {
  if (q === questions.length) {
    modal(
      'Результат · ' + points + ' из ' + questions.length,
      '<p>Попробуйте практикум по определению происхождения. В нём есть образцы, для которых данных недостаточно.</p>' +
        btn('diagnose', 'focus', 'Исследовать образцы', 'primary') +
        btn('quiz', null, 'Пройти ещё раз', 'outline'),
    )
    return
  }
  const [text, answers] = questions[q]
  modal(
    'Вопрос ' + (q + 1) + ' из ' + questions.length,
    '<progress max="5" value="' +
      q +
      '"></progress><h3>' +
      text +
      '</h3>' +
      answers.map((s, j) => btn('answer:' + j, null, s, 'outline answer')).join(''),
  )
}
function score(n) {
  const [, answers, right, why] = questions[q]
  if (n === right) points++
  document.querySelectorAll('.answer').forEach((e, j) => {
    e.disabled = true
    e.classList.add(j === right ? 'good' : j === n ? 'bad' : 'muted')
  })
  body.insertAdjacentHTML(
    'beforeend',
    '<p role="status"><strong>' +
      (right === n ? 'Верно!' : 'Верный ответ — ' + answers[right].toLowerCase() + '.') +
      '</strong> ' +
      why +
      '</p>' +
      btn('continue', 'arrow', q === questions.length - 1 ? 'Результат' : 'Дальше', 'primary'),
  )
  body.lastElementChild.focus()
}
const cases = [
  [
    'Красный корунд',
    'Видны изогнутые полосы роста и маленькие круглые газовые пузырьки.',
    1,
    'Вместе эти признаки типичны для рубина, выращенного методом Вернейля. Одна только красная окраска ничего не доказывает.',
  ],
  [
    'Зелёный берилл',
    'Есть сеть мелких трещин и полости с жидкостью. Данных о составе включений нет.',
    2,
    'Включения могут встречаться и в природных, и в синтетических изумрудах. Могут понадобиться спектроскопия и более подробное изучение включений.',
  ],
  [
    'Алмаз',
    'Внутри виден кристалл. Спектроскопия и другие исследования подтвердили, что это включение мантийного граната, захваченное во время роста.',
    0,
    'Подтверждённое включение мантийного минерала в зоне роста — весомое свидетельство природного происхождения.',
  ],
  [
    'Жёлтый кварц',
    'Известно только, что после роста его нагревали. Внутри есть несколько мелких включений.',
    2,
    'Нагрев является обработкой. Сведения об обработке сами по себе не определяют, где вырос кварц.',
  ],
]
function diagnose() {
  const [name, description] = cases[diagnosis]
  modal(
    'Под микроскопом',
    '<div class="row"><h3>' +
      name +
      '</h3><small>Образец ' +
      (diagnosis + 1) +
      ' из 4</small></div><canvas id="micro"></canvas><label>Фокусировка<input type="range" data-control="focus" min="0" max="100" value="25"></label><p>' +
      description +
      '</p><small>Что можно предположить о происхождении? Микроскопические изображения схематичны.</small>' +
      ['Природный', 'Лабораторный', 'Данных мало']
        .map((s, i) => btn('verdict:' + i, null, s, 'outline answer'))
        .join(''),
  )
  microscope(25)
}
function microscope(focus) {
  const c = $('#micro'),
    w = c.clientWidth,
    h = c.clientHeight,
    ctx = setup(c, w, h),
    r = h * 0.47
  ctx.save()
  ctx.translate(w / 2, h / 2)
  const base = paint[[2, 0, 1, 5][diagnosis]]
  const g = ctx.createRadialGradient(-30, -35, 4, 0, 0, r)
  g.addColorStop(0, base)
  g.addColorStop(1, base + '46')
  circle(ctx, 0, 0, r, g, '#789fbf', 2)
  ctx.clip()
  ctx.filter = 'blur(' + Math.abs(focus - 67) * 0.09 + 'px)'
  if (diagnosis === 0) {
    for (let j = 0; j < 11; j++) circle(ctx, -205, 145, 160 + j * 17, null, '#fff7', 1.6)
    for (let i = 0; i < 9; i++) {
      const x = Math.sin(i * 3) * 76,
        y = Math.cos(i * 7) * 54
      circle(ctx, x, y, 3 + i * 0.52, '#21061d6b', '#fce3d3ad', 1)
      circle(ctx, x - 1, y - 1, 1.4, '#fff')
    }
  } else if (diagnosis === 2) {
    ctx.beginPath()
    for (let j = 0; j < 6; j++) ctx.lineTo(27 * Math.cos(j * 1.047), 33 * Math.sin(j * 1.047))
    ctx.closePath()
    ctx.fillStyle = '#6c2840'
    ctx.fill()
    for (let i = 0; i < 6; i++)
      line(ctx, 6, -17, 27 * Math.cos(i * 1.047), 33 * Math.sin(i * 1.047), '#ffdac384')
  } else {
    for (let i = 0; i < 11; i++) {
      const x = Math.cos(i * 4) * i * 8,
        y = Math.sin(i * 4) * i * 7
      if (diagnosis === 1)
        for (let k = 0; k < 20; k++)
          line(
            ctx,
            x + k * 3,
            y + Math.sin(k) * 3 + k * 2,
            x + k * 3 + 4,
            y + Math.sin(k + 1) * 3 + (k + 1) * 2,
            '#fff9',
          )
      circle(ctx, x, y, i * 0.51, '#11233a78', '#ffffff9b')
    }
  }
  ctx.restore()
}
function verdict(n) {
  const [, , correct, why] = cases[diagnosis]
  document.querySelectorAll('.answer').forEach((e, i) => {
    e.disabled = true
    e.classList.add(i === correct ? 'good' : n === i ? 'bad' : 'muted')
  })
  body.insertAdjacentHTML(
    'beforeend',
    '<p role="status"><strong>' +
      (n === correct ? 'Верно! ' : 'Посмотрите на улики. ') +
      '</strong>' +
      why +
      '</p>' +
      btn(
        diagnosis === 3 ? 'close' : 'caseNext',
        'check',
        diagnosis === 3 ? 'Завершить' : 'Следующий образец',
        'primary',
      ),
  )
  body.lastElementChild.focus()
}
body.addEventListener('change', (e) => {
  const k = e.target.dataset.control,
    j = +e.target.value
  if (k === 'Образец') return guide(j)
  if (k === 'Первый камень') a = j
  else if (k === 'Второй камень') b = j
  else return
  compare()
})
body.addEventListener('input', (e) => {
  if (e.target.dataset.control === 'focus') microscope(+e.target.value)
})
export function dialogAction(raw, v) {
  const [s, n] = raw.split(':')
  switch (s) {
    case 'close':
      dialog.close()
      break
    case 'answer':
      score(+n)
      break
    case 'continue':
      q++
      quiz()
      break
    case 'quiz':
      q = 0
      points = 0
      quiz()
      break
    case 'diagnose':
      diagnosis = 0
      diagnose()
      break
    case 'caseNext':
      diagnosis++
      diagnose()
      break
    case 'verdict':
      verdict(+n)
      break
    default:
      return false
  }
  return true
}
export function openDialog(s, v) {
  if (s === 'guide') return guide(v.id)
  if (s === 'compare') {
    a = v.id
    b = [2, 3, 3, 2, 5, 4][a]
    return compare()
  }
  if (s === 'help')
    return modal(
      'Как управлять',
      [
        [
          'move',
          'Вращайте и приближайте',
          'Перетаскивайте модель мышью или пальцем. Используйте колесо, жест двумя пальцами или кнопки + и −. На клавиатуре работают стрелки и +/− после фокусировки модели.',
        ],
        [
          'atom',
          'Измените решётку',
          'Нажмите на атом, затем удалите его. Выберите узел с плюсом, чтобы вернуть атом. На подходящих местах можно заменить элемент. Стрелка в редакторе отменяет последнее действие. Для углов выберите атом с двумя или более соседями. Нажмите на значение в градусах, чтобы подсветить следующую пару.',
        ],
        [
          'eye',
          'Изучите слой',
          'Нажмите на название элемента для выделения или на глаз, чтобы скрыть его. Попробуйте проекцию сверху и срез вдоль Z.',
        ],
        [
          'flask',
          'Проведите опыт',
          'В «Опытах» нажмите «Запуск» или перетаскивайте ползунок. В «Росте кристаллов» сравните природный и лабораторный рост, затем откройте практикум.',
        ],
        [
          'light',
          'Проверьте цвет',
          'В разделе «Свет» меняйте длину волны и примесь. Сравните пропускание зелёного света в берилле и корунде с хромом.',
        ],
      ]
        .map(([ic, t, p]) => '<h3 class="rowstart">' + icon(ic) + t + '</h3><p>' + p + '</p>')
        .join('') + btn('science', 'info', 'О моделях и ограничениях', 'outline'),
    )
  const basis = v.model.cell.basis
  modal(
    'Что показывает модель',
    `<h3>${data[v.id][1]} · ${data[v.id][5]}</h3>
 <p>Идеальная структура без примесей. Параметры ячейки a = ${basis[0][0]} Å, c = ${basis[2][2]} Å. Пространственная группа ${['P6/mcc', 'Fd-3m', 'R-3c', 'R-3c', 'P3₂21', 'P3₂21'][v.id]}. Один ангстрем равен 0,1 нанометра.</p>
 <p>Формула относится к чистому минералу. Узлы построены по округлённым дробным координатам с учётом симметрии. Числа в панели относятся ко всему вырезанному фрагменту, включая границы, даже если часть узлов скрыта. На краях некоторые соседи за пределами модели. Штриховой контур служит ориентиром. Размеры ячейки можно показать в меню с глазом.</p>
 <p>Шарики и их цвета условны. Линии соединяют ближайших соседей. Соседние позиции на расстояниях до 2,1 Å учитываются по исходной структуре. Удаление создаёт вакансию. Система не рассчитывает новые положения атомов, энергию или компенсацию зарядов.</p>
 <p>Примеси показаны в увеличенной доле. Цвет определяется выбранным механизмом окраски, без расчёта концентрации. Для кварца Fe обозначает центр окраски с участием железа. Одной только замены атома в реальности недостаточно. Насыщенность и спектры схематичны.</p>
 <p>Огранки и формы роста идеализированы. В режиме WebGL показаны преломление, поглощение и внутренние отражения при одном усреднённом показателе преломления, без двулучепреломления и дисперсии. В упрощённом режиме грани закрашены условно.</p>
 <h3>Для дальнейшего изучения</h3><a href="https://www.gia.edu/gem-encyclopedia" target="_blank" rel="noopener">Энциклопедия камней GIA ↗</a>
 <a href="https://www.gia.edu/gem-synthetic" target="_blank" rel="noopener">GIA о синтезе кристаллов ↗</a>
 <a href="https://www.crystallography.net/cod/" target="_blank" rel="noopener">Открытая база структур COD ↗</a>`,
  )
}
