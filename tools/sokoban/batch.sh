#!/bin/bash
# Генерирует пулы уровней для трёх наборов «Сокобана» в папку out/ (параллельно, ~15–20 минут на 4 ядрах).
# Потом: node pick.js — собрать наборы и проверить, node pick.js --write — записать их в sokoban.html.
# Генератор детерминирован: те же зёрна дают те же уровни.
cd "$(dirname "$0")" && mkdir -p out && : > out/log.txt
run(){ name=$1; shift; for s in $SEEDS; do timeout 900 node generate.js $s "$@" > out/pool_${name}_$s.json 2>>out/log.txt; done; }
#                         Ш  В  ящ стены попыток предел
SEEDS="11 12 13" run e1    6  6  1  .10  40  100000 &
SEEDS="21 22 23" run e2    7  6  2  .12  40  150000 &
SEEDS="31 32 33" run e3    7  7  2  .14  40  200000 &
SEEDS="41 42 43" run m1    8  7  3  .14  30  300000 &
SEEDS="51 52 53" run m2    8  8  3  .16  30  300000 &
SEEDS="61 62 63" run m3    9  8  4  .15  25  400000 &
SEEDS="71 72 73" run h1    9  9  4  .16  20  500000 &
SEEDS="81 82 83" run h2    9  9  5  .16  15  600000 &
SEEDS="91 92 93" run h3   10  9  5  .18  15  600000 &
wait
cat out/log.txt
