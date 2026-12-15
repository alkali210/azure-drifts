import * as T from 'three'
import { compose, TRACK } from './scenery.js'
import { flock } from './birds.js'

const TAU = 2 * Math.PI
const HORIZON = -0.052
const smooth = T.MathUtils.smoothstep
export const src = (name) => window.azureArt?.[name] ?? './art/' + name + '.webp'

// All colors in the paintings are in the display color space. Keep their
// pigments intact through filtering by premultiplying before mip generation.
const planeVS = `
varying vec2 st;
varying vec3 world;
uniform float horizon;
uniform sampler2D tex;
uniform float relief;
void main(){
  st = uv;
  vec3 p = position;
  // Give each large foreground painting a shallow relief. Only a blurred
  // low-frequency silhouette contributes to geometry; it never changes.
  if(relief>0.){
    vec4 volume=textureLod(tex,uv,6.);
    float mass=.68*volume.a+.32*volume.g;
    float bell=max(0.,1.-2.8*dot(p.xy,p.xy));
    p.z+=relief*mass*bell;
  }
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  clip.y += 2. * horizon * clip.w;
  gl_Position = clip;
  world=(modelMatrix*vec4(p,1.)).xyz;
}`
const paintFS = `
varying vec2 st;
varying vec3 world;
uniform float ground,trackLength;
uniform sampler2D undercoat;
uniform sampler2D tex;
uniform vec4 weather; // aerial perspective, exposure, cool shadows, base fog
uniform vec3 motion; // local phase, flow, UV displacement
uniform float phase, amount, guides, detail, rock, focus;

// Each painting was made in perspective. Bring the converging edges back
// to nearly parallel strips on the deck before projecting them anew. The
// overlap is fixed in the world, independent of the time or camera speed.
vec4 deckSample(float u,float v,vec2 gx,vec2 gy) {
  float row=.542+.719*v;
  float x=.514+u*(row+.035);
  vec4 furrow=textureGrad(tex,vec2(x,1.-row),gx,gy);
  vec4 rift=textureGrad(undercoat,vec2(.518+u*.529,.317-v*.551),gx,gy);
  return mix(furrow,rift,.562);
}
vec4 bedInk(vec3 world){
  vec2 p = vec2(world.x,-world.z);
  float bend=2.4*sin(p.y*6.2831853/trackLength+.76)+.6*cos(p.y*12.566371/trackLength+.32);
  float u=(p.x-bend)/48.;
  float v=p.y/trackLength;
  vec2 g=vec2(u*.55,v*.654);
  vec2 gx=dFdx(g),gy=dFdy(g);
  float q=fract(v+.188);
  vec4 a=deckSample(u,q,gx,gy);
  vec4 b=deckSample(u,q-1.,gx,gy);
  return mix(a,b,smoothstep(.364,.636,q));
}
void main(){
  vec2 uv = st;
  float t = phase + motion.x;
  vec2 dist = min(uv,1.-uv);
  float inner = smoothstep(.0,.1,min(dist.x,dist.y));
  if(rock<.5 && ground<.5){
    // Very slow wind shear along the painted wisps. The broad shape stays
    // rigid, and both harmonics meet at the loop boundary.
    vec2 grad = vec2(
      sin(st.y*17.+t) + .37*cos(st.x*28.-t*2.),
      .34*sin(st.x*18.+t) + .22*sin(st.y*25.-t)
    );
    uv += motion.z*inner*(grad+.15*sin(uv.yx*52.+2.*t));
    uv.x += motion.y*(uv.y-.42)*cos(t)*inner;
  }
  vec4 ink = ground>.5 ? bedInk(world) : texture2D(tex,uv,-.29-.34*rock);
  vec3 pigment = ink.rgb / max(ink.a,.0005);
  float l = dot(pigment, vec3(.245,.675,.08));
  float light = smoothstep(.44,.96,l);
  vec3 color;
  if(rock>.5){
    vec3 haze = mix(vec3(.41,.66,.86),vec3(.76,.885,.945),smoothstep(.25,.76,l));
    color = mix(pigment*weather.y, haze, weather.x*(1.17-.37*st.y));
    color += vec3(.07,.11,.13)*(1.-smoothstep(.15,.72,st.y));
  } else {
    // Remap neutral oil greys into reflected light from the blue sky.
    vec3 blue = mix(vec3(.051,.112,.229),vec3(.313,.517,.711),smoothstep(.068,.54,l));
    vec3 milk = mix(blue, vec3(1.,.997,1.),smoothstep(.405,.978,l));
    color = mix(pigment,milk,weather.z*mix(1.,.53,light));
    color *= weather.y;
    color += vec3(.021,.005,.011)*(1.-light);
    color += vec3(.01,.061,.093) * (1.-light)*smoothstep(.05,.42,l);
    color *= mix(vec3(.67,.804,.91),vec3(1.),smoothstep(.04,.83,st.y));
    color += vec3(.04,.021,.008)*light;
    // Distance lowers local contrast while preserving the white rims.
    vec3 mist = mix(vec3(.47,.675,.848),vec3(.968,.984,1.),smoothstep(.272,.905,l));
    float fog = weather.x * (1.12-.28*st.y);
    color = mix(color,mist,fog);
    color = mix(color,vec3(.61,.814,.937),weather.w*(1.-smoothstep(.0,.48,st.y)));
    color += detail * vec3(.033,.023,.012)*light*(1.-.54*st.x);
    // Roll the extreme highlights into white without clipping a whole cloud face.
    vec3 hi=max(vec3(0.),color-.845);
    color=min(color,vec3(.845))+.154*(1.-exp(-hi*6.5));
  }
  float border=min(dist.x,dist.y);
  float line = guides*(1.-smoothstep(.45,1.6,border/max(fwidth(border),.0001)));
  float a = ink.a * smoothstep(0.,.009,border);
  if(ground>.5){
    float depth=cameraPosition.z-world.z;
    float air=smoothstep(46.,155.,depth);
    color=mix(color,vec3(.57,.754,.914),.72*air);
    a*=1.-smoothstep(97.,162.,depth);
    // World-space span markers make the perspective of the floor legible.
    vec2 ticks = fract(vec2(world.x/12.,world.z/12.));
    vec2 grid = min(ticks,1.-ticks)/max(fwidth(vec2(world.xz/12.)),vec2(.0001));
    line=guides*(1.-smoothstep(.3,1.03,min(grid.x,grid.y)))*(1.-air);
  }
  color = mix(color,vec3(1.,.828,.39),line);
  color += vec3(.12,.081,.02)*focus*ink.a;
  gl_FragColor = vec4(color,max(a,line)*amount);
}`
const quadVS = `
varying vec2 viewUV;
uniform float aspect;
void main(){
  viewUV = position.xy * vec2(aspect,1.);
  gl_Position = vec4(position.xy*2.,.999,1.);
}`
const skyFS = `
varying vec2 viewUV;
uniform float horizon;
void main(){
  vec2 p = viewUV;
  float h = p.y - horizon;
  float v = h + .023*p.x;
  vec3 top = mix(vec3(.095,.221,.465),vec3(.047,.109,.25),smoothstep(.265,.595,v));
  vec3 middle = mix(vec3(.29,.652,.836),vec3(.091,.328,.63),smoothstep(.039,.256,v));
  vec3 c = mix(middle,top,smoothstep(.095,.416,v));
  c = mix(vec3(.783,.89,.975),c,smoothstep(-.035,.131,v));
  c = mix(vec3(.09,.168,.303),c,smoothstep(-.227,-.027,h));
  float west = exp(-pow(abs(p.x+.15),2.)*5.);
  c += vec3(.165,.099,.077)*west*exp(-abs(h-.04)*8.);
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  gl_FragColor=vec4(c+.003*(noise-.5),1.);
}`
const glowFS = `
varying vec2 viewUV;
uniform float phase,detail;
void main(){
  vec2 p=viewUV;
  vec2 q=p-vec2(-.66,.86);
  float theta=atan(q.x,-q.y);
  // Soft airlight, with broad patches of shadow cast through the high clouds.
  float ray = .5+.26*sin(17.*theta+.12*sin(phase))+.16*sin(29.*theta)+.08*cos(67.*theta);
  float focus = exp(-dot(q,q)*2.24);
  float a=focus*.052+ray*.047*exp(-pow(abs(theta-.53)*4.,2.))*(1.-smoothstep(.47,1.33,length(q)));
  gl_FragColor=vec4(1.,.88,.73,a*detail);
}`

