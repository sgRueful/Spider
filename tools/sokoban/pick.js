// Собирает три набора «Сокобана» из пулов out/pool_*.json, проверяет каждый уровень решателем
// (минимум толчков должен совпасть с тем, что нашёл генератор) и пишет out/levels.json.
// С ключом --write заменяет блок const LEVELS={...}; в sokoban.html.
const fs = require('fs'), path = require('path');
const { solve } = require('./solver.js');
const OUT = path.join(__dirname, 'out'), PAGE = path.join(__dirname, '..', '..', 'sokoban.html');

const pool = n => {
  const seen = new Set(), out = [];
  for (const f of fs.readdirSync(OUT).filter(f => f.startsWith('pool_' + n + '_')))
    for (const l of JSON.parse(fs.readFileSync(path.join(OUT, f)))) { const k = l.rows.join('\n'); if (!seen.has(k)) { seen.add(k); out.push(l); } }
  return out.sort((a, b) => a.pushes - b.pushes);
};
// k уровней, равномерно по сложности в диапазоне толчков [lo, hi]; уровень не попадает в два набора
const used = new Set();
const spread = (list, k, lo = -1, hi = 1e9) => {
  list = list.filter(l => l.pushes >= lo && l.pushes <= hi && !used.has(l.rows.join('\n'))).sort((a, b) => a.pushes - b.pushes);
  const out = [];
  for (let i = 0; i < k && list.length; i++) { const l = list[Math.round(i * (list.length - 1) / Math.max(1, k - 1))]; if (!out.includes(l)) out.push(l); }
  out.forEach(l => used.add(l.rows.join('\n')));
  return out;
};
const [e1, e2, e3, m1, m2, m3, h1, h2, h3] = ['e1', 'e2', 'e3', 'm1', 'm2', 'm3', 'h1', 'h2', 'h3'].map(pool);
const byBoxes = a => a.sort((x, y) => x.K - y.K || x.pushes - y.pushes);
const sets = {
  1: byBoxes([...spread(e1, 4, 3), ...spread([...e2, ...e3], 9, 6), ...spread(m1, 7, 10, 14)]),   // Разминка
  2: byBoxes([...spread(m1, 6, 13), ...spread(m2, 7, 14), ...spread(m3, 7, 16, 24)]),             // Склад
  4: spread([...h1, ...h2, ...h3, ...m3], 20, 22)                                                  // Мастер
};

function check(l) {
  const rows = l.rows, H = rows.length, W = Math.max(...rows.map(r => r.length)), wall = new Uint8Array(W * H), goals = [], boxes = [];
  let p;
  rows.forEach((r, y) => [...r.padEnd(W, ' ')].forEach((ch, x) => { const i = y * W + x; if (ch === '#') wall[i] = 1; if ('.*+'.includes(ch)) goals.push(i); if ('$*'.includes(ch)) boxes.push(i); if ('@+'.includes(ch)) p = i; }));
  const seen = new Set([p]), st = [p];
  while (st.length) { const c = st.pop(); for (const d of [1, -1, W, -W]) { const n = c + d; if (n >= 0 && n < W * H && !wall[n] && !seen.has(n) && Math.abs(n % W - c % W) <= 1) { seen.add(n); st.push(n); } } }
  for (let i = 0; i < W * H; i++) if (!seen.has(i)) wall[i] = 1;
  const r = solve(W, H, wall, goals, boxes, p, 3000000);
  return { W, H, ok: !!r && r.pushes === l.pushes, got: r && r.pushes };
}

let bad = 0;
for (const [k, v] of Object.entries(sets)) {
  console.log(`набор ${k}: ${v.length} уровней — ` + v.map(l => { const c = check(l); if (!c.ok) { bad++; console.log('  НЕ СОВПАЛО', l.rows, l.pushes, c.got); } return `${l.K}я/${l.pushes}т ${c.W}×${c.H}`; }).join(', '));
}
if (bad) { console.error(`Ошибок: ${bad} — в sokoban.html ничего не пишу`); process.exit(1); }
const data = Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.map(l => ({ rows: l.rows, pushes: l.pushes }))]));
fs.writeFileSync(path.join(OUT, 'levels.json'), JSON.stringify(data));

if (process.argv.includes('--write')) {
  const names = { 1: 'Разминка', 2: 'Склад', 4: 'Мастер' };
  const txt = 'const LEVELS={\n' + Object.entries(data).map(([k, v]) => `  ${k}:[ // ${names[k]}\n` + v.map(l => `    {pushes:${l.pushes},rows:${JSON.stringify(l.rows)}}`).join(',\n') + '\n  ]').join(',\n') + '\n};';
  const page = fs.readFileSync(PAGE, 'utf8'), re = /const LEVELS=\{[\s\S]*?\n\};/;
  if (!re.test(page)) { console.error('Не нашёл блок const LEVELS в sokoban.html'); process.exit(1); }
  fs.writeFileSync(PAGE, page.replace(re, () => txt));
  console.log('Записано в sokoban.html');
}
