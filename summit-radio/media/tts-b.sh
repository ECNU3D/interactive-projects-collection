#!/bin/bash
# Later lines, cloned from the same speakers, plus the narrator.
PY="C:/Users/shang/zheyu/minimax h3/audio/env-tts/Scripts/python.exe"; RUN="C:/Users/shang/.claude/skills/local-qwen3-tts/scripts/run_tts.py"
go() { echo "== $1 $2"; "$PY" "$RUN" --config "$PWD/media/tts/$1.json" --run-dir "$PWD/media/tts/$1" --stage $2 2>&1 | tail -3; }
go narr design; for w in chen-b lin-b he-b gama-b narr; do go $w clone; done
