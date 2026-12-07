#!/usr/bin/env node
// Prepare a private, local copy using the download links supplied by the source project.
// Downloading for local use does not grant permission to redistribute the videos.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import { Readable, Transform } from 'node:stream'
import { createHash } from 'node:crypto'

const repo = 'https://github.com/harshvishu/free-exercise-db-with-videos.git'
const audit = JSON.parse(fs.readFileSync(new URL('../docs/video-catalogue-audit.json',import.meta.url),'utf8'))
const allowedHost = 'pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev'
const maxBytes = 128 * 1024 * 1024
const [command, destination] = process.argv.slice(2)
if (!['--plan','--download'].includes(command) || !destination) {
  console.error('Usage: node scripts/fetch-video-library.mjs --plan|--download <private-folder>')
  process.exit(2)
}
const root = path.resolve(destination)
fs.mkdirSync(root,{recursive:true})
const source = path.join(root,'.source')
const git = (...args) => {
  const r = spawnSync('git',args,{encoding:'utf8'})
  if (r.status !== 0) throw Error(r.stderr || String(r.error))
  return r.stdout.trim()
}
if (!fs.existsSync(source)) {
  fs.mkdirSync(source)
  git('-C',source,'init')
  git('-C',source,'remote','add','origin',repo)
}
if (git('-C',source,'remote','get-url','origin') !== repo) throw Error('Unexpected source repository')
git('-C',source,'fetch','--depth=1','origin',audit.externalRevision)
git('-C',source,'checkout','--detach',audit.externalRevision)
if (git('-C',source,'rev-parse','HEAD') !== audit.externalRevision) throw Error('Source revision mismatch')
const data = JSON.parse(git('-C',source,'show','HEAD:data/exercises.json'))
const byId = new Map(data.map(e=>[String(e.id),e]))
const planned = new Map()
for (const row of audit.matches) {
  const ex = byId.get(row.externalId)
  if (!ex) throw Error('Missing pinned exercise '+row.externalId)
  for (const figure of row.figures) {
    if (!['male','female'].includes(figure)) throw Error('Unknown figure')
    const url = new URL(ex.videos[figure])
    const name = path.basename(url.pathname)
    if (url.protocol !== 'https:' || url.hostname !== allowedHost || url.port || url.username || url.password || url.search || url.hash || url.pathname !== '/exercise-videos/'+figure+'/'+name || !/^[a-z0-9][a-z0-9_-]*\.mp4$/i.test(name)) throw Error('Unexpected media URL '+url)
    const relative = 'videos/'+figure+'/'+name
    if (planned.has(relative) && planned.get(relative).url !== url.href) throw Error('Conflicting filename '+relative)
    planned.set(relative,{relative,url:url.href})
  }
}
fs.mkdirSync(path.join(root,'data'),{recursive:true})
fs.writeFileSync(path.join(root,'data/exercises.json'),JSON.stringify(data,null,2)+'\n')
fs.writeFileSync(path.join(root,'LICENSE'),git('-C',source,'show','HEAD:LICENSE')+'\n')
fs.writeFileSync(path.join(root,'DOWNLOAD-PLAN.json'),JSON.stringify({source:repo,revision:audit.externalRevision,files:[...planned.values()]},null,2)+'\n')
console.log(planned.size+' unique video files in the pinned download plan.')
if (command === '--plan') process.exit(0)
const probe = file => {
  const p = spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name','-of','json',file],{encoding:'utf8'})
  if (p.status !== 0) return false
  try { const s=JSON.parse(p.stdout).streams?.[0]; return s?.width===1920 && s.height===1080 && s.codec_name==='h264' } catch { return false }
}
const ff = spawnSync('ffprobe',['-version'],{encoding:'utf8'})
if (ff.status !== 0) throw Error('Install FFmpeg/ffprobe first.')
const queue = [...planned.values()]
const results = []
let next = 0
async function download(item) {
  const target = path.join(root,item.relative)
  fs.mkdirSync(path.dirname(target),{recursive:true})
  if (fs.existsSync(target) && probe(target)) return
  const temporary = target+'.part'
  try {
    const res = await fetch(item.url,{redirect:'error',signal:AbortSignal.timeout(180000)})
    if (!res.ok || !res.body) throw Error('HTTP '+res.status)
    let bytes=0
    const limiter=new Transform({transform(chunk,encoding,cb){bytes+=chunk.length;if(bytes>maxBytes)cb(Error('Video exceeds 128 MiB limit'));else cb(null,chunk)}})
    await pipeline(Readable.fromWeb(res.body),limiter,fs.createWriteStream(temporary,{flags:'w'}))
    if (!probe(temporary)) throw Error('Video is not 1920x1080 H.264')
    fs.renameSync(temporary,target)
  } finally { fs.rmSync(temporary,{force:true}) }
}
async function lane(){
  while(next<queue.length){
    const item=queue[next++]
    try{
      await download(item)
      const target=path.join(root,item.relative)
      const hash=createHash('sha256')
      for await (const chunk of fs.createReadStream(target)) hash.update(chunk)
      results.push({file:item.relative,bytes:fs.statSync(target).size,sha256:hash.digest('hex')})
      console.log('OK '+item.relative)
    }catch(e){ console.error('FAIL '+item.relative+': '+e.message); results.push({file:item.relative,error:e.message}) }
  }
}
await Promise.all(Array.from({length:3},lane))
results.sort((a,b)=>a.file.localeCompare(b.file))
fs.writeFileSync(path.join(root,'DOWNLOAD-REPORT.json'),JSON.stringify({revision:audit.externalRevision,results},null,2)+'\n')
const failed=results.filter(r=>r.error).length
console.log((results.length-failed)+' valid files; '+failed+' failed. Rerun to resume.')
console.log('No VIDEO-LICENSE.txt was created. Confirm media rights before packaging or redistributing.')
if(failed) process.exitCode=1
