import { useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'

export default function TeteHomeBanner({ S, routines, done, splitDay, onToday }) {
  const nav = useNavigate()
  const ongoing = !!S.active
  const planned = routines.length > 0
  const title = ongoing ? S.active.name : routines.map(r => r.name).join(' + ') || 'Organize sua semana'
  const count = routines.reduce((n, r) => n + (r.ex?.length || 0), 0)
  return <section className="tf-home">
    <div className="tf-hero tf-home-hero">
      <div className="tf-hero-content">
        <div className="tf-eyebrow">SEU TREINO, SEU RITMO</div>
        <h2>{title}</h2>
        <p>{ongoing ? 'Seu treino está em andamento.' : done && !splitDay ? 'Você já registrou seu treino de hoje.' : planned ? count + ' exercícios planejados' : 'Monte sua ficha e escolha os dias de treino.'}</p>
        <button className="tf-primary" onClick={ongoing || (planned && !splitDay) ? onToday : () => nav(planned ? '/workout' : '/plan')}>{ongoing ? 'Continuar treino' : done && !splitDay ? 'Ver treino' : planned ? 'Iniciar treino' : 'Montar minha ficha'}</button>
      </div>
      <svg className="tf-hero-art" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="50" fill="#fff" opacity=".35"/>
        <g transform="rotate(-30 60 60)" fill="none" stroke="#963c65" strokeWidth="7" strokeLinecap="round">
          <path d="M34 60h52"/><rect x="24" y="39" width="13" height="42" rx="5" fill="#cc91ae"/><rect x="83" y="39" width="13" height="42" rx="5" fill="#cc91ae"/>
          <path d="M16 51v18m88-18v18"/>
        </g>
        <path d="M84 21l3-8m7 14 9-3M25 94l-5 8" stroke="#b56e92" strokeWidth="3" strokeLinecap="round"/>
      </svg>
    </div>
    <div className="tf-home-links">
      <button onClick={() => nav('/tetefit-week')}><Icon name="calendar"/><span><strong>Agenda</strong><small>Minha semana</small></span></button>
      <button onClick={() => nav('/tetefit-alarms')}><Icon name="bell"/><span><strong>Alarmes</strong><small>{S.reminder?.on ? S.reminder.time : 'Configurar'}</small></span></button>
      <button onClick={() => nav('/library')}><Icon name="dumbbell"/><span><strong>Exercícios</strong><small>Biblioteca</small></span></button>
      <button onClick={() => nav('/stats')}><Icon name="chart"/><span><strong>Evolução</strong><small>Meu histórico</small></span></button>
    </div>
  </section>
}
