#!/usr/bin/env python3
"""Synthesize TrimPulse's three original music beds with numpy.

Every sound is generated from sine/triangle waves and shaped noise in this
script, so the output is original and license-clean (CC0). Run with the worker
venv:  worker/.venv/bin/python scripts/make_music.py
"""
from __future__ import annotations

import os
import wave

import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "public", "music")

NOTE_OFFSETS = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}


def freq(note: str) -> float:
    name, octave = note[:-1], int(note[-1])
    semis = NOTE_OFFSETS[name] + (octave - 4) * 12 - 9  # A4 = 440
    return 440.0 * (2 ** (semis / 12))


def osc(kind: str, f: float, dur: float, amp: float, attack: float, release: float, detune: float = 0.0) -> np.ndarray:
    n = max(1, int(SR * dur))
    t = np.arange(n) / SR
    ff = f * (1 + detune)
    if kind == "sine":
        w = np.sin(2 * np.pi * ff * t)
    elif kind == "tri":
        w = 2 * np.abs(2 * ((ff * t) % 1.0) - 1.0) - 1.0
    elif kind == "saw":
        w = sum(np.sin(2 * np.pi * k * ff * t) / k for k in range(1, 6)) * 0.62
    elif kind == "bell":
        w = np.sin(2 * np.pi * ff * t) + 0.35 * np.sin(2 * np.pi * ff * 2.01 * t) * np.exp(-3 * t)
    else:
        raise ValueError(kind)
    env = np.ones(n)
    a = min(n, max(1, int(SR * attack)))
    r = min(n, max(1, int(SR * release)))
    env[:a] = np.linspace(0.0, 1.0, a) ** 1.4
    env[-r:] *= np.linspace(1.0, 0.0, r) ** 1.2
    return amp * w * env


def noise_burst(dur: float, amp: float, decay: float, rng: np.random.Generator, highpass: float = 0.0) -> np.ndarray:
    n = int(SR * dur)
    nz = rng.uniform(-1.0, 1.0, n)
    if highpass > 0:
        # First difference acts as a cheap high-pass for brighter hats.
        nz = np.diff(nz, prepend=0.0) * highpass
    env = np.exp(-np.arange(n) / (SR * decay))
    return amp * nz * env


def kick(amp: float, dur: float = 0.28) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 48.0 + 85.0 * np.exp(-t * 26.0)
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 12.0)
    return amp * np.sin(phase) * env


def add(buf: np.ndarray, sig: np.ndarray, at_sec: float, pan: float = 0.0) -> None:
    start = int(at_sec * SR)
    if start >= len(buf):
        return
    end = min(len(buf), start + len(sig))
    chunk = sig[: end - start]
    left = np.sqrt((1 - pan) / 2)
    right = np.sqrt((1 + pan) / 2)
    buf[start:end, 0] += chunk * left
    buf[start:end, 1] += chunk * right


