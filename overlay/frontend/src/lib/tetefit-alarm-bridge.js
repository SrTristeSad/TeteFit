import { attachAlarmBackup } from './tetefit-alarm-backup.mjs'
async function alarmPlugin() {
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  return Capacitor.getPlatform() === 'android' && Capacitor.isNativePlatform() ? registerPlugin('TeteAlarm') : null
}
export async function withWeeklyAlarms(state) {
  const plugin = await alarmPlugin()
  if (!plugin) return state
  const status = await plugin.status()
  return attachAlarmBackup(state, status.alarms)
}
export async function restoreWeeklyAlarms(alarms) {
  const plugin = await alarmPlugin()
  if (!plugin) return 'unsupported'
  const result = await plugin.replaceWeekly({ alarms })
  return result.pending ? 'pending' : 'restored'
}
