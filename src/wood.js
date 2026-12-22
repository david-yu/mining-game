import { Batch } from './blocks.js'

export const logsPerTree = 10

export function planks() {
  const b = new Batch()
  for (let i = 0; i < 4; i++)
    b.box(0, 0.125 + 0.25 * i, 0, 0.997, 0.244, 0.997, i % 2 ? 0xffcf95 : 0xffe7c0, 'timber', 0.78)
  return b
}

// Local +Z faces the doorway, using the same floor plan as the lookout.
export function cabin() {
  const b = new Batch(),
    frame = 0x613626,
    trim = 0x472525
  for (let i = -4; i <= 4; i++) b.box(0, 0.04, i * 0.35, 3.15, 0.08, 0.345, 0xffcf9e, 'timber')
  for (let row = 0; row < 9; row++) {
    const y = 0.158 + row * 0.31
    const oak = row % 2 ? 0xffebc3 : 0xffd29a
    b.box(0, y, -1.43, 3.11, 0.306, 0.29, oak, 'timber', 0.77)
    if (row === 8) b.box(0, y, 1.43, 3.11, 0.306, 0.29, oak, 'timber')
    for (const s of [-1, 1]) {
      b.box(s * 1.16, y, 1.43, 0.78, 0.306, 0.29, oak, 'timber', 0.77)
      if (row < 3 || row > 6) b.box(s * 1.43, y, 0, 0.3, 0.306, 2.62, oak, 'timber', 0.77)
      else for (const k of [-1, 1]) b.box(s * 1.43, y, k * 0.99, 0.3, 0.306, 0.71, oak, 'timber', 0.77)
    }
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      b.box(s * 1.46, 1.39, k * 1.46, 0.371, 2.78, 0.371, 0xebbb96, 'bark', 0.64)
        .box(s * 1.46, 0.17, k * 1.46, 0.423, 0.34, 0.423, 0xc1a8a3, 'rock2')
        .box(s * 1.48, 1.544, k * 0.656, 0.32, 1.34, 0.112, frame)
        .box(s * 1.48, 1.544 + k * 0.64, 0, 0.38, 0.13, 1.5, frame)
    }
    b.box(s * 1.435, 1.54, 0, 0.09, 1.27, 1.3, 0xffc65a)
      .box(s * 1.46, 1.54, 0, 0.215, 0.08, 1.29, frame)
      .box(s * 1.46, 1.54, 0, 0.215, 1.3, 0.08, frame)
      .box(s * 0.78, 1.25, 1.51, 0.149, 2.5, 0.304, frame)
      .box(s * 1.119, 1.88, 1.695, 0.205, 0.34, 0.205, 0xffed83)
      .box(s * 1.119, 2.074, 1.695, 0.285, 0.084, 0.285, trim)
      .box(s * 1.119, 1.68, 1.695, 0.245, 0.074, 0.245, trim)
    // Overlapping rows of terracotta shingles, with darker fascia.
    for (let row = 0; row < 6; row++) {
      const u = 1.666 - row * 0.308,
        y = 2.81 + row * 0.27
      b.box(s * u, y - 0.11, 0, 0.422, 0.21, 3.85, trim)
        .box(s * u, y + 0.04, 0, 0.427, 0.181, 3.93, row % 2 ? 0xa83525 : 0xb83e28, 'leaf')
        .box(s * u, y + 0.133, 0, 0.422, 0.051, 3.95, 0xe76036)
        .box(0, y - 0.063, s * 1.43, 2 * u, 0.273, 0.274, 0xf9c08b, 'timber', 0.85)
    }
  }
  b.box(0, 2.5, 1.545, 2.058, 0.197, 0.322, frame)
    .box(0, 2.676, 1.52, 3.53, 0.133, 0.34, trim)
    .box(0, 3.3, 1.622, 0.732, 0.766, 0.128, frame)
    .box(0, 3.3, 1.694, 0.56, 0.575, 0.049, 0xffcf5c)
    .box(0, 3.3, 1.73, 0.06, 0.594, 0.053, frame)
    .box(0, 3.3, 1.73, 0.56, 0.064, 0.053, frame)
    .box(0, 4.365, 0, 0.386, 0.22, 3.987, 0xd64a28)
    .box(1.076, 3.88, -0.811, 0.503, 1.625, 0.544, 0xc9b5af, 'rock3')
    .box(1.076, 4.637, -0.811, 0.645, 0.233, 0.669, 0x64504c)
    .box(1.076, 4.771, -0.811, 0.399, 0.045, 0.418, 0x262035)
    .box(0, 0.09, 0, 1.55, 0.025, 1.99, 0x922920)
    .box(0, 0.104, 0, 1.406, 0.01, 1.85, 0xe6ab48)
    .box(0, 0.111, 0, 1.241, 0.01, 1.69, 0xbb372a)
  return b
}
