import * as T from 'three'

// The paint supplies UVs and a silhouette. Each island has a different
// height profile, ridge and overhang. Distances are in widths of the source.
const charts = {
  bastion: {
    width: 220,
    thickness: 0.185,
    rim: 0.414,
    crown: 0.303,
    bottom: 0.94,
    center: 0.508,
    span: 0.311,
    yaw: -0.46,
    pitch: 0.076,
    ridges: [
      [0.352, 0.047, 0.21, 0.153, 0.038],
      [0.465, 0.09, 0.27, 0.103, -0.04],
      [0.54, 0.062, 0.31, 0.13, -0.038],
      [0.396, 0.051, 0.51, 0.16, 0.036],
      [0.56, 0.031, 0.514, 0.224, 0.025],
      [0.7, 0.041, 0.42, 0.17, -0.032],
    ],
  },
  meadow: {
    width: 152,
    thickness: 0.231,
    rim: 0.539,
    crown: 0.354,
    bottom: 0.954,
    center: 0.495,
    span: 0.47,
    yaw: 0.44,
    pitch: -0.035,
    ridges: [
      [0.68, 0.109, 0.199, 0.158, -0.048],
      [0.343, 0.054, 0.34, 0.12, -0.017],
      [0.471, 0.11, 0.506, 0.238, 0.046],
      [0.258, 0.022, 0.621, 0.112, 0.028],
      [0.631, 0.024, 0.665, 0.109, 0.035],
    ],
  },
  needle: {
    width: 124,
    thickness: 0.125,
    rim: 0.37,
    crown: 0.29,
    bottom: 0.84,
    center: 0.48,
    span: 0.22,
    yaw: 0.418,
    pitch: 0.055,
    ridges: [
      [0.38, 0.059, 0.316, 0.218, 0.044],
      [0.556, 0.054, 0.26, 0.22, -0.054],
      [0.504, 0.057, 0.515, 0.154, 0.018],
    ],
  },
}
const saturate = (x) => Math.min(1, Math.max(0, x))
const smooth = T.MathUtils.smoothstep

// A distance field lets each spire, treetop and stone taper separately.
// We sample the existing WebP only during setup. The mesh is then static.
function profile(texture, w, id) {
  const h = Math.round((w * texture.image.height) / texture.image.width)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(texture.image, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const n = w * h,
    alpha = new Float32Array(n),
    dist = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = i % w,
      y = (i / w) | 0
    alpha[i] = x === 0 || x === w - 1 || y === 0 || y === h - 1 ? -1 : pixels[4 * i + 3] / 255 - 0.365
    // Replace the painted sails and long flag with animated geometry.
    if (id === 'meadow' && x / w > 0.296 && x / w < 0.36 && y / h < 0.351) alpha[i] = -1
    if (
      id === 'bastion' &&
      ((x / w > 0.49 && y / h < 0.195) ||
        (x / w > 0.589 && y / h < 0.223) ||
        (x / w > 0.654 && y / h < 0.263) ||
        (x / w > 0.707 && y / h < 0.397))
    )
      alpha[i] = -1
    if (alpha[i] > 0) dist[i] = w
  }
  for (const d of [1, -1]) {
    for (let j = w + 1; j < n - w - 1; j++) {
      const i = d === 1 ? j : n - 1 - j
      if (dist[i] === 0) continue
      dist[i] = Math.min(
        dist[i],
        dist[i - d] + 1,
        dist[i - d * w] + 1,
        dist[i - d * (w + 1)] + Math.SQRT2,
        dist[i - d * (w - 1)] + Math.SQRT2,
      )
    }
  }
  return { w, h, n, pixels, alpha, dist }
}

