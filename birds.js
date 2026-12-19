import * as T from 'three'
import { sunlightGLSL } from './sunlight.js'
import { TRACK } from './scenery.js'

const TAU = 2 * Math.PI

// The birds move in the same air as the camera. Use the first dense
// stroke on their line of sight for occlusion, even when looking back.
function feathers(uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader:
      sunlightGLSL +
      `
      uniform vec3 sun;
      varying vec3 feather;
      varying float range;
      void main(){
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        float direct=exposureAt((p-gridOrigin)*gridScale).r;
        vec3 n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        vec3 toEye=cameraPosition-p;
        range=length(toEye);
        if(dot(n,toEye)<0.)n=-n;
        float up=.5+.5*n.y;
        feather=vec3(.059,.117,.23)+up*vec3(.046,.074,.124)
               +vec3(.259,.231,.198)*direct*max(0.,dot(n,sun));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D front;
      uniform vec2 resolution,clipRange;
      uniform float detail;
      varying vec3 feather;
      varying float range;
      void main(){
        float d=texture2D(front,gl_FragCoord.xy/resolution).r;
        float depth=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,d);
        float mist=smoothstep(-.17,1.65,range*(1.-depth*gl_FragCoord.w));
        gl_FragColor=vec4(feather,detail*(1.-mist)*.883);
      }`,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  })
}

function gull(material) {
  const group = new T.Group()
  // A short chest, forked tail and two hinged, swept wings.
  function facet(parent, points, faces) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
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
  return { group, wings }
}

export function flock(scene, uniforms) {
  const flights = []
  const material = feathers(uniforms)
  // Both arcs close behind the viewer. A flock can pass out of sight
  // through a cloud bank, without respawning when it reaches the frame.
  for (const [start, direction, count, size, y, radius] of [
    [0.039, 1, 7, 0.171, 2.15, 15.9],
    [0.507, -1, 4, 0.208, 1.43, 12.6],
  ]) {
    for (let i = 0; i < count; i++) {
      const bird = gull(material)
      scene.add(bird.group)
      flights.push({ ...bird, start, direction, i, size, y, radius })
    }
  }
  return (t, visible, eye) => {
    for (const { start, direction, i, size, y, radius, group, wings } of flights) {
      group.visible = !!visible
      if (!visible) continue
      const u = t - start - i * 0.0084
      const a = TAU * u
      const wave = 2 * a + i * 0.828
      const r = radius + 1.27 * Math.sin(4.31 * i) + 0.58 * Math.sin(wave)
      const alt = y + 0.38 * Math.cos(wave) + 0.54 * Math.sin(i * 4.21 + a) + 0.54 * Math.sin(a)
      group.position.set(direction * r * Math.sin(a) + 0.32 * Math.sin(i * 17), alt, eye.z - r * Math.cos(a))
      group.rotation.set(
        -0.204 + 0.181 * Math.sin(wave),
        Math.atan2(-direction * r * Math.cos(a), TRACK / TAU - r * Math.sin(a)),
        0.183 * Math.sin(wave * 2),
        'YXZ',
      )
      group.scale.setScalar(size * (0.922 + 0.151 * Math.cos(5 * i)))
      const angle = TAU * (u * (138 + 3 * i) + 0.37 * i)
      const amp = T.MathUtils.smoothstep(0.5 + 0.5 * Math.sin(wave * 4 + i), 0.26, 0.94)
      for (const { base, tip } of wings) {
        base.rotation.z = 0.18 + Math.sin(angle) * 0.39 * amp
        tip.rotation.z = -0.19 + Math.sin(angle - 0.9) * 0.28 * amp
      }
    }
  }
}
