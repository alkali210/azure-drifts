import * as T from 'three'
import { TRACK } from './scenery.js'

// Positive azimuth points to starboard. The sun stays fixed in the
// valley frame, even on the model turntable or when looking astern.
export const noon = { azimuth: -30, elevation: 18 }
export function setSun(direction, { azimuth, elevation }) {
  const angle = Math.PI / 180
  return direction.setFromSphericalCoords(1, (90 - elevation) * angle, (180 - azimuth) * angle)
}

// Box passes, transposing on the way, approximate a broad Gaussian.
// Filter colour times coverage and coverage separately so a hole in a
// painting cannot become a dark line in the lighting.
function blur(src, w, h, r) {
  const dst = new Float32Array(src.length),
    temp = new Float32Array(src.length)
  function rows(a, b, width, height) {
    for (let y = 0; y < height; y++) {
      const offset = y * width
      let sum = 0
      for (let j = -r; j <= r; j++) sum += a[offset + Math.max(0, j)]
      for (let x = 0; x < width; x++) {
        b[x * height + y] = sum / (r * 2 + 1)
        sum += a[offset + Math.min(width - 1, x + r + 1)] - a[offset + Math.max(0, x - r)]
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    rows(i ? dst : src, temp, w, h)
    rows(temp, dst, h, w)
  }
  return dst
}

const saturate = (x) => Math.max(0, Math.min(1, x))
// Tiny isolated flecks on a cumulus matte become blurry disks at flight
// distance. Measure connected paint at the scale used for lighting, keeping
// narrow strokes attached to a larger cloud. Wisps use their original map.
function rejectSpecks(alpha, lum, w, h) {
  const mark = new Uint8Array(w * h),
    queue = new Uint32Array(w * h)
  for (let start = 0; start < mark.length; start++) {
    if (mark[start] || alpha[start] < 0.075) continue
    let n = 1
    mark[start] = 1
    queue[0] = start
    for (let k = 0; k < n; k++) {
      const i = queue[k],
        x = i % w
      const left = x ? 1 : 0,
        right = x + 1 < w ? 1 : 0
      for (let row = i >= w ? i - w : i; row <= i + w && row < mark.length; row += w) {
        for (let j = row - left; j <= row + right; j++) {
          if (mark[j] === 0 && alpha[j] >= 0.075) {
            mark[j] = 1
            queue[n++] = j
          }
        }
      }
    }
    if (n < 0.00085 * w * h) {
      for (let k = 0; k < n; k++) alpha[queue[k]] = lum[queue[k]] = 0
    }
  }
}
export function separateLight(image, bank) {
  const canvas = document.createElement('canvas')
  const s = 288 / Math.max(image.width, image.height)
  const w = (canvas.width = Math.max(48, Math.round(image.width * s)))
  const h = (canvas.height = Math.max(48, Math.round(image.height * s)))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, w, h)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const alpha = new Float32Array(w * h),
    lum = new Float32Array(w * h)
  for (let i = 0, k = 0; i < alpha.length; i++, k += 4) {
    const a = (alpha[i] = pixels[k + 3] / 255)
    lum[i] = (a * (0.245 * pixels[k] + 0.675 * pixels[k + 1] + 0.08 * pixels[k + 2])) / 255
  }
  if (bank) rejectSpecks(alpha, lum, w, h)
  const radius = Math.round(0.047 * Math.min(w, h))
  const loA = blur(alpha, w, h, radius),
    loL = blur(lum, w, h, radius)
  const midA = blur(alpha, w, h, 2),
    midL = blur(lum, w, h, 2)
  const data = new Uint8Array(w * h * 4)
  for (let i = 0; i < alpha.length; i++) {
    const base = loA[i] > 0.001 ? loL[i] / loA[i] : 0.65
    const ridge = midL[i] - midA[i] * base
    data[i * 4] = 255 * saturate(base)
    // No painted highlight is intrinsically sunlit. Broad strokes only
    // describe relief. Fine strokes stay in the original paint texture.
    midL[i] = 0.7 * midA[i] + 0.31 * loA[i] + 0.67 * ridge
    data[i * 4 + 3] = 255 * saturate(0.77 * midA[i] + 0.23 * loA[i])
  }
  for (let i = 0; i < alpha.length; i++) {
    const dx = i % w === 0 || i % w === w - 1 ? 0 : midL[i - 1] - midL[i + 1]
    const dy = i < w || i >= w * (h - 1) ? 0 : midL[i + w] - midL[i - w]
    data[i * 4 + 1] = Math.round(255 * saturate(0.5 + 2.95 * dx))
    data[i * 4 + 2] = Math.round(255 * saturate(0.5 + 2.95 * dy))
  }
  const map = new T.DataTexture(data, w, h)
  map.flipY = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// The repeat along Z is part of the physical layout, independent of the
// camera. A voxel is 0.75 world units across. One channel is reserved
// for the isolated cloud in the turntable.
const cell = 0.75,
  nx = 224,
  ny = 80,
  nz = TRACK / cell
const bottom = -27
const origin = new T.Vector3(-0.5 * nx * cell, bottom, 0)
const size = new T.Vector3(nx * cell, ny * cell, TRACK)

// Stamp the curved surface into the grid, extending its painted density
// inwards. Transparent gaps stay open to sunlight.
function stamp(field, c, form, map, isolated) {
  const { geometry, scale, rotation } = form
  const transform = new T.Matrix4().compose(
    new T.Vector3(c.x, c.y, -c.depth),
    new T.Quaternion().setFromEuler(rotation),
    scale,
  )
  const depth = c.island ? 0.18 * c.width : Math.min(4.5, 0.18 * c.width, 0.242 * c.height)
  const pad = c.core ? 0 : depth * 1.54
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const box = geometry.boundingBox.clone().applyMatrix4(transform).expandByScalar(pad)
  const lo = box.min
    .sub(origin)
    .divideScalar(cell)
    .floor()
    .max(new T.Vector3(1, 1, -Infinity))
  const hi = box.max
    .sub(origin)
    .divideScalar(cell)
    .ceil()
    .min(new T.Vector3(nx - 1, ny - 1, Infinity))
  const inv = transform.invert().elements
  const opacity = c.opacity ?? 1
  const { data, width: w, height: h } = map.image
  const { widthSegments: cols, heightSegments: rows } = geometry.parameters ?? {}
  const z = geometry.attributes.position.array
  for (let k = lo.z; k < hi.z; k++) {
    const Z = (k + 0.5) * cell
    const slab = (((k % nz) + nz) % nz) * ny
    for (let j = lo.y; j < hi.y; j++) {
      const Y = bottom + (j + 0.5) * cell
      const start = (slab + j) * nx
      const x0 = inv[4] * Y + inv[8] * Z + inv[12],
        y0 = inv[5] * Y + inv[9] * Z + inv[13],
        z0 = inv[6] * Y + inv[10] * Z + inv[14]
      for (let i = lo.x; i < hi.x; i++) {
        const X = origin.x + (i + 0.5) * cell
        const x = inv[0] * X + x0,
          y = inv[1] * X + y0,
          d = inv[2] * X + z0
        if (Math.abs(x) >= 0.5 || Math.abs(y) >= 0.5) continue
        let a
        if (c.core) {
          a = saturate((0.277 - x * x - y * y - d * d) * 6.5)
        } else if (c.island) {
          const v = ((y + 0.035) * c.width) / c.height
          a = saturate((0.94 - 5.7 * x * x - 11.5 * v * v - 25 * d * d) * 2)
        } else {
          const u = x + 0.5,
            v = 0.5 - y
          const m = data[(((v * h) | 0) * w + ((u * w) | 0)) * 4 + 3] / 255
          if (m < 0.025) continue
          const col = (u * cols) | 0,
            row = (v * rows) | 0
          const fx = u * cols - col,
            fy = v * rows - row
          const p = 3 * (row * (cols + 1) + col) + 2,
            q = p + 3 * (cols + 1)
          const height = (z[p] * (1 - fx) + z[p + 3] * fx) * (1 - fy) + (z[q] * (1 - fx) + z[q + 3] * fx) * fy
          const dz = ((d - height) * scale.z) / depth + 0.464
          a = m * m * saturate(1 - dz * dz) * opacity
        }
        if (a <= 0) continue
        const offset = 4 * (start + i)
        const pos = offset + Number(!!c.island)
        field[pos] += Math.round((255 - field[pos]) * a)
        if (isolated) field[offset + 3] += Math.round((255 - field[offset + 3]) * a)
      }
    }
  }
}

export function lightingVolume(forms, maps, mainBank) {
  const data = new Uint8Array(nx * ny * nz * 4)
  for (const [c, form] of forms) {
    if (!c.alongTrack || c.height < 2.45 || (c.opacity ?? 1) < 0.42) continue
    stamp(data, c, form, maps.get(c.id), c.formation === mainBank.formation)
  }
  // Sky visibility is less directional than the solar beam. Use a
  // softened vertical column of density for the diffuse component.
  for (let k = 0; k < nz; k++)
    for (let i = 0; i < nx; i++) {
      let depth = 0
      for (let j = ny - 1; j >= 0; j--) {
        const p = 4 * ((k * ny + j) * nx + i)
        depth += (data[p] / 255) * cell
        data[p + 2] = Math.round(255 * (1 - Math.exp(-depth * 0.162)))
      }
    }
  const grid = new T.Data3DTexture(data, nx, ny, nz)
  grid.wrapR = T.RepeatWrapping
  grid.format = T.RGBAFormat
  grid.generateMipmaps = true
  grid.minFilter = T.LinearMipmapLinearFilter
  grid.magFilter = T.LinearFilter
  grid.needsUpdate = true
  return {
    vapour: { value: grid },
    gridOrigin: { value: origin },
    gridScale: { value: new T.Vector3(1, 1, 1).divide(size) },
  }
}

// WebGL 2 can sample a 3D texture in a shader. To update all slices
// with one draw, the light response is rendered into a tiled 2D atlas.
// Sampling interpolates between the two neighbouring Z slices.
const tiles = 8
export const sunlightGLSL = `
uniform sampler2D exposureMap;
uniform vec3 gridOrigin,gridScale;
const vec3 cells=vec3(${nx}.,${ny}.,${nz}.);
const vec2 tiles=vec2(${tiles}.,${nz / tiles}.);
vec2 atlasUV(vec2 xy,float z){
  float row=floor(z/tiles.x);
  return (vec2(z-row*tiles.x,row)+xy)/tiles;
}
vec4 exposureAt(vec3 q){
  vec2 edge=.5/cells.xy;
  vec2 uv=clamp(q.xy,edge,1.-edge);
  float z=fract(q.z)*cells.z-.5;
  float z1=mod(floor(z),cells.z),z2=mod(z1+1.,cells.z);
  vec4 a=textureLod(exposureMap,atlasUV(uv,z1),0.);
  vec4 b=textureLod(exposureMap,atlasUV(uv,z2),0.);
  return mix(a,b,fract(z));
}
`

export function lightAtlas(renderer, volume, sun, lamps) {
  const rt = new T.WebGLRenderTarget(nx * tiles, ny * (nz / tiles), { depthBuffer: false })
  const material = new T.ShaderMaterial({
    uniforms: { ...volume, sun },
    vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader: `
      uniform highp sampler3D vapour;
      uniform vec3 sun,gridScale;
      void main(){
        vec2 tile=gl_FragCoord.xy/vec2(${nx}.,${ny}.);
        float z=dot(floor(tile),vec2(1.,${tiles}.));
        vec3 q=vec3(fract(tile),(z+.5)/${nz}.);
        vec3 stepDir=sun*gridScale;
        // Integrate Beer-Lambert extinction. The footprint grows with
        // distance, giving sunlight a soft penumbra across the valley.
        vec3 d=vec3(0.);
        float t=.49,ds=.683;
        for(int i=0;i<22;i++){
          vec3 p=q+stepDir*t;
          if(p.y>=1.)break;
          vec4 m=textureLod(vapour,p,max(.0,log2(ds*.97)));
          d+=ds*vec3(m.r+2.52*m.g,m.r,m.a);
          t+=ds*1.061;
          ds*=1.139;
        }
        // Red for clouds, green for terrain (which casts its own precise
        // shadows), blue for the isolated cloud, alpha for the open sky.
        float sky=textureLod(vapour,q,1.55).b;
        gl_FragColor=vec4(exp(-.198*d),1.-sky);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const scene = new T.Scene()
  const quad = new T.Mesh(new T.PlaneGeometry(), material)
  quad.frustumCulled = false
  scene.add(quad)
  const camera = new T.Camera()
  const bake = () => {
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
  }
  lamps.push(bake)
  renderer.domElement.addEventListener('webglcontextrestored', bake)
  bake()
  return { value: rt.texture }
}
