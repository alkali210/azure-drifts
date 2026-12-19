import * as T from 'three'
import { noon } from './sunlight.js'
import { makeSky, src, colors } from './sky.js'

const $ = (id) => document.getElementById(id)
const canvas = $('world'),
  hud = $('hud')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera((2 * Math.atan(0.5) * 180) / Math.PI, 1, 0.2, 2048)
const context = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  powerPreference: 'high-performance',
})
if (!context) {
  $('loading').textContent = '需要启用 WebGL 2 才能播放云海'
  throw Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas, context })
let redraw = true
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2560 / innerWidth, 1600 / innerHeight))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  const halfAngle = Math.atan(1 / camera.projectionMatrix.elements[0])
  const x = 44 * Math.sin(halfAngle),
    y = -44 * Math.cos(halfAngle)
  $('cone').firstElementChild.setAttribute('d', `M0 0 L${-x} ${y} A44 44 0 0 1 ${x} ${y}Z`)
  redraw = true
}
resize()
window.addEventListener('resize', resize)
const { cards, update } = await makeSky(scene, camera, renderer).catch((error) => {
  $('loading').textContent = '素材加载失败，请刷新页面重试'
  throw error
})
const layers = [
  ['天空底色', '从深靛蓝到浅青，天色随着视线接近地平线渐渐变亮。'],
  ['高空与卷云', '将薄薄的卷云铺在天穹的曲面上，沿风向拉出细丝。'],
  ['远方云墙', '向地平线压缩的层云渐渐失去对比，和远处的雾气融为一体。'],
  ['积云与云峰', '高耸的云冠迎着光，深蓝的云底在下方连成阴影。'],
  ['云谷与浮岛', '碎云掠过起伏的谷底，三座浮岛衬出云海的尺度。'],
  ['近景云岸', '弯曲的云片包裹着云体。拖动时间轴，看云峰如何从交错的缝隙中显现。'],
  ['阳光与飞鸟', '按 L 移动太阳，观察云层和浮岛的投影。左键拖动，可以回望刚飞过的云岸。'],
]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let time = 0,
  journey = 0,
  playing = !reduced.matches,
  cruise = !reduced.matches
let hidden = false,
  inspecting = false,
  step = layers.length - 1,
  stage = step,
  solo = ''
let previewing = false
const running = () => !view && (inspecting ? previewing : playing)
let idle = performance.now(),
  last = idle
const pad = (n) => String(n).padStart(2, '0')
function wake() {
  idle = performance.now()
}
// The model viewer borrows the same meshes. It never advances the route.
let view = null,
  wire = false,
  drag = null
const look = new T.Vector2()
const coreKey = [
  ['云体', 3],
  ['主云片', 5],
  ['侧片', 4],
  ['飞絮', 1],
]
for (const [label, category] of coreKey) {
  const swatch = document.createElement('span')
  swatch.textContent = label
  swatch.style.setProperty('--swatch', colors[category])
  $('key').append(swatch)
}
$('spread').oninput = ({ target }) => {
  if (!view) return
  view.spread = +target.value / 100
  $('spreadValue').value = target.value + '%'
  redraw = true
}
$('spread').onpointerup = () => $('spread').blur()
const presets = [
  ['云岸', 1.17, 0.167, 1.04],
  ['白塔岛', -0.52, -0.07, 0.979],
  ['风车原', 0.39, 0.079, 1.029],
  ['尖岩', 0.49, -0.055, 1.1],
]
function selectModel(index) {
  index = (index + presets.length) % presets.length
  const [, azimuth, elevation, zoom] = presets[index]
  view = { index, azimuth, elevation, zoom, spread: 0 }
  $('arrange').hidden = index !== 0
  $('spread').value = 0
  $('spreadValue').value = '0%'
  Array.from($('objects').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === index)),
  )
  redraw = true
}
presets.forEach(([name], i) => {
  const b = document.createElement('button')
  b.textContent = name
  b.onclick = () => selectModel(i)
  $('objects').append(b)
})
function spatial() {
  if (view) {
    view = null
    $('arrange').hidden = true
  } else selectModel(0)
  drag = null
  turn = 0
  peek.set(0, 0)
  hidden = false
  $('guide').hidden = true
  document.body.classList.toggle('spatial', !!view)
  $('spaceView').setAttribute('aria-pressed', String(!!view))
  $('spaceView').querySelector('span').textContent = view ? '返回场景' : '空间查看'
  $('spaceView').title = view ? '返回场景 (V)' : '空间查看 (V)'
  $('spaceView').setAttribute('aria-label', $('spaceView').title)
  $('shelf').hidden = !view
  $('inspect').hidden = !!view || !inspecting
  $('frames').querySelector('span').textContent = view ? '结构线' : '分层彩框'
  borders(borderMode)
  wake()
}
$('spaceView').onclick = spatial
// Bearing is relative to the fixed course. Dragging pans the view
// around the eye, with no translation or roll. Peek is temporary.
const peek = new T.Vector2()
let bearing = 0,
  turn = 0
