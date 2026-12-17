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
  const geom = new T.SphereGeometry(0.5, 32, 21)
  const p = geom.attributes.position,
    tex = geom.attributes.uv,
    seed = c.seed
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const q =
      1 +
      0.08 * Math.sin(11 * x + 6 * z + seed) * Math.cos(y * 9) +
      0.05 * Math.sin(z * 13 + 17 * y + seed) * Math.cos(15 * x) +
      0.035 * Math.cos(z * 22 + 29 * x - 13 * y)
    p.setXYZ(i, x * q, y * q, z * q)
    tex.setXY(i, 0.53 + 0.47 * x - 0.12 * z, 0.39 + 0.42 * y + 0.059 * x)
  }
  geom.computeVertexNormals()
  return geom
}

function shell(c) {
  const large = c.height > 7,
    wisp = c.height <= 3.6
  const geom = grid(large ? 32 : wisp ? 9 : 16, large ? 21 : wisp ? 3 : 8)
  const p = geom.attributes.position
  const bend = c.bend ?? (large ? 0.225 : wisp ? 0.076 : 0.153)
  const ratio = c.height / c.width
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const ridge = 0.105 * Math.sin(x * 9 + c.seed + 2 * y) * Math.cos(y * 6 - c.seed)
    const z = bend * (0.24 - 3.3 * sq(x) - 2.65 * sq(y) * ratio + ridge)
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
    geometry = grid(120, 100)
    rotation.x = -Math.PI / 2
    scale.set(410, 216, 1)
  } else if (!c.alongTrack) {
    geometry = dome(c)
    scale.setScalar(depth)
  } else if (c.island) {
    const model = islandShape(c.id, texture, h / w)
    geometry = model.shape
    scale.setScalar(w)
    rotation.set(model.pitch, model.yaw, 0, 'YXZ')
  } else {
    geometry = c.core ? core(c) : shell(c)
    const yaw = c.yaw ?? -Math.atan2(c.x, 38) * (c.landmark ? 0.39 : 0.79) + 0.119 * Math.sin(c.seed * 3)
    const tilt = c.tilt ?? Math.atan2(-c.y, 39) * 0.78 + 0.08 * Math.cos(2 * c.seed)
    rotation.set(-tilt, yaw, angle, 'YXZ')
    scale.set(w, h, c.thickness ?? w)
  }
  geometry.computeBoundingSphere()
  return { geometry, scale, rotation }
}
