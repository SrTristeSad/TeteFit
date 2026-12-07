// Build an offline manifest from the MIT exercise metadata and locally licensed videos.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const [frontendArg, directory, reviewFile] = process.argv.slice(2)
const frontend = path.resolve(frontendArg)
const manifest = path.join(frontend, 'src/lib/tetefit-video-index.json')
const index = {source:'Free Exercise DB with Videos', resolution:null, count:0, entries:{}}
if (!directory) {
  fs.writeFileSync(manifest, JSON.stringify(index))
  console.log('No licensed video directory supplied; keeping original animation fallback.')
  process.exit(0)
}
const root = path.resolve(directory)
for (const file of ['LICENSE','VIDEO-LICENSE.txt']) {
  const full = path.join(root,file)
  if (!fs.existsSync(full) || !fs.statSync(full).isFile() || !fs.readFileSync(full,'utf8').trim()) throw Error('Missing license/permission document: '+file)
}
const external = JSON.parse(fs.readFileSync(path.join(root,'data/exercises.json'),'utf8'))
if (!Array.isArray(external)) throw Error('Expected an exercise array')
const {EXDB} = await import(pathToFileURL(path.join(frontend,'src/lib/exercises-data.js')).href)
const normalize = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const key = (name,equipment) => normalize(name)+'|'+normalize(equipment)
const byKey = new Map()
const byId = new Map()
for (const e of external) {
  const k = key(e.name,e.equipment)
  if (!byKey.has(k)) byKey.set(k,[])
  byKey.get(k).push(e)
  if (byId.has(String(e.id))) throw Error('Duplicate external id: '+e.id)
  byId.set(String(e.id),e)
}
const manual = reviewFile ? JSON.parse(fs.readFileSync(reviewFile,'utf8')) : {}
if (!manual || typeof manual !== 'object' || Array.isArray(manual)) throw Error('Expected mapping object')
const known = new Set(EXDB.map(e=>String(e.id)))
for (const [id,to] of Object.entries(manual)) if (!known.has(id)||!byId.has(String(to))) throw Error('Invalid reviewed mapping: '+id)
const probe = file => {
  const metadata = JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',file],{encoding:'utf8'}))
  const s = metadata.streams?.[0]
  if (!s || s.width !== 1920 || s.height !== 1080 || s.codec_name !== 'h264') throw Error('Expected native 1920x1080 H.264 video: '+file)
}
const validated = new Set()
const report = []
for (const ex of EXDB) {
  const id = String(ex.id)
  const candidates = byKey.get(key(ex.n,ex.eq)) || []
  // Do not match approximate aliases, unrelated exercise IDs or equipment substitutions.
  const match = manual[id] != null ? byId.get(String(manual[id])) : candidates.length === 1 ? candidates[0] : null
  if (!match) continue
  const entry = {}
  for (const figure of ['male','female']) {
    const url = match.videos?.[figure]
    if (typeof url !== 'string') continue
    const filename = path.basename(new URL(url).pathname)
    if (!/^[a-z0-9][a-z0-9_-]*\.mp4$/i.test(filename)) throw Error('Invalid filename: '+filename)
    const local = path.join(root,'videos',figure,filename)
    if (!fs.existsSync(local)) continue
    if (!validated.has(local)) { probe(local); validated.add(local) }
    entry[figure] = 'tetefit-videos/'+figure+'/'+filename
  }
  if (Object.keys(entry).length) {
    index.entries[id] = entry
    report.push({id,name:ex.n,externalId:match.id,externalName:match.name,method:manual[id]!=null?'reviewed':'exact-name-equipment',figures:Object.keys(entry)})
  }
}
index.count = new Set(Object.values(index.entries).flatMap(Object.values)).size
if (!index.count) throw Error('No matching licensed local Full HD videos found.')
index.resolution = '1920x1080'
fs.writeFileSync(manifest,JSON.stringify(index,null,2)+'\n')
fs.writeFileSync(path.join(frontend,'tetefit-video-mapping-report.json'),JSON.stringify(report,null,2)+'\n')
console.log(index.count+' local HD videos matched to '+report.length+' exercises. Review tetefit-video-mapping-report.json.')
