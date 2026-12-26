#!/bin/bash
# Excerpts from Scott Buckley's library, CC BY 4.0. Sources are listed in CREDITS.md.
cd .cache/music; O=../../assets/sound
cut() { ffmpeg -v error -y -ss $2 -t $3 -i $1.mp3 -af "loudnorm=I=$5:TP=-2,afade=t=in:d=$6,afade=t=out:st=$(($3-6)):d=6" -ar 44100 -b:a 72k $O/$4.mp3; }
cut TheLongDark 4 100 m-title -21 3 & cut Permafrost 1 120 m-calm -22 6 & cut descent 19 43 m-dark -20 6 & cut FirstSnow 0 110 m-good -20 2 & cut sb_snowfall 0 110 m-bad -21 2 & wait; ls -la $O/m-*
