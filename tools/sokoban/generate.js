// Уровни через обратный поиск: из собранного положения перебираем все положения, достижимые «вытягиванием» ящиков.
// Расстояние в этом поиске = точное минимальное число толчков до решения. Берём самое дальнее положение.
let seed = +process.argv[2] || 1;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = n => Math.floor(rnd() * n);

function room(W, H, wallRate) {
  for (let tries = 0; tries < 300; tries++) {
    const g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 1 : 0));
    for (let k = 0; k < 3; k++) {
      const cw = 1 + ri(Math.floor(W / 3)), ch = 1 + ri(Math.floor(H / 3)), cx = rnd() < .5, cy = rnd() < .5;
      if (rnd() < .6) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) g[cy ? 1 + y : H - 2 - y][cx ? 1 + x : W - 2 - x] = 1;
    }
    const n = Math.floor((W - 2) * (H - 2) * wallRate);
    for (let k = 0; k < n; k++) {
      const x = 1 + ri(W - 2), y = 1 + ri(H - 2); g[y][x] = 1;
      if (rnd() < .35) { const d = rnd() < .5 ? [1, 0] : [0, 1]; const X = x + d[0], Y = y + d[1]; if (X < W - 1 && Y < H - 1) g[Y][X] = 1; }
    }
    const floor = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x]) floor.push(y * W + x);
    if (floor.length < 10) continue;
    const seen = new Set([floor[0]]), q = [floor[0]];
    while (q.length) { const c = q.pop(); for (const d of [1, -1, W, -W]) { const nb = c + d; if (!g[nb / W | 0][nb % W] && !seen.has(nb)) { seen.add(nb); q.push(nb); } } }
    if (seen.size !== floor.length) continue;
    // без тупиков шириной в клетку: у каждой клетки пола хотя бы 2 соседа-пола
    if (floor.some(c => [1, -1, W, -W].filter(d => !g[(c + d) / W | 0][(c + d) % W]).length < 2)) continue;
    return g;
  }
  return null;
}

function make(W, H, K, wallRate, cap) {
  const g = room(W, H, wallRate); if (!g) return null;
  const N = W * H, wall = new Uint8Array(N), D = [1, -1, W, -W], floor = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { wall[y * W + x] = g[y][x]; if (!g[y][x]) floor.push(y * W + x); }
  if (floor.length < K + 6) return null;
  const goals = []; while (goals.length < K) { const c = floor[ri(floor.length)]; if (!goals.includes(c)) goals.push(c); }
  goals.sort((a, b) => a - b);
  const reach = (bs, p) => { const seen = new Uint8Array(N); const st = [p]; seen[p] = 1; let mn = p; while (st.length) { const c = st.pop(); if (c < mn) mn = c; for (const d of D) { const n = c + d; if (!wall[n] && !bs.has(n) && !seen[n]) { seen[n] = 1; st.push(n); } } } return { seen, mn }; };
  // начальные состояния: ящики на целях, игрок в каждой отдельной области пола
  let layer = [], seenS = new Map();
  const gs = new Set(goals), covered = new Uint8Array(N);
  for (const c of floor) if (!gs.has(c) && !covered[c]) { const r = reach(gs, c); r.seen.forEach((v, i) => { if (v) covered[i] = 1 }); const k = goals.join(',') + '|' + r.mn; if (!seenS.has(k)) { seenS.set(k, 0); layer.push({ boxes: goals, p: c }); } }
  let depth = 0, last = layer;
  while (layer.length && seenS.size < cap) {
    const next = [];
    for (const s of layer) {
      const bs = new Set(s.boxes), { seen } = reach(bs, s.p);
      for (let i = 0; i < s.boxes.length; i++) {
        const b = s.boxes[i];
        for (const d of D) {
          const c = b - d, to = c - d; // игрок стоит в c (рядом с ящиком), отходит в to и тянет ящик в c
          if (!seen[c] || wall[to] || bs.has(to)) continue;
          const nb = s.boxes.slice(); nb[i] = c; nb.sort((a, e) => a - e);
          const k = nb.join(',') + '|' + reach(new Set(nb), to).mn;
          if (seenS.has(k)) continue;
          seenS.set(k, depth + 1); next.push({ boxes: nb, p: to });
        }
      }
    }
    if (!next.length) break;
    depth++; last = next; layer = next;
  }
  // из самого дальнего слоя — положение, где на целях меньше всего ящиков, а ящики дальше всего от целей
  const dist = s => s.boxes.reduce((a, b) => a + Math.min(...goals.map(gl => Math.abs(gl % W - b % W) + Math.abs((gl / W | 0) - (b / W | 0)))), 0);
  let best = null, bs = -1;
  for (const s of last) { const on = s.boxes.filter(b => gs.has(b)).length; const sc = dist(s) - on * 5; if (sc > bs) { bs = sc; best = s; } }
  if (!best || best.boxes.some(b => gs.has(b)) && K > 1) return null;
  const rows = [];
  for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) { const c = y * W + x, G = gs.has(c), B = best.boxes.includes(c); s += wall[c] ? '#' : c === best.p ? (G ? '+' : '@') : B ? (G ? '*' : '$') : G ? '.' : ' '; } rows.push(s); }
  return { rows: trimRows(rows), pushes: depth, states: seenS.size, K, full: seenS.size < cap };
}
function trimRows(rows) {
  return rows.map((r, y) => [...r].map((ch, x) => { if (ch !== '#') return ch; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = rows[y + dy]?.[x + dx]; if (c && c !== '#') return '#'; } return ' '; }).join('').replace(/\s+$/, ''));
}
module.exports = { make };
// Запуск: node generate.js <seed> <W> <H> <ящиков> <доля стен> <попыток> <предел перебора> > пул.json
// Печатает 12 самых трудных уровней из всех попыток (JSON), в stderr — короткую сводку.
if (require.main === module) {
  const [W, H, K, rate, tries, cap] = process.argv.slice(3).map(Number);
  const pool = [];
  for (let t = 0; t < tries; t++) { const l = make(W, H, K, rate, cap); if (l) pool.push(l); }
  pool.sort((a, b) => b.pushes - a.pushes);
  console.log(JSON.stringify(pool.slice(0, 12)));
  process.stderr.write(`${W}x${H} K${K}: ${pool.length} ok, pushes ${pool.slice(0, 12).map(l => l.pushes + (l.full ? '' : '+')).join(',')}\n`);
}
