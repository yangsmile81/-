#!/usr/bin/env bash
# 저작권 걱정 없는 효과음 직접 합성 (ffmpeg 수식으로만 만듦, 외부 소리 파일 사용 안 함)
# 사용: bash tools/make-sfx.sh <출력폴더> [game|trailer]
set -e
FF=/d/ffmpeg/ffmpeg-9.1-full_build/bin/ffmpeg.exe
OUT="$1"; SET="${2:-game}"; mkdir -p "$OUT"
R=44100
# mk <이름.확장자> <길이초> <수식> [추가 필터]
mk() {
  local name="$1" d="$2" expr="$3" extra="${4:-anull}"
  local codec=(-c:a pcm_s16le); [[ "$name" == *.mp3 ]] && codec=(-c:a libmp3lame -q:a 3)
  "$FF" -v error -y -f lavfi -i "aevalsrc='$expr':s=$R:d=$d" -af "$extra,aformat=channel_layouts=stereo,alimiter=limit=0.9" "${codec[@]}" "$OUT/$name"
}
# 음 하나: 주파수 f, 시작 s, 감쇠 k  → 시작 전은 0
note() { echo "(gte(t,$2))*sin(2*PI*$1*(t-$2))*exp(-(t-$2)*$3)"; }

if [ "$SET" = game ]; then
  mk click.wav 0.08 "0.6*$(note 1500 0 60)"
  mk correct.mp3 0.45 "0.45*($(note 880 0 9)+$(note 1318.5 0.11 7))"
  mk wrong.wav 0.4 "0.35*(sin(2*PI*170*t)+0.5*sin(2*PI*340*t))*exp(-t*5)" "lowpass=f=1200"
  mk next.mp3 0.4 "0.0" ; "$FF" -v error -y -f lavfi -i "anoisesrc=color=pink:d=0.4:a=0.5:r=$R" -af "highpass=f=500,lowpass=f=4000,afade=t=in:d=0.25,afade=t=out:st=0.25:d=0.15,aformat=channel_layouts=stereo" -c:a libmp3lame -q:a 3 "$OUT/next.mp3"
  mk hint.mp3 0.6 "0.35*($(note 1568 0 8)+$(note 2093 0.08 8)+$(note 2637 0.16 6))"
  mk start.mp3 0.8 "0.35*($(note 523.3 0 6)+$(note 659.3 0.1 6)+$(note 784 0.2 6)+$(note 1046.5 0.3 4))"
  mk clear.wav 0.9 "0.4*($(note 784 0 5)+$(note 1046.5 0.12 4)+$(note 1568 0.24 3))"
  mk found.wav 0.5 "0.45*($(note 1046.5 0 8)+$(note 1568 0.07 7))"
  mk perfect.mp3 1.2 "0.3*($(note 523.3 0 5)+$(note 659.3 0.07 5)+$(note 784 0.14 5)+$(note 1046.5 0.21 5)+$(note 1318.5 0.28 4)+$(note 1568 0.35 3))"
  mk result_tada.wav 1.8 "0.28*($(note 523.3 0 3)+$(note 659.3 0.1 3)+$(note 784 0.2 3)+(gte(t,0.32))*(sin(2*PI*523.3*t)+sin(2*PI*659.3*t)+sin(2*PI*784*t)+sin(2*PI*1046.5*t))*0.5*exp(-(t-0.32)*1.6))"
  mk result_cheer.mp3 2.0 "0.22*((gte(t,0))*(sin(2*PI*392*t)+sin(2*PI*493.9*t)+sin(2*PI*587.3*t))*exp(-t*4)+(gte(t,0.25))*(sin(2*PI*392*t)+sin(2*PI*493.9*t)+sin(2*PI*587.3*t))*exp(-(t-0.25)*4)+(gte(t,0.5))*(sin(2*PI*523.3*t)+sin(2*PI*659.3*t)+sin(2*PI*784*t)+sin(2*PI*1046.5*t))*exp(-(t-0.5)*1.3))"
  mk result_try.mp3 0.9 "0.35*($(note 659.3 0 5)+$(note 523.3 0.18 5)+$(note 392 0.36 3))"
  mk miss.mp3 0.35 "0.6*sin(2*PI*(90+60*exp(-t*25))*t)*exp(-t*12)"
  mk question.mp3 0.45 "0.4*($(note 659.3 0 8)+$(note 880 0.14 6))"
  mk villain_laugh.mp3 1.1 "0.35*sin(2*PI*(330-60*t+12*sin(2*PI*7*t))*t)*(0.6+0.4*sin(2*PI*5*t))*exp(-t*1.5)" "lowpass=f=2500"
  mk villain_caught.mp3 0.8 "0.4*sin(2*PI*(220+90*sin(2*PI*16*t)*exp(-t*3))*t)*exp(-t*3)"
  mk msg_in.mp3 0.15 "0.5*sin(2*PI*(1000+600*t/0.15)*t)*exp(-t*25)"
  mk msg_out.mp3 0.15 "0.5*sin(2*PI*(1500-600*t/0.15)*t)*exp(-t*25)"
  mk tick.mp3 0.05 "0.5*$(note 2000 0 90)"
  mk timeup.mp3 1.0 "0.3*sin(2*PI*440*t)*lt(mod(t,0.33),0.18)*exp(-t*0.8)" "lowpass=f=3000"
else
  # 예고편용: 브라암·충격음·북·휙·빨려듦·익살
  mk braam.wav 4.0 "0.5*sin(2*PI*55*t)*exp(-t/2.2)+0.35*sin(2*PI*55.6*t)*exp(-t/2.4)+0.25*sin(2*PI*110.3*t)*exp(-t/1.8)+0.15*sin(2*PI*165*t)*exp(-t/1.5)" "volume=2.5,asoftclip=type=tanh,lowpass=f=700,afade=t=in:d=0.08"
  mk impact.wav 3.0 "0.9*sin(2*PI*(38+70*exp(-t*18))*t)*exp(-t*1.6)" "asoftclip=type=tanh"
  "$FF" -v error -y -f lavfi -i "anoisesrc=color=brown:d=0.5:a=0.9:r=$R" -af "afade=t=out:d=0.5,lowpass=f=900,aformat=channel_layouts=stereo" "$OUT/_crack.wav"
  "$FF" -v error -y -i "$OUT/impact.wav" -i "$OUT/_crack.wav" -filter_complex "amix=inputs=2:normalize=0,aecho=0.8:0.7:60|140:0.35|0.2,alimiter=limit=0.95" "$OUT/hit.wav"
  mk drum.wav 0.8 "0.95*sin(2*PI*(52+110*exp(-t*35))*t)*exp(-t*5.5)" "asoftclip=type=tanh"
  "$FF" -v error -y -f lavfi -i "anoisesrc=color=pink:d=1.2:a=0.6:r=$R" -af "highpass=f=250,lowpass=f=5000,afade=t=in:d=0.8,afade=t=out:st=0.8:d=0.4,aformat=channel_layouts=stereo" "$OUT/whoosh.wav"
  "$FF" -v error -y -i "$OUT/whoosh.wav" -af "areverse" "$OUT/suck.wav"
  mk zip.wav 0.45 "0.4*sin(2*PI*(400*t+1500*t*t))*(1-t/0.45)"
  mk boing.wav 0.9 "0.45*sin(2*PI*(200+80*sin(2*PI*14*t)*exp(-t*2.5))*t)*exp(-t*3)"
  rm -f "$OUT/_crack.wav"
fi
echo "만듦: $(ls "$OUT" | wc -l)개 → $OUT"
