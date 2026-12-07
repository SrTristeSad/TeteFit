import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displaySize, nextBudget, normalizeDisplayMode, initialBudget, canScheduleFrame } from '../overlay/frontend/src/lib/tetefit-display-policy.mjs'

test('keeps aspect ratio and bounds for low-resolution display only', () => {
  assert.deepEqual(displaySize(180,180), { width:360,height:360 })
  assert.deepEqual(displaySize(180,90,270), { width:270,height:135 })
  assert.deepEqual(displaySize(90,180), { width:180,height:360 })
  assert.equal(displaySize(720,720), null)
  assert.equal(displaySize(0,180), null)
  assert.equal(displaySize(NaN,180), null)
})
test('isolated slow frames never lower quality', () => {
  let b = { limit:360, slow:0 }
  for (let i=0;i<20;i++) b=nextBudget(nextBudget(b,25),5)
  assert.deepEqual(b,{limit:360,slow:0})
})
test('five consecutive slow submissions reduce output, five more return to original', () => {
  let b={limit:360,slow:0}
  for(let i=0;i<5;i++) b=nextBudget(b,25)
  assert.deepEqual(b,{limit:270,slow:0})
  for(let i=0;i<5;i++) b=nextBudget(b,25)
  assert.deepEqual(b,{limit:0,slow:0})
})

test('device preferences are opt-in and light starts at 270', () => {
  for (const invalid of [null, undefined, '', 'HD', 360, {}]) assert.equal(normalizeDisplayMode(invalid), 'original')
  assert.deepEqual(initialBudget('original'), { limit:0,slow:0 })
  assert.deepEqual(initialBudget('auto'), { limit:360,slow:0 })
  assert.deepEqual(initialBudget('light'), { limit:270,slow:0 })
  let b=initialBudget('light')
  for(let i=0;i<5;i++) b=nextBudget(b,25)
  assert.deepEqual(b,{limit:0,slow:0})
})

test('frame scheduling stops when hidden, paused, out of view or already pending', () => {
  const active = { stopped:false, ready:true, visible:true, hidden:false, paused:false, pending:false }
  assert.equal(canScheduleFrame(active), true)
  for (const change of [{stopped:true},{ready:false},{visible:false},{hidden:true},{paused:true},{pending:true}]) {
    assert.equal(canScheduleFrame({...active,...change}), false)
  }
})
