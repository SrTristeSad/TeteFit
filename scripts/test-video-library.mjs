import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const dir = path.dirname(fileURLToPath(import.meta.url))
const prepare = path.join(dir,'prepare-video-library.mjs')
const stage = path.join(dir,'stage-video-library.mjs')
function run(script,args) { return spawnSync(process.execPath,[script,...args],{encoding:'utf8'}) }
test('empty local media configuration preserves offline fallback', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'tetefit-video-test-'))
  try {
    fs.mkdirSync(path.join(tmp,'src/lib'),{recursive:true})
    const result = run(prepare,[tmp,'',''])
    assert.equal(result.status,0,result.stderr)
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp,'src/lib/tetefit-video-index.json'),'utf8')).entries,{})
    assert.equal(run(stage,[tmp,tmp]).status,0)
  } finally { fs.rmSync(tmp,{recursive:true,force:true}) }
})
test('missing video permission document blocks packaging', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'tetefit-video-license-'))
  try {
    fs.mkdirSync(path.join(tmp,'src/lib'),{recursive:true})
    fs.writeFileSync(path.join(tmp,'LICENSE'),'MIT fixture')
    const result = run(prepare,[tmp,tmp,''])
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/VIDEO-LICENSE\.txt/)
  } finally { fs.rmSync(tmp,{recursive:true,force:true}) }
})
test('catalogue audit does not contain duplicate exercise IDs or unresolved entries in matched rows', () => {
  const a = JSON.parse(fs.readFileSync(path.join(dir,'../docs/video-catalogue-audit.json'),'utf8'))
  assert.equal(a.matches.length,a.matchedExercises)
  assert.equal(new Set(a.matches.map(r=>r.openGymId)).size,a.matches.length)
  assert.equal(a.matches.reduce((n,r)=>n+r.figures.length,0),a.videoReferences)
  const used = new Set(a.matches.map(r=>r.externalId))
  for (const r of a.unresolved) assert.ok(!used.has(r.externalId))
  assert.equal(used.size+a.unresolved.length,a.externalEntries)
})
