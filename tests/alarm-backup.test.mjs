import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attachAlarmBackup, splitAlarmBackup, validateAlarms } from '../overlay/frontend/src/lib/tetefit-alarm-backup.mjs'
test('weekly alarm snapshot round-trips without mutating workout data', () => {
  const state = { routines: [], workouts: [{id: 1}] }
  const alarms = {'0':'00:00','1':'07:30','6':'23:59'}
  const backup = JSON.parse(JSON.stringify(attachAlarmBackup(state, alarms)))
  assert.deepEqual(splitAlarmBackup(backup), { profile:state, kind:'valid', alarms })
  assert.equal(Object.hasOwn(state,'tetefitWeeklyAlarms'), false)
})
test('old backup preserves existing alarms; explicit empty schedule clears', () => {
  assert.equal(splitAlarmBackup({workouts:[]}).kind, 'absent')
  assert.deepEqual(splitAlarmBackup(attachAlarmBackup({},{})), {profile:{},kind:'valid',alarms:{}})
})
test('invalid days, hours, value types and versions cannot replace native alarms', () => {
  for (const alarms of [null, [], {'7':'10:00'}, {'01':'10:00'}, {'0':'24:00'}, {'0':'08:60'}, {'0':8}, {'0':'7:30'}, JSON.parse('{"__proto__":"07:00"}')]) {
    assert.throws(()=>validateAlarms(alarms))
    assert.equal(splitAlarmBackup({tetefitWeeklyAlarms:{version:1,alarms}}).kind,'invalid')
  }
  assert.equal(splitAlarmBackup({tetefitWeeklyAlarms:{version:2,alarms:{}}}).kind,'invalid')
})
