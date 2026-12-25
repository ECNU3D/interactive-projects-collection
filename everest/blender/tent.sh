#!/bin/sh
# Model, then a quick seat-view preview of each lighting layer.
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
"$B" -b --factory-startup --python-exit-code 1 --python blender/tent.py -- ${MODE:-model} 2>&1 | grep -E "CANOPY|Bag|Error|Trace|line|Saved as"
for l in "$@"; do "$B" -b --factory-startup --python-exit-code 1 --python blender/tent.py -- preview $l 2>&1 | grep -E "Error|Trace|line"; done
