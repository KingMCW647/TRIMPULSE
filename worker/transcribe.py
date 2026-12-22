#!/usr/bin/env python3
"""Transcribe an audio file with faster-whisper and print JSON to stdout.

Usage: transcribe.py <audio_path> [model_name]
Output: {"language": str, "language_probability": float, "duration": float,
         "segments": [{"start": float, "end": float, "text": str,
                       "words": [{"start": float, "end": float, "word": str}]}]}
"""
import json
import os
import sys


def load_wav_mono(path: str) -> "object":
    """Read a 16 kHz mono PCM16 WAV into a float32 numpy array.

    Passing an array to faster-whisper avoids its PyAV decode step, which
    breaks with newer PyAV releases.
    """
    import wave

    import numpy as np

    with wave.open(path, "rb") as wav:
        if wav.getnchannels() != 1 or wav.getsampwidth() != 2 or wav.getframerate() != 16000:
            raise ValueError("expected 16 kHz mono PCM16 wav from ffmpeg")
        frames = wav.readframes(wav.getnframes())
    return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0


def main() -> int:
    if len(sys.argv) < 2:
        sys.stderr.write("usage: transcribe.py <audio_path> [model_name]\n")
        return 2

    audio_path = sys.argv[1]
    model_name = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("WHISPER_MODEL", "base.en")
    if not os.path.exists(audio_path):
        sys.stderr.write(f"audio file not found: {audio_path}\n")
        return 2

    # Keep stdout clean for the JSON payload. Libraries may log to stderr/stdout.
    real_stdout = sys.stdout
    sys.stdout = sys.stderr
    try:
        from faster_whisper import WhisperModel

        threads = int(os.environ.get("WHISPER_THREADS", "4"))
        model = WhisperModel(
            model_name,
            device="cpu",
            compute_type="int8",
            cpu_threads=threads,
            download_root=os.environ.get("WHISPER_CACHE_DIR") or None,
        )
        audio_input = load_wav_mono(audio_path) if audio_path.lower().endswith(".wav") else audio_path
        segments_iter, info = model.transcribe(
            audio_input,
            word_timestamps=True,
            vad_filter=True,
            beam_size=1,
            best_of=1,
            temperature=0.0,
            condition_on_previous_text=False,
        )

        segments = []
        for seg in segments_iter:
            words = []
            for w in (seg.words or []):
                word = (w.word or "").strip()
                if not word:
                    continue
                words.append(
                    {
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                        "word": word,
                    }
                )
            text = (seg.text or "").strip()
            if not text:
                continue
            segments.append(
                {
                    "start": round(float(seg.start), 3),
                    "end": round(float(seg.end), 3),
                    "text": text,
                    "words": words,
                }
            )

        payload = {
            "language": info.language,
            "language_probability": round(float(info.language_probability), 3),
            "duration": round(float(info.duration), 3),
            "segments": segments,
        }
        real_stdout.write(json.dumps(payload))
        real_stdout.flush()
        return 0
    except Exception as exc:  # noqa: BLE001 - report any failure to the caller
        sys.stderr.write(f"transcription failed: {exc}\n")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
