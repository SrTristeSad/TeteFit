export const ALARM_BACKUP_KEY = 'tetefitWeeklyAlarms'
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v)
export function validateAlarms(value) {
  if (!object(value)) throw new Error('Invalid weekly alarms')
  const result = {}
  for (const [day, time] of Object.entries(value)) {
    if (!/^[0-6]$/.test(day) || typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Invalid weekly alarm entry')
    result[day] = time
  }
  return result
}
export function attachAlarmBackup(state, alarms) {
  return { ...state, [ALARM_BACKUP_KEY]: { version: 1, alarms: validateAlarms(alarms) } }
}
export function splitAlarmBackup(state) {
  const { [ALARM_BACKUP_KEY]: extension, ...profile } = state
  if (!Object.hasOwn(state, ALARM_BACKUP_KEY)) return { profile, kind: 'absent' }
  try {
    if (!object(extension) || extension.version !== 1) throw new Error('Unsupported alarm backup')
    return { profile, kind: 'valid', alarms: validateAlarms(extension.alarms) }
  } catch { return { profile, kind: 'invalid' } }
}
