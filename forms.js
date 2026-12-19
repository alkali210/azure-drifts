import * as T from 'three'
import { islandShape } from './islands.js'

export const HORIZON = -0.052
const sq = (x) => x * x
const grid = (w, h) => new T.PlaneGeometry(1, 1, w, h)

// Project a painted patch onto its own radius of a common skydome.
// Directions agree at the original composition. Looking to one side
// reveals the same curved surface instead of camera-facing billboards.
function dome(c) {
  const geom = grid(Math.max(6, Math.ceil(20 * c.width)), Math.max(3, Math.ceil(18 * c.height)))
  const p = geom.attributes.position,
    v = new T.Vector3()
  const a = c.angle || 0,
    cos = Math.cos(a),
    sin = Math.sin(a)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * c.width,
      w = p.getY(i) * c.height
    v.set(c.x + u * cos - w * sin, c.y - HORIZON + w * cos + u * sin, -1).normalize()
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geom.computeVertexNormals()
  return geom
}

function core(c) {
  const geom = new T.SphereGeometry(0.5, 48, 32)
  const p = geom.attributes.position,
    tex = geom.attributes.uv,
    seed = c.seed
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const q =
      1 +
      0.133 * Math.sin(11 * x + 6 * z + seed) * Math.cos(y * 9) +
      0.08 * Math.sin(z * 13 + 17 * y + seed) * Math.cos(15 * x) +
      0.053 * Math.cos(z * 22 + 29 * x - 13 * y) +
      0.028 * Math.cos(49 * x + 20 * z + seed) * Math.sin(57 * y + 7 * z)
    p.setXYZ(i, x * q, y * q, z * q)
    tex.setXY(i, 0.53 + 0.47 * x - 0.12 * z, 0.39 + 0.42 * y + 0.059 * x)
  }
  geom.computeVertexNormals()
  return geom
}

// A small height field sampled once per painting. Preserve the direction of
// each brush stroke and let the dense, lit lobes bulge above their skirts.
const reliefMaps = new WeakMap()
const columns = 44,
  rows = 32
function relief(texture) {
  const image = texture.image
  if (reliefMaps.has(image)) return reliefMaps.get(image)
  const canvas = document.createElement('canvas')
  const w = columns + 1,
    h = rows + 1
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  let field = new Float32Array(w * h)
  let blurred = new Float32Array(w * h)
  for (let i = 0; i < field.length; i++) {
    const a = pixels[4 * i + 3] / 255
    const light = (0.31 * pixels[4 * i] + 0.69 * pixels[4 * i + 1]) / 255
    field[i] = Math.sqrt(a) * (0.38 + 0.62 * light)
  }
  // Broad forms only. Small highlights stay on the surface.
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < field.length; i++) {
      const left = i % w === 0 ? i : i - 1,
        right = i % w === columns ? i : i + 1
      const up = i < w ? i : i - w,
        down = i >= w * rows ? i : i + w
      blurred[i] = 0.25 * field[i] + 0.1875 * (field[left] + field[right] + field[up] + field[down])
    }
    ;[field, blurred] = [blurred, field]
  }
  reliefMaps.set(image, field)
  return field
}

function shell(c, texture) {
  const large = c.height > 7,
    wisp = c.height <= 3.6
  const reliefField = texture && c.height > 4.8 && c.layer === 5 ? relief(texture) : null
  const geom = reliefField ? grid(columns, rows) : grid(large ? 32 : wisp ? 9 : 16, large ? 21 : wisp ? 3 : 8)
  const p = geom.attributes.position
  const bend = c.bend ?? (large ? 0.225 : wisp ? 0.076 : 0.153)
  const ratio = c.height / c.width
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const slopeLimit = Math.min(1, ratio * 2.62)
    const ridge = slopeLimit * 0.105 * Math.sin(x * 9 + c.seed + 2 * y) * Math.cos(y * 6 - c.seed)
    let z = bend * (0.24 - 3.3 * sq(x) - 2.65 * sq(y) * ratio + ridge)
    if (reliefField) {
      const depth = reliefField[i]
      // Smaller lobes keep the curved return from reading as one smooth arc.
      const ribs = Math.sin(18 * x + 6 * y + c.seed) * Math.cos(12 * y - 5 * x - c.seed)
      const folds = Math.sin(29 * x - 11 * y + 2 * c.seed) * Math.cos(22 * y + 13 * x + c.seed)
      z =
        0.92 * z +
        Math.min(0.123, ratio * 0.16) * (depth - 0.535) +
        slopeLimit * (0.0147 * ribs + 0.004 * folds)
    }
    p.setXYZ(i, x, y, z)
  }
  geom.computeVertexNormals()
  return geom
}

export function buildForm(c, texture) {
  const { height: h, width: w, depth, angle = 0 } = c
  const scale = new T.Vector3(1, 1, 1)
  const rotation = new T.Euler(0, 0, 0, 'YXZ')
  let geometry
  if (c.ground) {
    // Five full repeats with 48 rows each keep the join on a grid line.
    geometry = grid(174, 240)
    rotation.x = -Math.PI / 2
    scale.set(384, 480, 1)
  } else if (!c.alongTrack) {
    geometry = dome(c)
    rotation.y = -(c.heading ?? 0)
    scale.setScalar(depth)
  } else if (c.island) {
    const model = islandShape(c.id, texture, h / w)
    geometry = model.shape
    scale.setScalar(w)
    rotation.set(model.pitch, model.yaw, 0, 'YXZ')
  } else {
    geometry = c.core ? core(c) : shell(c, texture)
    const yaw = c.yaw ?? -Math.atan2(c.x, 38) * (c.landmark ? 0.39 : 0.79) + 0.119 * Math.sin(c.seed * 3)
    const tilt = c.tilt ?? Math.atan2(-c.y, 39) * 0.78 + 0.08 * Math.cos(2 * c.seed)
    rotation.set(-tilt, yaw, angle, 'YXZ')
    scale.set(w, h, c.thickness ?? w)
  }
  geometry.computeBoundingSphere()
  return { geometry, scale, rotation }
}
