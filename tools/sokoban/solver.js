// Решатель «Сокобана»: поиск в ширину по толчкам. Возвращает {pushes, states} — минимальное число толчков
// и сколько положений перебрано, или null, если решения нет (или перебор упёрся в cap).
// W, H — размер поля; wall — Uint8Array(W*H), 1 — стена (клетки снаружи комнаты тоже должны быть стенами);
// goals, boxes0 — индексы клеток (y*W+x); player0 — клетка кладовщика.
function solve(W, H, wall, goals, boxes0, player0, cap = 400000) {
  const N = W * H, D = [1, -1, W, -W];
  const goalSet = new Set(goals);
  // живые клетки: откуда ящик можно дотолкать до какой-нибудь цели (обратные «вытягивания» от целей)
  const live = new Uint8Array(N); const q0 = [...goals]; goals.forEach(g => live[g] = 1);
  while (q0.length) { const c = q0.pop(); for (const d of D) { const b = c + d, p = c + 2 * d; if (b >= 0 && p >= 0 && b < N && p < N && !wall[b] && !wall[p] && !live[b]) { live[b] = 1; q0.push(b); } } }
  if (boxes0.some(b => !live[b])) return null;
  const reach = (boxes, p) => {
    const bs = new Set(boxes), seen = new Uint8Array(N); const st = [p]; seen[p] = 1; let mn = p;
    while (st.length) { const c = st.pop(); if (c < mn) mn = c; for (const d of D) { const n = c + d; if (!wall[n] && !bs.has(n) && !seen[n]) { seen[n] = 1; st.push(n); } } }
    return { seen, mn };
  };
  const key = (boxes, mn) => boxes.join(',') + '|' + mn;
  const start = [...boxes0].sort((a, b) => a - b);
  let frontier = [{ boxes: start, p: player0 }];
  const seenS = new Set([key(start, reach(start, player0).mn)]);
  let depth = 0;
  // 2×2 блоки из ящиков/стен без целей — тупик
  const frozen2 = (bs, b) => {
    for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const x = b % W + dx, y = (b / W | 0) + dy, cells = [y * W + x, y * W + x + 1, (y + 1) * W + x, (y + 1) * W + x + 1];
      if (cells.every(c => wall[c] || bs.has(c)) && cells.some(c => bs.has(c) && !goalSet.has(c))) return true;
    }
    return false;
  };
  while (frontier.length) {
    if (frontier.some(s => s.boxes.every(b => goalSet.has(b)))) return { pushes: depth, states: seenS.size };
    const next = [];
    for (const s of frontier) {
      const { seen } = reach(s.boxes, s.p);
      for (let i = 0; i < s.boxes.length; i++) {
        const b = s.boxes[i];
        for (const d of D) {
          const from = b - d, to = b + d;
          if (!seen[from] || wall[to] || !live[to] || s.boxes.includes(to)) continue;
          const nb = s.boxes.slice(); nb[i] = to; nb.sort((a, c) => a - c);
          const bs = new Set(nb);
          if (frozen2(bs, to)) continue;
          const k = key(nb, reach(nb, b).mn);
          if (seenS.has(k)) continue;
          seenS.add(k);
          if (seenS.size > cap) return null;
          next.push({ boxes: nb, p: b });
        }
      }
    }
    frontier = next; depth++;
  }
  return null;
}

module.exports = { solve };
