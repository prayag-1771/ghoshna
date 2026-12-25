// Small helpers around ffmpeg for the recordings and the hearing test. The program itself comes with Python's imageio_ffmpeg.
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
let program = process.env.FFMPEG ?? ''
const ffmpegPath = () => (program ||= execFileSync('python', ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).trim())

/** Runs ffmpeg and returns what it reports. */
export async function ffmpeg(...args: string[]) {
  const { stderr } = await run(ffmpegPath(), ['-hide_banner', '-nostdin', '-y', ...args], { maxBuffer: 1 << 26 })
  return stderr
}

export async function secondsOf(file: string) {
  const out = await ffmpeg('-i', file, '-f', 'null', '-')
  const [, h, m, s] = /time=(\d+):(\d+):([\d.]+)(?![\s\S]*time=)/.exec(out)!
  return Number(h) * 3600 + Number(m) * 60 + Number(s)
}

/** Average loudness in decibels below full scale. */
export async function levelOf(file: string) {
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(await ffmpeg('-i', file, '-af', 'volumedetect', '-f', 'null', '-'))![1])
}

/** Cuts the silence at both ends, brings every voice to the same loudness, and writes a small mp3. */
export async function finish(from: string, to: string) {
  const cut = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.06'
  const clean = `${cut},areverse,${cut},areverse,highpass=f=90`
  const heard = /\{[\s\S]*\}/.exec(await ffmpeg('-i', from, '-af', `${clean},loudnorm=I=-15:TP=-1.5:LRA=7:print_format=json`, '-f', 'null', '-'))![0]
  const m = JSON.parse(heard) as Record<string, string>
  const level = `loudnorm=I=-15:TP=-1.5:LRA=7:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
  await ffmpeg('-i', from, '-af', `${clean},${level}`, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', to)
}
