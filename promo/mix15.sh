#!/bin/sh
# Teaser 15 s: voice-over op de stille teaser. Gebruik: promo/mix15.sh nl|en
set -e; cd "$(dirname "$0")"; L=${1:-nl}; if [ "$L" = nl ]; then D=vo-nl; else D=vo; fi; T=$(mktemp -d)
for i in 01 09 11; do ffmpeg -y -loglevel error -i $D/$i.mp3 -af "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse" $T/t$i.wav; done
ffmpeg -y -loglevel error -i $T/t09.wav -af "silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-40dB:stop_silence=0.3" $T/t09b.wav
ffmpeg -y -loglevel error -i $T/t01.wav -i $T/t09b.wav -i $T/t11.wav -filter_complex "[0:a]adelay=100|100,apad[a0];[1:a]atempo=1.08,adelay=8800|8800,apad[a1];[2:a]atempo=1.2,adelay=12950|12950,apad[a2];[a0][a1][a2]amix=inputs=3:normalize=0:duration=longest,atrim=0:15,loudnorm=I=-16:TP=-1.5:LRA=7[out]" -map "[out]" -ar 44100 $T/vo.wav
ffmpeg -y -loglevel error -i lumo-teaser-15s-$L-silent.mp4 -i $T/vo.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest lumo-teaser-15s-$L.mp4
ffmpeg -i $T/vo.wav -af silencedetect=noise=-35dB:d=0.3 -f null - 2>&1 | grep -oE "silence_(start|end): [0-9.]+" | paste -sd' '
echo "→ promo/lumo-teaser-15s-$L.mp4"
