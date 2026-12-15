// Positions and painted sizes are specified in opening-frame heights.
// y grows upward. The vanishing point is slightly below the optical axis.
export function compose(place) {
  let rng = 3051
  const rnd = () => (rng = (rng * 48271) % 2147483647) / 2147483647
  const choose = (arr) => arr[Math.floor(rnd() * arr.length)]
  const between = (a, b) => a + (b - a) * rnd()
  const card = (layer, id, x, y, w, h, d, options = {}) =>
    place(layer, id, x, y, w, d, { height: h, ...options })
  const high = (...a) => card(1, ...a),
    distance = (...a) => card(2, ...a),
    massif = (...a) => card(3, ...a)
  const sea = (...a) => card(4, ...a),
    near = (...a) => card(5, ...a)

  // Frayed horizontal strokes over a glaze of deep blue.
  high('veil', 0, 0.308, 2.95, 0.724, 1460, { opacity: 0.16, mist: 0, cool: 0, gain: 0.74 })
  high('trails', -0.415, 0.466, 1.235, 0.224, 1320, {
    angle: -0.081,
    opacity: 0.208,
    shear: 0.03,
    flow: 0.004,
    gain: 0.85,
    wind: 0.024,
  })
  high('wakes', -0.378, 0.452, 0.68, 0.228, 1301, { angle: 0.25, opacity: 0.29, shear: 0.041, wind: 0.033 })
  high('plume', 0.748, 0.354, 1.592, 0.155, 1260, {
    angle: 0.184,
    opacity: 0.2,
    shear: 0.047,
    gain: 0.81,
    wind: 0.038,
  })
  high('tassel', 0.291, 0.187, 0.717, 0.065, 1121, { angle: 0.117, opacity: 0.21, shear: 0.037 })
  high('brume', 0.629, 0.311, 0.692, 0.147, 1112, { angle: 0.211, opacity: 0.24, shear: 0.038, wind: 0.032 })
  high('span', 0.043, 0.299, 1.078, 0.132, 1109, {
    opacity: 0.52,
    angle: 0.137,
    mist: 0,
    wind: 0.017,
    shear: 0.056,
    gain: 1.073,
  })
  high('span', 0.525, 0.175, 0.818, 0.079, 1107, {
    opacity: 0.31,
    angle: 0.12,
    mist: 0.04,
    wind: 0.03,
    shear: 0.032,
  })
  high('silk', -0.519, 0.207, 0.514, 0.076, 1104, { angle: 0.108, opacity: 0.35, shear: 0.043 })
  high('wakes', 0.369, 0.077, 1.12, 0.045, 1012, { angle: 0.056, opacity: 0.44, shear: 0.025 })
  high('silk', -0.026, 0.073, 1.65, 0.06, 1004, { angle: 0.044, opacity: 0.42 })

  // The distant shelf. Alternate the open and dense parts of the skyline.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 16; i++) {
      const x = -1.315 + i * 0.177 + between(-0.042, 0.042)
      const y = -0.04 - j * 0.013 + between(-0.012, 0.008) + Math.abs(x) * 0.013
      const w = between(0.11, 0.33)
      distance(
        choose(['opal', 'hollow', 'massif', 'silk', 'breeze']),
        x,
        y,
        w,
        w * between(0.17, 0.34),
        901 - j * 118 + rnd() * 37,
        {
          mist: 0.83 - j * 0.13,
          gain: 1.09,
          opacity: 0.9,
          cool: 0.6,
          fog: 0.7,
        },
      )
    }
  }
  distance('chalk', -0.12, -0.056, 0.671, 0.137, 641, { gain: 1.21, mist: 0.43, cool: 0.44, fog: 0.78 })
  distance('pile', 0.87, -0.027, 0.772, 0.224, 637, { gain: 1.11, mist: 0.41, cool: 0.69, fog: 0.67 })
  distance('line', -0.337, -0.039, 1.024, 0.112, 624, { opacity: 0.91, mist: 0.54 })
  distance('line', 0.546, -0.065, 0.986, 0.162, 613, { opacity: 0.97, mist: 0.28 })
  distance('threads', -0.053, 0.001, 0.373, 0.123, 588, { mist: 0.615, gain: 1.04 })
  distance('shadow', 0.159, -0.092, 0.515, 0.119, 570, { opacity: 0.66, mist: 0.52, cool: 0.76 })
  distance('plume', -0.344, 0.03, 0.822, 0.07, 552, { mist: 0.55, opacity: 0.61, angle: -0.018 })

  distance('shards', -0.009, 0.001, 0.351, 0.069, 551, { opacity: 0.68, gain: 1.1, angle: -0.046 })
  // High formations. Keep a window of light behind the city.
  massif('anvil', -0.177, 0.094, 0.81, 0.475, 536, { mist: 0.192, cool: 0.43, gain: 1.04, fog: 0.57 })
  massif('pile', 0.572, 0.031, 0.843, 0.381, 498, { mist: 0.263, cool: 0.38, gain: 1.094, fog: 0.21 })
  massif('aloft', 0.89, 0.015, 0.741, 0.639, 483, { mist: 0.305, gain: 1.091, cool: 0.48, fog: 0.49 })
  massif('larch', -0.757, -0.019, 0.869, 0.455, 442, { mist: 0.29, cool: 0.54, gain: 1.057 })
  massif('spray', -0.39, 0.147, 0.373, 0.119, 407, { opacity: 0.54, mist: 0.37 })
  massif('wakes', -0.19, 0.062, 0.603, 0.071, 391, { gain: 1.05, mist: 0.41, opacity: 0.88 })
  massif('threads', 0.404, 0.135, 0.449, 0.102, 384, { mist: 0.28, gain: 1.075, opacity: 0.93, angle: 0.191 })
  massif('plume', 0.548, 0.111, 0.67, 0.062, 382, { mist: 0.32, gain: 1.02, opacity: 0.62, angle: 0.085 })
  massif('prism', 0.365, -0.062, 0.337, 0.225, 362, { mist: 0.39, gain: 1.06, cool: 0.62 })
  massif('opal', 0.572, -0.111, 0.471, 0.203, 348, { mist: 0.215, cool: 0.59, fog: 0.41 })
  massif('rushing', -0.232, -0.08, 0.229, 0.173, 338, { mist: 0.41, cool: 0.69, fog: 0.34, gain: 1.075 })
  massif('opal', -0.125, -0.053, 0.23, 0.103, 327, { mist: 0.51, cool: 0.5, gain: 1.06 })
  massif('span', -0.141, 0.141, 0.33, 0.042, 324, { opacity: 0.68, mist: 0.16, angle: 0.083, wind: 0.021 })
  massif('ravel', -0.154, -0.03, 0.592, 0.123, 322, { mist: 0.35, gain: 1.11, opacity: 0.88 })
  for (let i = 0; i < 26; i++) {
    const x = between(-1.26, 1.26)
    massif(
      choose(['tassel', 'breeze', 'spray', 'silk', 'plume', 'massif']),
      x,
      -0.048 + between(-0.036, 0.027),
      between(0.121, 0.258),
      between(0.039, 0.104),
      318 - i * 2,
      {
        mist: 0.52,
        gain: 1.09,
        opacity: 0.73,
        wind: 0.005,
      },
    )
  }

  // The river of shadow. Planes below the sightline are progressively
  // thinner as they approach the vanishing point.
  sea('channel', -0.02, -0.514, 2.44, 0.766, 263, { mist: 0.045, gain: 0.71, cool: 0.72 })
  sea('rift', 0.052, -0.305, 1.562, 0.695, 261, { mist: 0.046, gain: 0.911, cool: 0.4 })
  sea('furrow', 0.153, -0.411, 1.604, 0.736, 260, {
    mist: 0.048,
    gain: 0.922,
    cool: 0.35,
    opacity: 0.987,
    angle: 0.163,
  })
  sea('headland', 1.023, -0.238, 1.38, 0.691, 259, { mist: 0.092, gain: 0.81, cool: 0.45 })
  sea('headland', -1.26, -0.246, 1.57, 0.674, 257, { mist: 0.1, gain: 0.9, cool: 0.61 })
  sea('strata', -0.235, -0.109, 1.134, 0.164, 245, { mist: 0.23, gain: 0.89, cool: 0.58, opacity: 0.61 })
  sea('strata', 0.82, -0.112, 1.047, 0.143, 243, { mist: 0.25, gain: 0.96, cool: 0.55, opacity: 0.64 })
  sea('mistral', 0.16, -0.237, 0.56, 0.113, 238, { angle: -0.046, mist: 0.23, cool: 0.62, opacity: 0.59 })
  sea('mistral', -0.247, -0.327, 0.557, 0.196, 233, {
    angle: 0.09,
    mist: 0.12,
    cool: 0.54,
    gain: 1.046,
    opacity: 0.67,
  })
  sea('wakes', 0.039, -0.119, 0.418, 0.021, 227, { mist: 0.31, gain: 1.12 })
  sea('breeze', -0.12, -0.094, 0.688, 0.027, 225, { opacity: 0.76, gain: 1.075 })
  sea('spray', 0.39, -0.174, 0.53, 0.114, 224, { mist: 0.21, gain: 1.12, opacity: 0.91 })
  for (let i = 0; i < 6; i++) {
    const d = i / 5
    for (let j = 0; j < 10; j++) {
      const x = between(-0.84, 0.84)
      const y = -0.084 - Math.pow(d, 1.64) * 0.387 + between(-0.013, 0.012)
      const w = between(0.038, 0.176) * (0.53 + d)
      const shade = Math.abs(x - 0.112 * Math.sin(7 * d)) < 0.151 + d * 0.117
      sea(
        choose(['spray', 'opal', 'mistral', 'breeze', 'wakelet', 'tassel']),
        x,
        y,
        w,
        w * between(0.098, 0.302),
        218 - i * 15 + rnd() * 5,
        {
          opacity: shade ? 0.075 : 0.627,
          mist: 0.32 * (1 - d),
          gain: shade ? 0.98 : 1.13,
          cool: 0.6,
          angle: -x * d * 0.316,
          wind: 0.003,
          fog: 0.13,
        },
      )
    }
  }
  // Small groups of detached vapor below the flight path. These sit at
  // roughly the same altitude, so their apparent sizes and speeds increase
  // together as they pass underneath the camera.
  const trails = [
    [-6.9, -6.3, 39, 0.15, 1],
    [4.4, -7.8, 45, 0.74, 0.85],
    [-1.2, -7.1, 32, 0.57, 0.74],
    [9.5, -7.2, 37, 0.37, 0.85],
    [2.6, -6.5, 69, 0.93, 0.83],
    [-8.3, -7.3, 68, 0.71, 1.42],
  ]
  for (const [x, y, z, s, size] of trails) {
    for (let i = 0; i < 7; i++) {
      const depth = z + between(-3.3, 7.6)
      const dx = x + between(-1.5, 1.8),
        dy = y + between(-0.47, 0.34)
      const w = (between(0.734, 2.79) / depth) * size
      sea(
        choose(['drift', 'mistral', 'spray', 'ravel', 'wavelet']),
        dx / depth,
        -0.052 + dy / depth,
        w,
        w * between(0.31, 0.56),
        depth,
        {
          pass: s,
          opacity: between(0.74, 0.98),
          mist: between(0.07, 0.225),
          gain: 1.27,
          cool: 0.45,
          angle: -dx * 0.044 + between(-0.18, 0.08),
          in: 0.205,
          out: 0.77,
        },
      )
    }
  }

  sea('wavelet', 0.234, -0.286, 0.441, 0.21, 104, {
    angle: -0.16,
    gain: 1.211,
    mist: 0.14,
    opacity: 0.812,
    pass: 0.335,
  })
  sea('wavelet', -0.039, -0.391, 0.264, 0.08, 94, {
    angle: 0.343,
    gain: 1.247,
    mist: 0.1,
    opacity: 0.675,
    pass: 0.791,
  })
  sea('shards', 0.041, -0.21, 0.152, 0.024, 123, { angle: -0.158, gain: 1.22, mist: 0.137, opacity: 0.392 })
  sea('lagoon', 0.503, -0.371, 0.652, 0.371, 126, { gain: 0.984, mist: 0.143, cool: 0.36 })
  sea('bastion', 0.104, 0.043, 0.349, 0.236, 133, { island: true, mist: 0.103, gain: 1.148 })
  sea('needle', 0.286, -0.027, 0.103, 0.063, 132, { island: true, mist: 0.636, gain: 1.11 })
  sea('meadow', -0.398, -0.067, 0.217, 0.115, 131, { island: true, mist: 0.294, gain: 1.112 })
  sea('wakelet', -0.379, -0.102, 0.282, 0.074, 127.5, { gain: 1.164, mist: 0.23, opacity: 0.858 })
  sea('tassel', 0.149, -0.027, 0.274, 0.069, 129, { opacity: 0.91, mist: 0.31, gain: 1.1, angle: 0.04 })
  sea('wakes', 0.114, 0.026, 0.398, 0.029, 135, { opacity: 0.76, mist: 0.31, gain: 1.16, angle: 0.062 })
  sea('brume', 0.05, -0.078, 0.488, 0.08, 127, { opacity: 0.74, mist: 0.4 })

  // Deep blue cliffs of cloud in the foreground. Each large shape gets
  // a separate patch of low shadow, scattered vapor and a shoulder of light.
  near('larch', -1.052, 0.049, 1.222, 1.287, 125, { mist: 0.055, cool: 0.51, gain: 1.014 })
  near('headland', -0.966, -0.178, 1.141, 0.783, 123, { mist: 0.073, cool: 0.61, gain: 0.87 })
  near('slate', -0.749, -0.072, 0.81, 0.58, 121, { mist: 0.094, cool: 0.36, gain: 1.164 })
  near('ember', -0.428, -0.224, 0.471, 0.268, 118, { opacity: 0.88, mist: 0.162, gain: 0.923 })
  near('shards', -0.588, -0.254, 0.484, 0.272, 116, {
    opacity: 0.682,
    mist: 0.115,
    gain: 0.992,
    angle: -0.067,
  })
  near('silk', -0.55, -0.143, 0.688, 0.112, 117, { opacity: 0.51, mist: 0.21 })
  near('lobe', 1.021, -0.116, 0.957, 0.847, 115, { mist: 0.087, gain: 1.062, cool: 0.41 })
  near('rushing', 0.958, -0.367, 0.922, 0.681, 113, { mist: 0.097, cool: 0.49, gain: 1.013 })
  near('opal', -0.632, -0.472, 0.936, 0.536, 107, { mist: 0.069, cool: 0.5, gain: 1.012 })
  near('hollow', 0.888, -0.434, 0.813, 0.573, 106, { mist: 0.044, cool: 0.6, gain: 0.939 })
  near('breeze', -0.719, -0.314, 0.725, 0.329, 105, { mist: 0.06, gain: 1.054, opacity: 0.78 })
  near('brush', 0.631, -0.622, 0.83, 0.576, 96, { mist: 0.11, cool: 0.62, gain: 1.03 })
  near('scarp', -0.614, -0.593, 0.849, 0.505, 91, { mist: 0.158, cool: 0.64, gain: 0.978 })

  // Foreground headlands are deliberately staggered. The nearest crest
  // rises above the left edge at the start and clears before the right pass.
  const flank = (id, x, y, w, h, z, pass, options = {}) =>
    near(id, x, y, w, h, z, { pass, in: 0.221, out: 0.791, mist: 0.048, cool: 0.47, ...options })
  flank('undertow', -0.601, -0.092, 0.921, 0.887, 31.9, 0.346, { gain: 1.092 })
  flank('wakes', -0.474, -0.158, 0.521, 0.122, 31.1, 0.346, { opacity: 0.73, angle: 0.07, gain: 1.11 })
  flank('breeze', -0.557, -0.189, 0.748, 0.238, 31.4, 0.346, { opacity: 0.89, gain: 1.04 })
  flank('opal', -0.478, -0.381, 0.51, 0.258, 34.1, 0.346, { gain: 0.96 })
  flank('prism', 0.598, -0.081, 0.847, 0.791, 30.3, 0.824, { gain: 1.073, cool: 0.41 })
  flank('wakelet', 0.389, -0.184, 0.398, 0.172, 31.9, 0.824, { opacity: 0.76, gain: 1.06 })
  flank('hollow', 0.681, -0.392, 0.74, 0.425, 33.1, 0.824, { opacity: 0.95, gain: 1.13 })
  flank('plume', 0.542, -0.244, 0.715, 0.127, 29.8, 0.824, { opacity: 0.52, gain: 1.13 })
  flank('roc', -0.402, -0.412, 0.74, 0.502, 33, 0.712, { gain: 1.068 })
  flank('lagoon', 0.473, -0.373, 0.74, 0.481, 33, 0.238, { gain: 1.019 })
  flank('spray', -0.251, -0.369, 0.318, 0.169, 32, 0.712, { opacity: 0.91 })
  flank('drift', 0.276, -0.325, 0.302, 0.123, 32.8, 0.238, { opacity: 0.82 })

  flank('wavelet', -0.31, -0.353, 0.298, 0.153, 32.1, 0.346, { angle: 0.069, opacity: 0.83, gain: 1.231 })
  flank('ravel', 0.236, -0.265, 0.347, 0.191, 32, 0.824, { opacity: 0.959, gain: 1.16 })
  flank('ember', 0.341, -0.259, 0.41, 0.338, 29.4, 0.824, { opacity: 0.93, gain: 1.13 })
  flank('brush', -0.397, -0.445, 0.67, 0.453, 37, 0.19, { gain: 1.147 })
  flank('opal', 0.478, -0.272, 0.696, 0.326, 37, 0.484, { opacity: 0.91, gain: 1.031 })
  flank('slate', -0.47, -0.231, 0.726, 0.515, 32.7, 0.609, { gain: 1.084, cool: 0.49 })
  flank('rushing', 0.585, -0.366, 0.85, 0.646, 31, 0.072, { gain: 1.097, cool: 0.42 })
  flank('drift', 0.322, -0.243, 0.307, 0.111, 30.5, 0.072, { gain: 1.191, mist: 0.093, angle: 0.231 })
  flank('ravel', -0.34, -0.224, 0.314, 0.107, 31.1, 0.609, { gain: 1.14, angle: -0.13 })
  // Travelling banks. Each group of fragments shares one station along
  // the track so the relative positions of its parts do not drift apart.
  for (let i = 0; i < 12; i++) {
    const pass = (i / 12 + 0.067) % 1,
      side = i % 2 ? 1 : -1
    const z = between(46, 76),
      x = between(0.472, 0.83) * side,
      y = between(-0.526, -0.283)
    const size = between(0.342, 0.655)
    near(
      choose(['rushing', 'opal', 'lagoon', 'roc', 'massif', 'lobe', 'larch']),
      x,
      y,
      size,
      size * between(0.477, 0.789),
      z,
      {
        pass,
        opacity: 0.954,
        gain: between(0.94, 1.021),
        cool: 0.52,
        mist: 0.069,
      },
    )
    near(
      choose(['silk', 'plume', 'drift', 'spray']),
      x + between(-0.148, 0.09),
      y + 0.1,
      size * 1.032,
      size * 0.216,
      z - 0.315,
      {
        pass,
        opacity: 0.61,
        mist: 0.14,
        cool: 0.49,
        angle: -side * 0.075,
      },
    )
  }
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * between(0.085, 0.827),
      y = -between(0.196, 0.469)
    const w = between(0.114, 0.333)
    near(
      choose(['silk', 'spray', 'plume', 'brume', 'wakes']),
      x,
      y,
      w,
      w * between(0.186, 0.387),
      between(41, 68),
      {
        pass: i / 22,
        opacity: between(0.33, 0.68),
        mist: 0.164,
        gain: 1.106,
        angle: -x * 0.32,
        wind: 0.009,
      },
    )
  }
}
