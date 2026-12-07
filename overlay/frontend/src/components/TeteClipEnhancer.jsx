import { useEffect, useRef, useState } from 'react'
import { displaySize, nextBudget, initialBudget, canScheduleFrame } from '../lib/tetefit-display-policy.mjs'
import { useDisplayMode, setDisplayMode } from '../lib/tetefit-display-preference.js'

// Display-only Lanczos-2 resampling. No frame is saved, uploaded or sent to an AI.
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`
const fragment = `
precision highp float;
uniform sampler2D frame;
uniform vec2 sourceSize;
varying vec2 uv;
float kernel(float x) {
  x = abs(x);
  if (x < 0.0001) return 1.0;
  if (x >= 2.0) return 0.0;
  float a = 3.14159265359 * x;
  return (sin(a) / a) * (sin(a * 0.5) / (a * 0.5));
}
void main() {
  vec2 point = uv * sourceSize - 0.5;
  vec2 origin = floor(point);
  vec2 frac = point - origin;
  vec4 wx = vec4(kernel(frac.x + 1.0), kernel(frac.x), kernel(frac.x - 1.0), kernel(frac.x - 2.0));
  vec4 wy = vec4(kernel(frac.y + 1.0), kernel(frac.y), kernel(frac.y - 1.0), kernel(frac.y - 2.0));
  vec4 sum = vec4(0.0);
  float total = dot(wx, vec4(1.0)) * dot(wy, vec4(1.0));
  for (int y = 0; y < 4; ++y) {
    for (int x = 0; x < 4; ++x) {
      vec2 samplePoint = origin + vec2(float(x - 1), float(y - 1));
      sum += texture2D(frame, (samplePoint + 0.5) / sourceSize) * wx[x] * wy[y];
    }
  }
  gl_FragColor = vec4(clamp(sum.rgb / max(total, 0.0001), 0.0, 1.0), 1.0);
}`

function renderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true })
  if (!gl) throw new Error('WebGL unavailable')
  const resources = []
  const clean = () => { for (const release of resources.reverse()) release() }
  try {
    const shader = (type, source) => {
      const s = gl.createShader(type)
      if (!s) throw new Error('Shader unavailable')
      resources.push(() => gl.deleteShader(s))
      gl.shaderSource(s, source); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader compilation failed')
      return s
    }
    const program = gl.createProgram()
    if (!program) throw new Error('Program unavailable')
    resources.push(() => gl.deleteProgram(program))
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Program link failed')
    gl.useProgram(program)
    const buffer = gl.createBuffer(), texture = gl.createTexture()
    if (buffer) resources.push(() => gl.deleteBuffer(buffer))
    if (texture) resources.push(() => gl.deleteTexture(texture))
    if (!buffer || !texture) throw new Error('Texture or buffer unavailable')
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'position')
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.uniform1i(gl.getUniformLocation(program, 'frame'), 0)
    const size = gl.getUniformLocation(program, 'sourceSize')
    return { draw(video, limit) {
      const w = video.videoWidth, h = video.videoHeight
      if (!w || !h || video.readyState < 2) return false
      // Only enhance low-resolution clips, cap the backing buffer at 360 px.
      const dimensions = displaySize(w, h, limit)
      if (!dimensions) throw new Error('Original already higher resolution or invalid')
      const { width: ow, height: oh } = dimensions
      if (canvas.width !== ow || canvas.height !== oh) { canvas.width = ow; canvas.height = oh }
      gl.viewport(0, 0, ow, oh)
      gl.uniform2f(size, w, h)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Display rendering unavailable')
      return true
    }, dispose: clean }
  } catch (err) { clean(); throw err }
}

export default function TeteClipEnhancer({ videoRef, source }) {
  const canvasRef = useRef(null)
  const mode = useDisplayMode()
  const enabled = mode !== 'original'
  const [state, setState] = useState('original')
  useEffect(() => {
    if (!enabled) { setState('original'); return }
    const canvas = canvasRef.current, video = videoRef.current
    if (!canvas || !video || typeof video.requestVideoFrameCallback !== 'function' || typeof video.cancelVideoFrameCallback !== 'function') {
      setState('unavailable'); return
    }
    let engine, stopped = false, frameId = null, visible = true, observer = null
    let budget = initialBudget(mode), lastState = 'loading'
    const report = next => { if (lastState !== next) { lastState = next; setState(next) } }
    const cancel = () => {
      if (frameId !== null) video.cancelVideoFrameCallback(frameId)
      frameId = null
    }
    const stop = () => {
      stopped = true
      cancel()
      engine?.dispose(); engine = null
    }
    const failed = () => { stop(); report('unavailable') }
    const draw = () => {
      if (stopped || !engine || document.hidden || !visible) return
      try {
        const start = performance.now()
        if (!engine.draw(video, budget.limit)) return
        budget = nextBudget(budget, performance.now() - start)
        if (!budget.limit) { stop(); report('slow'); return }
        report(budget.limit === 270 ? 'light' : 'enhanced')
      } catch { failed() }
    }
    const schedule = () => {
      if (canScheduleFrame({ stopped, ready: !!engine, visible, hidden: document.hidden, paused: video.paused, pending: frameId !== null })) {
        frameId = video.requestVideoFrameCallback(tick)
      }
    }
    const tick = () => {
      frameId = null
      if (stopped) return
      draw()
      schedule()
    }
    const refresh = () => {
      if (stopped) return
      if (document.hidden || !visible) { cancel(); return }
      // Redraw a paused frame on a seek or resume, without starting playback.
      draw()
      if (video.paused) cancel()
      else schedule()
    }
    const lost = () => { failed() }
    canvas.addEventListener('webglcontextlost', lost)
    const events = ['loadeddata', 'seeked', 'play', 'pause']
    for (const event of events) video.addEventListener(event, refresh)
    document.addEventListener('visibilitychange', refresh)
    if (typeof IntersectionObserver !== 'undefined') {
      visible = false
      observer = new IntersectionObserver(entries => {
        visible = entries.some(entry => entry.isIntersecting)
        refresh()
      })
      observer.observe(video)
    }
    try {
      setState('loading')
      engine = renderer(canvas)
      refresh()
    } catch { failed() }
    return () => {
      stop()
      observer?.disconnect()
      canvas.removeEventListener('webglcontextlost', lost)
      for (const event of events) video.removeEventListener(event, refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [mode, enabled, source, videoRef])
  return <>
    <canvas ref={canvasRef} className={'tf-clip-filter' + (enabled && (state === 'enhanced' || state === 'light') ? ' visible' : '')} aria-hidden="true"/>
    <button type="button" className="tf-clip-quality" aria-pressed={enabled && (state === 'enhanced' || state === 'light')}
      onClick={e => { e.stopPropagation(); setDisplayMode(enabled ? 'original' : 'auto') }}>
      {!enabled ? 'Melhorar imagem' : state === 'enhanced' ? 'Ver original' : state === 'light' ? 'Filtro leve · ver original' : state === 'slow' ? 'Celular lento · original' : state === 'loading' ? 'Original · preparando' : 'Filtro indisponível · original'}
    </button>
  </>
}
