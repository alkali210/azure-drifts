import * as T from 'three'
import { makeSky, src } from './sky.js'

const $ = (id) => document.getElementById(id)
const canvas = $('world'),
  hud = $('hud')
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera((2 * Math.atan(0.5) * 180) / Math.PI, 1, 0.2, 131072)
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
  redraw = true
}
resize()
window.addEventListener('resize', resize)
const { cards, update } = await makeSky(scene, camera).catch((error) => {
  $('loading').textContent = '素材加载失败，请刷新页面重试'
  throw error
})
const layers = [
  ['天空底色', '从深靛蓝到浅青的天空，越靠近地平线，空气越明亮。'],
  ['高空与卷云', '高空气流把细薄的云拉成丝缕，露出背后的深蓝。'],
  ['远方云墙', '向地平线压缩的层云渐渐失去对比，和远处的雾气融为一体。'],
  ['积云与云峰', '高耸的云冠迎着光，深蓝的云底在下方连成阴影。'],
  ['云谷与浮岛', '低处的云片沿着谷底铺开，三座浮岛映衬出云海的尺度。'],
  ['近景云岸', '拖动下方时间轴，观察近云如何从两侧掠过，露出远处的云峰。'],
  ['阳光与飞鸟', '光雾穿过高空的薄云，飞鸟从岛屿前方滑翔而过。'],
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
const running = () => (inspecting ? previewing : playing)
let idle = performance.now(),
  last = idle
const pad = (n) => String(n).padStart(2, '0')
function wake() {
  idle = performance.now()
}
function playback() {
  $('play').setAttribute('aria-label', running() ? '暂停' : '播放')
  $('symbol').setAttribute('d', running() ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3v18l15-9z')
  $('motion').setAttribute('aria-pressed', String(!cruise))
  $('motion').title = cruise ? '固定机位 (M)' : '继续沿航线前进 (M)'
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
  const placed = cards.filter((c) => c.layer <= step && !c.island)
  const ids = [...new Set(placed.map((c) => c.id))]
  $('stats').textContent = ids.length + ' 种云素材　·　' + placed.length + ' 张云片'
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
$('bounds').onchange = () => (redraw = true)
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
  switch (e.code) {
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
      else if (solo) focus('')
      else if (inspecting) inspect()
      else hidden = false
      break
    case 'Space':
      if (e.target === $('bounds')) return
      $('play').click()
      break
    case 'KeyR':
      if (inspecting) inspect()
      time = journey = 0
      redraw = true
      break
    case 'ArrowLeft':
      if (inspecting && e.target !== $('seek')) showLayer(step - 1)
      else return
      break
    case 'ArrowRight':
      if (inspecting && e.target !== $('seek')) showLayer(step + 1)
      else return
      break
    default:
      return
  }
  e.preventDefault()
})
function frame(now) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
  last = now
  const seeking = $('seek').matches(':active')
  if (running() && !seeking && stage === step) {
    time = (time + dt) % 60
    if (cruise) journey = (journey + dt) % 60
    redraw = true
  }
  if (stage !== step) {
    stage += reduced.matches ? step - stage : T.MathUtils.clamp(step - stage, -dt * 7, dt * 7)
    redraw = true
  }
  if (redraw) {
    update(time, journey, stage, inspecting && $('bounds').checked, solo)
    renderer.render(scene, camera)
    redraw = false
    const clock = '00:' + pad(Math.floor(time))
    if ($('clock').textContent !== clock) $('clock').textContent = clock
    if (!seeking) $('seek').value = time
    $('progress').style.width = (time / 60) * 100 + '%'
  }
  hud.classList.toggle(
    'gone',
    hidden || (!inspecting && playing && $('guide').hidden && !seeking && now - idle > 6500),
  )
}
canvas.addEventListener('webglcontextrestored', () => (redraw = true))
$('loading').hidden = true
hud.hidden = false
playback()
renderer.setAnimationLoop(frame)