def finish(buf: np.ndarray, name: str, peak: float = 0.72, fade_out: float = 1.2) -> None:
    peak_now = float(np.max(np.abs(buf))) or 1.0
    buf = buf * (peak / peak_now)
    n_fade_in = int(SR * 0.05)
    n_fade_out = int(SR * fade_out)
    buf[:n_fade_in] *= np.linspace(0, 1, n_fade_in)[:, None]
    buf[-n_fade_out:] *= np.linspace(1, 0, n_fade_out)[:, None] ** 1.3
    pcm = np.int16(np.clip(buf, -1, 1) * 32767)
    path = os.path.join(OUT_DIR, f"{name}.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"wrote {path} ({len(buf) / SR:.2f}s)")


def make_warm_pulse() -> None:
    rng = np.random.default_rng(7)
    bpm = 96.0
    beat = 60.0 / bpm
    bar = beat * 4
    bars = 16
    total = bars * bar + 0.4
    buf = np.zeros((int(total * SR), 2))
    chords = [
        (["C3", "G3", "E4", "B4"], "C2"),
        (["A2", "E3", "C4", "G4"], "A2"),
        (["F2", "C3", "A3", "E4"], "F2"),
        (["G2", "D3", "B3", "F4"], "G2"),
    ]
    for b in range(bars):
        chord_notes, bass = chords[(b // 4) % 4]
        t0 = b * bar
        # Rhodes-like keys: broken chord in eighths, soft and round.
        pattern = [0, 1, 2, 3, 2, 1, 2, 3]
        for e, idx in enumerate(pattern):
            note = chord_notes[idx]
            f = freq(note) * 2 if idx >= 2 else freq(note) * 2
            sig = osc("bell", f, beat * 0.95, 0.085, 0.008, 0.35) + 0.35 * osc("sine", f, beat * 0.95, 0.06, 0.01, 0.3)
            add(buf, sig, t0 + e * beat * 0.5, pan=(-0.35 if e % 2 == 0 else 0.35))
        # Warm pad underneath.
        for note in chord_notes:
            pad = osc("saw", freq(note), bar, 0.028, 0.35, 0.5, detune=0.003) + osc("sine", freq(note), bar, 0.03, 0.3, 0.5)
            add(buf, pad, t0, pan=0.0)
        # Bass on 1 and 3.
        for beat_i in (0, 2):
            bass_sig = osc("sine", freq(bass), beat * 1.6, 0.26, 0.01, 0.25) + osc("tri", freq(bass), beat * 1.6, 0.06, 0.01, 0.2)
            add(buf, bass_sig, t0 + beat_i * beat, pan=0.0)
        # Drums: soft kick, brushed snare, shaker.
        add(buf, kick(0.42), t0, 0.0)
        add(buf, kick(0.34), t0 + beat * 2, 0.0)
        add(buf, kick(0.2), t0 + beat * 2.5, 0.0)
        add(buf, noise_burst(0.16, 0.085, 0.045, rng, highpass=0.7), t0 + beat, 0.1)
        add(buf, noise_burst(0.16, 0.095, 0.05, rng, highpass=0.7), t0 + beat * 3, -0.1)
        for e in range(8):
            add(buf, noise_burst(0.05, 0.026, 0.012, rng, highpass=0.95), t0 + e * beat * 0.5, pan=0.3 if e % 2 else -0.3)
    finish(buf[: int(bars * bar * SR)], "warm-pulse")


def make_night_drive() -> None:
    rng = np.random.default_rng(21)
    bpm = 104.0
    beat = 60.0 / bpm
    bar = beat * 4
    bars = 16
    buf = np.zeros((int((bars * bar + 0.4) * SR), 2))
    chords = [
        (["A2", "E3", "A3", "C4", "E4"], "A1"),
        (["F2", "C3", "F3", "A3", "C4"], "F1"),
        (["C3", "G3", "C4", "E4", "G4"], "C2"),
        (["G2", "D3", "G3", "B3", "D4"], "G1"),
    ]
    for b in range(bars):
        notes, bass = chords[(b // 4) % 4]
        t0 = b * bar
        # Synth pad.
        for note in notes:
            pad = osc("saw", freq(note) * 2, bar, 0.024, 0.2, 0.4, detune=0.004) + osc("sine", freq(note) * 2, bar, 0.022, 0.2, 0.4)
            add(buf, pad, t0, pan=0.0)
        # Pulsing bass in eighths with a little accent.
        for e in range(8):
            amp = 0.2 if e % 2 == 0 else 0.14
            sig = osc("saw", freq(bass) * 2, beat * 0.42, amp, 0.005, 0.1) + osc("sine", freq(bass) * 2, beat * 0.42, amp * 0.9, 0.005, 0.1)
            add(buf, sig, t0 + e * beat * 0.5, 0.0)
        # Pluck arpeggio on top.
        arp = [notes[2], notes[3], notes[4], notes[3], notes[2], notes[4], notes[3], notes[1]]
        for e, note in enumerate(arp):
            sig = osc("tri", freq(note) * 2, beat * 0.46, 0.06, 0.004, 0.16)
            add(buf, sig, t0 + e * beat * 0.5, pan=0.4 if e % 2 else -0.4)
        # Four-on-the-floor kick + offbeat hats + clap on 2 and 4.
        for k in range(4):
            add(buf, kick(0.46), t0 + k * beat, 0.0)
            add(buf, noise_burst(0.06, 0.05, 0.016, rng, highpass=0.95), t0 + k * beat + beat * 0.5, 0.2)
        add(buf, noise_burst(0.2, 0.11, 0.06, rng, highpass=0.55), t0 + beat, -0.05)
        add(buf, noise_burst(0.2, 0.11, 0.06, rng, highpass=0.55), t0 + beat * 3, 0.05)
    finish(buf[: int(bars * bar * SR)], "night-drive")


def make_soft_focus() -> None:
    chords = [
        (["C3", "G3", "B3", "D4", "E4", "G4"], "E5"),
        (["A2", "E3", "G3", "B3", "C4", "E4"], "C5"),
        (["F2", "C3", "E3", "G3", "A3", "C4"], "A4"),
        (["G2", "D3", "E3", "B3", "D4", "G4"], "B4"),
    ]
    seg = 8.0
    total = seg * len(chords)
    buf = np.zeros((int((total + 0.2) * SR), 2))
    for i, (notes, top) in enumerate(chords):
        t0 = i * seg
        for j, note in enumerate(notes):
            sig = (
                osc("sine", freq(note), seg + 0.3, 0.07, 2.6, 3.4, detune=0.0015)
                + osc("sine", freq(note), seg + 0.3, 0.05, 3.0, 3.2, detune=-0.0022)
                + osc("tri", freq(note) * 2, seg + 0.3, 0.012, 3.2, 3.0)
            )
            add(buf, sig, t0, pan=(-0.5 + j / max(1, len(notes) - 1)))
        # Slow bell shimmer.
        add(buf, osc("bell", freq(top) * 2, 4.0, 0.035, 1.8, 2.5), t0 + 2.0, pan=0.25)
        add(buf, osc("bell", freq(top) * 1.5, 4.5, 0.022, 2.0, 2.8), t0 + 4.2, pan=-0.25)
    finish(buf[: int(total * SR)], "soft-focus", peak=0.62, fade_out=2.2)


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    make_warm_pulse()
    make_night_drive()
    make_soft_focus()


if __name__ == "__main__":
    main()
