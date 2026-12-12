import { cells } from './science/cells.js'
export const names = ['beryl', 'diamond', 'corundum', 'corundum', 'quartz', 'quartz']
export const dopants = [['Cr'], ['N'], ['Cr'], ['Fe', 'Ti'], ['Fe'], ['Fe']]
export const host = ['Al', 'C', 'Al', 'Al', 'Si', 'Si']
export const elementsFor = [
  ['Be', 'Al', 'Si', 'O', 'Cr'],
  ['C', 'N'],
  ['Al', 'O', 'Cr'],
  ['Al', 'O', 'Fe', 'Ti'],
  ['Si', 'O', 'Fe'],
  ['Si', 'O', 'Fe'],
]
export const nominal = [
  'Гошенит',
  'Алмаз',
  'Лейкосапфир',
  'Лейкосапфир',
  'Горный хрусталь',
  'Горный хрусталь',
]
export const distance = (a, b) => Math.hypot(...a.p.map((e, j) => e - b.p[j]))
// Clip translated cells around the channel axis (beryl) or around the central cell.
// Counts are for this finite display volume, including under-coordinated surface sites.
export function lattice(id) {
  const cell = cells[names[id]],
    atoms = [],
    outside = [],
    edges = []
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++)
      for (let k = -2; k <= 2; k++) {
        for (const [base, x, y, z] of cell.sites) {
          const u = [i + x, j + y, k + z]
          const p = cell.basis.map((_, m) => u.reduce((s, v, n) => s + v * cell.basis[n][m], 0))
          const r = Math.hypot(p[0], p[1])
          if (id === 0 && (r > 5.35 || Math.abs(p[2]) > 5.95)) {
            if (r < 7.7 && base === 'O') outside.push({ base, el: base, p })
            continue
          }
          if (id === 1 && p.some((x) => Math.abs(x) > 3.59)) continue
          if ((id === 2 || id === 3) && (r > 4.36 || Math.abs(p[2]) > 5.6)) continue
          if (id >= 4 && (r > 4.95 || Math.abs(p[2]) > 4.4)) {
            if (r < 7 && base === 'O') outside.push({ base, el: base, p })
            continue
          }
          atoms.push({ base, el: base, p, idx: atoms.length, neighbors: [] })
        }
      }
  for (const a of atoms)
    for (const b of atoms.slice(a.idx + 1)) {
      if (id !== 1 && (a.base === 'O') === (b.base === 'O')) continue
      if (distance(a, b) > 2.1) continue
      edges.push([a, b])
      a.neighbors.push(b)
      b.neighbors.push(a)
    }
  const pool = atoms.filter((a) => a.base === host[id])
  const impuritySites = []
  // Pick a visible site with a large coordination shell. Fe and Ti must be adjacent.
  pool.sort((a, b) => score(b) - score(a))
  function score(a) {
    return a.neighbors.length * 0.65 + a.p[0] * 0.85 - a.p[1] * 0.55 + a.p[2] * 0.3
  }
  const first = pool[0]
  impuritySites.push(first)
  if (id === 3) {
    impuritySites.push(
      pool.filter((a) => a !== first).sort((a, b) => distance(first, a) - distance(first, b))[0],
    )
  }
  for (const o of outside) {
    if (distance(first, o) > 2.1) continue
    o.idx = atoms.length
    atoms.push(o)
    o.neighbors = atoms.filter((a) => a.base !== 'O' && distance(a, o) < 2.1)
    for (const a of o.neighbors) {
      a.neighbors.push(o)
      edges.push([a, o])
    }
  }
  // Omit disconnected corners of the finite cluster, then reindex visible sites.
  const connected = atoms.filter((a) => a.neighbors.length)
  connected.forEach((a, j) => (a.idx = j))
  return { atoms: connected, edges, impuritySites, cell }
}

// Report angles in the unmodified crystal, independent of camera projection and layer spacing.
export function coordination(a, step = 0) {
  if (!a?.el) return null
  const nbrs = a.neighbors.filter((n) => n.el)
  const pairs = []
  for (let i = 0; i < nbrs.length; i++)
    for (let j = i + 1; j < nbrs.length; j++) pairs.push([nbrs[i], nbrs[j]])
  if (!pairs.length) return null
  const [x, y] = pairs[step % pairs.length]
  const dot = x.p.reduce((s, n, k) => s + (n - a.p[k]) * (y.p[k] - a.p[k]), 0)
  const angle =
    (Math.acos(Math.max(-1, Math.min(1, dot / (distance(a, x) * distance(a, y))))) * 180) / Math.PI
  return { x, y, angle }
}
