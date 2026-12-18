import * as T from 'three'
import { compose, TRACK } from './scenery.js'
import { flock } from './birds.js'
import { buildForm, HORIZON } from './forms.js'
import { surfaceVS, paintFS, depthFS, quadVS, skyFS, glowFS, mistFS } from './light.js'

const TAU = 2 * Math.PI
const SIGHT = 140 // Upper bound of the atmospheric range, in world units.
const smooth = T.MathUtils.smoothstep
export const src = (name) => window.azureArt?.[name] ?? './art/' + name + '.webp'
export const colors = ['#ffffff', '#59efff', '#d290ff', '#ff9d35', '#3ff3a6', '#ff5e78', '#ffec52']
const swatches = colors.map((hex) => new T.Color(hex).convertLinearToSRGB())

// The islets translate without turning. Cache the sun's view of each local
// mesh once. Leave the animated cloth and rotor out of the fixed shadows.
function islandLight(renderer, geometry, rotation, sun) {
  const size = 640
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const buffer = new T.WebGLRenderTarget(size, size, { depthTexture: depth })
  const light = new T.OrthographicCamera(-0.56, 0.56, 0.56, -0.56, 0.1, 2.3)
  light.position
    .copy(sun)
    .applyQuaternion(new T.Quaternion().setFromEuler(rotation).invert())
    .multiplyScalar(1.2)
  light.lookAt(0, 0, 0)
  light.updateMatrixWorld()
  const mask = new T.ShaderMaterial({
    side: T.DoubleSide,
    colorWrite: false,
    vertexShader: `attribute float part;
       void main(){
         gl_Position=part<7.5 ? projectionMatrix*modelViewMatrix*vec4(position,1.) : vec4(2.,2.,2.,1.);
       }`,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
  })
  const scene = new T.Scene()
  scene.add(new T.Mesh(geometry, mask))
  const bake = () => {
    renderer.setRenderTarget(buffer)
    renderer.render(scene, light)
    renderer.setRenderTarget(null)
  }
  bake()
  renderer.domElement.addEventListener('webglcontextrestored', bake)
  return {
    shadowDepth: { value: depth },
    sunView: { value: new T.Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse) },
  }
}

