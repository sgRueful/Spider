#!/bin/sh
# Прогон раздач на всех ядрах; результаты — в out/<масти>_<с>.txt (блоками, чтобы проверенный
# диапазон номеров рос подряд и его можно было в любой момент забрать в игру через build.js).
# Запуск: ./batch.sh <масти> <с номера> <по номер>     например: ./batch.sh 4 1 20000
n=$1; from=$2; to=$3; P=$(nproc); B=1000; mkdir -p out
a=$from
while [ $a -le $to ]; do
  e=$((a + B - 1)); [ $e -gt $to ] && e=$to
  step=$(( (e - a + P) / P ))
  for k in $(seq 0 $((P-1))); do
    s=$((a + k*step)); t=$((s + step)); [ $t -gt $((e+1)) ] && t=$((e+1)); [ $s -gt $e ] && continue
    [ -s out/${n}_$s.txt ] && [ "$(wc -l < out/${n}_$s.txt)" -eq $((t - s)) ] && continue  # уже посчитано
    SOL=1 ./solver $n $s $t 20 150 600 2000 > out/${n}_$s.txt &
  done
  wait
  a=$((e + 1))
done
