import assert from 'node:assert/strict'
import {move,spawn} from '../src/player/move.js'
import {bay} from '../src/maps/bay.js'
import {activate,lookup,register} from '../src/roles/registry.js'
const p=spawn(bay,'a')
for(let i=0;i<200;i++)move(p,bay,[1,0],.05)
assert(p.x<=1212&&p.x>1200)
p.y=360
for(let i=0;i<200;i++)move(p,bay,[1,0],.05)
assert.equal(p.x,1417)
assert(activate(p,0)&&!activate(p,1)&&activate(p,1.5))
assert.throws(()=>register(lookup('echo')))
lookup('echo').onEvent(p,'leave')
assert(!activate(p,4))
