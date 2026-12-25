import fs from 'node:fs'
/** Read a 16-bit mono or stereo WAV file into floats. */
export function readWav(file) {
  const b = fs.readFileSync(file)
  let p = 12
  let fmt
  while (p < b.length - 8) {
    const id = b.toString('ascii', p, p + 4)
    const n = b.readUInt32LE(p + 4)
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(p + 10), fs: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) }
    if (id === 'data') {
      const count = Math.floor(Math.min(n, b.length - p - 8) / 2 / fmt.ch)
      const x = new Float32Array(count)
      for (let i = 0; i < count; i++) x[i] = b.readInt16LE(p + 8 + i * 2 * fmt.ch) / 32768
      return { x, fs: fmt.fs }
    }
    p += 8 + n + (n & 1)
  }
  throw new Error('no audio in ' + file)
}
export function wavBytes(x, fs) {
  const b = Buffer.alloc(44 + x.length * 2)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + x.length * 2, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(fs, 24)
  b.writeUInt32LE(fs * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(x.length * 2, 40)
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2)
  return b
}
