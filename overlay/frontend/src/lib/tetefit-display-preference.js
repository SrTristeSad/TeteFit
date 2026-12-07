import { useSyncExternalStore } from 'react'
import { normalizeDisplayMode } from './tetefit-display-policy.mjs'

const key = 'tetefit.displayMode.v1'
function load() {
  try { return normalizeDisplayMode(localStorage.getItem(key)) }
  catch { return 'original' }
}
let mode = load()
const listeners = new Set()
const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
const snapshot = () => mode
export function setDisplayMode(value) {
  const next = normalizeDisplayMode(value)
  if (next === mode) return
  mode = next
  try { localStorage.setItem(key, mode) } catch { /* works for this session */ }
  for (const listener of listeners) listener()
}
export function useDisplayMode() {
  return useSyncExternalStore(subscribe, snapshot, () => 'original')
}
