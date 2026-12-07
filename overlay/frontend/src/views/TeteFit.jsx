import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { effectiveRoutines, effectiveRoutineIds } from '../lib/history.js'
import { daySessionsStatus } from '../lib/day-sessions.js'
import { isoOf, todayISO } from '../lib/format.js'
import { startOrPreview } from '../components/StartSheets.jsx'
import { dayOverrideSheet } from '../sheets.jsx'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import Icon from '../components/Icon.jsx'
import { EXIDX, imgSrc, figureOf, isCustomEx } from '../lib/exercises.js'
import './tetefit.css'

const Alarm = registerPlugin('TeteAlarm')
const android = Capacitor.getPlatform() === 'android'
const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' })
const short = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
const dateText = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' })
function datesFor(offset = 0) {
  const start = new Date()
  start.setHours(12, 0, 0, 0)
  start.setDate(start.getDate() - (start.getDay() + 6) % 7 + offset * 7)
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
}

export function TeteHome() {
  const S = useStore(s => s.S)
  const nav = useNavigate()
  const today = todayISO()
  const routines = effectiveRoutines(S, today)
  const sessions = daySessionsStatus(S, today).filter(x => x.routines.length)
  const complete = sessions.length > 0 && sessions.every(x => x.done)
  const entries = S.active?.entries || routines.flatMap(r => r.ex || [])
  const first = entries.map(e => EXIDX[e.id]).find(e => e?.img && !isCustomEx(e))
  const [brokenArt, setBrokenArt] = useState(null)
  const art = first ? imgSrc(first, figureOf(S)) : null
  const start = () => {
    if (S.active) return nav('/workout')
    if (complete) return nav('/history')
    if (sessions.length > 1) return nav('/workout')
    if (routines.length) return startOrPreview(effectiveRoutineIds(S, today))
    nav('/plan')
  }
  return <main className="tf-page tf-simple">
    <header className="tf-header tf-welcome"><div><h1 className="tf-wordmark">TeteFit<Icon name="heart"/></h1><p>Seu treino, seu ritmo.</p></div>
      <button className="tf-icon" aria-label="Perfil e configurações" onClick={() => nav('/settings')}><Icon name="person"/></button>
    </header>
    <section className="tf-card tf-clean-days">
      <div className="tf-days">{datesFor().map(d => <button key={isoOf(d)} aria-label={weekday.format(d) + ', ' + dateText.format(d)} aria-current={isoOf(d) === today ? 'date' : undefined} className={'tf-day' + (isoOf(d) === today ? ' current' : '')} onClick={() => nav('/tetefit-week')}><small>{short.format(d).replace('.', '')}</small><b>{d.getDate()}</b><span className={effectiveRoutines(S, isoOf(d)).length ? 'tf-dot planned' : 'tf-dot'}/></button>)}</div>
    </section>
    <section className="tf-hero tf-flat-hero">
      <h2 className="tf-hero-title">Treino de hoje</h2>
      <div className="tf-hero-name">{S.active?.name || routines.map(r => r.name).join(' + ') || 'Dia livre'}</div>
      <p>{complete && !S.active ? 'Treino registrado' : routines.length ? routines.reduce((n,r) => n + (r.ex || []).length, 0) + ' exercícios' : 'Nenhum treino programado'}</p>
      <div className="tf-hero-visual" aria-hidden="true">{art && brokenArt !== art ? <img src={art} alt="" onError={() => setBrokenArt(art)}/> : <div className="tf-hero-symbol"><Icon name="dumbbell"/></div>}</div>
    </section>
    <button className="tf-primary tf-home-start" onClick={start}><Icon name={complete && !S.active ? 'check' : 'play'}/>{S.active ? 'Continuar treino' : complete ? 'Ver histórico' : routines.length ? 'Iniciar treino' : 'Montar treino'}</button>
    <button className="tf-row" onClick={() => nav('/tetefit-week')}><span className="tf-tile"><Icon name="calendar"/></span><span className="tf-row-text"><strong>Minha agenda</strong><small>Veja e edite seus treinos da semana</small></span><Icon name="chevronRight"/></button>
    <div className="tf-home-extra"><button className="tf-link" onClick={() => nav('/library')}><Icon name="dumbbell"/> Biblioteca de exercícios</button><button className="tf-link" onClick={() => nav('/overview')}>Painel detalhado</button></div>
  </main>
}

