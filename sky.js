import * as T from 'three'
import { compose, TRACK } from './scenery.js'
import { flock } from './birds.js'
import { buildForm, HORIZON } from './forms.js'
import { surfaceVS, paintFS, depthFS, borderFS, quadVS, skyFS, glowFS, mistFS } from './light.js'

import { noon, separateLight, lightingVolume, lightAtlas, setSun } from './sunlight.js'

const TAU = 2 * Math.PI
const SIGHT = 140 // Upper bound of the atmospheric range, in world units.
const smooth = T.MathUtils.smoothstep
export const src = (name) => window.azureArt?.[name] ?? './art/' + name + '.webp'
export const colors = ['#ffffff', '#59efff', '#d290ff', '#ff9d35', '#3ff3a6', '#ff5e78', '#ffec52']
const swatches = colors.map((hex) => new T.Color(hex).convertLinearToSRGB())

// Cache the sun's view of each local mesh until the sun moves.
// Thin cloth and moving rotor blades do not cast a static shadow.
function islandLight(renderer, geometry, rotation, sun, lamps) {
  const size = 640
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const buffer = new T.WebGLRenderTarget(size, size, { depthTexture: depth })
  const light = new T.OrthographicCamera(-0.56, 0.56, 0.56, -0.56, 0.1, 2.3)
  const local = new T.Quaternion().setFromEuler(rotation).invert()
  const sunView = new T.Matrix4()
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
    light.position.copy(sun).applyQuaternion(local).multiplyScalar(1.2)
    light.lookAt(0, 0, 0)
    light.updateMatrixWorld()
    sunView.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    renderer.setRenderTarget(buffer)
    renderer.render(scene, light)
    renderer.setRenderTarget(null)
  }
  lamps.push(bake)
  bake()
  renderer.domElement.addEventListener('webglcontextrestored', bake)
  return {
    shadowDepth: { value: depth },
    sunView: { value: sunView },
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
  const lamps = []
  const mainBank = cards.find((c) => c.formation === 42)
  const forms = new Map(cards.map((c) => [c, buildForm(c, textures.get(c.id))]))
  const maps = new Map()
  const banks = new Set(
    cards
      .filter(
        (c) =>
          c.formation &&
          !c.core &&
          c.height > 5 &&
          c.width < 2.25 * c.height &&
          (c.opacity ?? 1) > 0.86 &&
          c.id !== 'breeze',
      )
      .map((c) => c.id),
  )
  for (const [id, texture] of textures)
    if (!surfaces.includes(id)) maps.set(id, separateLight(texture.image, banks.has(id)))
  const volume = lightingVolume(forms, maps, mainBank)
  const defs = { SIGHT }
  const depthScene = new T.Scene()
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  // The flight and the turntable both show the banks from all sides.
  // Blend optical density into a separate target to avoid sorting pops.
  const stack =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
      ? new T.WebGLRenderTarget(1, 1, {
          type: T.HalfFloatType,
          count: 4,
          depthBuffer: true,
          minFilter: T.NearestFilter,
          magFilter: T.NearestFilter,
        })
      : null
  if (stack) {
    stack.textures[2].format = T.RedFormat
    stack.textures[3].type = T.UnsignedByteType
  }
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
    sun: { value: setSun(new T.Vector3(), noon) },
    ...volume,
    scattering: { value: 1 },
    proof: { value: 0 },
    allFrames: { value: 0 },
  }
  common.exposureMap = lightAtlas(renderer, volume, common.sun, lamps)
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
  // The horizon, the interleaved banks and the final scattering are
  // separate passes. The sky can be viewed along any bearing.
  const distant = new T.Scene()
  const backdrop = sky.clone()
  backdrop.material = new T.ShaderMaterial({
    vertexShader: quadVS,
    fragmentShader: skyFS,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.NoBlending,
  })
  backdrop.material.uniforms = { ...common, weighted: { value: 0 }, stack: { value: null } }
  distant.add(backdrop)
  const horizonMap = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const background = overlay(
    `
    uniform sampler2D vista,stack,filament,extinction,islands;
    uniform float weighted;
    uniform vec2 resolution;
    vec3 resolve(vec2 uv){
      vec3 c=texture2D(vista,uv).rgb;
      if(weighted>.5){
        vec4 terrain=texture2D(islands,uv);
        c=mix(c,terrain.rgb,terrain.a);
        vec4 cloud=texture2D(stack,uv);
        vec4 mist=texture2D(filament,uv);
        float mass=texture2D(extinction,uv).r;
        c=mix(c,cloud.rgb/max(.0000005,cloud.a),1.-exp(-mass));
        c=mix(c,mist.rgb/max(.0001,mist.a),1.-exp(-mist.a));
      }
      return c;
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/resolution;
      vec2 d=1./resolution;
      vec3 c=resolve(uv);
      // The accumulation buffer is single-sampled. Filter narrow spires
      // and foliage after compositing, leaving broad strokes untouched.
      vec3 a=resolve(uv+vec2(d.x,0.)), b=resolve(uv-vec2(d.x,0.));
      vec3 e=resolve(uv+vec2(0.,d.y)), f=resolve(uv-vec2(0.,d.y));
      vec3 mean=.25*(a+b+e+f);
      vec3 span=max(max(a,b),max(e,f))-min(min(a,b),min(e,f));
      vec3 contrast=max(span,abs(c-mean));
      float edge=smoothstep(.057,.205,dot(contrast,vec3(.29,.59,.12)));
      gl_FragColor=vec4(mix(c,mean,.471*edge),1.);
    }`,
    -10000,
    T.NoBlending,
  )
  background.material.uniforms = {
    resolution: common.resolution,
    weighted: common.weighted,
    vista: { value: horizonMap.texture },
    filament: { value: stack?.textures[1] ?? null },
    extinction: { value: stack?.textures[2] ?? null },
    islands: { value: stack?.textures[3] ?? null },
    stack: { value: stack?.texture ?? null },
  }
  const composite = new T.Scene()
  composite.add(sky, background)
  const veil = overlay(mistFS, 9900, T.NormalBlending)
  const glow = overlay(glowFS, 10000, T.NormalBlending)
  const overlays = new T.Scene()
  overlays.add(veil, glow)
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
    const { geometry, scale, rotation } = forms.get(c)
    const repeats = alongTrack ? 4 : 1
    const stoneLight = island && islandLight(renderer, geometry, rotation, common.sun.value, lamps)
    for (let segment = 0; segment < repeats; segment++) {
      const uniforms = {
        ...common,
        weighted: alongTrack ? common.weighted : { value: 0 },
        kind: { value: kind },
        vista: { value: alongTrack ? horizonMap.texture : null },
        tex: { value: tex },
        reliefMap: { value: maps.get(c.id) },
        underMap: { value: maps.get('rift') },
        level: { value: c.layer },
        painting: { value: new T.Vector2(c.width / c.height, kind === 0 ? (c.angle ?? 0) : 0) },
        backing: { value: c.formation && kind === 1 ? smooth(c.height, 1.52, 4.1) : 0 },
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
      const border = new T.Mesh(
        geometry,
        new T.ShaderMaterial({
          ...options,
          fragmentShader: borderFS,
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      )
      border.material.forceSinglePass = true
      border.frustumCulled = false
      border.matrixAutoUpdate = false
      border.matrix = mesh.matrix
      overlays.add(border)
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
        overlays.add(cage)
        cage.matrixAutoUpdate = false
        cage.matrix.makeTranslation(...cage.position.toArray())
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
      instances.push({ c, mesh, uniforms, segment, solid, cage, border, kind })
    }
  }
  const birds = flock(overlays, common)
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
    sky.visible = !background.visible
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
    }
    renderer.setRenderTarget(null)
    renderer.render(composite, camera)
    renderer.autoClear = false
    if (!common.weighted.value) renderer.render(scene, camera)
    renderer.render(overlays, camera)
    renderer.autoClear = true
  }

  // Adjacent stretches occupy real positions along the route. Never scale,
  // accelerate or respawn a piece in the visible part of the corridor.
  function station(c, traveled, segment) {
    const tail = TRACK * 2
    return ((c.depth - traveled + TRACK * 2 + tail) % TRACK) - tail + segment * TRACK
  }
  const targetPoint = new T.Vector3()
  const viewPoint = new T.Vector3()
  const objects = [mainBank, ...cards.filter((c) => c.island)]
  let az = noon.azimuth,
    el = noon.elevation
  function update(time, journey, stage, outline, solo, view, look, lighting = noon) {
    if (az !== lighting.azimuth || el !== lighting.elevation) {
      az = lighting.azimuth
      el = lighting.elevation
      setSun(common.sun.value, lighting)
      for (const bake of lamps) bake()
    }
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
    common.weighted.value = +(!!stack && !solo && !model?.island)
    common.horizon.value = view ? 0 : HORIZON
    camera.projectionMatrix.elements[9] = -2 * common.horizon.value
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    mvp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(mvp)
    const detail = smooth(stage, 5, 6)
    common.phase.value = t * TAU
    common.scattering.value = view ? 1 - smooth(spread, 0, 0.35) : smooth(stage, 4, 5)
    common.detail.value = detail
    common.aspect.value = camera.aspect
    common.proof.value = +!!solo
    common.allFrames.value = +(outline === 'all')
    veil.visible = !view && !solo && detail > 0
    glow.visible = !view && !solo && detail > 0
    for (const { c, mesh, uniforms, segment, solid, cage, border, kind } of instances) {
      const { id, layer, depth, opacity = 1, wind = 0, seed } = c
      border.visible = false
      if (cage) cage.visible = false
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
        mesh.position.set(0, -22, -TRACK * 0.5)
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
        if (!view && camera.position.distanceTo(sphere.center) - sphere.radius > SIGHT) {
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
        mesh.position.set(
          drift * depth * Math.cos(mesh.rotation.y),
          0,
          camera.position.z - drift * depth * Math.sin(mesh.rotation.y),
        )
        mesh.updateMatrix()
        sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrix)
        if (!frustum.intersectsSphere(sphere)) {
          mesh.visible = false
          continue
        }
      }
      // Opaque land establishes real Z before we accumulate any cloud.
      // A tenuous foreground may tint a spire, but cannot erase it.
      const accumulating = uniforms.weighted.value
      mesh.material.blending = accumulating ? (c.island ? T.NoBlending : T.CustomBlending) : T.NormalBlending
      mesh.material.depthTest = !!(c.island || accumulating)
      const centerDepth = c.alongTrack
        ? -viewPoint.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z
        : z
      const range = c.alongTrack ? camera.position.distanceTo(mesh.position) : depth
      uniforms.stationDepth.value = centerDepth
      mesh.renderOrder =
        accumulating && c.island ? -5000 : (hit ? 5000 : 0) + (c.alongTrack ? -centerDepth : -2400 - depth)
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
        if (cage.visible) {
          cage.matrix.makeTranslation(...cage.position.toArray()).premultiply(mesh.matrix)
          cage.matrixWorldNeedsUpdate = true
        }
        cage.material.opacity = 0.92 * (view ? 1 : 1 - smooth(range, 89, SIGHT))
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
      uniforms.guides.value =
        c.alongTrack && !view ? guide * (1 - smooth(range, all ? 22 : 54, all ? 81 : 117)) : guide
      if (uniforms.guides.value > 0) {
        border.visible = true
        border.matrixWorldNeedsUpdate = true
        border.renderOrder = mesh.renderOrder + 1500
      }
      uniforms.focus.value = +hit
    }
    birds(t, solo || view ? 0 : detail, camera.position)
    draw()
  }
  return { cards, update }
}
