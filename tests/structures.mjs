import assert from 'node:assert/strict'
import { cells } from '../science/cells.js'
import { lattice, distance } from '../lattice.js'

const expected = {
  beryl: { Be: 6, Al: 4, Si: 12, O: 36 },
  diamond: { C: 8 },
  quartz: { Si: 3, O: 6 },
  corundum: { Al: 12, O: 18 },
}
for (const [name, cell] of Object.entries(cells)) {
  const counts = {}
  for (const [el] of cell.sites) counts[el] = (counts[el] || 0) + 1
  assert.deepEqual(counts, expected[name])
}
for (let i = 0; i < 6; i++) {
  const { atoms, edges, impuritySites } = lattice(i)
  for (const [a, b] of edges) {
    const len = distance(a, b)
    assert(len > 1.5 && len < 2.05, 'Unexpected bond distance ' + len)
    assert(a.neighbors.includes(b) && b.neighbors.includes(a))
  }
  for (const [j, a] of atoms.entries()) {
    assert(a.neighbors.length > 0)
    assert.equal(a.idx, j)
  }
  for (const a of impuritySites) assert.equal(a.neighbors.length, [6, 4, 6, 6, 4, 4][i])
  if (i === 3) assert(distance(...impuritySites) < 2.9)
}
console.log('4 unit cells, 6 clusters and their coordination shells verified')
import { coordination } from '../lattice.js'
const center = lattice(1).impuritySites[0]
for (let j = 0; j < 6; j++) {
  const angle = coordination(center, j).angle
  assert(Math.abs(angle - 109.4712) < 0.001)
}