function face(angle = 0) {
  bearing = T.MathUtils.euclideanModulo(angle + 180, 360) - 180
  if (Math.abs(bearing) < 0.00001) bearing = 0
  $('heading').disabled = !bearing
  $('heading').querySelector('span').textContent = bearing
    ? (bearing < 0 ? '左 ' : '右 ') + Math.round(Math.abs(bearing)) + '°　回正 C'
    : '拖动环顾 360°'
  $('needle').style.transform = 'rotate(' + -bearing + 'deg)'
  redraw = true
}
function forward() {
  drag = null
  turn = 0
  face()
  peek.set(0, 0)
}
// A review link opens on the specified frame, ready to pan or resume.
// With no valid timestamp the normal playback preferences still apply.
const shot = new URLSearchParams(location.search)
const at = Number(shot.get('t')?.trim() || NaN)
if (at >= 0 && at < 60) {
  time = journey = at
  playing = false
  const yaw = Number(shot.get('yaw'))
  if (Number.isFinite(yaw)) face(yaw)
}
$('heading').onclick = forward
const lighting = { ...noon },
  requestedSun = { ...noon }
const panel = $('lighting')
function openLight(show) {
  redraw = true
  panel.hidden = !show
  $('light').setAttribute('aria-expanded', String(show))
  if (show) {
    $('guide').hidden = true
    hidden = false
  }
  wake()
}
function moveSun(azimuth, elevation) {
  requestedSun.azimuth = Math.round(T.MathUtils.clamp(azimuth, -180, 180))
  requestedSun.elevation = Math.round(T.MathUtils.clamp(elevation, 10, 72))
  for (const key of ['azimuth', 'elevation']) {
    $(key).value = requestedSun[key]
    $(key + 'Value').value = requestedSun[key] + '°'
  }
  const radius = 44 - requestedSun.elevation * 0.475
  $('beam').setAttribute('transform', 'rotate(' + requestedSun.azimuth + ')')
  $('beamPath').setAttribute('d', 'M0 -6V-' + radius)
  $('sunPoint').setAttribute('cy', -radius)
  redraw = true
}
// Keep the sun moving continuously between input events. Take the short
// arc through the back of the compass even as the dial wraps at ±180°.
function followSun(dt) {
  if (lighting.azimuth === requestedSun.azimuth && lighting.elevation === requestedSun.elevation) return
  const yaw = T.MathUtils.euclideanModulo(requestedSun.azimuth - lighting.azimuth + 180, 360) - 180
  const rise = requestedSun.elevation - lighting.elevation
  if (reduced.matches || Math.max(Math.abs(yaw), Math.abs(rise)) < 0.024) {
    Object.assign(lighting, requestedSun)
  } else {
    const step = 1 - Math.exp(-dt * 18)
    lighting.azimuth += yaw * step
    lighting.elevation += rise * step
  }
  redraw = true
}
$('light').onclick = () => openLight(panel.hidden)
$('noon').onclick = () => moveSun(noon.azimuth, noon.elevation)
for (const slider of [$('azimuth'), $('elevation')]) {
  slider.oninput = () => moveSun(+$('azimuth').value, +$('elevation').value)
  slider.onpointerup = () => slider.blur()
}
const dial = $('dial')
function pointSun(e) {
  const q = dial.getBoundingClientRect()
  const x = 108 * ((e.clientX - q.left) / q.width - 0.5),
    y = 108 * ((e.clientY - q.top) / q.height - 0.5)
  const radius = Math.hypot(x, y)
  moveSun(radius < 4 ? lighting.azimuth : T.MathUtils.radToDeg(Math.atan2(x, -y)), (44 - radius) / 0.475)
}
dial.onpointerdown = (e) => {
  if (e.button !== 0) return
  dial.setPointerCapture(e.pointerId)
  pointSun(e)
}
dial.onpointermove = (e) => {
  if (dial.hasPointerCapture(e.pointerId)) pointSun(e)
}
moveSun(noon.azimuth, noon.elevation)

canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointerdown', (e) => {
  if (drag || (e.button !== 0 && (view || e.button !== 2))) return
  canvas.setPointerCapture(e.pointerId)
  turn = 0
  drag = {
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
    button: e.button,
    bearing,
    yaw: peek.x,
    pitch: peek.y,
  }
})
canvas.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const rate = 4 / Math.max(520, innerHeight)
  if (!view) {
    if (drag.button === 0) {
      // Keep the original sightline beneath the pointer. The optical
      // axis stays level and the camera does not orbit a distant pivot.
      const focalLength = 0.5 * innerWidth * camera.projectionMatrix.elements[0]
      const ray = (x) => Math.atan2(x - 0.5 * innerWidth, focalLength)
      face(drag.bearing + T.MathUtils.radToDeg(ray(drag.x) - ray(e.clientX)))
    } else {
      peek.x = T.MathUtils.clamp(drag.yaw - (e.clientX - drag.x) * rate * 0.164, -0.166, 0.166)
      peek.y = T.MathUtils.clamp(drag.pitch - (e.clientY - drag.y) * rate * 0.152, -0.09, 0.09)
    }
    redraw = true
    return
  }
  view.azimuth -= (e.clientX - drag.x) * rate
  view.elevation = T.MathUtils.clamp(view.elevation + (e.clientY - drag.y) * rate, -1.27, 1.27)
  drag.x = e.clientX
  drag.y = e.clientY
  redraw = true
})
canvas.addEventListener('lostpointercapture', () => {
  drag = null
})
window.addEventListener('blur', () => {
  drag = null
  turn = 0
})
window.addEventListener('keyup', (e) => {
  if (e.code === (turn > 0 ? 'ArrowRight' : 'ArrowLeft')) turn = 0
})
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!view) return
    e.preventDefault()
    view.zoom = T.MathUtils.clamp(view.zoom * Math.exp(-e.deltaY * 0.0012), 0.62, 2.53)
    redraw = true
  },
  { passive: false },
)

