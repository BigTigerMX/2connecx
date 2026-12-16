#!/usr/bin/env bash
# Mezcla de sonido del reel: cada efecto con su retraso para que el pico caiga sobre el corte que acompaña.
set -euo pipefail
cd "$(dirname "$0")/audio"
ffmpeg -loglevel error -y \
  -ss 8 -t 16 -i drone.mp3 -i whoosh.mp3 -i riser.mp3 -i boom.mp3 -i ui.mp3 \
  -filter_complex "
  [0]aformat=channel_layouts=stereo,afade=t=in:d=1.2,afade=t=out:st=14.6:d=1.4,volume=0.9[dr];
  [1]aformat=channel_layouts=stereo,asplit=6[w1][w2][w3][w4][w5][w6];
  [w1]adelay=2250|2250,volume=0.8[a1]; [w2]adelay=5250|5250,volume=0.85[a2]; [w3]adelay=6700|6700,volume=0.45[a3];
  [w4]adelay=7950|7950,volume=0.45[a4]; [w5]adelay=8850|8850,volume=0.7[a5]; [w6]adelay=11950|11950,volume=0.6[a6];
  [2]aformat=channel_layouts=stereo,adelay=10250|10250,volume=0.7[r];
  [3]aformat=channel_layouts=stereo,asplit=2[b1][b2];
  [b1]adelay=500|500,volume=0.45[k1]; [b2]adelay=12850|12850,volume=1.0[k2];
  [4]aformat=channel_layouts=stereo,asplit=2[u1][u2];
  [u2]adelay=13850|13850,volume=0.5[v2]; [u1]volume=0.5[v1];
  [dr][a1][a2][a3][a4][a5][a6][r][k1][k2][v1][v2]amix=inputs=12:normalize=0:duration=first,
  atrim=0:16,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]" \
  -map "[out]" -c:a aac -b:a 192k ../mezcla.m4a
