import * as T from 'three'

export const { sin, cos, PI, min, max, hypot, floor, abs, sqrt } = Math
export const clamp = T.MathUtils.clamp
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const rng = random(447788)
export function tint(color, brightness) {
  return new T.Color(color).multiplyScalar(brightness)
}

// The terrain atlas is drawn at native pixel scale, with a gutter around every tile.
const tileSize = 16,
  cell = 20,
  size = cell * 8
const atlas = document.createElement('canvas')
atlas.width = atlas.height = size
const context = atlas.getContext('2d')
const tiles = {}
function tile(name, painter) {
  const id = Object.keys(tiles).length
  const x0 = (id % 8) * cell + 2,
    y0 = floor(id / 8) * cell + 2
  tiles[name] = [x0 / size, 1 - (y0 + tileSize) / size]
  const set = (x, y, w, h, c) => {
    context.fillStyle = c
    context.fillRect(x0 + x, y0 + y, w, h)
  }
  context.save()
  context.beginPath()
  context.rect(x0, y0, 16, 16)
  context.clip()
  painter(set)
  context.restore()
  for (let i = 1; i <= 2; i++) {
    context.drawImage(atlas, x0, y0, 1, 16, x0 - i, y0, 1, 16)
    context.drawImage(atlas, x0 + 15, y0, 1, 16, x0 + 15 + i, y0, 1, 16)
    context.drawImage(atlas, x0 - 2, y0, 20, 1, x0 - 2, y0 - i, 20, 1)
    context.drawImage(atlas, x0 - 2, y0 + 15, 20, 1, x0 - 2, y0 + 15 + i, 20, 1)
  }
}
function dapple(set, base, colors, count, w = 3, h = 2, low = 0, high = 16) {
  if (base) set(0, 0, 16, 16, base)
  for (let i = 0; i < count; i++) {
    set(
      floor(rng() * 16),
      low + floor(rng() * (high - low)),
      1 + floor(rng() * w),
      1 + floor(rng() * h),
      colors[floor(rng() * colors.length)],
    )
  }
}
tile('white', (p) => p(0, 0, 16, 16, 'white'))
const grass = ['#89bb45', '#91c44a', '#9ccd59', '#74ad41', '#7fba4b', '#a6ce58']
const dirt = ['#955435', '#ae673d', '#bf8152', '#875033', '#a8673f', '#b37349']
for (let i = 0; i < 4; i++) {
  tile('grass' + i, (p) => dapple(p, '#8abe45', grass, 50, 3, 2))
  tile('trail' + i, (p) => {
    dapple(p, '#cf9559', ['#d29a5b', '#ba814f', '#ce8e51', '#daa365', '#e4ad67', '#bd8046'], 43)
    dapple(p, null, ['#9e6940', '#efbf7a'], 6, 2, 1)
  })
  tile('soil' + i, (p) => {
    dapple(p, '#a5643f', dirt, 66)
    for (let x = 0; x < 16; ) {
      const h = 3 + floor(rng() * 4),
        w = 2 + floor(rng() * 3)
      p(x, 0, w, h + 1, '#754634')
      p(x, 0, w, h, '#5c9139')
      p(x, 0, w, h - 1, grass[floor(rng() * grass.length)])
      x += w
    }
    dapple(p, null, grass, 16, 2, 2, 0, 3)
  })
  tile('rock' + i, (p) => {
    dapple(p, '#93939a', ['#999a9f', '#a6a5a5', '#878a90', '#91959a', '#83858f', '#9d9da4'], 32, 6, 4)
    dapple(p, null, ['#797e88', '#83858c', '#abacaf', '#99999f'], 19, 3, 2)
  })
}
tile('dirt', (p) => dapple(p, '#aa6741', dirt, 64, 4, 2))
tile('leaf', (p) => dapple(p, '#fafafa', ['#fff', '#eaeaea', '#dfdfdf', '#efefef'], 50, 3, 3))
tile('bark', (p) =>
  dapple(p, '#72432a', ['#643823', '#8e5133', '#5e3424', '#965838', '#75452c'], 46, 2, 10),
)
tile('timber', (p) => dapple(p, '#b06b39', ['#c47b41', '#a75f30', '#8a4d2d', '#ba7539'], 22, 12, 2))
tile('post', (p) => dapple(p, '#a36534', ['#b57540', '#995229', '#84412b', '#be7940'], 26, 2, 13))
tile('ore', (p) => {
  dapple(p, '#575364', ['#656174', '#443f52', '#716b78', '#505063', '#5e5d68'], 32, 5, 4)
  for (const [x, y] of [
    [3, 2],
    [11, 3],
    [6, 7],
    [2, 12],
    [12, 11],
    [9, 14],
  ]) {
    p(x - 1, y - 1, 4, 4, '#413446')
    p(x, y, 3, 2, '#bb1833')
    p(x, y, 2, 2, '#ff3930')
    p(x, y, 1, 1, '#ffb16e')
  }
})
tile('blade', (p) => {
  for (let i = 0; i < 8; i++) {
    const y = 3 + floor(rng() * 11)
    p(i * 2, y, 2, 16 - y, i % 2 ? '#88b835' : '#75a932')
    p(i * 2, y, 2, 3, '#b3d84a')
    p(i * 2 + 1, y - 2, 1, 2, '#c6e05b')
  }
})
tile('moss', (p) => {
  dapple(p, '#86b843', ['#73aa36', '#639637', '#9ac54e', '#7bb53d'], 68, 3, 3)
  dapple(p, null, ['#b9d962', '#609135', '#a1cc4f', '#547f32'], 52, 1, 2)
})
const map = new T.CanvasTexture(atlas)
map.colorSpace = T.SRGBColorSpace
map.magFilter = T.NearestFilter
map.minFilter = T.NearestMipmapLinearFilter
map.anisotropy = 4
export const solidMat = new T.MeshLambertMaterial({ map, vertexColors: true, flatShading: true })
export const lightMat = new T.MeshBasicMaterial({ map, vertexColors: true })
export const grassMat = new T.MeshLambertMaterial({
  map,
  vertexColors: true,
  side: T.DoubleSide,
  alphaTest: 0.45,
})