export async function makeSky(scene, camera, renderer) {
  const cards = []
  let state = 765213
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
  function place(layer, id, x, y, width, depth, props = {}) {
    cards.push({ layer, id, x, y, width, depth, seed: rand() * TAU, ...props })
  }
  compose(place)
  const loader = new T.TextureLoader()
  const surfaces = ['basalt', 'sward', 'bracken', 'shingle']
  const names = [...new Set(cards.map((c) => c.id)), ...surfaces]
  // Keep pigments in their display color space. Premultiply before filtering
  // to prevent blue or black fringes under the translucent brushstrokes.
  const textures = new Map(
    await Promise.all(
      names.map(async (id) => {
        const texture = await loader.loadAsync(src(id))
        texture.premultiplyAlpha = true
        if (surfaces.includes(id)) {
          texture.wrapS = texture.wrapT = T.MirroredRepeatWrapping
          texture.anisotropy = 4
        }
        return [id, texture]
      }),
    ),
  )
  const casters = cards
    .filter((c) => c.core || c.island)
    .map((c) => new T.Vector4(c.x, c.y, -c.depth, c.width * (c.core ? 0.51 : 0.261)))
  const defs = { CASTERS: casters.length, SIGHT }
  const depthScene = new T.Scene()
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  // In the turntable we can look through the same group from any side.
  // Blend optical density into a separate target there to avoid sorting pops.
  const stack =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
      ? new T.WebGLRenderTarget(1, 1, {
          type: T.HalfFloatType,
          depthBuffer: false,
          minFilter: T.NearestFilter,
          magFilter: T.NearestFilter,
        })
      : null
  const resolution = new T.Vector2()
  const common = {
    studio: { value: 0 },
    weighted: { value: 0 },
    phase: { value: 0 },
    detail: { value: 1 },
    horizon: { value: HORIZON },
    aspect: { value: 1 },
    trackLength: { value: TRACK },
    coverageMap: { value: target.texture },
    front: { value: target.depthTexture },
    resolution: { value: resolution },
    clipRange: { value: new T.Vector2(camera.near, camera.far) },
    sun: { value: new T.Vector3(-0.62, 0.91, -0.87).normalize() },
    casters: { value: casters },
    proof: { value: 0 },
  }
  const quad = new T.PlaneGeometry()
  function overlay(fragmentShader, order, blending) {
    const mesh = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        uniforms: common,
        vertexShader: quadVS,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = order
    scene.add(mesh)
    return mesh
  }
  const sky = overlay(skyFS, -10000, T.NoBlending)
  sky.material.uniforms = { ...common, stack: { value: stack?.texture ?? null } }
  // The horizon is painted first. A long view through mist should tend
  // to the light in its own direction, even in front of the darker sea.
  const distant = new T.Scene()
  distant.add(sky.clone())
  const horizonMap = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const background = overlay(
    `
    uniform sampler2D vista;
    uniform vec2 resolution;
    void main(){
      gl_FragColor=texture2D(vista,gl_FragCoord.xy/resolution);
    }`,
    -10000,
    T.NoBlending,
  )
  background.material.uniforms = { resolution: common.resolution, vista: { value: horizonMap.texture } }
  const composite = new T.Scene()
  composite.add(sky.clone())
  const veil = overlay(mistFS, 9900, T.NormalBlending)
  const glow = overlay(glowFS, 10000, T.AdditiveBlending)
  const instances = []
  for (const c of cards) {
    const tex = textures.get(c.id)
    const {
      island = false,
      core = false,
      ground = false,
      mist = 0.065,
      gain = 1,
      cool = 0.44,
      fog = 0,
      shear = 0.009,
      flow = 0.0026,
      seed,
      alongTrack,
    } = c
    const kind = island ? 3 : ground ? 4 : core ? 2 : alongTrack ? 1 : 0
    const { geometry, scale, rotation } = buildForm(c, tex)
    const repeats = alongTrack ? 2 : 1
    const stoneLight = island && islandLight(renderer, geometry, rotation, common.sun.value)
    for (let segment = 0; segment < repeats; segment++) {
      const uniforms = {
        ...common,
        kind: { value: kind },
        vista: { value: alongTrack ? horizonMap.texture : null },
        tex: { value: tex },
        anchor: { value: -c.depth },
        undercoat: { value: textures.get('rift') },
        amount: { value: 1 },
        stationDepth: { value: 0 },
        guides: { value: 0 },
        focus: { value: 0 },
        weather: { value: new T.Vector4(mist, gain, cool, fog) },
        motion: { value: new T.Vector3(seed, shear, flow) },
        frameColor: { value: swatches[island ? 6 : c.layer] },
      }
      if (island) {
        Object.assign(uniforms, stoneLight)
        const terrain = {
          bastion: [0.037, 0.11, 0.29],
          meadow: [-0.021, 0.082, 1],
          needle: [0.065, 0.13, 0.05],
        }
        uniforms.land = { value: new T.Vector3(...terrain[c.id]) }
        uniforms.geology = { value: textures.get('basalt') }
        uniforms.grass = { value: textures.get(c.id === 'meadow' ? 'sward' : 'bracken') }
        uniforms.masonry = { value: textures.get('shingle') }
      }
      const options = {
        vertexShader: surfaceVS,
        defines: island ? { ...defs, ISLAND: 1 } : defs,
        uniforms,
        side: kind === 1 ? T.DoubleSide : T.FrontSide,
      }
      const material = new T.ShaderMaterial({
        ...options,
        fragmentShader: paintFS,
        transparent: true,
        depthTest: island,
        depthWrite: island,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
      })
      material.forceSinglePass = true
      const mesh = new T.Mesh(geometry, material)
      mesh.scale.copy(scale)
      mesh.rotation.copy(rotation)
      mesh.frustumCulled = false
      if (alongTrack) scene.add(mesh)
      else distant.add(mesh)
      let cage
      if (island) {
        geometry.computeBoundingBox()
        const extents = geometry.boundingBox.getSize(new T.Vector3())
        const box = new T.BoxGeometry(extents.x, extents.y, extents.z)
        cage = new T.LineSegments(
          new T.EdgesGeometry(box),
          new T.LineBasicMaterial({
            color: colors[6],
            transparent: true,
            opacity: 0.92,
            depthTest: false,
            depthWrite: false,
          }),
        )
        geometry.boundingBox.getCenter(cage.position)
        cage.renderOrder = 8100
        mesh.add(cage)
        box.dispose()
      }
      let solid
      if (alongTrack && (c.opacity ?? 1) >= 0.83) {
        solid = new T.Mesh(geometry, new T.ShaderMaterial({ ...options, fragmentShader: depthFS }))
        solid.frustumCulled = false
        solid.matrixAutoUpdate = false
        solid.matrix = mesh.matrix
        depthScene.add(solid)
      }
      instances.push({ c, mesh, uniforms, segment, solid, cage, kind })
    }
  }
  const birds = flock(scene)
  const frustum = new T.Frustum()
  const mvp = new T.Matrix4()
  const sphere = new T.Sphere()
  function draw() {
    renderer.getDrawingBufferSize(resolution)
    if (target.width !== resolution.x || target.height !== resolution.y)
      target.setSize(resolution.x, resolution.y)
    renderer.setRenderTarget(target)
    renderer.render(depthScene, camera)
    background.visible = !common.studio.value
    sky.visible = !background.visible && !common.weighted.value
    if (background.visible) {
      if (horizonMap.width !== resolution.x || horizonMap.height !== resolution.y)
        horizonMap.setSize(resolution.x, resolution.y)
      renderer.setRenderTarget(horizonMap)
      renderer.render(distant, camera)
    }
    if (common.weighted.value) {
      if (stack.width !== resolution.x || stack.height !== resolution.y)
        stack.setSize(resolution.x, resolution.y)
      renderer.setRenderTarget(stack)
      renderer.setClearColor(0, 0)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(composite, camera)
    } else {
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    }
  }

  // Adjacent stretches occupy real positions along the route. Never scale,
  // accelerate or respawn a piece in the visible part of the corridor.
  function station(c, traveled, segment) {
    const tail = 29
    return ((c.depth - traveled + TRACK * 2 + tail) % TRACK) - tail + segment * TRACK
  }
  const targetPoint = new T.Vector3()
  const viewPoint = new T.Vector3()
  const mainBank = cards.find((c) => c.formation === 42)
  const objects = [mainBank, ...cards.filter((c) => c.island)]
  function update(time, journey, stage, outline, solo, view, look) {
    const spread = view?.spread ?? 0
    const t = time / 60,
      s = (journey / 60 + 0.1) % 1,
      a = TAU * s
    const distance = s * TRACK
    const x = 2.7 * Math.sin(a) - 0.68 * Math.sin(2 * a),
      y = 0.58 * Math.sin(a - 0.27)
    const model = view && objects[view.index]
    if (view) {
      const { azimuth, elevation, zoom } = view
      const span =
        (model.island ? model.height : model.width) * (view.index === 3 ? 0.95 : view.index === 2 ? 1.11 : 1)
      const radius = (span * 1.46 * (1 + spread * 1.91)) / zoom
      targetPoint.set(model.x, model.y - (model.island ? 0 : 0.086 * model.width), -model.depth)
      camera.position.setFromSphericalCoords(radius, Math.PI / 2 - elevation, azimuth).add(targetPoint)
      camera.lookAt(targetPoint)
      stage = 6
      solo = ''
    } else {
      camera.position.set(x, y, -distance)
      camera.rotation.set(look.y, look.x, 0, 'YXZ')
    }
    common.studio.value = +!!view
    common.weighted.value = +(!!view && !model.island && !!stack)
    common.horizon.value = view ? 0 : HORIZON
    camera.projectionMatrix.elements[9] = -2 * common.horizon.value
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(mvp)
    const detail = smooth(stage, 5, 6)
    common.phase.value = t * TAU
    common.detail.value = detail
    common.aspect.value = camera.aspect
    common.proof.value = +!!solo
    veil.visible = !view && !solo && detail > 0
    glow.visible = !view
    for (const { c, mesh, uniforms, segment, solid, cage, kind } of instances) {
      const { id, layer, depth, opacity = 1, wind = 0, seed } = c
      const drift = wind * Math.sin(t * TAU + seed)
      const hit = solo === id
      const z = !view && c.alongTrack ? station(c, distance, segment) : depth
      if (view && (segment || (model.island ? c !== model : c.formation !== model.formation))) {
        mesh.visible = false
        if (solid) solid.visible = false
        continue
      }
      const visible = stage > layer - 1
      mesh.visible = visible
      if (solid) solid.visible = false
      if (!visible) continue
      if (c.ground) {
        mesh.position.set(0, -22, camera.position.z - 103)
      } else if (c.alongTrack) {
        mesh.position.set(c.x + drift, c.y, view ? -depth : camera.position.z - z)
        if (spread && !c.core) {
          mesh.position.sub(targetPoint)
          mesh.position.x *= 1 + 5.25 * spread
          mesh.position.y *= 1 + 3.38 * spread
          mesh.position.z *= 1 + 5.25 * spread
          mesh.position.add(targetPoint)
        }
        mesh.updateMatrix()
        sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrix)
        sphere.radius += 0.067 * mesh.scale.x
        // Only cull a repeat once even its nearest possible point has
        // exactly the colour of the backdrop and the guides have ended.
        if (!view && z > SIGHT && camera.position.distanceTo(sphere.center) - sphere.radius > SIGHT) {
          mesh.visible = false
          continue
        }
        sphere.radius += 0.072 * Math.abs(z)
        mesh.visible = frustum.intersectsSphere(sphere)
        if (!mesh.visible) continue
        if (solid) {
          solid.visible = !solo
          solid.matrixWorldNeedsUpdate = true
        }
      } else {
        mesh.position.set(drift * depth, 0, camera.position.z)
      }
      mesh.material.blending = common.weighted.value ? T.CustomBlending : T.NormalBlending
      const centerDepth = view ? -viewPoint.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z : z
      uniforms.stationDepth.value = centerDepth
      mesh.renderOrder = (hit ? 5000 : 0) + (c.alongTrack ? -centerDepth : -2400 - depth)
      const strength = smooth(stage, layer - 1, layer) * opacity
      uniforms.amount.value = hit ? Math.sqrt(strength) : strength * (solo ? 0.104 : 1)
      const category = c.island ? 6 : layer
      uniforms.frameColor.value =
        swatches[
          view && !c.island
            ? c.core
              ? 3
              : c.height < 7
                ? 1
                : Math.abs(mesh.rotation.y) > 1
                  ? 4
                  : 5
            : category
        ]
      const current = !solo && ((outline === 'current' && layer === Math.ceil(stage)) || outline === category)
      const all = outline === 'all' && !solo
      if (cage) {
        cage.visible = all || current || hit
        cage.material.opacity = 0.92 * (view ? 1 : 1 - smooth(z, 89, SIGHT))
      }
      const guide = hit
        ? 1
        : current
          ? 0.94
          : all
            ? view
              ? 0.96
              : c.island
                ? 0.93
                : c.alongTrack
                  ? 0.72
                  : 0.82
            : 0
      uniforms.guides.value = c.alongTrack && !view ? guide * (1 - smooth(z, 81, SIGHT)) : guide
      uniforms.focus.value = +hit
    }
    birds(t, solo || view ? 0 : detail, camera.position)
    draw()
  }
  return { cards, update }
}
