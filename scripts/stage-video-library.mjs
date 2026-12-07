// Copy only files referenced by the validated manifest; never embed source URLs.
import fs from 'node:fs'
import path from 'node:path'
const [frontendArg,dir] = process.argv.slice(2)
const frontend = path.resolve(frontendArg)
const index = JSON.parse(fs.readFileSync(path.join(frontend,'src/lib/tetefit-video-index.json'),'utf8'))
const paths = new Set(Object.values(index.entries).flatMap(Object.values))
for (const rel of paths) {
  if (!/^tetefit-videos\/(male|female)\/[a-z0-9][a-z0-9_-]*\.mp4$/i.test(rel)) throw Error('Unexpected media path: '+rel)
  const src = path.join(dir,rel.replace('tetefit-videos/','videos/'))
  const dest = path.join(frontend,'dist',rel)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.copyFileSync(src,dest)
}
if (paths.size) {
  const notice = path.join(frontend,'dist/tetefit-videos/NOTICE.txt')
  fs.writeFileSync(notice,'Free Exercise DB with Videos — Arham Wani (2026).\nExercise metadata: MIT. Video rights: see VIDEO-LICENSE.txt.\n')
  for (const file of ['LICENSE','VIDEO-LICENSE.txt']) fs.copyFileSync(path.join(dir,file),path.join(frontend,'dist/tetefit-videos',file))
}
console.log('Staged '+paths.size+' local HD videos.')