export function islandShape(id, texture, aspect) {
  const chart = charts[id]
  const { w, h, n, pixels, alpha, dist } = profile(texture, chart.width, id)
  const pos = [],
    uv = [],
    faces = [],
    midpoints = new Map()
  const front = new Int32Array(n),
    back = new Int32Array(n)
  const add = (u, v, length, lum, side) => {
    const x = (u - chart.center) / chart.span
    const y = (v - chart.rim) / (chart.bottom - chart.rim)
    const rise = smooth(v, chart.crown, chart.rim)
    const taper = 0.23 + 0.77 * Math.pow(saturate(1 - Math.max(0, y)), 0.67)
    const geo = chart.thickness * Math.sqrt(saturate(1.06 - x * x)) * taper
    const scale = 0.2 + 0.8 * rise
    let spine = 0.004 * Math.sin(u * 37 + v * 4) + 0.005 * Math.sin(u * 16 - v * 8) + 0.005 * (lum - 0.5)
    // Fold the plateau towards the rear and leave the near cliff proud.
    spine += chart.thickness * (0.54 * rise - 0.36 - 0.22 * Math.max(0, y))
    for (const [cx, rx, cy, ry, dz] of chart.ridges)
      spine += dz * Math.exp(-(((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2))
    const r = Math.min(0.058 * scale + 0.003, geo * 0.32 + 0.01)
    const round = Math.sqrt(saturate(length / r))
    const flutes =
      0.015 *
      scale *
      Math.max(0.12, smooth(v, chart.rim - 0.035, chart.rim + 0.09)) *
      (0.6 * Math.sin(u * 136 + v * 5) + 0.51 * Math.sin(67 * u - v * 13))
    const depth = round * Math.max(0.003, scale * geo * (0.78 + 0.22 * smooth(length, 0, 0.13)) + flutes)
    // Stone courses have a common footing. Keep the arches straight.
    const plateau = id === 'bastion' ? smooth(v, 0.347, 0.456) : id === 'meadow' ? smooth(v, 0.314, 0.433) : 1
    const architecture = id === 'bastion' ? -0.057 + 0.027 * (1 - smooth(u, 0.38, 0.404)) : -0.068
    const z = T.MathUtils.lerp(
      architecture + side * Math.min(0.016, length * 1.18),
      spine + side * depth,
      plateau,
    )
    pos.push(u - 0.5, (0.5 - v) * aspect, z)
    uv.push(u, 1 - v)
    return pos.length / 3 - 1
  }
  for (let i = 0; i < n; i++)
    if (alpha[i] > 0) {
      const u = ((i % w) + 0.5) / w,
        v = (((i / w) | 0) + 0.5) / h,
        l = pixels[4 * i + 1] / 255
      front[i] = add(u, v, (dist[i] - 0.53) / w, l, 1)
      back[i] = add(u, v, (dist[i] - 0.53) / w, l, -1)
    }
  // Clip both surfaces to the same contour. Sharing the rim vertices
  // closes the mesh along the shoreline, flags and holes in the arches.
  const clipEdge = (a, b) => {
    const key = Math.min(a, b) * n + Math.max(a, b)
    if (midpoints.has(key)) return midpoints.get(key)
    const t = alpha[a] / (alpha[a] - alpha[b])
    const u = (T.MathUtils.lerp(a % w, b % w, t) + 0.5) / w
    const v = (T.MathUtils.lerp((a / w) | 0, (b / w) | 0, t) + 0.5) / h
    const i = add(u, v, 0, pixels[4 * (alpha[a] > 0 ? a : b) + 1] / 255, 0)
    midpoints.set(key, i)
    return i
  }
  function facet(a, b, c) {
    if (alpha[a] <= 0 && alpha[b] <= 0 && alpha[c] <= 0) return
    if (alpha[a] > 0 && alpha[b] > 0 && alpha[c] > 0) {
      faces.push(front[a], front[b], front[c], back[c], back[b], back[a])
      return
    }
    const path = [a, b, c],
      f = [],
      r = []
    for (let j = 0; j < 3; j++) {
      const p = path[j],
        q = path[(j + 1) % 3]
      if (alpha[p] > 0) {
        f.push(front[p])
        r.push(back[p])
      }
      if (alpha[p] > 0 !== alpha[q] > 0) {
        const k = clipEdge(p, q)
        f.push(k)
        r.push(k)
      }
    }
    for (let i = 2; i < f.length; i++) faces.push(f[0], f[i - 1], f[i], r[i], r[i - 1], r[0])
  }
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x
      facet(i, i + w, i + 1)
      facet(i + 1, i + w, i + w + 1)
    }
  const parts = relief(id, pos, uv, faces, aspect)
  const shape = new T.BufferGeometry()
  shape.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
  shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  shape.computeBoundingSphere()
  return { shape, yaw: chart.yaw, pitch: chart.pitch }
}

// A foundation of tapered basalt columns, separate needles and actual
// buildings continues past the front elevation supplied by the painting.
function relief(id, pos, uv, faces, aspect) {
  const parts = Array(pos.length / 3).fill(0)
  let seed = { bastion: 85, meadow: 77, needle: 441 }[id]
  const rand = () => (seed = (48271 * seed) % 2147483647) / 2147483647
  const range = (a, b) => a + rand() * (b - a)
  const TAU = Math.PI * 2
  const ROCK = 1,
    LAWN = 2,
    WALL = 3,
    ROOF = 4,
    TREE = 5,
    WOOD = 6
  function put(x, y, z, part) {
    pos.push(x, y, z)
    parts.push(part)
    uv.push(0.5 + x, 0.5 + y / aspect)
    return parts.length - 1
  }
  // A loft is closed at both ends. Stone flutes vary in width and lean.
  function loft(part, x, z, rx, rz, rings, n = 7, jag = 0, twist = 0.164) {
    const profile = Array.from({ length: n }, () => range(-1, 1) * jag)
    let prev
    for (let k = 0; k < rings.length; k++) {
      const [y, r, sx = 0, sz = 0] = rings[k]
      const base = parts.length
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n + twist
        const w = (1 + profile[i] + jag * range(-0.25, 0.25)) * r
        put(
          x + sx + rx * w * Math.cos(a),
          y + rz * jag * r * range(-0.46, 0.46),
          z + sz + rz * w * Math.sin(a),
          part,
        )
      }
      if (k === 0 || k === rings.length - 1) {
        const p = put(x + sx, y, z + sz, part)
        for (let i = 0; i < n; i++) {
          const a = base + i,
            b = base + ((i + 1) % n)
          if (k === 0) faces.push(p, a, b)
          else faces.push(p, b, a)
        }
      }
      if (k > 0) {
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          faces.push(prev + i, base + i, prev + j, base + i, base + j, prev + j)
        }
      }
      prev = base
    }
  }
  const settings = {
    bastion: [0.003, 0.255, 0.135, 0.036, -0.215, 0.051],
    meadow: [-0.006, 0.373, 0.204, -0.024, -0.208, 0.004],
    needle: [-0.016, 0.154, 0.103, 0.036, -0.186, 0.058],
  }
  const [x0, rx, rz, rim, bottom, top] = settings[id]
  const origin = id === 'meadow' ? -0.044 : -0.018
  const plateau = (x, z) =>
    rim +
    (id === 'meadow' ? x * 0.067 + 0.023 * Math.sin(x * 7.3) - 0.033 * z : 0.014 * Math.cos(23 * x + 5 * z))
  loft(
    ROCK,
    x0,
    origin,
    rx,
    rz,
    [
      [bottom, 0.067, 0.025],
      [0.83 * bottom, 0.28],
      [bottom * 0.47, 0.643],
      [rim - 0.049, 0.94],
      [rim, 1],
      [top, 0.61],
    ],
    23,
    0.077,
  )
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30 + range(-0.089, 0.089)
    const near = Math.sin(a) > 0.18
    const u = range(0.66, 0.933)
    const x = x0 + rx * Math.cos(a) * u,
      z = origin + rz * Math.sin(a) * u * (near ? 0.811 : 1.17)
    const height = plateau(x, z)
    const r = rx * range(0.073, 0.177) * (near ? 0.79 : 1)
    const len = (rim - bottom) * range(0.29, 0.696) * (1 - 0.61 * Math.pow(Math.abs(Math.cos(a)), 3))
    const dx = range(-0.75, 0.8) * r,
      dz = range(-0.49, 0.5) * r
    loft(
      ROCK,
      x,
      z,
      r,
      r * range(0.67, 1.54),
      [
        [height - len, 0.044, dx, dz],
        [height - 0.75 * len, 0.46, 0.59 * dx, dz],
        [height - 0.26 * len, 1.12, dx * 0.11, 0],
        [height, 0.87],
        [height + 0.21 * r, 0.635],
      ],
      6,
      0.215,
      a,
    )
    if (i % 5 === 1) {
      const h = height - len * range(0.91, 1.25)
      loft(
        ROCK,
        x + dx + r * 0.4,
        z + dz,
        r * 0.221,
        r * 0.36,
        [
          [h - 0.71 * r, 0.05],
          [h - 0.14 * r, 0.88],
          [h, 0.77],
          [h + 0.11 * r, 0.22],
        ],
        5,
        0.3,
        a,
      )
    }
    if (id !== 'needle') {
      loft(
        LAWN,
        x,
        z,
        r * 1.21,
        r,
        [
          [height - 0.001, 0.95],
          [height + 0.34 * r, 1.04],
          [height + 0.52 * r, 0.41],
        ],
        7,
        0.156,
        a,
      )
    }
  }
  // Cast a vertical ray onto the initial island while placing the buildings.
  // This keeps a column on the painted relief, even on the reverse slope.
  const terrainEnd = faces.length
  function surface(x, z) {
    let floor = -1
    for (let i = 0; i < terrainEnd; i += 3) {
      const a = faces[i] * 3,
        b = faces[i + 1] * 3,
        c = faces[i + 2] * 3
      const ax = pos[a],
        bx = pos[b],
        cx = pos[c]
      if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx)) continue
      const az = pos[a + 2],
        bz = pos[b + 2],
        cz = pos[c + 2]
      const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
      if (Math.abs(area) < 1e-10) continue
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / area
      const v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const y = pos[a + 1] * (1 - u - v) + pos[b + 1] * u + pos[c + 1] * v
      if (y < 0.098) floor = Math.max(floor, y)
    }
    return floor
  }
  function tower(x, z, r, y, h, spire = 0, n = 8) {
    const peak = y + h
    loft(
      WALL,
      x,
      z,
      r,
      r,
      [
        [y, 1.19],
        [y + h * 0.78, 0.827],
        [peak - 0.071 * h, 1.074],
        [peak, 1],
      ],
      n,
    )
    if (spire > 0)
      loft(
        ROOF,
        x,
        z,
        r * 1.24,
        r * 1.24,
        [
          [peak - 0.003, 1],
          [peak + 0.27 * spire, 0.56],
          [peak + spire, 0.022],
        ],
        n,
      )
  }
  function tree(x, z, h) {
    const floor = surface(x, z)
    if (floor < -0.025) return
    const y = floor - 0.006
    loft(
      WOOD,
      x,
      z,
      h * 0.071,
      h * 0.083,
      [
        [y, 1.3],
        [y + 0.75 * h, 0.61],
      ],
      5,
      0.12,
    )
    for (let i = -1; i <= 1; i++) {
      const t = y + h * (1 - 0.166 * Math.abs(i)),
        r = range(0.21, 0.32) * h
      loft(
        TREE,
        x + i * 0.203 * h,
        z + range(-0.09, 0.073) * h,
        r,
        r * 0.96,
        [
          [t - 0.32 * h, 0.31],
          [t - 0.205 * h, 0.97],
          [t - 0.095 * h, 0.733],
          [t, 0.18],
        ],
        7,
        0.32,
      )
    }
  }
  // Join quadrilateral sections into closed arches, windmill sails and
  // pennants. Each section is wound counterclockwise along the span.
  function ribbon(part, sections) {
    const start = parts.length
    for (let i = 0; i < sections.length; i++) {
      const k = parts.length
      for (const p of sections[i]) put(...p, part)
      if (i)
        for (let j = 0; j < 4; j++) {
          const a = k + j,
            b = k + ((j + 1) % 4)
          faces.push(a - 4, b - 4, b, a - 4, b, a)
        }
    }
    const end = parts.length - 4
    faces.push(
      start,
      start + 2,
      start + 1,
      start,
      start + 3,
      start + 2,
      end,
      end + 1,
      end + 2,
      end,
      end + 2,
      end + 3,
    )
  }
  function arcade(x, z, height, span, count, step) {
    const post = 0.0037
    for (let i = 0; i <= count; i++) {
      const h = height + step * i
      const radius = span * 0.5 - post
      const at = z + i * span
      const foot = Math.min(h - radius - 0.002, Math.max(-0.054, surface(x, at) - 0.009))
      loft(
        WALL,
        x,
        at,
        post * 1.44,
        post * 1.39,
        [
          [foot, 1.56],
          [h - radius, 1],
          [h + 0.001, 0.9],
        ],
        4,
        0.014,
        Math.PI / 4,
      )
      if (!i) continue
      const sections = []
      for (let j = 0; j <= 9; j++) {
        const t = j / 9,
          dist = at - span + t * span
        const a = h - step * (1 - t)
        const y = a - radius - 0.006 + radius * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))
        sections.push([
          [x - 0.005, y, dist],
          [x + 0.005, y, dist],
          [x + 0.005, a, dist],
          [x - 0.005, a, dist],
        ])
      }
      ribbon(WALL, sections)
    }
  }
  function sail(angle) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    function node(l, t, z) {
      return [-0.166 + l * cos - t * sin, 0.115 + l * sin + t * cos, -0.015 + z]
    }
    ribbon(
      8,
      [
        [0.003, 0.0011],
        [0.019, 0.0022],
        [0.048, 0.0041],
      ].map(([l, w]) => [node(l, -w, -0.0006), node(l, w, -0.0006), node(l, w, 0.0006), node(l, -w, 0.0006)]),
    )
  }
  function pennant(y, len, w) {
    const sections = []
    for (let i = 0; i <= 21; i++) {
      const t = i / 21
      const x = 0.06 + len * t,
        h = y - 0.034 * t + 0.006 * Math.sin(8 * t)
      const b = h - w * (1 - t * t * 0.977)
      const z = -0.055 + 0.046 * t + 0.008 * Math.sin(13 * t)
      sections.push([
        [x, b, z - 0.00048],
        [x, h, z - 0.00048],
        [x, h, z + 0.00048],
        [x, b, z + 0.00048],
      ])
    }
    ribbon(9, sections)
  }
  // Outlying crags break up the silhouette from the ends of the island.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4
      const z = origin + u * rz * 0.87
      const x = x0 + side * rx * range(0.86, 1.055) * Math.sqrt(1 - 0.584 * u * u)
      const r = rx * range(0.072, 0.149)
      const y = plateau(x, z) - 0.015
      const length = range(0.24, 0.62) * (rim - bottom)
      loft(
        ROCK,
        x,
        z,
        r,
        rz * range(0.157, 0.279),
        [
          [y - length, 0.03, -side * r * 0.66],
          [y - length * 0.646, 0.66, -side * r * 0.37],
          [y - length * 0.32, 1],
          [y, 1.01],
          [y + 0.017, 0.54],
        ],
        7,
        0.21,
      )
    }
  }
  if (id === 'bastion') {
    loft(
      WOOD,
      0.06,
      -0.055,
      0.00115,
      0.00115,
      [
        [0.032, 1],
        [0.274, 0.76],
      ],
      6,
    )
    pennant(0.259, 0.193, 0.016)
    pennant(0.233, 0.131, 0.0091)
    arcade(0.071, -0.121, 0.121, 0.0262, 5, -0.0043)
    tower(-0.15, -0.047, 0.012, 0.056, 0.164, 0.041, 10)
    tower(-0.129, -0.058, 0.009, 0.072, 0.106, 0.031)
    tower(-0.178, -0.025, 0.009, 0.071, 0.081, 0.026)
    for (let i = 0; i < 28; i++) {
      const x = range(-0.213, -0.094),
        z = range(-0.099, -0.016)
      const xz = Math.hypot(x + 0.15, z + 0.035)
      tower(x, z, range(0.005, 0.012), 0.037, 0.093 - 0.43 * xz, range(0.009, 0.025), i % 3 ? 4 : 6)
    }
    for (let i = 0; i < 11; i++) tree(range(0.035, 0.21), range(-0.112, -0.025), range(0.029, 0.052))
    // The arcade wraps round the hill. Stagger the spires in depth.
    arcade(-0.083, -0.034, 0.139, 0.026, 6, -0.006)
    tower(-0.083, 0.122, 0.011, 0.019, 0.09, 0.018, 7)
    for (const [x, z, r, peak, spire] of [
      [-0.142, -0.034, 0.023, 0.216, 0.049],
      [-0.138, 0.008, 0.015, 0.163, 0.04],
      [-0.164, 0.044, 0.013, 0.119, 0.032],
      [-0.125, 0.063, 0.011, 0.107, 0.029],
      [-0.083, -0.09, 0.012, 0.113, 0.025],
      [-0.104, -0.117, 0.008, 0.089, 0.018],
    ]) {
      const base = surface(x, z) - 0.008
      if (base > -0.053 && base < peak) tower(x, z, r, base, peak - base, spire, 10)
    }
    for (let i = 0; i < 17; i++) {
      const a = range(-0.55, 2.73),
        r = range(0.049, 0.086)
      const x = -0.149 + r * Math.cos(a),
        z = 0.007 + r * Math.sin(a)
      const y = surface(x, z)
      if (y > 0.006) tower(x, z, range(0.004, 0.008), y - 0.006, range(0.018, 0.038), range(0.008, 0.016), 4)
    }
    for (let i = 0; i < 21; i++) {
      const x = range(0.004, 0.188),
        z = range(0.003, 0.148)
      if (x > 0.085 || z > 0.081) tree(x, z, range(0.019, 0.052))
    }
  }
  if (id === 'meadow') {
    tower(-0.166, -0.043, 0.021, -0.003, 0.116, 0.022)
    loft(
      WOOD,
      -0.166,
      -0.024,
      0.0038,
      0.012,
      [
        [0.111, 0.86],
        [0.115, 1],
        [0.119, 0.85],
      ],
      8,
    )
    for (let i = 0; i < 4; i++) sail(i * Math.PI * 0.5)
    arcade(0.143, -0.097, 0.16, 0.031, 5, -0.0125)
    for (let i = 0; i < 12; i++) {
      const x = range(-0.318, 0.313)
      tree(x, range(-0.178, -0.072), range(0.023, 0.058))
    }
    for (let i = 0; i < 4; i++) tower(0.12 + i * 0.037, -0.078, 0.005, 0.039, 0.144 + i * 0.008)
    for (let i = 0; i < 5; i++) tower(0.219, -0.077 + i * 0.016, 0.009, 0.024, range(0.055, 0.078))
    for (const [x, z, h] of [
      [0.201, 0.067, 0.058],
      [0.072, 0.046, 0.042],
      [-0.074, 0.051, 0.052],
      [-0.236, -0.027, 0.034],
      [-0.214, -0.101, 0.048],
    ]) {
      tree(x, z, h)
      for (let j = 0; j < 4; j++)
        tree(x + range(-0.033, 0.027), z + range(-0.037, 0.043), h * range(0.4, 0.86))
    }
  }
  if (id === 'needle') {
    for (const [x, z, h, r] of [
      [-0.105, -0.01, 0.221, 0.034],
      [0.061, -0.046, 0.214, 0.022],
      [0.091, -0.012, 0.156, 0.024],
      [0.101, -0.053, 0.122, 0.021],
    ]) {
      loft(
        ROCK,
        x,
        z,
        r,
        r * 0.83,
        [
          [0.014, 0.85],
          [0.094, 0.91],
          [h * 0.905, 0.38, 0.004],
          [h, 0.09, 0.006],
        ],
        7,
        0.184,
      )
    }
    for (let i = 0; i < 8; i++) tree(range(-0.077, 0.034), range(-0.082, 0.09), range(0.035, 0.067))
  }
  return parts
}
