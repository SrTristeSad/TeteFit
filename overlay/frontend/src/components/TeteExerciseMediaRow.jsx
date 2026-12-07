import { useStore } from '../store/useStore.js'
import { Row } from './ui.jsx'
import { BUILTIN_PX } from '../lib/anim-quality.js'
import videos from '../lib/tetefit-video-index.json'

const choices = [
  { id: 'auto', title: 'Animações anatômicas de exercícios', description: 'Segue a figura corporal escolhida no perfil.' },
  { id: 'male', title: 'Modelo masculino', description: 'Vídeo Full HD masculino, quando instalado; animação original como alternativa.' },
  { id: 'female', title: 'Modelo feminino', description: 'Vídeo Full HD feminino, quando instalado; animação original como alternativa.' },
]
export default function TeteExerciseMediaRow() {
  const selected = useStore(s => s.S.exFigure === 'female' || s.S.exFigure === 'male' ? s.S.exFigure : 'auto')
  const update = useStore(s => s.update)
  const select = id => update(s => { s.exFigure = id === 'auto' ? null : id; s.gifSize = 'full' })
  return <>
    <Row icon="image" iconTint="var(--teal)" title="Demonstração dos exercícios"
      subtitle={videos.count > 0 ? videos.count + ' vídeos Full HD locais; demais exercícios usam animações originais.' : BUILTIN_PX === 1080 ? 'Animações de 1080 pixels incluídas.' : 'Qualidade desejada: 1080 px. Esta versão inclui os arquivos originais de ' + BUILTIN_PX + ' px.'} />
    {choices.map(c => <Row key={c.id} title={c.title} subtitle={c.description}
      accessory={selected === c.id ? 'check' : 'none'} onClick={() => select(c.id)} />)}
  </>
}
