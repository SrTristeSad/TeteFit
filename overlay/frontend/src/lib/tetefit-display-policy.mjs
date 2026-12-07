// Display-only geometry and CPU submission-time guard, independent of React/WebGL.
export function displaySize(width, height, limit = 360) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0 || Math.max(width, height) > 240) return null
  const scale = limit / Math.max(width, height)
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

// A single slow frame is not enough to downgrade. Measure CPU-side draw submission,
// not GPU execution; deliberately conservative and never raise quality mid-exercise.
export function nextBudget(previous, milliseconds) {
  const slow = Number.isFinite(milliseconds) && milliseconds > 20 ? previous.slow + 1 : 0
  if (slow < 5) return { ...previous, slow }
  return previous.limit === 360 ? { limit: 270, slow: 0 } : { limit: 0, slow: 0 }
}

export function normalizeDisplayMode(value) {
  return value === 'auto' || value === 'light' ? value : 'original'
}
export function initialBudget(mode) {
  return { limit: normalizeDisplayMode(mode) === 'light' ? 270 : normalizeDisplayMode(mode) === 'auto' ? 360 : 0, slow: 0 }
}

// Schedule only while a visible playing video has a usable renderer and no pending callback.
export function canScheduleFrame({ stopped, ready, visible, hidden, paused, pending }) {
  return !stopped && ready && visible && !hidden && !paused && !pending
}
