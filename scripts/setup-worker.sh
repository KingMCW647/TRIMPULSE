#!/usr/bin/env bash
# Creates the Python environment used for local speech-to-text.
# Usage: npm run worker:setup
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 is required (3.10 or newer)." >&2
  exit 1
fi

python3 -m venv worker/.venv
worker/.venv/bin/pip install --upgrade pip --quiet
# faster-whisper brings ctranslate2 (CPU inference), onnxruntime (VAD) and numpy.
# PyAV is pinned below 19 because faster-whisper 1.2 still calls an older PyAV
# API; the worker decodes WAV with numpy, so this pin is only a safety net.
worker/.venv/bin/pip install --quiet "faster-whisper==1.2.1" "av<19"
echo "Worker ready. The first transcription downloads the Whisper model (base.en, about 145 MB)."