export function TeteWeek() {
  const S = useStore(s => s.S)
  const nav = useNavigate()
  const [offset, setOffset] = useState(0)
  const [alarms, setAlarms] = useState({})
  const [exact, setExact] = useState(false)
  const [notificationAllowed, setNotificationAllowed] = useState(true)
  const [pending, setPending] = useState(false)
  const [selected, setSelected] = useState(null)
  const [time, setTime] = useState('07:00')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const alarmEditor = useRef(null)
  useEffect(() => {
    if (selected === null) return
    alarmEditor.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    alarmEditor.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [selected])
  async function refresh() {
    if (!android) return
    try { const r = await Alarm.status(); setAlarms(r.alarms || {}); setExact(r.exact); setNotificationAllowed(r.notifications !== false); setPending(!!r.pending) }
    catch { setStatus('Não foi possível consultar os alarmes.') }
  }
  useEffect(() => { refresh(); const resume = () => { if (document.visibilityState === 'visible') refresh() }; document.addEventListener('visibilitychange', resume); return () => document.removeEventListener('visibilitychange', resume) }, [])
  async function save(enabled) {
    if (busy || selected === null) return
    setStatus('')
    if (!android) { setStatus('O alarme sonoro está disponível no aplicativo Android.'); return }
    if (enabled && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { setStatus('Escolha um horário válido.'); return }
    setBusy(true)
    try {
      if (enabled) {
        let perm = await LocalNotifications.checkPermissions()
        if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions()
        if (perm.display !== 'granted') { setStatus('Permita notificações para poder desligar o alarme.'); return }
        const r = await Alarm.status()
        if (!r.exact) { setStatus('Autorize Alarmes e lembretes no Android e volte para salvar.'); await Alarm.openPermission(); return }
      }
      await Alarm.save({day: selected, time, enabled})
      if (enabled && useStore.getState().S.reminder?.on) useStore.getState().update(s => { s.reminder = {...s.reminder, on: false, nudge: false} })
      useStore.getState().autoBackupNow()
      await refresh()
      setSelected(null)
      setStatus(enabled ? 'Alarme semanal salvo.' : 'Alarme desligado.')
    } catch { setStatus('Não foi possível salvar o alarme. Verifique as permissões do Android.') }
    finally { setBusy(false) }
  }
  async function enableRestoredAlarms() {
    try {
      let permission = await LocalNotifications.checkPermissions()
      if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions()
      if (permission.display !== 'granted') { setStatus('Autorize notificações nos ajustes do Android.'); await Alarm.openNotificationPermission(); return }
      const r = await Alarm.status()
      if (!r.exact) { await Alarm.openPermission(); return }
      await refresh()
      setStatus('Permissões verificadas. Confira os horários na agenda.')
    } catch { setStatus('Não foi possível ativar os alarmes restaurados.') }
  }
  const dates = datesFor(offset)
  return <main className="tf-page tf-simple">
    <header className="tf-header tf-agenda-header"><button className="tf-icon tf-back" aria-label="Voltar ao início" onClick={() => nav('/home')}><Icon name="chevronRight"/></button><div><h1>Minha agenda</h1><p>Organize seus treinos e alarmes.</p></div><button className="tf-icon" aria-label="Editar plano semanal" onClick={() => nav('/plan')}><Icon name="pencil"/></button></header>
    <div className="tf-week-controls tf-week-line"><button aria-label="Semana anterior" onClick={() => setOffset(v => v - 1)}>‹</button><strong>{dateText.format(dates[0])} – {dateText.format(dates[6])}</strong><button aria-label="Próxima semana" onClick={() => setOffset(v => v + 1)}>›</button></div>
    <section className="tf-week-list">
      {dates.map(d => { const iso = isoOf(d), day = d.getDay(), planned = effectiveRoutines(S, iso), alarm = alarms[String(day)], sessions = daySessionsStatus(S, iso).filter(x => x.routines.length), done = sessions.length > 0 && sessions.every(x => x.done)
        return <div className={'tf-agenda-row' + (iso === todayISO() ? ' current' : '')} key={iso}>
          <button className="tf-agenda-date" onClick={() => dayOverrideSheet(iso)}><span>{short.format(d).replace('.', '')}</span><b>{d.getDate()}</b></button>
          <div className="tf-agenda-content"><button className="tf-agenda-plan" onClick={() => dayOverrideSheet(iso)}><strong>{planned.map(r => r.name).join(' + ') || 'Descanso'}</strong></button>
          <button className={'tf-agenda-alarm' + (alarm ? ' on' : '')} aria-label={'Alarme de ' + weekday.format(d)} onClick={() => { setSelected(day); setTime(alarm || '07:00'); setStatus('') }}><Icon name="bell"/><span>{alarm ? 'Alarme: ' + alarm : 'Definir alarme'}</span></button></div>
          <button className="tf-agenda-end" aria-label={done ? 'Treino concluído, editar' : 'Editar treino'} onClick={() => dayOverrideSheet(iso)}>{planned.length > 0 && <span className={'tf-completion' + (done ? ' done' : '')}>{done && <Icon name="check"/>}</span>}<Icon name="chevronRight"/></button>
        </div>
      })}
    </section>
    <button className="tf-primary tf-agenda-edit" onClick={() => nav('/plan')}><Icon name="plus"/> Editar agenda</button>
    {selected !== null && <section ref={alarmEditor} className="tf-card tf-alarm tf-alarm-edit" aria-label="Editar alarme">
      <div className="tf-section-title"><h2>Alarme de {weekday.format(dates.find(d => d.getDay() === selected))}</h2><button className="tf-link" onClick={() => setSelected(null)} disabled={busy}>Fechar</button></div>
      <p>Repete toda semana neste dia, inclusive se o treino for alterado.</p>
      <input type="time" aria-label="Horário do alarme" value={time} onChange={e => setTime(e.target.value)} disabled={busy}/>
      <button className="tf-primary" onClick={() => save(true)} disabled={busy}>{busy ? 'Salvando…' : 'Salvar alarme'}</button>
      {alarms[String(selected)] && <button className="tf-link" onClick={() => save(false)} disabled={busy}>Desligar alarme</button>}
    </section>}
    {android && Object.keys(alarms).length > 0 && (pending || !notificationAllowed || !exact) && <section className="tf-card tf-alarm">
      <p>Há alarmes salvos. Autorize notificações e alarmes exatos para ativá-los.</p>
      <button className="tf-primary" onClick={enableRestoredAlarms}>Ativar alarmes</button>
    </section>}
    {android && !exact && <p className="tf-note">Para tocar na hora marcada, o Android precisa autorizar alarmes exatos.</p>}
    <p role="status" aria-live="polite">{status}</p>
  </main>
}
