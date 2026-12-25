#!/bin/sh
# sh blender/people.sh NAME... : photographs to rigged, textured bodies.
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
python blender/people_form.py "$@" && "$B" -b --factory-startup -P blender/people.py -- lighten "$@" 2>&1 | grep -E "low|Error|line" && python blender/people_form.py skin "$@" || exit 1
"$B" -b --factory-startup -P blender/people.py -- "$@" 2>&1 | grep -E "^[a-z]+ [0-9]|Error|line"
python -c "
import sys;from PIL import Image
for n in sys.argv[1:]:Image.open(f'.cache/people/out/{n}.png').save(f'assets/people/{n}.webp',quality=84,method=5)" "$@"
