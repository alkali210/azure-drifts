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
  const bank = (...args) => world(5, ...args)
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
    const side = Math.sign(x)
    bank(id, s, x, y, w, h, { gain, cool: 0.47, mist: 0.047 })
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
  // Secondary forms sit between the towers and the cloud floor.
  for (const [s, x, y, w, h, id, gain] of [
    [21, -23, -11, 32, 17, 'brush', 1.09],
    [67, -26, -13, 33, 18, 'roc', 1.05],
    [40, 20, -11, 22, 16, 'ember', 1.06],
    [85, 24, -8, 29, 18, 'rushing', 1.014],
    [61, -51, 2, 43, 35, 'scarp', 1.035],
    [7, 51, 4, 53, 41, 'aloft', 1.032],
    [50, 38, -8, 35, 24, 'lagoon', 1.038],
    [9, -34, 4, 39, 30, 'larch', 1.024],
  ]) {
    bank(id, s, x, y, w, h, { gain, mist: 0.052, cool: 0.51 })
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
    tilt: -0.64,
    opacity: 0.25,
    angle: 0.105,
    wind: 0.26,
    mist: 0.04,
    gain: 1.16,
  })
  bank('brume', 52, -9.14, 13.1, 27.8, 7.36, {
    tilt: -0.53,
    opacity: 0.21,
    angle: 0.07,
    wind: 0.35,
    gain: 1.03,
  })
  bank('plume', 0.2, 9, 15.6, 45.2, 6.96, {
    tilt: -0.58,
    opacity: 0.205,
    angle: 0.105,
    wind: 0.25,
    gain: 1.13,
  })
  bank('wakes', 3.1, 7.8, 15.4, 24.75, 4.36, {
    tilt: -0.64,
    opacity: 0.215,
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
}