// Each face has an outward normal and local horizontal/vertical axes.
const faces = [
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, -1],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [-1, 0, 0],
    [0, 1, 0],
  ],
]
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]
const white = new T.Color(0xffffff)
const c = new T.Color()
export class Batch {
  positions = []
  normals = []
  uvs = []
  colors = []
  indices = []
  face(center, lengths, side, color, tex = 'white', ao) {
    const [n, u, v] = faces[side]
    const [s, t] = tiles[tex]
    const offset = this.positions.length / 3
    c.set(color ?? white)
    for (let i = 0; i < 4; i++) {
      const [a, b] = corners[i]
      for (let j = 0; j < 3; j++)
        this.positions.push(center[j] + lengths[j] * (n[j] + u[j] * a + v[j] * b) * 0.5)
      this.normals.push(...n)
      this.uvs.push(s + ((a + 1) * 8) / size, t + ((b + 1) * 8) / size)
      const k = ao ? ao[i] : 1
      this.colors.push(c.r * k, c.g * k, c.b * k)
    }
    this.indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  box(x, y, z, w, h, d, color, tex = 'white', shade = 1) {
    for (let i = 0; i < 6; i++)
      this.face(
        [x, y, z],
        [w, h, d],
        i,
        color,
        tex,
        i === 2 ? null : i === 3 ? [shade, shade, shade, shade] : [shade, shade, 1, 1],
      )
    return this
  }
  mesh(parent, mat = solidMat, shadow = true) {
    const geo = new T.BufferGeometry()
    for (const [key, arr, n] of [
      ['position', this.positions, 3],
      ['normal', this.normals, 3],
      ['color', this.colors, 3],
      ['uv', this.uvs, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    geo.setIndex(this.indices)
    const obj = new T.Mesh(geo, mat)
    obj.castShadow = shadow
    obj.receiveShadow = mat !== lightMat
    parent.add(obj)
    return obj
  }
}
const shadeCanvas = document.createElement('canvas')
shadeCanvas.width = shadeCanvas.height = 64
const shCtx = shadeCanvas.getContext('2d')
const radial = shCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
radial.addColorStop(0, '#fff')
radial.addColorStop(0.46, '#ffffffa0')
radial.addColorStop(1, '#ffffff00')
shCtx.fillStyle = radial
shCtx.fillRect(0, 0, 64, 64)
const softMap = new T.CanvasTexture(shadeCanvas)
const plane = new T.PlaneGeometry()
export function shadow(parent, x, y, z, w, d, opacity = 0.49) {
  const mesh = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      color: 0x1a1529,
      map: softMap,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -PI / 2
  mesh.position.set(x, y + 0.012, z)
  mesh.scale.set(w, d, 1)
  parent.add(mesh)
  return mesh
}
export function glow(parent, x, y, z, size, color, opacity) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: softMap,
      color,
      opacity,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  )
  sprite.position.set(x, y, z)
  sprite.scale.setScalar(size)
  parent.add(sprite)
  return sprite
}
