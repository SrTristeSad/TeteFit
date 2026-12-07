import { useStore } from '../store/useStore.js'
import { Row, Segmented } from './ui.jsx'
import { useDisplayMode, setDisplayMode } from '../lib/tetefit-display-preference.js'
import { BUILTIN_PX } from '../lib/anim-quality.js'

const choices = [
  { id: 'auto', title: 'Animações anatômicas de exercícios', description: 'Segue a figura corporal escolhida no perfil.' },
  { id: 'male', title: 'Modelo masculino', description: 'Figura anatômica masculina, quando disponível.' },
  { id: 'female', title: 'Modelo feminino', description: 'Figura anatômica feminina, quando disponível.' },
]
export default function TeteExerciseMediaRow() {
  const selected = useStore(s => s.S.exFigure === 'female' || s.S.exFigure === 'male' ? s.S.exFigure : 'auto')
  const update = useStore(s => s.update)
  const displayMode = useDisplayMode()
  const select = id => update(s => { s.exFigure = id === 'auto' ? null : id; s.gifSize = 'full' })
  return <>
    <Row icon="image" iconTint="var(--teal)" title="Demonstração dos exercícios"
      subtitle={'Biblioteca original openGym · ' + BUILTIN_PX + ' px'} />
    {BUILTIN_PX <= 240 && <Row icon="image" iconTint="var(--teal)" title="Qualidade de exibição"
      subtitle="Preferência deste aparelho. Não altera a resolução original.">
      <Segmented className="seg-inline" options={[
        { value: 'original', label: 'Original' },
        { value: 'auto', label: 'Melhorada' },
        { value: 'light', label: 'Leve' }
      ]} value={displayMode} onChange={setDisplayMode} />
    </Row>}
    {choices.map(c => <Row key={c.id} title={c.title} subtitle={c.description}
      accessory={selected === c.id ? 'check' : 'none'} onClick={() => select(c.id)} />)}
  </>
}
