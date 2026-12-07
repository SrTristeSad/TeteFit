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

test('real synthetic HD clip stages only the selected figure and safe matching exercises', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'tetefit-hd-fixture-'))
  try {
    const frontend = path.join(tmp,'frontend'), root = path.join(tmp,'source')
    fs.mkdirSync(path.join(frontend,'src/lib'),{recursive:true})
    fs.mkdirSync(path.join(root,'data'),{recursive:true})
    fs.mkdirSync(path.join(root,'videos/female'),{recursive:true})
    fs.writeFileSync(path.join(frontend,'package.json'),'{"type":"module"}')
    fs.writeFileSync(path.join(frontend,'src/lib/exercises-data.js'),'export const EXDB = '+JSON.stringify([
      {id:'safe',n:'Barbell Squat',eq:'barbell'},
      {id:'same-id',n:'Wrong movement',eq:'dumbbell'},
      {id:'wrong-equipment',n:'Barbell Squat',eq:'dumbbell'}
    ]))
    fs.writeFileSync(path.join(root,'data/exercises.json'),JSON.stringify([
      {id:'same-id',name:'Barbell Squat',equipment:'barbell',videos:{female:'https://example.invalid/squat.mp4'}}
    ]))
    for (const name of ['LICENSE','VIDEO-LICENSE.txt']) fs.writeFileSync(path.join(root,name),'Synthetic CI test fixture; no third-party video.')
    const clip = path.join(root,'videos/female/squat.mp4')
    const ff = spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=black:s=1920x1080:r=10','-t','0.2','-c:v','libx264','-pix_fmt','yuv420p','-y',clip],{encoding:'utf8'})
    assert.equal(ff.status,0,ff.stderr || String(ff.error))
    const result = run(prepare,[frontend,root,''])
    assert.equal(result.status,0,result.stderr)
    const index = JSON.parse(fs.readFileSync(path.join(frontend,'src/lib/tetefit-video-index.json'),'utf8'))
    assert.equal(index.count,1)
    assert.deepEqual(index.entries,{safe:{female:'tetefit-videos/female/squat.mp4'}})
    assert.equal(run(stage,[frontend,root]).status,0)
    assert.equal(fs.statSync(path.join(frontend,'dist/tetefit-videos/female/squat.mp4')).size,fs.statSync(clip).size)
    assert.ok(fs.existsSync(path.join(frontend,'dist/tetefit-videos/VIDEO-LICENSE.txt')))
  } finally { fs.rmSync(tmp,{recursive:true,force:true}) }
})
