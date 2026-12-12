const paths = {
  atom: 'M13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0 M4.4 4.4C.2 8.6 15.4 23.8 19.6 19.6S8.6.2 4.4 4.4ZM19.6 4.4C23.8 8.6 8.6 23.8 4.4 19.6S15.4.2 19.6 4.4Z',
  flask: 'M9 3h6m-5 0v7L4 20q-.4 1 1 1h14q1.4 0 1-1L14 10V3M7 15h10',
  grow: 'M12 21 6 12l2-6 4-4 4 4 2 6zM8 6h8m-4 0v15M6 12l-4-2 1 8 9 3 9-3 1-8-4 2',
  compare: 'M3 7h17l-4-4M21 17H4l4 4',
  quiz: 'm1.5 9 10.5-5 10.5 5L12 14zM6 11.5V17q6 5 12 0v-5.5M22 9v7',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14m0 3v.2',
  book: 'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  next: 'm9 6 6 6-6 6',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m11-5v5h5m0 6h-5v5M9 20v-5H4',
  close: 'm6 6 12 12M18 6 6 18',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  reset: 'M4 10a8.3 8.3 0 1 1 .7 6M4 4v6h6',
  undo: 'M4 9h10a6 6 0 0 1 0 12h-4M9 4 4 9l5 5',
  rotate: 'M18 8c3 1 4 2.5 4 4 0 3-4 5-10 5S2 15 2 12s4-5 10-5h2M11 4l3 3-3 3M12 12v9',
  layer: 'm2 8 10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5',
  cube: 'M12 1.5 21 7v10l-9 5.5L3 17V7zM3 7l9 5.5L21 7m-9 5.5v10',
  cut: 'M2 9l5-5h10l5 5-10 12zM2 9h20M9 4 7 9l5 12 5-12-2-5',
  light: 'M2 17 12 2l10 15zM1 11l8 1 15-5M15 10l8 3M17 10l6 0',
  eye: 'M1.5 12q10.5-15 21 0-10.5 15-21 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide: 'M2 2l20 20M5 6q-3 3-4 6 5 8 14 7m-5-14q7-2 13 7l-3 4',
  edit: 'M4 16 17 3l4 4L8 20l-5 1zm10-10 4 4',
  play: 'M6 4v16l14-8z',
  pause: 'M8 5v14M16 5v14',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3m-4 4-3 3-3-3M5 9l-3 3 3 3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.3',
  trash: 'M3 6h18M9 3h6M5 6l1 15h12l1-15m-8 4v7m4-7v7',
  check: 'm4 12 5 5L20 6',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  focus: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v4m0 12v4M2 12h4m12 0h4',
}
export function icon(n) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[n] + '"/></svg>'
}
export const $ = (s) => document.querySelector(s)
export const button = (action, name, label = '', cls = '', hint = label) =>
  '<button data-action="' +
  action +
  '" class="' +
  cls +
  '" title="' +
  hint +
  '" aria-label="' +
  hint +
  '">' +
  (name ? icon(name) : '') +
  (label ? '<span>' + label + '</span>' : '') +
  '</button>'
export function thumb(i, cls = '') {
  return '<img alt="" class="photo g' + i + ' ' + cls + '" src="./' + i + '.webp">'
}
export const sphere = (el) => '<b class="ball" style="--ball:' + elements[el][1] + '"></b>'
export const elements = {
  Be: ['Бериллий', '#16e2b1', 0.48, 4],
  Al: ['Алюминий', '#ffae45', 0.56, 13],
  Si: ['Кремний', '#428dff', 0.535, 14],
  O: ['Кислород', '#daf0ff', 0.39, 8],
  Cr: ['Хром', '#83fb63', 0.63, 24],
  C: ['Углерод', '#9ecdfb', 0.46, 6],
  N: ['Азот', '#ffa830', 0.53, 7],
  Fe: ['Железо', '#ff7654', 0.59, 26],
  Ti: ['Титан', '#b49bff', 0.57, 22],
}
