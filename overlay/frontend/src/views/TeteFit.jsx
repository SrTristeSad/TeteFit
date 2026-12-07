// TeteFit additions to openGym (AGPL-3.0-or-later).
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { effectiveRoutines } from '../lib/history.js'
import { isoOf, todayISO } from '../lib/format.js'
import { MOBILE, syncReminder } from '../lib/mobile.js'
import Icon from '../components/Icon.jsx'
import { dayOverrideSheet } from '../sheets.jsx'
import './tetefit.css'

const localTZ = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const dateLabel = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' })
const shortDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })

function weekDates(offset) {
  const start = new Date()
  start.setHours(12, 0, 0, 0)
  start.setDate(start.getDate() - (start.getDay() + 6) % 7 + offset * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return d
  })
}

export function TeteWeek() {
  const S = useStore(s => s.S)
  const nav = useNavigate()
  const [offset, setOffset] = useState(0)
  const dates = weekDates(offset)
  const today = todayISO()
  const routines = effectiveRoutines(S, today)
  const logged = new Set((S.workouts || []).map(w => w.d))
  const reminder = S.reminder || {}
  return <main className="tf-page">
    <header className="tf-header">
      <div><span className="tf-brand">TeteFit ♡</span><h1>Agenda semanal</h1><p>Seu treino, seu ritmo.</p></div>
      <button className="tf-icon" aria-label="Configurações" onClick={() => nav('/settings')}><Icon name="gear" /></button>
    </header>
    <section className="tf-card">
      <div className="tf-week-controls">
        <button onClick={() => setOffset(v => v - 1)} aria-label="Semana anterior">‹</button>
        <strong>{monthLabel.format(dates[0])}</strong>
        <button onClick={() => setOffset(v => v + 1)} aria-label="Próxima semana">›</button>
      </div>
      <div className="tf-days">{dates.map(d => {
        const iso = isoOf(d)
        return <div key={iso} className={'tf-day' + (iso === today ? ' current' : '')}>
          <small>{shortDay.format(d).replace('.', '')}</small><b>{d.getDate()}</b>
          <span className={effectiveRoutines(S, iso).length ? 'tf-dot planned' : 'tf-dot'} />
        </div>
      })}</div>
      {offset !== 0 && <button className="tf-link" onClick={() => setOffset(0)}>Voltar à semana atual</button>}
    </section>
    <section className="tf-hero">
      <div className="tf-eyebrow">TREINO DE HOJE</div>
      <h2>{routines.map(r => r.name).join(' + ') || 'Sem treino programado'}</h2>
      <p>{logged.has(today) ? 'Você já registrou treino hoje.' : reminder.on && routines.length ? 'Lembrete às ' + reminder.time : 'Organize a sua rotina de exercícios.'}</p>
      <button className="tf-primary" onClick={() => nav(routines.length || S.active ? '/workout' : '/plan')}>{S.active ? 'Continuar treino' : routines.length ? 'Abrir treino do dia' : 'Montar treino'}</button>
    </section>
    <div className="tf-section-title"><h2>Planejamento da semana</h2><button className="tf-link" onClick={() => nav('/plan')}>Editar</button></div>
    {dates.map(d => {
      const iso = isoOf(d)
      const planned = effectiveRoutines(S, iso)
      return <button key={iso} className={'tf-row' + (iso === today ? ' current' : '')} onClick={() => dayOverrideSheet(iso)}>
        <span className="tf-tile"><Icon name={planned.length ? 'dumbbell' : 'calendar'} /></span>
        <span className="tf-row-text"><strong>{dateLabel.format(d)}</strong><small>{planned.map(r => r.name).join(' + ') || 'Sem treino planejado'}</small></span>
        <span className="tf-row-end">{logged.has(iso) ? '✓' : '›'}</span>
      </button>
    })}
    <div className="tf-shortcuts">
      <button onClick={() => nav('/library')}><Icon name="dumbbell" /> Exercícios</button>
      <button onClick={() => nav('/tetefit-alarms')}><Icon name="bell" /> Alarmes</button>
    </div>
  </main>
}

export function TeteAlarms() {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const r = S.reminder || {}
  const [time, setTime] = useState(r.time || '08:00')
  const save = async (on) => {
    if (busy || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return
    setBusy(true)
    setStatus('')
    const old = useStore.getState().S
    const reminder = { ...old.reminder, on, time, tz: localTZ() }
    try {
      if (!MOBILE && on) {
        setStatus('Os alarmes locais exigem o aplicativo instalado no celular.')
        return
      }
      const ok = MOBILE ? await syncReminder({ ...old, reminder }, on) : true
      if (!ok) {
        // syncReminder cancels old notifications before scheduling; restore their previous state.
        if (MOBILE) await syncReminder(old, false)
        setStatus('Não foi possível configurar o lembrete. Verifique as permissões do celular.')
        return
      }
      update(s => { s.reminder = reminder })
      setStatus(on ? 'Lembrete salvo para os dias de treino.' : 'Lembrete desativado.')
    } catch {
      if (MOBILE) await syncReminder(old, false)
      setStatus('Não foi possível salvar o lembrete.')
    } finally { setBusy(false) }
  }
  return <main className="tf-page">
    <header className="tf-header"><div><span className="tf-brand">TeteFit ♡</span><h1>Alarmes</h1><p>Uma rotina no seu ritmo.</p></div><span className="tf-tile"><Icon name="bell" /></span></header>
    <section className="tf-hero"><div className="tf-eyebrow">SEU LEMBRETE</div><h2>Hora de treinar!</h2><p>Receba uma notificação no horário escolhido, somente nos dias com treino programado.</p></section>
    <section className="tf-card tf-alarm">
      <label htmlFor="tf-time">Horário de treino</label>
      <input id="tf-time" type="time" value={time} disabled={busy} onChange={e => setTime(e.target.value)} required />
      <p>{r.on ? 'Lembrete ativo · ' + r.time : 'Lembrete desativado'}</p>
      <button className="tf-primary" disabled={busy || !time} onClick={() => save(true)}>{busy ? 'Salvando…' : r.on ? 'Salvar horário' : 'Ativar lembrete'}</button>
      {r.on && <button className="tf-link" disabled={busy} onClick={() => save(false)}>Desativar lembrete</button>}
      <p role="status" aria-live="polite">{status}</p>
    </section>
    <button className="tf-row" onClick={() => nav('/tetefit-week')}><span className="tf-tile"><Icon name="calendar" /></span><span className="tf-row-text"><strong>Minha agenda</strong><small>Alterar os dias de treino</small></span><span>›</span></button>
    <button className="tf-link" onClick={() => nav('/settings/reminders')}>Configurações avançadas de lembretes</button>
    <p className="tf-note">Permita notificações no Android. O horário exato depende das permissões e das restrições de bateria do aparelho.</p>
  </main>
}
