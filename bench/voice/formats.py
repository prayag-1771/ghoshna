"""Makes the two recording types browsers send: webm/opus (Chrome, Android) and mp4/aac (iPhone).
Usage: python bench/voice/formats.py in.wav out.webm out.m4a [noise.wav decibels]"""
import subprocess
import sys

import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def run(*args):
    subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", *args], check=True)


def main():
    voice, webm, m4a, *rest = sys.argv[1:]
    given = ["-i", voice]
    mix = []
    if rest:
        noise, gain = rest
        given += ["-stream_loop", "-1", "-i", noise]
        mix = ["-filter_complex", f"[1:a]volume={gain}dB[n];[0:a][n]amix=inputs=2:duration=first:normalize=0"]
    run(*given, *mix, "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "32k", webm)
    run(*given, *mix, "-ac", "1", "-ar", "44100", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", m4a)


main()
