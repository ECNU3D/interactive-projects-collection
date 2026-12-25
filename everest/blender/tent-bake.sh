#!/bin/sh
# Final layers for the game. One GPU, so they run one after another.
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
run(){ "$B" -b --factory-startup --python-exit-code 1 --python blender/tent.py -- "$@" 2>&1 | grep -E "Error|Trace|line|Saved"; }
[ -n "$SKIP_MODEL" ] || run model
run mask x
for l in sky sun lamp fire; do run render $l; done