export async function makeSky(scene, camera) {
  const cards = []
  let state = 765213
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
  function place(layer, id, x, y, width, depth, props = {}) {
    cards.push({ layer, id, x, y, width, depth, seed: rand() * TAU, ...props })
  }
  compose(place)
  const names = [...new Set(cards.map((c) => c.id))]
  const loader = new T.TextureLoader()
  const textures = new Map(
    await Promise.all(
      names.map(async (id) => {
        const t = await loader.loadAsync(src(id))
        t.premultiplyAlpha = true
        return [id, t]
      }),
    ),
  )
  const common = {
    phase: { value: 0 },
    detail: { value: 1 },
    horizon: { value: HORIZON },
    aspect: { value: 1 },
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
  }
  overlay(skyFS, -10000, T.NoBlending)
  overlay(glowFS, 10000, T.AdditiveBlending)
  const plane = new T.PlaneGeometry(1, 1, 12, 3)
  const p = plane.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, -0.082 * p.getX(i) ** 2)

  // Two consecutive stretches cover the foreground and the vanishing
  // point. Artists place each formation only once in the track.
  const rounded = new T.PlaneGeometry(1, 1, 32, 24)
  const instances = []
  for (const c of cards) {
    const tex = textures.get(c.id)
    const {
      x,
      y,
      width,
      height,
      depth,
      angle = 0,
      island = false,
      mist = 0.065,
      gain = 1,
      cool = 0.44,
      fog = 0,
      shear = 0.007,
      flow = 0.00145,
      seed,
      alongTrack,
      tilt = 0,
    } = c
    const unit = alongTrack ? 1 : depth
    for (let segment = 0; segment < (alongTrack && !c.landmark ? 2 : 1); segment++) {
      const relief = alongTrack && !island && height > 12 ? 0.067 : 0
      const uniforms = {
        ...common,
        relief: { value: relief },
        undercoat: { value: textures.get('rift') },
        ground: { value: +!!c.ground },
        trackLength: { value: TRACK },
        tex: { value: tex },
        amount: { value: 1 },
        guides: { value: 0 },
        focus: { value: 0 },
        rock: { value: +island },
        weather: { value: new T.Vector4(mist, gain, cool, fog) },
        motion: { value: new T.Vector3(seed, shear, flow) },
      }
      const material = new T.ShaderMaterial({
        vertexShader: planeVS,
        fragmentShader: paintFS,
        uniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      })
      const mesh = new T.Mesh(c.ground ? quad : relief ? rounded : plane, material)
      mesh.scale.set(width * unit, height * unit, width * unit)
      mesh.rotation.set(-tilt, 0, angle, 'ZXY')
      mesh.position.set(x * unit, alongTrack ? y : (y - HORIZON) * unit, -depth)
      if (c.ground) {
        mesh.rotation.set(-Math.PI / 2, 0, 0)
        mesh.scale.set(560, 240, 1)
      }
      mesh.frustumCulled = false
      scene.add(mesh)
      instances.push({ c, unit, segment, mesh, uniforms, mist, r: 0.55 * Math.hypot(width, height) * unit })
    }
  }
  const birds = flock(scene)
  // The lens follows a shallow S-curve. The orientation and field of view
  // stay fixed. Only translation of the camera creates the travel parallax.
  function update(time, journey, stage, outline, solo) {
    const t = time / 60,
      s = (journey / 60 + 0.1) % 1,
      a = TAU * s
    const distance = s * TRACK
    const x = 2.7 * Math.sin(a) - 0.68 * Math.sin(2 * a),
      y = 0.58 * Math.sin(a - 0.27)
    camera.position.set(x, y, -distance)
    const detail = smooth(stage, 5, 6)
    common.aspect.value = camera.aspect
    common.detail.value = detail
    common.phase.value = t * TAU
    for (const { c, unit, mesh, uniforms, segment, mist, r } of instances) {
      const { id, layer, alongTrack, depth, opacity = 1, wind = 0, seed } = c
      let z = depth,
        sort = depth
      if (c.ground) {
        mesh.position.set(0, -22, camera.position.z - 120)
      } else if (alongTrack) {
        const d = ((depth - distance + TRACK * 2) % TRACK) + segment * TRACK
        // Use true distances on the near stretch. Beyond it, recede
        // smoothly to the vanishing point. Unique islands get one stretch.
        // Sort by station so the painted overlaps stay stable at the join.
        const delta = Math.max(0, d - (c.landmark ? TRACK * 0.604 : TRACK))
        const span = TRACK * (c.landmark ? 1 : 2)
        z = d + (delta * delta) / Math.max(0.001, span - d)
        sort = d
        uniforms.weather.value.x = mist + (1 - mist) * (c.island ? 0.981 : 0.854) * smooth(z, 42, 147)
        mesh.position.z = camera.position.z - z
      } else {
        mesh.position.z = camera.position.z - depth
      }
      mesh.position.x = unit * (c.x + wind * Math.sin(t * TAU + seed))
      const hit = solo === id
      mesh.renderOrder = (hit ? 5000 : 0) + (alongTrack ? -10 * sort : -2500 - depth)
      mesh.visible =
        stage > layer - 1 &&
        z > 0.21 &&
        z < 120000 &&
        Math.abs(mesh.position.x - x) < (z + r * 0.3) * camera.aspect * 0.5 + r &&
        Math.abs(mesh.position.y - y + HORIZON * z) < 0.5 * z + r * 1.2
      if (!mesh.visible) continue
      // The flight does not modulate alpha. Only the inspector changes it.
      const strength = smooth(stage, layer - 1, layer) * opacity
      uniforms.amount.value = hit ? Math.sqrt(strength) : strength * (solo ? 0.104 : 1)
      const current = !solo && outline && layer === Math.ceil(stage) && !c.island
      const guide = hit ? 1 : current ? 0.93 : 0
      uniforms.guides.value = alongTrack ? guide * (1 - smooth(z, 96, 182)) : guide
      uniforms.focus.value = +hit
    }
    birds(t, solo ? 0 : detail, camera.position)
  }
  return { cards, update }
}
