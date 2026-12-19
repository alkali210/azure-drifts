export const TRACK = 96
// Backdrop coordinates and painted sizes are in viewport heights.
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
  const sea = (...a) => card(4, ...a)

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

  // The aerial perspective of the skyline is painted at infinity. The valley
  // below it remains in view through gaps in the banks.
  sea('channel', -0.02, -0.514, 2.44, 0.766, 263, { mist: 0.045, gain: 0.71, cool: 0.72 })
  sea('rift', 0.052, -0.305, 1.562, 0.695, 261, { mist: 0.046, gain: 0.911, cool: 0.4 })
  sea('furrow', 0, 0, 1, 1, 260, { ground: true, mist: 0.048, gain: 0.942, cool: 0.36 })
  sea('headland', 1.023, -0.238, 1.38, 0.691, 259, { mist: 0.092, gain: 0.81, cool: 0.45 })
  sea('headland', -1.26, -0.246, 1.57, 0.674, 257, { mist: 0.1, gain: 0.9, cool: 0.61 })
  sea('strata', -0.235, -0.109, 1.134, 0.164, 245, { mist: 0.23, gain: 0.89, cool: 0.58, opacity: 0.61 })
  sea('strata', 0.82, -0.112, 1.047, 0.143, 243, { mist: 0.25, gain: 0.96, cool: 0.55, opacity: 0.64 })
  sea('mistral', -0.247, -0.327, 0.557, 0.196, 233, {
    angle: 0.09,
    mist: 0.12,
    cool: 0.54,
    gain: 1.046,
    opacity: 0.67,
  })
  sea('wakes', 0.039, -0.119, 0.418, 0.021, 227, { mist: 0.31, gain: 1.12 })
  sea('breeze', -0.12, -0.094, 0.688, 0.027, 225, { opacity: 0.76, gain: 1.075 })

  // From here all dimensions are in world units. A marker is a permanent
  // position along the course, measured in the direction of flight.
  const world = (layer, id, marker, x, y, w, h, props = {}) => {
    place(layer, id, x, y, w, marker, { height: h, alongTrack: true, ...props })
  }
  let formation = 0
  const bank = (id, s, x, y, w, h, props) => world(5, id, s, x, y, w, h, { formation, ...props })
  const lower = (...args) => world(4, ...args)

  // Two rocky outcrops hang below the high citadel. They move apart
  // in projection as we fly through the gap.
  const landmark = (id, s, x, y, w, h, props) => lower(id, s, x, y, w, h, { landmark: true, ...props })
  landmark('bastion', 76, 18.74, 6.24, 18.46, 12.15, { island: true, mist: 0.087, gain: 1.121 })
  landmark('tassel', 74.35, 19.8, 2.75, 13.56, 2.51, {
    opacity: 0.842,
    mist: 0.196,
    gain: 1.136,
    angle: 0.058,
  })
  landmark('wakes', 77, 19.1, 4.47, 19.3, 2.63, { gain: 1.138, angle: 0.063 })
  landmark('meadow', 56, -17.5, -1.24, 10.75, 6.39, { island: true, gain: 1.092, mist: 0.15 })
  landmark('needle', 22, -16.4, 3.71, 8.25, 5.43, { island: true, gain: 1.04, mist: 0.19 })
  landmark('wakelet', 53, -17.2, -3.32, 14.9, 2.6, { gain: 1.14, opacity: 0.82 })
  landmark('plume', 20.4, -16.1, 2.31, 8.13, 1.71, { gain: 1.11, opacity: 0.63 })
  landmark('silk', 51, -16, -3.5, 9.3, 1.5, { gain: 1.064, opacity: 0.69 })

  // Several independent lines of vapor, receding towards the horizon.
  // Keep them near the deck, at slightly different heights and inclinations.
  for (let i = 0; i < 36; i++) {
    const s = ((i + 0.47) * TRACK) / 36
    const lane = i % 4
    const drift = Math.sin((2 * Math.PI * s) / TRACK + 0.5)
    const x = [-13, -4.2, 6.1, 15.5][lane] + drift * 4 + between(-2.4, 2.4)
    const y = between(-15.5, -10.5)
    const w = between(3, 10.7)
    lower(
      choose(['drift', 'mistral', 'wavelet', 'spray', 'tassel', 'ravel']),
      s,
      x,
      y,
      w,
      w * between(0.24, 0.49),
      { tilt: between(0.29, 0.92), gain: between(1.04, 1.23), cool: 0.54 },
    )
    for (let m = 0; m < 2; m++) {
      const rw = between(1.8, 4.1)
      lower(
        choose(['spray', 'ravel', 'silk', 'drift']),
        s + between(-2.1, 3.1),
        x + between(-2, 2),
        y + between(-0.73, 0.74),
        rw,
        rw * between(0.31, 0.51),
        { tilt: between(0.51, 1.08), gain: between(1.14, 1.3), mist: 0.1 },
      )
    }
  }

  // Raise whole banks on both sides of the lane. The bases, peaks and
  // ragged edges sit at different depths and occlude each other.
  const ridges = [
    [42, -29, 1, 39, 36, 'undertow', 'slate', 'wakes', 1.092],
    [87, -34, -4, 38, 31, 'lobe', 'headland', 'breeze', 1.068],
    [19, 31, -5.6, 42, 32, 'lagoon', 'rushing', 'shards', 1.083],
    [66, 36, -5.3, 37, 31, 'prism', 'hollow', 'ravel', 1.063],
  ]
  for (const [s, x, y, w, h, id, base, rag, gain] of ridges) {
    formation = s
    const side = Math.sign(x)
    // Shorter relief on the inside bends keeps the crown behind its
    // side sheets when seen from the far side of the valley.
    const scale = s === 42 ? 0.852 : 1
    bank(id, s, x, y, w * scale, h * scale, {
      gain,
      cool: 0.47,
      mist: 0.047,
      thickness: w * (s === 66 ? 0.41 : s === 42 ? 0.59 : 1),
      yaw: s === 66 ? -0.817 : undefined,
    })
    bank(base, s - 3.5, x - side * 2, y - h * 0.264, w * 0.81, h * 0.628, {
      gain: 1.053,
      cool: 0.48,
      mist: 0.06,
    })
    bank(rag, s - 5.55, x - side * 6, y - h * 0.127, w * 0.89, h * 0.146, {
      gain: 1.117,
      angle: -side * 0.087,
      opacity: 0.86,
    })
    bank('wakelet', s - 6.8, x - side * 5, y - h * 0.272, w * 0.638, h * 0.147, {
      gain: 1.094,
      opacity: 0.74,
    })
    bank('spray', s + 3.2, x - side * 6, y + h * 0.153, w * 0.514, h * 0.186, { opacity: 0.8, gain: 1.11 })
  }
  formation = 0
  // Secondary forms sit between the towers and the cloud floor.
  const outcrops = [
    [21, -23, -11, 32, 17, 'brush', 1.09],
    [67, -26, -13, 33, 18, 'roc', 1.05],
    [40, 20, -11, 22, 16, 'ember', 1.06],
    [85, 24, -8, 29, 18, 'rushing', 1.014],
    [61, -51, 2, 43, 35, 'prism', 1.035],
    [7, 51, 4, 53, 41, 'aloft', 1.032],
    [50, 38, -8, 35, 24, 'lagoon', 1.038],
    [9, -34, 4, 39, 30, 'larch', 1.024],
  ]
  for (const [s, x, y, w, h, id, gain] of outcrops) {
    bank(id, s, x, y, w, h, {
      gain,
      mist: 0.052,
      cool: 0.51,
      ...(['larch', 'prism', 'aloft', 'lagoon'].includes(id)
        ? {
            yaw: -Math.sign(x) * (id === 'aloft' ? 0.891 : 1.27),
            bend: 0.113,
            formation: s,
            thickness: w * (id === 'aloft' ? 0.581 : 0.859),
          }
        : {}),
    })
    bank(
      choose(['wakes', 'breeze', 'brume', 'ravel']),
      s - 2,
      x - Math.sign(x) * 3,
      y - h * 0.115,
      w * 0.816,
      h * 0.217,
      { gain: 1.13, opacity: 0.75 },
    )
  }
  // Low banks slide beneath the camera at the foot of the towers.
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1
    const s = (TRACK * i) / 16 + between(-1.1, 1.1)
    const x = side * between(12.9, 26.1),
      y = between(-15.2, -11.35)
    const w = between(12.36, 21)
    bank(
      choose(['breeze', 'lobe', 'opal', 'brush', 'hollow', 'slate', 'roc', 'lagoon']),
      s,
      x,
      y,
      w,
      w * between(0.45, 0.7),
      { gain: between(1.001, 1.131), cool: 0.55, mist: 0.058 },
    )
    bank(choose(['wakes', 'silk', 'plume', 'ravel']), s - 1.3, x - side * 3, y + 3.4, w * 0.823, w * 0.187, {
      gain: 1.126,
      cool: 0.3,
      mist: 0.096,
      opacity: 0.7,
    })
  }
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1
    const s = (TRACK * (i + 0.5)) / 22 + between(-1.9, 1.9)
    const x = side * between(8, 19),
      y = between(-8.5, -5.6)
    const w = between(4.37, 8.8)
    bank(
      choose(['brume', 'spray', 'silk', 'wavelet', 'ravel', 'tassel']),
      s,
      x,
      y,
      w,
      w * between(0.14, 0.4),
      { gain: 1.13, mist: 0.096, opacity: 0.81, wind: 0.031, angle: -side * 0.12 },
    )
  }
  bank('ember', 7.2, -23.23, -0.96, 16.73, 11.47, { gain: 1.068, mist: 0.104, cool: 0.6 })
  bank('spray', 6, -26.56, 1.35, 14.8, 5.41, { gain: 1.063, mist: 0.083, opacity: 0.79 })
  // Thin cirrus crosses the upper edge of the frame.
  // A thin cloud can go over the traveller while the heavier bodies pass below.
  bank('span', 51, 3.7, 13.3, 48, 5.45, {
    tilt: -1.35,
    bend: 0.032,
    opacity: 0.19,
    angle: 0.105,
    wind: 0.26,
    mist: 0.04,
    gain: 1.16,
  })
  bank('brume', 52, -9.14, 13.1, 27.8, 7.36, {
    tilt: -1.38,
    bend: 0.067,
    opacity: 0.19,
    angle: 0.07,
    wind: 0.35,
    gain: 1.03,
  })
  bank('plume', 0.2, 9, 15.6, 45.2, 6.96, {
    tilt: -1.26,
    bend: 0.047,
    opacity: 0.177,
    angle: 0.105,
    wind: 0.25,
    gain: 1.13,
  })
  bank('wakes', 3.1, 7.8, 15.4, 24.75, 4.36, {
    tilt: -1.35,
    bend: 0.039,
    opacity: 0.204,
    angle: 0.111,
    wind: 0.24,
    gain: 1.115,
  })
  bank('ember', 56.1, 7.13, -9.38, 15.59, 9.44, { mist: 0.064, gain: 1.11, cool: 0.52 })
  bank('ravel', 57, 3.76, -7.33, 9.27, 4.56, { mist: 0.108, gain: 1.13 })
  bank('breeze', 54.5, 6.6, -9.4, 14.14, 4.83, { mist: 0.084, gain: 1.058, angle: 0.084, tilt: 0.37 })
  bank('drift', 51.8, 0.91, -7.8, 6.6, 2.9, { mist: 0.103, gain: 1.119, angle: 0.061, tilt: 0.19 })
  bank('opal', 1.3, -10.6, -8.33, 18.9, 9.5, { mist: 0.05, gain: 1.071, cool: 0.37 })
  bank('brush', 0.3, -13.13, -10.91, 19.8, 14.6, { mist: 0.082, gain: 1.127, cool: 0.52 })
  bank('spray', 95.6, -6.8, -8.31, 7.24, 4.58, { mist: 0.115, gain: 1.109 })
  bank('wakes', 94.2, -7.8, -8.2, 16.22, 4.67, { mist: 0.081, gain: 1.14, angle: -0.106, tilt: 0.47 })

  // Return the sides of each bank around a smaller, closed volume.
  // Angles are fixed in the world, including the nearly edge-on flanks.
  function cluster([s, x, y, w, h], index) {
    formation = s
    const side = Math.sign(x)
    const main = index < 4
    const body = choose(['slate', 'prism', 'hollow', 'opal', 'undertow'])
    const yaw = -side * between(0.44, 0.73)
    bank(body, s + w * 0.013, x + side * w * 0.01, y - h * 0.115, w * 0.59, h * 0.52, {
      core: true,
      thickness: w * 0.54,
      yaw,
      tilt: 0.04,
      gain: 0.922,
      cool: 0.67,
      mist: 0.088,
    })
    const count = main ? 5 : 3
    for (let n = 0; n < count; n++) {
      const a = (n / (count - 1) - 0.5) * 2.73 + between(-0.19, 0.19)
      const radius = w * between(0.184, 0.264)
      const yLift = between(-0.25, 0.12)
      const width = w * between(0.48, 0.686)
      const face = choose([
        'massif',
        'aloft',
        'lagoon',
        'brush',
        'slate',
        'lobe',
        'rushing',
        'prism',
        'roc',
        'hollow',
      ])
      const insideBend = s === 42 && n === count - 1
      bank(
        index === 2 && n === 3 ? 'opal' : face,
        s - Math.cos(a) * radius,
        x - side * Math.sin(a) * radius,
        y + h * yLift,
        width,
        h * between(0.364, 0.572),
        {
          yaw: -side * (a + between(-0.185, 0.19) + (insideBend ? 0.203 : 0)),
          thickness: width * (insideBend ? 0.51 : 1),
          tilt: between(-0.36, 0.44),
          angle: between(-0.23, 0.2),
          bend: between(0.16, 0.316),
          mist: 0.085,
          cool: 0.52,
          gain: between(0.97, 1.09),
        },
      )
    }
    if (main) {
      const reverse = index % 2 ? 'leeward' : 'sunward'
      // Back of the crown, one lateral return and a lower, sloping skirt.
      bank(reverse, s + 0.16 * w, x + side * 0.021 * w, y + h * 0.032, 0.695 * w, 0.695 * h, {
        yaw: Math.PI - side * 0.47,
        tilt: -0.135,
        bend: 0.218,
        mist: 0.105,
        gain: 1.043,
      })
      bank(
        index === 0 ? 'rainlight' : index === 2 ? 'sunward' : index === 3 ? 'leeward' : 'massif',
        s + w * 0.075,
        x - side * w * 0.144,
        y + h * 0.028,
        0.642 * w,
        0.51 * h,
        {
          yaw: -side * 1.845,
          tilt: 0.211,
          bend: 0.213,
          cool: 0.58,
          gain: 1.056,
        },
      )
      bank(
        index % 2 ? 'breeze' : 'brush',
        s + w * 0.032,
        x - side * 0.07 * w,
        y - 0.242 * h,
        0.74 * w,
        0.362 * h,
        {
          tilt: 0.56,
          yaw,
          angle: side * 0.081,
          opacity: 0.888,
          gain: 1.076,
        },
      )
    }
    // A reclining cap crosses the standing sides and a thinner torn edge.
    bank(
      choose(['breeze', 'brume', 'wavelet', 'spray']),
      s - 0.07 * w,
      x - side * 0.11 * w,
      y + 0.135 * h,
      0.89 * w,
      0.389 * h,
      {
        yaw,
        tilt: between(0.87, 1.28),
        gain: 1.109,
        opacity: 0.74,
        flow: 0.006,
      },
    )
    bank(
      choose(['wakes', 'ravel', 'mistral', 'drift']),
      s - 0.167 * w,
      x - side * 0.188 * w,
      y - 0.192 * h,
      0.758 * w,
      0.183 * h,
      {
        yaw: yaw * 1.643,
        tilt: 0.38,
        opacity: 0.86,
        flow: 0.0056,
        gain: 1.111,
      },
    )
  }
  ;[...ridges, ...outcrops].forEach(cluster)
  formation = 0
  bank('slate', 85.57, -13.64, -8.8, 20.2, 13.5, { angle: -0.125, gain: 1.142 })
  bank('ravel', 83.22, -12.5, -6.58, 13.2, 3.32, { gain: 1.105, opacity: 0.73 })

  bank('rainlight', 42.71, -23.65, 0.03, 24.75, 20.89, {
    yaw: 0.665,
    tilt: 0.08,
    angle: 0.054,
    cool: 0.499,
    gain: 1.105,
    formation: 42,
  })
  bank('leeward', 81.57, -24.24, -3.48, 25.97, 18.58, {
    yaw: 0.781,
    tilt: 0.281,
    angle: 0.04,
    cool: 0.628,
    gain: 1.139,
    formation: 87,
  })
  bank('sunward', 84.88, 22.2, -6.98, 25.48, 17.11, { yaw: -0.605, tilt: 0.127, angle: 0.073, gain: 1.01 })
  lower('swell', 70.24, 1.15, -13.64, 28.65, 16.32, {
    yaw: -0.066,
    tilt: 0.813,
    bend: 0.102,
    gain: 1.093,
    cool: 0.47,
    opacity: 0.883,
  })
  lower('swell', 26.71, -10.6, -11.54, 22.06, 12.6, {
    yaw: 0.549,
    tilt: 0.729,
    angle: 0.023,
    bend: 0.096,
    gain: 1.124,
    cool: 0.538,
  })
  // Two shallow crossings of wispy cloud below the eye.
  for (const [s, x, side] of [
    [35, 6, 1],
    [78, -6, -1],
  ]) {
    for (let i = 0; i < 5; i++) {
      bank(
        choose(['tassel', 'spray', 'brume', 'silk', 'wavelet']),
        s + i * 1.27,
        x + side * between(-2.8, 3.4),
        between(-4.43, -2.06),
        between(7.3, 14.2),
        between(2.33, 4.69),
        {
          angle: -side * between(0.06, 0.3),
          tilt: between(0.34, 1.01),
          yaw: -side * between(0.4, 1.36),
          flow: 0.0086,
          wind: 0.27,
          gain: 1.15,
          mist: 0.185,
          opacity: between(0.31, 0.68),
        },
      )
    }
  }
  // Sloping, broken groups of sunlit cloud just above the sea. Following
  // the gap between them makes the deck speed legible near the lower edge.
  for (const [s, x, y, w, a, id] of [
    [5.9, 2.15, -15.7, 15.4, -0.43, 'leefoam'],
    [18.3, -3.58, -14.5, 11.52, 0.231, 'floe'],
    [34.45, -4.3, -15.82, 17.28, 0.34, 'leefoam'],
    [46.5, 3.68, -14.86, 8.53, -0.71, 'floe'],
    [59.92, -6.3, -12.65, 9.77, 0.374, 'floe'],
    [73.6, 6.41, -12.84, 13.52, -0.58, 'leefoam'],
    [86.2, 2.9, -14.53, 10.9, -0.68, 'floe'],
  ]) {
    lower(id, s, x, y, w, w * 0.76, {
      tilt: between(0.92, 1.24),
      yaw: a,
      angle: between(-0.12, 0.1),
      bend: 0.104,
      gain: 1.054,
      mist: 0.064,
      cool: 0.38,
      opacity: 0.916,
    })
    lower('wavelet', s - 1.2, x - Math.sign(x) * 2.7, y + 0.91, w * 0.68, w * 0.22, {
      tilt: 0.627,
      yaw: 0.85 * a,
      angle: 0.131,
      flow: 0.007,
      gain: 1.129,
      opacity: 0.833,
    })
  }
  bank('talus', 34.2, -23.47, -0.72, 18.47, 13.85, {
    yaw: 0.789,
    thickness: 12.7,
    tilt: 0.052,
    angle: -0.113,
    bend: 0.172,
    mist: 0.099,
    gain: 1.189,
    formation: 42,
  })
  bank('talus', 82.1, -29.77, -4.61, 23.37, 19.61, {
    yaw: 0.529,
    tilt: -0.113,
    angle: 0.12,
    mist: 0.13,
    gain: 1.084,
    formation: 87,
  })
  bank('frost', 46.83, 16.92, -3.91, 13.79, 6.7, {
    tilt: 0.291,
    yaw: -0.554,
    angle: 0.032,
    mist: 0.099,
    gain: 1.154,
    opacity: 0.846,
  })
  bank('frost', 12.6, -18.43, 5.44, 14.51, 6.8, {
    tilt: -0.288,
    yaw: 1.021,
    angle: -0.135,
    mist: 0.143,
    gain: 1.181,
    opacity: 0.65,
  })
  bank('frost', 71.19, 22.62, -1.05, 22.15, 11.76, {
    tilt: 0.235,
    yaw: -1.123,
    angle: 0.128,
    mist: 0.099,
    gain: 1.06,
    opacity: 0.742,
    formation: 66,
  })
  // The shaded rear of the largest masses wraps under the core. At a
  // tangent the next lobe takes over the silhouette of the previous one.
  for (const [s, x, y, w, h] of ridges) {
    formation = s
    const side = Math.sign(x)
    bank(
      s === 42 ? 'talus' : 'slate',
      s + w * 0.083,
      x - side * 0.159 * w,
      y - 0.212 * h,
      0.567 * w,
      0.418 * h,
      {
        yaw: -side * 1.968,
        tilt: -0.113,
        bend: 0.154,
        cool: 0.61,
        mist: 0.104,
        gain: 1.096,
      },
    )
    bank('brush', s + w * 0.148, x + side * 0.087 * w, y - 0.255 * h, 0.628 * w, 0.417 * h, {
      yaw: -side * 3.818,
      tilt: 0.057,
      angle: -side * 0.092,
      bend: 0.226,
      cool: 0.52,
      mist: 0.12,
      gain: 1.067,
    })
    bank(
      s === 42 ? 'hollow' : 'roc',
      s - 0.073 * w,
      x - side * 0.185 * w,
      y - 0.248 * h,
      0.518 * w,
      0.366 * h,
      {
        yaw: -side * 1.296,
        tilt: 0.143,
        bend: 0.199,
        cool: 0.53,
        mist: 0.076,
        gain: 1.072,
      },
    )
    bank(
      s === 42 ? 'rainlight' : 'aloft',
      s + 0.074 * w,
      x - side * 0.072 * w,
      y + 0.187 * h,
      0.411 * w,
      0.422 * h,
      {
        yaw: -side * 1.872,
        tilt: 0.317,
        bend: 0.18,
        mist: 0.11,
        cool: 0.52,
        gain: 1.121,
      },
    )
  }
  // Closer outcrops at the two bends. Leave an unbroken lane in the
  // middle and let each return pass out of view beside the observer.
  for (const [s, x, y, face, shade] of [
    [71.8, -12.6, 1.2, 'rushing', 'headland'],
    [4.6, 11.8, -4.1, 'sunward', 'slate'],
  ]) {
    const side = Math.sign(x)
    formation = s
    bank(shade, s, x, y - 1.29, 9, 9.8, {
      core: true,
      thickness: 8.4,
      yaw: -side * 0.384,
      tilt: 0.084,
      gain: 0.943,
      cool: 0.62,
      mist: 0.073,
    })
    bank(face, s - 1.53, x + side * 1.35, y + 1.12, 19.47, 17.89, {
      yaw: -side * (x < 0 ? 0.607 : 0.358),
      thickness: x < 0 ? 11.83 : 19.47,
      tilt: -0.085,
      bend: 0.163,
      gain: 1.091,
      cool: 0.55,
      mist: 0.077,
      flow: 0.0044,
    })
    bank(
      x < 0 ? 'undertow' : shade,
      s - 2.79,
      x < 0 ? x - 0.58 : x - 0.72,
      y - (x < 0 ? 4.96 : 4.53),
      x < 0 ? 16.3 : 18.65,
      x < 0 ? 11.87 : 13.18,
      {
        yaw: -side * 0.415,
        tilt: 0.09,
        bend: 0.17,
        gain: 1.083,
        mist: 0.089,
        cool: 0.511,
      },
    )
    if (x < 0) {
      bank('rainlight', 71.29, -9.14, 1.52, 11.28, 10.92, {
        angle: 0.216,
        yaw: 1.237,
        tilt: 0.08,
        bend: 0.171,
        gain: 1.174,
        cool: 0.49,
        mist: 0.087,
      })
    } else {
      bank('roc', 4.09, 7.87, -3.96, 11.28, 7.39, {
        yaw: -0.416,
        angle: 0.177,
        tilt: 0.253,
        bend: 0.119,
        gain: 1.121,
        cool: 0.49,
        mist: 0.087,
      })
    }
    bank(x < 0 ? 'brush' : 'roc', s + 2.42, x - side * 1.58, y + (x < 0 ? 1.25 : 2.51), 12.29, 11.94, {
      yaw: -side * (x > 0 ? 2.558 : 2.368),
      thickness: x > 0 ? 5.7 : 9.8,
      tilt: 0.129,
      bend: 0.176,
      gain: 1.148,
      mist: 0.105,
      cool: 0.43,
    })
    bank(x < 0 ? 'hollow' : 'lagoon', s - 3.05, x - side * 3.1, y - 4.21, 12.8, 8.53, {
      yaw: -side * 0.852,
      tilt: 0.548,
      gain: 1.096,
      mist: 0.1,
      cool: 0.53,
    })
    bank('spray', s - 4.09, x - side * 2.8, y - 3.66, 14.58, 4.45, {
      yaw: -side * 0.65,
      tilt: 0.328,
      flow: 0.0052,
      angle: side * 0.061,
      gain: 1.172,
      mist: 0.107,
      opacity: 0.72,
    })
    bank(x < 0 ? 'brume' : 'wakes', s - 1.6, x - side * 4.41, y - 0.93, 10.53, 2.76, {
      yaw: -side * 0.727,
      tilt: 0.406,
      angle: -side * 0.136,
      wind: 0.183,
      flow: 0.0063,
      gain: 1.142,
      opacity: 0.567,
    })
  }
  formation = 71.8
  bank('slate', 70.4, -8.94, 2.75, 9.02, 7.33, {
    yaw: 1.018,
    tilt: 0.138,
    bend: 0.177,
    gain: 1.087,
    mist: 0.113,
  })
  // An overlapping shoulder on each shore hides the far end of the valley
  // around each bend. The gaps between them are open in three dimensions.
  for (const [s, x, y, w, h, body, crest, wing] of [
    [21.6, 13.13, 2.36, 18.1, 14.68, 'lagoon', 'prism', 'aloft'],
    [3.7, -13.23, -2.35, 18.43, 11.32, 'slate', 'rainlight', 'brush'],
  ]) {
    formation = s
    const side = Math.sign(x)
    bank(body, s, x - side * 1.2, y - 0.43, w * 0.541, h * 0.588, {
      core: true,
      thickness: w * 0.396,
      yaw: -side * 0.37,
      tilt: 0.047,
      gain: 1.058,
      cool: 0.62,
      mist: 0.07,
    })
    bank(crest, s - 1.6, x + side * 0.69, y + 1.08, w * 1.16, h * 1.02, {
      tilt: -0.163,
      yaw: -side * 0.475,
      thickness: w * 0.64,
      bend: 0.195,
      gain: 1.085,
      mist: 0.054,
    })
    bank(x > 0 ? 'roc' : body, s - 3.57, x - side * 0.54, y - 2.33, w * 1.093, h * 0.943, {
      tilt: 0.21,
      yaw: -side * 0.362,
      bend: 0.137,
      gain: 1.067,
      cool: 0.451,
    })
    bank(wing, s + 0.74, x - side * 3.91, y + 0.15, w * 0.656, h * 0.737, {
      tilt: 0.042,
      yaw: -side * 1.123,
      bend: 0.227,
      gain: 1.117,
      cool: 0.462,
    })
    bank(x < 0 ? 'lobe' : 'hollow', s - 1.82, x - side * 3.35, y - 3.42, w * 0.725, h * 0.687, {
      tilt: 0.472,
      yaw: -side * 0.816,
      bend: 0.147,
      gain: 1.146,
    })
    bank(x < 0 ? 'wakes' : 'brume', s - 3.66, x - side * 2.94, y - 0.85, w * 0.89, h * 0.297, {
      tilt: 0.19,
      yaw: -side * 0.62,
      angle: -side * 0.087,
      flow: 0.0051,
      gain: 1.157,
      opacity: 0.655,
    })
  }

  formation = 21.6
  bank('lobe', 19.63, 8.98, 1.78, 10.42, 9.14, {
    yaw: -0.686,
    tilt: -0.118,
    bend: 0.106,
    mist: 0.06,
    gain: 1.073,
  })
  bank('spray', 20.56, 10.18, 3.32, 10.98, 3.48, {
    tilt: 0.132,
    yaw: -1.077,
    flow: 0.0051,
    gain: 1.124,
    mist: 0.11,
    opacity: 0.746,
  })
  formation = 3.7
  bank('prism', 2.61, -9.6, -1.59, 11.36, 6.46, {
    yaw: 0.814,
    tilt: 0.31,
    bend: 0.141,
    angle: -0.048,
    gain: 1.068,
    mist: 0.086,
  })
  // Broken rims sit closer to the course than the larger crowns.
  formation = 21.6
  bank('roc', 17.21, 8.23, 3.55, 10.9, 8.63, {
    yaw: -0.514,
    tilt: -0.112,
    bend: 0.097,
    cool: 0.59,
    gain: 1.134,
    mist: 0.09,
  })
  bank('brume', 16.94, 7.45, 1.37, 8.19, 2.78, {
    yaw: -0.616,
    tilt: 0.235,
    opacity: 0.55,
    wind: 0.115,
    flow: 0.0053,
    gain: 1.081,
  })
  formation = 3.7
  bank('brush', 2.21, -8.12, -1.87, 8.35, 6.59, {
    yaw: 0.718,
    tilt: 0.118,
    bend: 0.131,
    cool: 0.57,
    mist: 0.092,
    gain: 1.137,
  })

  // Small returns break up the two faces seen at arm's length. Keep the
  // curled rims in front of the large banks, with distant sky in the gaps.
  formation = 71.8
  bank('brush', 67.8, -7.98, 0.33, 8.89, 6.16, {
    yaw: 0.718,
    tilt: 0.044,
    angle: -0.086,
    bend: 0.155,
    gain: 1.119,
    cool: 0.5,
    mist: 0.12,
  })
  bank('opal', 69.41, -7.97, -1.46, 7.23, 4.91, {
    yaw: 0.736,
    tilt: 0.281,
    angle: 0.137,
    bend: 0.108,
    gain: 1.107,
    cool: 0.541,
    mist: 0.119,
    opacity: 0.854,
  })
  bank('frost', 67.04, -6.73, -0.36, 8.87, 3.21, {
    yaw: 0.952,
    tilt: 0.229,
    angle: 0.072,
    bend: 0.157,
    gain: 1.083,
    mist: 0.078,
    opacity: 0.682,
  })
  bank('rainlight', 72.03, -11.36, 5.16, 10.2, 9.61, {
    yaw: 0.742,
    tilt: -0.169,
    angle: 0.164,
    bend: 0.19,
    gain: 1.085,
    mist: 0.105,
  })
  bank('breeze', 69.21, -9.11, 3.26, 10.34, 3.69, {
    yaw: 0.717,
    tilt: -0.314,
    bend: 0.186,
    angle: 0.113,
    gain: 1.133,
    opacity: 0.78,
    mist: 0.108,
  })
  formation = 21.6
  bank('sunward', 22.43, 9.61, 1.34, 10.48, 8.62, {
    yaw: -0.835,
    tilt: -0.141,
    angle: 0.089,
    bend: 0.158,
    gain: 1.041,
    cool: 0.49,
    mist: 0.095,
  })
  bank('aloft', 19.3, 8.46, -1.26, 8.97, 6.82, {
    yaw: -0.697,
    tilt: 0.142,
    bend: 0.169,
    gain: 1.094,
    mist: 0.12,
  })
  bank('frost', 20.62, 7.94, 1.02, 7.26, 3.19, {
    yaw: -0.987,
    angle: -0.073,
    tilt: 0.227,
    flow: 0.0047,
    opacity: 0.682,
    gain: 1.116,
    mist: 0.109,
  })
  // The high, distant ridgeline stays visible through the moving gaps.
  massif('massif', -0.164, -0.014, 0.211, 0.142, 266, { mist: 0.52, cool: 0.65, fog: 0.44, gain: 1.082 })
  massif('aloft', 0.145, -0.017, 0.201, 0.152, 265, { mist: 0.51, cool: 0.58, fog: 0.49, gain: 1.06 })
  massif('spray', 0.113, -0.033, 0.225, 0.066, 264, { mist: 0.41, opacity: 0.85, gain: 1.142 })

  // The return view has its own skyline. Angles point right from the
  // flight path. Each patch lives in a tangent frame on the sky sphere.
  const heading = (deg) => (deg * Math.PI) / 180
  for (let i = 0; i < 41; i++) {
    const a = 47 + i * 6.65 + between(-2.4, 2.4)
    const width = between(0.255, 0.592)
    const cap = between(0.046, 0.129)
    distance(
      choose(['hollow', 'massif', 'opal', 'breeze', 'silk', 'threads', 'chalk']),
      0,
      -0.042 + between(-0.009, 0.019),
      width,
      cap,
      between(662, 866),
      {
        heading: heading(a),
        gain: 1.056,
        mist: between(0.467, 0.766),
        cool: 0.61,
        fog: 0.741,
      },
    )
  }
  // Alternate wide openings above the horizon with taller, steeper
  // crowns. The valley behind the viewer opens towards a low saddle.
  for (const [a, id, y, w, h, d] of [
    [55, 'wakes', 0.11, 0.52, 0.102, 392],
    [63, 'larch', 0.046, 0.67, 0.382, 512],
    [76, 'massif', -0.016, 0.43, 0.163, 411],
    [85, 'spray', 0.022, 0.344, 0.162, 357],
    [96, 'swell', -0.038, 0.588, 0.257, 417],
    [106, 'prism', 0.067, 0.63, 0.46, 439],
    [118, 'shards', 0.051, 0.54, 0.19, 328],
    [127, 'lobe', -0.041, 0.448, 0.214, 373],
    [143, 'lagoon', 0.074, 0.674, 0.449, 472],
    [151, 'rainlight', 0.096, 0.797, 0.443, 514],
    [156, 'opal', 0.052, 0.467, 0.21, 378],
    [153, 'wakes', 0.115, 0.491, 0.063, 359],
    [161, 'hollow', -0.024, 0.434, 0.15, 338],
    [169, 'threads', 0.013, 0.566, 0.12, 377],
    [177, 'pile', -0.01, 0.601, 0.189, 474],
    [182, 'spray', -0.031, 0.32, 0.106, 337],
    [193, 'opal', -0.033, 0.487, 0.225, 344],
    [200, 'massif', 0.017, 0.629, 0.413, 488],
    [209, 'rainlight', 0.067, 0.652, 0.507, 441],
    [211, 'silk', 0.084, 0.68, 0.086, 321],
    [221, 'ember', -0.043, 0.51, 0.228, 384],
    [233, 'hollow', -0.012, 0.38, 0.177, 428],
    [246, 'aloft', 0.039, 0.54, 0.357, 514],
    [262, 'lobe', 0.105, 0.626, 0.448, 529],
    [270, 'plume', 0.061, 0.497, 0.113, 421],
    [278, 'slate', -0.037, 0.413, 0.267, 350],
    [288, 'massif', -0.025, 0.461, 0.231, 424],
    [299, 'pile', 0.056, 0.631, 0.41, 466],
    [310, 'ravel', 0.017, 0.552, 0.128, 337],
  ])
    massif(id, 0, y, w, h, d, {
      heading: heading(a),
      gain: 1.055,
      mist: between(0.206, 0.421),
      fog: 0.475,
      cool: 0.52,
    })
  for (let a = 64; a < 323; a += 37.5) {
    const side = heading(a)
    sea(choose(['channel', 'rift']), 0, -0.39, 1.68, 0.876, between(235, 266), {
      heading: side,
      gain: 0.856,
      mist: 0.216,
      fog: 0.349,
    })
    sea(
      'strata',
      0,
      -0.127 + 0.017 * Math.cos(side * 4),
      0.987,
      0.142 + 0.052 * Math.sin(side * 2),
      between(216, 230),
      { heading: side, mist: 0.389, gain: 0.912, opacity: 0.535 },
    )
    sea(
      choose(['wavelet', 'breeze', 'tassel', 'wakes']),
      0,
      -0.097,
      between(0.34, 0.91),
      between(0.04, 0.1),
      213,
      { heading: side + 0.185, opacity: 0.774, mist: 0.32, gain: 1.09 },
    )
  }
  for (let i = 0; i < 20; i++) {
    const a = 53 + i * 13.34 + between(-6.5, 6.5)
    const h = between(0.126, 0.498)
    high(
      choose(['plume', 'tassel', 'silk', 'trails', 'wakes', 'brume', 'span']),
      0,
      h,
      between(0.514, 1.284),
      between(0.068, 0.256),
      between(1020, 1405),
      {
        heading: heading(a),
        angle: 0.196 * Math.cos(heading(a) * 1.24) + between(-0.084, 0.084),
        opacity: between(0.146, 0.382),
        wind: 0.015,
        shear: 0.037,
      },
    )
  }
  // Returning faces on the small outcrops are visible when the camera
  // looks back up the course. Wrap them towards the gap between banks.
  for (const [s, x, y, w, h, id, tail] of [
    [21.6, 11.93, 1.93, 17.91, 12.5, 'prism', 'leeward'],
    [3.7, -12.03, -2.78, 17.2, 10.63, 'undertow', 'roc'],
    [4.6, 11.8, -5.39, 16.7, 12.57, 'slate', 'talus'],
    [71.8, -12.6, -0.09, 17.4, 14.05, 'rainlight', 'slate'],
    [9, -34, 1.3, 38.5, 26.25, 'leeward', 'prism'],
    [61, -51, -1.5, 40, 33.81, 'brush', 'prism'],
    [7, 51, 0.6, 45.8, 38.33, 'roc', 'massif'],
    [50, 38, -9.2, 31, 19.4, 'rushing', 'sunward'],
    [85, 24, -10.1, 28, 16.2, 'sunward', 'lobe'],
    [40, 20, -13, 21.2, 14.6, 'prism', 'undertow'],
    [21, -23, -12.96, 31.8, 15.5, 'opal', 'hollow'],
    [67, -26, -15, 29, 17.59, 'talus', 'prism'],
  ]) {
    formation = s
    const side = Math.sign(x)
    const rear = (face, back, across, lift, span, rise, yaw, tilt, angle = 0, opacity = 1) =>
      bank(face, s + w * back, x - side * w * across, y + h * lift, w * span, h * rise, {
        yaw: -side * yaw,
        thickness: w * span * (w < 19 || (s === 9 && face === id) ? 0.676 : 1),
        tilt,
        angle,
        bend: 0.141,
        opacity,
        mist: 0.076,
        gain: 1.066,
      })
    if (s === 7 || s === 9) rear(id, 0.224, 0.01, 0.115, 0.832, 0.765, 2.302, -0.095, side * 0.055)
    else rear(id, 0.224, 0.01, 0.115, 0.955, 0.916, 2.85, -0.095, side * 0.055)
    rear(tail, 0.132, 0.203, -0.076, 0.773, 0.726, 2.165, 0.028, -side * 0.075)
    rear(choose(['slate', 'hollow', 'lagoon', 'brush']), 0.232, 0.065, -0.274, 0.837, 0.456, 2.624, 0.369)
    if (w < 19) {
      rear(x < 0 ? 'sunward' : 'brush', 0.249, 0.115, 0.086, 0.495, 0.466, 2.837, 0.117, side * 0.15)
      rear(
        choose(['brume', 'frost', 'breeze']),
        0.287,
        0.14,
        -0.119,
        0.706,
        0.234,
        2.623,
        0.24,
        side * 0.126,
        0.728,
      )
      rear(
        x < 0 ? 'massif' : s === 21.6 ? 'lobe' : 'talus',
        0.047,
        0.187,
        0.081,
        0.536,
        0.642,
        1.562,
        0.075,
        side * 0.082,
      )
      rear(
        choose(['spray', 'breeze', 'ravel']),
        0.02,
        0.225,
        -0.144,
        0.585,
        0.212,
        1.831,
        0.167,
        -side * 0.017,
        0.717,
      )
    }
  }
  formation = 21.6
  bank('aloft', 25.63, 15.74, 2.31, 10.91, 8.67, { yaw: -2.81, tilt: 0.139, bend: 0.128, gain: 1.046 })
  bank('rushing', 25.17, 10.67, -4.79, 17.17, 11.45, { yaw: -2.52, tilt: 0.215, bend: 0.153, gain: 1.066 })
  bank('spray', 26.42, 9.14, -1.97, 12.35, 4.18, {
    yaw: -2.28,
    tilt: 0.316,
    bend: 0.079,
    opacity: 0.73,
    gain: 1.04,
  })
  // A few mid-distance foothills in the gaps between the main peaks.
  // Leave the skyline visible above their leeward slopes.
  for (const [x, s, y, w, h, face, flank] of [
    [52, 36, -10.6, 28.5, 18.4, 'hollow', 'ember'],
    [58, 51, -8.7, 22.8, 12.3, 'talus', 'brush'],
    [54, 75, -10.8, 38.2, 21.9, 'slate', 'lobe'],
    [-47, 43, -9.2, 26.5, 14.7, 'brush', 'opal'],
    [-55, 77, -9.6, 19.8, 13.4, 'leeward', 'rainlight'],
  ]) {
    const side = Math.sign(x)
    formation = s + 0.14
    bank(face, s, x, y, w, h, { yaw: -side * 1.374, bend: 0.118, tilt: 0.247, mist: 0.134, gain: 1.042 })
    bank(flank, s - w * 0.275, x - side * 4, y - 0.17 * h, w * 0.68, h * 0.81, {
      yaw: -side * 2.201,
      bend: 0.185,
      tilt: 0.163,
      mist: 0.145,
      gain: 1.068,
    })
    bank(
      choose(['silk', 'brume', 'tassel']),
      s + 0.07 * w,
      x - side * 6,
      y - h * 0.042,
      w * 0.78,
      h * 0.214,
      { yaw: -side * 1.435, bend: 0.071, angle: 0.115 * side, mist: 0.14, opacity: 0.74, gain: 1.08 },
    )
  }
  formation = 50
  bank('prism', 44.78, 33.08, -9.49, 19.67, 14.21, { yaw: -1.815, tilt: 0.284, bend: 0.164, gain: 1.053 })
  bank('spray', 42.92, 32.37, -6.93, 18.33, 5.29, { yaw: -1.934, bend: 0.064, angle: -0.066, opacity: 0.73 })
  formation = 61
  bank('lagoon', 58.36, -47.15, 4.81, 24.22, 21.63, { yaw: 1.571, tilt: -0.088, bend: 0.144, gain: 1.05 })
  bank('shards', 58.73, -44.16, 6.48, 17.28, 6.75, {
    yaw: 1.524,
    bend: 0.111,
    angle: 0.071,
    gain: 1.087,
    opacity: 0.782,
  })
  formation = 71.8
  bank('opal', 66.36, -13.72, -6.38, 19.22, 6.37, {
    yaw: 0.392,
    tilt: 0.433,
    bend: 0.09,
    gain: 1.089,
    opacity: 0.819,
  })
  // Keep the windswept paint on the inside of the left bank. The
  // broken outer crown stays visible at grazing angles from the valley.
  formation = 61
  bank('scarp', 58.83, -43.85, 1.23, 23.26, 17.5, {
    yaw: 1.301,
    tilt: 0.181,
    angle: 0.158,
    bend: 0.095,
    opacity: 0.726,
    gain: 1.039,
  })
}
