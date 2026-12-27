#!/usr/bin/env bash
# final.sh n nombre-audio titulo → 9:16 y 4:5 con audio, 30 cps
cd "$(dirname "$0")"; v=out/$1.mp4; a=audio/$2.wav; mkdir -p entrega; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $v)
ffmpeg -v error -y -i $v -i $a -map 0:v -map 1:a -r 30 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 224k -t $d -movflags +faststart "entrega/$3 (vertical 9x16).mp4" &
ffmpeg -v error -y -i $v -i $a -map 0:v -map 1:a -r 30 -vf "crop=1080:1350:0:${4:-285}" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -profile:v high -c:a aac -b:a 224k -t $d -movflags +faststart "entrega/$3 (LinkedIn 4x5).mp4" & wait; ls -la entrega | grep "$3"
