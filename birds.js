import * as T from 'three'

const TAU = 2 * Math.PI

function gull() {
  const group = new T.Group()
  const material = new T.MeshBasicMaterial({
    color: 0x17324f,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
  // A short chest, forked tail and two hinged, swept wings.
  function facet(parent, points, faces) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    const mesh = new T.Mesh(geo, material)
    mesh.renderOrder = 120
    parent.add(mesh)
    return mesh
  }
  facet(
    group,
    [
      0, 0.008, -0.41, -0.088, 0, -0.08, 0.088, 0, -0.08, 0, -0.072, -0.055, -0.13, 0, 0.34, 0, 0, 0.24, 0.13,
      0, 0.34, 0, 0.081, -0.17,
    ],
    [0, 1, 3, 0, 3, 2, 0, 7, 2, 0, 1, 7, 1, 4, 3, 2, 6, 3, 3, 4, 5, 3, 5, 6, 1, 7, 5, 2, 5, 7],
  )
  const wings = [-1, 1].map((side) => {
    const base = new T.Group()
    group.add(base)
    base.scale.x = side
    facet(
      base,
      [0.035, 0, -0.177, 0.053, 0, 0.108, 0.484, 0.064, -0.177, 0.512, 0.042, 0.032],
      [0, 1, 2, 2, 1, 3],
    )
    const tip = facet(
      base,
      [0, 0.018, 0, 0.028, 0, 0.209, 0.273, -0.006, 0.242, 0.555, -0.11, 0.38],
      [0, 1, 2, 0, 2, 3],
    )
    tip.position.set(0.484, 0.044, -0.177)
    return { base, tip }
  })
  return { group, material, wings }
}

export function flock(scene) {
  const flights = []
  // Small groups traverse the frame in one direction and reset out of view.
  for (const [start, direction, count, size, y] of [
    [0.821, 1, 7, 0.0148, 0.071],
    [0.289, -1, 4, 0.022, 0.013],
  ]) {
    for (let i = 0; i < count; i++) {
      const bird = gull()
      scene.add(bird.group)
      flights.push({ ...bird, start, direction, i, size, y })
    }
  }
  return (t, fade, eye) => {
    for (const { start, direction, i, size, y, group, material, wings } of flights) {
      const u = (t - start + 1 - i * 0.0065) % 1
      group.visible = u >= 0 && u < 0.436 && fade > 0
      if (!group.visible) continue
      const v = u / 0.436
      const wave = TAU * (v + 0.128 * i)
      const x = direction * (v - 0.5) * 2.53 + 0.028 * Math.sin(i * 17)
      const alt = y + 0.027 * Math.cos(wave * 0.925) + 0.043 * Math.sin(i * 4.21 + v) + 0.057 * v
      group.position.set(eye.x + 15 * x, eye.y + 15 * (alt + 0.052), eye.z - 15)
      group.rotation.set(
        -0.38 + 0.225 * Math.sin(wave * 0.72),
        -direction * 0.845 + 0.37 * Math.sin(wave * 0.83),
        0.18 * Math.sin(wave * 1.75),
        'YXZ',
      )
      group.scale.setScalar(15 * size * (0.82 + 0.22 * Math.cos(5 * i)) * (0.9 + 0.16 * Math.sin(wave)))
      const angle = TAU * (u * (138 + 3 * i) + 0.37 * i)
      const amp = T.MathUtils.smoothstep(0.5 + 0.5 * Math.sin(wave * 4 + i), 0.26, 0.94)
      for (const { base, tip } of wings) {
        base.rotation.z = 0.18 + Math.sin(angle) * 0.39 * amp
        tip.rotation.z = -0.19 + Math.sin(angle - 0.9) * 0.28 * amp
      }
      material.opacity =
        fade * 0.89 * T.MathUtils.smoothstep(v, 0, 0.09) * (1 - T.MathUtils.smoothstep(v, 0.92, 1))
    }
  }
}
