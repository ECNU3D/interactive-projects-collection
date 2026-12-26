#!/bin/bash
# Voices, one speaker after another so the GPU holds one model at a time.
PY="C:/Users/shang/zheyu/minimax h3/audio/env-tts/Scripts/python.exe"; RUN="C:/Users/shang/.claude/skills/local-qwen3-tts/scripts/run_tts.py"
for who in chen lin he gama met; do for stage in design clone; do echo "== $who $stage"; "$PY" "$RUN" --config "$PWD/media/tts/$who.json" --run-dir "$PWD/media/tts/$who" --stage $stage 2>&1 | tail -3; done; done
