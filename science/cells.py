"""Generate fractional sites and check the nearest-neighbour shells. Run with gemmi and numpy."""
import itertools, json, gemmi
import numpy as np
from pathlib import Path

def cell(a,c,group,sites):
    basis = np.array([[a,0.,0.],[-a/2,a*np.sqrt(.75),0.],[0.,0.,c]])
    coords = []
    for name,*xyz in sites:
        if group:
            positions = sorted({tuple(round(x%1,7)%1 for x in op.apply_to_xyz(xyz)) for op in gemmi.find_spacegroup_by_number(group).operations()})
        else:
            basis=np.eye(3)*a
            positions = [xyz]
        coords += [[name,*p] for p in positions]
    for name,*u in sites:
        nn = sorted(round(float(np.linalg.norm((np.array(q)-u+t)@basis)),3)
            for el,*q in coords if el=='O' or name=='C'
            for t in itertools.product(range(-1,2),repeat=3))
        print(name,nn[:8])
    return dict(basis=basis.round(7).tolist(),sites=coords)
cells={
 'beryl':cell(9.215,9.192,192,[('Be',.5,0,.25),('Al',2/3,1/3,.25),('Si',.387,.1155,0),('O',.309,.236,0),('O',.498,.145,.145)]),
 'diamond':cell(3.567,3.567,None,[('C',x+k,y+k,z+k) for x,y,z in [(0,0,0),(.5,.5,0),(0,.5,.5),(.5,0,.5)] for k in (0,.25)]),
 'corundum':cell(4.759,12.991,167,[('Al',0,0,.3522),('O',.306,0,.25)]),
 'quartz':cell(4.913,5.405,154,[('Si',.4697,0,1/6),('O',.4133,.2672,.1188+1/6)])}
Path(__file__).with_name('cells.js').write_text('export const cells = '+json.dumps(cells,indent=1)+';\n')
