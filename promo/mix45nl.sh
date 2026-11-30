#!/bin/sh
# NL-voice-over (Ruben, ElevenLabs eleven_v4) op de stille NL-film leggen. Clips: promo/vo-nl/NN.mp3
set -e; cd "$(dirname "$0")"; T=$(mktemp -d)
for i in 01 02 03 04 05 06 07 08 09 11; do ffmpeg -y -loglevel error -i vo-nl/$i.mp3 -af "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse" $T/t$i.wav; done
ffmpeg -y -loglevel error -i $T/t09.wav -af "silenceremove=stop_periods=-1:stop_duration=0.3:stop_threshold=-40dB:stop_silence=0.3" $T/t09b.wav
ffmpeg -y -loglevel error -i $T/t01.wav -i $T/t02.wav -i $T/t03.wav -i $T/t04.wav -i $T/t05.wav -i $T/t06.wav -i $T/t07.wav -i $T/t08.wav -i $T/t09b.wav -i $T/t11.wav -filter_complex \
"[0:a]adelay=100|100,apad[a0];[1:a]adelay=3000|3000,apad[a1];[2:a]atempo=1.08,adelay=9000|9000,apad[a2];[3:a]adelay=16200|16200,apad[a3];[4:a]adelay=21500|21500,apad[a4];[5:a]adelay=26900|26900,apad[a5];[6:a]adelay=33000|33000,apad[a6];[7:a]adelay=36000|36000,apad[a7];[8:a]adelay=38950|38950,apad[a8];[9:a]adelay=42300|42300,apad[a9];[a0][a1][a2][a3][a4][a5][a6][a7][a8][a9]amix=inputs=10:normalize=0:duration=longest,atrim=0:45.3,loudnorm=I=-16:TP=-1.5:LRA=7[out]" -map "[out]" -ar 44100 $T/vo.wav
ffmpeg -y -loglevel error -i lumo-promo-45s-nl-silent.mp4 -i $T/vo.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 160k -shortest lumo-promo-45s-nl.mp4
cp $T/vo.wav /tmp/vo-nl-check.wav; echo "→ promo/lumo-promo-45s-nl.mp4"