let borderMode = 0
const categories = ['全部', '高空', '远云', '云峰', '云谷', '近云', '浮岛']
function borders(mode) {
  borderMode = mode
  hidden = false
  $('frames').setAttribute('aria-pressed', String(view ? wire : mode !== 0))
  $('frames').title = view ? '切换结构线 (B)' : mode ? '关闭分层彩框 (B)' : '显示分层彩框 (B)'
  $('frames').setAttribute('aria-label', $('frames').title)
  $('legend').hidden = !!view || !mode
  $('key').hidden = !wire
  Array.from($('legend').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(mode === i || (!i && mode === 'all'))),
  )
  redraw = true
}
categories.forEach((title, i) => {
  const b = document.createElement('button')
  b.textContent = title
  b.style.setProperty('--swatch', colors[i])
  b.onclick = () => {
    if (solo) focus('')
    borders(i === borderMode || !i ? 'all' : i)
  }
  b.title = i ? '只看' + title + '的边界' : '显示全部边界'
  $('legend').append(b)
})
$('frames').onclick = () => {
  if (view) {
    wire = !wire
    borders(borderMode)
  } else {
    if (solo) focus('')
    $('bounds').checked = false
    borders(borderMode ? 0 : 'all')
  }
}
function playback() {
  $('play').setAttribute('aria-label', running() ? '暂停' : '播放')
  $('symbol').setAttribute('d', running() ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3v18l15-9z')
  $('motion').setAttribute('aria-pressed', String(!cruise))
  $('motion').title = cruise ? '固定机位 (M)' : '继续沿航线前进 (M)'
  $('motion').setAttribute('aria-label', $('motion').title)
  $('motion').querySelector('span').textContent = cruise ? '沿线航行' : '固定机位'
}
function focus(id) {
  solo = solo === id ? '' : id
  for (const btn of $('gallery').children) btn.setAttribute('aria-pressed', String(btn.dataset.id === solo))
  $('study').hidden = !solo
  $('desc').hidden = !!solo
  $('source').disabled = !solo
  if (solo) {
    $('cutout').src = src(solo)
    $('cutout').alt = solo
    const count = cards.filter((c) => c.id === solo && c.layer <= step).length
    $('source').textContent = solo + '　·　每程 ' + count + ' 处　×'
    $('gallery').querySelector('[aria-pressed="true"]').scrollIntoView({ block: 'nearest' })
  } else {
    $('source').textContent = '点选缩略图，查看画稿和分布'
  }
  $('bounds').disabled = step === 0 || step === layers.length - 1 || !!solo
  redraw = true
}
function showLayer(i) {
  step = T.MathUtils.clamp(i, 0, layers.length - 1)
  $('number').textContent = pad(step + 1)
  $('layer').textContent = layers[step][0]
  $('desc').textContent = layers[step][1]
  $('prev').disabled = step === 0
  $('next').disabled = step === layers.length - 1
  Array.from($('dots').children).forEach((b, j) => {
    b.classList.toggle('current', j === step)
    b.setAttribute('aria-current', String(j === step))
  })
  Array.from($('legend').children).forEach((b, i) => (b.disabled = (i === 6 ? 4 : i) > step))
  if (typeof borderMode === 'number' && (borderMode === 6 ? 4 : borderMode) > step) borders('all')
  const placed = cards.filter((c) => c.layer <= step && !c.island)
  const ids = [...new Set(placed.map((c) => c.id))]
  const cores = placed.filter((c) => c.core).length
  $('stats').textContent =
    ids.length +
    ' 种云稿　·　' +
    (placed.length - cores) +
    ' 张云片' +
    (cores ? '　·　' + cores + ' 个云体' : '')
  $('gallery').replaceChildren(
    ...ids.map((id) => {
      const img = new Image()
      const btn = document.createElement('button')
      img.src = src(id)
      btn.title = img.alt = id
      btn.append(img)
      btn.dataset.id = id
      btn.onclick = () => focus(id)
      return btn
    }),
  )
  $('source').hidden = !ids.length
  $('gallery').hidden = !ids.length
  $('edges').hidden = step === 0 || step === layers.length - 1
  $('gallery').scrollTop = 0
  $('inspect').scrollTop = 0
  focus('')
}
layers.forEach(([name], i) => {
  const btn = document.createElement('button')
  btn.title = name
  btn.setAttribute('aria-label', name)
  btn.textContent = '◆'
  btn.onclick = () => showLayer(i)
  $('dots').append(btn)
})
function inspect() {
  inspecting = !inspecting
  turn = 0
  hidden = false
  $('guide').hidden = true
  $('inspect').hidden = !inspecting
  previewing = false
  playback()
  if (document.activeElement === $('seek')) document.activeElement.blur()
  $('layers').setAttribute('aria-pressed', String(inspecting))
  $('layers').querySelector('span').textContent = inspecting ? '返回航行' : '云层拆解'
  showLayer(inspecting ? 0 : layers.length - 1)
}
$('prev').onclick = () => showLayer(step - 1)
$('next').onclick = () => showLayer(step + 1)
$('layers').onclick = inspect
$('bounds').onchange = () => borders(0)
$('study').onclick = $('source').onclick = () => focus('')
$('play').onclick = () => {
  if (inspecting) previewing = !previewing
  else playing = !playing
  playback()
}
$('motion').onclick = () => {
  cruise = !cruise
  playback()
}
reduced.onchange = () => {
  if (reduced.matches) {
    previewing = cruise = playing = false
    playback()
  }
}
$('seek').onpointerup = () => $('seek').blur()
$('seek').oninput = (e) => {
  const value = +e.target.value
  if (cruise) journey = (journey + value - time + 60) % 60
  time = value
  redraw = true
  wake()
}
$('fullscreen').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
$('help').onclick = () => {
  openLight(false)
  $('guide').hidden = !$('guide').hidden
  hidden = false
}
canvas.onpointerdown = () => {
  $('guide').hidden = true
}
window.addEventListener('pointermove', wake)
window.addEventListener('pointerdown', wake)
window.addEventListener('focusin', wake)
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
  wake()
  if (
    (e.target === $('azimuth') || e.target === $('elevation')) &&
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.code)
  )
    return
  if (view) {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      if (e.target === $('spread')) return
      selectModel(view.index + (e.code === 'ArrowLeft' ? -1 : 1))
      e.preventDefault()
      return
    }
    if (e.code === 'KeyR') {
      selectModel(view.index)
      return
    }
    if (['KeyD', 'KeyM', 'Space'].includes(e.code)) spatial()
  }
  switch (e.code) {
    case 'KeyL':
      $('light').click()
      break
    case 'KeyC':
      if (!view) forward()
      break
    case 'KeyV':
      spatial()
      break
    case 'KeyB':
      $('frames').click()
      break
    case 'KeyD':
      inspect()
      break
    case 'KeyH':
      hidden = !hidden
      break
    case 'KeyM':
      $('motion').click()
      break
    case 'KeyF':
      $('fullscreen').click()
      break
    case 'Slash':
      $('help').click()
      break
    case 'Escape':
      if (!$('guide').hidden) $('guide').hidden = true
      else if (!panel.hidden) openLight(false)
      else if (view) spatial()
      else if (solo) focus('')
      else if (inspecting) inspect()
      else if (borderMode) borders(0)
      else hidden = false
      break
    case 'Space':
      if (e.target === $('bounds')) return
      $('play').click()
      break
    case 'KeyR':
      if (inspecting) inspect()
      time = journey = 0
      forward()
      redraw = true
      break
    case 'ArrowLeft':
    case 'ArrowRight': {
      if (e.target === $('seek')) return
      const dir = e.code === 'ArrowRight' ? 1 : -1
      if (inspecting) showLayer(step + dir)
      else if (!drag) {
        turn = dir
        face(bearing + dir * 1.25)
      }
      break
    }
    default:
      return
  }
  e.preventDefault()
})
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  followSun(dt)
  const seeking = $('seek').matches(':active')
  if (running() && !seeking && stage === step) {
    time = (time + dt) % 60
    if (cruise) journey = (journey + dt) % 60
    redraw = true
  }
  if (!view && stage !== step) {
    stage += reduced.matches ? step - stage : T.MathUtils.clamp(step - stage, -dt * 7, dt * 7)
    redraw = true
  }
  if (!view && turn) {
    face(bearing + turn * dt * 53)
    wake()
  }
  if (!view && drag?.button !== 2 && peek.lengthSq() > 0) {
    peek.multiplyScalar(Math.exp(-9 * dt))
    if (reduced.matches || peek.lengthSq() < 1e-9) peek.set(0, 0)
    redraw = true
  }
  if (redraw) {
    look.set(-T.MathUtils.degToRad(bearing) + peek.x, peek.y)
    if (!panel.hidden) {
      const direction = view ? view.azimuth : look.x
      $('cone').setAttribute('transform', 'rotate(' + -T.MathUtils.radToDeg(direction) + ')')
    }
    const outlines = view
      ? wire
        ? 'all'
        : 0
      : borderMode || (inspecting && $('bounds').checked ? 'current' : 0)
    update(time, journey, stage, outlines, solo, view, look, lighting)
    redraw = false
    const clock = '00:' + pad(Math.floor(time))
    if ($('clock').textContent !== clock) $('clock').textContent = clock
    if (!seeking) $('seek').value = time
    $('progress').style.width = (time / 60) * 100 + '%'
  }
  hud.classList.toggle(
    'gone',
    hidden ||
      (!view &&
        !borderMode &&
        !inspecting &&
        !drag &&
        playing &&
        panel.hidden &&
        $('guide').hidden &&
        !seeking &&
        now - idle > 6500),
  )
}
canvas.addEventListener('webglcontextrestored', () => (redraw = true))
// A side view can omit every island and bird. Prepare their materials
// before showing a bookmarked angle, so the first turn back is smooth.
// Both draws happen in the same task while the flight is paused.
if (bearing) {
  update(time, journey, stage, 0, '', null, look, lighting)
  frame(performance.now())
}
$('loading').hidden = true
hud.hidden = false
playback()
renderer.setAnimationLoop(frame)
